"use client";

import { ArrowRight, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { AppHeader, MobileNav } from "@/components/layout/app-header";
import { useHydrated } from "@/components/layout/store-hydrator";
import { MapView } from "@/components/map/map-view";
import type { MapMarker, MapRoute } from "@/components/map/types";
import { Button } from "@/components/ui/button";
import { DataNote } from "@/components/ui/data-note";
import { Dialog, DialogContent, DialogFooter } from "@/components/ui/dialog";
import { Label, Select } from "@/components/ui/input";
import { CATEGORIES } from "@/lib/categories";
import { CITIES, ITINERARIES, type ItineraryTemplate } from "@/lib/data/itineraries";
import { dayColor } from "@/lib/day-colors";
import { useTrips } from "@/lib/store/trips";
import { addDays, formatDayLabel, toISODate } from "@/lib/time";
import { cn, flagEmoji } from "@/lib/utils";

type CityKey = keyof typeof CITIES;

export default function ExplorePage() {
  const [city, setCity] = useState<CityKey | "all">("all");
  const [open, setOpen] = useState<ItineraryTemplate | null>(null);
  const list = ITINERARIES.filter((t) => city === "all" || t.city === city);

  return (
    <div className="min-h-dvh pb-24 md:pb-10">
      <AppHeader />
      <main className="mx-auto max-w-[1240px] px-4 py-8 sm:px-5">
        <h1 className="font-display text-3xl font-extrabold sm:text-4xl">Explorar roteiros</h1>
        <p className="mt-1 max-w-xl text-muted">Pontos de partida prontos. Adicione à sua viagem e ajuste tudo depois — ordem, dias, horários e transporte.</p>
        <div className="mt-6 flex flex-wrap gap-2">
          <button className={cn("chip", city === "all" && "border-ink bg-ink text-white")} onClick={() => setCity("all")}>
            Todos
          </button>
          {(Object.keys(CITIES) as CityKey[]).map((c) => (
            <button key={c} className={cn("chip", city === c && "border-ink bg-ink text-white")} onClick={() => setCity(c)}>
              {flagEmoji(CITIES[c].countryCode)} {CITIES[c].name}
            </button>
          ))}
        </div>
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((t) => (
            <button key={t.id} onClick={() => setOpen(t)} className="group overflow-hidden rounded-3xl border border-line bg-surface text-left shadow-card transition hover:-translate-y-0.5 hover:shadow-float">
              <div className="relative h-36" style={{ background: t.cover }}>
                <span className="absolute left-5 top-5 text-5xl drop-shadow-sm">{t.emoji}</span>
                <span className="absolute bottom-3 right-4 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-bold">
                  {flagEmoji(CITIES[t.city].countryCode)} {CITIES[t.city].name}
                </span>
              </div>
              <div className="p-5">
                <div className="flex gap-1.5">
                  {t.tags.map((tag) => (
                    <span key={tag} className="rounded-full bg-ink/[.06] px-2 py-0.5 text-[11px] font-semibold">
                      {tag}
                    </span>
                  ))}
                </div>
                <h2 className="mt-2 font-display text-xl font-bold">{t.title}</h2>
                <p className="mt-1 text-sm text-muted">{t.subtitle}</p>
                <ol className="mt-3 space-y-1">
                  {t.days.map((d, i) => (
                    <li key={i} className="flex items-center gap-2 text-[13px]">
                      <span className="size-2 rounded-full" style={{ background: dayColor(i) }} />
                      <b>Dia {i + 1}</b> <span className="truncate text-muted">{d.title}</span>
                    </li>
                  ))}
                </ol>
                <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-accent-ink">
                  Ver roteiro <ArrowRight className="size-4 transition group-hover:translate-x-0.5" />
                </span>
              </div>
            </button>
          ))}
        </div>
      </main>
      <MobileNav />
      <TemplateDialog template={open} onOpenChange={(o) => !o && setOpen(null)} />
    </div>
  );
}

