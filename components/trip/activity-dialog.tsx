"use client";

import { Clock, MapPin } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { SourceBadge } from "@/components/ui/data-note";
import { Dialog, DialogContent, DialogFooter } from "@/components/ui/dialog";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { CATEGORIES } from "@/lib/categories";
import { describeDay } from "@/lib/opening-hours";
import { schedFor } from "@/lib/planner/schedule";
import { useTrips } from "@/lib/store/trips";
import { isValidTime, weekday } from "@/lib/time";
import { MODE_LIST, MODES } from "@/lib/transport";
import type { Activity, TransportMode } from "@/lib/types";

const DURATIONS = [15, 30, 45, 60, 90, 120, 150, 180, 240];

export function ActivityDialog({
  tripId,
  activity,
  date,
  defaultMode,
  isFirst,
  open,
  onOpenChange,
}: {
  tripId: string;
  activity: Activity | null;
  date?: string;
  defaultMode: TransportMode;
  isFirst?: boolean;
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const update = useTrips((s) => s.updateActivity);
  const [title, setTitle] = useState("");
  const [duration, setDuration] = useState(60);
  const [fixed, setFixed] = useState("");
  const [mode, setMode] = useState<TransportMode | "">("");
  const [note, setNote] = useState("");

  useEffect(() => {
    if (!activity) return;
    setTitle(activity.title ?? "");
    setDuration(activity.durationMin);
    setFixed(activity.fixedStart ?? "");
    setMode(activity.travelMode ?? "");
    setNote(activity.note ?? "");
  }, [activity, open]);

  if (!activity) return null;
  const p = activity.place;
  const sched = schedFor(p.openingHours);
  const today = date ? describeDay(sched, weekday(date)) : null;
  const fixedInvalid = fixed !== "" && !isValidTime(fixed);

  function save() {
    if (!activity || fixedInvalid) return;
    update(tripId, activity.id, {
      title: title.trim() || undefined,
      durationMin: Math.max(5, Math.min(24 * 60, Math.round(duration))),
      fixedStart: fixed || undefined,
      travelMode: mode || undefined,
      note: note.trim() || undefined,
    });
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent title="Editar atividade" description={p.name}>
        <div className="mb-4 rounded-xl bg-paper p-3 text-[13px]">
          <div className="flex items-center gap-2">
            <span className="text-lg">{CATEGORIES[p.category].emoji}</span>
            <b className="min-w-0 flex-1 truncate">{p.name}</b>
            <SourceBadge source={p.source} />
          </div>
          {p.address && (
            <p className="mt-1.5 flex items-center gap-1.5 text-muted">
              <MapPin className="size-3.5" /> {p.address}
            </p>
          )}
          <p className="mt-1 flex items-start gap-1.5 text-muted">
            <Clock className="mt-0.5 size-3.5 shrink-0" />
            {p.openingHours ? (
              <span>
                {today ? <b className="text-ink">Neste dia: {today}</b> : <span className="font-mono text-[12px]">{p.openingHours}</span>}
                {p.hoursSource === "exemplo" && <span className="block text-[11.5px] text-warn">Horário de exemplo — confirme no site oficial.</span>}
                {p.hoursSource === "osm" && <span className="block text-[11.5px]">Horário do OpenStreetMap — pode estar desatualizado.</span>}
                {!sched && <span className="block text-[11.5px]">Formato não interpretado; alertas de horário desativados para este local.</span>}
              </span>
            ) : (
              <span>Horário de funcionamento não informado.</span>
            )}
          </p>
        </div>

        <div className="space-y-4">
          <div>
            <Label htmlFor="act-title">Título (opcional)</Label>
            <Input id="act-title" value={title} placeholder={p.name} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="act-dur">Tempo no local</Label>
              <Select id="act-dur" value={DURATIONS.includes(duration) ? String(duration) : "custom"} onChange={(e) => e.target.value !== "custom" && setDuration(Number(e.target.value))}>
                {DURATIONS.map((d) => (
                  <option key={d} value={d}>
                    {d < 60 ? `${d} min` : `${Math.floor(d / 60)} h${d % 60 ? ` ${d % 60}` : ""}`}
                  </option>
                ))}
                {!DURATIONS.includes(duration) && <option value="custom">{duration} min</option>}
              </Select>
            </div>
            <div>
              <Label htmlFor="act-fixed">Horário fixo</Label>
              <Input id="act-fixed" type="time" value={fixed} onChange={(e) => setFixed(e.target.value)} aria-invalid={fixedInvalid} />
            </div>
          </div>
          <p className="-mt-2 text-[11.5px] text-muted">Use horário fixo para ingressos, reservas e voos. Sem ele, o horário é calculado pelo roteiro.</p>
          {!isFirst && (
            <div>
              <Label htmlFor="act-mode">Como chegar aqui</Label>
              <Select id="act-mode" value={mode} onChange={(e) => setMode(e.target.value as TransportMode | "")}>
                <option value="">Padrão da viagem ({MODES[defaultMode].label.toLowerCase()})</option>
                {MODE_LIST.map((m) => (
                  <option key={m} value={m}>
                    {MODES[m].emoji} {MODES[m].label}
                  </option>
                ))}
              </Select>
            </div>
          )}
          <div>
            <Label htmlFor="act-note">Observações</Label>
            <Textarea id="act-note" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Reserva, ingresso, dica…" />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button onClick={save} disabled={fixedInvalid}>
            Salvar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
