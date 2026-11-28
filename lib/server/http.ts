/* Server-only HTTP helpers for external providers. */

export class ProviderError extends Error {
  constructor(message: string, public status = 502) {
    super(message);
  }
}

export function userAgent() {
  const contact = process.env.APP_CONTACT_EMAIL;
  return `RumoTravelPlanner/0.1${contact ? ` (${contact})` : ""}`;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Fetch JSON; public demo servers rate-limit bursts, so a 429 gets one short, polite retry. */
export async function fetchJson<T>(
  url: string,
  init: RequestInit & { revalidate?: number; timeoutMs?: number } = {},
): Promise<T> {
  try {
    return await fetchJsonOnce<T>(url, init);
  } catch (e) {
    if (e instanceof ProviderError && e.status === 429) {
      await sleep(1200 + Math.random() * 800);
      return fetchJsonOnce<T>(url, init);
    }
    throw e;
  }
}

async function fetchJsonOnce<T>(
  url: string,
  init: RequestInit & { revalidate?: number; timeoutMs?: number } = {},
): Promise<T> {
  const { revalidate = 86400, timeoutMs = 12000, headers, ...rest } = init;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      ...rest,
      headers: { "User-Agent": userAgent(), Accept: "application/json", ...headers },
      signal: ctrl.signal,
      next: { revalidate },
    } as RequestInit);
    if (!res.ok) {
      const body = await res.text().catch(() => "");
      throw new ProviderError(`Provedor respondeu ${res.status}${body ? `: ${body.slice(0, 160)}` : ""}`, res.status === 429 ? 429 : 502);
    }
    return (await res.json()) as T;
  } catch (e) {
    if (e instanceof ProviderError) throw e;
    if ((e as Error).name === "AbortError") throw new ProviderError("Tempo esgotado ao consultar o provedor", 504);
    throw new ProviderError(`Falha de rede ao consultar o provedor: ${(e as Error).message}`);
  } finally {
    clearTimeout(timer);
  }
}

export const env = {
  osrmBase: () => (process.env.OSRM_BASE_URL || "https://routing.openstreetmap.de").replace(/\/$/, ""),
  mapboxToken: () => process.env.MAPBOX_ACCESS_TOKEN || "",
  googleKey: () => process.env.GOOGLE_MAPS_API_KEY || "",
  photonBase: () => (process.env.PHOTON_BASE_URL || "https://photon.komoot.io").replace(/\/$/, ""),
  overpassUrl: () => process.env.OVERPASS_URL || "https://overpass-api.de/api/interpreter",
};
