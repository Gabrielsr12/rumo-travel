"use client";

import { AlertCircle, ChevronDown, Loader2, RotateCw } from "lucide-react";
import { useEffect, useState } from "react";
import { NearbyStations } from "@/components/transport/nearby-stations";
import { ModeIcon } from "@/components/transport/mode-icon";
import { haversine } from "@/lib/geo";
import type { ScheduledLeg } from "@/lib/planner/schedule";
import { legKey, useLegs } from "@/lib/store/legs";
import { fromMin } from "@/lib/time";
import { MODE_LIST, MODES } from "@/lib/transport";
import type { Activity, LegState, TransitStep, TransportMode } from "@/lib/types";
import { cn, formatDistance, formatDuration } from "@/lib/utils";

export function LegSummary({ leg, from, to }: { leg: ScheduledLeg; from: Activity; to: Activity }) {
  const s = leg.state;
  const retry = useLegs((x) => x.retryLeg);
  if (!s || s.status === "loading") {
    return (
      <span className="inline-flex items-center gap-1.5 text-muted">
        <Loader2 className="size-3.5 animate-spin" /> calculando rota…
      </span>
    );
  }
  if (s.status === "ok") {
    const t = s.route.transit;
    return (
      <span className="inline-flex flex-wrap items-center gap-x-1.5">
        <b className="font-semibold text-ink">{formatDuration(s.route.durationS)}</b>
        <span>· {formatDistance(s.route.distanceM)}</span>
        {t && <span>· {t.transfers === 0 ? "sem baldeação" : `${t.transfers} baldeaç${t.transfers > 1 ? "ões" : "ão"}`}</span>}
      </span>
    );
  }
  const straight = haversine(from.place, to.place);
  if (s.status === "unavailable") {
    return (
      <span className="text-muted">
        Sem rota {MODES[leg.mode].short.toLowerCase()} · {formatDistance(straight)} em linha reta
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-danger">
      <AlertCircle className="size-3.5" /> Falha ao calcular
      <button
        className="inline-flex items-center gap-1 rounded-md px-1 font-semibold underline-offset-2 hover:underline"
        onClick={(e) => {
          e.stopPropagation();
          retry(from.place, to.place, leg.mode);
        }}
      >
        <RotateCw className="size-3" /> tentar de novo
      </button>
    </span>
  );
}

/** Connector between two stops: current transport + expandable comparison of all modes. */
export function LegRow({
  leg,
  from,
  to,
  onModeChange,
  showTimes = false,
}: {
  leg: ScheduledLeg;
  from: Activity;
  to: Activity;
  onModeChange: (m: TransportMode) => void;
  showTimes?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const color = MODES[leg.mode].color;
  return (
    <div className="relative pl-[27px]">
      {/* connector line */}
      <div className="absolute bottom-0 left-[14px] top-0 w-0 border-l-2" style={{ borderColor: color, borderStyle: leg.mode === "walk" || leg.mode === "bike" ? "dotted" : "solid", opacity: 0.55 }} />
      <button
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        data-leg-toggle=""
        className="group my-1 flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-[12.5px] text-muted transition hover:bg-ink/[.04]"
      >
        <span className="grid size-6 shrink-0 place-items-center rounded-full text-white" style={{ background: color }}>
          <ModeIcon mode={leg.mode} className="size-3.5" />
        </span>
        <span className="min-w-0 flex-1 truncate">
          <LegSummary leg={leg} from={from} to={to} />
        </span>
        {showTimes && leg.travelMin != null && (
          <span className="hidden shrink-0 tabular-nums sm:inline">
            {fromMin(leg.departure)} → {fromMin(leg.arrival)}
          </span>
        )}
        <ChevronDown className={cn("size-4 shrink-0 transition", open && "rotate-180")} />
      </button>
      {open && <LegDetails from={from} to={to} current={leg.mode} state={leg.state} onModeChange={onModeChange} />}
    </div>
  );
}

function LegDetails({ from, to, current, state, onModeChange }: { from: Activity; to: Activity; current: TransportMode; state: LegState | undefined; onModeChange: (m: TransportMode) => void }) {
  const ensure = useLegs((s) => s.ensureLeg);
  const legs = useLegs((s) => s.legs);
  useEffect(() => {
    for (const m of MODE_LIST) ensure(from.place, to.place, m);
  }, [from.place.lat, from.place.lng, to.place.lat, to.place.lng]); // eslint-disable-line react-hooks/exhaustive-deps

  const transit = state?.status === "ok" ? state.route.transit : undefined;
  const transitState = legs[legKey(from.place, to.place, "transit")];

  return (
    <div className="mb-2 ml-2 animate-fade-up rounded-xl border border-line bg-surface p-3 shadow-card">
      <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-muted">Como ir de {from.title || from.place.name}</p>
      <div className="grid grid-cols-2 gap-1.5">
        {MODE_LIST.map((m) => {
          const s = legs[legKey(from.place, to.place, m)];
          const active = m === current;
          return (
            <button
              key={m}
              onClick={() => onModeChange(m)}
              aria-pressed={active}
              className={cn(
                "flex items-start gap-2 rounded-lg border px-2.5 py-2 text-left transition",
                active ? "border-ink bg-ink/[.03]" : "border-line hover:border-ink/30",
              )}
            >
              <span className="mt-0.5" style={{ color: MODES[m].color }}>
                <ModeIcon mode={m} />
              </span>
              <span className="min-w-0 text-[12px] leading-tight">
                <span className="block font-semibold text-ink">{MODES[m].label}</span>
                <span className="block text-muted">
                  {!s || s.status === "loading"
                    ? "calculando…"
                    : s.status === "ok"
                      ? `${formatDuration(s.route.durationS)} · ${formatDistance(s.route.distanceM)}`
                      : s.status === "unavailable"
                        ? m === "transit"
                          ? "sem dados"
                          : "sem rota"
                        : "erro"}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      {current === "transit" && transit && <TransitSteps steps={transit.steps} />}

      {transitState?.status === "unavailable" && (
        <div className="mt-3 rounded-lg bg-sea/[.06] p-2.5">
          <p className="mb-2 text-[11.5px] text-muted">
            <b className="text-ink">Transporte público:</b> {transitState.reason} Enquanto isso, estações reais perto de {from.title || from.place.name}:
          </p>
          <NearbyStations at={from.place} max={2} />
        </div>
      )}
      <p className="mt-2 text-[10.5px] text-muted">Rotas calculadas por provedor de mapas (OSRM/Mapbox/Google). Tempos não incluem trânsito em tempo real.</p>
    </div>
  );
}

export function TransitSteps({ steps }: { steps: TransitStep[] }) {
  return (
    <ol className="mt-3 space-y-2 border-t border-line pt-3">
      {steps.map((s, i) =>
        s.kind === "walk" ? (
          <li key={i} className="flex items-center gap-2 text-[12px] text-muted">
            <ModeIcon mode="walk" className="size-3.5" /> Caminhar {formatDistance(s.distanceM)} · {formatDuration(s.durationS)}
          </li>
        ) : (
          <li key={i} className="flex gap-2 text-[12px]">
            <span
              className="mt-0.5 h-fit shrink-0 rounded-md px-1.5 py-0.5 text-[11px] font-bold"
              style={{ background: s.line?.color || "#2563D6", color: s.line?.textColor || "#fff" }}
            >
              {s.line?.shortName || s.line?.name || s.line?.vehicle || "Linha"}
            </span>
            <span className="min-w-0">
              <span className="block font-semibold">
                {s.departureStop} → {s.arrivalStop}
              </span>
              <span className="block text-muted">
                {s.headsign ? `Direção ${s.headsign} · ` : ""}
                {s.stopCount != null ? `${s.stopCount} paradas · ` : ""}
                {formatDuration(s.durationS)}
              </span>
            </span>
          </li>
        ),
      )}
    </ol>
  );
}
