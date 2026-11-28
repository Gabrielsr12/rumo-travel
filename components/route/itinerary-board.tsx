"use client";

import {
  closestCenter,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { arrayMove, SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { Plus } from "lucide-react";
import { createContext, useContext, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { dayColor } from "@/lib/day-colors";
import type { DaySchedule } from "@/lib/planner/schedule";
import { usePlannerUI } from "@/lib/store/planner-ui";
import { useTrips, type ContainerId } from "@/lib/store/trips";
import { fromMin, isValidTime } from "@/lib/time";
import type { Activity, Trip } from "@/lib/types";
import { cn, formatDistance, formatMinutes, plural } from "@/lib/utils";
import { ActivityDialog } from "../trip/activity-dialog";
import { LegRow } from "./leg-row";
import { SortableStopCard, StopCard } from "./stop-card";

export interface Section {
  id: ContainerId;
  dayIndex: number; // -1 = inbox
  title: string;
  subtitle?: string;
  date?: string;
  startTime?: string;
  items: Activity[];
  schedule?: DaySchedule | null;
}

const DragCtx = createContext<{ activeId: string | null }>({ activeId: null });

function containerOf(trip: Trip, id: string): ContainerId | null {
  if (trip.inbox.some((a) => a.id === id)) return "inbox";
  return trip.days.find((d) => d.items.some((a) => a.id === id))?.id ?? null;
}

/** Wraps the day strip + lists so items can be dragged within a day, between days and onto day chips. */
export function ItineraryDnd({ trip, children }: { trip: Trip; children: React.ReactNode }) {
  const reorder = useTrips((s) => s.reorder);
  const move = useTrips((s) => s.moveActivity);
  const [activeId, setActiveId] = useState<string | null>(null);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 160, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const active = activeId ? [...trip.inbox, ...trip.days.flatMap((d) => d.items)].find((a) => a.id === activeId) : null;

  function onDragStart(e: DragStartEvent) {
    setActiveId(String(e.active.id));
  }

  function onDragEnd(e: DragEndEvent) {
    setActiveId(null);
    const id = String(e.active.id);
    const overId = e.over ? String(e.over.id) : null;
    if (!overId || overId === id) return;
    const from = containerOf(trip, id);
    if (!from) return;

    if (overId.startsWith("chip:") || overId.startsWith("container:")) {
      const to = overId.split(":")[1];
      if (to === from || (to !== "inbox" && !trip.days.some((d) => d.id === to))) return;
      move(trip.id, id, to);
      const idx = trip.days.findIndex((d) => d.id === to);
      toast.success(idx >= 0 ? `Movido para o Dia ${idx + 1}` : "Movido para “Sem dia definido”");
      return;
    }
    const to = containerOf(trip, overId);
    if (!to) return;
    const list = to === "inbox" ? trip.inbox : trip.days.find((d) => d.id === to)!.items;
    const overIndex = list.findIndex((a) => a.id === overId);
    if (to === from) {
      const oldIndex = list.findIndex((a) => a.id === id);
      reorder(trip.id, to, arrayMove(list, oldIndex, overIndex).map((a) => a.id));
    } else {
      move(trip.id, id, to, overIndex);
    }
  }

  return (
    <DragCtx.Provider value={{ activeId }}>
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragStart={onDragStart} onDragEnd={onDragEnd} onDragCancel={() => setActiveId(null)}>
        {children}
        <DragOverlay dropAnimation={{ duration: 180 }}>
          {active ? <StopCard activity={active} label="•" color="#16181D" days={trip.days} currentContainer="" overlay /> : null}
        </DragOverlay>
      </DndContext>
    </DragCtx.Provider>
  );
}

export function useIsDragging() {
  return useContext(DragCtx).activeId != null;
}

/** A day chip that also accepts dropped activities. */
export function DroppableChip({ id, children, className, active, onClick }: { id: string; children: React.ReactNode; className?: string; active?: boolean; onClick?: () => void }) {
  const { setNodeRef, isOver } = useDroppable({ id: `chip:${id}` });
  const dragging = useIsDragging();
  return (
    <button
      ref={setNodeRef}
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "flex shrink-0 items-center gap-2 rounded-xl border px-3 py-2 text-left transition",
        active ? "border-ink bg-ink text-white" : "border-line bg-surface text-ink hover:border-ink/30",
        dragging && !active && "border-dashed",
        isOver && "scale-105 border-accent bg-accent-soft text-ink",
        className,
      )}
    >
      {children}
    </button>
  );
}

export function SectionList({ trip, section, onAddPlaces }: { trip: Trip; section: Section; onAddPlaces?: () => void }) {
  const { selectedActivityId, set } = usePlannerUI();
  const remove = useTrips((s) => s.removeActivity);
  const move = useTrips((s) => s.moveActivity);
  const update = useTrips((s) => s.updateActivity);
  const setDayStart = useTrips((s) => s.setDayStart);
  const addActivity = useTrips((s) => s.addActivity);
  const [editing, setEditing] = useState<Activity | null>(null);
  const { setNodeRef, isOver } = useDroppable({ id: `container:${section.id}` });
  const color = dayColor(section.dayIndex);
  const isInbox = section.id === "inbox";

  function onRemove(a: Activity) {
    const container = section.id;
    const index = section.items.findIndex((x) => x.id === a.id);
    remove(trip.id, a.id);
    toast(`“${a.title || a.place.name}” removido`, {
      action: {
        label: "Desfazer",
        onClick: () => {
          const newId = addActivity(trip.id, container, a.place, { ...a });
          move(trip.id, newId, container, index);
        },
      },
    });
  }

  const sched = section.schedule;
  return (
    <section className="animate-fade-up">
      {section.date && (
        <div className="mb-2 flex items-center gap-2 px-1 text-[12.5px] text-muted">
          <label className="flex items-center gap-1.5">
            Início
            <input
              type="time"
              aria-label="Horário de início do dia"
              value={section.startTime}
              onChange={(e) => isValidTime(e.target.value) && setDayStart(trip.id, section.id, e.target.value)}
              className="rounded-md border border-line bg-surface px-1.5 py-0.5 font-semibold tabular-nums text-ink"
            />
          </label>
          {sched && sched.items.length > 0 && (
            <span className="ml-auto tabular-nums">
              termina {fromMin(sched.dayEnd)}
              {sched.travelMin > 0 && ` · ${formatMinutes(sched.travelMin)} em trânsito · ${formatDistance(sched.distanceM)}`}
            </span>
          )}
        </div>
      )}
      <div ref={setNodeRef} className={cn("rounded-2xl transition", isOver && "bg-accent-soft/60 ring-2 ring-accent/30")}>
        <SortableContext items={section.items.map((a) => a.id)} strategy={verticalListSortingStrategy}>
          {section.items.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-line px-4 py-8 text-center">
              <p className="text-sm font-semibold">{isInbox ? "Nenhum lugar sem dia" : "Dia livre por enquanto"}</p>
              <p className="mx-auto mt-1 max-w-[260px] text-[12.5px] text-muted">
                {isInbox ? "Lugares salvos sem data aparecem aqui." : "Arraste lugares para cá ou adicione pela busca e pelas categorias."}
              </p>
              {onAddPlaces && (
                <Button size="sm" variant="soft" className="mt-3" onClick={onAddPlaces}>
                  <Plus /> Adicionar lugares
                </Button>
              )}
            </div>
          ) : (
            <ol className="space-y-0">
              {section.items.map((a, i) => {
                const it = sched?.items[i];
                return (
                  <li key={a.id} data-activity={a.id}>
                    {i > 0 && it?.leg && !isInbox && (
                      <LegRow
                        leg={it.leg}
                        from={section.items[i - 1]}
                        to={a}
                        showTimes
                        onModeChange={(m) => update(trip.id, a.id, { travelMode: m === trip.defaultMode ? undefined : m })}
                      />
                    )}
                    {isInbox && i > 0 && <div className="h-2" />}
                    <SortableStopCard
                      activity={a}
                      label={isInbox ? "•" : String(i + 1)}
                      color={color}
                      scheduled={it}
                      selected={selectedActivityId === a.id}
                      days={trip.days}
                      currentContainer={section.id}
                      onSelect={() => set({ selectedActivityId: a.id, focus: { key: `${a.id}:${Date.now()}`, lat: a.place.lat, lng: a.place.lng } })}
                      onEdit={() => setEditing(a)}
                      onRemove={() => onRemove(a)}
                      onMove={(to) => {
                        move(trip.id, a.id, to);
                        const idx = trip.days.findIndex((d) => d.id === to);
                        toast.success(idx >= 0 ? `Movido para o Dia ${idx + 1}` : "Movido para “Sem dia definido”");
                      }}
                    />
                  </li>
                );
              })}
            </ol>
          )}
        </SortableContext>
      </div>
      {section.items.length > 0 && onAddPlaces && (
        <button onClick={onAddPlaces} className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-line py-2.5 text-[13px] font-semibold text-muted transition hover:border-ink/30 hover:text-ink">
          <Plus className="size-4" /> Adicionar lugar
        </button>
      )}
      <ActivityDialog
        tripId={trip.id}
        activity={editing}
        date={section.date}
        defaultMode={trip.defaultMode}
        isFirst={editing ? section.items[0]?.id === editing.id : false}
        open={!!editing}
        onOpenChange={(o) => !o && setEditing(null)}
      />
    </section>
  );
}

export function sectionSummary(s: Section) {
  return plural(s.items.length, "lugar", "lugares");
}
