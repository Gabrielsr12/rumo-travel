/* ──────────────────────────────────────────────────────────────
   Domain types. Kept free of any provider (Leaflet, OSRM, Google…)
   so the services underneath can be swapped without touching UI.
   ────────────────────────────────────────────────────────────── */

export type LatLng = { lat: number; lng: number };

export type TransportMode = "walk" | "car" | "transit" | "bike";

export type CategoryId =
  | "attraction"
  | "restaurant"
  | "cafe"
  | "hotel"
  | "museum"
  | "park"
  | "shopping"
  | "entertainment"
  | "transport"
  | "photo"
  | "beach"
  | "airport"
  | "other";

/** Where a piece of data came from — shown in the UI so nothing looks more certain than it is. */
export type DataSource = "osm" | "photon" | "exemplo" | "manual";

export interface Place {
  id: string;
  name: string;
  category: CategoryId;
  lat: number;
  lng: number;
  address?: string;
  /** OSM `opening_hours` syntax, e.g. "Mo-Fr 09:00-18:00; Sa,Su off" */
  openingHours?: string;
  /** Where the opening hours came from. "exemplo" = sample data, needs verification. */
  hoursSource?: DataSource;
  photoUrl?: string;
  /** Only filled when a provider actually returns ratings. Never invented. */
  rating?: { value: number; count?: number; source: string };
  website?: string;
  source: DataSource;
  osmId?: string;
}

export interface Activity {
  id: string;
  place: Place;
  /** Planned time at the place, in minutes. */
  durationMin: number;
  /** Optional fixed start time "HH:MM" (reservation, ticket…). */
  fixedStart?: string;
  /** Transport mode used to arrive here from the previous stop. Falls back to trip default. */
  travelMode?: TransportMode;
  note?: string;
  title?: string;
}

export interface Day {
  id: string;
  /** ISO date "YYYY-MM-DD" */
  date: string;
  /** Day start "HH:MM" */
  startTime: string;
  items: Activity[];
}

export type BudgetCategory = "lodging" | "flights" | "transport" | "food" | "tickets" | "shopping" | "other";

export interface Expense {
  id: string;
  category: BudgetCategory;
  description: string;
  amount: number;
  status: "planned" | "paid";
}

export interface Budget {
  limit: number;
  currency: string;
  expenses: Expense[];
}

export interface Destination {
  name: string;
  country?: string;
  countryCode?: string;
  center: LatLng;
}

export type RoutePreference = "fastest" | "shortest" | "cheapest" | "comfort";

export interface Trip {
  id: string;
  name: string;
  destination: Destination;
  startDate: string;
  endDate: string;
  days: Day[];
  /** Places saved but not yet scheduled ("Sem dia definido"). */
  inbox: Activity[];
  defaultMode: TransportMode;
  budget: Budget;
  createdAt: number;
  updatedAt: number;
  isSample?: boolean;
}

/* ── Routing ─────────────────────────────────────────────────── */

export interface TransitStep {
  kind: "walk" | "transit";
  distanceM?: number;
  durationS?: number;
  line?: { name?: string; shortName?: string; color?: string; textColor?: string; vehicle?: string };
  departureStop?: string;
  arrivalStop?: string;
  headsign?: string;
  stopCount?: number;
}

export interface RouteResult {
  mode: TransportMode;
  distanceM: number;
  durationS: number;
  /** [lat, lng] pairs */
  geometry: [number, number][];
  provider: "osrm" | "mapbox" | "google";
  transit?: { steps: TransitStep[]; transfers: number; walkM: number };
}

export type LegState =
  | { status: "loading" }
  | { status: "ok"; route: RouteResult }
  | { status: "unavailable"; reason: string }
  | { status: "error"; message: string };

export interface MatrixResult {
  /** seconds; null when no route */
  durations: (number | null)[][];
  /** meters; null when no route */
  distances: (number | null)[][];
  provider: "osrm" | "mapbox";
}

export interface Station {
  id: string;
  name: string;
  lat: number;
  lng: number;
  kind: "subway" | "train" | "tram" | "light_rail" | "bus_station" | "station";
  lines?: string;
  operator?: string;
}

export interface GeocodeResult {
  id: string;
  name: string;
  label: string;
  lat: number;
  lng: number;
  category: CategoryId;
  kind: "city" | "country" | "region" | "poi" | "address" | "station";
  country?: string;
  countryCode?: string;
  city?: string;
  extent?: [number, number, number, number];
}

export interface ProviderStatus {
  routing: "osrm" | "mapbox";
  transit: "google" | "none";
  geocoding: "photon";
  places: "overpass";
  tiles: "carto" | "mapbox" | "custom";
}
