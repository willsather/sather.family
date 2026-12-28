"use client";

import {
  BookOpen,
  Camera,
  Check,
  ChevronRight,
  ExternalLink,
  GitBranch,
  Info,
  Pencil,
  Plus,
  X,
} from "lucide-react";
import { useMemo, useState } from "react";

import {
  formatBurialPlace,
  formatShortPlace,
  inferCountryCode,
} from "@/lib/countries";
import {
  classifyEventNote,
  cleanEventTitle,
  matchArtifactsForEvent,
} from "@/lib/event-artifacts";
import {
  type ArchiveIndex,
  classifySiblings,
  findRelationshipPaths,
  formatDisplayName,
  formatFullName,
  formatLifespan,
  getInitials,
  getParentChildConfidence,
  getParentChildType,
  getVerificationTier,
} from "@/lib/genealogy";
import {
  computeHeritageBreakdown,
  formatHeritagePercent,
} from "@/lib/heritage";
import {
  extractMilitaryProfile,
  inferEventMilitaryBranch,
} from "@/lib/military";
import type { Artifact, FamilyArchive, Person } from "@/lib/types";
import {
  computePersonVerification,
  type FactConfirmAction,
  type FactStatus,
  submitFactConfirmation,
} from "@/lib/verification";

import { CountryFlag } from "./country-flag";
import { MilitaryBadge } from "./military-badge";
import { PersonPill } from "./person-pill";
import { StoryText } from "./story-text";
import { VerificationBreakdown, VerificationDot } from "./verification-ui";

interface PersonDrawerProps {
  archive: FamilyArchive;
  index: ArchiveIndex;
  person: Person | null;
  rootId: string;
  onClose: () => void;
  onSelectPerson: (personId: string) => void;
  onShowInTree: (personId: string) => void;
  onSelectArtifact: (artifact: Artifact) => void;
  onRefreshArchive: () => Promise<void>;
}

type DrawerTab = "story" | "family" | "sources" | "notes";

