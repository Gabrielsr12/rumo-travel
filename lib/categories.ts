import type { BudgetCategory, CategoryId } from "./types";

export interface CategoryMeta {
  id: CategoryId;
  label: string;
  plural: string;
  emoji: string;
  /** Hex used for markers/badges */
  color: string;
  /** Default time spent, minutes. Shown as "estimativa padrão" — editable. */
  defaultDuration: number;
  /** Shown in the discovery browser */
  browsable: boolean;
}

export const CATEGORIES: Record<CategoryId, CategoryMeta> = {
  attraction: { id: "attraction", label: "Atração", plural: "Atrações", emoji: "📍", color: "#EC542D", defaultDuration: 90, browsable: true },
  restaurant: { id: "restaurant", label: "Restaurante", plural: "Restaurantes", emoji: "🍽️", color: "#D9467A", defaultDuration: 75, browsable: true },
  cafe: { id: "cafe", label: "Café", plural: "Cafés", emoji: "☕", color: "#A0652B", defaultDuration: 40, browsable: true },
  hotel: { id: "hotel", label: "Hotel", plural: "Hotéis", emoji: "🏨", color: "#4A4FD9", defaultDuration: 30, browsable: true },
  museum: { id: "museum", label: "Museu", plural: "Museus", emoji: "🏛️", color: "#8B5CF6", defaultDuration: 150, browsable: true },
  park: { id: "park", label: "Parque", plural: "Parques", emoji: "🌳", color: "#128C5E", defaultDuration: 60, browsable: true },
  shopping: { id: "shopping", label: "Compras", plural: "Compras", emoji: "🛍️", color: "#C2410C", defaultDuration: 60, browsable: true },
  entertainment: { id: "entertainment", label: "Entretenimento", plural: "Entretenimento", emoji: "🎭", color: "#BE185D", defaultDuration: 120, browsable: true },
  transport: { id: "transport", label: "Transporte", plural: "Transporte", emoji: "🚇", color: "#2563D6", defaultDuration: 15, browsable: true },
  photo: { id: "photo", label: "Lugar para fotos", plural: "Lugares para fotos", emoji: "📸", color: "#0E8FA8", defaultDuration: 30, browsable: true },
  beach: { id: "beach", label: "Praia", plural: "Praias", emoji: "🏖️", color: "#E0A100", defaultDuration: 150, browsable: true },
  airport: { id: "airport", label: "Aeroporto", plural: "Aeroportos", emoji: "✈️", color: "#334155", defaultDuration: 45, browsable: false },
  other: { id: "other", label: "Lugar", plural: "Outros", emoji: "📌", color: "#52525B", defaultDuration: 60, browsable: false },
};

export const BROWSABLE_CATEGORIES = Object.values(CATEGORIES).filter((c) => c.browsable);

export const BUDGET_CATEGORIES: Record<BudgetCategory, { label: string; emoji: string; color: string }> = {
  lodging: { label: "Hospedagem", emoji: "🏨", color: "#4A4FD9" },
  flights: { label: "Passagens", emoji: "✈️", color: "#334155" },
  transport: { label: "Transporte", emoji: "🚇", color: "#2563D6" },
  food: { label: "Alimentação", emoji: "🍽️", color: "#D9467A" },
  tickets: { label: "Ingressos", emoji: "🎟️", color: "#EC542D" },
  shopping: { label: "Compras", emoji: "🛍️", color: "#C2410C" },
  other: { label: "Outros", emoji: "💰", color: "#52525B" },
};

/** Map OSM key/value pairs to our categories. Shared by geocoding and places services. */
export function categoryFromOsm(key?: string, value?: string): CategoryId {
  if (!key) return "other";
  const v = value ?? "";
  if (key === "aeroway") return "airport";
  if (key === "railway" || key === "public_transport" || v === "subway" || v === "bus_station") return "transport";
  if (key === "tourism") {
    if (v === "museum" || v === "gallery") return "museum";
    if (["hotel", "hostel", "guest_house", "motel", "apartment"].includes(v)) return "hotel";
    if (v === "viewpoint") return "photo";
    return "attraction";
  }
  if (key === "amenity") {
    if (["restaurant", "fast_food", "food_court", "bistro"].includes(v)) return "restaurant";
    if (["cafe", "ice_cream"].includes(v)) return "cafe";
    if (["theatre", "cinema", "nightclub", "arts_centre", "bar", "pub"].includes(v)) return "entertainment";
    if (v === "marketplace") return "shopping";
    if (v === "bus_station") return "transport";
    if (v === "place_of_worship") return "attraction";
  }
  if (key === "leisure") {
    if (["park", "garden", "nature_reserve"].includes(v)) return "park";
    if (v === "beach_resort") return "beach";
    return "entertainment";
  }
  if (key === "natural" && v === "beach") return "beach";
  if (key === "shop") return "shopping";
  if (key === "historic" || key === "man_made") return "attraction";
  return "other";
}
