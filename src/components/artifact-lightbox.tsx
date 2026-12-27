"use client";

import {
  BookOpen,
  Camera,
  Check,
  ExternalLink,
  FileText,
  Highlighter,
  Languages,
  Newspaper,
  Users,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { useEffect, useState } from "react";

import { getArtifactEnhancement } from "@/lib/artifact-enhancements";
import { formatDisplayName, formatLifespan } from "@/lib/genealogy";
import type { Artifact, Person } from "@/lib/types";

import { CountryFlag, inferCountryCode } from "./country-flag";

interface ArtifactLightboxProps {
  artifact: Artifact | null;
  peopleById: Map<string, Person>;
  onClose: () => void;
  onSelectPerson: (personId: string) => void;
  onRefreshArchive?: () => Promise<void>;
}

export function ArtifactLightbox({
  artifact,
  peopleById,
  onClose,
  onSelectPerson,
  onRefreshArchive,
}: ArtifactLightboxProps) {
  const [textTab, setTextTab] = useState<
    "analysis" | "transcription" | "translation"
  >("analysis");
  const [viewMode, setViewMode] = useState<"clip" | "fullpage">("clip");
  const [showHighlights, setShowHighlights] = useState(true);
  const [zoomed, setZoomed] = useState(false);
  const [settingAvatarFor, setSettingAvatarFor] = useState<string | null>(null);
  const [avatarSavedFor, setAvatarSavedFor] = useState<string | null>(null);
  const [loadedUrl, setLoadedUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!artifact) return;
    setViewMode("clip");
    setShowHighlights(true);
    setZoomed(false);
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

  const enhancement = getArtifactEnhancement(artifact.id);
  const hasFullPage = Boolean(enhancement?.fullPageUrl);
  const activeImageUrl =
    viewMode === "fullpage" && enhancement?.fullPageUrl
      ? enhancement.fullPageUrl
      : artifact.blobUrl;
  const activeHighlights =
    viewMode === "fullpage"
      ? (enhancement?.fullPageHighlights ?? [])
      : (enhancement?.highlights ?? []);
  const labeledHighlights = activeHighlights.filter((h) => Boolean(h.label));

  const linkedPeople = artifact.personIds
    .map((id) => peopleById.get(id))
    .filter((p): p is Person => Boolean(p));

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center overscroll-contain bg-ink/50 p-0 sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={artifact.title}
    >
      <button
        type="button"
        aria-label="Close lightbox backdrop"
        onClick={onClose}
        className="fixed inset-0 cursor-default touch-none"
      />
      <div className="archival-card relative z-10 flex max-h-[92dvh] w-full max-w-5xl flex-col overflow-hidden rounded-t-3xl sm:rounded-3xl lg:h-[88dvh] lg:flex-row">
        {/* mobile sticky header with close button */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-ink/10 border-b bg-parchment-100/95 px-4 py-3 lg:hidden">
          <span className="truncate font-serif text-base text-ink">
            {artifact.title}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close document viewer"
            className="flex size-8 shrink-0 items-center justify-center rounded-full border border-ink/10 bg-white text-ink-muted transition-colors hover:text-ink"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* unified mobile scroll body / desktop split columns */}
        <div className="min-h-0 flex-1 touch-pan-y overflow-y-auto overscroll-contain lg:flex lg:flex-row lg:overflow-hidden">
          {/* left visual / facsimile pane */}
          <div className="flex flex-col bg-parchment-200 lg:min-h-0 lg:flex-1">
            {activeImageUrl && (
              <div className="flex flex-wrap items-center justify-between gap-2 border-ink/10 border-b bg-parchment-100/80 px-4 py-2.5">
                {hasFullPage && (
                  <div className="inline-flex rounded-full border border-ink/12 bg-white/90 p-0.5 text-xs shadow-sm">
                    <button
                      type="button"
                      onClick={() => {
                        setViewMode("clip");
                        setZoomed(false);
                      }}
                      className={`rounded-full px-2.5 py-1 font-medium transition-colors ${
                        viewMode === "clip"
                          ? "bg-ink text-parchment-100"
                          : "text-ink-muted hover:text-ink"
                      }`}
                    >
                      {enhancement?.clipLabel ?? "Clip"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setViewMode("fullpage");
                        setZoomed(false);
                      }}
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-medium transition-colors ${
                        viewMode === "fullpage"
                          ? "bg-ink text-parchment-100"
                          : "text-ink-muted hover:text-ink"
                      }`}
                    >
                      <Newspaper className="size-3" />
                      {enhancement?.fullPageLabel ?? "Full page"}
                    </button>
                  </div>
                )}

                <div className="ml-auto inline-flex items-center gap-0.5 rounded-full border border-ink/12 bg-white/90 p-0.5 text-xs shadow-sm">
                  {activeHighlights.length > 0 && (
                    <button
                      type="button"
                      aria-pressed={showHighlights}
                      onClick={() => setShowHighlights((v) => !v)}
                      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-medium transition-colors ${
                        showHighlights
                          ? "bg-amber-50 text-amber-900 shadow-sm ring-1 ring-amber-400/40"
                          : "text-ink-muted hover:text-ink"
                      }`}
                    >
                      <Highlighter className="size-3.5" />
                      Highlight
                    </button>
                  )}

                  <button
                    type="button"
                    aria-pressed={zoomed}
                    onClick={() => setZoomed((z) => !z)}
                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-medium transition-colors ${
                      zoomed
                        ? "bg-parchment-200/90 text-ink shadow-sm"
                        : "text-ink-muted hover:text-ink"
                    }`}
                  >
                    {zoomed ? (
                      <>
                        <ZoomOut className="size-3.5" />
                        Fit
                      </>
                    ) : (
                      <>
                        <ZoomIn className="size-3.5" />
                        Zoom
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}

            <div
              className={`flex flex-col p-4 sm:p-5 lg:min-h-0 lg:flex-1 lg:overflow-auto lg:overscroll-contain ${
                zoomed
                  ? "items-start justify-start overflow-x-auto"
                  : "items-center justify-center"
              }`}
            >
              {activeImageUrl ? (
                <>
                  <div className="relative inline-block leading-none">
                    <img
                      key={activeImageUrl}
                      ref={(el) => {
                        if (
                          el?.complete &&
                          el.naturalWidth > 0 &&
                          loadedUrl !== activeImageUrl
                        ) {
                          setLoadedUrl(activeImageUrl);
                        }
                      }}
                      src={activeImageUrl}
                      alt={
                        viewMode === "fullpage"
                          ? `${artifact.title} — full surrounding page`
                          : artifact.title
                      }
                      fetchPriority="high"
                      onLoad={() => setLoadedUrl(activeImageUrl)}
                      className={
                        zoomed
                          ? "h-auto w-[960px] max-w-none rounded-xl border border-ink/10 shadow-md sm:w-[1150px]"
                          : "block max-h-[48dvh] w-auto max-w-full rounded-xl border border-ink/10 shadow-md lg:max-h-[64dvh]"
                      }
                    />
                    {showHighlights &&
                      loadedUrl === activeImageUrl &&
                      activeHighlights.map((h) => (
                        <div
                          key={`box-${h.x}-${h.y}-${h.w}-${h.h}`}
                          title={h.label}
                          style={{
                            left: `${h.x}%`,
                            top: `${h.y}%`,
                            width: `${h.w}%`,
                            height: `${h.h}%`,
                          }}
                          className="pointer-events-none absolute rounded-[3px] border-[1.5px] border-amber-500/85 bg-amber-300/18"
                        />
                      ))}
                  </div>
                  {showHighlights && labeledHighlights.length > 0 && (
                    <div className="mx-auto mt-3 max-w-2xl border-amber-500/70 border-l-2 pl-3 text-left text-ink/85 text-xs leading-relaxed">
                      {labeledHighlights.length === 1 ? (
                        <p>{labeledHighlights[0].label}</p>
                      ) : (
                        <ul className="space-y-1">
                          {labeledHighlights.map((h) => (
                            <li
                              key={`lbl-${h.x}-${h.y}-${h.w}-${h.h}`}
                              className="flex items-start gap-2"
                            >
                              <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-amber-500/85" />
                              <span>{h.label}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}
                </>
              ) : (
                <div className="w-full max-w-lg rounded-xl border border-[#DDD5C4] bg-[#F7F2E4] p-6 shadow-md sm:p-7">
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
          </div>

          {/* right intelligence & evidence pane */}
          <div className="flex w-full shrink-0 flex-col bg-white p-5 pb-8 sm:p-6 lg:min-h-0 lg:w-[420px] lg:overflow-y-auto lg:overscroll-contain">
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
                className="hidden size-9 shrink-0 items-center justify-center rounded-full border border-ink/10 text-ink-muted transition-colors hover:bg-parchment-200 hover:text-ink lg:flex"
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
                <span className="inline-flex items-center gap-1.5">
                  <CountryFlag
                    code={inferCountryCode(artifact.place)}
                    size={11}
                  />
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
                      <BookOpen className="size-3.5" />
                      Notes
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
                  {linkedPeople.map((p) => {
                    const isCurrentAvatar =
                      Boolean(artifact.blobUrl) &&
                      p.avatarUrl === artifact.blobUrl;
                    const justSaved = avatarSavedFor === p.id;
                    return (
                      <div
                        key={p.id}
                        className="inline-flex items-center overflow-hidden rounded-full border border-ink/10 bg-parchment-100"
                      >
                        <button
                          type="button"
                          onClick={() => onSelectPerson(p.id)}
                          className="px-3 py-1 text-ink text-xs transition-colors hover:bg-parchment-200"
                        >
                          <span className="font-serif text-[13px]">
                            {formatDisplayName(p)}
                          </span>
                          <span className="ml-1.5 text-[11px] text-ink-muted tabular-nums">
                            {formatLifespan(p)}
                          </span>
                        </button>
                        {artifact.blobUrl && (
                          <button
                            type="button"
                            disabled={settingAvatarFor === p.id}
                            title={
                              isCurrentAvatar || justSaved
                                ? `Click to remove ${formatDisplayName(p)}'s profile photo`
                                : `Use this image as ${formatDisplayName(p)}'s profile photo`
                            }
                            onClick={async () => {
                              if (!artifact.blobUrl) return;
                              const removing = isCurrentAvatar || justSaved;
                              setSettingAvatarFor(p.id);
                              try {
                                const res = await fetch(`/api/people/${p.id}`, {
                                  method: "PATCH",
                                  headers: {
                                    "Content-Type": "application/json",
                                  },
                                  body: JSON.stringify({
                                    avatarUrl: removing
                                      ? null
                                      : artifact.blobUrl,
                                  }),
                                });
                                if (res.ok) {
                                  setAvatarSavedFor(removing ? null : p.id);
                                  if (onRefreshArchive) {
                                    await onRefreshArchive();
                                  }
                                }
                              } finally {
                                setSettingAvatarFor(null);
                              }
                            }}
                            className={`inline-flex items-center gap-1 border-ink/10 border-l px-2.5 py-1 font-medium text-[10.5px] transition-colors ${
                              isCurrentAvatar || justSaved
                                ? "bg-[#EDF4EE] text-[#2F5538] hover:bg-rose-50 hover:text-rose-800"
                                : "text-ink-muted hover:bg-white hover:text-ink"
                            }`}
                          >
                            {isCurrentAvatar || justSaved ? (
                              <>
                                <Check className="size-3" />
                                <span>Portrait</span>
                              </>
                            ) : (
                              <>
                                <Camera className="size-3" />
                                <span>
                                  {settingAvatarFor === p.id
                                    ? "Saving…"
                                    : "Set portrait"}
                                </span>
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    );
                  })}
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
    </div>
  );
}
