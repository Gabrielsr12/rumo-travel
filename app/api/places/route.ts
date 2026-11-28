import type { NextRequest } from "next/server";
import { CATEGORIES } from "@/lib/categories";
import { parseLatLng } from "@/lib/geo";
import { searchPlaces } from "@/lib/server/places";
import { badRequest, fail, ok } from "@/lib/server/respond";
import type { CategoryId } from "@/lib/types";

/** GET /api/places?category=museum&center=lat,lng&radius=2500 */
export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const category = sp.get("category") as CategoryId;
  const center = parseLatLng(sp.get("center"));
  if (!category || !(category in CATEGORIES)) return badRequest("Categoria inválida");
  if (!center) return badRequest("Parâmetro 'center' deve ser 'lat,lng'");
  try {
    const places = await searchPlaces(category, center, Number(sp.get("radius")) || 2500);
    return ok({ places }, 86400);
  } catch (e) {
    return fail(e);
  }
}
