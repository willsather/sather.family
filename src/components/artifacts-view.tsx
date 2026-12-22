"use client";

import {
  FileText,
  Languages,
  MapPin,
  Search,
  Sparkles,
  Users,
} from "lucide-react";
import { useMemo, useRef, useState } from "react";

import { formatDisplayName } from "@/lib/genealogy";
import type { Artifact, Person } from "@/lib/types";

interface ArtifactsViewProps {
  artifacts: Artifact[];
  peopleById: Map<string, Person>;
  mode: "gallery" | "index";
  zoom: number;
  onZoomChange: (zoom: number) => void;
  onSelectArtifact: (artifact: Artifact) => void;
  onSelectPerson: (personId: string) => void;
}

const TYPE_FILTERS = [
  { id: "all", label: "All" },
  { id: "photo", label: "Photographs" },
  { id: "document", label: "Documents" },
  { id: "obituary", label: "Obituaries" },
  { id: "gravestone", label: "Gravestones" },
  { id: "marriage_record", label: "Marriages" },
  { id: "ship_manifest", label: "Immigration" },
  { id: "newspaper", label: "Press" },
];

export function ArtifactsView({
  artifacts,
  peopleById,
  mode,
  zoom,
  onZoomChange,
  onSelectArtifact,
  onSelectPerson,
}: ArtifactsViewProps) {
  const [typeFilter, setTypeFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const dragRef = useRef<{
    x: number;
    y: number;
    panX: number;
    panY: number;
    moved: boolean;
  } | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return artifacts.filter((a) => {
      if (typeFilter !== "all" && a.artifactType !== typeFilter) return false;
      if (!q) return true;
      return (
        a.title.toLowerCase().includes(q) ||
        (a.description ?? "").toLowerCase().includes(q) ||
        (a.place ?? "").toLowerCase().includes(q) ||
        (a.transcription ?? "").toLowerCase().includes(q) ||
        (a.translation ?? "").toLowerCase().includes(q) ||
        (a.analysis ?? "").toLowerCase().includes(q)
      );
    });
  }, [artifacts, typeFilter, query]);

  if (mode === "index") {
    return (
      <div className="h-full w-full overflow-y-auto bg-parchment-100 px-4 pt-24 pb-28 sm:px-8">
        <div className="mx-auto max-w-6xl">
          <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="text-balance font-serif text-3xl text-ink">
                Archival Index
              </h1>
              <p className="mt-1 text-ink-muted text-sm">
                {artifacts.length} photographs, gravestones, parish registers,
                patents, and obituaries — with pre-parsed text, translations,
                and analysis.
              </p>
            </div>
            <div className="relative w-full sm:w-72">
              <Search className="-translate-y-1/2 pointer-events-none absolute top-1/2 left-3.5 size-4 text-ink-muted" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search transcriptions & titles..."
                className="w-full rounded-full border border-ink/10 bg-white py-2 pr-4 pl-10 text-ink text-xs outline-none focus:border-ink/40"
              />
            </div>
          </div>

          {/* filter chips */}
          <div className="no-scrollbar mb-6 flex gap-1.5 overflow-x-auto pb-1">
            {TYPE_FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setTypeFilter(f.id)}
                className={`shrink-0 rounded-full px-3.5 py-1.5 font-medium text-xs transition-colors ${
                  typeFilter === f.id
                    ? "bg-ink text-white"
                    : "border border-ink/10 bg-white text-ink-muted hover:text-ink"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* catalog list */}
          <div className="overflow-hidden rounded-3xl border border-ink/8 bg-white shadow-sm">
            <div className="divide-y divide-ink/6">
              {filtered.map((art) => {
                const linked = art.personIds
                  .map((id) => peopleById.get(id))
                  .filter((p): p is Person => Boolean(p));

                return (
                  <div
                    key={art.id}
                    className="flex flex-col gap-4 p-4 transition-colors hover:bg-parchment-100/80 sm:flex-row sm:items-center sm:p-5"
                  >
                    {/* thumbnail */}
                    <button
                      type="button"
                      onClick={() => onSelectArtifact(art)}
                      className="h-20 w-24 shrink-0 overflow-hidden rounded-xl border border-ink/10 bg-[#F7F2E4] text-left"
                    >
                      {art.blobUrl ? (
                        <img
                          src={art.blobUrl}
                          alt={art.title}
                          className="size-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full flex-col justify-between p-2">
                          <span className="text-[9px] text-ink-muted uppercase">
                            {art.artifactType.replace("_", " ")}
                          </span>
                          <span className="line-clamp-2 font-serif text-[11px] text-ink leading-tight">
                            {art.dateText ?? art.year ?? "Record"}
                          </span>
                        </div>
                      )}
                    </button>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-parchment-200 px-2.5 py-0.5 font-medium text-[10px] text-ink-muted capitalize">
                          {art.artifactType.replace("_", " ")}
                        </span>
                        {(art.dateText || art.year) && (
                          <span className="text-ink-muted text-xs tabular-nums">
                            {art.dateText ?? art.year}
                          </span>
                        )}
                        {art.place && (
                          <span className="inline-flex items-center gap-0.5 text-ink-subtle text-xs">
                            <MapPin className="size-3" />
                            {art.place}
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => onSelectArtifact(art)}
                        className="mt-1 block text-left font-serif text-ink text-lg hover:underline"
                      >
                        {art.title}
                      </button>
                      {art.description && (
                        <p className="mt-0.5 line-clamp-2 text-pretty text-ink-muted text-xs">
                          {art.description}
                        </p>
                      )}
                      <div className="mt-2.5 flex flex-wrap items-center gap-2">
                        {art.transcription && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-ink/10 bg-parchment-100 px-2 py-0.5 text-[10px] text-ink-muted">
                            <FileText className="size-2.5" />
                            Parsed text
                          </span>
                        )}
                        {art.translation && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-ink/10 bg-parchment-100 px-2 py-0.5 text-[10px] text-ink-muted">
                            <Languages className="size-2.5" />
                            Translated
                          </span>
                        )}
                        {art.analysis && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-ink/10 bg-parchment-100 px-2 py-0.5 text-[10px] text-ink-muted">
                            <Sparkles className="size-2.5" />
                            Analyzed
                          </span>
                        )}
                        {linked.slice(0, 3).map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelectPerson(p.id);
                            }}
                            className="inline-flex items-center gap-1 rounded-full bg-parchment-200/80 px-2 py-0.5 font-serif text-[11px] text-ink hover:bg-parchment-300"
                          >
                            {formatDisplayName(p)}
                          </button>
                        ))}
                        {linked.length > 3 && (
                          <span className="inline-flex items-center gap-0.5 text-[11px] text-ink-muted">
                            <Users className="size-3" />+{linked.length - 3}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // GALLERY MODE: spatial archival canvas matching screenshot #4
  return (
    <div
      onWheel={(e) => {
        if (e.ctrlKey || e.metaKey) {
          e.preventDefault();
          const factor = e.deltaY < 0 ? 1.08 : 0.92;
          onZoomChange(
            Number(Math.min(1.8, Math.max(0.55, zoom * factor)).toFixed(2)),
          );
        }
      }}
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        setIsPanning(true);
        dragRef.current = {
          x: e.clientX,
          y: e.clientY,
          panX: pan.x,
          panY: pan.y,
          moved: false,
        };
      }}
      onPointerMove={(e) => {
        if (!dragRef.current) return;
        const dx = e.clientX - dragRef.current.x;
        const dy = e.clientY - dragRef.current.y;
        if (Math.hypot(dx, dy) > 4) dragRef.current.moved = true;
        setPan({
          x: dragRef.current.panX + dx,
          y: dragRef.current.panY + dy,
        });
      }}
      onPointerUp={() => {
        setIsPanning(false);
        setTimeout(() => {
          dragRef.current = null;
        }, 0);
      }}
      onPointerLeave={() => {
        setIsPanning(false);
        dragRef.current = null;
      }}
      className={`h-full w-full select-none overflow-auto bg-parchment-100 ${
        isPanning ? "cursor-grabbing" : "cursor-grab"
      }`}
    >
      <div
        className="mx-auto max-w-[1440px] px-8 pt-24 pb-32"
        style={{
          transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
          transformOrigin: "top center",
        }}
      >
        <div className="columns-1 gap-8 space-y-8 sm:columns-2 lg:columns-3 xl:columns-4">
          {artifacts.map((art) => (
            <div key={art.id} className="break-inside-avoid">
              <button
                type="button"
                onClick={() => {
                  if (dragRef.current?.moved) return;
                  onSelectArtifact(art);
                }}
                className="group hover:-translate-y-0.5 block w-full text-left transition-transform duration-150"
              >
                {art.blobUrl ? (
                  <div className="overflow-hidden rounded-md border border-ink/10 bg-white p-1.5 shadow-sm transition-shadow group-hover:shadow-md">
                    <img
                      src={art.blobUrl}
                      alt={art.title}
                      className="min-h-[140px] w-full rounded-sm bg-parchment-200 object-cover"
                    />
                    <div className="px-1.5 pt-2 pb-1">
                      <div className="font-serif text-ink text-sm leading-snug">
                        {art.title}
                      </div>
                      <div className="mt-0.5 flex items-center justify-between text-[11px] text-ink-muted tabular-nums">
                        <span>{art.dateText ?? art.year ?? ""}</span>
                        <span>{art.personIds.length} linked</span>
                      </div>
                    </div>
                  </div>
                ) : (
                  /* authentic archival parchment strip card matching screenshot #4 */
                  <div className="rounded-sm border border-[#DDD4C1] bg-[#F6F0DF] px-4 py-3.5 shadow-sm transition-shadow group-hover:shadow-md">
                    <div className="flex items-center justify-between gap-2 text-[10px] text-ink-muted uppercase">
                      <span>{art.artifactType.replace("_", " ")}</span>
                      <span className="tabular-nums">
                        {art.dateText ?? art.year}
                      </span>
                    </div>
                    <div className="mt-1.5 font-serif text-ink text-sm leading-snug">
                      {art.title}
                    </div>
                    {art.transcription && (
                      <p className="mt-2 line-clamp-5 font-serif text-ink/80 text-xs leading-relaxed">
                        {art.transcription}
                      </p>
                    )}
                    <div className="mt-3 flex flex-wrap gap-1.5 border-ink/10 border-t pt-2 text-[10px] text-ink-muted">
                      {art.translation && (
                        <span className="inline-flex items-center gap-0.5">
                          <Languages className="size-2.5" /> Translated
                        </span>
                      )}
                      {art.analysis && (
                        <span className="inline-flex items-center gap-0.5">
                          <Sparkles className="size-2.5" /> Analyzed
                        </span>
                      )}
                      <span className="ml-auto tabular-nums">
                        {art.personIds.length} people
                      </span>
                    </div>
                  </div>
                )}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
