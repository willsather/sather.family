"use client";

import {
  AlertCircle,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Database,
  ExternalLink,
  FileText,
  Globe,
  MapPin,
  RotateCcw,
  SkipForward,
  Users,
  X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import {
  type ArchiveIndex,
  formatDisplayName,
  formatFullName,
  formatLifespan,
  getGenerationCompleteness,
  getInitials,
} from "@/lib/genealogy";
import type { FamilyArchive, Person } from "@/lib/types";

interface SummaryViewProps {
  archive: FamilyArchive;
  index: ArchiveIndex;
  onSelectPerson: (personId: string) => void;
  onRefreshArchive?: () => Promise<void>;
}

interface ReviewItem {
  person: Person;
  generation: number; // 1 = Will/Allison, 2 = parents, 3 = grandparents, ..., 99 = collateral
  parentsLabel: string;
  spousesLabel: string;
}

export function SummaryView({
  archive,
  index,
  onSelectPerson,
  onRefreshArchive,
}: SummaryViewProps) {
  const willCoverage = useMemo(
    () => getGenerationCompleteness(index, "william-sather", 6),
    [index],
  );
  const allisonCoverage = useMemo(
    () => getGenerationCompleteness(index, "allison-sather", 6),
    [index],
  );

  const earliestYear = useMemo(() => {
    const years = archive.people
      .map((p) => p.birthYear)
      .filter((y): y is number => y != null);
    return years.length > 0 ? Math.min(...years) : 1720;
  }, [archive.people]);

  const countries = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of archive.people) {
      const c = p.birthCountry ?? "US";
      counts.set(c, (counts.get(c) ?? 0) + 1);
    }
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  }, [archive.people]);

  const surnames = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of archive.people) {
      counts.set(p.lastName, (counts.get(p.lastName) ?? 0) + 1);
      if (p.maidenName && p.maidenName !== p.lastName) {
        counts.set(p.maidenName, (counts.get(p.maidenName) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 18);
  }, [archive.people]);

  // Compute each person's minimum ancestor generation distance from Will & Allison
  const generationById = useMemo(() => {
    const map = new Map<string, number>();
    const queue: Array<[string, number]> = [
      ["william-sather", 1],
      ["allison-sather", 1],
    ];
    while (queue.length > 0) {
      const next = queue.shift();
      if (!next) break;
      const [id, gen] = next;
      const prev = map.get(id);
      if (prev != null && prev <= gen) continue;
      map.set(id, gen);
      for (const parent of index.parentsOf.get(id) ?? []) {
        queue.push([parent.id, gen + 1]);
      }
    }
    // Also place siblings of Gen 1–4 people at their sibling's generation
    for (const p of archive.people) {
      if (map.has(p.id)) continue;
      const parents = index.parentsOf.get(p.id) ?? [];
      const parentGens = parents
        .map((par) => map.get(par.id))
        .filter((g): g is number => g != null);
      if (parentGens.length > 0) {
        map.set(p.id, Math.max(1, Math.min(...parentGens) - 1));
      }
    }
    return map;
  }, [archive.people, index]);

  // Build verification deck ordered LATEST -> FARTHEST BACK
  const reviewItems = useMemo<ReviewItem[]>(() => {
    const candidates = archive.people.filter((p) => {
      // Skip items already explicitly marked by family review
      const notes = p.notes ?? "";
      if (
        notes.includes("[Family confirmed]") ||
        notes.includes("[Family disputed]")
      ) {
        return false;
      }
      return p.confidence !== "verified" || Boolean(p.notes);
    });

    return candidates
      .map((person) => {
        const generation = generationById.get(person.id) ?? 50;
        const parents = index.parentsOf.get(person.id) ?? [];
        const spouses = (index.unionsOf.get(person.id) ?? []).map(
          (u) => u.spouse,
        );
        return {
          person,
          generation,
          parentsLabel: parents.map(formatDisplayName).join(" & "),
          spousesLabel: spouses.map(formatDisplayName).join(", "),
        };
      })
      .sort((a, b) => {
        // 1. Living people first, then most recent generation first (Gen 1 -> Gen 2 -> Gen 3 -> ...)
        if (a.person.isLiving !== b.person.isLiving) {
          return a.person.isLiving ? -1 : 1;
        }
        if (a.generation !== b.generation) {
          return a.generation - b.generation;
        }
        // 2. Within same generation, latest birth year -> earliest birth year
        const ya = a.person.birthYear ?? a.person.deathYear ?? -9999;
        const yb = b.person.birthYear ?? b.person.deathYear ?? -9999;
        if (ya !== yb) return yb - ya;
        return formatDisplayName(a.person).localeCompare(
          formatDisplayName(b.person),
        );
      });
  }, [archive.people, generationById, index]);

  // Interactive Tinder-like deck state
  const [skippedIds, setSkippedIds] = useState<string[]>([]);
  const [decidedIds, setDecidedIds] = useState<
    Record<string, "confirm" | "deny">
  >({});
  const [history, setHistory] = useState<
    Array<{ id: string; action: "confirm" | "deny" | "skip" }>
  >([]);
  const [noteInput, setNoteInput] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [listExpanded, setListExpanded] = useState(false);

  // Drag/swipe state for tactile card interaction
  const [dragX, setDragX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [exitDir, setExitDir] = useState<"left" | "right" | "skip" | null>(
    null,
  );
  const dragStartXRef = useRef<number | null>(null);

  const deckQueue = useMemo(() => {
    const active = reviewItems.filter((item) => !decidedIds[item.person.id]);
    const notSkipped = active.filter(
      (item) => !skippedIds.includes(item.person.id),
    );
    const skippedTail = skippedIds
      .map((id) => active.find((item) => item.person.id === id))
      .filter((item): item is ReviewItem => Boolean(item));
    return [...notSkipped, ...skippedTail];
  }, [reviewItems, decidedIds, skippedIds]);

  const currentCard = deckQueue[0] ?? null;
  const nextCard = deckQueue[1] ?? null;

  const reviewedCount = Object.keys(decidedIds).length;

  const handleAction = useCallback(
    async (action: "confirm" | "deny" | "skip") => {
      if (!currentCard || submitting) return;
      const target = currentCard.person;
      const extraNote = noteInput.trim();

      setExitDir(
        action === "confirm" ? "right" : action === "deny" ? "left" : "skip",
      );

      if (action === "skip") {
        setTimeout(() => {
          setSkippedIds((prev) => [
            ...prev.filter((id) => id !== target.id),
            target.id,
          ]);
          setHistory((prev) => [...prev, { id: target.id, action: "skip" }]);
          setNoteInput("");
          setExitDir(null);
          setDragX(0);
        }, 160);
        return;
      }

      setSubmitting(true);
      const stamp =
        action === "confirm"
          ? `[Family confirmed${extraNote ? `: ${extraNote}` : ""}]`
          : `[Family disputed${extraNote ? `: ${extraNote}` : ""}]`;
      const mergedNotes = target.notes ? `${target.notes}\n${stamp}` : stamp;

      try {
        const res = await fetch(`/api/people/${target.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            confidence:
              action === "confirm" ? "verified" : "needs_confirmation",
            notes: mergedNotes,
          }),
        });
        if (!res.ok) {
          const data = (await res.json().catch(() => ({}))) as {
            error?: string;
          };
          setToast(
            data.error ?? "Recorded locally (connect Postgres to persist)",
          );
        } else {
          setToast(
            action === "confirm"
              ? `Confirmed ${formatDisplayName(target)}`
              : `Flagged ${formatDisplayName(target)} for correction`,
          );
          if (onRefreshArchive) {
            void onRefreshArchive();
          }
        }
        setDecidedIds((prev) => ({ ...prev, [target.id]: action }));
        setSkippedIds((prev) => prev.filter((id) => id !== target.id));
        setHistory((prev) => [...prev, { id: target.id, action }]);
        setNoteInput("");
      } catch {
        setToast("Network error saving review — please retry.");
      } finally {
        setSubmitting(false);
        setExitDir(null);
        setDragX(0);
      }
    },
    [currentCard, noteInput, onRefreshArchive, submitting],
  );

  const handleUndo = useCallback(() => {
    const last = history[history.length - 1];
    if (!last) return;
    setHistory((prev) => prev.slice(0, -1));
    if (last.action === "skip") {
      setSkippedIds((prev) => prev.filter((id) => id !== last.id));
    } else {
      setDecidedIds((prev) => {
        const next = { ...prev };
        delete next[last.id];
        return next;
      });
    }
    setToast("Rewound last card");
  }, [history]);

  // Clear toast automatically
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  // Keyboard shortcuts: Left = Deny, Down = Skip, Right = Confirm
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (!currentCard || submitting) return;
      if (e.key === "ArrowRight") {
        e.preventDefault();
        void handleAction("confirm");
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        void handleAction("deny");
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        void handleAction("skip");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [currentCard, handleAction, submitting]);

  const countryLabel = (code: string) => {
    if (code === "US") return "United States";
    if (code === "NO") return "Norway";
    if (code === "GB") return "England (UK)";
    if (code === "DE") return "Germany";
    if (code === "NL") return "Netherlands";
    if (code === "IT") return "Italy";
    if (code === "PL") return "Poland";
    if (code === "SI") return "Slovenia";
    if (code === "HR") return "Croatia";
    return code;
  };

  const swipeTransform =
    exitDir === "right"
      ? "translateX(120%) rotate(12deg)"
      : exitDir === "left"
        ? "translateX(-120%) rotate(-12deg)"
        : exitDir === "skip"
          ? "translateY(40px) scale(0.95)"
          : `translateX(${dragX}px) rotate(${(dragX / 22).toFixed(1)}deg)`;

  return (
    <div className="h-full w-full overflow-y-auto overscroll-contain bg-parchment-100 px-4 pt-20 pb-28 sm:px-8 sm:pt-24">
      <div className="mx-auto max-w-6xl space-y-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-balance font-serif text-3xl text-ink">
              Archive Summary
            </h1>
            <p className="mt-1 text-ink-muted text-sm">
              Quickly confirm or flag family details starting from the latest
              generations back, plus archive coverage and origins.
            </p>
          </div>
          <div className="inline-flex items-center gap-2 self-start rounded-full border border-ink/10 bg-white px-3.5 py-1.5 text-ink-muted text-xs shadow-sm">
            <Database className="size-3.5" />
            <span>
              {archive.storageMode === "postgres"
                ? "Vercel Postgres + Vercel Blob connected"
                : "Vercel Blob connected · Canonical archive active"}
            </span>
          </div>
        </div>

        {/* INTERACTIVE TINDER-STYLE FACT VERIFICATION DECK (LATEST -> FARTHEST BACK) */}
        <section className="rounded-3xl border border-ink/10 bg-white p-5 shadow-sm sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-serif text-2xl text-ink">
                Quick Family Check
              </h2>
              <p className="mt-0.5 text-ink-muted text-xs">
                Ordered from most recent generations back · swipe or use{" "}
                <kbd className="rounded bg-parchment-200 px-1.5 py-0.5 font-sans text-[10px] text-ink">
                  ←
                </kbd>{" "}
                Deny,{" "}
                <kbd className="rounded bg-parchment-200 px-1.5 py-0.5 font-sans text-[10px] text-ink">
                  ↓
                </kbd>{" "}
                Skip,{" "}
                <kbd className="rounded bg-parchment-200 px-1.5 py-0.5 font-sans text-[10px] text-ink">
                  →
                </kbd>{" "}
                Confirm.
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs tabular-nums">
              {history.length > 0 && (
                <button
                  type="button"
                  onClick={handleUndo}
                  className="inline-flex items-center gap-1 rounded-full border border-ink/12 bg-parchment-100 px-3 py-1 font-medium text-ink-muted transition-colors hover:text-ink"
                >
                  <RotateCcw className="size-3" />
                  Undo
                </button>
              )}
              <span className="rounded-full bg-parchment-100 px-3 py-1 font-medium text-ink">
                {deckQueue.length} left
                {reviewedCount > 0 ? ` · ${reviewedCount} reviewed` : ""}
              </span>
            </div>
          </div>

          {toast && (
            <div className="mt-3 rounded-2xl border border-ink/10 bg-parchment-100 px-4 py-2 text-center font-medium text-ink text-xs">
              {toast}
            </div>
          )}

          {currentCard ? (
            <div className="mx-auto mt-6 max-w-xl">
              {/* stacked card deck */}
              <div className="relative pb-2">
                {nextCard && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-3 top-3 bottom-0 rounded-3xl border border-ink/8 bg-parchment-100/90"
                  />
                )}

                <div
                  onPointerDown={(e) => {
                    if (
                      (e.target as HTMLElement).closest(
                        "button, input, textarea, a",
                      )
                    ) {
                      return;
                    }
                    dragStartXRef.current = e.clientX;
                    setIsDragging(true);
                  }}
                  onPointerMove={(e) => {
                    if (!isDragging || dragStartXRef.current == null) return;
                    setDragX(e.clientX - dragStartXRef.current);
                  }}
                  onPointerUp={() => {
                    if (!isDragging) return;
                    setIsDragging(false);
                    dragStartXRef.current = null;
                    if (dragX > 95) {
                      void handleAction("confirm");
                    } else if (dragX < -95) {
                      void handleAction("deny");
                    } else {
                      setDragX(0);
                    }
                  }}
                  onPointerCancel={() => {
                    setIsDragging(false);
                    dragStartXRef.current = null;
                    setDragX(0);
                  }}
                  style={{
                    transform: swipeTransform,
                    transition: isDragging
                      ? "none"
                      : "transform 180ms ease, opacity 180ms ease",
                    opacity: exitDir ? 0 : 1,
                  }}
                  className="relative select-none rounded-3xl border border-ink/12 bg-[#FDFBF6] p-5 shadow-md sm:p-6"
                >
                  {/* swipe stamps */}
                  {dragX > 45 && (
                    <span className="pointer-events-none absolute top-4 right-4 rounded-xl border-2 border-emerald-600 bg-emerald-50/95 px-3 py-1 font-bold text-emerald-700 text-xs uppercase tracking-wider">
                      Confirm
                    </span>
                  )}
                  {dragX < -45 && (
                    <span className="pointer-events-none absolute top-4 left-4 rounded-xl border-2 border-rose-600 bg-rose-50/95 px-3 py-1 font-bold text-rose-700 text-xs uppercase tracking-wider">
                      Deny
                    </span>
                  )}

                  {/* card metadata header */}
                  <div className="flex flex-wrap items-center gap-2 text-[11px]">
                    <span className="rounded-full bg-ink px-2.5 py-0.5 font-medium text-parchment-100 tabular-nums">
                      {currentCard.generation <= 12
                        ? `Gen ${currentCard.generation}`
                        : "Extended family"}
                    </span>
                    <span className="rounded-full border border-ink/10 bg-white px-2.5 py-0.5 font-medium text-ink-muted capitalize">
                      {currentCard.person.familySide} branch
                    </span>
                    {currentCard.person.confidence !== "verified" ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 font-medium text-amber-900">
                        <AlertCircle className="size-3" />
                        Needs confirmation
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 font-medium text-emerald-800">
                        <CheckCircle2 className="size-3" />
                        Open note
                      </span>
                    )}
                  </div>

                  {/* portrait + name */}
                  <div className="mt-4 flex items-center gap-4">
                    <div className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-full border border-ink/10 bg-parchment-200 font-serif text-ink-muted text-xl italic">
                      {currentCard.person.avatarUrl ? (
                        <img
                          src={currentCard.person.avatarUrl}
                          alt={formatDisplayName(currentCard.person)}
                          className="size-full object-cover"
                        />
                      ) : (
                        getInitials(currentCard.person)
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="text-balance font-serif text-2xl text-ink leading-tight">
                        {formatFullName(currentCard.person)}
                      </h3>
                      <p className="mt-0.5 text-ink-muted text-xs tabular-nums">
                        {formatLifespan(currentCard.person)}
                        {currentCard.person.isLiving ? " · Living" : ""}
                      </p>
                    </div>
                  </div>

                  {/* key facts to verify */}
                  <div className="mt-4 space-y-2 rounded-2xl border border-ink/8 bg-white p-4 text-xs">
                    {(currentCard.person.birthDateText ||
                      currentCard.person.birthPlace) && (
                      <div className="flex items-start gap-2 text-ink/85">
                        <span className="w-16 shrink-0 font-medium text-ink-muted">
                          Born
                        </span>
                        <span>
                          {[
                            currentCard.person.birthDateText,
                            currentCard.person.birthPlace,
                          ]
                            .filter(Boolean)
                            .join(" — ")}
                        </span>
                      </div>
                    )}
                    {(currentCard.person.deathDateText ||
                      currentCard.person.deathPlace) && (
                      <div className="flex items-start gap-2 text-ink/85">
                        <span className="w-16 shrink-0 font-medium text-ink-muted">
                          Died
                        </span>
                        <span>
                          {[
                            currentCard.person.deathDateText,
                            currentCard.person.deathPlace,
                          ]
                            .filter(Boolean)
                            .join(" — ")}
                        </span>
                      </div>
                    )}
                    {currentCard.parentsLabel && (
                      <div className="flex items-start gap-2 text-ink/85">
                        <span className="w-16 shrink-0 font-medium text-ink-muted">
                          Parents
                        </span>
                        <span>{currentCard.parentsLabel}</span>
                      </div>
                    )}
                    {currentCard.spousesLabel && (
                      <div className="flex items-start gap-2 text-ink/85">
                        <span className="w-16 shrink-0 font-medium text-ink-muted">
                          Spouse
                        </span>
                        <span>{currentCard.spousesLabel}</span>
                      </div>
                    )}
                    {currentCard.person.occupation && (
                      <div className="flex items-start gap-2 text-ink/85">
                        <span className="w-16 shrink-0 font-medium text-ink-muted">
                          Role
                        </span>
                        <span>{currentCard.person.occupation}</span>
                      </div>
                    )}
                  </div>

                  {/* exact note / question */}
                  {currentCard.person.notes && (
                    <div className="mt-3 rounded-2xl border border-amber-300/50 bg-amber-50/70 p-3.5 text-ink/90 text-xs leading-relaxed">
                      <div className="mb-1 font-semibold text-[10px] text-amber-900 uppercase tracking-wide">
                        Item to verify
                      </div>
                      {currentCard.person.notes}
                    </div>
                  )}

                  {/* optional quick note / correction */}
                  <div className="mt-3 flex items-center gap-2">
                    <input
                      type="text"
                      value={noteInput}
                      onChange={(e) => setNoteInput(e.target.value)}
                      placeholder="Optional note or correction (e.g. exact date, spelling)..."
                      className="w-full rounded-full border border-ink/12 bg-white px-3.5 py-2 text-ink text-xs outline-none focus:border-ink/40"
                    />
                    <button
                      type="button"
                      onClick={() => onSelectPerson(currentCard.person.id)}
                      className="inline-flex shrink-0 items-center gap-1 rounded-full border border-ink/12 bg-white px-3 py-2 font-medium text-ink-muted text-xs hover:text-ink"
                      title="Open full profile & sources"
                    >
                      <ExternalLink className="size-3.5" />
                      <span className="hidden sm:inline">Profile</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Tinder-style Confirm / Skip / Deny action buttons */}
              <div className="mt-5 flex items-center justify-center gap-5">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void handleAction("deny")}
                  className="flex items-center gap-2 rounded-full border border-rose-200 bg-rose-50 px-5 py-3 font-medium text-rose-800 text-xs shadow-sm transition-all hover:scale-105 hover:bg-rose-100 disabled:opacity-50"
                >
                  <X className="size-4" />
                  Deny
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void handleAction("skip")}
                  className="flex items-center gap-1.5 rounded-full border border-ink/12 bg-parchment-100 px-4 py-2.5 font-medium text-ink-muted text-xs transition-all hover:scale-105 hover:text-ink disabled:opacity-50"
                >
                  <SkipForward className="size-3.5" />
                  Skip
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void handleAction("confirm")}
                  className="flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-600 px-5 py-3 font-medium text-white text-xs shadow-sm transition-all hover:scale-105 hover:bg-emerald-700 disabled:opacity-50"
                >
                  <Check className="size-4" />
                  Confirm
                </button>
              </div>
            </div>
          ) : (
            <div className="mt-6 rounded-2xl border border-emerald-200/70 bg-emerald-50/50 p-8 text-center">
              <CheckCircle2 className="mx-auto size-8 text-emerald-700" />
              <p className="mt-2 font-serif text-ink text-xl">All caught up!</p>
              <p className="mt-1 text-ink-muted text-xs">
                Every open item in the archive has been reviewed.
              </p>
            </div>
          )}

          {/* collapsible full list toggle */}
          {deckQueue.length > 0 && (
            <div className="mt-6 border-ink/8 border-t pt-4">
              <button
                type="button"
                onClick={() => setListExpanded((v) => !v)}
                className="inline-flex items-center gap-1.5 font-medium text-ink-muted text-xs hover:text-ink"
              >
                {listExpanded ? (
                  <>
                    <ChevronUp className="size-3.5" />
                    Hide full validation list
                  </>
                ) : (
                  <>
                    <ChevronDown className="size-3.5" />
                    Browse all {deckQueue.length} items as list (latest →
                    earliest)
                  </>
                )}
              </button>

              {listExpanded && (
                <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
                  {deckQueue.map((item) => {
                    const p = item.person;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => onSelectPerson(p.id)}
                        className="flex flex-col gap-1.5 rounded-2xl border border-ink/8 bg-parchment-100 p-4 text-left transition-colors hover:border-ink/25"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-serif text-base text-ink">
                            {formatDisplayName(p)}
                          </span>
                          <span className="rounded-full bg-white px-2 py-0.5 text-[10px] text-ink-muted tabular-nums">
                            {item.generation <= 12
                              ? `Gen ${item.generation}`
                              : "Extended"}
                          </span>
                        </div>
                        <span className="inline-flex items-center gap-1.5 text-[11px] text-ink-muted tabular-nums">
                          {formatLifespan(p)}
                          {p.birthPlace && (
                            <>
                              {" · "}
                              <MapPin className="size-3" />
                              <span className="truncate">{p.birthPlace}</span>
                            </>
                          )}
                        </span>
                        {p.notes && (
                          <p className="line-clamp-3 text-pretty text-ink/80 text-xs leading-relaxed">
                            {p.notes}
                          </p>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </section>

        {/* top kpi cards */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <StatCard
            icon={<Users className="size-4" />}
            label="People"
            value={String(archive.people.length)}
            sub={`${archive.people.filter((p) => p.confidence === "verified").length} verified`}
          />
          <StatCard
            icon={<FileText className="size-4" />}
            label="Artifacts & Docs"
            value={String(archive.artifacts.length)}
            sub={`${archive.artifacts.filter((a) => a.blobUrl).length} stored in Blob`}
          />
          <StatCard
            icon={<BookOpen className="size-4" />}
            label="Primary Sources"
            value={String(archive.sources.length)}
            sub="Parish, census, VA & obits"
          />
          <StatCard
            icon={<Globe className="size-4" />}
            label="Time Span"
            value={`c. ${earliestYear} – 2026`}
            sub={`${countries.length} countries of origin`}
          />
        </div>

        {/* generation completeness side-by-side */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <CoverageCard
            title="William Michael Sather — Ancestry Coverage"
            subtitle="Paternal (Sather, Garden, Juve, Morken, Boen) & Maternal (Sparks)"
            rows={willCoverage}
          />
          <CoverageCard
            title="Allison (Koopman) Sather — Ancestry Coverage"
            subtitle="Paternal (Koopman, Jasper) & Maternal (Rutar, Panichi)"
            rows={allisonCoverage}
          />
        </div>

        {/* origins & surnames */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <section className="rounded-3xl border border-ink/8 bg-white p-6 shadow-sm">
            <h2 className="font-serif text-ink text-xl">Origins by Country</h2>
            <div className="mt-4 space-y-3">
              {countries.map(([code, count]) => {
                const pct = Math.round((count / archive.people.length) * 100);
                return (
                  <div key={code}>
                    <div className="flex justify-between text-xs">
                      <span className="font-medium text-ink">
                        {countryLabel(code)}
                      </span>
                      <span className="text-ink-muted tabular-nums">
                        {count} ({pct}%)
                      </span>
                    </div>
                    <div className="mt-1 h-2 overflow-hidden rounded-full bg-parchment-200">
                      <div
                        className="h-full rounded-full bg-ink/70"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="rounded-3xl border border-ink/8 bg-white p-6 shadow-sm">
            <h2 className="font-serif text-ink text-xl">Family Surnames</h2>
            <div className="mt-4 flex flex-wrap gap-2">
              {surnames.map(([name, count]) => (
                <span
                  key={name}
                  className="inline-flex items-center gap-1.5 rounded-full border border-ink/8 bg-parchment-100 px-3 py-1 text-ink text-xs"
                >
                  <span className="font-serif text-sm">{name}</span>
                  <span className="text-[11px] text-ink-muted tabular-nums">
                    {count}
                  </span>
                </span>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
  sub,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  sub: string;
}) {
  return (
    <div className="rounded-3xl border border-ink/8 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between text-ink-muted">
        <span className="font-medium text-xs">{label}</span>
        {icon}
      </div>
      <div className="mt-2 font-serif text-2xl text-ink tabular-nums">
        {value}
      </div>
      <div className="mt-0.5 text-[11px] text-ink-subtle">{sub}</div>
    </div>
  );
}

function CoverageCard({
  title,
  subtitle,
  rows,
}: {
  title: string;
  subtitle: string;
  rows: Array<{
    generation: number;
    label: string;
    expected: number;
    found: number;
    uniquePeople: number;
  }>;
}) {
  return (
    <section className="rounded-3xl border border-ink/8 bg-white p-6 shadow-sm">
      <h2 className="font-serif text-ink text-xl">{title}</h2>
      <p className="mt-0.5 text-ink-muted text-xs">{subtitle}</p>
      <div className="mt-5 space-y-3">
        {rows.map((r) => {
          const pct = Math.min(100, Math.round((r.found / r.expected) * 100));
          return (
            <div key={r.generation}>
              <div className="flex items-baseline justify-between text-xs">
                <span className="font-medium text-ink">{r.label}</span>
                <span className="text-ink-muted tabular-nums">
                  {r.found} / {r.expected} slots
                  {r.uniquePeople < r.found
                    ? ` (${r.uniquePeople} unique — pedigree overlap)`
                    : ""}
                </span>
              </div>
              <div className="mt-1 h-2 overflow-hidden rounded-full bg-parchment-200">
                <div
                  className="h-full rounded-full bg-ink/75"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
