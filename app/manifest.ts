import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Rumo — Planeje sua viagem",
    short_name: "Rumo",
    description: "Organize destinos, rotas, transporte e experiências em um único mapa.",
    start_url: "/",
    display: "standalone",
    background_color: "#F7F5F0",
    theme_color: "#16181D",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
