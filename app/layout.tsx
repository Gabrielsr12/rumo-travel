import "@fontsource-variable/inter";
import "@fontsource-variable/bricolage-grotesque";
import "leaflet/dist/leaflet.css";
import "./globals.css";
import type { Metadata, Viewport } from "next";
import { Toaster } from "sonner";
import { StoreHydrator } from "@/components/layout/store-hydrator";

export const metadata: Metadata = {
  title: { default: "Rumo — Planeje sua viagem", template: "%s · Rumo" },
  description: "Organize destinos, rotas, transporte e experiências em um único mapa.",
};

export const viewport: Viewport = {
  themeColor: "#F7F5F0",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>
        <StoreHydrator />
        {children}
        <Toaster position="top-center" toastOptions={{ classNames: { toast: "!rounded-xl !border-line !shadow-float !font-sans" } }} />
      </body>
    </html>
  );
}
