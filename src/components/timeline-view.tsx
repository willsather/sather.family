"use client";

import { useMemo, useState } from "react";

import { formatShortPlace, inferCountryCode } from "@/lib/countries";
import { classifyEventNote, resolveCitationUrl } from "@/lib/event-artifacts";
import { formatDisplayName } from "@/lib/genealogy";
import { inferEventMilitaryBranch } from "@/lib/military";
import type { FamilyArchive, Person } from "@/lib/types";

import { CountryFlag } from "./country-flag";
import { MilitaryBadge } from "./military-badge";

interface TimelineViewProps {
  archive: FamilyArchive;
  peopleById: Map<string, Person>;
  onSelectPerson: (personId: string) => void;
}

interface TimelineEntry {
  id: string;
  year: number;
  dateText: string;
  title: string;
  place: string | null;
  description: string | null;
  eventType: string;
  familySide: string;
  person: Person;
}

const BRANCH_FILTERS = [
  { id: "all", label: "All branches" },
  { id: "sather", label: "Sather & Garden" },
  { id: "juve", label: "Juve & Morken" },
  { id: "sparks", label: "Sparks & Wester" },
  { id: "koopman", label: "Koopman & Jasper" },
  { id: "rutar", label: "Rutar & Panichi" },
];

function getEra(year: number): { id: string; title: string; range: string } {
  if (year < 1800) {
    return {
      id: "era-1700s",
      title: "Colonial & Revolutionary Era",
      range: "1680 – 1799",
    };
  }
  if (year < 1850) {
    return {
      id: "era-1800s",
      title: "European Parishes & American Frontier",
      range: "1800 – 1849",
    };
  }
  if (year < 1900) {
    return {
      id: "era-1850s",
      title: "Transatlantic Immigration & Prairie Homesteads",
      range: "1850 – 1899",
    };
  }
  if (year < 1950) {
    return {
      id: "era-1900s",
      title: "World Wars, Farms & Rockwall Clinic",
      range: "1900 – 1949",
    };
  }
  if (year < 1995) {
    return {
      id: "era-1950s",
      title: "Postwar Generations & Century Farm",
      range: "1950 – 1994",
    };
  }
  return {
    id: "era-modern",
    title: "Modern Era",
    range: "1995 – Present",
  };
}

