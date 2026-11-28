"use client";

import { ArrowRight, CalendarDays, Pencil } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { MapView } from "@/components/map/map-view";
import type { MapMarker, MapRoute } from "@/components/map/types";
import { AlertsList } from "@/components/trip/day-agenda";
import { TripBar } from "@/components/trip/trip-bar";
import { TripGate } from "@/components/trip/trip-gate";
import { Button } from "@/components/ui/button";
import { DataNote } from "@/components/ui/data-note";
import { Dialog, DialogContent, DialogFooter } from "@/components/ui/dialog";
import { Input, Label } from "@/components/ui/input";
import { CATEGORIES } from "@/lib/categories";
import { dayColor } from "@/lib/day-colors";
import { useTripStats } from "@/lib/hooks/use-legs";
import { computeAlerts } from "@/lib/planner/alerts";
import type { TripStats } from "@/lib/planner/stats";
import { useTrips } from "@/lib/store/trips";
import { daysBetween, formatDateRange, formatDayLabel, fromMin, toISODate } from "@/lib/time";
import { MAX_TRIP_DAYS } from "@/lib/trip-factory";
import type { Trip } from "@/lib/types";
import { flagEmoji, formatDistance, formatMinutes, formatMoney, plural } from "@/lib/utils";

export default function TripDashboardPage() {
  return <TripGate>{(trip) => <Dashboard trip={trip} />}</TripGate>;
}

