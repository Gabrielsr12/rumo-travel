"use client";

import { Compass, Map, Plane, Settings } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { Logo } from "./logo";

const NAV = [
  { href: "/trips", label: "Viagens", icon: Plane },
  { href: "/map", label: "Mapa", icon: Map },
  { href: "/explore", label: "Explorar", icon: Compass },
  { href: "/settings", label: "Ajustes", icon: Settings },
];

export function AppHeader({ children }: { children?: React.ReactNode }) {
  const path = usePathname();
  return (
    <header className="sticky top-0 z-40 border-b border-line/80 bg-paper/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1240px] items-center gap-4 px-4 sm:px-5">
        <Logo href="/trips" />
        <nav className="ml-2 hidden items-center gap-1 md:flex" aria-label="Principal">
          {NAV.map((n) => {
            const active = path === n.href || (n.href !== "/" && path.startsWith(n.href));
            return (
              <Link
                key={n.href}
                href={n.href}
                className={cn("flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition", active ? "bg-ink/[.06] text-ink" : "text-muted hover:text-ink")}
              >
                <n.icon className="size-4" />
                {n.label}
              </Link>
            );
          })}
        </nav>
        <div className="ml-auto flex items-center gap-2">{children}</div>
      </div>
    </header>
  );
}

/** Bottom navigation for phones. */
export function MobileNav() {
  const path = usePathname();
  return (
    <nav aria-label="Principal" className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
      <div className="grid grid-cols-4">
        {NAV.map((n) => {
          const active = path.startsWith(n.href);
          return (
            <Link key={n.href} href={n.href} className={cn("flex flex-col items-center gap-0.5 py-2.5 text-[11px] font-semibold", active ? "text-ink" : "text-muted")}>
              <n.icon className={cn("size-5", active && "text-accent")} />
              {n.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
