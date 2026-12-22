"use client";

import {
  BookOpen,
  ExternalLink,
  FileText,
  Languages,
  MapPin,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";

import { formatDisplayName, formatLifespan } from "@/lib/genealogy";
import type { Artifact, Person } from "@/lib/types";

interface ArtifactLightboxProps {
  artifact: Artifact | null;
  peopleById: Map<string, Person>;
  onClose: () => void;
  onSelectPerson: (personId: string) => void;
}

export function ArtifactLightbox({
  artifact,
  peopleById,
  onClose,
  onSelectPerson,
}: ArtifactLightboxProps) {
  const [textTab, setTextTab] = useState<
    "analysis" | "transcription" | "translation"
  >("analysis");

  useEffect(() => {
    if (!artifact) return;
    if (artifact.analysis) setTextTab("analysis");
    else if (artifact.transcription) setTextTab("transcription");
    else if (artifact.translation) setTextTab("translation");
  }, [artifact]);

  useEffect(() => {
    if (!artifact) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [artifact, onClose]);

  if (!artifact) return null;

  const linkedPeople = artifact.personIds
    .map((id) => peopleById.get(id))
    .filter((p): p is Person => Boolean(p));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4 sm:p-8"
      role="dialog"
      aria-modal="true"
      aria-label={artifact.title}
    >
      <button
        type="button"
        aria-label="Close lightbox backdrop"
        onClick={onClose}
        className="fixed inset-0 cursor-default"
      />
      <div className="archival-card relative z-10 flex max-h-[90dvh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl lg:flex-row">
        {/* left visual / facsimile pane */}
        <div className="flex flex-1 flex-col items-center justify-center overflow-auto bg-parchment-200 p-6 lg:min-h-[540px]">
          {artifact.blobUrl ? (
            <img
              src={artifact.blobUrl}
              alt={artifact.title}
              className="max-h-[65dvh] w-auto rounded-xl border border-ink/10 object-contain shadow-md"
            />
          ) : (
            <div className="w-full max-w-lg rounded-xl border border-[#DDD5C4] bg-[#F7F2E4] p-7 shadow-md">
              <div className="mb-3 flex items-center justify-between border-ink/10 border-b pb-2 text-[11px] text-ink-muted uppercase">
                <span>{artifact.artifactType.replace("_", " ")}</span>
                <span className="tabular-nums">
                  {artifact.dateText ?? artifact.year ?? "Archival Record"}
                </span>
              </div>
              <h3 className="mb-4 text-balance font-serif text-ink text-xl">
                {artifact.title}
              </h3>
              <p className="whitespace-pre-line text-pretty font-serif text-ink/90 text-sm leading-relaxed">
                {artifact.transcription ?? artifact.description}
              </p>
              {artifact.repository && (
                <div className="mt-5 border-ink/10 border-t pt-3 text-ink-muted text-xs">
                  Repository: {artifact.repository}
                </div>
              )}
            </div>
          )}
        </div>

        {/* right intelligence & evidence pane */}
        <div className="flex w-full shrink-0 flex-col overflow-y-auto bg-white p-6 lg:w-[420px]">
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="inline-block rounded-full bg-parchment-200 px-2.5 py-0.5 font-medium text-[11px] text-ink-muted capitalize">
                {artifact.artifactType.replace("_", " ")}
              </span>
              <h2 className="mt-2 text-balance font-serif text-2xl text-ink leading-snug">
                {artifact.title}
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close document viewer"
              className="flex size-9 shrink-0 items-center justify-center rounded-full border border-ink/10 text-ink-muted transition-colors hover:bg-parchment-200 hover:text-ink"
            >
              <X className="size-4" />
            </button>
          </div>

          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-ink-muted text-xs">
            {(artifact.dateText || artifact.year) && (
              <span className="tabular-nums">
                {artifact.dateText ?? artifact.year}
              </span>
            )}
            {artifact.place && (
              <span className="inline-flex items-center gap-1">
                <MapPin className="size-3.5" />
                {artifact.place}
              </span>
            )}
          </div>

          {artifact.description && (
            <p className="mt-4 text-pretty text-ink/85 text-sm leading-relaxed">
              {artifact.description}
            </p>
          )}

          {/* parsed text, translation & ai analysis tabs */}
          {(artifact.analysis ||
            artifact.transcription ||
            artifact.translation) && (
            <div className="mt-5">
              <div className="flex gap-1 rounded-full bg-parchment-200 p-1">
                {artifact.analysis && (
                  <button
                    type="button"
                    onClick={() => setTextTab("analysis")}
                    className={`flex flex-1 items-center justify-center gap-1.5 rounded-full px-2.5 py-1.5 font-medium text-xs transition-colors ${
                      textTab === "analysis"
                        ? "bg-white text-ink shadow-sm"
                        : "text-ink-muted hover:text-ink"
                    }`}
                  >
                    <Sparkles className="size-3.5" />
                    Analysis
                  </button>
                )}
                {artifact.transcription && (
                  <button
                    type="button"
                    onClick={() => setTextTab("transcription")}
                    className={`flex flex-1 items-center justify-center gap-1.5 rounded-full px-2.5 py-1.5 font-medium text-xs transition-colors ${
                      textTab === "transcription"
                        ? "bg-white text-ink shadow-sm"
                        : "text-ink-muted hover:text-ink"
                    }`}
                  >
                    <FileText className="size-3.5" />
                    Parsed text
                  </button>
                )}
                {artifact.translation && (
                  <button
                    type="button"
                    onClick={() => setTextTab("translation")}
                    className={`flex flex-1 items-center justify-center gap-1.5 rounded-full px-2.5 py-1.5 font-medium text-xs transition-colors ${
                      textTab === "translation"
                        ? "bg-white text-ink shadow-sm"
                        : "text-ink-muted hover:text-ink"
                    }`}
                  >
                    <Languages className="size-3.5" />
                    Translation
                  </button>
                )}
              </div>

              <div className="mt-3 text-pretty rounded-2xl border border-ink/8 bg-parchment-100 p-4 text-ink/90 text-sm leading-relaxed">
                {textTab === "analysis" && artifact.analysis}
                {textTab === "transcription" && (
                  <span className="font-mono text-xs leading-relaxed">
                    {artifact.transcription}
                  </span>
                )}
                {textTab === "translation" && artifact.translation}
              </div>
            </div>
          )}

          {/* related people */}
          {linkedPeople.length > 0 && (
            <div className="mt-6">
              <div className="mb-2 flex items-center gap-1.5 font-medium text-ink-muted text-xs">
                <Users className="size-3.5" />
                Related people ({linkedPeople.length})
              </div>
              <div className="flex flex-wrap gap-1.5">
                {linkedPeople.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      onClose();
                      onSelectPerson(p.id);
                    }}
                    className="rounded-full border border-ink/10 bg-parchment-100 px-3 py-1 text-ink text-xs transition-colors hover:bg-parchment-200"
                  >
                    <span className="font-serif text-[13px]">
                      {formatDisplayName(p)}
                    </span>
                    <span className="ml-1.5 text-[11px] text-ink-muted tabular-nums">
                      {formatLifespan(p)}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* archival source link */}
          {(artifact.repository || artifact.sourceUrl) && (
            <div className="mt-6 border-ink/8 border-t pt-4">
              <div className="flex items-center gap-1.5 font-medium text-ink-muted text-xs">
                <BookOpen className="size-3.5" />
                Source repository
              </div>
              {artifact.repository && (
                <p className="mt-1 text-ink text-xs">{artifact.repository}</p>
              )}
              {artifact.sourceUrl && (
                <a
                  href={artifact.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-2 inline-flex items-center gap-1.5 font-medium text-ink text-xs underline decoration-ink/30 underline-offset-4 hover:decoration-ink"
                >
                  Open original record
                  <ExternalLink className="size-3" />
                </a>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
