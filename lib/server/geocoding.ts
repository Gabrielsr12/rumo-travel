/* Geocoding via Photon (OpenStreetMap data). Swap this module to change provider. */

import { categoryFromOsm } from "../categories";
import type { GeocodeResult, LatLng } from "../types";
import { env, fetchJson } from "./http";

type PhotonFeature = {
  geometry: { coordinates: [number, number] };
  properties: {
    osm_id?: number;
    osm_type?: string;
    osm_key?: string;
    osm_value?: string;
    name?: string;
    street?: string;
    housenumber?: string;
    postcode?: string;
    city?: string;
    district?: string;
    state?: string;
    country?: string;
    countrycode?: string;
    type?: string;
    extent?: [number, number, number, number];
  };
};

function kindOf(p: PhotonFeature["properties"]): GeocodeResult["kind"] {
  if (p.osm_key === "place") {
    if (p.osm_value === "country") return "country";
    if (["city", "town", "village", "municipality", "hamlet"].includes(p.osm_value ?? "")) return "city";
    return "region";
  }
  if (p.osm_key === "boundary") return p.type === "country" ? "country" : "region";
  if (p.osm_key === "railway" || p.osm_key === "public_transport") return "station";
  // Photon marks most POIs as type "house"; the OSM key is what tells a museum from an address.
  if (["tourism", "amenity", "leisure", "historic", "shop", "natural", "aeroway", "man_made"].includes(p.osm_key ?? "")) return "poi";
  if (p.osm_key === "highway" || p.osm_key === "building" || p.osm_key === "place" || p.type === "house" || p.type === "street") return "address";
  return "poi";
}

export async function geocode(q: string, opts: { near?: LatLng; placesOnly?: boolean; limit?: number } = {}): Promise<GeocodeResult[]> {
  const params = new URLSearchParams({ q, limit: String(opts.limit ?? 8) });
  if (opts.near) {
    params.set("lat", String(opts.near.lat));
    params.set("lon", String(opts.near.lng));
    params.set("location_bias_scale", "0.3");
  }
  if (opts.placesOnly) {
    params.append("osm_tag", "place:city");
    params.append("osm_tag", "place:town");
    params.append("osm_tag", "place:country");
    params.append("osm_tag", "place:state");
    params.append("osm_tag", "place:village");
  }
  const data = await fetchJson<{ features?: PhotonFeature[] }>(`${env.photonBase()}/api/?${params}`, { revalidate: 604800 });
  const seen = new Set<string>();
  return (data.features ?? [])
    .map((f) => {
      const p = f.properties;
      const [lng, lat] = f.geometry.coordinates;
      const name = p.name || [p.street, p.housenumber].filter(Boolean).join(" ") || p.city || "Local sem nome";
      const kind = kindOf(p);
      const street = [p.street, p.housenumber].filter(Boolean).join(", ");
      const parts = kind === "country" ? [] : [street !== name ? street : "", p.district, p.city !== name ? p.city : "", kind === "city" ? p.state : "", p.country];
      const label = parts.filter(Boolean).join(" · ");
      const result: GeocodeResult = {
        id: `${p.osm_type ?? "x"}${p.osm_id ?? `${lat},${lng}`}`,
        name,
        label,
        lat,
        lng,
        category: kind === "city" || kind === "country" || kind === "region" ? "other" : categoryFromOsm(p.osm_key, p.osm_value),
        kind,
        country: p.country,
        countryCode: p.countrycode?.toLowerCase(),
        city: p.city,
        extent: p.extent,
      };
      return result;
    })
    .filter((r) => {
      const k = `${r.name}|${r.label}`;
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
}
