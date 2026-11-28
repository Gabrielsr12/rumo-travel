"use client";

import { CalendarDays, Compass, ListOrdered, Map as MapIcon, Search } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { MapView } from "@/components/map/map-view";
import { DiscoverPanel } from "@/components/places/discover-panel";
import { PlaceSearch } from "@/components/places/place-search";
import { DayTools } from "@/components/route/day-tools";
import { DroppableChip, ItineraryDnd, SectionList, type Section } from "@/components/route/itinerary-board";
import { AlertsList, DayAgenda } from "@/components/trip/day-agenda";
import { TripBar } from "@/components/trip/trip-bar";
import { ModeIcon } from "@/components/transport/mode-icon";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Segmented } from "@/components/ui/segmented";
import { dayColor } from "@/lib/day-colors";
import { coordKey } from "@/lib/geo";
import { useTripStats } from "@/lib/hooks/use-legs";
import { useMediaQuery } from "@/lib/hooks/use-media-query";
import { computeAlerts } from "@/lib/planner/alerts";
import { useLegs } from "@/lib/store/legs";
import { usePlannerUI, type PlannerTab } from "@/lib/store/planner-ui";
import { useTrips } from "@/lib/store/trips";
import { formatDayLabel } from "@/lib/time";
import { MODE_LIST, MODES } from "@/lib/transport";
import type { Trip } from "@/lib/types";
import { cn } from "@/lib/utils";
import { BottomSheet, sheetVisiblePx } from "./bottom-sheet";
import { useMapLayers } from "./use-map-layers";

