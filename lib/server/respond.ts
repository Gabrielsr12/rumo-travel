import { NextResponse } from "next/server";
import { ProviderError } from "./http";

export function ok<T>(data: T, maxAge = 3600) {
  return NextResponse.json(data, { headers: { "Cache-Control": `public, s-maxage=${maxAge}, stale-while-revalidate=${maxAge * 4}` } });
}

export function fail(e: unknown) {
  if (e instanceof ProviderError) return NextResponse.json({ error: e.message }, { status: e.status });
  console.error(e);
  return NextResponse.json({ error: "Erro inesperado no servidor" }, { status: 500 });
}

export function badRequest(message: string) {
  return NextResponse.json({ error: message }, { status: 400 });
}
