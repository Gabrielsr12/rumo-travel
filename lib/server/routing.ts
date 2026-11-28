/* Routing providers behind one interface.
   - walk / bike / car → Mapbox (if MAPBOX_ACCESS_TOKEN) or OSRM
   - transit          → Google Routes API (if GOOGLE_MAPS_API_KEY), otherwise "unavailable"
   Nothing here fabricates numbers: if a provider can't answer, the caller gets `unavailable`. */

import { decodePolyline } from "../geo";
import type { LatLng, MatrixResult, RouteResult, TransitStep, TransportMode } from "../types";
import { env, fetchJson, ProviderError } from "./http";

export type RouteResponse = { status: "ok"; route: RouteResult } | { status: "unavailable"; reason: string };

export interface RoutingProvider {
  name: "osrm" | "mapbox" | "google";
  supports(mode: TransportMode): boolean;
  route(from: LatLng, to: LatLng, mode: TransportMode): Promise<RouteResponse>;
  matrix?(points: LatLng[], mode: TransportMode): Promise<MatrixResult>;
}

/* ── OSRM ──────────────────────────────────────────────────── */

const OSRM_PROFILE: Record<Exclude<TransportMode, "transit">, string> = {
  car: "routed-car",
  bike: "routed-bike",
  walk: "routed-foot",
};

const coordsPath = (pts: LatLng[]) => pts.map((p) => `${p.lng.toFixed(6)},${p.lat.toFixed(6)}`).join(";");

type OsrmRoute = { code: string; message?: string; routes?: { distance: number; duration: number; geometry: { coordinates: [number, number][] } }[] };
type OsrmTable = { code: string; message?: string; durations?: (number | null)[][]; distances?: (number | null)[][] };

const osrm: RoutingProvider = {
  name: "osrm",
  supports: (m) => m !== "transit",
  async route(from, to, mode) {
    if (mode === "transit") return { status: "unavailable", reason: "OSRM não calcula transporte público." };
    const url = `${env.osrmBase()}/${OSRM_PROFILE[mode]}/route/v1/driving/${coordsPath([from, to])}?overview=full&geometries=geojson&steps=false`;
    const data = await fetchJson<OsrmRoute>(url);
    const r = data.routes?.[0];
    if (data.code !== "Ok" || !r) return { status: "unavailable", reason: data.message || "Nenhuma rota encontrada entre esses pontos." };
    return {
      status: "ok",
      route: {
        mode,
        distanceM: r.distance,
        durationS: r.duration,
        geometry: r.geometry.coordinates.map(([lng, lat]) => [lat, lng]),
        provider: "osrm",
      },
    };
  },
  async matrix(points, mode) {
    if (mode === "transit") throw new ProviderError("Matriz indisponível para transporte público", 400);
    const url = `${env.osrmBase()}/${OSRM_PROFILE[mode]}/table/v1/driving/${coordsPath(points)}?annotations=duration,distance`;
    const data = await fetchJson<OsrmTable>(url);
    if (data.code !== "Ok" || !data.durations) throw new ProviderError(data.message || "OSRM não retornou matriz");
    return { durations: data.durations, distances: data.distances ?? data.durations.map((r) => r.map(() => null)), provider: "osrm" };
  },
};

/* ── Mapbox ────────────────────────────────────────────────── */

const MAPBOX_PROFILE: Record<Exclude<TransportMode, "transit">, string> = { car: "driving", bike: "cycling", walk: "walking" };

const mapbox: RoutingProvider = {
  name: "mapbox",
  supports: (m) => m !== "transit",
  async route(from, to, mode) {
    if (mode === "transit") return { status: "unavailable", reason: "Mapbox não calcula transporte público." };
    const url = `https://api.mapbox.com/directions/v5/mapbox/${MAPBOX_PROFILE[mode]}/${coordsPath([from, to])}?geometries=geojson&overview=full&access_token=${env.mapboxToken()}`;
    const data = await fetchJson<OsrmRoute>(url);
    const r = data.routes?.[0];
    if (!r) return { status: "unavailable", reason: data.message || "Nenhuma rota encontrada entre esses pontos." };
    return {
      status: "ok",
      route: { mode, distanceM: r.distance, durationS: r.duration, geometry: r.geometry.coordinates.map(([lng, lat]) => [lat, lng]), provider: "mapbox" },
    };
  },
  async matrix(points, mode) {
    if (mode === "transit") throw new ProviderError("Matriz indisponível para transporte público", 400);
    if (points.length > 25) throw new ProviderError("Mapbox Matrix aceita no máximo 25 pontos", 400);
    const url = `https://api.mapbox.com/directions-matrix/v1/mapbox/${MAPBOX_PROFILE[mode]}/${coordsPath(points)}?annotations=duration,distance&access_token=${env.mapboxToken()}`;
    const data = await fetchJson<OsrmTable>(url);
    if (!data.durations) throw new ProviderError(data.message || "Mapbox não retornou matriz");
    return { durations: data.durations, distances: data.distances ?? data.durations.map((r) => r.map(() => null)), provider: "mapbox" };
  },
};