export function Planner({ trip }: { trip: Trip }) {
  const ui = usePlannerUI();
  const isDesktop = useMediaQuery("(min-width: 1024px)", true);
  const stats = useTripStats(trip);
  const schedules = useMemo(() => stats?.schedules ?? [], [stats]);
  const stationsCache = useLegs((s) => s.stations);
  const headerRef = useRef<HTMLDivElement>(null);
  const [headerH, setHeaderH] = useState(96);
  const [vh, setVh] = useState(800);

  // Reset per-trip UI and start on the first day.
  useEffect(() => {
    usePlannerUI.getState().reset();
    usePlannerUI.getState().set({ dayId: trip.days[0]?.id ?? "all", fitNonce: 1 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trip.id]);

  // Keep the selected day valid if dates change.
  useEffect(() => {
    if (ui.dayId !== "all" && ui.dayId !== "inbox" && !trip.days.some((d) => d.id === ui.dayId)) ui.set({ dayId: trip.days[0]?.id ?? "all" });
  }, [trip.days, ui]);

  useEffect(() => {
    const el = headerRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setHeaderH(el.offsetHeight));
    ro.observe(el);
    const r = () => setVh(window.innerHeight);
    r();
    window.addEventListener("resize", r);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", r);
    };
  }, []);

  const dayIndex = trip.days.findIndex((d) => d.id === ui.dayId);
  const day = dayIndex >= 0 ? trip.days[dayIndex] : undefined;

  const alertsByDay = useMemo(
    () =>
      trip.days.map((d, i) => {
        const s = schedules[i];
        if (!s) return [];
        return computeAlerts(d, s, {
          stationsNear: (activityId) => {
            const a = d.items.find((x) => x.id === activityId);
            const st = a ? stationsCache[coordKey(a.place)] : undefined;
            return st?.status === "ok" ? st.stations : undefined;
          },
        });
      }),
    [trip.days, schedules, stationsCache],
  );

  const { markers, routes } = useMapLayers(trip, schedules);

  function onMarkerClick(id: string) {
    const [kind, ...rest] = id.split(":");
    const ref = rest.join(":");
    if (kind === "stop") ui.set({ selectedActivityId: ref, selectedPoiId: null });
    else if (kind === "poi") ui.set({ selectedPoiId: ref, tab: "descobrir", ...(isDesktop ? {} : { sheet: "half" as const }) });
    else if (kind === "search") ui.set({ selectedPoiId: ref });
  }

  // Scroll the selected activity into view in the list.
  useEffect(() => {
    if (!ui.selectedActivityId) return;
    const t = setTimeout(() => {
      document.querySelector(`[data-activity="${ui.selectedActivityId}"]`)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }, 50);
    return () => clearTimeout(t);
  }, [ui.selectedActivityId]);

  const fitKey = `${trip.id}:${ui.dayId}:${ui.fitNonce}`;
  const mobileTab: "mapa" | "roteiro" | "dia" = ui.sheet === "peek" ? "mapa" : ui.tab === "dia" ? "dia" : "roteiro";

  const panel = <PanelContent trip={trip} schedules={schedules} alertsByDay={alertsByDay} isDesktop={isDesktop} />;

  const defaultModeMenu = <DefaultModeMenu trip={trip} />;

  if (isDesktop) {
    return (
      <div className="flex h-dvh flex-col">
        <div ref={headerRef}>
          <TripBar trip={trip} right={defaultModeMenu} />
        </div>
        <div className="flex min-h-0 flex-1">
          <aside className="flex w-[440px] shrink-0 flex-col border-r border-line bg-paper xl:w-[480px]" aria-label="Roteiro">
            {panel}
          </aside>
          <main className="relative min-w-0 flex-1">
            <MapView markers={markers} routes={routes} fitKey={fitKey} focus={ui.focus} center={trip.destination.center} onMarkerClick={onMarkerClick} onViewChange={(v) => ui.set({ view: v })} />
            <div className="pointer-events-none absolute inset-x-0 top-0 z-[500] flex items-start gap-3 p-4">
              <div className="pointer-events-auto w-full max-w-md">
                <PlaceSearch trip={trip} near={ui.view?.center} />
              </div>
              <MapLegend trip={trip} />
            </div>
          </main>
        </div>
      </div>
    );
  }

  const top = headerH;
  const padBottom = sheetVisiblePx(ui.sheet, vh, top);
  return (
    <div className="h-dvh overflow-hidden">
      <div ref={headerRef} className="relative z-[600]">
        <TripBar trip={trip} right={defaultModeMenu} />
      </div>
      <div className="fixed inset-x-0 bottom-0" style={{ top }}>
        <MapView
          markers={markers}
          routes={routes}
          fitKey={`${fitKey}:${ui.sheet === "peek" ? "p" : "o"}`}
          focus={ui.focus}
          center={trip.destination.center}
          onMarkerClick={onMarkerClick}
          onViewChange={(v) => ui.set({ view: v })}
          padBottom={Math.min(padBottom, vh * 0.55)}
        />
        <div className="absolute inset-x-0 top-3 z-[550] flex justify-center px-3">
          <div className="flex items-center gap-2 rounded-2xl bg-surface/95 p-1 shadow-float backdrop-blur">
            <Segmented<"mapa" | "roteiro" | "dia">
              ariaLabel="Modo de visualização"
              value={mobileTab}
              onChange={(v) => {
                if (v === "mapa") ui.set({ sheet: "peek" });
                else ui.set({ tab: v as PlannerTab, sheet: ui.sheet === "peek" ? "half" : ui.sheet });
              }}
              options={[
                { value: "mapa", label: "Mapa", icon: <MapIcon /> },
                { value: "roteiro", label: "Roteiro", icon: <ListOrdered /> },
                { value: "dia", label: "Dia", icon: <CalendarDays /> },
              ]}
            />
            <button
              onClick={() => ui.set({ tab: "descobrir", sheet: "full" })}
              aria-label="Buscar e descobrir lugares"
              className={cn("grid size-8 place-items-center rounded-lg", ui.tab === "descobrir" && ui.sheet !== "peek" ? "bg-ink text-white" : "text-muted")}
            >
              <Search className="size-4" />
            </button>
          </div>
        </div>
      </div>
      <BottomSheet snap={ui.sheet} onSnap={(s) => ui.set({ sheet: s })} top={top}>
        {panel}
      </BottomSheet>
    </div>
  );
}

