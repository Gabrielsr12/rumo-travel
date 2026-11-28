"use client";

import { ArrowLeft, LayoutDashboard, Map, Wallet } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogoMark } from "@/components/layout/logo";
import { formatDateRange } from "@/lib/time";
import type { Trip } from "@/lib/types";
import { cn, flagEmoji } from "@/lib/utils";

export function TripBar({ trip, right }: { trip: Trip; right?: React.ReactNode }) {
  const path = usePathname();
  const base = `/trips/${trip.id}`;
  const tabs = [
    { href: base, label: "Visão geral", icon: LayoutDashboard, exact: true },
    { href: `${base}/plan`, label: "Planejar", icon: Map },
    { href: `${base}/budget`, label: "Orçamento", icon: Wallet },
  ];
  return (
    <header className="z-[600] shrink-0 border-b border-line bg-paper/90 backdrop-blur-md">
      <div className="flex h-14 items-center gap-2 px-3 sm:gap-3 sm:px-4">
        <Link href="/trips" className="grid size-9 shrink-0 place-items-center rounded-xl text-muted transition hover:bg-ink/5 hover:text-ink" aria-label="Voltar para viagens">
          <ArrowLeft className="size-[18px] sm:hidden" />
          <LogoMark className="hidden size-7 sm:block" />
        </Link>
        <div className="min-w-0 flex-1 sm:flex-none">
          <p className="truncate font-display text-[15px] font-bold leading-tight sm:text-base">
            <span className="mr-1">{flagEmoji(trip.destination.countryCode)}</span>
            {trip.name}
          </p>
          <p className="truncate text-[11.5px] text-muted">{formatDateRange(trip.startDate, trip.endDate)}</p>
        </div>
        <nav className="mx-auto hidden items-center gap-1 rounded-xl bg-ink/[.05] p-1 md:flex" aria-label="Seções da viagem">
          {tabs.map((t) => {
            const active = t.exact ? path === t.href : path.startsWith(t.href);
            return (
              <Link
                key={t.href}
                href={t.href}
                className={cn("flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] font-semibold transition", active ? "bg-surface shadow-card" : "text-muted hover:text-ink")}
              >
                <t.icon className="size-4" /> {t.label}
              </Link>
            );
          })}
        </nav>
        <div className="ml-auto flex shrink-0 items-center gap-1.5">{right}</div>
      </div>
      <nav className="no-scrollbar flex gap-1 overflow-x-auto px-3 pb-2 md:hidden" aria-label="Seções da viagem">
        {tabs.map((t) => {
          const active = t.exact ? path === t.href : path.startsWith(t.href);
          return (
            <Link key={t.href} href={t.href} className={cn("flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12.5px] font-semibold", active ? "bg-ink text-white" : "bg-ink/[.05] text-muted")}>
              <t.icon className="size-3.5" /> {t.label}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
