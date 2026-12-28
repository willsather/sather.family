"use client";

import { ChevronRight } from "lucide-react";
import { Fragment, useMemo, useState } from "react";

import {
  type ArchiveIndex,
  formatDisplayName,
  formatLifespan,
  getInitials,
} from "@/lib/genealogy";
import {
  extractMilitaryProfile,
  MILITARY_BRANCH_LABELS,
  type MilitaryBranchCode,
  type MilitaryProfile,
} from "@/lib/military";
import type { Artifact, FamilyArchive, Person } from "@/lib/types";

import { MilitaryBadge } from "../military-badge";

interface MilitaryOverviewProps {
  archive: FamilyArchive;
  index: ArchiveIndex;
  onSelectPerson: (personId: string) => void;
}

interface ServicememberEntry {
  person: Person;
  profile: MilitaryProfile;
}

interface MilitaryGroup {
  key: string;
  label: string;
  branchBadge: MilitaryBranchCode;
  color: string;
  summary: string;
  members: ServicememberEntry[];
  percentage: number;
}

const BRANCH_COLORS: Record<MilitaryBranchCode, string> = {
  "continental-militia": "#B69358",
  "us-army": "#3E563E",
  "union-army": "#2A4B7C",
  "us-navy": "#14315B",
  "confederate-army": "#6B727C",
  "us-air-force": "#2E62AD",
  "us-marines": "#9E2A3B",
  "european-military": "#C77832",
  "us-military": "#586E8C",
};

const CONFLICT_ORDER = [
  "Colonial Militia",
  "Revolutionary War",
  "War of 1812",
  "Black Hawk War",
  "1830s Civic Guard",
  "Civil War",
  "Spanish-American War",
  "World War I",
  "World War II",
  "Korean War",
  "Cold War Era",
  "Vietnam Era",
  "Peacetime / Other Service",
];

const CONFLICT_COLORS: Record<string, string> = {
  "Revolutionary War": "#B69358",
  "Colonial Militia": "#9C7B47",
  "War of 1812": "#7E6B4F",
  "Black Hawk War": "#8E7A5B",
  "1830s Civic Guard": "#C77832",
  "Civil War": "#2A4B7C",
  "Spanish-American War": "#5F7458",
  "World War I": "#4C634B",
  "World War II": "#1E3A5F",
  "Korean War": "#2B567C",
  "Cold War Era": "#3C6E9C",
  "Vietnam Era": "#3A5F49",
  "Peacetime / Other Service": "#7D786E",
};

