"use client";

import { Clock, Globe, MapPin, Star } from "lucide-react";
import { SourceBadge } from "@/components/ui/data-note";
import { CATEGORIES } from "@/lib/categories";
import { haversine } from "@/lib/geo";
import { describeDay } from "@/lib/opening-hours";
import { schedFor } from "@/lib/planner/schedule";
import { weekday } from "@/lib/time";
import type { Place, Trip } from "@/lib/types";
import { cn, formatDistance, formatMinutes } from "@/lib/utils";
import { AddPlaceMenu } from "./add-menu";

function nearestStop(trip: Trip, p: Place) {
  let best: { name: string; d: number } | null = null;
  for (const a of trip.days.flatMap((d) => d.items)) {
    const d = haversine(a.place, p);
    if (!best || d < best.d) best = { name: a.title || a.place.name, d };
  }
  return best;
}

export function PlaceCard({ trip, place, date, selected, onSelect }: { trip: Trip; place: Place; date?: string; selected?: boolean; onSelect?: () => void }) {
  const cat = CATEGORIES[place.category];
  const sched = schedFor(place.openingHours);
  const today = date ? describeDay(sched, weekday(date)) : null;
  const near = nearestStop(trip, place);
  return (
    <article
      className={cn("flex gap-3 rounded-2xl border bg-surface p-2.5 shadow-card transition hover:border-ink/25", selected ? "border-ink/60" : "border-line")}
    >
      <button onClick={onSelect} className="relative size-[84px] shrink-0 overflow-hidden rounded-xl" aria-label={`Ver ${place.name} no mapa`}>
        {place.photoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={place.photoUrl} alt="" loading="lazy" className="size-full object-cover" />
        ) : (
          <span className="grid size-full place-items-center text-3xl" style={{ background: `linear-gradient(135deg, ${cat.color}22, ${cat.color}44)` }}>
            {cat.emoji}
          </span>
        )}
      </button>
      <div className="min-w-0 flex-1">
        <button onClick={onSelect} className="block w-full text-left">
          <h3 className="truncate font-sans text-[14px] font-bold tracking-normal">{place.name}</h3>
          <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[12px] text-muted">
            <span>{cat.label}</span>
            {place.rating && (
              <span className="inline-flex items-center gap-0.5">
                <Star className="size-3 fill-warn text-warn" /> {place.rating.value.toFixed(1)} ({place.rating.source})
              </span>
            )}
            <SourceBadge source={place.source} />
          </p>
        </button>
        {place.address && (
          <p className="mt-1 flex items-center gap-1 truncate text-[12px] text-muted">
            <MapPin className="size-3 shrink-0" /> <span className="truncate">{place.address}</span>
          </p>
        )}
        <p className="mt-0.5 flex items-center gap-1 truncate text-[12px] text-muted">
          <Clock className="size-3 shrink-0" />
          <span className="truncate">{place.openingHours ? today ?? place.openingHours : "Horário não informado"}</span>
        </p>
        <div className="mt-2 flex items-center gap-2">
          <p className="min-w-0 flex-1 text-[11px] leading-tight text-muted">
            {near && (
              <span className="block truncate">
                {formatDistance(near.d)} de {near.name} <span className="opacity-70">(linha reta)</span>
              </span>
            )}
            <span className="block">~{formatMinutes(cat.defaultDuration)} no local (estimativa padrão)</span>
          </p>
          {place.website && (
            <a href={place.website} target="_blank" rel="noreferrer" className="grid size-8 place-items-center rounded-lg text-muted hover:bg-ink/5 hover:text-ink" aria-label="Site oficial">
              <Globe className="size-4" />
            </a>
          )}
          <AddPlaceMenu trip={trip} place={place} />
        </div>
      </div>
    </article>
  );
}
