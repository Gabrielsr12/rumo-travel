"use client";

import { CheckCircle2, CircleDashed, RotateCcw, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { AppHeader, MobileNav } from "@/components/layout/app-header";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter } from "@/components/ui/dialog";
import { useProviderStatus } from "@/lib/hooks/use-provider-status";
import { useTrips } from "@/lib/store/trips";
import type { ProviderStatus } from "@/lib/types";

function Row({ ok, title, value, help }: { ok: boolean; title: string; value: string; help: string }) {
  return (
    <li className="flex gap-3 py-3.5">
      {ok ? <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-leaf" /> : <CircleDashed className="mt-0.5 size-5 shrink-0 text-muted" />}
      <div className="min-w-0">
        <p className="font-semibold">
          {title} <span className="font-normal text-muted">· {value}</span>
        </p>
        <p className="text-[13px] text-muted">{help}</p>
      </div>
    </li>
  );
}

function providerRows(s: ProviderStatus) {
  return [
    {
      ok: true,
      title: "Mapa",
      value: s.tiles === "carto" ? "OpenStreetMap + CARTO" : s.tiles === "mapbox" ? "Mapbox" : "Tiles personalizados",
      help: "Leaflet. Para trocar o estilo, defina NEXT_PUBLIC_MAPBOX_TOKEN ou NEXT_PUBLIC_MAP_TILE_URL.",
    },
    {
      ok: true,
      title: "Rotas a pé, bicicleta e carro",
      value: s.routing === "osrm" ? "OSRM (OpenStreetMap)" : "Mapbox Directions",
      help: s.routing === "osrm" ? "Servidores públicos com uso justo. Para produção, use MAPBOX_ACCESS_TOKEN ou um OSRM próprio (OSRM_BASE_URL)." : "Usando sua chave Mapbox no servidor.",
    },
    {
      ok: s.transit === "google",
      title: "Transporte público",
      value: s.transit === "google" ? "Google Routes API" : "não configurado",
      help: s.transit === "google" ? "Linhas, paradas e baldeações por trecho." : "Defina GOOGLE_MAPS_API_KEY para rotas de metrô/ônibus. Sem ela, mostramos só as estações próximas (OpenStreetMap).",
    },
    { ok: true, title: "Busca de lugares", value: "Photon (OpenStreetMap)", help: "Cidades, endereços, atrações e estações." },
    { ok: true, title: "Pontos de interesse", value: "Overpass (OpenStreetMap)", help: "Categorias, endereços e horários quando cadastrados no OSM. Sem avaliações." },
  ];
}

export default function SettingsPage() {
  const status = useProviderStatus();
  const { order, deleteTrip, restoreSample } = useTrips();
  const [confirm, setConfirm] = useState(false);

  return (
    <div className="min-h-dvh pb-24 md:pb-10">
      <AppHeader />
      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-5">
        <h1 className="font-display text-3xl font-extrabold">Ajustes</h1>

        <section className="card mt-6 p-5">
          <h2 className="font-display text-lg font-bold">Fontes de dados</h2>
          <p className="mt-1 text-sm text-muted">O Rumo nunca inventa distâncias, horários ou rotas: quando um provedor não responde, a interface mostra isso.</p>
          {status ? (
            <ul className="mt-2 divide-y divide-line">
              {providerRows(status).map((r) => (
                <Row key={r.title} {...r} />
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-sm text-muted">Verificando configuração…</p>
          )}
          <p className="mt-2 text-[12.5px] text-muted">
            Configuração por variáveis de ambiente — veja <code className="rounded bg-ink/[.06] px-1">.env.example</code> e o README.
          </p>
        </section>

        <section className="card mt-6 p-5">
          <h2 className="font-display text-lg font-bold">Seus dados</h2>
          <p className="mt-1 text-sm text-muted">As viagens ficam salvas no armazenamento local deste navegador. Nada é enviado para um servidor do Rumo.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button
              variant="outline"
              onClick={() => {
                restoreSample();
                toast.success("Viagem de exemplo adicionada");
              }}
            >
              <RotateCcw /> Adicionar viagem de exemplo (Paris)
            </Button>
            <Button variant="outline" className="text-danger" onClick={() => setConfirm(true)} disabled={!order.length}>
              <Trash2 /> Apagar todas as viagens
            </Button>
          </div>
        </section>

        <p className="mt-8 text-center text-[12px] text-muted">
          Mapas © colaboradores do <Link href="https://www.openstreetmap.org/copyright" className="underline">OpenStreetMap</Link>.
        </p>
      </main>
      <MobileNav />
      <Dialog open={confirm} onOpenChange={setConfirm}>
        <DialogContent title="Apagar todas as viagens?" description="Isso não pode ser desfeito.">
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirm(false)}>
              Cancelar
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                order.forEach((id) => deleteTrip(id));
                setConfirm(false);
                toast("Viagens apagadas");
              }}
            >
              Apagar tudo
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
