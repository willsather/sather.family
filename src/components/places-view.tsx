"use client";

import "leaflet/dist/leaflet.css";

import type L from "leaflet";
import { Compass, MapPin } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import {
  buildPlacesAndRoutes,
  formatDisplayName,
  formatLifespan,
  type MigrationRoute,
  type PlaceCluster,
} from "@/lib/genealogy";
import type { FamilyArchive } from "@/lib/types";

interface PlacesViewProps {
  archive: FamilyArchive;
  onSelectPerson: (personId: string) => void;
}

type RegionKey = "transatlantic" | "us" | "minnesota" | "norway" | "europe";

const REGION_VIEWS: Record<
  RegionKey,
  { label: string; center: [number, number]; zoom: number }
> = {
  transatlantic: { label: "All", center: [48, -36], zoom: 2 },
  us: { label: "United States", center: [41.5, -93], zoom: 4 },
  minnesota: { label: "Minnesota", center: [46.1, -94.6], zoom: 6 },
  norway: { label: "Norway", center: [60.6, 9.6], zoom: 6 },
  europe: { label: "Italy & Europe", center: [50.5, 8.5], zoom: 4 },
};

const BRANCH_STROKE: Record<string, string> = {
  "sather-paternal": "#8F7C64",
  "sather-maternal": "#5B748A",
  "koopman-paternal": "#9A626A",
  "koopman-maternal": "#7F5973",
};

function interpolateArc(route: MigrationRoute): Array<[number, number]> {
  const steps = 28;
  const pts: Array<[number, number]> = [];
  const midLat =
    (route.fromLat + route.toLat) / 2 +
    Math.min(11, Math.abs(route.fromLng - route.toLng) * 0.14);
  const midLng = (route.fromLng + route.toLng) / 2;

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const inv = 1 - t;
    const lat =
      inv * inv * route.fromLat + 2 * inv * t * midLat + t * t * route.toLat;
    const lng =
      inv * inv * route.fromLng + 2 * inv * t * midLng + t * t * route.toLng;
    pts.push([lat, lng]);
  }
  return pts;
}

