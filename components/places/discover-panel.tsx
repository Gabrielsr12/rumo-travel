"use client";

import { Loader2, RefreshCw } from "lucide-react";
import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { DataNote } from "@/components/ui/data-note";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { BROWSABLE_CATEGORIES, CATEGORIES } from "@/lib/categories";
import { haversine } from "@/lib/geo";
import { placesService } from "@/lib/services/api";
import { usePlannerUI } from "@/lib/store/planner-ui";
import type { CategoryId, LatLng, Trip } from "@/lib/types";
import { cn } from "@/lib/utils";
import { PlaceCard } from "./place-card";
import { PlaceSearch } from "./place-search";

export function DiscoverPanel({ trip, date, showSearch = true }: { trip: Trip; date?: string; showSearch?: boolean }) {
  const ui = usePlannerUI();
  const ctrlRef = useRef<AbortController | null>(null);

  function centerForSearch(): { center: LatLng; radius: number } {
    if (ui.view) return { center: ui.view.center, radius: Math.max(800, Math.min(ui.view.radiusM, 4000)) };
    return { center: trip.destination.center, radius: 2500 };
  }

  async function load(category: CategoryId) {
    ctrlRef.current?.abort();
    const ctrl = new AbortController();
    ctrlRef.current = ctrl;
    const { center, radius } = centerForSearch();
    ui.set({ category, poi: { status: "loading", places: [], around: center }, selectedPoiId: null });
    try {
      const places = await placesService.byCategory(category, center, radius, ctrl.signal);
      ui.set({ poi: { status: "ok", places, around: center } });
    } catch (e) {
      if ((e as Error).name === "AbortError") return;
      ui.set({ poi: { status: "error", places: [], error: (e as Error).message, around: center } });
    }
  }

  useEffect(() => () => ctrlRef.current?.abort(), []);

  const moved = ui.poi.around && ui.view && haversine(ui.poi.around, ui.view.center) > 600;

  return (
    <div className="space-y-4">
      {showSearch && <PlaceSearch trip={trip} near={ui.view?.center} />}
      <div>
        <p className="mb-2 px-1 text-[11px] font-semibold uppercase tracking-wide text-muted">Explorar por categoria</p>
        <div className="grid grid-cols-5 gap-1.5">
          {BROWSABLE_CATEGORIES.map((c) => (
            <button
              key={c.id}
              onClick={() => (ui.category === c.id ? ui.set({ category: null, poi: { status: "idle", places: [] } }) : load(c.id))}
              aria-pressed={ui.category === c.id}
              className={cn(
                "flex flex-col items-center gap-1 rounded-xl border px-1 py-2 text-center transition",
                ui.category === c.id ? "border-ink bg-ink text-white" : "border-line bg-surface hover:border-ink/30",
              )}
            >
              <span className="text-lg leading-none">{c.emoji}</span>
              <span className="line-clamp-1 text-[10.5px] font-semibold leading-tight">{c.plural}</span>
            </button>
          ))}
        </div>
      </div>

      {ui.category && (
        <div className="space-y-2">
          <div className="flex items-center justify-between px-1">
            <p className="text-[13px] font-bold">
              {CATEGORIES[ui.category].plural}
              {ui.poi.status === "ok" && <span className="font-normal text-muted"> · {ui.poi.places.length}</span>}
            </p>
            {moved && (
              <Button size="sm" variant="soft" onClick={() => load(ui.category!)}>
                <RefreshCw /> Buscar nesta área
              </Button>
            )}
          </div>
          {ui.poi.status === "loading" && (
            <div className="space-y-2" aria-live="polite">
              <p className="flex items-center gap-2 px-1 text-[12px] text-muted">
                <Loader2 className="size-3.5 animate-spin" /> Consultando OpenStreetMap…
              </p>
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} className="h-[104px] rounded-2xl" />
              ))}
            </div>
          )}
          {ui.poi.status === "error" && (
            <EmptyState icon="⚠️" title="Não foi possível carregar os lugares" description={ui.poi.error} action={<Button size="sm" variant="outline" onClick={() => load(ui.category!)}>Tentar de novo</Button>} />
          )}
          {ui.poi.status === "ok" && ui.poi.places.length === 0 && (
            <EmptyState icon={CATEGORIES[ui.category].emoji} title="Nada por aqui" description="Mova o mapa ou afaste o zoom e busque nesta área." />
          )}
          {ui.poi.status === "ok" &&
            ui.poi.places.map((p) => (
              <PlaceCard
                key={p.id}
                trip={trip}
                place={p}
                date={date}
                selected={ui.selectedPoiId === p.id}
                onSelect={() => ui.set({ selectedPoiId: p.id, focus: { key: `${p.id}:${Date.now()}`, lat: p.lat, lng: p.lng, zoom: 16 } })}
              />
            ))}
          {ui.poi.status === "ok" && ui.poi.places.length > 0 && (
            <DataNote>Lugares, endereços e horários do OpenStreetMap, mantidos por voluntários. Avaliações não são exibidas porque essa fonte não as fornece.</DataNote>
          )}
        </div>
      )}
    </div>
  );
}
