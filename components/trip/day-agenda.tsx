"use client";

import { AlertTriangle, Coffee, Info, Loader2, OctagonAlert } from "lucide-react";
import { ModeIcon } from "@/components/transport/mode-icon";
import { CATEGORIES } from "@/lib/categories";
import { dayColor } from "@/lib/day-colors";
import { describeDay } from "@/lib/opening-hours";
import type { PlanAlert } from "@/lib/planner/alerts";
import { schedFor, type DaySchedule } from "@/lib/planner/schedule";
import { usePlannerUI } from "@/lib/store/planner-ui";
import { fromMin, weekday } from "@/lib/time";
import { MODES } from "@/lib/transport";
import type { Day } from "@/lib/types";
import { cn, formatDistance, formatMinutes } from "@/lib/utils";

export function AlertsList({ alerts, compact = false, max }: { alerts: PlanAlert[]; compact?: boolean; max?: number }) {
  const set = usePlannerUI((s) => s.set);
  if (!alerts.length) return null;
  const shown = max ? alerts.slice(0, max) : alerts;
  return (
    <ul className="space-y-1.5" aria-label="Alertas do roteiro">
      {shown.map((a) => {
        const Icon = a.level === "danger" ? OctagonAlert : a.level === "warning" ? AlertTriangle : Info;
        return (
          <li key={a.id}>
            <button
              onClick={() => a.activityId && set({ selectedActivityId: a.activityId })}
              className={cn(
                "flex w-full items-start gap-2 rounded-xl px-3 py-2 text-left text-[12.5px] transition",
                a.level === "danger" && "bg-danger/[.08] text-danger",
                a.level === "warning" && "bg-warn/[.10] text-[#8a5a00]",
                a.level === "info" && "bg-sea/[.07] text-sea",
              )}
            >
              <Icon className="mt-0.5 size-4 shrink-0" />
              <span>
                <b className="font-semibold">{a.title}</b>
                {!compact && a.detail && <span className="block text-ink/70">{a.detail}</span>}
              </span>
            </button>
          </li>
        );
      })}
      {max && alerts.length > max && <li className="px-3 text-[12px] text-muted">+ {alerts.length - max} alerta(s)</li>}
    </ul>
  );
}

/** Day as an agenda: activities, travel blocks and free time on a timeline. */
export function DayAgenda({ day, dayIndex, schedule }: { day: Day; dayIndex: number; schedule: DaySchedule | null }) {
  const set = usePlannerUI((s) => s.set);
  const selected = usePlannerUI((s) => s.selectedActivityId);
  if (!schedule || !schedule.items.length) {
    return <p className="rounded-xl border border-dashed border-line p-6 text-center text-sm text-muted">Sem atividades neste dia.</p>;
  }
  const color = dayColor(dayIndex);
  const dow = weekday(day.date);
  return (
    <ol className="relative">
      {schedule.items.map((it) => {
        const a = it.activity;
        const cat = CATEGORIES[a.place.category];
        const hoursToday = describeDay(schedFor(a.place.openingHours), dow);
        return (
          <li key={a.id}>
            {it.leg && (
              <Row time={fromMin(it.leg.departure)} muted>
                <div className="flex items-center gap-2 py-2 text-[12.5px] text-muted">
                  <span style={{ color: MODES[it.leg.mode].color }}>
                    <ModeIcon mode={it.leg.mode} />
                  </span>
                  {it.leg.travelMin != null ? (
                    <span>
                      {MODES[it.leg.mode].label} · {formatMinutes(it.leg.travelMin)} · {formatDistance(it.leg.distanceM)}
                      <span className="tabular-nums"> · chega {fromMin(it.leg.arrival)}</span>
                    </span>
                  ) : !it.leg.state || it.leg.state.status === "loading" ? (
                    <span className="inline-flex items-center gap-1.5">
                      <Loader2 className="size-3.5 animate-spin" /> calculando deslocamento…
                    </span>
                  ) : (
                    <span>Deslocamento sem dados de rota — horário não considera o trajeto</span>
                  )}
                </div>
              </Row>
            )}
            {it.waitMin > 0 && (
              <Row time={fromMin(it.arrival)} muted>
                <div className="flex items-center gap-2 py-1.5 text-[12.5px] text-leaf">
                  <Coffee className="size-4" /> Tempo livre · {formatMinutes(it.waitMin)}
                </div>
              </Row>
            )}
            <Row time={fromMin(it.start)} end={fromMin(it.end)} dot={color}>
              <button
                onClick={() => set({ selectedActivityId: a.id, focus: { key: `${a.id}:${Date.now()}`, lat: a.place.lat, lng: a.place.lng } })}
                className={cn(
                  "mb-1 w-full rounded-xl border bg-surface p-3 text-left shadow-card transition hover:border-ink/25",
                  selected === a.id ? "border-ink/60" : "border-line",
                  it.lateBy > 0 && "border-danger/50",
                )}
              >
                <div className="flex items-center gap-2">
                  <span className="text-base">{cat.emoji}</span>
                  <b className="min-w-0 flex-1 truncate text-[14px]">{a.title || a.place.name}</b>
                  <span className="shrink-0 text-[12px] text-muted">{formatMinutes(a.durationMin)}</span>
                </div>
                <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[12px] text-muted">
                  {a.fixedStart && <span className="font-semibold text-sea">Horário fixo {a.fixedStart}</span>}
                  {hoursToday && (
                    <span>
                      Aberto: {hoursToday}
                      {a.place.hoursSource === "exemplo" ? " (exemplo)" : ""}
                    </span>
                  )}
                  {a.note && <span className="truncate">{a.note}</span>}
                </div>
              </button>
            </Row>
          </li>
        );
      })}
      <Row time={fromMin(schedule.dayEnd)} muted>
        <p className="py-1 text-[12px] font-semibold text-muted">Fim do dia</p>
      </Row>
    </ol>
  );
}

function Row({ time, end, children, muted, dot }: { time: string; end?: string; children: React.ReactNode; muted?: boolean; dot?: string }) {
  return (
    <div className="grid grid-cols-[52px_16px_1fr] gap-2">
      <div className={cn("pt-2 text-right text-[12px] tabular-nums", muted ? "text-muted/70" : "font-bold text-ink")}>
        {time}
        {end && <span className="block text-[11px] font-normal text-muted">{end}</span>}
      </div>
      <div className="relative flex justify-center">
        <div className="absolute bottom-0 top-0 w-px bg-line" />
        {dot && <div className="relative mt-3 size-3 rounded-full border-2 border-surface shadow" style={{ background: dot }} />}
      </div>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
