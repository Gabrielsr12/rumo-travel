import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="grid min-h-dvh place-items-center p-6 text-center">
      <div>
        <p className="text-5xl">🧭</p>
        <h1 className="mt-4 font-display text-3xl font-extrabold">Página não encontrada</h1>
        <p className="mt-2 text-muted">Esse caminho não leva a lugar nenhum.</p>
        <Button asChild className="mt-6">
          <Link href="/trips">Ir para minhas viagens</Link>
        </Button>
      </div>
    </div>
  );
}
