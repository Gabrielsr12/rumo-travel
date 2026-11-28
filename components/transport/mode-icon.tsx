import { Bike, Bus, Car, Footprints } from "lucide-react";
import { MODES } from "@/lib/transport";
import type { TransportMode } from "@/lib/types";
import { cn } from "@/lib/utils";

const ICONS = { walk: Footprints, transit: Bus, car: Car, bike: Bike } as const;

export function ModeIcon({ mode, className }: { mode: TransportMode; className?: string }) {
  const Icon = ICONS[mode];
  return <Icon className={cn("size-4", className)} aria-label={MODES[mode].label} />;
}

export function ModeDot({ mode, className }: { mode: TransportMode; className?: string }) {
  return (
    <span className={cn("grid size-6 place-items-center rounded-full text-white", className)} style={{ background: MODES[mode].color }}>
      <ModeIcon mode={mode} className="size-3.5" />
    </span>
  );
}
