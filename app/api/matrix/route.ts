import type { NextRequest } from "next/server";
import { computeMatrix } from "@/lib/server/routing";
import { badRequest, fail, ok } from "@/lib/server/respond";
import type { LatLng, TransportMode } from "@/lib/types";

/** POST /api/matrix { mode, points: [{lat,lng}] } → durations (s) & distances (m) */
export async function POST(req: NextRequest) {
  let body: { mode?: TransportMode; points?: LatLng[] };
  try {
    body = await req.json();
  } catch {
    return badRequest("JSON inválido");
  }
  const { mode, points } = body;
  if (!mode || !["walk", "car", "bike", "transit"].includes(mode)) return badRequest("Parâmetro 'mode' inválido");
  if (!Array.isArray(points) || points.length < 2 || points.length > 25) return badRequest("Envie entre 2 e 25 pontos");
  if (points.some((p) => typeof p?.lat !== "number" || typeof p?.lng !== "number")) return badRequest("Pontos inválidos");
  try {
    return ok(await computeMatrix(points, mode), 86400);
  } catch (e) {
    return fail(e);
  }
}
