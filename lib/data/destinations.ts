import type { Destination } from "../types";

export const POPULAR_DESTINATIONS: (Destination & { emoji: string })[] = [
  { name: "Paris", country: "França", countryCode: "fr", center: { lat: 48.8566, lng: 2.3522 }, emoji: "🗼" },
  { name: "Rio de Janeiro", country: "Brasil", countryCode: "br", center: { lat: -22.9068, lng: -43.1729 }, emoji: "⛰️" },
  { name: "Lisboa", country: "Portugal", countryCode: "pt", center: { lat: 38.7223, lng: -9.1393 }, emoji: "🚋" },
  { name: "Roma", country: "Itália", countryCode: "it", center: { lat: 41.9028, lng: 12.4964 }, emoji: "🏛️" },
  { name: "Londres", country: "Reino Unido", countryCode: "gb", center: { lat: 51.5072, lng: -0.1276 }, emoji: "🎡" },
  { name: "Nova York", country: "Estados Unidos", countryCode: "us", center: { lat: 40.7128, lng: -74.006 }, emoji: "🗽" },
  { name: "Buenos Aires", country: "Argentina", countryCode: "ar", center: { lat: -34.6037, lng: -58.3816 }, emoji: "💃" },
  { name: "Tóquio", country: "Japão", countryCode: "jp", center: { lat: 35.6762, lng: 139.6503 }, emoji: "🗾" },
];
