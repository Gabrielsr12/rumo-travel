/* Points of interest and transit stations from OpenStreetMap (Overpass API).
   Everything returned is real OSM data; fields OSM doesn't have (ratings, photos) stay empty. */

import { categoryFromOsm } from "../categories";
import type { CategoryId, LatLng, Place, Station } from "../types";
import { env, fetchJson, ProviderError } from "./http";

type OverpassElement = {
  type: "node" | "way" | "relation";
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
};

const FILTERS: Partial<Record<CategoryId, string[]>> = {
  attraction: ['["tourism"="attraction"]', '["historic"~"^(monument|castle|memorial|ruins)$"]'],
  restaurant: ['["amenity"="restaurant"]'],
  cafe: ['["amenity"="cafe"]'],
  hotel: ['["tourism"~"^(hotel|hostel|guest_house)$"]'],
  museum: ['["tourism"="museum"]'],
  park: ['["leisure"~"^(park|garden)$"]'],
  shopping: ['["shop"~"^(mall|department_store)$"]', '["amenity"="marketplace"]'],
  entertainment: ['["amenity"~"^(theatre|cinema|arts_centre)$"]'],
  transport: ['["railway"="station"]', '["station"="subway"]'],
  photo: ['["tourism"="viewpoint"]'],
  beach: ['["natural"="beach"]'],
};

/* ── Overpass (primary: richest data — hours, images, websites) ───────── */

type OverpassResponse = { elements?: OverpassElement[]; remark?: string };

async function overpass(query: string, timeoutMs: number): Promise<OverpassElement[]> {
  const data = await fetchJson<OverpassResponse>(env.overpassUrl(), {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: `data=${encodeURIComponent(query)}`,
    timeoutMs,
  });
  // Overpass reports server-side timeouts as a 200 with a "remark" — never treat that as "no results".
  if (data.remark && /error|timeout|runtime/i.test(data.remark)) throw new ProviderError(`Overpass: ${data.remark.slice(0, 120)}`);
  return data.elements ?? [];
}

/* ── Photon reverse (fallback: same OSM data, fewer fields) ─────────────── */

const PHOTON_TAGS: Partial<Record<CategoryId, string[]>> = {
  attraction: ["tourism:attraction", "historic:monument", "historic:castle", "historic:memorial"],
  restaurant: ["amenity:restaurant"],
  cafe: ["amenity:cafe"],
  hotel: ["tourism:hotel", "tourism:hostel", "tourism:guest_house"],
  museum: ["tourism:museum"],
  park: ["leisure:park", "leisure:garden"],
  shopping: ["shop:mall", "shop:department_store", "amenity:marketplace"],
  entertainment: ["amenity:theatre", "amenity:cinema", "amenity:arts_centre"],
  transport: ["railway:station"],
  photo: ["tourism:viewpoint"],
  beach: ["natural:beach"],
};

type PhotonFeature = {
  geometry: { coordinates: [number, number] };
  properties: Record<string, string | number | undefined> & { osm_id?: number; osm_type?: string; osm_key?: string; osm_value?: string; name?: string };
};

async function photonNearby(center: LatLng, radiusM: number, tags: string[], limit: number): Promise<PhotonFeature[]> {
  const params = new URLSearchParams({
    lat: center.lat.toFixed(5),
    lon: center.lng.toFixed(5),
    radius: (Math.min(radiusM, 8000) / 1000).toFixed(2),
    limit: String(Math.min(limit, 50)),
  });
  for (const t of tags) params.append("osm_tag", t);
  const data = await fetchJson<{ features?: PhotonFeature[] }>(`${env.photonBase()}/reverse?${params}`, { revalidate: 86400 });
  return data.features ?? [];
}

function photonAddress(p: PhotonFeature["properties"]) {
  const street = [p.street, p.housenumber].filter(Boolean).join(", ");
  return [street, p.postcode, p.city].filter(Boolean).join(" · ") || undefined;
}

function pickTag(tags: Record<string, string>): [string, string] | [undefined, undefined] {
  for (const k of ["tourism", "amenity", "leisure", "historic", "shop", "natural", "railway", "public_transport", "aeroway"]) {
    if (tags[k]) return [k, tags[k]];
  }
  return [undefined, undefined];
}

function address(tags: Record<string, string>) {
  const street = [tags["addr:street"], tags["addr:housenumber"]].filter(Boolean).join(", ");
  return [street, tags["addr:postcode"], tags["addr:city"]].filter(Boolean).join(" · ") || undefined;
}

function imageUrl(tags: Record<string, string>) {
  const img = tags.image;
  if (img && /^https:\/\/.+\.(jpe?g|png|webp)$/i.test(img)) return img;
  if (tags.wikimedia_commons?.startsWith("File:")) {
    return `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(tags.wikimedia_commons.slice(5))}?width=480`;
  }
  return undefined;
}

