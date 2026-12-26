"use client";

import { ChevronRight } from "lucide-react";
import { Fragment, useState } from "react";

import {
  formatHeritagePercent,
  type HeritageBreakdown,
  type HeritageCountryEntry,
} from "@/lib/heritage";

import { CountryFlag } from "./country-flag";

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
                      <td colSpan={3} className="px-3 py-3 sm:px-4">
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
  return (
    <div className="space-y-2.5 pl-6 text-xs">
      {entry.regions.length > 0 && (
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-ink-muted">
          <span className="font-medium text-[11px] text-ink-subtle uppercase tracking-wider">
            Regions
          </span>
          {entry.regions.map((reg) => (
            <span key={reg.region} className="tabular-nums">
              <span className="text-ink/85">{reg.region}</span>{" "}
              <span className="text-ink-subtle">
                ({formatHeritagePercent(reg.percentage)})
              </span>
            </span>
          ))}
        </div>
      )}

      {entry.ancestors.length > 0 && (
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1.5">
          <span className="font-medium text-[11px] text-ink-subtle uppercase tracking-wider">
            Ancestors
          </span>
          {entry.ancestors.map((anc) => (
            <button
              key={anc.id}
              type="button"
              onClick={() => onSelectPerson(anc.id)}
              className="inline-flex items-baseline gap-1 text-ink underline decoration-ink/25 underline-offset-2 transition-colors hover:decoration-ink"
            >
              <span className="font-serif text-[13px]">{anc.name}</span>
              <span className="font-mono text-[10px] text-ink-muted tabular-nums">
                {formatHeritagePercent(anc.percentage)}
                {anc.occurrences > 1 ? ` ×${anc.occurrences}` : ""}
              </span>
            </button>
          ))}
        </div>
      )}

      {entry.missingSlots && entry.missingSlots.length > 0 && (
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1.5">
          <span className="font-medium text-[11px] text-ink-subtle uppercase tracking-wider">
            Open gaps
          </span>
          {entry.missingSlots.map((slot) => (
            <button
              key={`${slot.childId}-${slot.role}-${slot.generation}`}
              type="button"
              onClick={() => onSelectPerson(slot.childId)}
              className="inline-flex items-baseline gap-1 text-ink underline decoration-ink/25 underline-offset-2 transition-colors hover:decoration-ink"
            >
              <span>
                {slot.role} of {slot.childName}
              </span>
              <span className="font-mono text-[10px] text-ink-muted tabular-nums">
                {formatHeritagePercent(slot.percentage)}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