function TemplateDialog({ template, onOpenChange }: { template: ItineraryTemplate | null; onOpenChange: (o: boolean) => void }) {
  const router = useRouter();
  const hydrated = useHydrated();
  const { trips, order, createTrip, addTemplate } = useTrips();
  const [tripId, setTripId] = useState<string>("new");
  const [start, setStart] = useState<string>("0");

  const markers = useMemo<MapMarker[]>(
    () => template?.days.flatMap((d, di) => d.places.map((p, i) => ({ id: `${di}-${p.id}`, lat: p.lat, lng: p.lng, title: p.name, variant: "stop" as const, label: String(i + 1), color: dayColor(di) }))) ?? [],
    [template],
  );
  const routes = useMemo<MapRoute[]>(
    () => template?.days.map((d, di) => ({ id: `d${di}`, coords: d.places.map((p) => [p.lat, p.lng] as [number, number]), color: dayColor(di), estimated: true })) ?? [],
    [template],
  );

  if (!template) return null;
  const city = CITIES[template.city];
  const tripList = order.map((id) => trips[id]).filter(Boolean);
  const target = tripId === "new" ? null : trips[tripId];
  const mismatch = target && target.destination.countryCode !== city.countryCode;
  const tooShort = target && start !== "inbox" && Number(start) + template.days.length > target.days.length;

  function add() {
    if (!template) return;
    let id = tripId;
    let startIdx: number | "inbox" = start === "inbox" ? "inbox" : Number(start);
    if (id === "new") {
      const s = addDays(toISODate(new Date()), 30);
      id = createTrip({
        name: `${template.title}`,
        destination: { name: city.name, country: city.country, countryCode: city.countryCode, center: city.center },
        startDate: s,
        endDate: addDays(s, template.days.length - 1),
        currency: city.currency,
      });
      startIdx = 0;
    }
    const n = addTemplate(id, template, startIdx);
    toast.success(`${n} lugares adicionados`, { description: "Ajuste datas, ordem e horários quando quiser." });
    onOpenChange(false);
    router.push(`/trips/${id}/plan`);
  }

  return (
    <Dialog open={!!template} onOpenChange={onOpenChange}>
      <DialogContent title={`${template.emoji} ${template.title}`} description={template.subtitle} className="sm:max-w-2xl">
        <div className="h-56 overflow-hidden rounded-2xl border border-line">
          <MapView markers={markers} routes={routes} fitKey={template.id} center={city.center} />
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {template.days.map((d, i) => (
            <div key={i}>
              <p className="flex items-center gap-2 text-[13px] font-bold">
                <span className="size-2 rounded-full" style={{ background: dayColor(i) }} /> Dia {i + 1} — {d.title}
              </p>
              <ol className="mt-1.5 space-y-1">
                {d.places.map((p, j) => (
                  <li key={p.id} className="flex items-center gap-2 text-[13px]">
                    <span className="w-4 text-right text-[11px] font-bold text-muted">{j + 1}</span> {CATEGORIES[p.category].emoji} {p.name}
                  </li>
                ))}
              </ol>
            </div>
          ))}
        </div>
        <DataNote className="mt-4">Linhas tracejadas indicam apenas a sequência; as rotas reais são calculadas quando o roteiro entra na sua viagem.</DataNote>

        <div className="mt-5 grid gap-3 rounded-2xl bg-paper p-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="tpl-trip">Adicionar à</Label>
            <Select id="tpl-trip" value={tripId} onChange={(e) => (setTripId(e.target.value), setStart("0"))} disabled={!hydrated}>
              <option value="new">Nova viagem para {city.name}</option>
              {tripList.map((t) => (
                <option key={t.id} value={t.id}>
                  {flagEmoji(t.destination.countryCode)} {t.name}
                </option>
              ))}
            </Select>
          </div>
          {target && (
            <div>
              <Label htmlFor="tpl-start">A partir de</Label>
              <Select id="tpl-start" value={start} onChange={(e) => setStart(e.target.value)}>
                {target.days.map((d, i) => (
                  <option key={d.id} value={i}>
                    Dia {i + 1} · {formatDayLabel(d.date)}
                  </option>
                ))}
                <option value="inbox">Sem dia definido (só salvar)</option>
              </Select>
            </div>
          )}
          {mismatch && <p className="text-[12.5px] text-warn sm:col-span-2">Atenção: essa viagem é para {target!.destination.name}.</p>}
          {tooShort && <p className="text-[12.5px] text-muted sm:col-span-2">A viagem tem menos dias que o roteiro; o que sobrar vai para “Sem dia definido”.</p>}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Fechar
          </Button>
          <Button variant="accent" onClick={add} disabled={!hydrated}>
            <Plus /> Adicionar à minha viagem
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
