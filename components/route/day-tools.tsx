"use client";

import { ArrowRight, Check, Loader2, Route, Sparkles, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { ModeIcon } from "@/components/transport/mode-icon";
import { Button } from "@/components/ui/button";
import { DataNote } from "@/components/ui/data-note";
import { Dialog, DialogContent, DialogFooter } from "@/components/ui/dialog";
import { dayColor } from "@/lib/day-colors";
import { useProviderStatus } from "@/lib/hooks/use-provider-status";
import { suggestOrder, suggestPath, type Metrics, type PlanSuggestion } from "@/lib/planner/suggest";
import { usePlannerUI } from "@/lib/store/planner-ui";
import { useTrips } from "@/lib/store/trips";
import { MODES, PREFERENCES } from "@/lib/transport";
import type { Day, RoutePreference, Trip } from "@/lib/types";
import { cn, formatDistance, formatDuration } from "@/lib/utils";

function isBetter(s: PlanSuggestion) {
  if (s.after.issues < s.before.issues) return true;
  if (s.after.issues > s.before.issues) return false;
  if (s.basis === "straight-line") return s.changedOrder;
  if (s.after.travelS != null && s.before.travelS != null) return s.after.travelS < s.before.travelS * 0.97;
  return s.changedOrder;
}

export function DayTools({ trip, day, dayIndex }: { trip: Trip; day: Day; dayIndex: number }) {
  const [busy, setBusy] = useState<"order" | null>(null);
  const [pending, setPending] = useState<PlanSuggestion | null>(null);
  const [viewing, setViewing] = useState(false);
  const [pathOpen, setPathOpen] = useState(false);
  const applyPlan = useTrips((s) => s.applyPlan);
  const setUI = usePlannerUI((s) => s.set);
  const signature = day.items.map((a) => a.id).join(",");
  const stale = pending && pending.order.slice().sort().join(",") !== day.items.map((a) => a.id).sort().join(",");

  async function runOrder() {
    setBusy("order");
    try {
      const s = await suggestOrder(day, trip.defaultMode);
      if (!s) {
        toast("Adicione pelo menos 3 lugares ao dia para organizar.");
      } else if (!isBetter(s)) {
        toast.success("Seu roteiro já está na melhor ordem que encontramos.");
        setPending(null);
      } else {
        setPending(s);
      }
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  function apply(s: PlanSuggestion) {
    applyPlan(trip.id, day.id, s.order, s.kind === "path" ? s.modes : undefined);
    setPending(null);
    setViewing(false);
    setPathOpen(false);
    setUI({ preview: null });
    toast.success("Roteiro atualizado", { description: "Você pode reordenar manualmente quando quiser." });
  }

  function preview(s: PlanSuggestion | null) {
    setUI({ preview: s, dayId: day.id });
  }

  return (
    <>
      <div className="flex gap-2">
        <Button variant="outline" size="sm" className="flex-1" onClick={runOrder} disabled={busy !== null || day.items.length < 3}>
          {busy === "order" ? <Loader2 className="animate-spin" /> : <Sparkles />}
          Organizar melhor roteiro
        </Button>
        <Button variant="outline" size="sm" className="flex-1" onClick={() => setPathOpen(true)} disabled={day.items.length < 2}>
          <Route /> Melhor caminho
        </Button>
      </div>

      {pending && !stale && (
        <div className="mt-3 animate-fade-up rounded-xl border border-accent/30 bg-accent-soft p-3" key={signature}>
          <div className="flex items-start gap-2">
            <Sparkles className="mt-0.5 size-4 shrink-0 text-accent" />
            <div className="min-w-0 flex-1">
              <p className="text-[13.5px] font-semibold">Encontramos uma rota potencialmente mais eficiente.</p>
              <p className="mt-0.5 text-[12px] text-ink/70">
                <Delta before={pending.before} after={pending.after} basis={pending.basis} />
              </p>
            </div>
            <button aria-label="Descartar sugestão" className="rounded-md p-1 text-muted hover:bg-ink/5" onClick={() => (setPending(null), preview(null))}>
              <X className="size-4" />
            </button>
          </div>
          <div className="mt-2.5 flex gap-2">
            <Button size="sm" variant="outline" className="flex-1 bg-surface" onClick={() => (setViewing(true), preview(pending))}>
              Ver sugestão
            </Button>
            <Button size="sm" variant="accent" className="flex-1" onClick={() => apply(pending)}>
              Aplicar roteiro
            </Button>
          </div>
        </div>
      )}

      <Dialog open={viewing && !!pending} onOpenChange={(o) => (setViewing(o), !o && preview(null))}>
        {pending && (
          <DialogContent title="Sugestão de ordem" description="Nada muda até você aplicar.">
            <SuggestionBody trip={trip} day={day} dayIndex={dayIndex} s={pending} />
            <DialogFooter>
              <Button variant="outline" onClick={() => (setViewing(false), preview(null))}>
                Manter meu roteiro
              </Button>
              <Button variant="accent" onClick={() => apply(pending)}>
                <Check /> Aplicar roteiro
              </Button>
            </DialogFooter>
          </DialogContent>
        )}
      </Dialog>

      <BestPathDialog trip={trip} day={day} dayIndex={dayIndex} open={pathOpen} onOpenChange={(o) => (setPathOpen(o), !o && preview(null))} onApply={apply} onPreview={preview} />
    </>
  );
}

function Delta({ before, after, basis }: { before: Metrics; after: Metrics; basis: PlanSuggestion["basis"] }) {
  const parts: string[] = [];
  if (before.travelS != null && after.travelS != null && after.travelS < before.travelS) {
    parts.push(`${formatDuration(before.travelS - after.travelS)} a menos em deslocamento`);
  }
  if (before.distanceM != null && after.distanceM != null && after.distanceM < before.distanceM) {
    parts.push(`${formatDistance(before.distanceM - after.distanceM)} a menos`);
  }
  if (after.issues < before.issues) parts.push(`${before.issues - after.issues} conflito(s) de horário a menos`);
  if (!parts.length && basis === "straight-line") parts.push("Menor distância em linha reta (sem dados de rota)");
  if (!parts.length) parts.push("Ordem com menos idas e voltas");
  return <>{parts.join(" · ")}</>;
}

function MetricsTable({ s }: { s: PlanSuggestion }) {
  const row = (label: string, a: string, b: string, better: boolean) => (
    <tr className="border-t border-line">
      <td className="py-2 text-muted">{label}</td>
      <td className="py-2 text-right tabular-nums">{a}</td>
      <td className={cn("py-2 text-right font-semibold tabular-nums", better && "text-leaf")}>{b}</td>
    </tr>
  );
  const t = (m: Metrics) => (m.travelS == null ? "—" : formatDuration(m.travelS) + (m.pendingLegs ? ` + ${m.pendingLegs}*` : ""));
  const d = (m: Metrics) => (m.distanceM == null ? "—" : formatDistance(m.distanceM));
  return (
    <table className="w-full text-[13px]">
      <thead>
        <tr className="text-[11px] uppercase tracking-wide text-muted">
          <th className="pb-1 text-left font-semibold" />
          <th className="pb-1 text-right font-semibold">Atual</th>
          <th className="pb-1 text-right font-semibold">Sugestão</th>
        </tr>
      </thead>
      <tbody>
        {row("Tempo em deslocamento", t(s.before), t(s.after), (s.after.travelS ?? 0) < (s.before.travelS ?? 0))}
        {row("Distância", d(s.before), d(s.after), (s.after.distanceM ?? 0) < (s.before.distanceM ?? 0))}
        {row("Conflitos de horário", String(s.before.issues), String(s.after.issues), s.after.issues < s.before.issues)}
      </tbody>
    </table>
  );
}

function SuggestionBody({ trip, day, dayIndex, s }: { trip: Trip; day: Day; dayIndex: number; s: PlanSuggestion }) {
  const byId = new Map(day.items.map((a) => [a.id, a]));
  const color = dayColor(dayIndex);
  return (
    <div className="space-y-4">
      <MetricsTable s={s} />
      <ol className="space-y-1">
        {s.order.map((id, i) => {
          const a = byId.get(id)!;
          const oldIndex = day.items.findIndex((x) => x.id === id);
          const mode = s.kind === "path" && i > 0 ? s.modes[id] : undefined;
          return (
            <li key={id}>
              {mode && (
                <div className="ml-3 flex items-center gap-1.5 py-0.5 text-[11.5px] text-muted">
                  <span style={{ color: MODES[mode].color }}>
                    <ModeIcon mode={mode} className="size-3.5" />
                  </span>
                  {MODES[mode].label}
                </div>
              )}
              <div className="flex items-center gap-2.5 rounded-lg bg-paper px-2.5 py-2 text-[13px]">
                <span className="grid size-6 place-items-center rounded-full text-[11px] font-bold text-white" style={{ background: color }}>
                  {i + 1}
                </span>
                <span className="min-w-0 flex-1 truncate font-semibold">{a.title || a.place.name}</span>
                {oldIndex !== i && (
                  <span className="flex items-center gap-1 text-[11px] text-muted">
                    era {oldIndex + 1} <ArrowRight className="size-3" />
                  </span>
                )}
              </div>
            </li>
          );
        })}
      </ol>
      <div className="space-y-1.5">
        {s.notes.map((n) => (
          <DataNote key={n}>{n}</DataNote>
        ))}
        {s.basis === "route" && <DataNote>Tempos e distâncias da matriz de rotas do provedor ({MODES[trip.defaultMode].label.toLowerCase()} como base quando aplicável).</DataNote>}
        {s.after.pendingLegs > 0 && <DataNote>* trechos de transporte público, calculados ao aplicar.</DataNote>}
      </div>
    </div>
  );
}

function BestPathDialog({
  trip,
  day,
  dayIndex,
  open,
  onOpenChange,
  onApply,
  onPreview,
}: {
  trip: Trip;
  day: Day;
  dayIndex: number;
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onApply: (s: PlanSuggestion) => void;
  onPreview: (s: PlanSuggestion | null) => void;
}) {
  const providers = useProviderStatus();
  const [pref, setPref] = useState<RoutePreference>("fastest");
  const [state, setState] = useState<{ status: "idle" | "loading" | "ok" | "error"; s?: PlanSuggestion; error?: string }>({ status: "idle" });

  async function run(p: RoutePreference) {
    setPref(p);
    setState({ status: "loading" });
    try {
      const s = await suggestPath(day, trip.defaultMode, p, providers?.transit === "google");
      setState({ status: "ok", s });
      onPreview(s);
    } catch (e) {
      setState({ status: "error", error: (e as Error).message });
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => (onOpenChange(o), !o && setState({ status: "idle" }))}>
      <DialogContent title="Encontrar melhor caminho" description="Escolha o que é mais importante para este dia. Nada muda até você aplicar.">
        <div className="grid grid-cols-2 gap-2">
          {(Object.keys(PREFERENCES) as RoutePreference[]).map((p) => (
            <button
              key={p}
              onClick={() => run(p)}
              className={cn(
                "rounded-xl border p-3 text-left transition",
                pref === p && state.status !== "idle" ? "border-ink bg-ink/[.03] shadow-card" : "border-line hover:border-ink/30",
              )}
            >
              <span className="text-lg">{PREFERENCES[p].emoji}</span>
              <span className="mt-1 block text-[13.5px] font-bold">{PREFERENCES[p].label}</span>
              <span className="mt-0.5 block text-[11.5px] leading-snug text-muted">{PREFERENCES[p].description}</span>
            </button>
          ))}
        </div>
        <div className="mt-4">
          {state.status === "idle" && <DataNote>Comparamos caminhada, bicicleta e carro com rotas reais entre todos os lugares do dia.</DataNote>}
          {state.status === "loading" && (
            <p className="flex items-center gap-2 text-sm text-muted">
              <Loader2 className="size-4 animate-spin" /> Comparando rotas entre {day.items.length} lugares…
            </p>
          )}
          {state.status === "error" && <p className="rounded-lg bg-danger/10 p-3 text-sm text-danger">{state.error}</p>}
          {state.status === "ok" && state.s && <SuggestionBody trip={trip} day={day} dayIndex={dayIndex} s={state.s} />}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button variant="accent" disabled={state.status !== "ok"} onClick={() => state.s && onApply(state.s)}>
            <Check /> Aplicar caminho
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
