"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <div className="grid min-h-dvh place-items-center p-6 text-center">
      <div>
        <p className="text-5xl">⚠️</p>
        <h1 className="mt-4 font-display text-3xl font-extrabold">Algo deu errado</h1>
        <p className="mt-2 max-w-sm text-muted">Seus dados continuam salvos neste navegador. Tente recarregar esta parte da página.</p>
        <Button className="mt-6" onClick={reset}>
          Tentar de novo
        </Button>
      </div>
    </div>
  );
}
