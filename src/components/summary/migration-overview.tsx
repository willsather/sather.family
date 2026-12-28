"use client";

import { ArrowRight, ChevronRight } from "lucide-react";
import { Fragment, useMemo, useState } from "react";

import {
  formatShortPlace,
  getCountryLabel,
  inferCountryCode,
} from "@/lib/countries";
import {
  type ArchiveIndex,
  formatDisplayName,
  formatLifespan,
  getInitials,
} from "@/lib/genealogy";
import type { FamilyArchive, Person } from "@/lib/types";

import { CountryFlag } from "../country-flag";

interface MigrationOverviewProps {
  archive: FamilyArchive;
  index: ArchiveIndex;
  onSelectPerson: (personId: string) => void;
}

interface ImmigrantEntry {
  person: Person;
  originCode: string;
  originLabel: string;
  destPlace: string | null;
  year: number | null;
  ship: string | null;
  waveKey: string;
  waveLabel: string;
  waveOrder: number;
}

const WAVE_COLORS: Record<string, string> = {
  "pre-1850": "#8E7A5B",
  "1850s-1860s": "#3A6EA5",
  "1870s-1880s": "#2E5A87",
  "1890s": "#C47B33",
  "1900s-1920s": "#4A7C59",
  undated: "#7D786E",
};

function extractShip(text: string): string | null {
  const m = text.match(
    /\b(?:S\.S\.|SS|RMS|HMS|ship|bark|barque|brig)\s+([A-Z][A-Za-z]+(?:\s+[A-Z][A-Za-z]+){0,2})/,
  );
  if (m) return m[0].replace(/^ship\s+/i, "").trim();
  return null;
}

function classifyWave(year: number | null): {
  key: string;
  label: string;
  order: number;
} {
  if (year == null)
    return { key: "undated", label: "Undated crossings", order: 99 };
  if (year < 1850)
    return {
      key: "pre-1850",
      label: "Colonial & Early Republic (pre-1850)",
      order: 1,
    };
  if (year < 1870)
    return { key: "1850s-1860s", label: "1850s – 1860s", order: 2 };
  if (year < 1890)
    return { key: "1870s-1880s", label: "1870s – 1880s", order: 3 };
  if (year < 1900) return { key: "1890s", label: "1890s", order: 4 };
  return { key: "1900s-1920s", label: "1900s – 1920s", order: 5 };
}

