"use client";

import { useMemo } from "react";

import { formatShortPlace, inferCountryCode } from "@/lib/countries";
import { type ArchiveIndex, formatDisplayName } from "@/lib/genealogy";
import type { FamilyArchive, Person } from "@/lib/types";

import { CountryFlag } from "../country-flag";

interface OnThisMonthProps {
  archive: FamilyArchive;
  index: ArchiveIndex;
  onSelectPerson: (personId: string) => void;
}

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const MONTH_PATTERNS = [
  /\b(?:jan(?:uary)?)\b/i,
  /\b(?:feb(?:ruary)?)\b/i,
  /\b(?:mar(?:ch)?)\b/i,
  /\b(?:apr(?:il)?)\b/i,
  /\b(?:may)\b/i,
  /\b(?:jun(?:e)?)\b/i,
  /\b(?:jul(?:y)?)\b/i,
  /\b(?:aug(?:ust)?)\b/i,
  /\b(?:sep(?:t(?:ember)?)?)\b/i,
  /\b(?:oct(?:ober)?)\b/i,
  /\b(?:nov(?:ember)?)\b/i,
  /\b(?:dec(?:ember)?)\b/i,
];

function extractDay(text: string): number {
  const m1 = text.match(/[A-Za-z]+\.?\s+(\d{1,2})\b/);
  if (m1?.[1]) return Number(m1[1]);
  const m2 = text.match(/\b(\d{1,2})\s+[A-Za-z]+/);
  if (m2?.[1]) return Number(m2[1]);
  return 99;
}

interface MonthHighlight {
  id: string;
  day: number;
  dateLabel: string;
  year: number | null;
  kind: "Birth" | "Marriage" | "Milestone";
  title: string;
  person: Person;
  place: string | null;
}

export function OnThisMonth({
  archive,
  index,
  onSelectPerson,
}: OnThisMonthProps) {
  const currentMonth = new Date().getMonth();
  const monthName = MONTH_NAMES[currentMonth] ?? "This month";
  const monthRx = MONTH_PATTERNS[currentMonth] ?? MONTH_PATTERNS[0];

  const items = useMemo<MonthHighlight[]>(() => {
    const out: MonthHighlight[] = [];
    const seen = new Set<string>();

    // Marriages in this month
    for (const u of archive.unions) {
      if (u.status === "unmarried" || !u.startDateText) continue;
      if (!monthRx.test(u.startDateText)) continue;
      const p1 = index.byId.get(u.person1Id);
      const p2 = index.byId.get(u.person2Id);
      if (!p1 || !p2) continue;
      const key = `m:${[p1.id, p2.id].sort().join("|")}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({
        id: key,
        day: extractDay(u.startDateText),
        dateLabel: u.startDateText,
        year: u.startYear,
        kind: "Marriage",
        title: `${formatDisplayName(p1)} & ${formatDisplayName(p2)}`,
        person: p1,
        place: u.startPlace,
      });
    }

    // Notable life events (immigration, military, land, graduation, etc.)
    for (const ev of archive.lifeEvents) {
      if (!ev.dateText || !monthRx.test(ev.dateText)) continue;
      if (
        ev.eventType === "birth" ||
        ev.eventType === "death" ||
        ev.eventType === "marriage"
      ) {
        continue;
      }
      const p = index.byId.get(ev.personId);
      if (!p) continue;
      const key = `e:${ev.id}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({
        id: key,
        day: extractDay(ev.dateText),
        dateLabel: ev.dateText,
        year: ev.year,
        kind: "Milestone",
        title: `${formatDisplayName(p)} — ${ev.title}`,
        person: p,
        place: ev.place,
      });
    }

    // Births in this month (prioritize closer generations / non-approx exact dates)
    const births: MonthHighlight[] = [];
    for (const p of archive.people) {
      if (!p.birthDateText || p.birthDateApprox) continue;
      if (!monthRx.test(p.birthDateText)) continue;
      births.push({
        id: `b:${p.id}`,
        day: extractDay(p.birthDateText),
        dateLabel: p.birthDateText,
        year: p.birthYear,
        kind: "Birth",
        title: formatDisplayName(p),
        person: p,
        place: p.birthPlace,
      });
    }

    // Mix marriages, milestones, and notable births cleanly (up to 10 items sorted by day)
    const combined = [
      ...out.slice(0, 6),
      ...births.sort((a, b) => (b.year ?? 0) - (a.year ?? 0)).slice(0, 6),
    ]
      .sort((a, b) => a.day - b.day || (a.year ?? 9999) - (b.year ?? 9999))
      .slice(0, 10);

    return combined;
  }, [archive.lifeEvents, archive.people, archive.unions, index.byId, monthRx]);

  if (items.length === 0) return null;

  return (
    <section className="rounded-3xl border border-ink/10 bg-white p-5 shadow-sm sm:p-7">
      <div>
        <h2 className="font-serif text-2xl text-ink">
          In {monthName} across the family
        </h2>
        <p className="mt-0.5 text-ink-muted text-xs">
          Documented birthdays, weddings, and milestones occurring in{" "}
          {monthName}
        </p>
      </div>

      <div className="mt-4 divide-y divide-ink/8 border-ink/8 border-t">
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelectPerson(item.person.id)}
            className="flex w-full flex-col gap-1 py-2.5 text-left transition-colors hover:bg-parchment-50 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="w-24 shrink-0 font-mono text-[11px] text-ink-muted tabular-nums">
                {item.dateLabel}
              </span>
              <span className="shrink-0 rounded-full bg-parchment-200/80 px-2 py-0.5 font-medium text-[10px] text-ink-muted">
                {item.kind}
              </span>
              <span className="truncate font-serif text-ink text-sm">
                {item.title}
              </span>
            </div>
            {item.place && (
              <span className="inline-flex shrink-0 items-center gap-1.5 text-[11px] text-ink-subtle sm:max-w-[220px]">
                <CountryFlag code={inferCountryCode(item.place)} size={10} />
                <span className="truncate">{formatShortPlace(item.place)}</span>
              </span>
            )}
          </button>
        ))}
      </div>
    </section>
  );
}
