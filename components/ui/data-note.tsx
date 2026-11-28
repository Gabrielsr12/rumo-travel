import { Info } from "lucide-react";
import { cn } from "@/lib/utils";
import type { DataSource } from "@/lib/types";

const LABEL: Record<DataSource, string> = {
  osm: "OpenStreetMap",
  photon: "OpenStreetMap",
  exemplo: "Dado de exemplo",
  manual: "Adicionado por você",
};

/** Small, consistent way of saying where a piece of data comes from. */
export function SourceBadge({ source, className }: { source: DataSource; className?: string }) {
  return (
    <span
      title={source === "exemplo" ? "Dado de demonstração — confirme nas fontes oficiais" : `Fonte: ${LABEL[source]}`}
      className={cn(
        "inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide",
        source === "exemplo" ? "bg-warn/15 text-warn" : "bg-ink/[.05] text-muted",
        className,
      )}
    >
      {LABEL[source]}
    </span>
  );
}

export function DataNote({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <p className={cn("flex items-start gap-1.5 text-[11.5px] leading-snug text-muted", className)}>
      <Info className="mt-px size-3.5 shrink-0" />
      <span>{children}</span>
    </p>
  );
}
