"use client";

import { ChevronRight } from "lucide-react";
import { Fragment, useState } from "react";

import {
  formatHeritagePercent,
  type HeritageAncestor,
  type HeritageBreakdown,
  type HeritageCountryEntry,
} from "@/lib/heritage";

import { CountryFlag } from "./country-flag";
import { VerificationDot } from "./verification-ui";

interface HeritageTableProps {
  breakdown: HeritageBreakdown;
  onSelectPerson: (personId: string) => void;
  compact?: boolean;
}

export function HeritageTable({
  breakdown,
  onSelectPerson,
  compact = false,
}: HeritageTableProps) {
  const [expandedCode, setExpandedCode] = useState<string | null>(null);

  return (
    <div className="w-full">
      {/* Proportional stacked bar */}
      <div
        className="flex h-2 w-full overflow-hidden rounded-full bg-parchment-200"
        role="img"
        aria-label={`Heritage breakdown for ${breakdown.subjectLabel}`}
      >
        {breakdown.entries.map((entry) => (
          <div
            key={entry.code}
            style={{
              width: `${entry.percentage}%`,
              backgroundColor: entry.color,
            }}
            title={`${entry.label}: ${formatHeritagePercent(entry.percentage)}`}
            className="h-full border-white/60 border-r transition-all duration-300 last:border-r-0"
          />
        ))}
      </div>

      {/* Expandable clean table */}
      <div className="mt-3 overflow-hidden border-ink/8 border-t">
        <table className="w-full border-collapse text-left">
          <tbody className="divide-y divide-ink/8">
            {breakdown.entries.map((entry) => {
              const isOpen = expandedCode === entry.code;
              const regionSummary = entry.regions
                .slice(0, 3)
                .map((r) => r.region.split(",")[0]?.trim() ?? r.region)
                .join(", ");
              const hasDetails =
                entry.ancestors.length > 0 ||
                entry.regions.length > 0 ||
                (entry.missingSlots?.length ?? 0) > 0;

              return (
                <Fragment key={entry.code}>
                  <tr
                    onClick={() => {
                      if (!hasDetails) return;
                      setExpandedCode((prev) =>
                        prev === entry.code ? null : entry.code,
                      );
                    }}
                    className={`transition-colors ${
                      hasDetails
                        ? "cursor-pointer hover:bg-parchment-100/70"
                        : ""
                    } ${isOpen ? "bg-parchment-100/50" : ""}`}
                  >
                    <td className={compact ? "py-2.5 pr-3" : "py-3 pr-3"}>
                      <div className="flex items-center gap-2.5">
                        <CountryFlag code={entry.code} size={13} />
                        <span className="font-medium text-ink text-sm">
                          {entry.label}
                        </span>
                      </div>
                    </td>

                    <td
                      className={`hidden text-ink-muted text-xs sm:table-cell ${compact ? "py-2.5 pr-3" : "py-3 pr-4"}`}
                    >
                      <span className="line-clamp-1">
                        {regionSummary ||
                          ((entry.missingSlots?.length ?? 0) > 0
                            ? `${entry.missingSlots?.length} open parent ${entry.missingSlots?.length === 1 ? "slot" : "slots"}`
                            : "—")}
                      </span>
                    </td>

                    <td
                      className={`w-28 text-right sm:w-44 ${compact ? "py-2.5" : "py-3"}`}
                    >
                      <div className="flex items-center justify-end gap-2.5">
                        <div className="hidden h-1.5 w-20 overflow-hidden rounded-full bg-parchment-200 sm:block">
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${Math.max(entry.percentage, 2)}%`,
                              backgroundColor: entry.color,
                            }}
                          />
                        </div>
                        <span className="w-12 text-right font-medium font-mono text-ink text-xs tabular-nums">
                          {formatHeritagePercent(entry.percentage)}
                        </span>
                        {hasDetails ? (
                          <ChevronRight
                            className={`size-3.5 shrink-0 text-ink-subtle transition-transform duration-150 ${
                              isOpen ? "rotate-90 text-ink" : ""
                            }`}
                          />
                        ) : (
                          <span className="size-3.5 shrink-0" />
                        )}
                      </div>
                    </td>
                  </tr>

                  {isOpen && (
                    <tr className="bg-parchment-50/75">
                      <td colSpan={3} className="px-3 py-3 sm:px-5 sm:py-3.5">
                        <ExpandedCountryDetails
                          entry={entry}
                          onSelectPerson={onSelectPerson}
                        />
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
  );
}

function ExpandedCountryDetails({
  entry,
  onSelectPerson,
}: {
  entry: HeritageCountryEntry;
  onSelectPerson: (personId: string) => void;
}) {
  const [showAllRegions, setShowAllRegions] = useState(false);

  const ancestorById = new Map<string, HeritageAncestor>(
    entry.ancestors.map((a) => [a.id, a]),
  );

  // Open parent slots (UNKNOWN bucket)
  if (entry.missingSlots && entry.missingSlots.length > 0) {
    return (
      <div className="divide-y divide-ink/8 pl-2 sm:pl-6">
        {entry.missingSlots.map((slot) => (
          <div
            key={`${slot.childId}-${slot.role}-${slot.generation}`}
            className="flex items-center justify-between gap-3 py-2 text-xs"
          >
            <button
              type="button"
              onClick={() => onSelectPerson(slot.childId)}
              className="inline-flex items-center gap-2 text-left text-ink transition-colors hover:underline"
            >
              <VerificationDot status="unknown" size="xs" />
              <span>
                {slot.role} of{" "}
                <span className="font-serif text-[13px]">{slot.childName}</span>
              </span>
              <span className="text-[11px] text-ink-subtle">
                Gen {slot.generation}
              </span>
            </button>
            <span className="font-mono text-[11px] text-ink-muted tabular-nums">
              {formatHeritagePercent(slot.percentage)}
            </span>
          </div>
        ))}
      </div>
    );
  }

  // Group ancestors cleanly under their historical region
  const visibleRegions = showAllRegions
    ? entry.regions
    : entry.regions.slice(0, 6);
  const hiddenRegionCount = entry.regions.length - visibleRegions.length;

  return (
    <div className="pl-1 sm:pl-6">
      {visibleRegions.length > 0 ? (
        <div className="divide-y divide-ink/8">
          {visibleRegions.map((reg) => {
            const regAncestors = reg.ancestorIds
              .map((id) => ancestorById.get(id))
              .filter((a): a is HeritageAncestor => Boolean(a))
              .sort((a, b) => b.percentage - a.percentage);

            const cleanRegion = reg.region.replace(
              /, (Norway|Netherlands|Italy|Germany|England|Slovenia)$/,
              "",
            );

            return (
              <div
                key={reg.region}
                className="grid grid-cols-1 gap-1.5 py-2.5 sm:grid-cols-[170px_1fr] sm:items-baseline sm:gap-4"
              >
                <div className="flex items-baseline justify-between gap-2 sm:justify-start">
                  <span className="font-medium text-ink text-xs">
                    {cleanRegion}
                  </span>
                  <span className="font-mono text-[11px] text-ink-muted tabular-nums">
                    {formatHeritagePercent(reg.percentage)}
                  </span>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {regAncestors.map((anc) => (
                    <button
                      key={anc.id}
                      type="button"
                      onClick={() => onSelectPerson(anc.id)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-ink/10 bg-white px-2.5 py-0.5 text-ink text-xs transition-colors hover:border-ink/30 hover:bg-parchment-50"
                    >
                      <VerificationDot
                        status={anc.verificationTier}
                        size="xs"
                      />
                      <span className="font-serif text-[12.5px]">
                        {anc.name}
                      </span>
                      <span className="font-mono text-[10px] text-ink-subtle tabular-nums">
                        {formatHeritagePercent(anc.percentage)}
                        {anc.occurrences > 1 ? ` ×${anc.occurrences}` : ""}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="flex flex-wrap gap-1.5 py-1">
          {entry.ancestors.map((anc) => (
            <button
              key={anc.id}
              type="button"
              onClick={() => onSelectPerson(anc.id)}
              className="inline-flex items-center gap-1.5 rounded-full border border-ink/10 bg-white px-2.5 py-0.5 text-ink text-xs transition-colors hover:border-ink/30"
            >
              <VerificationDot status={anc.verificationTier} size="xs" />
              <span className="font-serif text-[12.5px]">{anc.name}</span>
              <span className="font-mono text-[10px] text-ink-subtle tabular-nums">
                {formatHeritagePercent(anc.percentage)}
              </span>
            </button>
          ))}
        </div>
      )}

      {hiddenRegionCount > 0 && (
        <button
          type="button"
          onClick={() => setShowAllRegions(true)}
          className="mt-2 font-medium text-ink-muted text-xs underline decoration-ink/25 underline-offset-2 hover:text-ink"
        >
          Show {hiddenRegionCount} more{" "}
          {hiddenRegionCount === 1 ? "region" : "regions"}
        </button>
      )}
      {showAllRegions && entry.regions.length > 6 && (
        <button
          type="button"
          onClick={() => setShowAllRegions(false)}
          className="mt-2 font-medium text-ink-muted text-xs underline decoration-ink/25 underline-offset-2 hover:text-ink"
        >
          Show fewer regions
        </button>
      )}
    </div>
  );
}