function DefaultModeMenu({ trip }: { trip: Trip }) {
  const update = useTrips((s) => s.updateTrip);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="flex h-9 items-center gap-1.5 rounded-xl border border-line bg-surface px-2.5 text-[13px] font-semibold transition hover:border-ink/30" aria-label="Transporte padrão">
        <span style={{ color: MODES[trip.defaultMode].color }}>
          <ModeIcon mode={trip.defaultMode} />
        </span>
        <span className="hidden sm:inline">{MODES[trip.defaultMode].short}</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel>Transporte padrão da viagem</DropdownMenuLabel>
        {MODE_LIST.map((m) => (
          <DropdownMenuItem key={m} onSelect={() => update(trip.id, { defaultMode: m })}>
            <span style={{ color: MODES[m].color }}>
              <ModeIcon mode={m} />
            </span>
            {MODES[m].label}
            {trip.defaultMode === m && <span className="ml-auto text-xs font-bold text-accent">atual</span>}
          </DropdownMenuItem>
        ))}
        <p className="max-w-[240px] px-2.5 pb-2 pt-1 text-[11px] text-muted">Trechos sem escolha própria usam este meio. Você pode mudar trecho a trecho no roteiro.</p>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function MapLegend({ trip }: { trip: Trip }) {
  const ui = usePlannerUI();
  if (ui.dayId === "all") {
    return (
      <div className="pointer-events-auto ml-auto hidden max-w-[220px] rounded-2xl bg-surface/95 p-3 text-[12px] shadow-float backdrop-blur xl:block">
        <p className="mb-1.5 font-bold">Todos os dias</p>
        {trip.days.map((d, i) => (
          <p key={d.id} className="flex items-center gap-2 py-0.5">
            <span className="size-2.5 rounded-full" style={{ background: dayColor(i) }} /> Dia {i + 1} · {formatDayLabel(d.date)}
          </p>
        ))}
      </div>
    );
  }
  return (
    <div className="pointer-events-auto ml-auto hidden rounded-2xl bg-surface/95 p-3 text-[12px] shadow-float backdrop-blur xl:block">
      {MODE_LIST.map((m) => (
        <p key={m} className="flex items-center gap-2 py-0.5">
          <svg width="22" height="6" aria-hidden>
            <line x1="1" y1="3" x2="21" y2="3" stroke={MODES[m].color} strokeWidth="3" strokeDasharray={MODES[m].dash} strokeLinecap="round" />
          </svg>
          {MODES[m].label}
        </p>
      ))}
      <p className="flex items-center gap-2 py-0.5 text-muted">
        <svg width="22" height="6" aria-hidden>
          <line x1="1" y1="3" x2="21" y2="3" stroke="#686C74" strokeWidth="2" strokeDasharray="4 6" />
        </svg>
        Sem rota (linha reta)
      </p>
    </div>
  );
}

function PanelContent({
  trip,
  schedules,
  alertsByDay,
  isDesktop,
}: {
  trip: Trip;
  schedules: NonNullable<ReturnType<typeof useTripStats>>["schedules"];
  alertsByDay: ReturnType<typeof computeAlerts>[];
  isDesktop: boolean;
}) {
  const ui = usePlannerUI();
  const dayIndex = trip.days.findIndex((d) => d.id === ui.dayId);
  const day = dayIndex >= 0 ? trip.days[dayIndex] : undefined;
  const openDiscover = () => ui.set({ tab: "descobrir", sheet: isDesktop ? ui.sheet : "full" });

  const sections: Section[] = useMemo(() => {
    const daySections: Section[] = trip.days.map((d, i) => ({
      id: d.id,
      dayIndex: i,
      title: `Dia ${i + 1}`,
      subtitle: formatDayLabel(d.date),
      date: d.date,
      startTime: d.startTime,
      items: d.items,
      schedule: schedules[i],
    }));
    const inbox: Section = { id: "inbox", dayIndex: -1, title: "Sem dia definido", items: trip.inbox };
    if (ui.dayId === "all") return [...daySections, inbox];
    if (ui.dayId === "inbox") return [inbox];
    return daySections.filter((s) => s.id === ui.dayId);
  }, [trip.days, trip.inbox, schedules, ui.dayId]);

  const totalAlerts = alertsByDay.reduce((n, a) => n + a.filter((x) => x.level !== "info").length, 0);

  return (
    <ItineraryDnd trip={trip}>
      {/* Day strip */}
      <div className="shrink-0 border-b border-line">
        <div className="no-scrollbar flex gap-1.5 overflow-x-auto px-4 py-3">
          <DroppableChip id="all-days" active={ui.dayId === "all"} onClick={() => ui.set({ dayId: "all", preview: null, fitNonce: ui.fitNonce + 1 })}>
            <span className="text-[13px] font-bold">Todos</span>
          </DroppableChip>
          {trip.days.map((d, i) => {
            const issues = alertsByDay[i]?.filter((a) => a.level === "danger").length ?? 0;
            return (
              <DroppableChip key={d.id} id={d.id} active={ui.dayId === d.id} onClick={() => ui.set({ dayId: d.id, preview: null, fitNonce: ui.fitNonce + 1 })}>
                <span className="size-2 rounded-full" style={{ background: dayColor(i) }} />
                <span className="leading-tight">
                  <span className="block text-[13px] font-bold">Dia {i + 1}</span>
                  <span className={cn("block text-[11px]", ui.dayId === d.id ? "text-white/70" : "text-muted")}>
                    {formatDayLabel(d.date)} · {d.items.length}
                  </span>
                </span>
                {issues > 0 && <span className="grid size-4 place-items-center rounded-full bg-danger text-[10px] font-bold text-white">{issues}</span>}
              </DroppableChip>
            );
          })}
          <DroppableChip id="inbox" active={ui.dayId === "inbox"} onClick={() => ui.set({ dayId: "inbox", preview: null })}>
            <span className="leading-tight">
              <span className="block text-[13px] font-bold">Sem dia</span>
              <span className={cn("block text-[11px]", ui.dayId === "inbox" ? "text-white/70" : "text-muted")}>{trip.inbox.length} salvos</span>
            </span>
          </DroppableChip>
        </div>
        {isDesktop && (
          <div className="px-4 pb-3">
            <Segmented<PlannerTab>
              className="w-full"
              ariaLabel="Seções do painel"
              value={ui.tab}
              onChange={(v) => ui.set({ tab: v })}
              options={[
                { value: "roteiro", label: "Roteiro", icon: <ListOrdered /> },
                { value: "dia", label: "Agenda do dia", icon: <CalendarDays /> },
                { value: "descobrir", label: "Descobrir", icon: <Compass /> },
              ]}
            />
          </div>
        )}
      </div>

      <div className={cn("min-h-0 flex-1", isDesktop && "scrollbar-thin overflow-y-auto px-4 pb-10")}>
        <div className="space-y-4 pt-4">
          {ui.tab === "descobrir" ? (
            <DiscoverPanel trip={trip} date={day?.date ?? trip.days[0]?.date} showSearch={!isDesktop} />
          ) : ui.tab === "dia" ? (
            (day ? [{ d: day, i: dayIndex }] : trip.days.map((d, i) => ({ d, i }))).map(({ d, i }) => (
              <div key={d.id} className="space-y-3">
                <DayHeading index={i} date={d.date} />
                <AlertsList alerts={alertsByDay[i] ?? []} />
                <DayAgenda day={d} dayIndex={i} schedule={schedules[i] ?? null} />
              </div>
            ))
          ) : (
            <>
              {ui.dayId === "all" && totalAlerts > 0 && (
                <p className="rounded-xl bg-warn/10 px-3 py-2 text-[12.5px] font-semibold text-[#8a5a00]">
                  {totalAlerts} ponto(s) de atenção no roteiro — abra cada dia para ver.
                </p>
              )}
              {sections.map((s) => (
                <div key={s.id} className="space-y-3" data-section={s.id}>
                  {(ui.dayId === "all" || s.id === "inbox") && (s.id === "inbox" ? <p className="px-1 font-display text-[15px] font-bold">Sem dia definido</p> : <DayHeading index={s.dayIndex} date={s.date!} count={s.items.length} />)}
                  {day && s.id === day.id && (
                    <>
                      <DayHeading index={dayIndex} date={day.date} count={day.items.length} />
                      <DayTools trip={trip} day={day} dayIndex={dayIndex} />
                      <AlertsList alerts={alertsByDay[dayIndex] ?? []} compact max={3} />
                    </>
                  )}
                  <SectionList trip={trip} section={s} onAddPlaces={openDiscover} />
                </div>
              ))}
              <p className="px-1 pt-2 text-[11px] text-muted">Dica: arraste pelo ⋮⋮ para reordenar, ou solte sobre um dia acima para mudar o dia. Tudo é salvo automaticamente neste navegador.</p>
            </>
          )}
        </div>
      </div>
    </ItineraryDnd>
  );
}

function DayHeading({ index, date, count }: { index: number; date: string; count?: number }) {
  return (
    <div className="flex items-baseline gap-2 px-1">
      <span className="size-2.5 translate-y-[-1px] rounded-full" style={{ background: dayColor(index) }} />
      <h2 className="font-display text-[17px] font-bold">Dia {index + 1}</h2>
      <span className="text-[13px] capitalize text-muted">{new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "numeric", month: "long" }).format(new Date(date + "T12:00:00"))}</span>
      {count != null && <span className="ml-auto text-[12px] text-muted">{count} lugares</span>}
    </div>
  );
}
