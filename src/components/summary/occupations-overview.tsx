"use client";

import { ChevronRight } from "lucide-react";
import { Fragment, useMemo, useState } from "react";

import {
  formatDisplayName,
  formatLifespan,
  getInitials,
} from "@/lib/genealogy";
import type { FamilyArchive, Person } from "@/lib/types";

interface OccupationsOverviewProps {
  archive: FamilyArchive;
  onSelectPerson: (personId: string) => void;
}

interface OccupationGroup {
  key: string;
  label: string;
  color: string;
  examples: string;
  people: Person[];
  percentage: number;
}

const CATEGORIES: ReadonlyArray<{
  key: string;
  label: string;
  color: string;
  rx: RegExp;
}> = [
  {
    key: "farming",
    label: "Farmers, Homesteaders & Landowners",
    color: "#5E7B52",
    rx: /\b(farm|homestead|crofter|husmann|cottager|yeoman|planter|rancher|cattle|dairy|agricultur|laborer|day laborer|peasant|gardbruk|selveier)\b/i,
  },
  {
    key: "medicine",
    label: "Physicians, Nurses & Healthcare",
    color: "#2E62AD",
    rx: /\b(physician|doctor|surgeon|osteopath|m\.d\.|d\.o\.|nurse|midwife|medical|pharmacist|dentist|clinic|hospital)\b/i,
  },
  {
    key: "trades",
    label: "Skilled Trades, Mining & Industry",
    color: "#9B6A3A",
    rx: /\b(miner|coal|iron|blacksmith|carpenter|mason|shoemaker|cobbler|tailor|weaver|miller|cooper|wheelwright|mechanic|machinist|railroad|engineer|electrician|plumber|lumber|sawmill|factory|steel|foundry|driver|trucker|builder|contractor)\b/i,
  },
  {
    key: "business",
    label: "Business, Proprietors & Hospitality",
    color: "#B69358",
    rx: /\b(owner|proprietor|tavern|bar|saloon|innkeeper|merchant|grocer|store|bank|real estate|sales|manager|executive|founder|restaurant|cafe|hotel|clerk|bookkeeper|accountant)\b/i,
  },
  {
    key: "civic",
    label: "Educators, Clergy & Civic Leaders",
    color: "#5D5278",
    rx: /\b(teacher|professor|school|minister|pastor|reverend|clergy|priest|judge|justice|sheriff|mayor|constable|postmaster|alderman|burgess|attorney|lawyer|politician|representative|senator|clerk of court|tax collector|magistrate)\b/i,
  },
  {
    key: "home",
    label: "Homemakers & Family Care",
    color: "#A46B72",
    rx: /\b(homemaker|housewife|housekeeper|domestic|seamstress|cook|laundress)\b/i,
  },
  {
    key: "tech",
    label: "Technology, Design & Modern Professions",
    color: "#3A7480",
    rx: /\b(software|developer|product|design|tech|consultant|analyst|marketing|journalist|writer|editor|photographer|artist|musician)\b/i,
  },
];

function classifyOccupation(occ: string): (typeof CATEGORIES)[number] | null {
  for (const cat of CATEGORIES) {
    if (cat.rx.test(occ)) return cat;
  }
  return null;
}

