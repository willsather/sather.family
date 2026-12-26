"use client";

import { useMemo } from "react";

import {
  type ArchiveIndex,
  formatDisplayName,
  formatLifespan,
  getInitials,
  getOrderedParents,
  getVerificationTier,
} from "@/lib/genealogy";
import type { Person } from "@/lib/types";

interface PedigreeViewProps {
  index: ArchiveIndex;
  rootId: string;
  maxGenerations: number;
  colorMode: "lineage" | "confidence";
  selectedPersonId: string | null;
  onSelectPerson: (personId: string) => void;
}

interface GenColumn {
  generation: number;
  label: string;
  people: Array<{ person: Person; branch: "paternal" | "maternal" | "root" }>;
}

const GEN_LABELS = [
  "Focus",
  "Parents",
  "Grandparents",
  "Great-Grandparents",
  "2x Great-Grandparents",
  "3x Great-Grandparents",
  "4x Great-Grandparents",
  "5x Great-Grandparents",
  "6x Great-Grandparents",
];

export function PedigreeView({
  index,
  rootId,
  maxGenerations,
  colorMode,
  selectedPersonId,
  onSelectPerson,
}: PedigreeViewProps) {
  const rootPerson = index.byId.get(rootId);

  const columns = useMemo<GenColumn[]>(() => {
    const root = index.byId.get(rootId);
    if (!root) return [];

    const cols: GenColumn[] = [
      {
        generation: 0,
        label: GEN_LABELS[0],
        people: [{ person: root, branch: "root" }],
      },
    ];

    let frontier: Array<{ person: Person; branch: "paternal" | "maternal" }> =
      [];
    const [f, m] = getOrderedParents(index, root.id);
    if (f) frontier.push({ person: f, branch: "paternal" });
    if (m) frontier.push({ person: m, branch: "maternal" });

    for (let g = 1; g <= maxGenerations && frontier.length > 0; g++) {
      const seen = new Set<string>();
      const unique = frontier.filter((item) => {
        if (seen.has(item.person.id)) return false;
        seen.add(item.person.id);
        return true;
      });

      cols.push({
        generation: g,
        label: GEN_LABELS[g] ?? `Generation ${g}`,
        people: unique,
      });

      const next: Array<{ person: Person; branch: "paternal" | "maternal" }> =
        [];
      for (const item of unique) {
        const [pf, pm] = getOrderedParents(index, item.person.id);
        if (pf) next.push({ person: pf, branch: item.branch });
        if (pm) next.push({ person: pm, branch: item.branch });
      }
      frontier = next;
    }

    return cols;
  }, [index, rootId, maxGenerations]);

  const spouses = rootPerson ? (index.unionsOf.get(rootPerson.id) ?? []) : [];
  const siblings = useMemo(() => {
    if (!rootPerson) return [];
    const parents = index.parentsOf.get(rootPerson.id) ?? [];
    const map = new Map<string, Person>();
    for (const p of parents) {
      for (const c of index.childrenOf.get(p.id) ?? []) {
        if (c.id !== rootPerson.id) map.set(c.id, c);
      }
    }
    return Array.from(map.values());
  }, [index, rootPerson]);

  const children = rootPerson
    ? (index.childrenOf.get(rootPerson.id) ?? [])
    : [];

  return (
    <div className="h-full w-full overflow-auto bg-parchment-100 px-6 pt-24 pb-28">
      <div className="mx-auto max-w-[1600px]">
        {/* immediate family bar (spouses, siblings, children) */}
        {(spouses.length > 0 || siblings.length > 0 || children.length > 0) && (
          <div className="mb-8 flex flex-wrap items-center gap-3 rounded-2xl border border-ink/8 bg-white/80 p-4">
            <span className="font-medium text-ink-muted text-xs uppercase">
              Immediate family
            </span>
            {spouses.map(({ spouse, union }) => (
              <button
                key={union.id}
                type="button"
                onClick={() => onSelectPerson(spouse.id)}
                className="flex items-center gap-2 rounded-full border border-ink/10 bg-parchment-100 px-3 py-1.5 text-xs transition-colors hover:bg-parchment-200"
              >
                <span className="text-ink-muted">Spouse:</span>
                <span className="font-serif text-ink text-sm">
                  {formatDisplayName(spouse)}
                </span>
              </button>
            ))}
            {siblings.map((sib) => (
              <button
                key={sib.id}
                type="button"
                onClick={() => onSelectPerson(sib.id)}
                className="flex items-center gap-2 rounded-full border border-ink/10 bg-parchment-100 px-3 py-1.5 text-xs transition-colors hover:bg-parchment-200"
              >
                <span className="text-ink-muted">Sibling:</span>
                <span className="font-serif text-ink text-sm">
                  {formatDisplayName(sib)}
                </span>
              </button>
            ))}
            {children.map((child) => (
              <button
                key={child.id}
                type="button"
                onClick={() => onSelectPerson(child.id)}
                className="flex items-center gap-2 rounded-full border border-ink/10 bg-parchment-100 px-3 py-1.5 text-xs transition-colors hover:bg-parchment-200"
              >
                <span className="text-ink-muted">Child:</span>
                <span className="font-serif text-ink text-sm">
                  {formatDisplayName(child)}
                </span>
              </button>
            ))}
          </div>
        )}

        {/* horizontal generation columns */}
        <div className="flex gap-5 overflow-x-auto pb-4">
          {columns.map((col) => (
            <div key={col.generation} className="w-64 shrink-0">
              <div className="mb-3 flex items-baseline justify-between px-1">
                <h3 className="font-medium text-ink-muted text-xs uppercase">
                  {col.label}
                </h3>
                <span className="text-ink-subtle text-xs tabular-nums">
                  {col.people.length}
                </span>
              </div>
              <div className="space-y-2.5">
                {col.people.map(({ person, branch }) => {
                  const selected = selectedPersonId === person.id;
                  const tier = getVerificationTier(person);
                  const tone =
                    colorMode === "confidence"
                      ? tier === "confirmed"
                        ? "bg-[#DFEFE2]"
                        : tier === "likely"
                          ? "bg-[#F8E9C2]"
                          : "bg-[#F6D6D2]"
                      : branch === "paternal"
                        ? "bg-[#EFE9DE]"
                        : branch === "maternal"
                          ? "bg-[#E2ECF3]"
                          : "bg-white";
                  return (
                    <button
                      key={person.id}
                      type="button"
                      onClick={() => onSelectPerson(person.id)}
                      className={`flex w-full items-center gap-3 rounded-2xl border p-3 text-left transition-colors ${tone} ${
                        selected
                          ? "border-ink shadow-sm"
                          : "border-ink/8 hover:border-ink/25"
                      }`}
                    >
                      <div className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white/80 font-serif text-ink-muted text-sm italic">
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
                      <div className="min-w-0 flex-1">
                        <div className="truncate font-serif text-base text-ink">
                          {formatDisplayName(person)}
                        </div>
                        <div className="truncate text-ink-muted text-xs tabular-nums">
                          {formatLifespan(person)}
                        </div>
                        {person.birthPlace && (
                          <div className="truncate text-[11px] text-ink-subtle">
                            {person.birthPlace}
                          </div>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
