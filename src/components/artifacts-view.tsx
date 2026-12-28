"use client";

import { FileText, Search } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useMemo, useState } from "react";

import {
  ARTIFACT_FILTERS,
  getArtifactFilterFromPathname,
  matchesArtifactFilter,
} from "@/lib/artifact-filters";
import { formatShortPlace, inferCountryCode } from "@/lib/countries";
import { formatDisplayName } from "@/lib/genealogy";
import type { Artifact, Person } from "@/lib/types";

import { CountryFlag } from "./country-flag";

interface ArtifactsViewProps {
  artifacts: Artifact[];
  peopleById: Map<string, Person>;
  onSelectArtifact: (artifact: Artifact) => void;
}

export function ArtifactsView({
  artifacts,
  peopleById,
  onSelectArtifact,
}: ArtifactsViewProps) {
  const pathname = usePathname();
  const activeFilter = useMemo(
    () => getArtifactFilterFromPathname(pathname),
    [pathname],
  );
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return artifacts
      .filter((a) => matchesArtifactFilter(a.artifactType, activeFilter))
      .filter((a) => {
        if (!q) return true;
        const linkedNames = a.personIds
          .map((id) => peopleById.get(id))
          .filter((p): p is Person => Boolean(p))
          .map((p) => formatDisplayName(p).toLowerCase())
          .join(" ");
        return (
          a.title.toLowerCase().includes(q) ||
          (a.place ?? "").toLowerCase().includes(q) ||
          (a.repository ?? "").toLowerCase().includes(q) ||
          (a.transcription ?? "").toLowerCase().includes(q) ||
          (a.translation ?? "").toLowerCase().includes(q) ||
          (a.analysis ?? "").toLowerCase().includes(q) ||
          linkedNames.includes(q)
        );
      })
      .sort((a, b) => (a.year ?? 9999) - (b.year ?? 9999));
  }, [artifacts, activeFilter, query, peopleById]);

  const countsBySlug = useMemo(() => {
    const counts = new Map<string, number>();
    for (const f of ARTIFACT_FILTERS) {
      counts.set(
        f.slug,
        f.slug === "all"
          ? artifacts.length
          : artifacts.filter((a) => matchesArtifactFilter(a.artifactType, f))
              .length,
      );
    }
    return counts;
  }, [artifacts]);

  return (
    <div className="h-full w-full overflow-y-auto overscroll-contain bg-parchment-100 px-4 pt-20 pb-28 sm:px-8 sm:pt-24">
      <div className="mx-auto max-w-6xl">
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-balance font-serif text-3xl text-ink">
              Artifacts
            </h1>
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
          {ARTIFACT_FILTERS.filter(
            (f) => f.slug === "all" || (countsBySlug.get(f.slug) ?? 0) > 0,
          ).map((f) => {
            const count = countsBySlug.get(f.slug) ?? 0;
            const isActive = activeFilter.slug === f.slug;
            return (
              <Link
                key={f.slug}
                href={f.href}
                aria-current={isActive ? "page" : undefined}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-medium text-xs transition-colors ${
                  isActive
                    ? "bg-ink text-parchment-100"
                    : "border border-ink/8 bg-white text-ink-muted hover:text-ink"
                }`}
              >
                <span>{f.label}</span>
                <span
                  className={`text-[11px] tabular-nums ${
                    isActive ? "text-parchment-100/70" : "text-ink-subtle"
                  }`}
                >
                  {count}
                </span>
              </Link>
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
                    <div className="rounded-xl border border-ink/10 bg-[#FCFBF6] p-4 shadow-sm transition-shadow group-hover:shadow-md">
                      <div className="flex items-center justify-between text-[11px] text-ink-muted">
                        <span className="inline-flex items-center gap-1 capitalize">
                          <FileText className="size-3" />
                          {art.artifactType.replace(/_/g, " ")}
                        </span>
                        <span className="tabular-nums">{art.year ?? ""}</span>
                      </div>
                      <h3 className="mt-2 font-serif text-base text-ink leading-snug">
                        {art.title}
                      </h3>
                      {art.place && (
                        <p className="mt-1 inline-flex items-center gap-1.5 text-[11px] text-ink-muted">
                          <CountryFlag
                            code={inferCountryCode(art.place)}
                            size={10}
                          />
                          {formatShortPlace(art.place)}
                        </p>
                      )}
                      {art.transcription && (
                        <p className="mt-3 line-clamp-4 font-serif text-ink/80 text-xs italic leading-relaxed">
                          &ldquo;{art.transcription}&rdquo;
                        </p>
                      )}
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