function Dashboard({ trip }: { trip: Trip }) {
  const stats = useTripStats(trip);
  const [editing, setEditing] = useState(false);
  const alerts = useMemo(() => (stats ? trip.days.flatMap((d, i) => computeAlerts(d, stats.schedules[i])) : []), [trip.days, stats]);
  const budgetTotal = trip.budget.expenses.reduce((a, e) => a + e.amount, 0);

  return (
    <div className="min-h-dvh pb-16">
      <TripBar trip={trip} />
      <main className="mx-auto max-w-[1240px] px-4 py-6 sm:px-5 sm:py-8">
        <section className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-5xl">{flagEmoji(trip.destination.countryCode)}</p>
            <h1 className="mt-2 font-display text-3xl font-extrabold sm:text-[40px] sm:leading-[1.1]">{trip.name}</h1>
            <p className="mt-1 flex items-center gap-2 text-muted">
              <CalendarDays className="size-4" /> {formatDateRange(trip.startDate, trip.endDate)}
              <button onClick={() => setEditing(true)} className="ml-1 inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[13px] font-semibold text-ink hover:bg-ink/5">
                <Pencil className="size-3.5" /> Editar
              </button>
            </p>
          </div>
          <Button asChild size="lg" variant="accent">
            <Link href={`/trips/${trip.id}/plan`}>
              Abrir mapa e roteiro <ArrowRight />
            </Link>
          </Button>
        </section>

        <StatGrid trip={trip} stats={stats} budgetTotal={budgetTotal} />

        <div className="mt-6 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
          <div className="space-y-6">
            <NextUp trip={trip} stats={stats} />
            <section className="card overflow-hidden">
              <div className="flex items-center justify-between p-5 pb-3">
                <h2 className="font-display text-lg font-bold">Previsão do roteiro</h2>
                <Link href={`/trips/${trip.id}/plan`} className="text-sm font-semibold text-accent-ink hover:underline">
                  Editar roteiro
                </Link>
              </div>
              <ol className="divide-y divide-line">
                {trip.days.map((d, i) => {
                  const s = stats?.schedules[i];
                  const dayAlerts = alerts.filter((a) => a.dayId === d.id && a.level !== "info").length;
                  return (
                    <li key={d.id} className="flex gap-4 px-5 py-4">
                      <div className="w-14 shrink-0">
                        <p className="font-display text-sm font-bold" style={{ color: dayColor(i) }}>
                          Dia {i + 1}
                        </p>
                        <p className="text-[12px] capitalize text-muted">{formatDayLabel(d.date)}</p>
                      </div>
                      <div className="min-w-0 flex-1">
                        {d.items.length ? (
                          <>
                            <p className="text-[12px] tabular-nums text-muted">
                              {s && `${fromMin(s.dayStart)} – ${fromMin(s.dayEnd)}`}
                              {s && s.distanceM > 0 && ` · ${formatDistance(s.distanceM)} de deslocamento`}
                              {dayAlerts > 0 && <span className="ml-1 font-semibold text-danger"> · {plural(dayAlerts, "alerta", "alertas")}</span>}
                            </p>
                            <p className="mt-1 flex flex-wrap gap-1.5">
                              {d.items.map((a) => (
                                <span key={a.id} className="inline-flex max-w-[220px] items-center gap-1 truncate rounded-lg bg-paper px-2 py-1 text-[12.5px]">
                                  {CATEGORIES[a.place.category].emoji} <span className="truncate">{a.title || a.place.name}</span>
                                </span>
                              ))}
                            </p>
                          </>
                        ) : (
                          <p className="text-sm text-muted">Dia livre</p>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ol>
            </section>
          </div>
          <div className="space-y-6">
            <MiniMap trip={trip} stats={stats} />
            {alerts.length > 0 && (
              <section className="card p-5">
                <h2 className="mb-3 font-display text-lg font-bold">Pontos de atenção</h2>
                <AlertsList alerts={alerts.filter((a) => a.level !== "info")} compact max={5} />
                {alerts.every((a) => a.level === "info") && <p className="text-sm text-muted">Nada crítico. 👌</p>}
              </section>
            )}
            <BudgetCard trip={trip} total={budgetTotal} />
          </div>
        </div>
      </main>
      <EditTripDialog trip={trip} open={editing} onOpenChange={setEditing} />
    </div>
  );
}

function StatGrid({ trip, stats, budgetTotal }: { trip: Trip; stats: TripStats | null; budgetTotal: number }) {
  const loading = !stats || stats.loadingLegs > 0;
  const tile = (emoji: string, value: React.ReactNode, label: string) => (
    <div className="card p-4">
      <p className="text-xl">{emoji}</p>
      <p className="mt-2 font-display text-2xl font-extrabold tabular-nums">{value}</p>
      <p className="text-[12.5px] text-muted">{label}</p>
    </div>
  );
  const val = (n: string) => (loading ? <span className="text-muted/60">…</span> : n);
  return (
    <section className="mt-8">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {tile("📍", stats?.places ?? "…", "lugares")}
        {tile("📅", trip.days.length, trip.days.length === 1 ? "dia" : "dias")}
        {tile("🚶", val(formatDistance(stats?.byMode.walk.distanceM ?? 0)), "caminhando")}
        {tile("🚇", stats?.byMode.transit.legs ?? "…", "trechos de transporte público")}
        {tile("🚗", stats?.byMode.car.legs ?? "…", "deslocamentos de carro")}
        {tile("💰", budgetTotal ? formatMoney(budgetTotal, trip.budget.currency) : "—", "orçamento estimado")}
      </div>
      <div className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-[13px] text-muted">
        <span>
          Distância total: <b className="text-ink">{val(formatDistance(stats?.totalDistanceM ?? 0))}</b>
        </span>
        <span>
          Tempo de deslocamento: <b className="text-ink">{val(formatMinutes(stats?.totalTravelMin ?? 0))}</b>
        </span>
        {stats && stats.loadingLegs > 0 && <span>Calculando {plural(stats.loadingLegs, "trecho", "trechos")}…</span>}
        {stats && stats.unknownLegs > 0 && <span>{plural(stats.unknownLegs, "trecho sem dados de rota (não incluído)", "trechos sem dados de rota (não incluídos)")}</span>}
      </div>
    </section>
  );
}

function NextUp({ trip, stats }: { trip: Trip; stats: TripStats | null }) {
  const today = toISODate(new Date());
  const now = new Date();
  const nowMin = now.getHours() * 60 + now.getMinutes();
  let content: React.ReactNode;
  const firstDayIdx = trip.days.findIndex((d) => d.items.length);
  if (firstDayIdx < 0) {
    content = <p className="text-muted">Adicione lugares ao roteiro para ver a próxima atividade.</p>;
  } else if (today < trip.startDate) {
    const d = trip.days[firstDayIdx];
    const it = stats?.schedules[firstDayIdx]?.items[0];
    const n = daysBetween(today, trip.startDate);
    content = (
      <>
        <p className="text-sm text-muted">Primeira atividade · faltam {plural(n, "dia", "dias")}</p>
        <p className="mt-1 font-display text-xl font-bold">
          {CATEGORIES[d.items[0].place.category].emoji} {d.items[0].title || d.items[0].place.name}
        </p>
        <p className="text-sm text-muted">
          Dia {firstDayIdx + 1} · {formatDayLabel(d.date)} {it ? `às ${fromMin(it.start)}` : ""}
        </p>
      </>
    );
  } else if (today > trip.endDate) {
    content = <p className="font-semibold">Viagem concluída. Que tal planejar a próxima? ✈️</p>;
  } else {
    const di = trip.days.findIndex((d) => d.date === today);
    const sched = stats?.schedules[di];
    const next = sched?.items.find((i) => i.end > nowMin);
    content = next ? (
      <>
        <p className="text-sm text-muted">Hoje, {next.start > nowMin ? `às ${fromMin(next.start)}` : "agora"}</p>
        <p className="mt-1 font-display text-xl font-bold">
          {CATEGORIES[next.activity.place.category].emoji} {next.activity.title || next.activity.place.name}
        </p>
      </>
    ) : (
      <p className="text-muted">Nada mais planejado para hoje.</p>
    );
  }
  return (
    <section className="card flex items-center gap-4 p-5">
      <div className="grid size-12 shrink-0 place-items-center rounded-2xl bg-accent-soft text-xl">⏭️</div>
      <div className="min-w-0 flex-1">{content}</div>
      <Button asChild variant="outline" size="sm" className="hidden sm:inline-flex">
        <Link href={`/trips/${trip.id}/plan`}>Ver agenda</Link>
      </Button>
    </section>
  );
}

function MiniMap({ trip, stats }: { trip: Trip; stats: TripStats | null }) {
  const { markers, routes } = useMemo(() => {
    const markers: MapMarker[] = [];
    const routes: MapRoute[] = [];
    trip.days.forEach((d, di) => {
      d.items.forEach((a, i) => {
        markers.push({ id: a.id, lat: a.place.lat, lng: a.place.lng, title: a.title || a.place.name, variant: "stop", label: String(i + 1), color: dayColor(di) });
        if (i === 0) return;
        const st = stats?.schedules[di]?.items[i]?.leg?.state;
        const prev = d.items[i - 1].place;
        routes.push(
          st?.status === "ok" && st.route.geometry.length > 1
            ? { id: `${a.id}`, coords: st.route.geometry, color: dayColor(di), weight: 4 }
            : { id: `${a.id}`, coords: [[prev.lat, prev.lng], [a.place.lat, a.place.lng]], color: dayColor(di), estimated: true },
        );
      });
    });
    return { markers, routes };
  }, [trip.days, stats]);
  return (
    <section className="card overflow-hidden">
      <Link href={`/trips/${trip.id}/plan`} className="relative block h-72" aria-label="Abrir mapa da viagem">
        <MapView markers={markers} routes={routes} fitKey={`mini:${trip.id}:${markers.length}`} center={trip.destination.center} interactive={false} />
        <span className="absolute bottom-3 left-3 z-[500] rounded-full bg-surface px-3 py-1.5 text-[12px] font-bold shadow-float">Abrir mapa →</span>
      </Link>
    </section>
  );
}

function BudgetCard({ trip, total }: { trip: Trip; total: number }) {
  const paid = trip.budget.expenses.filter((e) => e.status === "paid").reduce((a, e) => a + e.amount, 0);
  const limit = trip.budget.limit;
  const pct = limit ? Math.min(100, (total / limit) * 100) : 0;
  return (
    <section className="card p-5">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-lg font-bold">Orçamento</h2>
        <Link href={`/trips/${trip.id}/budget`} className="text-sm font-semibold text-accent-ink hover:underline">
          Detalhes
        </Link>
      </div>
      {limit || total ? (
        <>
          <p className="mt-3 font-display text-2xl font-extrabold">
            {formatMoney(total, trip.budget.currency)}
            {limit > 0 && <span className="text-base font-semibold text-muted"> de {formatMoney(limit, trip.budget.currency)}</span>}
          </p>
          {limit > 0 && (
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-ink/[.07]">
              <div className="h-full rounded-full" style={{ width: `${pct}%`, background: total > limit ? "rgb(var(--danger))" : "rgb(var(--leaf))" }} />
            </div>
          )}
          <p className="mt-2 text-[13px] text-muted">{formatMoney(paid, trip.budget.currency)} já pago</p>
        </>
      ) : (
        <p className="mt-2 text-sm text-muted">Defina um orçamento e acompanhe gastos planejados e realizados.</p>
      )}
    </section>
  );
}

function EditTripDialog({ trip, open, onOpenChange }: { trip: Trip; open: boolean; onOpenChange: (o: boolean) => void }) {
  const updateTrip = useTrips((s) => s.updateTrip);
  const setDates = useTrips((s) => s.setDates);
  const [name, setName] = useState(trip.name);
  const [start, setStart] = useState(trip.startDate);
  const [end, setEnd] = useState(trip.endDate);
  const n = daysBetween(start, end) + 1;
  const error = n < 1 ? "A volta precisa ser depois da ida" : n > MAX_TRIP_DAYS ? `Máximo de ${MAX_TRIP_DAYS} dias` : null;
  const removedDays = trip.days.filter((d) => (d.date < start || d.date > end) && d.items.length > 0);

  return (
    <Dialog open={open} onOpenChange={(o) => (onOpenChange(o), o && (setName(trip.name), setStart(trip.startDate), setEnd(trip.endDate)))}>
      <DialogContent title="Editar viagem">
        <div className="space-y-4">
          <div>
            <Label htmlFor="trip-name">Nome</Label>
            <Input id="trip-name" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="trip-start">Ida</Label>
              <Input id="trip-start" type="date" value={start} onChange={(e) => setStart(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="trip-end">Volta</Label>
              <Input id="trip-end" type="date" value={end} min={start} onChange={(e) => setEnd(e.target.value)} />
            </div>
          </div>
          {error && <p className="text-sm text-danger">{error}</p>}
          {!error && removedDays.length > 0 && (
            <DataNote>
              {plural(removedDays.length, "dia com atividades fica", "dias com atividades ficam")} fora das novas datas. As atividades serão movidas para “Sem dia definido”, nada é apagado.
            </DataNote>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button
            disabled={!!error || !name.trim()}
            onClick={() => {
              updateTrip(trip.id, { name: name.trim() });
              if (start !== trip.startDate || end !== trip.endDate) setDates(trip.id, start, end);
              onOpenChange(false);
              toast.success("Viagem atualizada");
            }}
          >
            Salvar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
