/* "Explorar roteiros" — curated starting points that the user can add to a trip and edit. */

import type { Place } from "../types";
import { PARIS, RIO } from "./places";

export interface ItineraryTemplate {
  id: string;
  city: "paris" | "rio";
  title: string;
  subtitle: string;
  emoji: string;
  tags: string[];
  /** Each entry is one day. */
  days: { title: string; places: Place[] }[];
  cover: string; // CSS gradient
}

export const CITIES = {
  paris: { name: "Paris", country: "França", countryCode: "fr", center: { lat: 48.8566, lng: 2.3522 }, currency: "EUR" },
  rio: { name: "Rio de Janeiro", country: "Brasil", countryCode: "br", center: { lat: -22.9519, lng: -43.2105 }, currency: "BRL" },
} as const;

export const ITINERARIES: ItineraryTemplate[] = [
  {
    id: "paris-3-dias",
    city: "paris",
    title: "Paris em 3 dias",
    subtitle: "Os clássicos, museus e bairros — no ritmo certo.",
    emoji: "🗼",
    tags: ["3 dias", "Clássico"],
    cover: "linear-gradient(135deg,#F7C59F 0%,#EC542D 100%)",
    days: [
      { title: "Principais pontos turísticos", places: [PARIS.eiffel, PARIS.trocadero, PARIS.arc, PARIS.champs] },
      { title: "Museus e cultura", places: [PARIS.louvre, PARIS.tuileries, PARIS.orsay] },
      { title: "Bairros e experiências", places: [PARIS.notredame, PARIS.chapelle, PARIS.vosges, PARIS.sacrecoeur, PARIS.tertre] },
    ],
  },
  {
    id: "paris-romantica",
    city: "paris",
    title: "Paris romântica",
    subtitle: "Mirantes, Montmartre e o Sena ao entardecer.",
    emoji: "💞",
    tags: ["2 dias", "Casal"],
    cover: "linear-gradient(135deg,#FBD3E9 0%,#BB377D 100%)",
    days: [
      { title: "Montmartre e jantar", places: [PARIS.sacrecoeur, PARIS.tertre, PARIS.procope] },
      { title: "Sena ao pôr do sol", places: [PARIS.alexandre, PARIS.trocadero, PARIS.eiffel, PARIS.bateaux] },
    ],
  },
  {
    id: "paris-economica",
    city: "paris",
    title: "Paris econômica",
    subtitle: "Parques, praças e ícones que se aproveitam por fora.",
    emoji: "💸",
    tags: ["2 dias", "Econômico"],
    cover: "linear-gradient(135deg,#C9F2D9 0%,#128C5E 100%)",
    days: [
      { title: "Margem esquerda a pé", places: [PARIS.luxembourg, PARIS.pantheon, PARIS.shakespeare, PARIS.notredame] },
      { title: "Praças e canais", places: [PARIS.vosges, PARIS.canal, PARIS.tuileries, PARIS.trocadero] },
    ],
  },
  {
    id: "paris-primeira-viagem",
    city: "paris",
    title: "Paris para primeira viagem",
    subtitle: "O essencial, sem correria.",
    emoji: "✨",
    tags: ["4 dias", "Essencial"],
    cover: "linear-gradient(135deg,#CBD8FF 0%,#2563D6 100%)",
    days: [
      { title: "Torre e Champ de Mars", places: [PARIS.eiffel, PARIS.bateaux, PARIS.invalides] },
      { title: "Louvre e Tulherias", places: [PARIS.louvre, PARIS.tuileries, PARIS.opera, PARIS.lafayette] },
      { title: "Île de la Cité e Marais", places: [PARIS.notredame, PARIS.chapelle, PARIS.carnavalet, PARIS.vosges] },
      { title: "Montmartre", places: [PARIS.sacrecoeur, PARIS.tertre, PARIS.chartier] },
    ],
  },
  {
    id: "rio-3-dias",
    city: "rio",
    title: "Rio em 3 dias",
    subtitle: "Cristo, Pão de Açúcar e as praias da Zona Sul.",
    emoji: "⛰️",
    tags: ["3 dias", "Clássico"],
    cover: "linear-gradient(135deg,#FFE29A 0%,#E0A100 100%)",
    days: [
      { title: "Cartões-postais", places: [RIO.cristo, RIO.lage, RIO.jardim] },
      { title: "Urca e Pão de Açúcar", places: [RIO.paodeacucar, RIO.urca, RIO.copacabana] },
      { title: "Centro e Lapa", places: [RIO.amanha, RIO.mar, RIO.selaron] },
    ],
  },
  {
    id: "rio-praias",
    city: "rio",
    title: "Rio de praia em praia",
    subtitle: "Copacabana, Arpoador, Ipanema e a Lagoa.",
    emoji: "🏖️",
    tags: ["1 dia", "Ao ar livre"],
    cover: "linear-gradient(135deg,#A6E3F7 0%,#0E8FA8 100%)",
    days: [{ title: "Orla da Zona Sul", places: [RIO.copacabana, RIO.arpoador, RIO.ipanema, RIO.lagoa] }],
  },
];
