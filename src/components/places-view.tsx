"use client";

import "leaflet/dist/leaflet.css";

import type L from "leaflet";
import { MapPin } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import {
  buildPlacesAndRoutes,
  formatDisplayName,
  formatLifespan,
  type MigrationRoute,
  type PlaceCluster,
} from "@/lib/genealogy";
import type { FamilyArchive, Person } from "@/lib/types";

import { CountryFlag } from "./country-flag";

interface PlacesViewProps {
  archive: FamilyArchive;
  onSelectPerson: (personId: string) => void;
}

type RegionKey = "transatlantic" | "us" | "minnesota" | "norway" | "europe";
type MapDepth = "country" | "region" | "city";

interface MapNode {
  id: string;
  label: string;
  shortLabel: string;
  country: string;
  lat: number;
  lng: number;
  people: Person[];
  depth: MapDepth;
  childCount: number;
}

const REGION_VIEWS: Record<
  RegionKey,
  { label: string; center: [number, number]; zoom: number }
> = {
  transatlantic: { label: "World", center: [46, -34], zoom: 2 },
  us: { label: "United States", center: [39.5, -93], zoom: 4 },
  minnesota: { label: "Minnesota", center: [46.3, -94.6], zoom: 6 },
  norway: { label: "Norway", center: [60.8, 9.6], zoom: 6 },
  europe: { label: "Europe", center: [51.2, 8.5], zoom: 4 },
};

const COUNTRY_META: Record<
  string,
  { label: string; short: string; lat: number; lng: number }
> = {
  US: { label: "United States", short: "USA", lat: 41.2, lng: -94.5 },
  NO: { label: "Norway", short: "Norway", lat: 60.9, lng: 10.1 },
  NL: { label: "Netherlands", short: "Netherlands", lat: 52.8, lng: 5.7 },
  IT: { label: "Italy", short: "Italy", lat: 44.3, lng: 10.4 },
  DE: { label: "Germany", short: "Germany", lat: 52.6, lng: 8.6 },
  GB: { label: "England", short: "England", lat: 51.3, lng: 0.7 },
  SI: { label: "Slovenia", short: "Slovenia", lat: 45.95, lng: 14.55 },
  PL: { label: "Poland", short: "Poland", lat: 52.2, lng: 19.4 },
  HR: { label: "Croatia", short: "Croatia", lat: 45.8, lng: 16.0 },
  CA: { label: "Canada", short: "Canada", lat: 45.5, lng: -75.7 },
};

const US_STATES: ReadonlyArray<readonly [string, string]> = [
  ["Minnesota", "MN"],
  ["Texas", "TX"],
  ["Iowa", "IA"],
  ["North Dakota", "ND"],
  ["South Dakota", "SD"],
  ["Wisconsin", "WI"],
  ["Kentucky", "KY"],
  ["North Carolina", "NC"],
  ["South Carolina", "SC"],
  ["Virginia", "VA"],
  ["Tennessee", "TN"],
  ["Mississippi", "MS"],
  ["Missouri", "MO"],
  ["Ohio", "OH"],
  ["Pennsylvania", "PA"],
  ["Louisiana", "LA"],
  ["Arkansas", "AR"],
  ["Illinois", "IL"],
  ["Indiana", "IN"],
  ["Kansas", "KS"],
  ["New Mexico", "NM"],
  ["New York", "NY"],
  ["Maryland", "MD"],
  ["Georgia", "GA"],
  ["Alabama", "AL"],
  ["Oklahoma", "OK"],
  ["Nebraska", "NE"],
  ["California", "CA"],
  ["Washington", "WA"],
  ["Oregon", "OR"],
  ["Michigan", "MI"],
];

