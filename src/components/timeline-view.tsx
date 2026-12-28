"use client";

import { useMemo, useState } from "react";

import { formatShortPlace, inferCountryCode } from "@/lib/countries";
import { formatDisplayName } from "@/lib/genealogy";
import { inferEventMilitaryBranch, splitEventCitations } from "@/lib/military";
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
      range: "1720 – 1799",
    };
  }
  if (year < 1850) {
    return {
      id: "era-1800s",
      title: "Norwegian Parishes & American Frontier",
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

  const entries = useMemo<TimelineEntry[]>(() => {
    const items: TimelineEntry[] = [];

    for (const ev of archive.lifeEvents) {
      const person = peopleById.get(ev.personId);
      if (!person || !ev.year) continue;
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

    const eventKeys = new Set(items.map((i) => `${i.person.id}-${i.year}`));
    for (const p of archive.people) {
      if (p.birthYear && p.story && !eventKeys.has(`${p.id}-${p.birthYear}`)) {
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
    }

    return items
      .filter(
        (item) =>
          branch === "all" ||
          item.familySide === branch ||
          item.familySide === "shared",
      )
      .sort((a, b) => a.year - b.year);
  }, [archive, peopleById, branch]);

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
              Family Timeline
            </h1>
            <p className="mt-1 text-ink-muted text-sm">
              Three centuries of documented milestones across Norway, Europe,
              colonial America, Texas, and Minnesota.
            </p>
          </div>
          <span className="text-ink-muted text-xs tabular-nums">
            {entries.length} documented events
          </span>
        </div>

        {/* branch filters */}
        <div className="no-scrollbar mb-10 flex gap-1.5 overflow-x-auto pb-1">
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

        <div className="space-y-12">
          {groupedByEra.map(({ meta, items }) => (
            <section key={meta.id} aria-labelledby={meta.id}>
              <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2 border-ink/12 border-b pb-2.5">
                <h2 id={meta.id} className="font-serif text-2xl text-ink">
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
                  const descParts = item.description
                    ? splitEventCitations(item.description)
                    : null;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onSelectPerson(item.person.id)}
                      className="group relative block w-full rounded-2xl border border-ink/8 bg-white p-4 text-left shadow-sm transition-colors hover:border-ink/25"
                    >
                      <span className="-left-[29px] absolute top-5 size-2.5 rounded-full border-2 border-parchment-100 bg-ink/40 transition-colors group-hover:bg-ink" />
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
                      {descParts?.prose && (
                        <p className="mt-2 text-pretty text-ink/75 text-xs leading-relaxed">
                          {descParts.prose}
                        </p>
                      )}
                      {descParts && descParts.citations.length > 0 && (
                        <div className="mt-1.5 font-mono text-[10.5px] text-ink-subtle">
                          {descParts.citations.join(" · ")}
                        </div>
                      )}
                    </button>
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
