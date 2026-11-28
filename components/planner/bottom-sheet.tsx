"use client";

import { useEffect, useRef, useState } from "react";
import type { SheetSnap } from "@/lib/store/planner-ui";
import { cn } from "@/lib/utils";

const PEEK_PX = 148;

export function sheetVisiblePx(snap: SheetSnap, viewport: number, top: number) {
  const full = viewport - top;
  if (snap === "peek") return PEEK_PX;
  if (snap === "half") return Math.round(full * 0.52);
  return full;
}

/** Draggable bottom sheet with three snap points (peek / half / full). */
export function BottomSheet({
  snap,
  onSnap,
  top = 64,
  header,
  children,
}: {
  snap: SheetSnap;
  onSnap: (s: SheetSnap) => void;
  top?: number;
  header?: React.ReactNode;
  children: React.ReactNode;
}) {
  const [vh, setVh] = useState(800);
  const [drag, setDrag] = useState<number | null>(null);
  const start = useRef<{ y: number; visible: number; t: number } | null>(null);

  useEffect(() => {
    const update = () => setVh(window.innerHeight);
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  const full = vh - top;
  const visible = drag ?? sheetVisiblePx(snap, vh, top);

  function onPointerDown(e: React.PointerEvent) {
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    start.current = { y: e.clientY, visible, t: performance.now() };
    setDrag(visible);
  }
  function onPointerMove(e: React.PointerEvent) {
    if (!start.current) return;
    const next = Math.min(full, Math.max(PEEK_PX - 40, start.current.visible + (start.current.y - e.clientY)));
    setDrag(next);
  }
  function onPointerUp(e: React.PointerEvent) {
    if (!start.current) return;
    const dy = start.current.y - e.clientY;
    const dt = Math.max(1, performance.now() - start.current.t);
    const velocity = dy / dt; // px/ms, positive = up
    const current = drag ?? visible;
    start.current = null;
    setDrag(null);
    const points: [SheetSnap, number][] = [
      ["peek", sheetVisiblePx("peek", vh, top)],
      ["half", sheetVisiblePx("half", vh, top)],
      ["full", full],
    ];
    if (Math.abs(dy) < 6) {
      // tap on handle cycles
      onSnap(snap === "peek" ? "half" : snap === "half" ? "full" : "half");
      return;
    }
    if (Math.abs(velocity) > 0.5) {
      const idx = points.findIndex(([s]) => s === snap);
      const nextIdx = Math.max(0, Math.min(2, idx + (velocity > 0 ? 1 : -1)));
      onSnap(points[nextIdx][0]);
      return;
    }
    const nearest = points.reduce((a, b) => (Math.abs(b[1] - current) < Math.abs(a[1] - current) ? b : a));
    onSnap(nearest[0]);
  }

  return (
    <div
      className={cn(
        "fixed inset-x-0 bottom-0 z-[500] flex flex-col rounded-t-3xl border-t border-line bg-paper shadow-sheet",
        drag == null && "transition-[height] duration-300 ease-[cubic-bezier(.2,.8,.2,1)]",
      )}
      style={{ height: visible }}
      role="region"
      aria-label="Painel do roteiro"
    >
      <div
        className="flex shrink-0 cursor-grab touch-none flex-col items-center pb-1 pt-2.5 active:cursor-grabbing"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        role="button"
        tabIndex={0}
        aria-label="Expandir ou recolher painel"
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") onSnap(snap === "full" ? "peek" : snap === "peek" ? "half" : "full");
        }}
      >
        <span className="h-1.5 w-10 rounded-full bg-ink/20" />
      </div>
      {header}
      <div className="scrollbar-thin min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-[calc(env(safe-area-inset-bottom)+24px)]">{children}</div>
    </div>
  );
}
