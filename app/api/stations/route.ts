import type { NextRequest } from "next/server";
import { parseLatLng } from "@/lib/geo";
import { nearbyStations } from "@/lib/server/places";
import { badRequest, fail, ok } from "@/lib/server/respond";

/** GET /api/stations?at=lat,lng&radius=700 */
export async function GET(req: NextRequest) {
  const at = parseLatLng(req.nextUrl.searchParams.get("at"));
  if (!at) return badRequest("Parâmetro 'at' deve ser 'lat,lng'");
  try {
    return ok({ stations: await nearbyStations(at, Number(req.nextUrl.searchParams.get("radius")) || 700) }, 604800);
  } catch (e) {
    return fail(e);
  }
}
