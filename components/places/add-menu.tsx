"use client";

import { CalendarPlus, Inbox, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { usePlannerUI } from "@/lib/store/planner-ui";
import { useTrips } from "@/lib/store/trips";
import { formatDayLabel } from "@/lib/time";
import type { Place, Trip } from "@/lib/types";

/** "Adicionar ao dia" / "Adicionar ao roteiro" for any place (search result, POI, template). */
export function AddPlaceMenu({ trip, place, size = "sm", label = "Adicionar" }: { trip: Trip; place: Place; size?: "sm" | "md"; label?: string }) {
  const add = useTrips((s) => s.addActivity);
  const ui = usePlannerUI();
  const current = typeof ui.dayId === "string" && ui.dayId !== "all" && ui.dayId !== "inbox" ? trip.days.findIndex((d) => d.id === ui.dayId) : -1;
  const already = [...trip.inbox, ...trip.days.flatMap((d) => d.items)].some((a) => a.place.id === place.id);

  function addTo(target: string) {
    const id = add(trip.id, target, place);
    const idx = trip.days.findIndex((d) => d.id === target);
    ui.set({ selectedActivityId: id, search: [], selectedPoiId: null });
    if (idx >= 0 && ui.dayId !== target) ui.set({ dayId: target });
    toast.success(idx >= 0 ? `${place.name} adicionado ao Dia ${idx + 1}` : `${place.name} salvo em “Sem dia definido”`);
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button size={size} variant={already ? "outline" : "primary"} aria-label={`Adicionar ${place.name}`}>
          <Plus /> {already ? "Adicionar de novo" : label}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="max-h-[50vh] overflow-y-auto">
        {current >= 0 && (
          <>
            <DropdownMenuItem onSelect={() => addTo(trip.days[current].id)}>
              <CalendarPlus /> Adicionar ao dia atual (Dia {current + 1})
            </DropdownMenuItem>
            <DropdownMenuSeparator />
          </>
        )}
        <DropdownMenuLabel>Adicionar ao dia</DropdownMenuLabel>
        {trip.days.map((d, i) => (
          <DropdownMenuItem key={d.id} onSelect={() => addTo(d.id)}>
            Dia {i + 1} · {formatDayLabel(d.date)} <span className="ml-auto text-xs text-muted">{d.items.length}</span>
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => addTo("inbox")}>
          <Inbox /> Adicionar ao roteiro (sem dia)
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
