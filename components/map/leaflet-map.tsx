"use client";

import L from "leaflet";
import { useEffect, useMemo, useRef } from "react";
import { MapContainer, Marker, Polyline, TileLayer, Tooltip, useMap, useMapEvents } from "react-leaflet";
import { cn } from "@/lib/utils";
import type { MapMarker, MapViewProps } from "./types";

function tileConfig() {
  const custom = process.env.NEXT_PUBLIC_MAP_TILE_URL;
  if (custom) return { url: custom, attribution: process.env.NEXT_PUBLIC_MAP_TILE_ATTRIBUTION || "" };
  const mb = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;
  if (mb) {
    return {
      url: `https://api.mapbox.com/styles/v1/mapbox/streets-v12/tiles/256/{z}/{x}/{y}@2x?access_token=${mb}`,
      attribution: '© <a href="https://www.mapbox.com/about/maps/">Mapbox</a> © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    };
  }
  return {
    url: "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png",
    attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> © <a href="https://carto.com/attributions">CARTO</a>',
  };
}

const iconCache = new Map<string, L.DivIcon>();
function iconFor(m: MapMarker) {
  const key = `${m.variant}|${m.label}|${m.emoji}|${m.color}|${m.selected}|${m.muted}`;
  const hit = iconCache.get(key);
  if (hit) return hit;
  let icon: L.DivIcon;
  if (m.variant === "stop") {
    icon = L.divIcon({
      className: cn("rumo-pin", m.selected && "rumo-pin--selected"),
      html: `<div class="rumo-pin__dot" style="background:${m.color ?? "#16181D"};opacity:${m.muted ? 0.45 : 1}"><span>${m.label ?? ""}</span></div>`,
      iconSize: [30, 30],
      iconAnchor: [15, 34],
      tooltipAnchor: [0, -30],
    });
  } else {
    icon = L.divIcon({
      className: "rumo-pin",
      html: `<div class="rumo-poi rumo-poi--${m.variant} ${m.selected ? "rumo-poi--selected" : ""}">${m.emoji ?? "📍"}</div>`,
      iconSize: [26, 26],
      iconAnchor: [13, 13],
      tooltipAnchor: [0, -14],
    });
  }
  iconCache.set(key, icon);
  return icon;
}

function FitBounds({ fitKey, markers, routes, padBottom = 0, padLeft = 0 }: Pick<MapViewProps, "fitKey" | "markers" | "routes" | "padBottom" | "padLeft">) {
  const map = useMap();
  const last = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (!fitKey || fitKey === last.current) return;
    const pts: L.LatLngExpression[] = [
      ...markers.filter((m) => m.variant === "stop" || m.variant === "search").map((m) => [m.lat, m.lng] as [number, number]),
      ...routes.flatMap((r) => r.coords),
    ];
    if (!pts.length) return;
    last.current = fitKey;
    const bounds = L.latLngBounds(pts);
    map.flyToBounds(bounds, {
      paddingTopLeft: [40 + padLeft, 60],
      paddingBottomRight: [40, 40 + padBottom],
      maxZoom: 16,
      duration: 0.6,
    });
  }, [fitKey, markers, routes, map, padBottom, padLeft]);
  return null;
}

function Focus({ focus }: Pick<MapViewProps, "focus">) {
  const map = useMap();
  useEffect(() => {
    if (focus) map.flyTo([focus.lat, focus.lng], focus.zoom ?? Math.max(map.getZoom(), 15), { duration: 0.5 });
  }, [focus?.key]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

function ViewEvents({ onViewChange }: Pick<MapViewProps, "onViewChange">) {
  const map = useMapEvents({
    moveend() {
      if (!onViewChange) return;
      const c = map.getCenter();
      const b = map.getBounds();
      const radiusM = Math.min(c.distanceTo(b.getNorthEast()), 8000);
      onViewChange({ center: { lat: c.lat, lng: c.lng }, radiusM });
    },
  });
  useEffect(() => {
    // Leaflet needs a size recalculation when its container resizes (sheets, sidebars).
    const el = map.getContainer();
    const ro = new ResizeObserver(() => map.invalidateSize({ pan: false }));
    ro.observe(el);
    return () => ro.disconnect();
  }, [map]);
  return null;
}

export function LeafletMap({
  markers,
  routes,
  fitKey,
  focus,
  center,
  zoom = 13,
  onMarkerClick,
  onViewChange,
  className,
  padBottom,
  padLeft,
  interactive = true,
}: MapViewProps) {
  const tiles = useMemo(tileConfig, []);
  const sortedMarkers = useMemo(() => [...markers].sort((a, b) => Number(a.variant === "stop") - Number(b.variant === "stop") || Number(!!a.selected) - Number(!!b.selected)), [markers]);

  return (
    <MapContainer
      center={[center.lat, center.lng]}
      zoom={zoom}
      zoomControl={false}
      scrollWheelZoom={interactive}
      dragging={interactive}
      doubleClickZoom={interactive}
      touchZoom={interactive}
      keyboard={interactive}
      className={cn("h-full w-full", className)}
      attributionControl
    >
      <TileLayer url={tiles.url} attribution={tiles.attribution} detectRetina maxZoom={19} />
      {interactive && <ZoomControl />}
      {routes.map((r) => (
        <RouteLine key={r.id} route={r} />
      ))}
      {sortedMarkers.map((m) => (
        <Marker
          key={m.id}
          position={[m.lat, m.lng]}
          icon={iconFor(m)}
          zIndexOffset={m.selected ? 1000 : m.variant === "stop" ? 500 : 0}
          eventHandlers={{ click: () => onMarkerClick?.(m.id) }}
          keyboard
          title={m.title}
          alt={m.title}
        >
          <Tooltip direction="top" className="rumo-tip" opacity={1}>
            {m.label ? `${m.label}. ` : ""}
            {m.title}
          </Tooltip>
        </Marker>
      ))}
      <FitBounds fitKey={fitKey} markers={markers} routes={routes} padBottom={padBottom} padLeft={padLeft} />
      <Focus focus={focus} />
      <ViewEvents onViewChange={onViewChange} />
    </MapContainer>
  );
}

function ZoomControl() {
  const map = useMap();
  useEffect(() => {
    const ctl = L.control.zoom({ position: "bottomright", zoomInTitle: "Aproximar", zoomOutTitle: "Afastar" });
    ctl.addTo(map);
    return () => {
      ctl.remove();
    };
  }, [map]);
  return null;
}

function RouteLine({ route }: { route: MapViewProps["routes"][number] }) {
  if (route.coords.length < 2) return null;
  const opacity = route.preview ? 0.55 : 1;
  return (
    <>
      {!route.estimated && (
        <Polyline positions={route.coords} pathOptions={{ color: "#ffffff", weight: (route.weight ?? 5) + 4, opacity: 0.9 * opacity, lineCap: "round", lineJoin: "round" }} interactive={false} />
      )}
      <Polyline
        positions={route.coords}
        pathOptions={{
          color: route.estimated ? "#686C74" : route.color,
          weight: route.estimated ? 2 : route.weight ?? 5,
          opacity: route.estimated ? 0.7 : opacity,
          dashArray: route.estimated ? "4 8" : route.dash,
          lineCap: "round",
          lineJoin: "round",
        }}
        interactive={false}
      />
    </>
  );
}