function extractRegionName(pl: PlaceCluster): { label: string; abbr: string } {
  const lower = pl.label.toLowerCase();
  if (pl.country === "US") {
    const segments = pl.label
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .reverse();
    for (const seg of segments) {
      for (const [st, abbr] of US_STATES) {
        if (seg === st.toLowerCase() || seg === abbr.toLowerCase()) {
          return { label: st, abbr };
        }
      }
    }
    for (const [st, abbr] of US_STATES) {
      if (lower.includes(st.toLowerCase())) return { label: st, abbr };
    }
    return { label: "United States", abbr: "US" };
  }
  if (pl.country === "NO") {
    if (/hedmark|ringsaker|brøttum|furnes|hamar/.test(lower))
      return { label: "Hedmark", abbr: "Hedmark" };
    if (/telemark|tinn|dal/.test(lower))
      return { label: "Telemark", abbr: "Telemark" };
    if (
      /oppland|innlandet|valdres|toten|fåberg|lillehammer|vang|aurdal/.test(
        lower,
      )
    )
      return { label: "Oppland", abbr: "Oppland" };
    if (
      /akershus|nannestad|hurdal|ullensaker|eidsvoll|kristiania|oslo/.test(
        lower,
      )
    )
      return { label: "Akershus", abbr: "Akershus" };
    if (/møre|romsdal|ørsta|volda|hjørundfjord|sunnmøre/.test(lower))
      return { label: "Møre og Romsdal", abbr: "Sunnmøre" };
    if (/bergen|hordaland/.test(lower))
      return { label: "Vestland", abbr: "Vestland" };
    return { label: "Norway", abbr: "Norway" };
  }
  if (pl.country === "NL") {
    if (
      /friesland|achtkarspelen|franekeradeel|menaldumadeel|baarderadeel|wonseradeel|aengwirden|berlikum|leeuwarden/.test(
        lower,
      )
    )
      return { label: "Friesland", abbr: "Friesland" };
    if (/groningen|oldekerk|grootegast|zuidhorn|marum/.test(lower))
      return { label: "Groningen", abbr: "Groningen" };
    if (
      /zuid-holland|barendrecht|heerjansdam|kleine lindt|rotterdam|dordrecht/.test(
        lower,
      )
    )
      return { label: "Zuid-Holland", abbr: "Zuid-Holland" };
    return { label: "Netherlands", abbr: "NL" };
  }
  if (pl.country === "IT") {
    if (/marche|cagli|pesaro|urbino|sassoferrato|ancona|acquaviva/.test(lower))
      return { label: "Marche", abbr: "Marche" };
    if (/piedmont|piemonte|torino|turin|robassomero|caselle|ciriè/.test(lower))
      return { label: "Piedmont", abbr: "Piedmont" };
    return { label: "Italy", abbr: "Italy" };
  }
  if (pl.country === "DE") {
    if (
      /ostfriesland|aurich|wittmund|leer|marx|strackholt|reepsholt|friedeburg|hannover/.test(
        lower,
      )
    )
      return { label: "Ostfriesland", abbr: "Ostfriesland" };
    if (/hessen|hesse/.test(lower)) return { label: "Hesse", abbr: "Hesse" };
    if (/oldenburg/.test(lower))
      return { label: "Oldenburg", abbr: "Oldenburg" };
    return { label: "Germany", abbr: "Germany" };
  }
  if (pl.country === "GB") {
    if (/kent/.test(lower)) return { label: "Kent", abbr: "Kent" };
    return { label: "England", abbr: "England" };
  }
  if (pl.country === "SI") return { label: "Carniola", abbr: "Carniola" };
  if (pl.country === "PL") return { label: "Poland", abbr: "Poland" };

  const parts = pl.label.split(",").map((s) => s.trim());
  const fallback =
    parts.length >= 2 ? parts[parts.length - 2] || pl.label : pl.label;
  return { label: fallback, abbr: fallback };
}

function zoomToDepth(zoom: number): MapDepth {
  if (zoom <= 3) return "country";
  if (zoom <= 5) return "region";
  return "city";
}

