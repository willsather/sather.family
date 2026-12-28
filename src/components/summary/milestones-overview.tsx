"use client";

import { useMemo } from "react";

import {
  type ArchiveIndex,
  formatDisplayName,
  getParentChildType,
} from "@/lib/genealogy";
import type { FamilyArchive, Person } from "@/lib/types";

interface MilestonesOverviewProps {
  archive: FamilyArchive;
  index: ArchiveIndex;
  onSelectPerson: (personId: string) => void;
}

const MONTHS: Record<string, number> = {
  jan: 0,
  january: 0,
  feb: 1,
  february: 1,
  mar: 2,
  march: 2,
  apr: 3,
  april: 3,
  may: 4,
  jun: 5,
  june: 5,
  jul: 6,
  july: 6,
  aug: 7,
  august: 7,
  sep: 8,
  sept: 8,
  september: 8,
  oct: 9,
  october: 9,
  nov: 10,
  november: 10,
  dec: 11,
  december: 11,
};

function parseMonthDay(text: string | null | undefined): {
  month: number;
  day: number;
} | null {
  if (!text) return null;
  const m1 = text.match(
    /\b(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+(\d{1,2})\b/i,
  );
  if (m1?.[1] && m1[2]) {
    const mon = MONTHS[m1[1].toLowerCase()];
    if (mon !== undefined) return { month: mon, day: Number(m1[2]) };
  }
  const m2 = text.match(
    /\b(\d{1,2})\s+(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\b/i,
  );
  if (m2?.[1] && m2[2]) {
    const mon = MONTHS[m2[2].toLowerCase()];
    if (mon !== undefined) return { month: mon, day: Number(m2[1]) };
  }
  return null;
}

function exactAge(p: Person): number | null {
  if (p.birthYear == null || p.deathYear == null) return null;
  let age = p.deathYear - p.birthYear;
  const bmd = parseMonthDay(p.birthDateText);
  const dmd = parseMonthDay(p.deathDateText);
  if (bmd && dmd) {
    if (
      dmd.month < bmd.month ||
      (dmd.month === bmd.month && dmd.day < bmd.day)
    ) {
      age -= 1;
    }
  }
  return age >= 0 && age <= 115 ? age : null;
}

export function MilestonesOverview({
  archive,
  index,
  onSelectPerson,
}: MilestonesOverviewProps) {
  const longestLived = useMemo(() => {
    return archive.people
      .filter((p) => !p.isLiving && !p.birthDateApprox && !p.deathDateApprox)
      .map((person) => ({ person, age: exactAge(person) }))
      .filter((x): x is { person: Person; age: number } => x.age != null)
      .sort(
        (a, b) =>
          b.age - a.age ||
          (a.person.birthYear ?? 0) - (b.person.birthYear ?? 0),
      )
      .slice(0, 6);
  }, [archive.people]);

  const longestMarriages = useMemo(() => {
    const seen = new Set<string>();
    const list: Array<{
      id: string;
      p1: Person;
      p2: Person;
      years: number;
      startYear: number;
      endYear: number;
      ongoing: boolean;
    }> = [];

    for (const u of archive.unions) {
      if (u.status === "unmarried" || u.status === "divorced") continue;
      if (!u.startYear) continue;
      const key = [u.person1Id, u.person2Id].sort().join("|");
      if (seen.has(key)) continue;
      seen.add(key);

      const p1 = index.byId.get(u.person1Id);
      const p2 = index.byId.get(u.person2Id);
      if (!p1 || !p2) continue;

      const deaths = [p1.deathYear, p2.deathYear].filter(
        (y): y is number => y != null,
      );
      const bothLiving = p1.isLiving && p2.isLiving;
      const endYear =
        u.endYear ??
        (deaths.length > 0 ? Math.min(...deaths) : bothLiving ? 2026 : null);
      if (endYear == null) continue;
      const years = endYear - u.startYear;
      if (years < 25 || years > 85) continue;

      list.push({
        id: u.id,
        p1,
        p2,
        years,
        startYear: u.startYear,
        endYear,
        ongoing: bothLiving && u.endYear == null,
      });
    }

    return list.sort((a, b) => b.years - a.years).slice(0, 6);
  }, [archive.unions, index.byId]);

  const largestHouseholds = useMemo(() => {
    const byCouple = new Map<
      string,
      {
        p1: Person;
        p2: Person | null;
        children: Set<string>;
      }
    >();

    for (const p of archive.people) {
      const kids = (index.childrenOf.get(p.id) ?? []).filter(
        (c) => getParentChildType(index, p.id, c.id) === "biological",
      );
      if (kids.length < 4) continue;

      // Group with spouse if they share most children; otherwise keep per parent (e.g. blended families!)
      const spouses = index.unionsOf.get(p.id) ?? [];
      const primarySpouse =
        spouses.length === 1 && spouses[0]?.union.status !== "unmarried"
          ? spouses[0].spouse
          : null;
      const spouseKids = primarySpouse
        ? new Set(
            (index.childrenOf.get(primarySpouse.id) ?? [])
              .filter(
                (c) =>
                  getParentChildType(index, primarySpouse.id, c.id) ===
                  "biological",
              )
              .map((c) => c.id),
          )
        : null;
      const sameFamily =
        primarySpouse &&
        spouseKids &&
        kids.every((k) => spouseKids.has(k.id)) &&
        spouseKids.size === kids.length;

      const key =
        sameFamily && primarySpouse
          ? [p.id, primarySpouse.id].sort().join("|")
          : p.id;
      if (byCouple.has(key)) continue;

      const pair =
        sameFamily && primarySpouse
          ? p.sex === "Male"
            ? { p1: p, p2: primarySpouse }
            : { p1: primarySpouse, p2: p }
          : { p1: p, p2: null };

      byCouple.set(key, {
        ...pair,
        children: new Set(kids.map((k) => k.id)),
      });
    }

    return Array.from(byCouple.values())
      .sort((a, b) => b.children.size - a.children.size)
      .slice(0, 6);
  }, [archive.people, index]);

  return (
    <section className="rounded-3xl border border-ink/10 bg-white p-5 shadow-sm sm:p-7">
      <div>
        <h2 className="font-serif text-2xl text-ink">
          Longevity &amp; family milestones
        </h2>
        <p className="mt-0.5 text-ink-muted text-xs">
          Longest-lived ancestors, enduring marriages, and largest documented
          households
        </p>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-6 md:grid-cols-3">
        {/* Longest-lived */}
        <div className="border-ink/8 border-t pt-3.5">
          <h3 className="font-medium text-[11px] text-ink-muted uppercase tracking-wider">
            Longest-lived
          </h3>
          <div className="mt-2.5 divide-y divide-ink/6">
            {longestLived.map(({ person, age }) => (
              <button
                key={person.id}
                type="button"
                onClick={() => onSelectPerson(person.id)}
                className="flex w-full items-baseline justify-between gap-2 py-2 text-left transition-colors hover:text-ink"
              >
                <div className="min-w-0">
                  <div className="truncate font-serif text-ink text-sm hover:underline">
                    {formatDisplayName(person)}
                  </div>
                  <div className="text-[11px] text-ink-subtle tabular-nums">
                    {person.birthYear} – {person.deathYear}
                  </div>
                </div>
                <span className="shrink-0 font-medium font-mono text-ink text-xs tabular-nums">
                  {age} yrs
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Longest marriages */}
        <div className="border-ink/8 border-t pt-3.5">
          <h3 className="font-medium text-[11px] text-ink-muted uppercase tracking-wider">
            Longest marriages
          </h3>
          <div className="mt-2.5 divide-y divide-ink/6">
            {longestMarriages.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => onSelectPerson(m.p1.id)}
                className="flex w-full items-baseline justify-between gap-2 py-2 text-left transition-colors hover:text-ink"
              >
                <div className="min-w-0">
                  <div className="truncate font-serif text-ink text-sm hover:underline">
                    {m.p1.firstName} &amp; {m.p2.firstName} {m.p1.lastName}
                  </div>
                  <div className="text-[11px] text-ink-subtle tabular-nums">
                    {m.startYear} – {m.ongoing ? "present" : m.endYear}
                  </div>
                </div>
                <span className="shrink-0 font-medium font-mono text-ink text-xs tabular-nums">
                  {m.years} yrs
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Largest households */}
        <div className="border-ink/8 border-t pt-3.5">
          <h3 className="font-medium text-[11px] text-ink-muted uppercase tracking-wider">
            Largest households
          </h3>
          <div className="mt-2.5 divide-y divide-ink/6">
            {largestHouseholds.map((h) => (
              <button
                key={h.p1.id}
                type="button"
                onClick={() => onSelectPerson(h.p1.id)}
                className="flex w-full items-baseline justify-between gap-2 py-2 text-left transition-colors hover:text-ink"
              >
                <div className="min-w-0">
                  <div className="truncate font-serif text-ink text-sm hover:underline">
                    {h.p2
                      ? `${h.p1.firstName} & ${h.p2.firstName} ${h.p1.lastName}`
                      : formatDisplayName(h.p1)}
                  </div>
                  <div className="text-[11px] text-ink-subtle tabular-nums">
                    {h.p1.birthYear
                      ? `b. ${h.p1.birthYear}`
                      : "Documented family"}
                  </div>
                </div>
                <span className="shrink-0 font-medium font-mono text-ink text-xs tabular-nums">
                  {h.children.size} kids
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
