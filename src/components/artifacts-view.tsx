"use client";

import { FileText, Languages, MapPin, Search, Users } from "lucide-react";
import { useMemo, useState } from "react";

import { formatDisplayName } from "@/lib/genealogy";
import type { Artifact, Person } from "@/lib/types";

interface ArtifactsViewProps {
  artifacts: Artifact[];
  peopleById: Map<string, Person>;
  mode: "gallery" | "index";
  onModeChange?: (mode: "gallery" | "index") => void;
  onSelectArtifact: (artifact: Artifact) => void;
  onSelectPerson: (personId: string) => void;
}

const TYPE_FILTERS = [
  { id: "all", label: "All" },
  { id: "photo", label: "Photographs" },
  { id: "gravestone", label: "Gravestones" },
  { id: "census", label: "Censuses" },
  { id: "military", label: "Military" },
  { id: "ship_manifest", label: "Immigration" },
  { id: "birth_record", label: "Births" },
  { id: "marriage_record", label: "Marriages" },
  { id: "death_record", label: "Deaths" },
  { id: "document", label: "Documents" },
  { id: "obituary", label: "Obituaries" },
  { id: "newspaper", label: "Press" },
];

export function ArtifactsView({
  artifacts,
  peopleById,
  mode,
  onModeChange,
  onSelectArtifact,
  onSelectPerson,
}: ArtifactsViewProps) {
  const [typeFilter, setTypeFilter] = useState("all");
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return artifacts.filter((a) => {
      if (typeFilter !== "all" && a.artifactType !== typeFilter) return false;
      if (!q) return true;
      const personMatch = a.personIds.some((id) => {
        const p = peopleById.get(id);
        return p ? formatDisplayName(p).toLowerCase().includes(q) : false;
      });
      return (
        personMatch ||
        a.title.toLowerCase().includes(q) ||
        (a.description ?? "").toLowerCase().includes(q) ||
        (a.place ?? "").toLowerCase().includes(q) ||
        (a.repository ?? "").toLowerCase().includes(q) ||
        (a.transcription ?? "").toLowerCase().includes(q) ||
        (a.translation ?? "").toLowerCase().includes(q) ||
        (a.analysis ?? "").toLowerCase().includes(q)
      );
    });
  }, [artifacts, peopleById, typeFilter, query]);

  const countsByType = useMemo(() => {
    const counts = new Map<string, number>();
    for (const a of artifacts) {
      counts.set(a.artifactType, (counts.get(a.artifactType) ?? 0) + 1);
    }
    return counts;
  }, [artifacts]);

  return (
    <div className="h-full w-full overflow-y-auto overscroll-contain bg-parchment-100 px-4 pt-20 pb-28 sm:px-8 sm:pt-24">
      <div className="mx-auto max-w-6xl">
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h1 className="text-balance font-serif text-3xl text-ink">
                {mode === "gallery" ? "Archival Gallery" : "Archival Index"}
              </h1>
              {onModeChange && (
                <div className="inline-flex rounded-full border border-ink/10 bg-white p-0.5 md:hidden">
                  {(
                    [
                      ["gallery", "Gallery"],
                      ["index", "Index"],
                    ] as const
                  ).map(([k, label]) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => onModeChange(k)}
                      className={`rounded-full px-3 py-1 font-medium text-xs transition-colors ${
                        mode === k
                          ? "bg-parchment-200 text-ink"
                          : "text-ink-muted"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <p className="mt-1 text-ink-muted text-sm tabular-nums">
              Showing {filtered.length} of {artifacts.length} photographs, vital
              records, censuses, draft cards, and manifests.
            </p>
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="-translate-y-1/2 pointer-events-none absolute top-1/2 left-3.5 size-4 text-ink-muted" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search people, places & text..."
              className="w-full rounded-full border border-ink/10 bg-white py-2 pr-4 pl-10 text-ink text-xs outline-none focus:border-ink/40"
            />
          </div>
        </div>

        <div className="mb-6 flex flex-wrap gap-1.5">
          {TYPE_FILTERS.filter(
            (f) => f.id === "all" || (countsByType.get(f.id) ?? 0) > 0,
          ).map((f) => {
            const count =
              f.id === "all" ? artifacts.length : (countsByType.get(f.id) ?? 0);
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setTypeFilter(f.id)}
                className={`shrink-0 rounded-full px-3.5 py-1.5 font-medium text-xs tabular-nums transition-colors ${
                  typeFilter === f.id
                    ? "bg-ink text-white"
                    : "border border-ink/10 bg-white text-ink-muted hover:text-ink"
                }`}
              >
                {f.label}{" "}
                <span
                  className={
                    typeFilter === f.id ? "text-white/70" : "text-ink-subtle"
                  }
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-3xl border border-ink/8 bg-white p-12 text-center">
            <p className="font-serif text-ink text-lg">No matching artifacts</p>
            <p className="mt-1 text-ink-muted text-xs">
              Try clearing your search or choosing another category.
            </p>
          </div>
        ) : mode === "index" ? (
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
                    <button
                      type="button"
                      onClick={() => onSelectArtifact(art)}
                      className="h-20 w-24 shrink-0 overflow-hidden rounded-xl border border-ink/10 bg-[#F7F2E4] text-left"
                    >
                      {art.blobUrl ? (
                        <img
                          src={art.blobUrl}
                          alt={art.title}
                          loading="lazy"
                          decoding="async"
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
        ) : (
          <div className="columns-1 gap-6 space-y-6 sm:columns-2 lg:columns-3 xl:columns-4">
            {filtered.map((art) => (
              <div key={art.id} className="break-inside-avoid">
                <button
                  type="button"
                  onClick={() => onSelectArtifact(art)}
                  className="group hover:-translate-y-0.5 block w-full text-left transition-transform duration-150"
                >
                  {art.blobUrl ? (
                    <div className="overflow-hidden rounded-xl border border-ink/10 bg-white p-1.5 shadow-sm transition-shadow group-hover:shadow-md">
                      <img
                        src={art.blobUrl}
                        alt={art.title}
                        loading="lazy"
                        decoding="async"
                        className="max-h-72 min-h-[160px] w-full rounded-lg bg-parchment-200 object-cover object-top"
                      />
                      <div className="px-2 pt-2.5 pb-1.5">
                        <div className="font-serif text-ink text-sm leading-snug">
                          {art.title}
                        </div>
                        <div className="mt-1 flex items-center justify-between text-[11px] text-ink-muted tabular-nums">
                          <span>{art.dateText ?? art.year ?? ""}</span>
                          <span>{art.personIds.length} linked</span>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-xl border border-[#DDD4C1] bg-[#F6F0DF] px-4 py-3.5 shadow-sm transition-shadow group-hover:shadow-md">
                      <div className="flex items-center justify-between gap-2 text-[10px] text-ink-muted uppercase">
                        <span>{art.artifactType.replace("_", " ")}</span>
                        <span className="tabular-nums">
                          {art.dateText ?? art.year}
                        </span>
                      </div>
                      <div className="mt-1.5 font-serif text-ink text-sm leading-snug">
                        {art.title}
                      </div>
                      {(art.transcription || art.description) && (
                        <p className="mt-2 line-clamp-4 font-serif text-ink/80 text-xs leading-relaxed">
                          {art.transcription ?? art.description}
                        </p>
                      )}
                      <div className="mt-3 flex flex-wrap gap-1.5 border-ink/10 border-t pt-2 text-[10px] text-ink-muted">
                        {art.translation && (
                          <span className="inline-flex items-center gap-0.5">
                            <Languages className="size-2.5" /> Translated
                          </span>
                        )}
                        <span className="ml-auto tabular-nums">
                          {art.personIds.length === 1
                            ? "1 person"
                            : `${art.personIds.length} people`}
                        </span>
                      </div>
                    </div>
                  )}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
