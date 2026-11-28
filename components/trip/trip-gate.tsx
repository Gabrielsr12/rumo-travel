"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useHydrated } from "@/components/layout/store-hydrator";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { useTrip } from "@/lib/store/trips";
import type { Trip } from "@/lib/types";

/** Resolves the trip from the URL once local data is loaded; handles loading and not-found states. */
export function TripGate({ children, variant = "page" }: { children: (trip: Trip) => React.ReactNode; variant?: "page" | "full" }) {
  const params = useParams<{ tripId: string }>();
  const hydrated = useHydrated();
  const trip = useTrip(params.tripId);
  if (!hydrated) {
    return variant === "full" ? (
      <div className="flex h-dvh flex-col">
        <div className="h-14 border-b border-line" />
        <div className="flex flex-1">
          <div className="hidden w-[440px] space-y-3 border-r border-line p-4 lg:block">
            {[0, 1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-16 rounded-xl" />
            ))}
          </div>
          <Skeleton className="flex-1 rounded-none" />
        </div>
      </div>
    ) : (
      <div className="mx-auto max-w-5xl space-y-4 p-6">
        <Skeleton className="h-10 w-72" />
        <Skeleton className="h-40" />
        <Skeleton className="h-64" />
      </div>
    );
  }
  if (!trip) {
    return (
      <div className="grid min-h-dvh place-items-center p-6">
        <EmptyState
          icon="🧭"
          title="Viagem não encontrada"
          description="Ela pode ter sido excluída, ou foi criada em outro navegador — as viagens ficam salvas no dispositivo onde foram criadas."
          action={
            <Button asChild>
              <Link href="/trips">Ver minhas viagens</Link>
            </Button>
          }
        />
      </div>
    );
  }
  return <>{children(trip)}</>;
}