export function MilitaryOverview({
  archive,
  index,
  onSelectPerson,
}: MilitaryOverviewProps) {
  const [groupBy, setGroupBy] = useState<"branch" | "conflict">("branch");
  const [expandedKey, setExpandedKey] = useState<string | null>(null);

  const servicemembers = useMemo<ServicememberEntry[]>(() => {
    const artsByPerson = new Map<string, Artifact[]>();
    for (const a of archive.artifacts) {
      for (const pid of a.personIds) {
        const list = artsByPerson.get(pid) ?? [];
        list.push(a);
        artsByPerson.set(pid, list);
      }
    }

    const entries: ServicememberEntry[] = [];
    for (const person of archive.people) {
      const profile = extractMilitaryProfile(
        person,
        index.eventsOf.get(person.id) ?? [],
        artsByPerson.get(person.id) ?? [],
      );
      if (profile) entries.push({ person, profile });
    }

    entries.sort(
      (a, b) => (a.person.birthYear ?? 9999) - (b.person.birthYear ?? 9999),
    );
    return entries;
  }, [archive.artifacts, archive.people, index.eventsOf]);

  const groups = useMemo<MilitaryGroup[]>(() => {
    const total = servicemembers.length || 1;
    if (groupBy === "branch") {
      const map = new Map<MilitaryBranchCode, ServicememberEntry[]>();
      for (const entry of servicemembers) {
        const arr = map.get(entry.profile.branchCode) ?? [];
        arr.push(entry);
        map.set(entry.profile.branchCode, arr);
      }
      return Array.from(map.entries())
        .map(([code, members]) => {
          const conflicts = Array.from(
            new Set(
              members
                .map((m) => m.profile.conflict)
                .filter((c): c is string => Boolean(c)),
            ),
          );
          return {
            key: code,
            label: MILITARY_BRANCH_LABELS[code],
            branchBadge: code,
            color: BRANCH_COLORS[code] ?? "#586E8C",
            summary: conflicts.slice(0, 3).join(", ") || "Documented service",
            members,
            percentage: (members.length / total) * 100,
          };
        })
        .sort((a, b) => b.members.length - a.members.length);
    }

    const map = new Map<string, ServicememberEntry[]>();
    for (const entry of servicemembers) {
      const conflict = entry.profile.conflict ?? "Peacetime / Other Service";
      const arr = map.get(conflict) ?? [];
      arr.push(entry);
      map.set(conflict, arr);
    }
    return Array.from(map.entries())
      .map(([conflict, members]) => {
        // Pick the most common branch icon for this era
        const branchCounts = new Map<MilitaryBranchCode, number>();
        for (const m of members) {
          branchCounts.set(
            m.profile.branchCode,
            (branchCounts.get(m.profile.branchCode) ?? 0) + 1,
          );
        }
        const topBranch =
          Array.from(branchCounts.entries()).sort(
            (a, b) => b[1] - a[1],
          )[0]?.[0] ?? "us-military";
        const branches = Array.from(
          new Set(members.map((m) => m.profile.branchLabel)),
        );
        return {
          key: conflict,
          label: conflict,
          branchBadge: topBranch,
          color: CONFLICT_COLORS[conflict] ?? "#586E8C",
          summary: branches.slice(0, 3).join(", "),
          members,
          percentage: (members.length / total) * 100,
        };
      })
      .sort((a, b) => {
        const ia = CONFLICT_ORDER.indexOf(a.key);
        const ib = CONFLICT_ORDER.indexOf(b.key);
        if (ia !== -1 && ib !== -1) return ia - ib;
        return b.members.length - a.members.length;
      });
  }, [groupBy, servicemembers]);

  if (servicemembers.length === 0) return null;

  return (
    <section className="rounded-3xl border border-ink/10 bg-white p-5 shadow-sm sm:p-7">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-serif text-2xl text-ink">Military service</h2>
          <p className="mt-0.5 text-ink-muted text-xs">
            {servicemembers.length} documented servicemembers &amp; veterans
            across {groups.length} {groupBy === "branch" ? "branches" : "eras"}
          </p>
        </div>

        <div className="inline-flex self-start rounded-full border border-ink/12 bg-parchment-100 p-0.5 text-xs sm:self-auto">
          <button
            type="button"
            onClick={() => {
              setGroupBy("branch");
              setExpandedKey(null);
            }}
            className={`rounded-full px-3 py-1.5 font-medium transition-colors ${
              groupBy === "branch"
                ? "bg-white text-ink shadow-xs"
                : "text-ink-muted hover:text-ink"
            }`}
          >
            By branch
          </button>
          <button
            type="button"
            onClick={() => {
              setGroupBy("conflict");
              setExpandedKey(null);
            }}
            className={`rounded-full px-3 py-1.5 font-medium transition-colors ${
              groupBy === "conflict"
                ? "bg-white text-ink shadow-xs"
                : "text-ink-muted hover:text-ink"
            }`}
          >
            By conflict
          </button>
        </div>
      </div>

      <div className="mt-5 w-full">
        {/* Proportional stacked bar matching HeritageTable */}
        <div
          className="flex h-2 w-full overflow-hidden rounded-full bg-parchment-200"
          role="img"
          aria-label="Military service distribution"
        >
          {groups.map((g) => (
            <div
              key={g.key}
              style={{
                width: `${g.percentage}%`,
                backgroundColor: g.color,
              }}
              title={`${g.label}: ${g.members.length}`}
              className="h-full border-white/60 border-r transition-all duration-300 last:border-r-0"
            />
          ))}
        </div>

        {/* Clean expandable table matching HeritageTable */}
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
                          <MilitaryBadge branch={g.branchBadge} size={13} />
                          <span className="font-medium text-ink text-sm">
                            {g.label}
                          </span>
                        </div>
                      </td>

                      <td className="hidden py-3 pr-4 text-ink-muted text-xs sm:table-cell">
                        <span className="line-clamp-1">{g.summary}</span>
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
                            {g.members.length}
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
                            {g.members.map(({ person, profile }) => {
                              const details = [
                                groupBy === "branch"
                                  ? profile.conflict
                                  : profile.branchLabel,
                                profile.rank,
                                profile.unit,
                                profile.years,
                              ]
                                .filter(Boolean)
                                .join(" · ");
                              return (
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
                                      <div className="flex items-center gap-1.5">
                                        <MilitaryBadge
                                          branch={profile.branchCode}
                                          size={10}
                                        />
                                        <span className="truncate font-serif text-ink text-sm">
                                          {formatDisplayName(person)}
                                        </span>
                                      </div>
                                      <div className="truncate text-[11px] text-ink-muted tabular-nums">
                                        {details || formatLifespan(person)}
                                      </div>
                                    </div>
                                  </div>
                                  <span className="shrink-0 font-mono text-[10.5px] text-ink-subtle tabular-nums">
                                    {formatLifespan(person)}
                                  </span>
                                </button>
                              );
                            })}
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
