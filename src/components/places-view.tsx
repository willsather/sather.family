"use client";

import { Compass, MapPin } from "lucide-react";
import { useMemo, useState } from "react";

import {
  buildPlacesAndRoutes,
  formatDisplayName,
  formatLifespan,
  type PlaceCluster,
} from "@/lib/genealogy";
import type { FamilyArchive } from "@/lib/types";

interface PlacesViewProps {
  archive: FamilyArchive;
  onSelectPerson: (personId: string) => void;
}

type MapRegion = "transatlantic" | "us" | "minnesota" | "norway";

const REGION_BOUNDS: Record<
  MapRegion,
  {
    label: string;
    minLng: number;
    maxLng: number;
    minLat: number;
    maxLat: number;
  }
> = {
  transatlantic: {
    label: "Transatlantic",
    minLng: -115,
    maxLng: 22,
    minLat: 28,
    maxLat: 65,
  },
  us: {
    label: "United States",
    minLng: -108,
    maxLng: -70,
    minLat: 30,
    maxLat: 50,
  },
  minnesota: {
    label: "Minnesota & WI",
    minLng: -97.6,
    maxLng: -89.2,
    minLat: 42.5,
    maxLat: 49.0,
  },
  norway: {
    label: "Norway",
    minLng: 5.5,
    maxLng: 13.0,
    minLat: 58.2,
    maxLat: 62.5,
  },
};

const SIDE_STROKE: Record<string, string> = {
  sather: "#8F7A5B",
  juve: "#4F7A54",
  sparks: "#4D7391",
  koopman: "#9A6060",
  rutar: "#8B5E6F",
  shared: "#1C1B18",
};

// lightweight simplified coastline & reference outlines so the archival map works 100% offline with zero tile tracking
const LAND_POLYGONS: Array<{ name: string; points: Array<[number, number]> }> =
  [
    {
      name: "North America",
      points: [
        [-125, 49],
        [-124, 42],
        [-120, 34],
        [-115, 32],
        [-105, 31],
        [-97, 26],
        [-90, 29],
        [-83, 30],
        [-81, 25],
        [-80, 32],
        [-75, 35],
        [-74, 40.5],
        [-70, 42],
        [-67, 45],
        [-60, 46],
        [-64, 49],
        [-78, 52],
        [-95, 55],
        [-115, 55],
        [-125, 49],
      ],
    },
    {
      name: "Scandinavia",
      points: [
        [5.0, 59.0],
        [6.5, 58.0],
        [8.5, 58.2],
        [10.8, 59.1],
        [11.5, 58.0],
        [13.0, 55.4],
        [16.5, 56.2],
        [19.0, 59.5],
        [21.0, 64.0],
        [16.0, 66.0],
        [11.5, 64.5],
        [7.0, 62.6],
        [5.0, 60.5],
        [5.0, 59.0],
      ],
    },
    {
      name: "Western Europe & Italy",
      points: [
        [-5, 48],
        [2, 51],
        [9, 54],
        [14, 54],
        [16, 48],
        [13.5, 45.6],
        [16.5, 41.2],
        [18.2, 40.0],
        [15.8, 38.0],
        [12.5, 41.8],
        [9.0, 44.4],
        [5.0, 43.3],
        [-2, 43.4],
        [-5, 48],
      ],
    },
  ];

const MN_OUTLINE: Array<[number, number]> = [
  [-97.23, 49.0],
  [-95.15, 49.0],
  [-94.7, 48.7],
  [-92.0, 48.2],
  [-89.5, 48.0],
  [-92.1, 46.78],
  [-92.3, 46.0],
  [-92.8, 45.0],
  [-92.0, 44.4],
  [-91.2, 43.5],
  [-96.45, 43.5],
  [-96.45, 45.3],
  [-96.8, 46.2],
  [-96.8, 47.0],
  [-97.23, 49.0],
];

