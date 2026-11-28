"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { AlertTriangle, ArrowRightLeft, Clock, Crosshair, GripVertical, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { CATEGORIES } from "@/lib/categories";
import type { ScheduledItem } from "@/lib/planner/schedule";
import { formatDayLabel, fromMin } from "@/lib/time";
import type { Activity, Day } from "@/lib/types";
import { cn, formatMinutes } from "@/lib/utils";

export interface StopCardProps {
  activity: Activity;
  label: string;
  color: string;
  scheduled?: ScheduledItem;
  selected?: boolean;
  days: Day[];
  currentContainer: string;
  onSelect?: () => void;
  onEdit?: () => void;
  onRemove?: () => void;
  onMove?: (to: string) => void;
  dragging?: boolean;
  overlay?: boolean;
}

export function SortableStopCard(props: StopCardProps) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: props.activity.id });
  return (
    <div ref={setNodeRef} style={{ transform: CSS.Translate.toString(transform), transition }} className={cn(isDragging && "opacity-40")}>
      <StopCard {...props} handle={{ ref: setActivatorNodeRef, ...(attributes as React.HTMLAttributes<HTMLButtonElement>), ...(listeners as React.HTMLAttributes<HTMLButtonElement>) }} />
    </div>
  );
}

export function StopCard({
  activity,
  label,
  color,
  scheduled,
  selected,
  days,
  currentContainer,
  onSelect,
  onEdit,
  onRemove,
  onMove,
  overlay,
  handle,
}: StopCardProps & { handle?: React.HTMLAttributes<HTMLButtonElement> & { ref?: (el: HTMLElement | null) => void } }) {
  const p = activity.place;
  const cat = CATEGORIES[p.category];
  const hoursIssue = scheduled && !["ok", "unknown"].includes(scheduled.hours.kind);
  const late = (scheduled?.lateBy ?? 0) > 0;
  const { ref: handleRef, ...handleProps } = handle ?? {};

  return (
    <div
      className={cn(
        "group relative flex items-center gap-2.5 rounded-xl border bg-surface p-2 pr-1.5 transition",
        selected ? "border-ink/60 shadow-float" : "border-line shadow-card hover:border-ink/25",
        overlay && "rotate-[1.5deg] shadow-float",
      )}
    >
      <button
        ref={handleRef as React.Ref<HTMLButtonElement>}
        {...handleProps}
        className="flex h-10 w-5 shrink-0 cursor-grab touch-none items-center justify-center rounded-md text-muted/60 hover:bg-ink/5 hover:text-ink active:cursor-grabbing"
        aria-label={`Arrastar ${p.name}`}
      >
        <GripVertical className="size-4" />
      </button>
      <span className="grid size-7 shrink-0 place-items-center rounded-full text-[12px] font-bold tabular-nums text-white shadow-card" style={{ background: color }}>
        {label}
      </span>
      <button onClick={onSelect} className="min-w-0 flex-1 py-0.5 text-left">
        <span className="flex items-center gap-1.5">
          <span className="text-[15px] leading-none" aria-hidden>
            {cat.emoji}
          </span>
          <span className="truncate text-[14px] font-semibold">{activity.title || p.name}</span>
        </span>
        <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12px] text-muted">
          {scheduled ? (
            <span className={cn("tabular-nums", late && "font-semibold text-danger")}>
              {fromMin(scheduled.start)}–{fromMin(scheduled.end)}
            </span>
          ) : (
            <span>{formatMinutes(activity.durationMin)}</span>
          )}
          {activity.title && <span className="truncate">{p.name}</span>}
          {!activity.title && <span>{cat.label}</span>}
          {activity.fixedStart && (
            <Badge tone="sea">
              <Clock className="size-3" /> {activity.fixedStart}
            </Badge>
          )}
          {(hoursIssue || late) && (
            <Badge tone={late || scheduled?.hours.kind === "closed_day" || scheduled?.hours.kind === "arrive_after_close" ? "danger" : "warn"}>
              <AlertTriangle className="size-3" /> {late ? "atraso" : "horário"}
            </Badge>
          )}
        </span>
      </button>
      {!overlay && (
        <DropdownMenu>
          <DropdownMenuTrigger className="grid size-8 shrink-0 place-items-center rounded-lg text-muted opacity-100 transition hover:bg-ink/5 hover:text-ink sm:opacity-0 sm:group-hover:opacity-100 data-[state=open]:opacity-100" aria-label={`Ações para ${p.name}`}>
            <MoreHorizontal className="size-4" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={onEdit}>
              <Pencil /> Editar horário e detalhes
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={onSelect}>
              <Crosshair /> Ver no mapa
            </DropdownMenuItem>
            <DropdownMenuSub>
              <DropdownMenuSubTrigger>
                <ArrowRightLeft /> Mover para…
              </DropdownMenuSubTrigger>
              <DropdownMenuSubContent>
                <DropdownMenuLabel>Dias da viagem</DropdownMenuLabel>
                {days.map((d, i) => (
                  <DropdownMenuItem key={d.id} disabled={d.id === currentContainer} onSelect={() => onMove?.(d.id)}>
                    Dia {i + 1} · {formatDayLabel(d.date)}
                  </DropdownMenuItem>
                ))}
                <DropdownMenuSeparator />
                <DropdownMenuItem disabled={currentContainer === "inbox"} onSelect={() => onMove?.("inbox")}>
                  Sem dia definido
                </DropdownMenuItem>
              </DropdownMenuSubContent>
            </DropdownMenuSub>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={onRemove} className="text-danger [&_svg]:text-danger">
              <Trash2 /> Remover do roteiro
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </div>
  );
}
