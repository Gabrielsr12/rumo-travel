"use client";

import { ArrowRight, Check, Loader2, MapPin, Search } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Logo } from "@/components/layout/logo";
import { ModeIcon } from "@/components/transport/mode-icon";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { POPULAR_DESTINATIONS } from "@/lib/data/destinations";
import { useDebounced } from "@/lib/hooks/use-debounce";
import { geocodingService } from "@/lib/services/api";
import { useTrips } from "@/lib/store/trips";
import { addDays, daysBetween, toISODate } from "@/lib/time";
import { MAX_TRIP_DAYS } from "@/lib/trip-factory";
import { MODE_LIST, MODES } from "@/lib/transport";
import type { Destination, GeocodeResult, TransportMode } from "@/lib/types";
import { cn, flagEmoji, plural } from "@/lib/utils";

export default function NewTripPage() {
  const router = useRouter();
  const createTrip = useTrips((s) => s.createTrip);
  const [dest, setDest] = useState<Destination | null>(null);
  const [q, setQ] = useState("");
  const dq = useDebounced(q.trim(), 350);
  const [results, setResults] = useState<{ status: "idle" | "loading" | "ok" | "error"; items: GeocodeResult[]; error?: string }>({ status: "idle", items: [] });
  const today = toISODate(new Date());
  const [start, setStart] = useState(addDays(today, 30));
  const [end, setEnd] = useState(addDays(today, 34));
  const [name, setName] = useState("");
  const [mode, setMode] = useState<TransportMode>("walk");

  useEffect(() => {
    if (dq.length < 2 || (dest && dq === dest.name)) {
      setResults({ status: "idle", items: [] });
      return;
    }
    const ctrl = new AbortController();
    setResults((r) => ({ ...r, status: "loading" }));
    geocodingService
      .search(dq, { placesOnly: true, signal: ctrl.signal })
      .then((items) => setResults({ status: "ok", items }))
      .catch((e) => (e as Error).name !== "AbortError" && setResults({ status: "error", items: [], error: (e as Error).message }));
    return () => ctrl.abort();
  }, [dq, dest]);

  const nDays = daysBetween(start, end) + 1;
  const dateError = !start || !end ? "Informe as datas" : nDays < 1 ? "A volta precisa ser depois da ida" : nDays > MAX_TRIP_DAYS ? `Máximo de ${MAX_TRIP_DAYS} dias por viagem` : null;
  const canCreate = !!dest && !dateError;
  const finalName = useMemo(() => name.trim() || (dest ? `Minha viagem para ${dest.name}` : ""), [name, dest]);

  function choose(d: Destination) {
    setDest(d);
    setQ(d.name);
    setResults({ status: "idle", items: [] });
  }

  function create() {
    if (!dest || dateError) return;
    const id = createTrip({ name: finalName, destination: dest, startDate: start, endDate: end, defaultMode: mode });
    router.push(`/trips/${id}/plan`);
  }

  return (
    <div className="min-h-dvh">
      <header className="mx-auto flex h-16 max-w-3xl items-center justify-between px-5">
        <Logo href="/trips" />
        <Link href="/trips" className="text-sm font-semibold text-muted hover:text-ink">
          Cancelar
        </Link>
      </header>
      <main className="mx-auto max-w-3xl px-5 pb-16 pt-4">
        <h1 className="font-display text-3xl font-extrabold sm:text-4xl">Nova viagem</h1>
        <p className="mt-1 text-muted">Três detalhes e você já começa a montar o roteiro no mapa.</p>

        <ol className="mt-8 space-y-6">
          <Step n={1} title="Para onde você quer viajar?" done={!!dest}>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
              <Input
                className="h-12 rounded-2xl pl-10 text-base"
                placeholder="Cidade ou país"
                value={q}
                onChange={(e) => {
                  setQ(e.target.value);
                  if (dest && e.target.value !== dest.name) setDest(null);
                }}
                aria-label="Destino"
                autoFocus
              />
              {results.status === "loading" && <Loader2 className="absolute right-3.5 top-1/2 size-4 -translate-y-1/2 animate-spin text-muted" />}
              {(results.status === "ok" || results.status === "error") && (
                <ul className="absolute inset-x-0 top-[calc(100%+6px)] z-20 max-h-72 overflow-y-auto rounded-2xl border border-line bg-surface p-1.5 shadow-float">
                  {results.status === "error" && <li className="p-3 text-sm text-danger">{results.error}</li>}
                  {results.status === "ok" && !results.items.length && <li className="p-3 text-sm text-muted">Nenhuma cidade encontrada.</li>}
                  {results.items.map((r) => (
                    <li key={r.id}>
                      <button
                        className="flex w-full items-center gap-3 rounded-xl p-2.5 text-left hover:bg-ink/[.04]"
                        onClick={() => choose({ name: r.name, country: r.country, countryCode: r.countryCode, center: { lat: r.lat, lng: r.lng } })}
                      >
                        <span className="text-xl">{flagEmoji(r.countryCode)}</span>
                        <span className="min-w-0">
                          <span className="block font-semibold">{r.name}</span>
                          <span className="block truncate text-[12px] text-muted">{r.label}</span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {POPULAR_DESTINATIONS.map((d) => (
                <button key={d.name} onClick={() => choose(d)} className={cn("chip", dest?.name === d.name && "border-ink bg-ink text-white")}>
                  <span>{d.emoji}</span> {d.name}
                </button>
              ))}
            </div>
            {dest && (
              <p className="mt-3 flex items-center gap-1.5 text-sm text-leaf">
                <MapPin className="size-4" /> {flagEmoji(dest.countryCode)} {dest.name}
                {dest.country && dest.country !== dest.name ? `, ${dest.country}` : ""}
              </p>
            )}
          </Step>

          <Step n={2} title="Quando?" done={!dateError}>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="start">Ida</Label>
                <Input id="start" type="date" value={start} onChange={(e) => setStart(e.target.value)} />
              </div>
              <div>
                <Label htmlFor="end">Volta</Label>
                <Input id="end" type="date" value={end} min={start} onChange={(e) => setEnd(e.target.value)} />
              </div>
            </div>
            <p className={cn("mt-2 text-sm", dateError ? "text-danger" : "text-muted")}>{dateError ?? plural(nDays, "dia", "dias") + " de viagem"}</p>
          </Step>

          <Step n={3} title="Como você prefere se deslocar?" done>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {MODE_LIST.map((m) => (
                <button
                  key={m}
                  onClick={() => setMode(m)}
                  aria-pressed={mode === m}
                  className={cn("flex items-center gap-2 rounded-xl border px-3 py-3 text-sm font-semibold transition", mode === m ? "border-ink bg-ink text-white" : "border-line bg-surface hover:border-ink/30")}
                >
                  <ModeIcon mode={m} /> {MODES[m].label}
                </button>
              ))}
            </div>
            <p className="mt-2 text-[12.5px] text-muted">Dá para trocar a qualquer momento e escolher trecho a trecho.</p>
            <div className="mt-4">
              <Label htmlFor="name">Nome da viagem (opcional)</Label>
              <Input id="name" value={name} placeholder={finalName || "Minha viagem"} onChange={(e) => setName(e.target.value)} />
            </div>
          </Step>
        </ol>

        <div className="sticky bottom-4 mt-10 flex justify-end">
          <Button size="lg" variant="accent" disabled={!canCreate} onClick={create} className="shadow-float">
            Criar e abrir o mapa <ArrowRight />
          </Button>
        </div>
      </main>
    </div>
  );
}

function Step({ n, title, done, children }: { n: number; title: string; done?: boolean; children: React.ReactNode }) {
  return (
    <li className="card p-5 sm:p-6">
      <div className="mb-4 flex items-center gap-3">
        <span className={cn("grid size-7 place-items-center rounded-full text-[13px] font-bold", done ? "bg-leaf text-white" : "bg-ink/[.07] text-ink")}>
          {done ? <Check className="size-4" /> : n}
        </span>
        <h2 className="font-display text-lg font-bold">{title}</h2>
      </div>
      {children}
    </li>
  );
}
