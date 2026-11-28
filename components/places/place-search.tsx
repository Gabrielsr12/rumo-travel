"use client";

import { Loader2, MapPin, Search, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { CATEGORIES } from "@/lib/categories";
import { useDebounced } from "@/lib/hooks/use-debounce";
import { geocodingService } from "@/lib/services/api";
import { usePlannerUI } from "@/lib/store/planner-ui";
import type { GeocodeResult, LatLng, Place, Trip } from "@/lib/types";
import { cn } from "@/lib/utils";
import { AddPlaceMenu } from "./add-menu";

export function geocodeToPlace(r: GeocodeResult): Place {
  return {
    id: `geo_${r.id}`,
    name: r.name,
    category: r.kind === "station" ? "transport" : r.category,
    lat: r.lat,
    lng: r.lng,
    address: r.label || undefined,
    source: "photon",
  };
}

const KIND_LABEL: Record<GeocodeResult["kind"], string> = {
  city: "Cidade",
  country: "País",
  region: "Região",
  poi: "Lugar",
  address: "Endereço",
  station: "Estação",
};

export function PlaceSearch({ trip, near, className, autoFocus }: { trip: Trip; near?: LatLng; className?: string; autoFocus?: boolean }) {
  const [q, setQ] = useState("");
  const dq = useDebounced(q.trim(), 350);
  const [state, setState] = useState<{ status: "idle" | "loading" | "ok" | "error"; results: GeocodeResult[]; error?: string }>({ status: "idle", results: [] });
  const ui = usePlannerUI();
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (dq.length < 2) {
      setState({ status: "idle", results: [] });
      ui.set({ search: [] });
      return;
    }
    const ctrl = new AbortController();
    setState((s) => ({ ...s, status: "loading" }));
    geocodingService
      .search(dq, { near: near ?? trip.destination.center, signal: ctrl.signal })
      .then((results) => {
        setState({ status: "ok", results });
        ui.set({ search: results, fitNonce: ui.fitNonce + 1 });
      })
      .catch((e) => {
        if ((e as Error).name === "AbortError") return;
        setState({ status: "error", results: [], error: (e as Error).message });
      });
    return () => ctrl.abort();
  }, [dq]); // eslint-disable-line react-hooks/exhaustive-deps

  function clear() {
    setQ("");
    ui.set({ search: [], selectedPoiId: null });
    inputRef.current?.focus();
  }

  const open = q.trim().length >= 2;
  return (
    <div className={cn("relative", className)}>
      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
        <input
          ref={inputRef}
          value={q}
          autoFocus={autoFocus}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => e.key === "Escape" && clear()}
          placeholder="Para onde você quer ir? Lugar, endereço, estação…"
          aria-label="Buscar lugares"
          className="h-12 w-full rounded-2xl border border-line bg-surface pl-10 pr-10 text-[14px] shadow-float placeholder:text-muted/80 focus:border-ink/40 focus:outline-none focus:ring-4 focus:ring-ink/5"
        />
        {state.status === "loading" ? (
          <Loader2 className="absolute right-3.5 top-1/2 size-4 -translate-y-1/2 animate-spin text-muted" />
        ) : (
          q && (
            <button onClick={clear} className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted hover:bg-ink/5" aria-label="Limpar busca">
              <X className="size-4" />
            </button>
          )
        )}
      </div>
      {open && (
        <div className="scrollbar-thin absolute inset-x-0 top-[calc(100%+6px)] z-[600] max-h-[min(420px,55vh)] overflow-y-auto rounded-2xl border border-line bg-surface p-1.5 shadow-float">
          {state.status === "error" && <p className="p-3 text-sm text-danger">{state.error}</p>}
          {state.status === "ok" && state.results.length === 0 && <p className="p-3 text-sm text-muted">Nada encontrado para “{dq}”.</p>}
          {state.status === "loading" && state.results.length === 0 && <p className="p-3 text-sm text-muted">Buscando…</p>}
          <ul>
            {state.results.map((r) => {
              const place = geocodeToPlace(r);
              const isArea = r.kind === "city" || r.kind === "country" || r.kind === "region";
              return (
                <li key={r.id} className={cn("flex items-center gap-2 rounded-xl p-2 transition hover:bg-ink/[.04]", ui.selectedPoiId === place.id && "bg-ink/[.05]")}>
                  <button
                    className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                    onClick={() => ui.set({ selectedPoiId: place.id, focus: { key: `${r.id}:${Date.now()}`, lat: r.lat, lng: r.lng, zoom: isArea ? 12 : 16 } })}
                  >
                    <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-paper text-base">{isArea ? "🗺️" : CATEGORIES[place.category].emoji}</span>
                    <span className="min-w-0">
                      <span className="block truncate text-[13.5px] font-semibold">{r.name}</span>
                      <span className="block truncate text-[11.5px] text-muted">
                        {KIND_LABEL[r.kind]}
                        {r.label ? ` · ${r.label}` : ""}
                      </span>
                    </span>
                  </button>
                  {isArea ? (
                    <button
                      className="flex items-center gap-1 rounded-lg px-2 py-1.5 text-[12px] font-semibold text-muted hover:bg-ink/5 hover:text-ink"
                      onClick={() => ui.set({ focus: { key: `${r.id}:${Date.now()}`, lat: r.lat, lng: r.lng, zoom: r.kind === "country" ? 5 : 12 } })}
                    >
                      <MapPin className="size-3.5" /> Ir para
                    </button>
                  ) : (
                    <AddPlaceMenu trip={trip} place={place} />
                  )}
                </li>
              );
            })}
          </ul>
          {state.results.length > 0 && <p className="px-2 pb-1 pt-2 text-[10.5px] text-muted">Resultados de busca © OpenStreetMap (Photon)</p>}
        </div>
      )}
    </div>
  );
}
