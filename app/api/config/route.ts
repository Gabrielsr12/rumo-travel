import { NextResponse } from "next/server";
import { env } from "@/lib/server/http";
import type { ProviderStatus } from "@/lib/types";

export const dynamic = "force-dynamic";

/** Which providers are active. Never returns key values — only which ones are configured. */
export async function GET() {
  const status: ProviderStatus = {
    routing: env.mapboxToken() ? "mapbox" : "osrm",
    transit: env.googleKey() ? "google" : "none",
    geocoding: "photon",
    places: "overpass",
    tiles: process.env.NEXT_PUBLIC_MAP_TILE_URL ? "custom" : process.env.NEXT_PUBLIC_MAPBOX_TOKEN ? "mapbox" : "carto",
  };
  return NextResponse.json(status);
}
