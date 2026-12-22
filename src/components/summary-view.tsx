"use client";

import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Database,
  FileText,
  Globe,
  Users,
} from "lucide-react";
import { useMemo } from "react";

import {
  type ArchiveIndex,
  formatDisplayName,
  formatLifespan,
  getGenerationCompleteness,
} from "@/lib/genealogy";
import type { FamilyArchive } from "@/lib/types";

interface SummaryViewProps {
  archive: FamilyArchive;
  index: ArchiveIndex;
  onSelectPerson: (personId: string) => void;
}

export function SummaryView({
  archive,
  index,
  onSelectPerson,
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

  const needsValidation = useMemo(
    () =>
      archive.people.filter(
        (p) => p.confidence !== "verified" || Boolean(p.notes),
      ),
    [archive.people],
  );

  const countryLabel = (code: string) => {
    if (code === "US") return "United States";
    if (code === "NO") return "Norway";
    if (code === "GB") return "England (UK)";
    if (code === "DE") return "Germany";
    if (code === "NL") return "Netherlands";
    if (code === "IT") return "Italy";
    if (code === "PL") return "Poland";
    if (code === "HR") return "Croatia";
    return code;
  };

  return (
    <div className="h-full w-full overflow-y-auto bg-parchment-100 px-4 pt-24 pb-28 sm:px-8">
      <div className="mx-auto max-w-6xl space-y-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-balance font-serif text-3xl text-ink">
              Archive Summary
            </h1>
            <p className="mt-1 text-ink-muted text-sm">
              Overview of the Sather &amp; Koopman family archive, generation
              completeness, and items ready for family validation before
              expanding deeper.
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

        {/* validation queue */}
        <section className="rounded-3xl border border-ink/8 bg-white p-6 shadow-sm">
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 className="font-serif text-2xl text-ink">
                Validation &amp; Research Notes ({needsValidation.length})
              </h2>
              <p className="mt-0.5 text-ink-muted text-xs">
                Review these probable links, resolved date discrepancies, and
                living-relative gaps before we trace further back.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {needsValidation.map((p) => (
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
                  {p.confidence === "verified" ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 font-medium text-[10px] text-emerald-800">
                      <CheckCircle2 className="size-3" /> Verified note
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 font-medium text-[10px] text-amber-800">
                      <AlertCircle className="size-3" /> Confirm link
                    </span>
                  )}
                </div>
                <span className="text-[11px] text-ink-muted tabular-nums">
                  {formatLifespan(p)}
                </span>
                {p.notes && (
                  <p className="text-pretty text-ink/80 text-xs leading-relaxed">
                    {p.notes}
                  </p>
                )}
              </button>
            ))}
          </div>
        </section>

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