/* ── Google Routes API (transit) ───────────────────────────── */

type GoogleStep = {
  travelMode?: string;
  distanceMeters?: number;
  staticDuration?: string;
  transitDetails?: {
    stopDetails?: { departureStop?: { name?: string }; arrivalStop?: { name?: string } };
    headsign?: string;
    stopCount?: number;
    transitLine?: { name?: string; nameShort?: string; color?: string; textColor?: string; vehicle?: { name?: { text?: string }; type?: string } };
  };
};
type GoogleRoutes = {
  routes?: { distanceMeters?: number; duration?: string; polyline?: { encodedPolyline?: string }; legs?: { steps?: GoogleStep[] }[] }[];
  error?: { message?: string };
};

const seconds = (d?: string) => (d ? Number(d.replace("s", "")) : 0);

const googleTransit: RoutingProvider = {
  name: "google",
  supports: (m) => m === "transit",
  async route(from, to) {
    const body = {
      origin: { location: { latLng: { latitude: from.lat, longitude: from.lng } } },
      destination: { location: { latLng: { latitude: to.lat, longitude: to.lng } } },
      travelMode: "TRANSIT",
      languageCode: "pt-BR",
      computeAlternativeRoutes: false,
    };
    const data = await fetchJson<GoogleRoutes>("https://routes.googleapis.com/directions/v2:computeRoutes", {
      method: "POST",
      revalidate: 3600,
      headers: {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": env.googleKey(),
        "X-Goog-FieldMask":
          "routes.distanceMeters,routes.duration,routes.polyline.encodedPolyline,routes.legs.steps.travelMode,routes.legs.steps.distanceMeters,routes.legs.steps.staticDuration,routes.legs.steps.transitDetails",
      },
      body: JSON.stringify(body),
    });
    const r = data.routes?.[0];
    if (!r || !r.polyline?.encodedPolyline) {
      return { status: "unavailable", reason: data.error?.message || "Nenhuma opção de transporte público encontrada para este trecho." };
    }
    const rawSteps = r.legs?.flatMap((l) => l.steps ?? []) ?? [];
    // Merge consecutive walking steps into one.
    const steps: TransitStep[] = [];
    for (const s of rawSteps) {
      if (s.travelMode === "TRANSIT" && s.transitDetails) {
        const t = s.transitDetails;
        steps.push({
          kind: "transit",
          distanceM: s.distanceMeters,
          durationS: seconds(s.staticDuration),
          departureStop: t.stopDetails?.departureStop?.name,
          arrivalStop: t.stopDetails?.arrivalStop?.name,
          headsign: t.headsign,
          stopCount: t.stopCount,
          line: {
            name: t.transitLine?.name,
            shortName: t.transitLine?.nameShort,
            color: t.transitLine?.color,
            textColor: t.transitLine?.textColor,
            vehicle: t.transitLine?.vehicle?.name?.text,
          },
        });
      } else {
        const last = steps[steps.length - 1];
        if (last && last.kind === "walk") {
          last.distanceM = (last.distanceM ?? 0) + (s.distanceMeters ?? 0);
          last.durationS = (last.durationS ?? 0) + seconds(s.staticDuration);
        } else steps.push({ kind: "walk", distanceM: s.distanceMeters ?? 0, durationS: seconds(s.staticDuration) });
      }
    }
    const transitLegs = steps.filter((s) => s.kind === "transit").length;
    return {
      status: "ok",
      route: {
        mode: "transit",
        distanceM: r.distanceMeters ?? 0,
        durationS: seconds(r.duration),
        geometry: decodePolyline(r.polyline.encodedPolyline),
        provider: "google",
        transit: {
          steps,
          transfers: Math.max(0, transitLegs - 1),
          walkM: steps.filter((s) => s.kind === "walk").reduce((a, s) => a + (s.distanceM ?? 0), 0),
        },
      },
    };
  },
};

/* ── Selection ─────────────────────────────────────────────── */

export function getProvider(mode: TransportMode): RoutingProvider | null {
  if (mode === "transit") return env.googleKey() ? googleTransit : null;
  return env.mapboxToken() ? mapbox : osrm;
}

export async function computeRoute(from: LatLng, to: LatLng, mode: TransportMode): Promise<RouteResponse> {
  const provider = getProvider(mode);
  if (!provider) {
    return {
      status: "unavailable",
      reason: "Rotas de transporte público exigem um provedor configurado (GOOGLE_MAPS_API_KEY).",
    };
  }
  return provider.route(from, to, mode);
}

export async function computeMatrix(points: LatLng[], mode: TransportMode): Promise<MatrixResult> {
  const provider = getProvider(mode);
  if (!provider?.matrix) throw new ProviderError("Matriz de distâncias indisponível para este meio de transporte", 400);
  return provider.matrix(points, mode);
}
