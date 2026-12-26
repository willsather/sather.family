"use client";

import {
  BookOpen,
  ChevronDown,
  FileText,
  Globe,
  Info,
  Search,
  Users,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { getCountryLabel } from "@/lib/countries";
import {
  type ArchiveIndex,
  formatDisplayName,
  getGenerationCompleteness,
} from "@/lib/genealogy";
import {
  computeCombinedHeritage,
  computeHeritageBreakdown,
} from "@/lib/heritage";
import type { FamilyArchive } from "@/lib/types";

import { CountryFlag } from "./country-flag";
import { HeritageTable } from "./heritage-table";
import { QuickFamilyCheck } from "./summary/quick-family-check";

interface SummaryViewProps {
  archive: FamilyArchive;
  index: ArchiveIndex;
  onSelectPerson: (personId: string) => void;
  onRefreshArchive?: () => Promise<void>;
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

  // BFS distance from Will Sather so the Heritage dropdown is sorted closest -> farthest
  const distanceFromWill = useMemo(() => {
    const dist = new Map<string, number>();
    const queue: Array<[string, number]> = [["william-sather", 0]];
    dist.set("william-sather", 0);
    while (queue.length > 0) {
      const next = queue.shift();
      if (!next) break;
      const [id, d] = next;
      const neighbors: string[] = [];
      for (const p of index.parentsOf.get(id) ?? []) neighbors.push(p.id);
      for (const c of index.childrenOf.get(id) ?? []) neighbors.push(c.id);
      for (const u of index.unionsOf.get(id) ?? []) neighbors.push(u.spouse.id);
      for (const nid of neighbors) {
        if (!dist.has(nid)) {
          dist.set(nid, d + 1);
          queue.push([nid, d + 1]);
        }
      }
    }
    return dist;
  }, [index]);

  const [heritageTarget, setHeritageTarget] =
    useState<string>("william-sather");
  const [personMenuOpen, setPersonMenuOpen] = useState(false);
  const [personQuery, setPersonQuery] = useState("");
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!personMenuOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setPersonMenuOpen(false);
      }
    };
    window.addEventListener("pointerdown", onPointerDown);
    return () => window.removeEventListener("pointerdown", onPointerDown);
  }, [personMenuOpen]);

  const heritageBreakdown = useMemo(() => {
    if (heritageTarget === "combined") {
      return computeCombinedHeritage(index, "william-sather", "allison-sather");
    }
    return computeHeritageBreakdown(index, heritageTarget);
  }, [heritageTarget, index]);

  const heritageDropdownOptions = useMemo(() => {
    const peopleWithParents = archive.people
      .filter((p) => (index.parentsOf.get(p.id)?.length ?? 0) > 0)
      .sort((a, b) => {
        if (a.id === "william-sather") return -1;
        if (b.id === "william-sather") return 1;
        if (a.id === "allison-sather") return -1;
        if (b.id === "allison-sather") return 1;
        const da = distanceFromWill.get(a.id) ?? 99;
        const db = distanceFromWill.get(b.id) ?? 99;
        if (da !== db) return da - db;
        const ya = a.birthYear ?? -9999;
        const yb = b.birthYear ?? -9999;
        if (ya !== yb) return yb - ya;
        return formatDisplayName(a).localeCompare(formatDisplayName(b));
      });

    const items: Array<{ id: string; label: string; meta: string }> = [];
    for (const p of peopleWithParents) {
      const d = distanceFromWill.get(p.id);
      const meta =
        p.id === "william-sather"
          ? "Default"
          : p.id === "allison-sather"
            ? "Spouse"
            : d != null
              ? `${p.birthYear ?? ""}${p.birthYear ? " · " : ""}Gen ${d + 1}`
              : String(p.birthYear ?? "");
      items.push({ id: p.id, label: formatDisplayName(p), meta });
      if (p.id === "allison-sather") {
        items.push({
          id: "combined",
          label: "Will & Allison (Combined)",
          meta: "Both trees",
        });
      }
    }
    return items;
  }, [archive.people, distanceFromWill, index]);

  const filteredHeritageOptions = useMemo(() => {
    const q = personQuery.trim().toLowerCase();
    if (!q) return heritageDropdownOptions;
    return heritageDropdownOptions.filter(
      (opt) =>
        opt.label.toLowerCase().includes(q) ||
        opt.meta.toLowerCase().includes(q),
    );
  }, [heritageDropdownOptions, personQuery]);

  const activeHeritageOption =
    heritageDropdownOptions.find((o) => o.id === heritageTarget) ??
    heritageDropdownOptions[0];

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

  return (
    <div className="h-full w-full overflow-y-auto overscroll-contain bg-parchment-100 px-4 pt-20 pb-28 sm:px-8 sm:pt-24">
      <div className="mx-auto max-w-5xl space-y-8">
        <div>
          <h1 className="text-balance font-serif text-3xl text-ink">
            Archive Summary
          </h1>
          <p className="mt-1 text-ink-muted text-sm">
            Heritage breakdown, fact-level family verification, and archive
            coverage.
          </p>
        </div>

        {/* HERITAGE */}
        <section className="rounded-3xl border border-ink/10 bg-white p-5 shadow-sm sm:p-7">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2">
              <h2 className="font-serif text-2xl text-ink">Heritage</h2>
              <span className="group relative inline-flex items-center">
                <button
                  type="button"
                  aria-label="How heritage is calculated"
                  className="inline-flex size-5 items-center justify-center rounded-full text-ink-subtle transition-colors hover:text-ink focus:text-ink focus:outline-none"
                >
                  <Info className="size-3.5" />
                </button>
                <span
                  role="tooltip"
                  className="-translate-x-1/2 pointer-events-none absolute bottom-full left-1/2 z-30 mb-2 w-64 rounded-xl bg-ink px-3 py-2 text-[11px] text-parchment-50 leading-snug opacity-0 shadow-lg transition-opacity group-focus-within:opacity-100 group-hover:opacity-100"
                >
                  Calculated from documented ancestors&apos; birth countries by
                  halving each parent&apos;s share per generation (exact 1/2
                  <sup>n</sup> shares, not DNA testing). Click any row to see
                  regions and ancestors.
                </span>
              </span>
            </div>

            <div ref={dropdownRef} className="relative">
              <button
                type="button"
                aria-haspopup="listbox"
                aria-expanded={personMenuOpen}
                onClick={() => {
                  setPersonMenuOpen((v) => !v);
                  setPersonQuery("");
                }}
                className="inline-flex w-full min-w-[220px] items-center justify-between gap-2 rounded-full border border-ink/12 bg-parchment-100 px-3.5 py-2 text-left font-medium text-ink text-xs transition-colors hover:border-ink/30 sm:w-auto"
              >
                <span className="truncate">
                  {activeHeritageOption?.label ?? "Will Sather"}
                </span>
                <ChevronDown
                  className={`size-3.5 shrink-0 text-ink-muted transition-transform ${
                    personMenuOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {personMenuOpen && (
                <div className="absolute right-0 z-30 mt-1.5 w-72 overflow-hidden rounded-2xl border border-ink/12 bg-white shadow-xl">
                  <div className="flex items-center gap-2 border-ink/8 border-b px-3 py-2">
                    <Search className="size-3.5 shrink-0 text-ink-subtle" />
                    <input
                      type="text"
                      value={personQuery}
                      onChange={(e) => setPersonQuery(e.target.value)}
                      placeholder="Filter people…"
                      className="w-full bg-transparent text-ink text-xs outline-none placeholder:text-ink-subtle"
                    />
                  </div>
                  <div className="max-h-72 overflow-y-auto overscroll-contain py-1">
                    {filteredHeritageOptions.map((opt) => {
                      const active = opt.id === heritageTarget;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => {
                            setHeritageTarget(opt.id);
                            setPersonMenuOpen(false);
                          }}
                          className={`flex w-full items-center justify-between gap-2 px-3.5 py-2 text-left text-xs transition-colors ${
                            active
                              ? "bg-parchment-200/80 font-medium text-ink"
                              : "text-ink/85 hover:bg-parchment-100"
                          }`}
                        >
                          <span className="truncate">{opt.label}</span>
                          {opt.meta && (
                            <span className="shrink-0 font-mono text-[10px] text-ink-subtle">
                              {opt.meta}
                            </span>
                          )}
                        </button>
                      );
                    })}
                    {filteredHeritageOptions.length === 0 && (
                      <div className="px-3.5 py-4 text-center text-ink-subtle text-xs">
                        No matching people
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="mt-5">
            <HeritageTable
              breakdown={heritageBreakdown}
              onSelectPerson={onSelectPerson}
            />
          </div>
        </section>

        {/* QUICK FAMILY CHECK */}
        <QuickFamilyCheck
          archive={archive}
          index={index}
          onSelectPerson={onSelectPerson}
          onRefreshArchive={onRefreshArchive}
        />

        {/* KPI CARDS */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <StatCard
            icon={<Users className="size-4" />}
            label="People"
            value={String(archive.people.length)}
            sub={`${archive.parentChild.filter((r) => r.confidence === "verified").length} confirmed links`}
          />
          <StatCard
            icon={<FileText className="size-4" />}
            label="Artifacts & Docs"
            value={String(archive.artifacts.length)}
            sub={`${archive.artifacts.filter((a) => a.blobUrl).length} original scans`}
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

        {/* GENERATION COMPLETENESS */}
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

        {/* ORIGINS & SURNAMES */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <section className="rounded-3xl border border-ink/8 bg-white p-6 shadow-sm">
            <h2 className="font-serif text-ink text-xl">Origins by Country</h2>
            <div className="mt-4 space-y-3">
              {countries.map(([code, count]) => {
                const pct = Math.round((count / archive.people.length) * 100);
                return (
                  <div key={code}>
                    <div className="flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-2 font-medium text-ink">
                        <CountryFlag code={code} size={12} />
                        {getCountryLabel(code)}
                      </span>
                      <span className="text-ink-muted tabular-nums">
                        {count} ({pct}%)
                      </span>
                    </div>
                    <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-parchment-200">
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
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-parchment-200">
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
