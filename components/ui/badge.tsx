import { cva, type VariantProps } from "class-variance-authority";
import * as React from "react";
import { cn } from "@/lib/utils";

const badgeVariants = cva("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold leading-4", {
  variants: {
    tone: {
      neutral: "bg-ink/[.06] text-ink/80",
      accent: "bg-accent-soft text-accent-ink",
      sea: "bg-sea/10 text-sea",
      leaf: "bg-leaf/10 text-leaf",
      warn: "bg-warn/15 text-warn",
      danger: "bg-danger/10 text-danger",
      outline: "border border-line text-muted",
    },
  },
  defaultVariants: { tone: "neutral" },
});

export function Badge({ className, tone, ...props }: React.HTMLAttributes<HTMLSpanElement> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ tone }), className)} {...props} />;
}