export function MigrationOverview({
  archive,
  index,
  onSelectPerson,
}: MigrationOverviewProps) {
  const [expandedKey, setExpandedKey] = useState<string | null>(null);

  const immigrants = useMemo<ImmigrantEntry[]>(() => {
    const out: ImmigrantEntry[] = [];
    for (const p of archive.people) {
      const birthCode = inferCountryCode(p.birthPlace, p.birthCountry);
      if (!birthCode || birthCode === "US" || birthCode === "UNKNOWN") continue;

      const deathCode = inferCountryCode(p.deathPlace);
      const events = index.eventsOf.get(p.id) ?? [];
      const immEvent = events.find(
        (e) =>
          e.eventType === "immigration" ||
          /\b(immigrat|emigrat|sailed|arrived|manifest|naturaliz|ellis island|castle garden|s\.s\.)\b/i.test(
            `${e.title} ${e.description ?? ""}`,
          ),
      );

      const diedInUS = deathCode === "US";
      const immToUS =
        Boolean(immEvent) &&
        (diedInUS ||
          inferCountryCode(immEvent?.place) === "US" ||
          /\b(united states|u\.s\.|america|minnesota|iowa|wisconsin|michigan|texas|illinois|new york|ellis island|pennsylvania|maryland|virginia|kansas|new mexico)\b/i.test(
            `${immEvent?.title ?? ""} ${immEvent?.description ?? ""} ${p.story ?? ""}`,
          ));

      if (!diedInUS && !immToUS) continue;

      let year = immEvent?.year ?? null;
      if (year == null) {
        const text = `${p.story ?? ""} ${p.notes ?? ""}`;
        const m = text.match(
          /\b(?:immigrat\w*|emigrat\w*|arrived|sailed|crossed|came to (?:america|the u\.s\.))[^.;\n]{0,45}\b(1[6-9]\d{2})\b/i,
        );
        if (m?.[1]) year = Number(m[1]);
      }

      const ship = extractShip(
        `${immEvent?.title ?? ""} ${immEvent?.description ?? ""} ${p.story ?? ""}`,
      );
      const destRaw =
        (inferCountryCode(immEvent?.place) === "US" ? immEvent?.place : null) ??
        (diedInUS ? p.deathPlace : null);
      const destPlace = destRaw ? formatShortPlace(destRaw) : "United States";
      const wave = classifyWave(year);

      out.push({
        person: p,
        originCode: birthCode,
        originLabel: getCountryLabel(birthCode),
        destPlace,
        year,
        ship,
        waveKey: wave.key,
        waveLabel: wave.label,
        waveOrder: wave.order,
      });
    }

    out.sort(
      (a, b) =>
        (a.year ?? a.person.birthYear ?? 9999) -
        (b.year ?? b.person.birthYear ?? 9999),
    );
    return out;
  }, [archive.people, index.eventsOf]);

  const waves = useMemo(() => {
    const total = immigrants.length || 1;
    const map = new Map<
      string,
      {
        key: string;
        label: string;
        order: number;
        color: string;
        entries: ImmigrantEntry[];
        topCode: string;
        countriesSummary: string;
        percentage: number;
      }
    >();

    for (const item of immigrants) {
      const existing = map.get(item.waveKey);
      if (existing) {
        existing.entries.push(item);
      } else {
        map.set(item.waveKey, {
          key: item.waveKey,
          label: item.waveLabel,
          order: item.waveOrder,
          color: WAVE_COLORS[item.waveKey] ?? "#7D786E",
          entries: [item],
          topCode: item.originCode,
          countriesSummary: "",
          percentage: 0,
        });
      }
    }

    return Array.from(map.values())
      .map((w) => {
        const counts = new Map<string, number>();
        for (const e of w.entries) {
          counts.set(e.originCode, (counts.get(e.originCode) ?? 0) + 1);
        }
        const sortedCodes = Array.from(counts.entries()).sort(
          (a, b) => b[1] - a[1],
        );
        return {
          ...w,
          topCode: sortedCodes[0]?.[0] ?? "UNKNOWN",
          countriesSummary: sortedCodes
            .slice(0, 4)
            .map(([c]) => getCountryLabel(c))
            .join(", "),
          percentage: (w.entries.length / total) * 100,
        };
      })
      .sort((a, b) => a.order - b.order);
  }, [immigrants]);

  if (immigrants.length === 0) return null;

  return (
    <section className="rounded-3xl border border-ink/10 bg-white p-5 shadow-sm sm:p-7">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
        <div>
          <h2 className="font-serif text-2xl text-ink">Migration waves</h2>
          <p className="mt-0.5 text-ink-muted text-xs">
            {immigrants.length} documented immigrant ancestors across{" "}
            {waves.length} waves into the United States
          </p>
        </div>
      </div>

      <div className="mt-5 w-full">
        <div
          className="flex h-2 w-full overflow-hidden rounded-full bg-parchment-200"
          role="img"
          aria-label="Migration waves distribution"
        >
          {waves.map((w) => (
            <div
              key={w.key}
              style={{
                width: `${w.percentage}%`,
                backgroundColor: w.color,
              }}
              title={`${w.label}: ${w.entries.length}`}
              className="h-full border-white/60 border-r transition-all duration-300 last:border-r-0"
            />
          ))}
        </div>

        <div className="mt-3 overflow-hidden border-ink/8 border-t">
          <table className="w-full border-collapse text-left">
            <tbody className="divide-y divide-ink/8">
              {waves.map((w) => {
                const isOpen = expandedKey === w.key;
                return (
                  <Fragment key={w.key}>
                    <tr
                      onClick={() =>
                        setExpandedKey((prev) =>
                          prev === w.key ? null : w.key,
                        )
                      }
                      className={`cursor-pointer transition-colors hover:bg-parchment-100/70 ${
                        isOpen ? "bg-parchment-100/50" : ""
                      }`}
                    >
                      <td className="py-3 pr-3">
                        <div className="flex items-center gap-2.5">
                          <CountryFlag code={w.topCode} size={13} />
                          <span className="font-medium text-ink text-sm">
                            {w.label}
                          </span>
                        </div>
                      </td>

                      <td className="hidden py-3 pr-4 text-ink-muted text-xs sm:table-cell">
                        <span className="line-clamp-1">
                          {w.countriesSummary}
                        </span>
                      </td>

                      <td className="w-28 py-3 text-right sm:w-44">
                        <div className="flex items-center justify-end gap-2.5">
                          <div className="hidden h-1.5 w-20 overflow-hidden rounded-full bg-parchment-200 sm:block">
                            <div
                              className="h-full rounded-full"
                              style={{
                                width: `${Math.max(w.percentage, 3)}%`,
                                backgroundColor: w.color,
                              }}
                            />
                          </div>
                          <span className="w-12 text-right font-medium font-mono text-ink text-xs tabular-nums">
                            {w.entries.length}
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
                            {w.entries.map((entry) => (
                              <button
                                key={entry.person.id}
                                type="button"
                                onClick={() => onSelectPerson(entry.person.id)}
                                className="flex items-center justify-between gap-2.5 rounded-xl border border-ink/8 bg-white px-3 py-2 text-left transition-colors hover:border-ink/25 hover:bg-parchment-50"
                              >
                                <div className="flex min-w-0 items-center gap-2.5">
                                  <div className="flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-parchment-200 font-serif text-ink-muted text-xs italic">
                                    {entry.person.avatarUrl ? (
                                      <img
                                        src={entry.person.avatarUrl}
                                        alt={formatDisplayName(entry.person)}
                                        className="size-full object-cover"
                                      />
                                    ) : (
                                      getInitials(entry.person)
                                    )}
                                  </div>
                                  <div className="min-w-0">
                                    <div className="truncate font-serif text-ink text-sm">
                                      {formatDisplayName(entry.person)}
                                    </div>
                                    <div className="flex items-center gap-1 truncate text-[11px] text-ink-muted">
                                      <CountryFlag
                                        code={entry.originCode}
                                        size={9}
                                      />
                                      <span className="truncate">
                                        {entry.originLabel}
                                      </span>
                                      <ArrowRight className="size-2.5 shrink-0 text-ink-subtle" />
                                      <span className="truncate">
                                        {entry.destPlace}
                                      </span>
                                      {entry.ship && (
                                        <span className="hidden truncate text-ink-subtle md:inline">
                                          · {entry.ship}
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                </div>
                                <span className="shrink-0 font-mono text-[10.5px] text-ink-subtle tabular-nums">
                                  {entry.year ?? formatLifespan(entry.person)}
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
