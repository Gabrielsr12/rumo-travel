/* Client-side service layer. Components never call external providers directly —
   they go through these functions, which talk to our own /api routes. */

import type { CategoryId, GeocodeResult, LatLng, MatrixResult, Place, ProviderStatus, RouteResult, Station, TransportMode } from "../types";

export class ApiError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, init);
  } catch (e) {
    if ((e as Error).name === "AbortError") throw e;
    throw new ApiError("Sem conexão com o servidor", 0);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError((data as { error?: string }).error || `Erro ${res.status}`, res.status);
  return data as T;
}

const ll = (p: LatLng) => `${p.lat.toFixed(6)},${p.lng.toFixed(6)}`;

export type RouteApiResponse = { status: "ok"; route: RouteResult } | { status: "unavailable"; reason: string };

export const routingService = {
  route(from: LatLng, to: LatLng, mode: TransportMode, signal?: AbortSignal) {
    return request<RouteApiResponse>(`/api/route?mode=${mode}&from=${ll(from)}&to=${ll(to)}`, { signal });
  },
  matrix(points: LatLng[], mode: TransportMode, signal?: AbortSignal) {
    return request<MatrixResult>("/api/matrix", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode, points: points.map((p) => ({ lat: p.lat, lng: p.lng })) }),
      signal,
    });
  },
};

export const geocodingService = {
  async search(q: string, opts: { near?: LatLng; placesOnly?: boolean; signal?: AbortSignal } = {}) {
    const params = new URLSearchParams({ q });
    if (opts.near) params.set("near", ll(opts.near));
    if (opts.placesOnly) params.set("places", "1");
    const data = await request<{ results: GeocodeResult[] }>(`/api/geocode?${params}`, { signal: opts.signal });
    return data.results;
  },
};

export const placesService = {
  async byCategory(category: CategoryId, center: LatLng, radiusM: number, signal?: AbortSignal) {
    const data = await request<{ places: Place[] }>(`/api/places?category=${category}&center=${ll(center)}&radius=${Math.round(radiusM)}`, { signal });
    return data.places;
  },
};

export const transitService = {
  async nearbyStations(at: LatLng, radiusM = 700, signal?: AbortSignal) {
    const data = await request<{ stations: Station[] }>(`/api/stations?at=${ll(at)}&radius=${radiusM}`, { signal });
    return data.stations;
  },
};

export const configService = {
  status: () => request<ProviderStatus>("/api/config"),
};

/** Weather is not implemented yet — this interface is where a provider would plug in. */
export interface WeatherService {
  forecast(at: LatLng, date: string): Promise<{ tempMinC: number; tempMaxC: number; summary: string } | null>;
}
