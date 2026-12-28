"use client";

import {
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  RotateCcw,
  SkipForward,
  X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { formatShortPlace, inferCountryCode } from "@/lib/countries";
import {
  type ArchiveIndex,
  formatDisplayName,
  formatFullName,
  formatLifespan,
  getInitials,
} from "@/lib/genealogy";
import type { FamilyArchive, Person } from "@/lib/types";
import {
  computePersonVerification,
  type FactConfirmAction,
  submitFactConfirmation,
} from "@/lib/verification";

import { CountryFlag } from "../country-flag";
import { FactProgressBadge, VerificationBreakdown } from "../verification-ui";

interface ReviewItem {
  person: Person;
  generation: number;
  parentsLabel: string;
  spousesLabel: string;
}

interface InlineDraft {
  middleName: string;
  birthDateText: string;
  birthPlace: string;
  deathDateText: string;
  deathPlace: string;
  occupation: string;
  marriageDateText: string;
  marriagePlace: string;
  noteInput: string;
}

function buildInlineDraft(
  person: Person,
  marriage?: { startDateText: string | null; startPlace: string | null } | null,
): InlineDraft {
  return {
    middleName: person.middleName ?? "",
    birthDateText: person.birthDateText ?? "",
    birthPlace: person.birthPlace ?? "",
    deathDateText: person.deathDateText ?? "",
    deathPlace: person.deathPlace ?? "",
    occupation: person.occupation ?? "",
    marriageDateText: marriage?.startDateText ?? "",
    marriagePlace: marriage?.startPlace ?? "",
    noteInput: "",
  };
}

function isFieldFlagged(
  person: Person,
  field:
    | "middleName"
    | "birthDateText"
    | "birthPlace"
    | "deathDateText"
    | "deathPlace"
    | "occupation",
): boolean {
  const n = (person.notes ?? "").toLowerCase();
  const facts = person.factVerifications ?? {};
  if (field === "middleName") {
    if (facts.name === "confirmed") return false;
    return !person.middleName || /middle\s*name|initial/.test(n);
  }
  if (field === "birthDateText") {
    if (facts.birth === "confirmed") return false;
    if (/(?:dob|birth\s*date|birthday)[^.\n]*confirmed\s+by\s+family/.test(n)) {
      return false;
    }
    return !person.birthDateText || /birth\s*date|dob|birthday/.test(n);
  }
  if (field === "birthPlace") {
    if (facts.birth === "confirmed") return false;
    return !person.birthPlace || /birth\s*place|born\s+in|town|county/.test(n);
  }
  if (field === "deathDateText") {
    if (facts.death === "confirmed") return false;
    return (
      !person.isLiving &&
      (!person.deathDateText || /death\s*date|died|gravestone/.test(n))
    );
  }
  if (field === "deathPlace") {
    if (facts.death === "confirmed") return false;
    return (
      !person.isLiving &&
      (!person.deathPlace || /death\s*place|buried|cemetery/.test(n))
    );
  }
  if (field === "occupation") {
    if (facts.occupation === "confirmed") return false;
    return /occupation|role|career|job/.test(n);
  }
  return false;
}

export function QuickFamilyCheck({
  archive,
  index,
  onSelectPerson,
  onRefreshArchive,
}: {
  archive: FamilyArchive;
  index: ArchiveIndex;
  onSelectPerson: (personId: string) => void;
  onRefreshArchive?: () => Promise<void>;
}) {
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

  const reviewItems = useMemo<ReviewItem[]>(() => {
    const candidates = archive.people.filter((p) => {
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
        if (a.person.isLiving !== b.person.isLiving) {
          return a.person.isLiving ? -1 : 1;
        }
        if (a.generation !== b.generation) {
          return a.generation - b.generation;
        }
        const ya = a.person.birthYear ?? a.person.deathYear ?? -9999;
        const yb = b.person.birthYear ?? b.person.deathYear ?? -9999;
        if (ya !== yb) return yb - ya;
        return formatDisplayName(a.person).localeCompare(
          formatDisplayName(b.person),
        );
      });
  }, [archive.people, generationById, index]);

  const [skippedIds, setSkippedIds] = useState<string[]>([]);
  const [decidedIds, setDecidedIds] = useState<
    Record<string, "confirm" | "deny">
  >({});
  const [history, setHistory] = useState<
    Array<{ id: string; action: "confirm" | "deny" | "skip" }>
  >([]);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [listExpanded, setListExpanded] = useState(false);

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

  const currentVerification = useMemo(() => {
    if (!currentCard) return null;
    return computePersonVerification(archive, index, currentCard.person);
  }, [archive, currentCard, index]);

  const currentPrimaryUnion = useMemo(() => {
    if (!currentCard) return null;
    return (
      (index.unionsOf.get(currentCard.person.id) ?? []).find(
        (u) => u.union.status !== "unmarried",
      ) ?? null
    );
  }, [currentCard, index]);

  const [draft, setDraft] = useState<InlineDraft>(() =>
    currentCard
      ? buildInlineDraft(currentCard.person, currentPrimaryUnion?.union)
      : {
          middleName: "",
          birthDateText: "",
          birthPlace: "",
          deathDateText: "",
          deathPlace: "",
          occupation: "",
          marriageDateText: "",
          marriagePlace: "",
          noteInput: "",
        },
  );

  useEffect(() => {
    if (currentCard) {
      setDraft(
        buildInlineDraft(currentCard.person, currentPrimaryUnion?.union),
      );
    }
  }, [currentCard, currentPrimaryUnion]);

  const hasMarriageEdits = useMemo(() => {
    if (!currentPrimaryUnion) return false;
    return (
      draft.marriageDateText.trim() !==
        (currentPrimaryUnion.union.startDateText ?? "") ||
      draft.marriagePlace.trim() !==
        (currentPrimaryUnion.union.startPlace ?? "")
    );
  }, [currentPrimaryUnion, draft.marriageDateText, draft.marriagePlace]);

  const hasInlineEdits = useMemo(() => {
    if (!currentCard) return false;
    const p = currentCard.person;
    return (
      draft.middleName.trim() !== (p.middleName ?? "") ||
      draft.birthDateText.trim() !== (p.birthDateText ?? "") ||
      draft.birthPlace.trim() !== (p.birthPlace ?? "") ||
      draft.deathDateText.trim() !== (p.deathDateText ?? "") ||
      draft.deathPlace.trim() !== (p.deathPlace ?? "") ||
      draft.occupation.trim() !== (p.occupation ?? "") ||
      hasMarriageEdits
    );
  }, [currentCard, draft, hasMarriageEdits]);

  const handleConfirmFact = useCallback(
    async (action: FactConfirmAction) => {
      const res = await submitFactConfirmation(action);
      if (!res.ok) {
        setToast(res.error ?? "Unable to save fact confirmation");
        return;
      }
      setToast("Saved fact confirmation");
      if (onRefreshArchive) await onRefreshArchive();
    },
    [onRefreshArchive],
  );

  const handleAction = useCallback(
    async (action: "confirm" | "deny" | "skip") => {
      if (!currentCard || submitting) return;
      const target = currentCard.person;
      const extraNote = draft.noteInput.trim();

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

      const factUpdates: Record<string, "confirmed" | "needs_check"> = {};
      if (action === "confirm") {
        factUpdates.name = "confirmed";
        if (draft.birthDateText.trim() || draft.birthPlace.trim()) {
          factUpdates.birth = "confirmed";
        }
        if (
          !target.isLiving &&
          (draft.deathDateText.trim() || draft.deathPlace.trim())
        ) {
          factUpdates.death = "confirmed";
        }
      }

      const payload: Record<string, unknown> = {
        confidence: action === "confirm" ? "verified" : "needs_confirmation",
        notes: mergedNotes,
        ...(Object.keys(factUpdates).length > 0
          ? { factVerifications: factUpdates }
          : {}),
      };
      if (draft.middleName.trim() !== (target.middleName ?? "")) {
        payload.middleName = draft.middleName.trim() || null;
      }
      if (draft.birthDateText.trim() !== (target.birthDateText ?? "")) {
        payload.birthDateText = draft.birthDateText.trim() || null;
      }
      if (draft.birthPlace.trim() !== (target.birthPlace ?? "")) {
        payload.birthPlace = draft.birthPlace.trim() || null;
      }
      if (draft.deathDateText.trim() !== (target.deathDateText ?? "")) {
        payload.deathDateText = draft.deathDateText.trim() || null;
      }
      if (draft.deathPlace.trim() !== (target.deathPlace ?? "")) {
        payload.deathPlace = draft.deathPlace.trim() || null;
      }
      if (draft.occupation.trim() !== (target.occupation ?? "")) {
        payload.occupation = draft.occupation.trim() || null;
      }

      try {
        const res = await fetch(`/api/people/${target.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (currentPrimaryUnion && hasMarriageEdits) {
          await fetch("/api/relations", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              type: "union",
              unionId: currentPrimaryUnion.union.id,
              startDateText: draft.marriageDateText.trim() || null,
              startPlace: draft.marriagePlace.trim() || null,
              confidence: action === "confirm" ? "verified" : undefined,
            }),
          });
        }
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
              ? hasInlineEdits
                ? `Saved & confirmed facts for ${formatDisplayName(target)}`
                : `Confirmed facts for ${formatDisplayName(target)}`
              : `Flagged ${formatDisplayName(target)} for correction`,
          );
          if (onRefreshArchive) void onRefreshArchive();
        }
        setDecidedIds((prev) => ({ ...prev, [target.id]: action }));
        setSkippedIds((prev) => prev.filter((id) => id !== target.id));
        setHistory((prev) => [...prev, { id: target.id, action }]);
      } catch {
        setToast("Network error saving review — please retry.");
      } finally {
        setSubmitting(false);
        setExitDir(null);
        setDragX(0);
      }
    },
    [
      currentCard,
      currentPrimaryUnion,
      draft,
      hasInlineEdits,
      hasMarriageEdits,
      onRefreshArchive,
      submitting,
    ],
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

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);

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

  const swipeTransform =
    exitDir === "right"
      ? "translateX(120%) rotate(12deg)"
      : exitDir === "left"
        ? "translateX(-120%) rotate(-12deg)"
        : exitDir === "skip"
          ? "translateY(40px) scale(0.95)"
          : `translateX(${dragX}px) rotate(${(dragX / 22).toFixed(1)}deg)`;

  return (
    <section className="rounded-3xl border border-ink/10 bg-white p-5 shadow-sm sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-2xl text-ink">Quick Family Check</h2>
          <p className="mt-0.5 text-ink-muted text-xs">
            Confirm individual facts or edit inline ·{" "}
            <kbd className="rounded bg-parchment-200 px-1.5 py-0.5 font-sans text-[10px] text-ink">
              ←
            </kbd>{" "}
            Flag,{" "}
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
        <div className="mt-6 grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_350px]">
          <div>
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
                      "button, input, textarea, a, label",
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
                className="relative rounded-3xl border border-ink/12 bg-[#FDFBF6] p-5 shadow-md sm:p-6"
              >
                {dragX > 45 && (
                  <span className="pointer-events-none absolute top-4 right-4 rounded-xl border-2 border-emerald-600 bg-emerald-50/95 px-3 py-1 font-bold text-emerald-700 text-xs uppercase tracking-wider">
                    Confirm
                  </span>
                )}
                {dragX < -45 && (
                  <span className="pointer-events-none absolute top-4 left-4 rounded-xl border-2 border-rose-600 bg-rose-50/95 px-3 py-1 font-bold text-rose-700 text-xs uppercase tracking-wider">
                    Flag
                  </span>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-ink px-2.5 py-0.5 font-medium text-parchment-100 tabular-nums">
                      {currentCard.generation <= 12
                        ? `Gen ${currentCard.generation}`
                        : "Extended"}
                    </span>
                    {currentVerification && (
                      <FactProgressBadge summary={currentVerification} />
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectPerson(currentCard.person.id)}
                    className="inline-flex items-center gap-1 font-medium text-ink-muted text-xs hover:text-ink"
                  >
                    <ExternalLink className="size-3.5" />
                    <span>Full profile</span>
                  </button>
                </div>

                <div className="mt-4 flex items-center gap-4">
                  <div className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-full border border-ink/10 bg-parchment-200 font-serif text-ink-muted text-lg italic">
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
                      {currentCard.parentsLabel
                        ? ` · Parents: ${currentCard.parentsLabel}`
                        : ""}
                      {currentCard.spousesLabel
                        ? ` · Spouse: ${currentCard.spousesLabel}`
                        : ""}
                    </p>
                  </div>
                </div>

                {currentCard.person.notes && (
                  <div className="mt-4 rounded-2xl border border-amber-300/60 bg-amber-50/75 px-3.5 py-2.5 text-ink/90 text-xs leading-relaxed">
                    <div className="mb-0.5 font-semibold text-[10px] text-amber-900 uppercase tracking-wide">
                      Item to verify
                    </div>
                    {currentCard.person.notes}
                  </div>
                )}

                <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <InlineEditField
                    label="Middle name"
                    value={draft.middleName}
                    placeholder="Add middle name…"
                    flagged={isFieldFlagged(currentCard.person, "middleName")}
                    onChange={(v) => setDraft((d) => ({ ...d, middleName: v }))}
                  />
                  <InlineEditField
                    label="Birth date"
                    value={draft.birthDateText}
                    placeholder="e.g. January 10, 2000"
                    flagged={isFieldFlagged(
                      currentCard.person,
                      "birthDateText",
                    )}
                    onChange={(v) =>
                      setDraft((d) => ({ ...d, birthDateText: v }))
                    }
                  />
                  <InlineEditField
                    label="Birth place"
                    value={draft.birthPlace}
                    placeholder="City, County, State"
                    flagged={isFieldFlagged(currentCard.person, "birthPlace")}
                    onChange={(v) => setDraft((d) => ({ ...d, birthPlace: v }))}
                  />
                  <InlineEditField
                    label="Occupation / Role"
                    value={draft.occupation}
                    placeholder="Add occupation…"
                    flagged={isFieldFlagged(currentCard.person, "occupation")}
                    onChange={(v) => setDraft((d) => ({ ...d, occupation: v }))}
                  />
                  {currentPrimaryUnion && (
                    <>
                      <InlineEditField
                        label={`Wedding date (${currentPrimaryUnion.spouse.firstName})`}
                        value={draft.marriageDateText}
                        placeholder="e.g. August 16, 2025"
                        flagged={!currentPrimaryUnion.union.startDateText}
                        onChange={(v) =>
                          setDraft((d) => ({ ...d, marriageDateText: v }))
                        }
                      />
                      <InlineEditField
                        label="Wedding place"
                        value={draft.marriagePlace}
                        placeholder="City, State"
                        flagged={!currentPrimaryUnion.union.startPlace}
                        onChange={(v) =>
                          setDraft((d) => ({ ...d, marriagePlace: v }))
                        }
                      />
                    </>
                  )}
                  {!currentCard.person.isLiving && (
                    <>
                      <InlineEditField
                        label="Death date"
                        value={draft.deathDateText}
                        placeholder="e.g. May 2, 1963"
                        flagged={isFieldFlagged(
                          currentCard.person,
                          "deathDateText",
                        )}
                        onChange={(v) =>
                          setDraft((d) => ({ ...d, deathDateText: v }))
                        }
                      />
                      <InlineEditField
                        label="Death place"
                        value={draft.deathPlace}
                        placeholder="City, County, State"
                        flagged={isFieldFlagged(
                          currentCard.person,
                          "deathPlace",
                        )}
                        onChange={(v) =>
                          setDraft((d) => ({ ...d, deathPlace: v }))
                        }
                      />
                    </>
                  )}
                </div>

                <div className="mt-3">
                  <input
                    type="text"
                    value={draft.noteInput}
                    onChange={(e) =>
                      setDraft((d) => ({ ...d, noteInput: e.target.value }))
                    }
                    placeholder="Optional note (e.g. source, extra context)…"
                    className="w-full rounded-xl border border-ink/10 bg-white px-3 py-2 text-ink text-xs outline-none focus:border-ink/40"
                  />
                </div>
              </div>
            </div>

            <div className="mt-5 flex items-center justify-center gap-4">
              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleAction("deny")}
                className="flex items-center gap-2 rounded-full border border-rose-200 bg-rose-50 px-5 py-2.5 font-medium text-rose-800 text-xs shadow-sm transition-all hover:bg-rose-100 disabled:opacity-50"
              >
                <X className="size-4" />
                Flag
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleAction("skip")}
                className="flex items-center gap-1.5 rounded-full border border-ink/12 bg-parchment-100 px-4 py-2.5 font-medium text-ink-muted text-xs transition-all hover:text-ink disabled:opacity-50"
              >
                <SkipForward className="size-3.5" />
                Skip
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleAction("confirm")}
                className="flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-600 px-5 py-2.5 font-medium text-white text-xs shadow-sm transition-all hover:bg-emerald-700 disabled:opacity-50"
              >
                <Check className="size-4" />
                {hasInlineEdits ? "Save & Confirm" : "Confirm facts"}
              </button>
            </div>
          </div>

          {currentVerification && (
            <div className="rounded-3xl border border-ink/10 bg-parchment-50/80 p-5">
              <VerificationBreakdown
                key={currentCard.person.id}
                summary={currentVerification}
                alwaysExpanded
                onSelectPerson={onSelectPerson}
                onConfirmFact={handleConfirmFact}
                compact
              />
            </div>
          )}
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
                Browse all {deckQueue.length} items as list (latest → earliest)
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
  );
}

function InlineEditField({
  label,
  value,
  placeholder,
  flagged,
  onChange,
}: {
  label: string;
  value: string;
  placeholder: string;
  flagged: boolean;
  onChange: (value: string) => void;
}) {
  return (
    <label className="block">
      <span className="mb-1 flex items-center justify-between font-medium text-[11px] text-ink-muted">
        <span>{label}</span>
        {flagged && (
          <span className="text-[10px] text-amber-800">Needs check</span>
        )}
      </span>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={`w-full rounded-xl border bg-white px-3 py-1.5 text-ink text-xs outline-none transition-colors ${
          flagged
            ? "border-amber-300 bg-amber-50/30 focus:border-amber-500"
            : "border-ink/10 focus:border-ink/40"
        }`}
      />
    </label>
  );
}
