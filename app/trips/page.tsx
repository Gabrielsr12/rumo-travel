"use client";

import { CalendarDays, MapPin, MoreHorizontal, Plus, Sparkles, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { AppHeader, MobileNav } from "@/components/layout/app-header";
import { useHydrated } from "@/components/layout/store-hydrator";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { useTrips } from "@/lib/store/trips";
import { daysBetween, formatDateRange, toISODate } from "@/lib/time";
import type { Trip } from "@/lib/types";
import { flagEmoji, plural } from "@/lib/utils";

const COVERS = [
  "linear-gradient(135deg,#F7C59F,#EC542D)",
  "linear-gradient(135deg,#CBD8FF,#2563D6)",
  "linear-gradient(135deg,#C9F2D9,#128C5E)",
  "linear-gradient(135deg,#E9D5FF,#8B5CF6)",
  "linear-gradient(135deg,#FFE29A,#C98A00)",
];

function cover(trip: Trip) {
  const h = [...trip.destination.name].reduce((a, c) => a + c.charCodeAt(0), 0);
  return COVERS[h % COVERS.length];
}

function TripCard({ trip, onDelete }: { trip: Trip; onDelete: () => void }) {
  const places = trip.days.reduce((n, d) => n + d.items.length, 0) + trip.inbox.length;
  const until = daysBetween(toISODate(new Date()), trip.startDate);
  return (
    <article className="group relative overflow-hidden rounded-3xl border border-line bg-surface shadow-card transition hover:-translate-y-0.5 hover:shadow-float">
      <Link href={`/trips/${trip.id}`} className="block">
        <div className="relative h-32 overflow-hidden" style={{ background: cover(trip) }}>
          <svg className="absolute inset-0 h-full w-full opacity-40" viewBox="0 0 300 130" preserveAspectRatio="none" aria-hidden>
            <path d="M-10 100 C 60 40, 110 120, 170 60 S 260 20, 320 50" stroke="white" strokeWidth="3" fill="none" strokeDasharray="2 9" strokeLinecap="round" />
            <circle cx="40" cy="78" r="6" fill="white" />
            <circle cx="170" cy="60" r="6" fill="white" />
            <circle cx="268" cy="34" r="6" fill="white" />
          </svg>
          <span className="absolute left-4 top-4 text-4xl drop-shadow">{flagEmoji(trip.destination.countryCode)}</span>
          {until > 0 && <span className="absolute right-4 top-4 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-bold">faltam {plural(until, "dia", "dias")}</span>}
          {trip.isSample && <span className="absolute bottom-3 left-4 rounded-full bg-ink/70 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">Exemplo</span>}
        </div>
        <div className="p-4">
          <h2 className="truncate font-display text-lg font-bold">{trip.name}</h2>
          <p className="mt-1 flex items-center gap-1.5 text-[13px] text-muted">
            <CalendarDays className="size-3.5" /> {formatDateRange(trip.startDate, trip.endDate)}
          </p>
          <p className="mt-0.5 flex items-center gap-1.5 text-[13px] text-muted">
            <MapPin className="size-3.5" /> {plural(places, "lugar", "lugares")} · {plural(trip.days.length, "dia", "dias")}
          </p>
        </div>
      </Link>
      <DropdownMenu>
        <DropdownMenuTrigger className="absolute bottom-4 right-3 grid size-8 place-items-center rounded-lg text-muted hover:bg-ink/5 hover:text-ink" aria-label={`Ações para ${trip.name}`}>
          <MoreHorizontal className="size-4" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={onDelete} className="text-danger [&_svg]:text-danger">
            <Trash2 /> Excluir viagem
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </article>
  );
}

export default function TripsPage() {
  const hydrated = useHydrated();
  const { trips, order, deleteTrip, restoreSample } = useTrips();
  const [toDelete, setToDelete] = useState<Trip | null>(null);
  const list = order.map((id) => trips[id]).filter(Boolean);

  return (
    <div className="min-h-dvh pb-24 md:pb-10">
      <AppHeader>
        <Button asChild size="sm">
          <Link href="/trips/new">
            <Plus /> Nova viagem
          </Link>
        </Button>
      </AppHeader>
      <main className="mx-auto max-w-[1240px] px-4 py-8 sm:px-5">
        <h1 className="font-display text-3xl font-extrabold sm:text-4xl">Suas viagens</h1>
        <p className="mt-1 text-muted">Tudo fica salvo automaticamente neste navegador.</p>
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {!hydrated &&
            [0, 1, 2].map((i) => <Skeleton key={i} className="h-60 rounded-3xl" />)}
          {hydrated &&
            list.map((t) => <TripCard key={t.id} trip={t} onDelete={() => setToDelete(t)} />)}
          {hydrated && (
            <Link
              href="/trips/new"
              className="flex min-h-60 flex-col items-center justify-center gap-2 rounded-3xl border-2 border-dashed border-line text-muted transition hover:border-ink/30 hover:text-ink"
            >
              <span className="grid size-12 place-items-center rounded-2xl bg-ink text-white">
                <Plus className="size-5" />
              </span>
              <span className="font-display text-lg font-bold text-ink">Planejar nova viagem</span>
              <span className="text-sm">Destino, datas e pronto.</span>
            </Link>
          )}
        </div>
        {hydrated && list.length === 0 && (
          <EmptyState
            className="mt-8"
            icon="🗺️"
            title="Nenhuma viagem por aqui"
            description="Crie a sua ou abra a viagem de exemplo para Paris e veja como tudo funciona."
            action={
              <Button
                variant="outline"
                onClick={() => {
                  restoreSample();
                  toast.success("Viagem de exemplo adicionada");
                }}
              >
                <Sparkles /> Abrir exemplo: Paris
              </Button>
            }
          />
        )}
      </main>
      <MobileNav />
      <Dialog open={!!toDelete} onOpenChange={(o) => !o && setToDelete(null)}>
        <DialogContent title="Excluir viagem?" description={`“${toDelete?.name}” e todo o roteiro serão removidos deste navegador.`}>
          <DialogFooter>
            <Button variant="outline" onClick={() => setToDelete(null)}>
              Cancelar
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                if (toDelete) deleteTrip(toDelete.id);
                setToDelete(null);
                toast("Viagem excluída");
              }}
            >
              Excluir
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