export function PlacesView({ archive, onSelectPerson }: PlacesViewProps) {
  const { places, routes } = useMemo(
    () => buildPlacesAndRoutes(archive),
    [archive],
  );
  const [region, setRegion] = useState<RegionKey>("transatlantic");
  const [selectedPlace, setSelectedPlace] = useState<PlaceCluster | null>(
    () => places[0] ?? null,
  );

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersRef = useRef<Array<{ id: string; marker: L.Marker }>>([]);

  useEffect(() => {
    let cancelled = false;
    const container = mapContainerRef.current;
    if (!container) return;

    void import("leaflet").then((leaflet) => {
      if (cancelled || !mapContainerRef.current) return;

      const initial = REGION_VIEWS.transatlantic;
      const map = leaflet.map(mapContainerRef.current, {
        center: initial.center,
        zoom: initial.zoom,
        minZoom: 2,
        maxZoom: 13,
        zoomControl: false,
        worldCopyJump: true,
      });

      leaflet.control.zoom({ position: "topright" }).addTo(map);

      // single-layer esri world topo basemap (free, keyless, built-in labels)
      leaflet
        .tileLayer(
          "https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}",
          {
            maxZoom: 16,
            attribution: "Tiles &copy; Esri",
          },
        )
        .addTo(map);

      // migration geodesic arcs
      for (const r of routes) {
        leaflet
          .polyline(interpolateArc(r), {
            color: BRANCH_STROKE[r.familySide] ?? "#6B6760",
            weight: 1.8,
            opacity: 0.65,
            dashArray: "5 5",
          })
          .bindTooltip(`${r.label}: ${r.fromLabel} → ${r.toLabel}`, {
            sticky: true,
          })
          .addTo(map);
      }

      const created: Array<{ id: string; marker: L.Marker }> = [];
      for (const pl of places) {
        const size = Math.min(
          34,
          Math.round(20 + Math.sqrt(pl.people.length) * 3.4),
        );
        const icon = leaflet.divIcon({
          className: "sather-map-pin",
          html: `<div style="width:${size}px;height:${size}px" class="sather-pin-dot flex items-center justify-center rounded-full border-2 border-[#1B1A18] bg-white font-mono text-[10px] font-medium text-[#1B1A18] shadow-md transition-transform hover:scale-110">${pl.people.length}</div>`,
          iconSize: [size, size],
          iconAnchor: [size / 2, size / 2],
        });

        const marker = leaflet
          .marker([pl.lat, pl.lng], { icon, title: pl.label })
          .addTo(map);

        marker.on("click", () => {
          setSelectedPlace(pl);
          map.flyTo([pl.lat, pl.lng], Math.max(map.getZoom(), 7), {
            duration: 0.65,
          });
        });

        created.push({ id: pl.id, marker });
      }

      markersRef.current = created;
      mapRef.current = map;
    });

    return () => {
      cancelled = true;
      mapRef.current?.remove();
      mapRef.current = null;
      markersRef.current = [];
    };
  }, [places, routes]);

  // highlight selected marker cleanly
  useEffect(() => {
    for (const item of markersRef.current) {
      const root = item.marker.getElement();
      const dot = root?.querySelector<HTMLDivElement>(".sather-pin-dot");
      if (!dot) continue;
      if (selectedPlace?.id === item.id) {
        dot.style.backgroundColor = "#1B1A18";
        dot.style.color = "#FAF9F5";
        dot.style.borderColor = "#FAF9F5";
      } else {
        dot.style.backgroundColor = "#FFFFFF";
        dot.style.color = "#1B1A18";
        dot.style.borderColor = "#1B1A18";
      }
    }
  }, [selectedPlace]);

  const focusRegion = (key: RegionKey) => {
    setRegion(key);
    const view = REGION_VIEWS[key];
    mapRef.current?.flyTo(view.center, view.zoom, { duration: 0.75 });
  };

  const focusPlace = (pl: PlaceCluster) => {
    setSelectedPlace(pl);
    mapRef.current?.flyTo([pl.lat, pl.lng], 7, { duration: 0.7 });
  };

  return (
    <div className="h-full overflow-y-auto px-4 pt-20 pb-28 sm:px-8">
      <div className="mx-auto max-w-6xl">
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-serif text-3xl text-ink tracking-tight">
              Ancestral Places &amp; Migration
            </h1>
            <p className="mt-1 text-ink-muted text-sm">
              Interactive map tracing family origins from Norway, England,
              Germany, the Netherlands, Italy, and colonial America to Minnesota
              and Texas.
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
          {/* real interactive leaflet map */}
          <div className="relative overflow-hidden rounded-3xl border border-ink/10 bg-parchment-200 shadow-sm lg:col-span-2">
            <div
              ref={mapContainerRef}
              className="z-0 h-[340px] w-full sm:h-[500px] [&_.leaflet-tile-pane]:[filter:saturate(0.32)_contrast(0.96)_brightness(1.03)]"
            />

            {/* legend strip */}
            <div className="relative z-10 flex flex-wrap items-center gap-x-4 gap-y-1 border-ink/8 border-t bg-white/95 px-4 py-2.5 text-[11px] text-ink-muted">
              <span className="inline-flex items-center gap-1.5 font-medium text-ink">
                <Compass className="size-3.5" />
                Routes:
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-[#8F7C64]" /> Sather
                &amp; Garden
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-[#5E7B64]" /> Juve &amp;
                Morken
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-[#5B748A]" /> Sparks
                &amp; Wester
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-[#9A626A]" /> Koopman
                &amp; Jasper
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-[#7F5973]" /> Rutar
                &amp; Panichi
              </span>
            </div>
          </div>

          {/* selected place detail panel */}
          <div className="flex max-h-[545px] flex-col rounded-3xl border border-ink/10 bg-white p-5 shadow-sm">
            {selectedPlace ? (
              <>
                <div className="mb-3">
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-parchment-200 px-2.5 py-0.5 font-mono text-[10px] text-ink-muted uppercase">
                    <MapPin className="size-3" />
                    {selectedPlace.country}
                  </div>
                  <h2 className="mt-2 font-serif text-ink text-xl leading-snug">
                    {selectedPlace.label}
                  </h2>
                  <p className="mt-0.5 font-mono text-[11px] text-ink-muted">
                    {selectedPlace.lat.toFixed(3)},{" "}
                    {selectedPlace.lng.toFixed(3)}
                  </p>
                </div>

                <div className="mb-2 font-medium text-[11px] text-ink-muted uppercase tracking-wider">
                  Connected ancestors ({selectedPlace.people.length})
                </div>
                <div className="flex-1 space-y-1.5 overflow-y-auto pr-1">
                  {selectedPlace.people.map((person) => (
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

        {/* full place directory below */}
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
                  selectedPlace?.id === pl.id
                    ? "border-ink bg-white shadow-sm"
                    : "border-ink/8 bg-white hover:border-ink/25"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="font-serif text-base text-ink leading-snug">
                    {pl.label}
                  </div>
                  <span className="shrink-0 font-mono text-ink-muted text-xs">
                    {pl.people.length}
                  </span>
                </div>
                <div className="mt-1 font-mono text-[11px] text-ink-muted">
                  {pl.events.length} recorded events · {pl.country}
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