function interpolateArc(
  fromLat: number,
  fromLng: number,
  toLat: number,
  toLng: number,
): Array<[number, number]> {
  const steps = 28;
  const pts: Array<[number, number]> = [];
  const midLat =
    (fromLat + toLat) / 2 + Math.min(10, Math.abs(fromLng - toLng) * 0.12);
  const midLng = (fromLng + toLng) / 2;

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const inv = 1 - t;
    const lat = inv * inv * fromLat + 2 * inv * t * midLat + t * t * toLat;
    const lng = inv * inv * fromLng + 2 * inv * t * midLng + t * t * toLng;
    pts.push([lat, lng]);
  }
  return pts;
}

function shortCityLabel(label: string): string {
  const first = label.split(",")[0]?.trim() ?? label;
  return first.length > 22 ? `${first.slice(0, 20)}…` : first;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function PlacesView({ archive, onSelectPerson }: PlacesViewProps) {
  const { places, routes } = useMemo(
    () => buildPlacesAndRoutes(archive),
    [archive],
  );
  const [region, setRegion] = useState<RegionKey>("transatlantic");
  const [zoomLevel, setZoomLevel] = useState<number>(2);
  const [mapReady, setMapReady] = useState(false);
  const depth = zoomToDepth(zoomLevel);

  // Aggregate nodes for each semantic depth
  const { countryNodes, regionNodes, cityNodes, countryCorridors } =
    useMemo(() => {
      // 1. Country nodes
      const byCountry = new Map<
        string,
        { peopleMap: Map<string, Person>; places: PlaceCluster[] }
      >();
      for (const pl of places) {
        const code = pl.country || "US";
        const bucket = byCountry.get(code) ?? {
          peopleMap: new Map<string, Person>(),
          places: [],
        };
        bucket.places.push(pl);
        for (const person of pl.people) bucket.peopleMap.set(person.id, person);
        byCountry.set(code, bucket);
      }

      const cNodes: MapNode[] = Array.from(byCountry.entries())
        .map(([code, data]) => {
          const meta = COUNTRY_META[code];
          const avgLat =
            data.places.reduce((sum, p) => sum + p.lat, 0) / data.places.length;
          const avgLng =
            data.places.reduce((sum, p) => sum + p.lng, 0) / data.places.length;
          return {
            id: `country-${code}`,
            label: meta?.label ?? code,
            shortLabel: meta?.short ?? code,
            country: code,
            lat: meta?.lat ?? avgLat,
            lng: meta?.lng ?? avgLng,
            people: Array.from(data.peopleMap.values()),
            depth: "country" as const,
            childCount: data.places.length,
          };
        })
        .sort((a, b) => b.people.length - a.people.length);

      // 2. State / Region nodes
      const byRegion = new Map<
        string,
        {
          label: string;
          abbr: string;
          country: string;
          peopleMap: Map<string, Person>;
          latSum: number;
          lngSum: number;
          weight: number;
          placesCount: number;
        }
      >();
      for (const pl of places) {
        const reg = extractRegionName(pl);
        const key = `${pl.country}:${reg.label}`;
        const existing = byRegion.get(key) ?? {
          label: reg.label,
          abbr: reg.abbr,
          country: pl.country || "US",
          peopleMap: new Map<string, Person>(),
          latSum: 0,
          lngSum: 0,
          weight: 0,
          placesCount: 0,
        };
        const w = Math.max(1, pl.people.length);
        existing.latSum += pl.lat * w;
        existing.lngSum += pl.lng * w;
        existing.weight += w;
        existing.placesCount += 1;
        for (const person of pl.people) {
          existing.peopleMap.set(person.id, person);
        }
        byRegion.set(key, existing);
      }

      const rNodes: MapNode[] = Array.from(byRegion.entries())
        .map(([key, data]) => ({
          id: `region-${key}`,
          label:
            data.country === "US"
              ? `${data.label}, United States`
              : `${data.label}, ${COUNTRY_META[data.country]?.label ?? data.country}`,
          shortLabel: data.abbr,
          country: data.country,
          lat: data.latSum / data.weight,
          lng: data.lngSum / data.weight,
          people: Array.from(data.peopleMap.values()),
          depth: "region" as const,
          childCount: data.placesCount,
        }))
        .sort((a, b) => b.people.length - a.people.length);

      // 3. City / Town / Parish nodes
      const ctNodes: MapNode[] = places.map((pl) => ({
        id: pl.id,
        label: pl.label,
        shortLabel: shortCityLabel(pl.label),
        country: pl.country || "US",
        lat: pl.lat,
        lng: pl.lng,
        people: pl.people,
        depth: "city" as const,
        childCount: 1,
      }));

      // 4. Clean aggregated country -> US migration corridors (1 curve per origin country)
      const usCenter = COUNTRY_META.US;
      const corridors = cNodes
        .filter((n) => n.country !== "US" && n.country !== "CA")
        .map((origin) => ({
          id: `corridor-${origin.country}`,
          label: `${origin.label} → United States`,
          fromLat: origin.lat,
          fromLng: origin.lng,
          toLat: usCenter.lat,
          toLng: usCenter.lng,
          count: origin.people.length,
        }));

      return {
        countryNodes: cNodes,
        regionNodes: rNodes,
        cityNodes: ctNodes,
        countryCorridors: corridors,
      };
    }, [places]);

  const [selectedNode, setSelectedNode] = useState<MapNode | null>(
    () => countryNodes[0] ?? cityNodes[0] ?? null,
  );

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const leafletRef = useRef<typeof L | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  // Initialize Leaflet map once
  useEffect(() => {
    let cancelled = false;
    const container = mapContainerRef.current;
    if (!container) return;

    void import("leaflet").then((leaflet) => {
      if (cancelled || !mapContainerRef.current) return;
      leafletRef.current = leaflet;

      const initial = REGION_VIEWS.transatlantic;
      const map = leaflet.map(mapContainerRef.current, {
        center: initial.center,
        zoom: initial.zoom,
        minZoom: 2,
        maxZoom: 12,
        zoomControl: false,
        worldCopyJump: true,
      });

      leaflet.control.zoom({ position: "topright" }).addTo(map);

      // Free keyless Esri World Light Gray Canvas — ultra-calm neutral atlas basemap
      leaflet
        .tileLayer(
          "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}",
          {
            maxZoom: 16,
            attribution: "Tiles &copy; Esri",
          },
        )
        .addTo(map);
      leaflet
        .tileLayer(
          "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}",
          {
            maxZoom: 16,
            opacity: 0.72,
          },
        )
        .addTo(map);

      const group = leaflet.layerGroup().addTo(map);
      layerGroupRef.current = group;
      mapRef.current = map;

      map.on("zoomend", () => {
        setZoomLevel(map.getZoom());
      });
      setZoomLevel(map.getZoom());
      setMapReady(true);
    });

    return () => {
      cancelled = true;
      setMapReady(false);
      mapRef.current?.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  // Re-render markers & arcs whenever zoom depth, mapReady, or selectedNode changes
  useEffect(() => {
    const leaflet = leafletRef.current;
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!mapReady || !leaflet || !map || !group) return;

    group.clearLayers();

    if (depth === "country") {
      // Calm aggregated transatlantic migration corridors (1 curve per country)
      for (const c of countryCorridors) {
        leaflet
          .polyline(interpolateArc(c.fromLat, c.fromLng, c.toLat, c.toLng), {
            color: "#8F7C64",
            weight: 1.5,
            opacity: 0.42,
            dashArray: "4 6",
          })
          .bindTooltip(c.label, {
            sticky: true,
            className: "sather-map-tooltip",
          })
          .addTo(group);
      }

      // Country pill markers
      for (const node of countryNodes) {
        const selected = selectedNode?.id === node.id;
        const bg = selected ? "#1B1A18" : "#FAF9F5";
        const fg = selected ? "#FAF9F5" : "#1B1A18";
        const sub = selected ? "rgba(250,249,245,0.75)" : "#6B6760";
        const border = selected ? "#1B1A18" : "rgba(27,26,24,0.22)";

        const icon = leaflet.divIcon({
          className: "sather-map-pill",
          html: `<div style="display:inline-flex;align-items:center;gap:6px;padding:4px 10px;border-radius:9999px;background:${bg};color:${fg};border:1px solid ${border};box-shadow:0 2px 8px rgba(27,26,24,0.12);white-space:nowrap;font-size:11px;line-height:1.2;transform:translate(-50%,-50%);cursor:pointer;">
            <span style="font-weight:500;">${escapeHtml(node.shortLabel)}</span>
            <span style="font-family:ui-monospace,monospace;font-size:10px;color:${sub};">${node.people.length}</span>
          </div>`,
          iconSize: [0, 0],
          iconAnchor: [0, 0],
        });

        const marker = leaflet
          .marker([node.lat, node.lng], { icon, title: node.label })
          .addTo(group);

        marker.on("click", () => {
          setSelectedNode(node);
          map.flyTo([node.lat, node.lng], node.country === "US" ? 4 : 5, {
            duration: 0.65,
          });
        });
      }
      return;
    }

    if (depth === "region") {
      // Compact state/region pills (abbreviated at zoom 4, full name at zoom 5) with screen-space de-overlap
      const placed: Array<{ x: number; y: number }> = [];
      for (const node of regionNodes) {
        const pt = map.latLngToContainerPoint([node.lat, node.lng]);
        const tooClose = placed.some(
          (p) => Math.abs(p.x - pt.x) < 42 && Math.abs(p.y - pt.y) < 20,
        );
        if (tooClose && selectedNode?.id !== node.id && zoomLevel <= 4) {
          continue;
        }
        placed.push({ x: pt.x, y: pt.y });

        const selected = selectedNode?.id === node.id;
        const bg = selected ? "#1B1A18" : "rgba(250,249,245,0.96)";
        const fg = selected ? "#FAF9F5" : "#1B1A18";
        const sub = selected ? "rgba(250,249,245,0.75)" : "#6B6760";
        const border = selected ? "#1B1A18" : "rgba(27,26,24,0.22)";
        const displayLabel =
          zoomLevel <= 4
            ? node.shortLabel
            : (node.label.split(",")[0] ?? node.shortLabel);

        const icon = leaflet.divIcon({
          className: "sather-map-pill",
          html: `<div style="display:inline-flex;align-items:center;gap:4px;padding:2px 8px;border-radius:9999px;background:${bg};color:${fg};border:1px solid ${border};box-shadow:0 1px 5px rgba(27,26,24,0.1);white-space:nowrap;font-size:10.5px;line-height:1.25;transform:translate(-50%,-50%);cursor:pointer;">
            <span style="font-weight:500;">${escapeHtml(displayLabel)}</span>
            <span style="font-family:ui-monospace,monospace;font-size:9.5px;color:${sub};">${node.people.length}</span>
          </div>`,
          iconSize: [0, 0],
          iconAnchor: [0, 0],
        });

        const marker = leaflet
          .marker([node.lat, node.lng], { icon, title: node.label })
          .addTo(group);

        marker.on("click", () => {
          setSelectedNode(node);
          map.flyTo([node.lat, node.lng], 7, { duration: 0.65 });
        });
      }
      return;
    }

    // City / Town / Parish level (zoom >= 6)
    // Show subtle migration lines connected to the selected city (if any) rather than all 40 at once
    const activeRoutes: MigrationRoute[] = selectedNode
      ? routes.filter(
          (r) =>
            (Math.abs(r.fromLat - selectedNode.lat) < 0.3 &&
              Math.abs(r.fromLng - selectedNode.lng) < 0.3) ||
            (Math.abs(r.toLat - selectedNode.lat) < 0.3 &&
              Math.abs(r.toLng - selectedNode.lng) < 0.3),
        )
      : [];

    for (const r of activeRoutes) {
      leaflet
        .polyline(interpolateArc(r.fromLat, r.fromLng, r.toLat, r.toLng), {
          color: "#8F7C64",
          weight: 1.5,
          opacity: 0.5,
          dashArray: "4 5",
        })
        .addTo(group);
    }

    for (const node of cityNodes) {
      const selected = selectedNode?.id === node.id;
      const size = Math.min(
        28,
        Math.round(18 + Math.sqrt(node.people.length) * 2.5),
      );
      const bg = selected ? "#1B1A18" : "#FAF9F5";
      const fg = selected ? "#FAF9F5" : "#1B1A18";
      const border = selected ? "#FAF9F5" : "rgba(27,26,24,0.45)";

      const icon = leaflet.divIcon({
        className: "sather-map-pin",
        html: `<div style="width:${size}px;height:${size}px;background:${bg};color:${fg};border:1.5px solid ${border};box-shadow:0 1px 5px rgba(27,26,24,0.16);" class="flex items-center justify-center rounded-full font-mono text-[10px] font-medium transition-transform hover:scale-110">${node.people.length}</div>`,
        iconSize: [size, size],
        iconAnchor: [size / 2, size / 2],
      });

      const marker = leaflet
        .marker([node.lat, node.lng], { icon, title: node.label })
        .bindTooltip(
          `<div style="max-width:220px;white-space:normal;font-size:11px;line-height:1.3;"><strong>${escapeHtml(node.shortLabel)}</strong> · ${node.people.length} ${node.people.length === 1 ? "person" : "people"}</div>`,
          { direction: "top", offset: [0, -10] },
        )
        .addTo(group);

      marker.on("click", () => {
        setSelectedNode(node);
        map.flyTo([node.lat, node.lng], Math.max(map.getZoom(), 8), {
          duration: 0.55,
        });
      });
    }
  }, [
    mapReady,
    zoomLevel,
    depth,
    countryNodes,
    regionNodes,
    cityNodes,
    countryCorridors,
    routes,
    selectedNode,
  ]);

  const focusRegion = (key: RegionKey) => {
    setRegion(key);
    const view = REGION_VIEWS[key];
    mapRef.current?.flyTo(view.center, view.zoom, { duration: 0.7 });
  };

  const focusPlace = (pl: PlaceCluster) => {
    const match = cityNodes.find((c) => c.id === pl.id) ?? null;
    if (match) setSelectedNode(match);
    mapRef.current?.flyTo([pl.lat, pl.lng], 8, { duration: 0.7 });
  };

  const depthLabel =
    depth === "country"
      ? "Countries"
      : depth === "region"
        ? "States & Regions"
        : "Towns & Parishes";

  return (
    <div className="h-full overflow-y-auto overscroll-contain bg-parchment-100 px-4 pt-20 pb-28 sm:px-8">
      <div className="mx-auto max-w-6xl">
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-serif text-3xl text-ink tracking-tight">
              Ancestral Places
            </h1>
            <p className="mt-1 text-ink-muted text-sm">
              Zoom in to move from countries to states &amp; regions to
              individual towns and parishes.
            </p>
          </div>
          <div className="no-scrollbar flex max-w-full shrink-0 items-center gap-1 overflow-x-auto whitespace-nowrap rounded-full border border-ink/10 bg-white p-1 shadow-sm">
            {(Object.keys(REGION_VIEWS) as RegionKey[]).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => focusRegion(key)}
                className={`rounded-full px-3 py-1 font-medium text-xs transition-colors ${
                  region === key
                    ? "bg-ink text-parchment-50"
                    : "text-ink-muted hover:text-ink"
                }`}
              >
                {REGION_VIEWS[key].label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          {/* Calm, zoom-aware Leaflet atlas */}
          <div className="relative overflow-hidden rounded-3xl border border-ink/10 bg-parchment-200 shadow-sm lg:col-span-2">
            {/* Subtle floating zoom-depth indicator */}
            <div className="pointer-events-none absolute top-3 left-3 z-[400] inline-flex items-center gap-1.5 rounded-full border border-ink/10 bg-white/90 px-3 py-1 font-medium text-[11px] text-ink shadow-sm backdrop-blur-sm">
              <span className="size-1.5 rounded-full bg-ink/60" />
              <span>{depthLabel}</span>
            </div>

            <div
              ref={mapContainerRef}
              className="z-0 h-[360px] w-full sm:h-[520px] [&_.leaflet-tile-pane]:[filter:sepia(0.14)_saturate(0.75)_contrast(0.97)_brightness(1.01)]"
            />
          </div>

          {/* Selected place detail panel */}
          <div className="flex max-h-[520px] flex-col rounded-3xl border border-ink/10 bg-white p-5 shadow-sm">
            {selectedNode ? (
              <>
                <div className="mb-3">
                  <div className="inline-flex items-center gap-1.5 text-[11px] text-ink-muted">
                    <CountryFlag code={selectedNode.country} size={11} />
                    <span className="font-mono uppercase">
                      {selectedNode.depth === "country"
                        ? "Country"
                        : selectedNode.depth === "region"
                          ? "Region"
                          : "Town / Parish"}
                    </span>
                  </div>
                  <h2 className="mt-1.5 font-serif text-ink text-xl leading-snug">
                    {selectedNode.label}
                  </h2>
                  {selectedNode.childCount > 1 && (
                    <p className="mt-0.5 text-ink-muted text-xs">
                      {selectedNode.childCount} documented locations · click
                      marker to zoom in
                    </p>
                  )}
                </div>

                <div className="mb-2 font-medium text-[11px] text-ink-muted uppercase tracking-wider">
                  Connected people ({selectedNode.people.length})
                </div>
                <div className="flex-1 space-y-1.5 overflow-y-auto overscroll-contain pr-1">
                  {selectedNode.people.map((person) => (
                    <button
                      key={person.id}
                      type="button"
                      onClick={() => onSelectPerson(person.id)}
                      className="flex w-full items-center justify-between gap-2 rounded-xl border border-ink/8 bg-parchment-50 px-3 py-2 text-left transition-colors hover:border-ink/25 hover:bg-parchment-100"
                    >
                      <div className="min-w-0">
                        <div className="truncate font-serif text-ink text-sm">
                          {formatDisplayName(person)}
                        </div>
                        <div className="font-mono text-[11px] text-ink-muted">
                          {formatLifespan(person)}
                        </div>
                      </div>
                      <span className="shrink-0 font-mono text-[10px] text-ink-muted capitalize">
                        {person.familySide.replace("-", " ")}
                      </span>
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <p className="text-ink-muted text-sm">
                Select any marker on the map to inspect the ancestors tied to
                that place.
              </p>
            )}
          </div>
        </div>

        {/* Full place directory below */}
        <div className="mt-8">
          <h3 className="mb-3 font-serif text-ink text-lg">
            All documented locations ({places.length})
          </h3>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {places.map((pl) => (
              <button
                key={pl.id}
                type="button"
                onClick={() => focusPlace(pl)}
                className={`rounded-2xl border p-4 text-left transition-colors ${
                  selectedNode?.id === pl.id
                    ? "border-ink bg-white shadow-sm"
                    : "border-ink/8 bg-white hover:border-ink/25"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 font-serif text-base text-ink leading-snug">
                    <CountryFlag code={pl.country} size={11} />
                    <span>{pl.label}</span>
                  </div>
                  <span className="shrink-0 font-mono text-ink-muted text-xs">
                    {pl.people.length}
                  </span>
                </div>
                <div className="mt-1 inline-flex items-center gap-1.5 font-mono text-[11px] text-ink-muted">
                  <MapPin className="size-3" />
                  <span>{pl.events.length} recorded events</span>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
