import { haversine } from "../geo";
import { fromMin, weekdayName } from "../time";
import type { Day, Station } from "../types";
import { formatDistance } from "../utils";
import type { DaySchedule } from "./schedule";

export type AlertLevel = "danger" | "warning" | "info";

export interface PlanAlert {
  id: string;
  level: AlertLevel;
  dayId: string;
  activityId?: string;
  title: string;
  detail?: string;
}

const ATTRACTION_CATS = new Set(["attraction", "museum", "park", "photo", "entertainment", "beach", "shopping"]);

export function computeAlerts(
  day: Day,
  sched: DaySchedule,
  opts: { stationsNear?: (activityId: string) => Station[] | undefined } = {},
): PlanAlert[] {
  const out: PlanAlert[] = [];
  const push = (a: Omit<PlanAlert, "id" | "dayId">) => out.push({ ...a, dayId: day.id, id: `${day.id}:${out.length}:${a.title}` });

  for (const it of sched.items) {
    const name = it.activity.title || it.activity.place.name;
    const exemplo = it.activity.place.hoursSource === "exemplo" ? " (horário de exemplo — confirme no site oficial)" : "";
    switch (it.hours.kind) {
      case "closed_day":
        push({ level: "danger", activityId: it.activity.id, title: `${name} não abre neste dia (${weekdayName(day.date)})`, detail: `Mova para outro dia do roteiro${exemplo}.` });
        break;
      case "arrive_after_close":
        push({ level: "danger", activityId: it.activity.id, title: `${name} fecha às ${fromMin(it.hours.closesAt)} e seu roteiro chega às ${fromMin(it.start)}`, detail: `Antecipe a visita ou troque de dia${exemplo}.` });
        break;
      case "after_close":
        push({ level: "warning", activityId: it.activity.id, title: `${name} fecha às ${fromMin(it.hours.closesAt)}, antes do fim da visita (${fromMin(it.end)})`, detail: `Reduza o tempo no local ou comece mais cedo${exemplo}.` });
        break;
      case "before_open":
        push({ level: "warning", activityId: it.activity.id, title: `${name} só abre às ${fromMin(it.hours.opensAt)} — você chega às ${fromMin(it.start)}`, detail: `Defina um horário fixo ou reordene${exemplo}.` });
        break;
    }
    if (it.lateBy > 0 && it.activity.fixedStart) {
      push({ level: "danger", activityId: it.activity.id, title: `Atraso em ${name}: chegada ${fromMin(it.arrival)}, horário marcado ${it.activity.fixedStart}`, detail: `Faltam ${it.lateBy} min. Reduza atividades anteriores ou mude o transporte.` });
    } else if (it.activity.fixedStart && it.leg?.travelMin != null && it.waitMin <= 10 && it.index > 0) {
      push({ level: "warning", activityId: it.activity.id, title: `Margem de apenas ${it.waitMin} min antes de ${name}`, detail: "Qualquer atraso no deslocamento compromete o horário marcado." });
    }
    if (it.leg?.travelMin != null && it.leg.travelMin >= 50) {
      push({ level: "info", activityId: it.activity.id, title: `Deslocamento longo até ${name}: ${it.leg.travelMin} min`, detail: "Considere outro meio de transporte ou outra ordem." });
    }
    const transit = it.leg?.state?.status === "ok" ? it.leg.state.route.transit : undefined;
    if (transit && transit.transfers >= 2) {
      push({ level: "warning", activityId: it.activity.id, title: `O trajeto até ${name} tem ${transit.transfers} baldeações` });
    }
    // Walking a long leg while a station sits right next to the origin.
    if (it.leg && it.leg.mode === "walk" && (it.leg.distanceM ?? 0) > 1800 && it.index > 0 && opts.stationsNear) {
      const prev = sched.items[it.index - 1];
      const st = opts.stationsNear(prev.activity.id)?.[0];
      if (st) {
        const d = haversine(prev.activity.place, st);
        if (d <= 400) {
          push({ level: "info", activityId: it.activity.id, title: `Existe uma estação a ${formatDistance(d)} de ${prev.activity.title || prev.activity.place.name}`, detail: `${st.name} — o trecho a pé até ${name} tem ${formatDistance(it.leg.distanceM)}.` });
        }
      }
    }
  }

  // Attractions spread out within the same half-day.
  for (const [label, from, to] of [["manhã", 0, 13 * 60], ["tarde", 13 * 60, 24 * 60]] as const) {
    const pts = sched.items.filter((i) => ATTRACTION_CATS.has(i.activity.place.category) && i.start >= from && i.start < to);
    if (pts.length < 3) continue;
    let max = 0;
    for (const a of pts) for (const b of pts) max = Math.max(max, haversine(a.activity.place, b.activity.place));
    if (max > 5000) {
      push({ level: "warning", title: `Você tem ${pts.length} atrações muito distantes no mesmo período (${label})`, detail: `Até ${formatDistance(max)} entre elas, em linha reta. "Organizar melhor roteiro" pode ajudar.` });
    }
  }

  if (sched.items.length && sched.dayEnd > 23 * 60) {
    push({ level: "warning", title: `O dia termina às ${fromMin(sched.dayEnd)}`, detail: "Talvez seja melhor mover algo para outro dia." });
  }
  if (sched.unknownLegs > 0) {
    push({ level: "info", title: `${sched.unknownLegs} trecho(s) sem dados de rota`, detail: "Os horários desses trechos não incluem tempo de deslocamento." });
  }
  const order = { danger: 0, warning: 1, info: 2 };
  return out.sort((a, b) => order[a.level] - order[b.level]);
}