export function PersonDrawer({
  archive,
  index,
  person,
  rootId,
  onClose,
  onSelectPerson,
  onShowInTree,
  onSelectArtifact,
  onRefreshArchive,
}: PersonDrawerProps) {
  const [tab, setTab] = useState<DrawerTab>("story");
  const [pathsExpanded, setPathsExpanded] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [addingEvent, setAddingEvent] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [avatarPickerOpen, setAvatarPickerOpen] = useState(false);
  const [editingUnionId, setEditingUnionId] = useState<string | null>(null);
  const [unionDateInput, setUnionDateInput] = useState("");
  const [unionPlaceInput, setUnionPlaceInput] = useState("");

  // inline edit fields
  const [editFirst, setEditFirst] = useState("");
  const [editMiddle, setEditMiddle] = useState("");
  const [editLast, setEditLast] = useState("");
  const [editMaiden, setEditMaiden] = useState("");
  const [editBirthDate, setEditBirthDate] = useState("");
  const [editBirthPlace, setEditBirthPlace] = useState("");
  const [editDeathDate, setEditDeathDate] = useState("");
  const [editDeathPlace, setEditDeathPlace] = useState("");
  const [editBurialPlace, setEditBurialPlace] = useState("");
  const [editOccupation, setEditOccupation] = useState("");
  const [editStory, setEditStory] = useState("");
  const [editNotes, setEditNotes] = useState("");

  // add life event fields
  const [evType, setEvType] = useState("milestone");
  const [evTitle, setEvTitle] = useState("");
  const [evYear, setEvYear] = useState("");
  const [evDateText, setEvDateText] = useState("");
  const [evPlace, setEvPlace] = useState("");
  const [evDescription, setEvDescription] = useState("");

  const rootPerson = index.byId.get(rootId);

  const relInfo = useMemo(() => {
    if (!person) return { primaryLabel: "", paths: [] };
    return findRelationshipPaths(index, rootId, person.id);
  }, [index, rootId, person]);

  const personArtifacts = useMemo(() => {
    if (!person) return [];
    return archive.artifacts.filter((a) => a.personIds.includes(person.id));
  }, [archive.artifacts, person]);

  const personSources = useMemo(() => {
    if (!person) return [];
    const artifactIds = new Set(personArtifacts.map((a) => a.id));
    return archive.sources.filter(
      (s) =>
        s.personId === person.id ||
        (s.artifactId ? artifactIds.has(s.artifactId) : false),
    );
  }, [archive.sources, person, personArtifacts]);

  const militaryProfile = useMemo(() => {
    if (!person) return null;
    return extractMilitaryProfile(
      person,
      index.eventsOf.get(person.id) ?? [],
      personArtifacts,
    );
  }, [person, index.eventsOf, personArtifacts]);

  const personEvents = useMemo(() => {
    if (!person) return [];
    const list: Array<{
      id: string;
      eventType?: string;
      year: number | null;
      dateText: string;
      title: string;
      titlePrefix?: string;
      linkedPerson?: Person;
      spouseId?: string | null;
      place: string | null;
      countryFallback?: string | null;
      burialText?: string | null;
      description: string | null;
      artifacts: Artifact[];
    }> = [];

    if (person.birthDateText || person.birthYear || person.birthPlace) {
      list.push({
        id: "synthetic-birth",
        eventType: "birth",
        year: person.birthYear,
        dateText:
          person.birthDateText ??
          (person.birthYear ? String(person.birthYear) : ""),
        title: "Born",
        place: person.birthPlace,
        countryFallback: person.birthCountry,
        description: null,
        artifacts: [],
      });
    }

    const personUnions = (index.unionsOf.get(person.id) ?? []).filter(
      ({ union }) => union.status !== "unmarried",
    );
    const mergedUnionIds = new Set<string>();

    for (const ev of index.eventsOf.get(person.id) ?? []) {
      if (ev.eventType === "birth" && list.length > 0) continue;

      // If this explicit LifeEvent is a marriage that corresponds to a Union, merge them into one rich row
      if (ev.eventType === "marriage") {
        const matchedUnion = personUnions.find(
          ({ union, spouse }) =>
            !mergedUnionIds.has(union.id) &&
            ((union.startYear != null &&
              ev.year != null &&
              union.startYear === ev.year) ||
              ev.title.toLowerCase().includes(spouse.firstName.toLowerCase())),
        );
        if (matchedUnion) {
          mergedUnionIds.add(matchedUnion.union.id);
          list.push({
            id: `union-${matchedUnion.union.id}`,
            eventType: "marriage",
            year: matchedUnion.union.startYear ?? ev.year,
            dateText:
              matchedUnion.union.startDateText ??
              ev.dateText ??
              (ev.year ? String(ev.year) : ""),
            title: `Married ${formatDisplayName(matchedUnion.spouse)}`,
            titlePrefix: "Married",
            linkedPerson: matchedUnion.spouse,
            spouseId: matchedUnion.spouse.id,
            place: matchedUnion.union.startPlace ?? ev.place,
            countryFallback: null,
            description: ev.description ?? matchedUnion.union.notes,
            artifacts: [],
          });
          continue;
        }
      }

      list.push({
        id: ev.id,
        eventType: ev.eventType,
        year: ev.year,
        dateText: ev.dateText ?? (ev.year ? String(ev.year) : ""),
        title: cleanEventTitle(ev.title, ev.place),
        place: ev.place,
        countryFallback: null,
        description: ev.description,
        artifacts: [],
      });
    }

    for (const { union, spouse } of personUnions) {
      if (mergedUnionIds.has(union.id)) continue;
      list.push({
        id: `union-${union.id}`,
        eventType: "marriage",
        year: union.startYear,
        dateText:
          union.startDateText ??
          (union.startYear ? String(union.startYear) : ""),
        title: `Married ${formatDisplayName(spouse)}`,
        titlePrefix: "Married",
        linkedPerson: spouse,
        spouseId: spouse.id,
        place: union.startPlace,
        countryFallback: null,
        description:
          union.status === "divorced" && union.endDateText
            ? `Divorced ${union.endDateText}`
            : union.notes,
        artifacts: [],
      });
    }

    for (const child of index.childrenOf.get(person.id) ?? []) {
      const relType = getParentChildType(index, person.id, child.id);
      if (relType === "step") continue;
      const childName = formatDisplayName(child);
      const alreadyLogged = list.some(
        (e) =>
          e.year === child.birthYear &&
          e.title.toLowerCase().includes(child.firstName.toLowerCase()) &&
          /birth|born|adopted/i.test(e.title),
      );
      if (alreadyLogged) continue;
      const isAdopted = relType === "adopted";
      list.push({
        id: `child-birth-${child.id}`,
        year: child.birthYear,
        dateText:
          child.birthDateText ??
          (child.birthYear ? String(child.birthYear) : ""),
        title: isAdopted ? `Adopted ${childName}` : `Birth of ${childName}`,
        titlePrefix: isAdopted ? "Adopted" : "Birth of",
        linkedPerson: child,
        place: child.birthPlace,
        countryFallback: child.birthCountry,
        description: null,
        artifacts: [],
      });
    }

    if (
      person.deathDateText ||
      person.deathYear ||
      person.deathPlace ||
      person.burialPlace
    ) {
      list.push({
        id: "synthetic-death",
        eventType: "death",
        year: person.deathYear,
        dateText:
          person.deathDateText ??
          (person.deathYear ? String(person.deathYear) : ""),
        title: "Died",
        place: person.deathPlace,
        countryFallback: person.deathCountry,
        burialText: person.burialPlace
          ? formatBurialPlace(person.burialPlace)
          : null,
        description: null,
        artifacts: [],
      });
    }

    const eventRank = (id: string) =>
      id === "synthetic-birth" ? 0 : id === "synthetic-death" ? 2 : 1;

    list.sort((a, b) => {
      const ra = eventRank(a.id);
      const rb = eventRank(b.id);
      if (ra !== rb) return ra - rb;
      return (a.year ?? 9999) - (b.year ?? 9999);
    });

    // Attach relevant scanned Artifacts directly onto each Life Event (no duplicate artifact across events)
    const usedArtifactIds = new Set<string>();
    for (const item of list) {
      item.artifacts = matchArtifactsForEvent(
        item,
        person,
        personArtifacts,
        usedArtifactIds,
        2,
      );
    }

    return list;
  }, [person, index, personArtifacts]);

  const parents = person ? (index.parentsOf.get(person.id) ?? []) : [];
  const children = person ? (index.childrenOf.get(person.id) ?? []) : [];
  const spouses = person ? (index.unionsOf.get(person.id) ?? []) : [];
  const heritage = useMemo(() => {
    if (!person || parents.length === 0) return null;
    return computeHeritageBreakdown(index, person.id);
  }, [index, person, parents.length]);
  const verification = useMemo(() => {
    if (!person) return null;
    return computePersonVerification(archive, index, person);
  }, [archive, index, person]);
  const classifiedSiblings = useMemo(() => {
    if (!person) return [];
    return classifySiblings(index, person.id);
  }, [person, index]);
  const siblings = useMemo(
    () => classifiedSiblings.map((s) => s.person),
    [classifiedSiblings],
  );
  const siblingLabelById = useMemo(
    () => new Map(classifiedSiblings.map((s) => [s.person.id, s.label])),
    [classifiedSiblings],
  );

  if (!person) return null;

  const startEditing = () => {
    setEditFirst(person.firstName);
    setEditMiddle(person.middleName ?? "");
    setEditLast(person.lastName);
    setEditMaiden(person.maidenName ?? "");
    setEditBirthDate(person.birthDateText ?? "");
    setEditBirthPlace(person.birthPlace ?? "");
    setEditDeathDate(person.deathDateText ?? "");
    setEditDeathPlace(person.deathPlace ?? "");
    setEditBurialPlace(person.burialPlace ?? "");
    setEditOccupation(person.occupation ?? "");
    setEditStory(person.story ?? "");
    setEditNotes(person.notes ?? "");
    setErrorMsg(null);
    setIsEditing(true);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/people/${person.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firstName: editFirst.trim(),
          middleName: editMiddle.trim() || null,
          lastName: editLast.trim(),
          maidenName: editMaiden.trim() || null,
          birthDateText: editBirthDate.trim() || null,
          birthPlace: editBirthPlace.trim() || null,
          deathDateText: editDeathDate.trim() || null,
          deathPlace: editDeathPlace.trim() || null,
          burialPlace: editBurialPlace.trim() || null,
          occupation: editOccupation.trim() || null,
          story: editStory.trim() || null,
          notes: editNotes.trim() || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error ?? "Unable to save changes");
        return;
      }
      await onRefreshArchive();
      setIsEditing(false);
    } catch {
      setErrorMsg("Network error while saving");
    } finally {
      setSaving(false);
    }
  };

  const handleSetAvatarFromUrl = async (url: string | null) => {
    setSaving(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/people/${person.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ avatarUrl: url }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error ?? "Unable to update portrait");
        return;
      }
      setAvatarPickerOpen(false);
      await onRefreshArchive();
    } catch {
      setErrorMsg("Network error updating portrait");
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmFact = async (action: FactConfirmAction) => {
    setErrorMsg(null);
    const res = await submitFactConfirmation(action);
    if (!res.ok) {
      setErrorMsg(res.error ?? "Unable to save fact confirmation");
      return;
    }
    await onRefreshArchive();
  };

  const startEditingUnion = (
    unionId: string,
    currentDate: string | null,
    currentPlace: string | null,
  ) => {
    setEditingUnionId(unionId);
    setUnionDateInput(currentDate ?? "");
    setUnionPlaceInput(currentPlace ?? "");
    setErrorMsg(null);
  };

  const handleSaveUnion = async (e: React.FormEvent, unionId: string) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/relations", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "union",
          unionId,
          startDateText: unionDateInput.trim() || null,
          startPlace: unionPlaceInput.trim() || null,
          confidence: "verified",
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(
          (data as { error?: string }).error ?? "Unable to save marriage",
        );
        return;
      }
      setEditingUnionId(null);
      await onRefreshArchive();
    } catch {
      setErrorMsg("Network error saving marriage");
    } finally {
      setSaving(false);
    }
  };

  const imageArtifacts = personArtifacts.filter((a) => Boolean(a.blobUrl));

  const handleAddEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!evTitle.trim()) return;
    setSaving(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          personId: person.id,
          eventType: evType,
          title: evTitle.trim(),
          year: evYear ? Number.parseInt(evYear, 10) : null,
          dateText: evDateText.trim() || null,
          place: evPlace.trim() || null,
          description: evDescription.trim() || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error ?? "Could not add life event");
        return;
      }
      setEvTitle("");
      setEvYear("");
      setEvDateText("");
      setEvPlace("");
      setEvDescription("");
      setAddingEvent(false);
      await onRefreshArchive();
    } catch {
      setErrorMsg("Network error adding event");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      {/* mobile backdrop prevents background touch-scrolling */}
      <button
        type="button"
        aria-label="Close person details backdrop"
        onClick={onClose}
        className="fixed inset-0 z-40 cursor-default touch-none bg-ink/35 sm:hidden"
      />
      <aside
        aria-label={`Profile for ${formatDisplayName(person)}`}
        className="archival-card fixed inset-x-0 bottom-0 z-50 flex max-h-[88dvh] flex-col overflow-hidden rounded-t-3xl sm:inset-x-auto sm:top-4 sm:right-4 sm:bottom-4 sm:z-40 sm:max-h-none sm:w-[432px] sm:rounded-3xl"
      >
        {/* mobile drag indicator */}
        <div className="mx-auto mt-2.5 h-1 w-10 shrink-0 rounded-full bg-ink/15 sm:hidden" />

        {/* top right close button */}
        <div className="flex shrink-0 items-center justify-end gap-2 px-5 pt-3 sm:pt-4">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close person details"
            className="flex size-8 items-center justify-center rounded-full bg-parchment-200/80 text-ink-muted transition-colors hover:bg-parchment-300 hover:text-ink"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* scrollable body */}
        <div className="min-h-0 flex-1 touch-pan-y overflow-y-auto overscroll-contain px-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:px-6 sm:pb-6">
          {/* portrait & title */}
          <div className="mt-1 flex items-center gap-4">
            <div className="relative shrink-0">
              <div className="flex size-[72px] items-center justify-center overflow-hidden rounded-full bg-parchment-200 font-serif text-2xl text-ink-muted italic">
                {person.avatarUrl ? (
                  <img
                    src={person.avatarUrl}
                    alt={formatDisplayName(person)}
                    className="size-full object-cover"
                  />
                ) : (
                  getInitials(person)
                )}
              </div>
              {(imageArtifacts.length > 0 || Boolean(person.avatarUrl)) && (
                <button
                  type="button"
                  onClick={() => setAvatarPickerOpen((v) => !v)}
                  aria-label="Choose portrait from existing artifacts"
                  title="Pick or remove portrait from existing artifacts"
                  className="-right-0.5 -bottom-0.5 absolute flex size-7 items-center justify-center rounded-full border border-ink/10 bg-white text-ink-muted shadow-sm transition-colors hover:text-ink"
                >
                  <Camera className="size-3.5" />
                </button>
              )}
            </div>

            <div className="min-w-0 flex-1">
              <h2 className="text-balance font-serif text-[28px] text-ink leading-tight">
                {formatFullName(person)}
              </h2>
              {person.maidenName && person.maidenName !== person.lastName && (
                <div className="mt-0.5 text-ink-muted text-xs">
                  née {person.maidenName}
                </div>
              )}
              <p className="mt-1 text-ink-muted text-xs tabular-nums">
                {relInfo.primaryLabel} · {formatLifespan(person)}
              </p>
              {person.occupation && (
                <p className="mt-1 text-ink/75 text-xs leading-snug">
                  {person.occupation}
                </p>
              )}
            </div>
          </div>

          {/* primary action pills (matching image #3) */}
          <div className="mt-5 grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => onShowInTree(person.id)}
              className="flex items-center justify-center gap-2 rounded-full bg-ink px-4 py-2.5 font-medium text-white text-xs transition-colors hover:bg-ink/90"
            >
              <GitBranch className="size-3.5" />
              Show in tree
            </button>
            <button
              type="button"
              onClick={() => (isEditing ? setIsEditing(false) : startEditing())}
              className="flex items-center justify-center gap-2 rounded-full bg-parchment-200 px-4 py-2.5 font-medium text-ink text-xs transition-colors hover:bg-parchment-300"
            >
              <Pencil className="size-3.5" />
              {isEditing ? "Cancel" : "Edit"}
            </button>
          </div>

          {/* quick portrait picker from existing artifacts or upload */}
          {avatarPickerOpen && (
            <div className="mt-3 rounded-2xl border border-ink/10 bg-parchment-100/90 p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-medium text-ink text-xs">
                  Choose portrait from artifacts
                </span>
                <div className="flex items-center gap-3">
                  {person.avatarUrl && (
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => void handleSetAvatarFromUrl(null)}
                      className="font-medium text-[11px] text-rose-700 underline decoration-rose-300 underline-offset-2 hover:text-rose-900 disabled:opacity-50"
                    >
                      Remove portrait
                    </button>
                  )}
                </div>
              </div>
              <div className="no-scrollbar mt-2.5 flex gap-2 overflow-x-auto pb-1">
                {imageArtifacts.map((art) => {
                  const active = person.avatarUrl === art.blobUrl;
                  return (
                    <button
                      key={`pick-${art.id}`}
                      type="button"
                      disabled={saving}
                      onClick={() =>
                        art.blobUrl &&
                        void handleSetAvatarFromUrl(active ? null : art.blobUrl)
                      }
                      title={
                        active
                          ? `Click to remove portrait (${art.title})`
                          : art.title
                      }
                      className={`relative size-14 shrink-0 overflow-hidden rounded-xl border-2 transition-transform hover:scale-105 ${
                        active ? "border-[#4D8059]" : "border-ink/10"
                      }`}
                    >
                      {art.blobUrl && (
                        <img
                          src={art.blobUrl}
                          alt={art.title}
                          className="size-full object-cover"
                        />
                      )}
                      {active && (
                        <span className="absolute right-0.5 bottom-0.5 flex size-4 items-center justify-center rounded-full bg-[#4D8059] text-white">
                          <Check className="size-2.5" />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-amber-900 text-xs">
              {errorMsg}
            </div>
          )}

          {/* inline editor */}
          {isEditing ? (
            <form onSubmit={handleSaveEdit} className="mt-5 space-y-3">
              <div className="grid grid-cols-2 gap-2.5">
                <Field
                  label="First name"
                  value={editFirst}
                  onChange={setEditFirst}
                  required
                />
                <Field
                  label="Middle name"
                  value={editMiddle}
                  onChange={setEditMiddle}
                />
                <Field
                  label="Last name"
                  value={editLast}
                  onChange={setEditLast}
                  required
                />
                <Field
                  label="Maiden name"
                  value={editMaiden}
                  onChange={setEditMaiden}
                />
                <Field
                  label="Birth date"
                  value={editBirthDate}
                  onChange={setEditBirthDate}
                />
                <Field
                  label="Death date"
                  value={editDeathDate}
                  onChange={setEditDeathDate}
                />
              </div>
              <Field
                label="Birth place"
                value={editBirthPlace}
                onChange={setEditBirthPlace}
              />
              <Field
                label="Death place"
                value={editDeathPlace}
                onChange={setEditDeathPlace}
              />
              <Field
                label="Burial cemetery"
                value={editBurialPlace}
                onChange={setEditBurialPlace}
              />
              <Field
                label="Occupation"
                value={editOccupation}
                onChange={setEditOccupation}
              />
              <div>
                <label
                  htmlFor="edit-story"
                  className="mb-1 block font-medium text-[11px] text-ink-muted"
                >
                  Story
                </label>
                <textarea
                  id="edit-story"
                  rows={4}
                  value={editStory}
                  onChange={(e) => setEditStory(e.target.value)}
                  className="w-full rounded-xl border border-ink/12 bg-parchment-100 px-3 py-2 text-ink text-xs outline-none focus:border-ink"
                />
              </div>
              <div>
                <label
                  htmlFor="edit-notes"
                  className="mb-1 block font-medium text-[11px] text-ink-muted"
                >
                  Research notes
                </label>
                <textarea
                  id="edit-notes"
                  rows={2}
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  className="w-full rounded-xl border border-ink/12 bg-parchment-100 px-3 py-2 text-ink text-xs outline-none focus:border-ink"
                />
              </div>
              <button
                type="submit"
                disabled={saving}
                className="flex w-full items-center justify-center gap-1.5 rounded-full bg-ink px-4 py-2.5 font-medium text-white text-xs disabled:opacity-50"
              >
                <Check className="size-3.5" />
                {saving ? "Saving..." : "Save to database"}
              </button>
            </form>
          ) : (
            <>
              {/* segmented tab bar */}
              <div className="mt-5 grid grid-cols-4 gap-1 rounded-full bg-parchment-200/80 p-1">
                {(
                  [
                    ["story", "Story"],
                    ["family", "Family"],
                    ["sources", `Sources`],
                    ["notes", "Notes"],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setTab(key)}
                    className={`rounded-full px-2 py-1.5 font-medium text-xs transition-colors ${
                      tab === key
                        ? "bg-white text-ink shadow-sm"
                        : "text-ink-muted hover:text-ink"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {/* STORY TAB */}
              {tab === "story" && (
                <div className="mt-5 space-y-6">
                  {/* clean borderless heritage strip for anyone with parents in the tree */}
                  {heritage && heritage.entries.length > 0 && (
                    <div className="border-ink/8 border-b pb-4">
                      <div className="flex items-center gap-1.5">
                        <span className="font-medium text-ink text-xs">
                          Heritage
                        </span>
                        <span className="group relative inline-flex items-center">
                          <button
                            type="button"
                            aria-label="How heritage is calculated"
                            className="inline-flex size-4 items-center justify-center rounded-full text-ink-subtle transition-colors hover:text-ink focus:text-ink focus:outline-none"
                          >
                            <Info className="size-3" />
                          </button>
                          <span
                            role="tooltip"
                            className="-translate-x-1/2 pointer-events-none absolute bottom-full left-1/2 z-30 mb-1.5 w-60 rounded-xl bg-ink px-3 py-2 text-[11px] text-parchment-50 leading-snug opacity-0 shadow-lg transition-opacity group-focus-within:opacity-100 group-hover:opacity-100"
                          >
                            Estimated from documented ancestors&apos; birth
                            countries by halving each parent&apos;s share per
                            generation (exact 1/2<sup>n</sup> shares, not DNA
                            testing).
                          </span>
                        </span>
                      </div>
                      <div
                        className="mt-2 flex h-1.5 w-full overflow-hidden rounded-full bg-parchment-200"
                        role="img"
                        aria-label={`Heritage for ${formatDisplayName(person)}`}
                      >
                        {heritage.entries.map((entry) => (
                          <div
                            key={entry.code}
                            style={{
                              width: `${entry.percentage}%`,
                              backgroundColor: entry.color,
                            }}
                            title={`${entry.label}: ${formatHeritagePercent(entry.percentage)}`}
                            className="h-full border-white/60 border-r last:border-r-0"
                          />
                        ))}
                      </div>
                      <div className="mt-2.5 flex flex-wrap gap-x-3.5 gap-y-1.5 text-ink-muted text-xs tabular-nums">
                        {heritage.entries.slice(0, 5).map((entry) => (
                          <span
                            key={entry.code}
                            className="inline-flex items-center gap-1.5"
                          >
                            <CountryFlag code={entry.code} size={11} />
                            <span className="text-ink">{entry.shortLabel}</span>
                            <span>
                              {formatHeritagePercent(entry.percentage)}
                            </span>
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* clean borderless military service strip matching Heritage */}
                  {militaryProfile && (
                    <div className="border-ink/8 border-b pb-4">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-medium text-ink text-xs">
                          Military service
                        </span>
                        {militaryProfile.years && (
                          <span className="font-mono text-[11px] text-ink-muted tabular-nums">
                            {militaryProfile.years}
                          </span>
                        )}
                      </div>
                      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-ink-muted text-xs">
                        <span className="inline-flex items-center gap-1.5 text-ink">
                          <MilitaryBadge
                            branch={militaryProfile.branchCode}
                            size={11}
                          />
                          <span>{militaryProfile.branchLabel}</span>
                        </span>
                        {militaryProfile.conflict && (
                          <span>{militaryProfile.conflict}</span>
                        )}
                        {militaryProfile.rank && (
                          <span className="text-ink/85">
                            {militaryProfile.rank}
                          </span>
                        )}
                        {militaryProfile.unit && (
                          <span>{militaryProfile.unit}</span>
                        )}
                      </div>
                    </div>
                  )}

                  {/* narrative biography */}
                  {person.story ? (
                    <StoryText
                      story={person.story}
                      currentPerson={person}
                      index={index}
                      onSelectPerson={onSelectPerson}
                    />
                  ) : (
                    <p className="text-ink-muted text-sm italic">
                      No narrative biography recorded yet. Click Edit to add
                      family memories or historical details.
                    </p>
                  )}

                  {/* artifacts strip */}
                  {personArtifacts.length > 0 && (
                    <div>
                      <div className="mb-2.5 flex items-baseline justify-between">
                        <h3 className="font-serif text-ink text-lg">
                          Artifacts
                        </h3>
                        <span className="text-ink-muted text-xs tabular-nums">
                          {personArtifacts.length}{" "}
                          {personArtifacts.length === 1 ? "item" : "items"}
                        </span>
                      </div>
                      <div className="no-scrollbar flex gap-2.5 overflow-x-auto pb-1">
                        {personArtifacts.map((art) => {
                          const isAvatar =
                            Boolean(art.blobUrl) &&
                            person.avatarUrl === art.blobUrl;
                          return (
                            <div
                              key={art.id}
                              className="group relative h-24 w-24 shrink-0 overflow-hidden rounded-xl border border-ink/10 bg-[#F7F2E4]"
                            >
                              <button
                                type="button"
                                onClick={() => onSelectArtifact(art)}
                                className="size-full text-left transition-transform hover:scale-[1.02]"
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
                                    <span className="line-clamp-3 font-serif text-[10px] text-ink leading-tight">
                                      {art.title}
                                    </span>
                                  </div>
                                )}
                              </button>
                              {art.blobUrl && (
                                <button
                                  type="button"
                                  disabled={saving}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    if (art.blobUrl) {
                                      void handleSetAvatarFromUrl(
                                        isAvatar ? null : art.blobUrl,
                                      );
                                    }
                                  }}
                                  title={
                                    isAvatar
                                      ? "Click to remove profile portrait"
                                      : "Use as profile portrait"
                                  }
                                  className={`absolute inset-x-1 bottom-1 flex items-center justify-center gap-1 rounded-lg px-1.5 py-0.5 font-medium text-[9.5px] backdrop-blur-sm transition-all ${
                                    isAvatar
                                      ? "bg-[#4D8059]/90 text-white opacity-100 hover:bg-rose-700/90"
                                      : "bg-ink/75 text-white opacity-0 focus:opacity-100 group-hover:opacity-100"
                                  }`}
                                >
                                  {isAvatar ? (
                                    <>
                                      <Check className="size-2.5" />
                                      <span>Portrait</span>
                                    </>
                                  ) : (
                                    <span>Use portrait</span>
                                  )}
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* life events */}
                  <div>
                    <div className="mb-3 flex items-center justify-between">
                      <h3 className="font-serif text-ink text-lg">
                        Life events
                      </h3>
                      <button
                        type="button"
                        onClick={() => setAddingEvent((v) => !v)}
                        aria-label="Add life event"
                        className="flex size-7 items-center justify-center rounded-full border border-ink/10 text-ink-muted transition-colors hover:bg-parchment-200 hover:text-ink"
                      >
                        <Plus className="size-3.5" />
                      </button>
                    </div>

                    {addingEvent && (
                      <form
                        onSubmit={handleAddEvent}
                        className="mb-4 space-y-2 rounded-2xl border border-ink/10 bg-parchment-100 p-3.5"
                      >
                        <div className="grid grid-cols-2 gap-2">
                          <select
                            value={evType}
                            onChange={(e) => setEvType(e.target.value)}
                            className="rounded-lg border border-ink/12 bg-white px-2.5 py-1.5 text-ink text-xs"
                          >
                            <option value="milestone">Milestone</option>
                            <option value="residence">Residence</option>
                            <option value="immigration">Immigration</option>
                            <option value="military">Military</option>
                            <option value="education">Education</option>
                            <option value="occupation">Occupation</option>
                            <option value="census">Census</option>
                            <option value="marriage">Marriage</option>
                          </select>
                          <input
                            type="number"
                            placeholder="Year (e.g. 1918)"
                            value={evYear}
                            onChange={(e) => setEvYear(e.target.value)}
                            className="rounded-lg border border-ink/12 bg-white px-2.5 py-1.5 text-ink text-xs"
                          />
                        </div>
                        <input
                          type="text"
                          required
                          placeholder="Event title"
                          value={evTitle}
                          onChange={(e) => setEvTitle(e.target.value)}
                          className="w-full rounded-lg border border-ink/12 bg-white px-2.5 py-1.5 text-ink text-xs"
                        />
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            type="text"
                            placeholder="Exact date text"
                            value={evDateText}
                            onChange={(e) => setEvDateText(e.target.value)}
                            className="rounded-lg border border-ink/12 bg-white px-2.5 py-1.5 text-ink text-xs"
                          />
                          <input
                            type="text"
                            placeholder="Place"
                            value={evPlace}
                            onChange={(e) => setEvPlace(e.target.value)}
                            className="rounded-lg border border-ink/12 bg-white px-2.5 py-1.5 text-ink text-xs"
                          />
                        </div>
                        <textarea
                          rows={2}
                          placeholder="Details or context"
                          value={evDescription}
                          onChange={(e) => setEvDescription(e.target.value)}
                          className="w-full rounded-lg border border-ink/12 bg-white px-2.5 py-1.5 text-ink text-xs"
                        />
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setAddingEvent(false)}
                            className="rounded-full px-3 py-1 text-ink-muted text-xs hover:text-ink"
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            disabled={saving}
                            className="rounded-full bg-ink px-3.5 py-1 font-medium text-white text-xs"
                          >
                            Save event
                          </button>
                        </div>
                      </form>
                    )}

                    <div className="space-y-3 border-ink/10 border-l pl-4">
                      {personEvents.map((ev) => {
                        const evStatus: FactStatus | null = verification
                          ? ev.id === "synthetic-birth"
                            ? (verification.items.find((i) => i.id === "birth")
                                ?.status ?? null)
                            : ev.id === "synthetic-death"
                              ? (verification.items.find(
                                  (i) => i.id === "death",
                                )?.status ?? null)
                              : ev.id.startsWith("union-")
                                ? (verification.items.find(
                                    (i) => i.id === ev.id,
                                  )?.status ?? null)
                                : null
                          : null;

                        const unionMatch = ev.id.startsWith("union-")
                          ? spouses.find((s) => `union-${s.union.id}` === ev.id)
                          : undefined;
                        const isEditingThisUnion =
                          Boolean(unionMatch) &&
                          editingUnionId === unionMatch?.union.id;

                        return (
                          <div key={ev.id} className="relative">
                            {evStatus ? (
                              <span className="-left-[21px] absolute top-1.5 flex items-center justify-center bg-white">
                                <VerificationDot status={evStatus} size="xs" />
                              </span>
                            ) : (
                              <span className="-left-[21px] absolute top-1.5 size-2 rounded-full border border-ink/30 bg-white" />
                            )}
                            <div className="flex items-center justify-between gap-2">
                              {ev.linkedPerson && ev.titlePrefix ? (
                                <span className="flex flex-wrap items-center gap-1 font-medium text-ink text-xs">
                                  <span>{ev.titlePrefix}</span>
                                  <PersonPill
                                    personId={ev.linkedPerson.id}
                                    person={ev.linkedPerson}
                                    size="sm"
                                    onSelectPerson={onSelectPerson}
                                  />
                                </span>
                              ) : (
                                <span className="inline-flex flex-wrap items-center gap-1.5 font-medium text-ink text-xs">
                                  {ev.eventType === "military" && (
                                    <MilitaryBadge
                                      branch={inferEventMilitaryBranch(
                                        ev.title,
                                        ev.description,
                                        militaryProfile?.branchCode,
                                      )}
                                      size={11}
                                    />
                                  )}
                                  <span>{ev.title}</span>
                                </span>
                              )}
                              {unionMatch && !isEditingThisUnion && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    startEditingUnion(
                                      unionMatch.union.id,
                                      unionMatch.union.startDateText,
                                      unionMatch.union.startPlace,
                                    )
                                  }
                                  className="shrink-0 font-medium text-[11px] text-ink-muted underline decoration-ink/25 underline-offset-2 transition-colors hover:text-ink hover:decoration-ink"
                                >
                                  {unionMatch.union.startDateText
                                    ? "Edit"
                                    : "Add date"}
                                </button>
                              )}
                            </div>
                            {isEditingThisUnion && unionMatch ? (
                              <form
                                onSubmit={(e) =>
                                  void handleSaveUnion(e, unionMatch.union.id)
                                }
                                className="mt-2 space-y-2 rounded-2xl border border-ink/10 bg-parchment-100 p-3"
                              >
                                <input
                                  type="text"
                                  value={unionDateInput}
                                  onChange={(e) =>
                                    setUnionDateInput(e.target.value)
                                  }
                                  placeholder="Wedding date (e.g. August 16, 2025)"
                                  className="w-full rounded-lg border border-ink/12 bg-white px-2.5 py-1.5 text-ink text-xs outline-none focus:border-ink/40"
                                />
                                <input
                                  type="text"
                                  value={unionPlaceInput}
                                  onChange={(e) =>
                                    setUnionPlaceInput(e.target.value)
                                  }
                                  placeholder="Wedding place (City, State)"
                                  className="w-full rounded-lg border border-ink/12 bg-white px-2.5 py-1.5 text-ink text-xs outline-none focus:border-ink/40"
                                />
                                <div className="flex items-center justify-end gap-2">
                                  <button
                                    type="button"
                                    onClick={() => setEditingUnionId(null)}
                                    className="rounded-full px-2.5 py-1 text-ink-muted text-xs hover:text-ink"
                                  >
                                    Cancel
                                  </button>
                                  <button
                                    type="submit"
                                    disabled={saving}
                                    className="inline-flex items-center gap-1 rounded-full bg-[#4D8059] px-3 py-1 font-medium text-white text-xs hover:bg-[#3f6b49] disabled:opacity-50"
                                  >
                                    <Check className="size-3" />
                                    <span>
                                      {saving ? "Saving…" : "Save & Verify"}
                                    </span>
                                  </button>
                                </div>
                              </form>
                            ) : (
                              <>
                                <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-ink-muted tabular-nums">
                                  {ev.dateText && <span>{ev.dateText}</span>}
                                  {ev.dateText && ev.place && (
                                    <span className="text-ink-subtle">·</span>
                                  )}
                                  {ev.place && (
                                    <span className="inline-flex items-center gap-1.5">
                                      <CountryFlag
                                        code={inferCountryCode(
                                          ev.place,
                                          ev.countryFallback,
                                        )}
                                        size={10}
                                      />
                                      {formatShortPlace(ev.place)}
                                    </span>
                                  )}
                                </div>
                                {ev.burialText && (
                                  <div className="mt-1 text-[11px] text-ink-muted leading-snug">
                                    <span className="text-ink-subtle">
                                      Buried:{" "}
                                    </span>
                                    <span>{ev.burialText}</span>
                                  </div>
                                )}
                                {ev.description &&
                                  (() => {
                                    const { prose, citations } =
                                      classifyEventNote(ev.description);
                                    if (!prose && citations.length === 0) {
                                      return null;
                                    }
                                    if (!prose) {
                                      return (
                                        <div className="mt-1 font-mono text-[10px] text-ink-subtle leading-snug">
                                          {citations.join(" · ")}
                                        </div>
                                      );
                                    }
                                    return (
                                      <div className="mt-2 rounded-xl border border-ink/8 bg-parchment-100/60 px-3 py-2">
                                        <StoryText
                                          story={prose}
                                          currentPerson={person}
                                          index={index}
                                          onSelectPerson={onSelectPerson}
                                          className="space-y-1.5"
                                          paragraphClassName="text-pretty text-ink/80 text-xs leading-relaxed"
                                        />
                                        {citations.length > 0 && (
                                          <div className="mt-1.5 border-ink/8 border-t pt-1 font-mono text-[10px] text-ink-subtle leading-snug">
                                            {citations.join(" · ")}
                                          </div>
                                        )}
                                      </div>
                                    );
                                  })()}
                                {ev.artifacts.length > 0 && (
                                  <div className="mt-2 flex flex-wrap gap-1.5">
                                    {ev.artifacts.map((art) => (
                                      <button
                                        key={art.id}
                                        type="button"
                                        onClick={() => onSelectArtifact(art)}
                                        className="group flex max-w-full items-center gap-2 rounded-lg border border-ink/10 bg-white py-1 pr-2.5 pl-1 text-left transition-colors hover:border-ink/25 hover:bg-parchment-100/70"
                                      >
                                        <div className="flex size-7 shrink-0 items-center justify-center overflow-hidden rounded bg-parchment-200 text-ink-muted">
                                          {art.blobUrl ? (
                                            <img
                                              src={art.blobUrl}
                                              alt={art.title}
                                              className="size-full object-cover"
                                            />
                                          ) : (
                                            <BookOpen className="size-3.5" />
                                          )}
                                        </div>
                                        <span className="truncate font-medium text-[11px] text-ink/85 group-hover:text-ink">
                                          {art.title}
                                        </span>
                                        <ChevronRight className="size-3 shrink-0 text-ink-subtle transition-transform group-hover:translate-x-0.5 group-hover:text-ink" />
                                      </button>
                                    ))}
                                  </div>
                                )}
                              </>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* FAMILY TAB */}
              {tab === "family" && (
                <div className="mt-5 space-y-5">
                  <FamilySection
                    title="Parents"
                    people={parents}
                    emptyText="No parents recorded yet."
                    onSelect={onSelectPerson}
                    statusFor={(p) =>
                      getVerificationTier(
                        p,
                        getParentChildConfidence(index, p.id, person.id),
                      )
                    }
                    badgeFor={(p) => {
                      const rel = getParentChildType(index, p.id, person.id);
                      if (rel === "step") {
                        return p.sex === "Male"
                          ? "Step-father"
                          : p.sex === "Female"
                            ? "Step-mother"
                            : "Step-parent";
                      }
                      if (rel === "adopted") return "Adoptive";
                      return null;
                    }}
                  />
                  {spouses.length > 0 && (
                    <div>
                      <h4 className="mb-2 font-medium text-ink-muted text-xs uppercase">
                        Spouses &amp; Unions ({spouses.length})
                      </h4>
                      <div className="space-y-1.5">
                        {spouses.map(({ union, spouse }) => {
                          const unionFact = verification?.items.find(
                            (i) => i.id === `union-${union.id}`,
                          );
                          return (
                            <button
                              key={union.id}
                              type="button"
                              onClick={() => onSelectPerson(spouse.id)}
                              className="flex w-full items-center justify-between gap-2 rounded-2xl border border-ink/8 bg-parchment-100 p-2.5 text-left transition-colors hover:bg-parchment-200"
                            >
                              <div className="flex min-w-0 items-center gap-2.5">
                                <div className="flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white font-serif text-ink-muted text-xs italic">
                                  {spouse.avatarUrl ? (
                                    <img
                                      src={spouse.avatarUrl}
                                      alt={formatDisplayName(spouse)}
                                      className="size-full object-cover"
                                    />
                                  ) : (
                                    getInitials(spouse)
                                  )}
                                </div>
                                <div className="min-w-0">
                                  <div className="flex items-center gap-1.5">
                                    <span className="truncate font-serif text-ink text-sm">
                                      {formatDisplayName(spouse)}
                                    </span>
                                    {unionFact && (
                                      <VerificationDot
                                        status={unionFact.status}
                                        size="xs"
                                        title={unionFact.reason}
                                      />
                                    )}
                                  </div>
                                  <div className="text-[11px] text-ink-muted tabular-nums">
                                    {formatLifespan(spouse)}
                                    {" · "}
                                    {union.status === "unmarried"
                                      ? "Never married · co-parents"
                                      : union.status === "divorced"
                                        ? `m. ${union.startDateText ?? ""} · div. ${union.endDateText ?? ""}`
                                        : union.startDateText
                                          ? `m. ${union.startDateText}`
                                          : "Married (date missing)"}
                                    {union.startPlace ? (
                                      <span className="ml-1 inline-flex items-center gap-1 align-baseline">
                                        {"· "}
                                        <CountryFlag
                                          code={inferCountryCode(
                                            union.startPlace,
                                          )}
                                          size={9}
                                        />
                                        <span>{union.startPlace}</span>
                                      </span>
                                    ) : null}
                                  </div>
                                </div>
                              </div>
                              <ChevronRight className="size-4 shrink-0 text-ink-muted" />
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                  <FamilySection
                    title="Siblings"
                    people={siblings}
                    emptyText="No siblings recorded."
                    onSelect={onSelectPerson}
                    statusFor={(p) => getVerificationTier(p)}
                    badgeFor={(p) => siblingLabelById.get(p.id) ?? null}
                  />
                  <FamilySection
                    title="Children"
                    people={children}
                    emptyText="No children recorded."
                    onSelect={onSelectPerson}
                    statusFor={(p) =>
                      getVerificationTier(
                        p,
                        getParentChildConfidence(index, person.id, p.id),
                      )
                    }
                    badgeFor={(p) => {
                      const rel = getParentChildType(index, person.id, p.id);
                      if (rel === "step") {
                        return p.sex === "Male"
                          ? "Step-son"
                          : p.sex === "Female"
                            ? "Step-daughter"
                            : "Step-child";
                      }
                      if (rel === "adopted") return "Adopted";
                      return null;
                    }}
                  />

                  {/* family paths to root person */}
                  {relInfo.paths.length > 0 && rootPerson && (
                    <div className="border-ink/8 border-t pt-4">
                      <button
                        type="button"
                        onClick={() => setPathsExpanded((v) => !v)}
                        className="flex w-full items-center justify-between rounded-2xl bg-parchment-200/70 px-4 py-3 text-left font-medium text-ink text-xs transition-colors hover:bg-parchment-200"
                      >
                        <span className="inline-flex items-center gap-2">
                          <GitBranch className="size-3.5 text-ink-muted" />
                          {relInfo.paths.length === 1
                            ? `1 family path to ${rootPerson.firstName}`
                            : `${relInfo.paths.length} family paths to ${rootPerson.firstName}`}
                        </span>
                        <ChevronRight
                          className={`size-4 text-ink-muted transition-transform ${
                            pathsExpanded ? "rotate-90" : ""
                          }`}
                        />
                      </button>

                      {pathsExpanded && (
                        <div className="mt-2 space-y-2 rounded-2xl border border-ink/8 bg-parchment-100 p-3">
                          {relInfo.paths.map((fp, i) => (
                            <div
                              key={fp.personIds.join("-")}
                              className="text-xs"
                            >
                              <div className="mb-1 font-medium text-[11px] text-ink-muted">
                                Path {i + 1} · {fp.label}
                              </div>
                              <div className="flex flex-wrap items-center gap-1">
                                {fp.personIds.map((pid, idx) => {
                                  const node = index.byId.get(pid);
                                  if (!node) return null;
                                  return (
                                    <span
                                      key={`${fp.personIds.join("-")}-${pid}`}
                                      className="inline-flex items-center gap-1"
                                    >
                                      <PersonPill
                                        personId={pid}
                                        person={node}
                                        size="sm"
                                        onSelectPerson={onSelectPerson}
                                      />
                                      {idx < fp.personIds.length - 1 && (
                                        <span className="text-ink-subtle">
                                          →
                                        </span>
                                      )}
                                    </span>
                                  );
                                })}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* SOURCES TAB */}
              {tab === "sources" && (
                <div className="mt-5 space-y-3">
                  {personSources.length === 0 ? (
                    <p className="text-ink-muted text-sm">
                      Documented via family tree records. Attach primary sources
                      as research expands.
                    </p>
                  ) : (
                    personSources.map((src) => (
                      <div
                        key={src.id}
                        className="rounded-2xl border border-ink/8 bg-parchment-100 p-3.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="font-medium text-ink text-xs">
                            {src.title}
                          </div>
                          <BookOpen className="size-3.5 shrink-0 text-ink-muted" />
                        </div>
                        {src.repository && (
                          <div className="mt-1 font-medium text-[11px] text-ink-muted">
                            {src.repository}
                          </div>
                        )}
                        {src.citation && (
                          <p className="mt-1.5 text-pretty text-ink/80 text-xs leading-relaxed">
                            {src.citation}
                          </p>
                        )}
                        {src.url && (
                          <a
                            href={src.url}
                            target="_blank"
                            rel="noreferrer"
                            className="mt-2 inline-flex items-center gap-1 font-medium text-ink text-xs underline decoration-ink/30 underline-offset-4 hover:decoration-ink"
                          >
                            View primary source
                            <ExternalLink className="size-3" />
                          </a>
                        )}
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* NOTES TAB */}
              {tab === "notes" && (
                <div className="mt-5 space-y-4">
                  {verification && (
                    <VerificationBreakdown
                      key={person.id}
                      summary={verification}
                      onSelectPerson={onSelectPerson}
                      onConfirmFact={handleConfirmFact}
                    />
                  )}
                  {person.notes ? (
                    <div className="text-pretty rounded-2xl border border-ink/8 bg-parchment-100 p-4 text-ink/90 text-sm leading-relaxed">
                      {person.notes}
                    </div>
                  ) : (
                    <p className="text-ink-muted text-sm">
                      No open discrepancies or research notes for{" "}
                      {person.firstName}.
                    </p>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </aside>
    </>
  );
}

function FamilySection({
  title,
  people,
  emptyText,
  onSelect,
  statusFor,
  badgeFor,
}: {
  title: string;
  people: Person[];
  emptyText: string;
  onSelect: (id: string) => void;
  statusFor?: (person: Person) => FactStatus;
  badgeFor?: (person: Person) => string | null;
}) {
  return (
    <div>
      <h4 className="mb-2 font-medium text-ink-muted text-xs uppercase">
        {title} ({people.length})
      </h4>
      {people.length === 0 ? (
        <p className="text-ink-subtle text-xs">{emptyText}</p>
      ) : (
        <div className="space-y-1.5">
          {people.map((p) => {
            const st = statusFor ? statusFor(p) : null;
            const badge = badgeFor ? badgeFor(p) : null;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => onSelect(p.id)}
                className="flex w-full items-center justify-between rounded-2xl border border-ink/8 bg-parchment-100 p-2.5 text-left transition-colors hover:bg-parchment-200"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <div className="flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white font-serif text-ink-muted text-xs italic">
                    {p.avatarUrl ? (
                      <img
                        src={p.avatarUrl}
                        alt={formatDisplayName(p)}
                        className="size-full object-cover"
                      />
                    ) : (
                      getInitials(p)
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate font-serif text-ink text-sm">
                        {formatDisplayName(p)}
                      </span>
                      {st && <VerificationDot status={st} size="xs" />}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-1.5 text-[11px] text-ink-muted tabular-nums">
                      <span>{formatLifespan(p)}</span>
                      {badge && (
                        <span className="rounded-full bg-white px-1.5 py-0.25 font-medium text-[10px] text-ink-muted ring-1 ring-ink/10">
                          {badge}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <ChevronRight className="size-4 shrink-0 text-ink-muted" />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  required,
}: {
  label: string;
  value: string;
  onChange: (val: string) => void;
  required?: boolean;
}) {
  const id = `field-${label.toLowerCase().replace(/\s+/g, "-")}`;
  return (
    <div>
      <label
        htmlFor={id}
        className="mb-1 block font-medium text-[11px] text-ink-muted"
      >
        {label}
      </label>
      <input
        id={id}
        type="text"
        required={required}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-xl border border-ink/12 bg-parchment-100 px-3 py-1.5 text-ink text-xs outline-none focus:border-ink"
      />
    </div>
  );
}