export async function searchPlaces(category: CategoryId, center: LatLng, radiusM = 2500, limit = 60): Promise<Place[]> {
  const filters = FILTERS[category];
  if (!filters) return [];
  const r = Math.min(Math.max(radiusM, 200), 8000);
  const around = `(around:${r},${center.lat.toFixed(5)},${center.lng.toFixed(5)})`;
  const body = filters.map((f) => `nwr${f}["name"]${around};`).join("");
  const query = `[out:json][timeout:12];(${body});out center tags ${limit * 2};`;
  let elements: OverpassElement[];
  try {
    elements = await overpass(query, 10000);
  } catch (e) {
    return searchPlacesPhoton(category, center, r, limit, e as Error);
  }
  const seen = new Set<string>();
  const places: Place[] = [];
  for (const el of elements) {
    const tags = el.tags ?? {};
    const lat = el.lat ?? el.center?.lat;
    const lng = el.lon ?? el.center?.lon;
    if (lat == null || lng == null || !tags.name) continue;
    const key = tags.name.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    const [k, v] = pickTag(tags);
    const cat = categoryFromOsm(k, v);
    places.push({
      id: `osm_${el.type[0]}${el.id}`,
      osmId: `${el.type}/${el.id}`,
      name: tags["name:pt"] || tags.name,
      category: cat === "other" ? category : cat,
      lat,
      lng,
      address: address(tags),
      openingHours: tags.opening_hours,
      hoursSource: tags.opening_hours ? "osm" : undefined,
      photoUrl: imageUrl(tags),
      website: tags.website || tags["contact:website"],
      source: "osm",
    });
  }
  return closestFirst(places, center).slice(0, limit);
}

function closestFirst<T extends LatLng>(list: T[], center: LatLng) {
  const d = (p: LatLng) => (p.lat - center.lat) ** 2 + ((p.lng - center.lng) * Math.cos((center.lat * Math.PI) / 180)) ** 2;
  return list.sort((a, b) => d(a) - d(b));
}

async function searchPlacesPhoton(category: CategoryId, center: LatLng, radiusM: number, limit: number, cause: Error): Promise<Place[]> {
  const tags = PHOTON_TAGS[category];
  if (!tags) throw cause;
  let features: PhotonFeature[];
  try {
    features = await photonNearby(center, radiusM, tags, limit);
  } catch {
    throw new ProviderError("Os servidores de lugares do OpenStreetMap estão indisponíveis no momento. Tente novamente em instantes.");
  }
  const seen = new Set<string>();
  const places: Place[] = [];
  for (const f of features) {
    const p = f.properties;
    if (!p.name) continue;
    const key = String(p.name).toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    const [lng, lat] = f.geometry.coordinates;
    const cat = categoryFromOsm(p.osm_key, p.osm_value);
    places.push({
      id: `osm_${(p.osm_type ?? "x").toLowerCase()}${p.osm_id ?? `${lat},${lng}`}`,
      name: String(p.name),
      category: cat === "other" ? category : cat,
      lat,
      lng,
      address: photonAddress(p),
      source: "photon",
    });
  }
  return closestFirst(places, center).slice(0, limit);
}

function stationKind(tags: Record<string, string>): Station["kind"] {
  if (tags.station === "subway" || tags.subway === "yes") return "subway";
  if (tags.station === "light_rail" || tags.light_rail === "yes") return "light_rail";
  if (tags.railway === "tram_stop" || tags.tram === "yes") return "tram";
  if (tags.amenity === "bus_station") return "bus_station";
  if (tags.railway === "station" || tags.train === "yes") return "train";
  return "station";
}

export async function nearbyStations(center: LatLng, radiusM = 700): Promise<Station[]> {
  const r = Math.min(Math.max(radiusM, 100), 2000);
  const around = `(around:${r},${center.lat.toFixed(5)},${center.lng.toFixed(5)})`;
  const query = `[out:json][timeout:10];(node["railway"~"^(station|halt|tram_stop)$"]["name"]${around};node["public_transport"="station"]["name"]${around};);out tags 40;`;
  let elements: OverpassElement[];
  try {
    elements = await overpass(query, 9000);
  } catch {
    return stationsPhoton(center, r);
  }
  const byName = new Map<string, Station>();
  for (const el of elements) {
    const tags = el.tags ?? {};
    if (el.lat == null || el.lon == null || !tags.name) continue;
    const s: Station = {
      id: `osm_n${el.id}`,
      name: tags.name,
      lat: el.lat,
      lng: el.lon,
      kind: stationKind(tags),
      lines: tags.route_ref || tags.line || undefined,
      operator: tags.network || tags.operator || undefined,
    };
    const prev = byName.get(s.name);
    // Keep the entry with the richest info when OSM has several nodes for one station.
    if (!prev || (!prev.lines && s.lines) || (prev.kind === "station" && s.kind !== "station")) byName.set(s.name, s);
  }
  return [...byName.values()];
}

async function stationsPhoton(center: LatLng, radiusM: number): Promise<Station[]> {
  const features = await photonNearby(center, radiusM, ["railway:station", "railway:halt", "railway:tram_stop", "public_transport:station"], 20);
  const byName = new Map<string, Station>();
  for (const f of features) {
    const p = f.properties;
    if (!p.name || byName.has(String(p.name))) continue;
    const [lng, lat] = f.geometry.coordinates;
    byName.set(String(p.name), {
      id: `osm_${(p.osm_type ?? "n").toLowerCase()}${p.osm_id}`,
      name: String(p.name),
      lat,
      lng,
      kind: p.osm_value === "tram_stop" ? "tram" : "station",
    });
  }
  return [...byName.values()];
}
