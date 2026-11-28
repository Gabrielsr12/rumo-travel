import type { RoutePreference, TransportMode } from "./types";

export const MODES: Record<TransportMode, { id: TransportMode; label: string; short: string; emoji: string; color: string; dash?: string }> = {
  walk: { id: "walk", label: "Caminhando", short: "A pé", emoji: "🚶", color: "#EC542D", dash: "2 8" },
  transit: { id: "transit", label: "Transporte público", short: "Transporte", emoji: "🚇", color: "#2563D6" },
  car: { id: "car", label: "Carro", short: "Carro", emoji: "🚗", color: "#16181D" },
  bike: { id: "bike", label: "Bicicleta", short: "Bike", emoji: "🚲", color: "#128C5E", dash: "8 6" },
};

export const MODE_LIST: TransportMode[] = ["walk", "transit", "car", "bike"];

export const PREFERENCES: Record<RoutePreference, { label: string; description: string; emoji: string }> = {
  fastest: { label: "Mais rápido", description: "Menor tempo total de deslocamento, combinando os meios disponíveis.", emoji: "⚡" },
  shortest: { label: "Mais curto", description: "Menor distância total percorrida.", emoji: "📏" },
  cheapest: { label: "Mais econômico", description: "Caminhada nos trechos curtos; transporte público ou bicicleta nos longos.", emoji: "💸" },
  comfort: { label: "Mais confortável", description: "Menos caminhada longa e menos baldeações.", emoji: "🛋️" },
};