export function TimelineView({
  archive,
  peopleById,
  onSelectPerson,
}: TimelineViewProps) {
  const [branch, setBranch] = useState("all");
  const [includeVitals, setIncludeVitals] = useState(false);

  const sourcesByPerson = useMemo(() => {
    const map = new Map<string, FamilyArchive["sources"]>();
    for (const s of archive.sources) {
      if (!s.personId) continue;
      const arr = map.get(s.personId) ?? [];
      arr.push(s);
      map.set(s.personId, arr);
    }
    return map;
  }, [archive.sources]);

  const entries = useMemo<TimelineEntry[]>(() => {
    const items: TimelineEntry[] = [];

    for (const ev of archive.lifeEvents) {
      const person = peopleById.get(ev.personId);
      if (!person || !ev.year) continue;
      if (
        !includeVitals &&
        (ev.eventType === "birth" || ev.eventType === "death")
      ) {
        continue;
      }
      items.push({
        id: ev.id,
        year: ev.year,
        dateText: ev.dateText ?? String(ev.year),
        title: ev.title,
        place: ev.place,
        description: ev.description,
        eventType: ev.eventType,
        familySide: person.familySide,
        person,
      });
    }

    if (includeVitals) {
      const eventKeys = new Set(
        items.map((i) => `${i.person.id}-${i.eventType}-${i.year}`),
      );
      for (const p of archive.people) {
        if (!p.story) continue;
        if (p.birthYear && !eventKeys.has(`${p.id}-birth-${p.birthYear}`)) {
          items.push({
            id: `birth-${p.id}`,
            year: p.birthYear,
            dateText: p.birthDateText ?? String(p.birthYear),
            title: `Birth of ${formatDisplayName(p)}`,
            place: p.birthPlace,
            description: null,
            eventType: "birth",
            familySide: p.familySide,
            person: p,
          });
        }
        if (p.deathYear && !eventKeys.has(`${p.id}-death-${p.deathYear}`)) {
          items.push({
            id: `death-${p.id}`,
            year: p.deathYear,
            dateText: p.deathDateText ?? String(p.deathYear),
            title: `Death of ${formatDisplayName(p)}`,
            place: p.deathPlace ?? p.burialPlace,
            description: null,
            eventType: "death",
            familySide: p.familySide,
            person: p,
          });
        }
      }
    }

    return items
      .filter(
        (item) =>
          branch === "all" ||
          item.familySide === branch ||
          item.familySide === "shared",
      )
      .sort((a, b) => a.year - b.year);
  }, [archive, peopleById, branch, includeVitals]);

  const groupedByEra = useMemo(() => {
    const map = new Map<
      string,
      {
        meta: { id: string; title: string; range: string };
        items: TimelineEntry[];
      }
    >();
    for (const entry of entries) {
      const meta = getEra(entry.year);
      const bucket = map.get(meta.id) ?? { meta, items: [] };
      bucket.items.push(entry);
      map.set(meta.id, bucket);
    }
    return Array.from(map.values());
  }, [entries]);

  return (
    <div className="h-full w-full overflow-y-auto bg-parchment-100 px-4 pt-24 pb-28 sm:px-8">
      <div className="mx-auto max-w-4xl">
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-balance font-serif text-3xl text-ink">
              Timeline
            </h1>
            <p className="mt-1 text-ink-muted text-sm">
              {includeVitals
                ? "Curated milestones alongside documented births and deaths."
                : "Major turning points across immigrations, wars, homesteads, clinics, and marriages."}
            </p>
          </div>
          <span className="text-ink-muted text-xs tabular-nums">
            {entries.length} {entries.length === 1 ? "event" : "events"}
          </span>
        </div>

        {/* branch filters + vitals toggle */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
            {BRANCH_FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setBranch(f.id)}
                className={`shrink-0 rounded-full px-3.5 py-1.5 font-medium text-xs transition-colors ${
                  branch === f.id
                    ? "bg-ink text-white"
                    : "border border-ink/10 bg-white text-ink-muted hover:text-ink"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setIncludeVitals((v) => !v)}
            aria-pressed={includeVitals}
            className={`inline-flex shrink-0 items-center gap-2 rounded-full px-3.5 py-1.5 font-medium text-xs transition-colors ${
              includeVitals
                ? "border border-ink/20 bg-parchment-200 text-ink"
                : "border border-ink/10 bg-white text-ink-muted hover:text-ink"
            }`}
          >
            <span
              className={`size-2 rounded-full ${
                includeVitals ? "bg-[#4D8059]" : "bg-ink/20"
              }`}
            />
            Include births &amp; deaths
          </button>
        </div>

        {/* era quick-jump pills */}
        {groupedByEra.length > 1 && (
          <div className="no-scrollbar mb-8 flex gap-2 overflow-x-auto border-ink/8 border-b pb-3">
            {groupedByEra.map(({ meta, items }) => (
              <a
                key={`jump-${meta.id}`}
                href={`#${meta.id}`}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-parchment-200/70 px-3 py-1 font-mono text-[11px] text-ink-muted tabular-nums transition-colors hover:bg-parchment-200 hover:text-ink"
              >
                <span>{meta.range}</span>
                <span className="text-ink-subtle">({items.length})</span>
              </a>
            ))}
          </div>
        )}

        <div className="space-y-12">
          {groupedByEra.map(({ meta, items }) => (
            <section
              key={meta.id}
              id={meta.id}
              aria-labelledby={`${meta.id}-title`}
              className="scroll-mt-24"
            >
              <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2 border-ink/12 border-b pb-2.5">
                <h2
                  id={`${meta.id}-title`}
                  className="font-serif text-2xl text-ink"
                >
                  {meta.title}
                </h2>
                <span className="font-mono text-ink-muted text-xs tabular-nums">
                  {meta.range} · {items.length}{" "}
                  {items.length === 1 ? "event" : "events"}
                </span>
              </div>

              <div className="space-y-3 border-ink/12 border-l pl-6">
                {items.map((item) => {
                  const shortPlace = formatShortPlace(item.place);
                  const noteParts = item.description
                    ? classifyEventNote(item.description)
                    : null;
                  const personSources =
                    sourcesByPerson.get(item.person.id) ?? [];
                  return (
                    <div
                      key={item.id}
                      className="group relative rounded-2xl border border-ink/8 bg-white p-4 text-left shadow-sm transition-colors hover:border-ink/25"
                    >
                      <span className="-left-[29px] absolute top-5 size-2.5 rounded-full border-2 border-parchment-100 bg-ink/40 transition-colors group-hover:bg-ink" />
                      <button
                        type="button"
                        onClick={() => onSelectPerson(item.person.id)}
                        className="block w-full text-left"
                      >
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <span className="font-medium font-mono text-ink-muted text-xs tabular-nums">
                            {item.dateText}
                          </span>
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-parchment-200 px-2.5 py-0.5 font-medium text-[10px] text-ink-muted capitalize">
                            {item.eventType === "military" && (
                              <MilitaryBadge
                                branch={inferEventMilitaryBranch(
                                  item.title,
                                  item.description,
                                )}
                                size={9}
                              />
                            )}
                            {item.eventType}
                          </span>
                        </div>
                        <h3 className="mt-1 font-serif text-ink text-lg">
                          {item.title}
                        </h3>
                        <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-ink-muted text-xs">
                          <span className="font-medium text-ink/80">
                            {formatDisplayName(item.person)}
                          </span>
                          {shortPlace && (
                            <span className="inline-flex items-center gap-1.5">
                              <CountryFlag
                                code={inferCountryCode(
                                  item.place,
                                  item.eventType === "birth"
                                    ? item.person.birthCountry
                                    : undefined,
                                )}
                                size={10}
                              />
                              {shortPlace}
                            </span>
                          )}
                        </div>
                        {noteParts?.prose && (
                          <p className="mt-2 text-pretty text-ink/75 text-xs leading-relaxed">
                            {noteParts.prose}
                          </p>
                        )}
                      </button>
                      {noteParts && noteParts.citations.length > 0 && (
                        <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[10.5px] text-ink-subtle">
                          {noteParts.citations.map((cite) => {
                            const href = resolveCitationUrl(
                              cite,
                              personSources,
                            );
                            return href ? (
                              <a
                                key={cite}
                                href={href}
                                target="_blank"
                                rel="noreferrer"
                                className="underline decoration-ink/20 underline-offset-2 transition-colors hover:text-ink hover:decoration-ink/50"
                              >
                                {cite} ↗
                              </a>
                            ) : (
                              <span key={cite}>{cite}</span>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
