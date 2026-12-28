"use client";

import { ArrowRight, FileText, Search, User, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { formatShortPlace, inferCountryCode } from "@/lib/countries";
import { formatDisplayName, formatLifespan } from "@/lib/genealogy";
import type { Artifact, FamilyArchive, Person } from "@/lib/types";

import { CountryFlag } from "./country-flag";

interface SearchDialogProps {
  open: boolean;
  archive: FamilyArchive;
  onClose: () => void;
  onSelectPerson: (personId: string) => void;
  onSelectArtifact: (artifact: Artifact) => void;
  onAsk?: (query: string) => void;
}

export function SearchDialog({
  open,
  archive,
  onClose,
  onSelectPerson,
  onSelectArtifact,
  onAsk,
}: SearchDialogProps) {
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setQuery("");
    setTimeout(() => inputRef.current?.focus(), 20);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const matchedPeople: Person[] = archive.people
      .filter((p) => {
        if (!q) return true;
        return (
          `${p.firstName} ${p.middleName ?? ""} ${p.lastName} ${p.maidenName ?? ""} ${p.nickname ?? ""}`
            .toLowerCase()
            .includes(q) ||
          (p.birthPlace ?? "").toLowerCase().includes(q) ||
          (p.occupation ?? "").toLowerCase().includes(q) ||
          (p.story ?? "").toLowerCase().includes(q)
        );
      })
      .slice(0, 8);

    const matchedArtifacts: Artifact[] = archive.artifacts
      .filter((a) => {
        if (!q) return false;
        return (
          a.title.toLowerCase().includes(q) ||
          (a.description ?? "").toLowerCase().includes(q) ||
          (a.place ?? "").toLowerCase().includes(q) ||
          (a.transcription ?? "").toLowerCase().includes(q) ||
          (a.translation ?? "").toLowerCase().includes(q) ||
          (a.analysis ?? "").toLowerCase().includes(q)
        );
      })
      .slice(0, 5);

    return { matchedPeople, matchedArtifacts };
  }, [archive, query]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overscroll-contain bg-ink/40 px-3 pt-12 sm:px-4 sm:pt-20"
      role="dialog"
      aria-modal="true"
      aria-label="Search family archive"
    >
      <button
        type="button"
        aria-label="Close search backdrop"
        onClick={onClose}
        className="fixed inset-0 cursor-default touch-none"
      />
      <div className="archival-card relative z-10 flex max-h-[80dvh] w-full max-w-xl flex-col overflow-hidden rounded-3xl">
        <div className="flex items-center gap-3 border-ink/8 border-b px-5 py-3.5">
          <Search className="size-4 shrink-0 text-ink-muted" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (
                e.key === "Enter" &&
                query.trim().length > 0 &&
                results.matchedPeople.length === 0 &&
                results.matchedArtifacts.length === 0 &&
                onAsk
              ) {
                e.preventDefault();
                const q = query.trim();
                onClose();
                onAsk(q);
              }
            }}
            placeholder="Search ancestors, places, documents, or transcriptions..."
            className="w-full bg-transparent text-ink text-sm outline-none placeholder:text-ink-subtle"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="flex size-7 items-center justify-center rounded-full text-ink-muted hover:bg-parchment-200 hover:text-ink"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="min-h-0 flex-1 touch-pan-y overflow-y-auto overscroll-contain p-3">
          {results.matchedPeople.length > 0 && (
            <div>
              <div className="px-3 py-1.5 font-medium text-[11px] text-ink-muted uppercase">
                People
              </div>
              {results.matchedPeople.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    onClose();
                    onSelectPerson(p.id);
                  }}
                  className="flex w-full items-center justify-between gap-3 rounded-2xl px-3 py-2.5 text-left transition-colors hover:bg-parchment-100"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-parchment-200 text-ink-muted">
                      <User className="size-3.5" />
                    </div>
                    <div className="min-w-0">
                      <div className="truncate font-serif text-base text-ink">
                        {formatDisplayName(p)}
                        {p.maidenName && p.maidenName !== p.lastName && (
                          <span className="ml-1.5 font-sans text-ink-muted text-xs">
                            (née {p.maidenName})
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 text-ink-muted text-xs tabular-nums">
                        <span>{formatLifespan(p)}</span>
                        {p.birthPlace && (
                          <span className="inline-flex items-center gap-1.5 truncate">
                            <CountryFlag
                              code={inferCountryCode(
                                p.birthPlace,
                                p.birthCountry,
                              )}
                              size={10}
                            />
                            <span className="truncate">
                              {formatShortPlace(p.birthPlace)}
                            </span>
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}

          {results.matchedArtifacts.length > 0 && (
            <div className="mt-3">
              <div className="px-3 py-1.5 font-medium text-[11px] text-ink-muted uppercase">
                Documents &amp; Artifacts
              </div>
              {results.matchedArtifacts.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => {
                    onClose();
                    onSelectArtifact(a);
                  }}
                  className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition-colors hover:bg-parchment-100"
                >
                  <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#F6F0DF] text-ink-muted">
                    <FileText className="size-3.5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-serif text-ink text-sm">
                      {a.title}
                    </div>
                    <div className="truncate text-ink-muted text-xs tabular-nums">
                      {a.dateText ?? a.year ?? ""}
                      {a.repository ? ` · ${a.repository}` : ""}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}

          {results.matchedPeople.length === 0 &&
            results.matchedArtifacts.length === 0 && (
              <div className="px-3 py-8 text-center">
                <p className="text-ink-muted text-sm">
                  No people or documents match &ldquo;{query.trim()}&rdquo;.
                </p>
                {onAsk && query.trim().length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      const q = query.trim();
                      onClose();
                      onAsk(q);
                    }}
                    className="mt-4 inline-flex max-w-full items-center gap-2 rounded-full border border-ink/15 bg-white px-4 py-2 font-medium text-ink text-xs shadow-xs transition-colors hover:border-ink/35 hover:bg-parchment-50"
                  >
                    <span className="truncate">
                      Ask &ldquo;{query.trim()}&rdquo;
                    </span>
                    <ArrowRight className="size-3.5 shrink-0 text-ink-muted" />
                  </button>
                )}
              </div>
            )}
        </div>
      </div>
    </div>
  );
}