export function OccupationsOverview({
  archive,
  onSelectPerson,
}: OccupationsOverviewProps) {
  const [expandedKey, setExpandedKey] = useState<string | null>(null);

  const { groups, totalDocumented } = useMemo(() => {
    const withOcc = archive.people.filter(
      (p) => p.occupation && p.occupation.trim().length > 0,
    );
    const map = new Map<
      string,
      { label: string; color: string; people: Person[] }
    >();

    for (const p of withOcc) {
      const cat = classifyOccupation(p.occupation ?? "");
      const key = cat?.key ?? "other";
      const label = cat?.label ?? "Other Vocations";
      const color = cat?.color ?? "#7D786E";
      const bucket = map.get(key) ?? { label, color, people: [] };
      bucket.people.push(p);
      map.set(key, bucket);
    }

    const total = withOcc.length || 1;
    const built: OccupationGroup[] = Array.from(map.entries())
      .map(([key, bucket]) => {
        const sorted = [...bucket.people].sort(
          (a, b) => (a.birthYear ?? 9999) - (b.birthYear ?? 9999),
        );
        const topExamples = Array.from(
          new Set(
            sorted
              .map((p) => (p.occupation ?? "").split(/[·,;]/)[0]?.trim())
              .filter((x): x is string => Boolean(x) && x.length <= 36),
          ),
        ).slice(0, 3);
        return {
          key,
          label: bucket.label,
          color: bucket.color,
          examples: topExamples.join(", "),
          people: sorted,
          percentage: (sorted.length / total) * 100,
        };
      })
      .sort((a, b) => b.people.length - a.people.length);

    return { groups: built, totalDocumented: withOcc.length };
  }, [archive.people]);

  if (totalDocumented === 0) return null;

  return (
    <section className="rounded-3xl border border-ink/10 bg-white p-5 shadow-sm sm:p-7">
      <div>
        <h2 className="font-serif text-2xl text-ink">
          Occupations &amp; trades
        </h2>
        <p className="mt-0.5 text-ink-muted text-xs">
          {totalDocumented} documented livelihoods across {groups.length} fields
        </p>
      </div>

      <div className="mt-5 w-full">
        <div
          className="flex h-2 w-full overflow-hidden rounded-full bg-parchment-200"
          role="img"
          aria-label="Occupations distribution"
        >
          {groups.map((g) => (
            <div
              key={g.key}
              style={{
                width: `${g.percentage}%`,
                backgroundColor: g.color,
              }}
              title={`${g.label}: ${g.people.length}`}
              className="h-full border-white/60 border-r transition-all duration-300 last:border-r-0"
            />
          ))}
        </div>

        <div className="mt-3 overflow-hidden border-ink/8 border-t">
          <table className="w-full border-collapse text-left">
            <tbody className="divide-y divide-ink/8">
              {groups.map((g) => {
                const isOpen = expandedKey === g.key;
                return (
                  <Fragment key={g.key}>
                    <tr
                      onClick={() =>
                        setExpandedKey((prev) =>
                          prev === g.key ? null : g.key,
                        )
                      }
                      className={`cursor-pointer transition-colors hover:bg-parchment-100/70 ${
                        isOpen ? "bg-parchment-100/50" : ""
                      }`}
                    >
                      <td className="py-3 pr-3">
                        <div className="flex items-center gap-2.5">
                          <span
                            className="size-2.5 shrink-0 rounded-full"
                            style={{ backgroundColor: g.color }}
                          />
                          <span className="font-medium text-ink text-sm">
                            {g.label}
                          </span>
                        </div>
                      </td>

                      <td className="hidden py-3 pr-4 text-ink-muted text-xs sm:table-cell">
                        <span className="line-clamp-1">
                          {g.examples || "—"}
                        </span>
                      </td>

                      <td className="w-28 py-3 text-right sm:w-44">
                        <div className="flex items-center justify-end gap-2.5">
                          <div className="hidden h-1.5 w-20 overflow-hidden rounded-full bg-parchment-200 sm:block">
                            <div
                              className="h-full rounded-full"
                              style={{
                                width: `${Math.max(g.percentage, 3)}%`,
                                backgroundColor: g.color,
                              }}
                            />
                          </div>
                          <span className="w-12 text-right font-medium font-mono text-ink text-xs tabular-nums">
                            {g.people.length}
                          </span>
                          <ChevronRight
                            className={`size-3.5 shrink-0 text-ink-subtle transition-transform duration-150 ${
                              isOpen ? "rotate-90 text-ink" : ""
                            }`}
                          />
                        </div>
                      </td>
                    </tr>

                    {isOpen && (
                      <tr className="bg-parchment-50/75">
                        <td colSpan={3} className="px-3 py-3 sm:px-5 sm:py-3.5">
                          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                            {g.people.map((person) => (
                              <button
                                key={person.id}
                                type="button"
                                onClick={() => onSelectPerson(person.id)}
                                className="flex items-center justify-between gap-2.5 rounded-xl border border-ink/8 bg-white px-3 py-2 text-left transition-colors hover:border-ink/25 hover:bg-parchment-50"
                              >
                                <div className="flex min-w-0 items-center gap-2.5">
                                  <div className="flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-parchment-200 font-serif text-ink-muted text-xs italic">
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
                                  <div className="min-w-0">
                                    <div className="truncate font-serif text-ink text-sm">
                                      {formatDisplayName(person)}
                                    </div>
                                    <div className="truncate text-[11px] text-ink-muted">
                                      {person.occupation}
                                    </div>
                                  </div>
                                </div>
                                <span className="shrink-0 font-mono text-[10.5px] text-ink-subtle tabular-nums">
                                  {formatLifespan(person)}
                                </span>
                              </button>
                            ))}
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
