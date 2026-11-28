import type { NextRequest } from "next/server";
import { parseLatLng } from "@/lib/geo";
import { computeRoute } from "@/lib/server/routing";
import { badRequest, fail, ok } from "@/lib/server/respond";
import type { TransportMode } from "@/lib/types";

const MODES: TransportMode[] = ["walk", "car", "transit", "bike"];

/** GET /api/route?mode=walk&from=lat,lng&to=lat,lng */
export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const mode = sp.get("mode") as TransportMode;
  const from = parseLatLng(sp.get("from"));
  const to = parseLatLng(sp.get("to"));
  if (!MODES.includes(mode)) return badRequest("Parâmetro 'mode' inválido");
  if (!from || !to) return badRequest("Parâmetros 'from' e 'to' devem ser 'lat,lng'");
  try {
    return ok(await computeRoute(from, to, mode), mode === "transit" ? 600 : 86400);
  } catch (e) {
    return fail(e);
  }
}
