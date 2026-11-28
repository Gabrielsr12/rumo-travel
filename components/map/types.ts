/* Provider-agnostic map contract. To switch to Mapbox GL / Google Maps,
   implement a component with these props and swap it in map-view.tsx. */

export interface MapMarker {
  id: string;
  lat: number;
  lng: number;
  title: string;
  variant: "stop" | "poi" | "search" | "station";
  /** number shown inside stop pins */
  label?: string;
  /** emoji shown in poi pins */
  emoji?: string;
  color?: string;
  selected?: boolean;
  muted?: boolean;
}

export interface MapRoute {
  id: string;
  /** [lat, lng] */
  coords: [number, number][];
  color: string;
  /** e.g. "2 8" */
  dash?: string;
  /** straight connector shown when no real route exists */
  estimated?: boolean;
  /** dimmed preview (suggestion) */
  preview?: boolean;
  weight?: number;
}

export interface MapFocus {
  key: string;
  lat: number;
  lng: number;
  zoom?: number;
}

export interface MapViewProps {
  markers: MapMarker[];
  routes: MapRoute[];
  /** changing this value refits the view to markers/routes */
  fitKey?: string;
  /** when set, fly to this point */
  focus?: MapFocus | null;
  center: { lat: number; lng: number };
  zoom?: number;
  onMarkerClick?: (id: string) => void;
  onViewChange?: (view: { center: { lat: number; lng: number }; radiusM: number }) => void;
  className?: string;
  /** extra bottom padding (px) used when fitting bounds — e.g. under a mobile bottom sheet */
  padBottom?: number;
  padLeft?: number;
  interactive?: boolean;
}
