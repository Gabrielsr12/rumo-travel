import type { NextRequest } from "next/server";
import { parseLatLng } from "@/lib/geo";
import { geocode } from "@/lib/server/geocoding";
import { badRequest, fail, ok } from "@/lib/server/respond";

/** GET /api/geocode?q=louvre&near=lat,lng&places=1 */
export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const q = (sp.get("q") ?? "").trim();
  if (q.length < 2) return badRequest("Digite pelo menos 2 caracteres");
  if (q.length > 160) return badRequest("Busca muito longa");
  try {
    const results = await geocode(q, {
      near: parseLatLng(sp.get("near")) ?? undefined,
      placesOnly: sp.get("places") === "1",
      limit: Math.min(Number(sp.get("limit")) || 8, 15),
    });
    return ok({ results }, 86400);
  } catch (e) {
    return fail(e);
  }
}