export function PlacesView({ archive, onSelectPerson }: PlacesViewProps) {
  const [region, setRegion] = useState<MapRegion>("transatlantic");
  const { places, routes } = useMemo(
    () => buildPlacesAndRoutes(archive),
    [archive],
  );
  const [selectedPlace, setSelectedPlace] = useState<PlaceCluster | null>(
    () => places[0] ?? null,
  );

  const bounds = REGION_BOUNDS[region];
  const width = 920;
  const height = 520;

  const project = (lat: number, lng: number) => {
    const x = ((lng - bounds.minLng) / (bounds.maxLng - bounds.minLng)) * width;
    const y =
      ((bounds.maxLat - lat) / (bounds.maxLat - bounds.minLat)) * height;
    return { x, y };
  };

  const visiblePlaces = useMemo(
    () =>
      places.filter(
        (p) =>
          p.lat >= bounds.minLat - 1 &&
          p.lat <= bounds.maxLat + 1 &&
          p.lng >= bounds.minLng - 2 &&
          p.lng <= bounds.maxLng + 2,
      ),
    [places, bounds],
  );

  const toPath = (pts: Array<[number, number]>) =>
    `${pts
      .map(([lng, lat], i) => {
        const p = project(lat, lng);
        return `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
      })
      .join(" ")} Z`;

  return (
    <div className="h-full w-full overflow-y-auto bg-parchment-100 px-4 pt-24 pb-28 sm:px-8">
      <div className="mx-auto max-w-6xl">
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-balance font-serif text-3xl text-ink">
              Ancestral Places &amp; Migration
            </h1>
            <p className="mt-1 text-ink-muted text-sm">
              From Hedmark, Oppland, and Telemark in Norway — plus Marche, Italy
              and colonial New Jersey — to Minnesota&apos;s Red River Valley,
              Iron Range, and southwestern prairies.
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-ink/8 bg-white p-1 shadow-sm">
            {(Object.keys(REGION_BOUNDS) as MapRegion[]).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRegion(r)}
                className={`rounded-full px-3 py-1 font-medium text-xs transition-colors ${
                  region === r
                    ? "bg-ink text-white"
                    : "text-ink-muted hover:text-ink"
                }`}
              >
                {REGION_BOUNDS[r].label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* map canvas */}
          <div className="overflow-hidden rounded-3xl border border-ink/8 bg-[#EFECE3] shadow-sm lg:col-span-2">
            <svg
              viewBox={`0 0 ${width} ${height}`}
              className="h-[380px] w-full sm:h-[480px]"
              role="img"
              aria-label="Family migration map"
            >
              {/* subtle lat/lng graticule */}
              {[0.2, 0.4, 0.6, 0.8].map((f) => (
                <g key={f}>
                  <line
                    x1={0}
                    y1={height * f}
                    x2={width}
                    y2={height * f}
                    stroke="rgba(28,27,24,0.05)"
                    strokeDasharray="4 6"
                  />
                  <line
                    x1={width * f}
                    y1={0}
                    x2={width * f}
                    y2={height}
                    stroke="rgba(28,27,24,0.05)"
                    strokeDasharray="4 6"
                  />
                </g>
              ))}

              {/* simplified archival land masses */}
              {LAND_POLYGONS.map((land) => (
                <path
                  key={land.name}
                  d={toPath(land.points)}
                  fill="#FAF9F5"
                  stroke="rgba(28,27,24,0.12)"
                  strokeWidth={1.2}
                />
              ))}

              {/* minnesota highlight */}
              <path
                d={toPath(MN_OUTLINE)}
                fill="#F2EDE0"
                stroke="rgba(28,27,24,0.22)"
                strokeWidth={1.3}
              />

              {/* migration arcs */}
              {routes.map((rt) => {
                const a = project(rt.fromLat, rt.fromLng);
                const b = project(rt.toLat, rt.toLng);
                const mx = (a.x + b.x) / 2;
                const my =
                  (a.y + b.y) / 2 -
                  Math.min(90, Math.hypot(b.x - a.x, b.y - a.y) * 0.2);
                const stroke = SIDE_STROKE[rt.familySide] ?? "#6B675E";
                return (
                  <path
                    key={rt.id}
                    d={`M ${a.x.toFixed(1)} ${a.y.toFixed(1)} Q ${mx.toFixed(1)} ${my.toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`}
                    fill="none"
                    stroke={stroke}
                    strokeWidth={1.6}
                    strokeOpacity={0.55}
                    strokeDasharray="4 4"
                  />
                );
              })}

              {/* place pins */}
              {visiblePlaces.map((pl) => {
                const p = project(pl.lat, pl.lng);
                const isSelected = selectedPlace?.id === pl.id;
                const radius = Math.min(
                  16,
                  5 + Math.sqrt(pl.people.length) * 2.6,
                );
                const showLabel =
                  isSelected ||
                  region !== "transatlantic" ||
                  pl.people.length >= 6 ||
                  pl.country === "IT";
                return (
                  // biome-ignore lint/a11y/useSemanticElements: svg group cannot be an html button
                  <g
                    key={pl.id}
                    role="button"
                    tabIndex={0}
                    aria-label={`${pl.label}, ${pl.people.length} people`}
                    transform={`translate(${p.x.toFixed(1)}, ${p.y.toFixed(1)})`}
                    onClick={() => setSelectedPlace(pl)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setSelectedPlace(pl);
                      }
                    }}
                    className="cursor-pointer outline-none"
                  >
                    <circle
                      r={radius + 4}
                      fill={isSelected ? "rgba(28,27,24,0.12)" : "transparent"}
                    />
                    <circle
                      r={radius}
                      fill={isSelected ? "#1C1B18" : "#FFFFFF"}
                      stroke="#1C1B18"
                      strokeWidth={isSelected ? 2 : 1.4}
                    />
                    <text
                      y={3.5}
                      textAnchor="middle"
                      fontSize={9.5}
                      fill={isSelected ? "#FFFFFF" : "#1C1B18"}
                      className="pointer-events-none font-mono tabular-nums"
                    >
                      {pl.people.length}
                    </text>
                    {showLabel && (
                      <text
                        y={radius + 13}
                        textAnchor="middle"
                        fontSize={10}
                        fill="#3B3831"
                        className="pointer-events-none font-serif"
                      >
                        {pl.label.split(",")[0]}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>

            {/* legend */}
            <div className="flex flex-wrap items-center gap-4 border-ink/8 border-t bg-white/80 px-5 py-3 text-[11px] text-ink-muted">
              <span className="inline-flex items-center gap-1.5">
                <Compass className="size-3.5" />
                Migration routes:
              </span>
              {[
                ["sather", "Sather & Garden"],
                ["juve", "Juve & Morken"],
                ["sparks", "Sparks (NJ → KY → IL → TX)"],
                ["koopman", "Koopman & Jasper"],
                ["rutar", "Rutar & Panichi (Italy → MN)"],
              ].map(([key, label]) => (
                <span key={key} className="inline-flex items-center gap-1.5">
                  <span
                    className="inline-block size-2 rounded-full"
                    style={{ backgroundColor: SIDE_STROKE[key] }}
                  />
                  {label}
                </span>
              ))}
            </div>
          </div>

          {/* selected place inspector */}
          <div className="flex flex-col rounded-3xl border border-ink/8 bg-white p-5 shadow-sm">
            {selectedPlace ? (
              <>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-parchment-200 px-2.5 py-0.5 font-medium text-[10px] text-ink-muted">
                      <MapPin className="size-3" />
                      {selectedPlace.country}
                    </span>
                    <h2 className="mt-2 text-balance font-serif text-ink text-xl">
                      {selectedPlace.label}
                    </h2>
                    <p className="mt-0.5 font-mono text-[11px] text-ink-subtle tabular-nums">
                      {selectedPlace.lat.toFixed(3)},{" "}
                      {selectedPlace.lng.toFixed(3)}
                    </p>
                  </div>
                </div>

                <div className="mt-4 font-medium text-ink-muted text-xs uppercase">
                  Connected ancestors ({selectedPlace.people.length})
                </div>
                <div className="mt-2 max-h-[360px] flex-1 space-y-2 overflow-y-auto pr-1">
                  {selectedPlace.people.map((person) => (
                    <button
                      key={person.id}
                      type="button"
                      onClick={() => onSelectPerson(person.id)}
                      className="flex w-full items-center justify-between rounded-2xl border border-ink/8 bg-parchment-100 px-3.5 py-2.5 text-left transition-colors hover:bg-parchment-200"
                    >
                      <div>
                        <div className="font-serif text-ink text-sm">
                          {formatDisplayName(person)}
                        </div>
                        <div className="text-[11px] text-ink-muted tabular-nums">
                          {formatLifespan(person)}
                        </div>
                      </div>
                      <span className="text-[10px] text-ink-subtle capitalize">
                        {person.familySide}
                      </span>
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <p className="text-ink-muted text-sm">
                Select any pin on the map to inspect the ancestors and events
                connected to that place.
              </p>
            )}
          </div>
        </div>

        {/* full directory of places */}
        <div className="mt-8">
          <h2 className="mb-3 font-serif text-ink text-xl">
            All documented locations ({places.length})
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {places.map((pl) => (
              <button
                key={pl.id}
                type="button"
                onClick={() => setSelectedPlace(pl)}
                className={`rounded-2xl border p-4 text-left transition-colors ${
                  selectedPlace?.id === pl.id
                    ? "border-ink bg-white shadow-sm"
                    : "border-ink/8 bg-white/80 hover:border-ink/25"
                }`}
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span className="truncate font-serif text-base text-ink">
                    {pl.label}
                  </span>
                  <span className="shrink-0 text-ink-muted text-xs tabular-nums">
                    {pl.people.length}
                  </span>
                </div>
                <div className="mt-1 text-ink-subtle text-xs">
                  {pl.events.length} recorded{" "}
                  {pl.events.length === 1 ? "event" : "events"} · {pl.country}
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
