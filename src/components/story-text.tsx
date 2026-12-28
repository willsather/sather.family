"use client";

import { Fragment, useMemo } from "react";

import type { ArchiveIndex } from "@/lib/genealogy";
import { formatDisplayName } from "@/lib/genealogy";
import type { Person } from "@/lib/types";

import { PersonPill } from "./person-pill";

interface StoryTextProps {
  story: string;
  currentPerson: Person;
  index: ArchiveIndex;
  onSelectPerson: (personId: string) => void;
  className?: string;
  paragraphClassName?: string;
}

interface Candidate {
  alias: string;
  person: Person;
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function collectFamilyNeighborhood(
  person: Person,
  index: ArchiveIndex,
): Map<string, Person> {
  const map = new Map<string, Person>();
  const add = (p?: Person) => {
    if (p && p.id !== person.id) map.set(p.id, p);
  };

  const parents = index.parentsOf.get(person.id) ?? [];
  const children = index.childrenOf.get(person.id) ?? [];
  const spouses = (index.unionsOf.get(person.id) ?? []).map((u) => u.spouse);

  for (const p of [...parents, ...children, ...spouses]) add(p);

  // Siblings & aunts/uncles & grandparents
  for (const par of parents) {
    for (const sib of index.childrenOf.get(par.id) ?? []) {
      add(sib);
      for (const u of index.unionsOf.get(sib.id) ?? []) add(u.spouse);
      for (const neph of index.childrenOf.get(sib.id) ?? []) add(neph);
    }
    for (const gp of index.parentsOf.get(par.id) ?? []) {
      add(gp);
      for (const auntUncle of index.childrenOf.get(gp.id) ?? []) add(auntUncle);
    }
  }

  // Grandchildren, great-grandchildren, children-in-law & co-parents
  for (const child of children) {
    for (const u of index.unionsOf.get(child.id) ?? []) add(u.spouse);
    for (const coPar of index.parentsOf.get(child.id) ?? []) add(coPar);
    for (const gc of index.childrenOf.get(child.id) ?? []) {
      add(gc);
      for (const ggc of index.childrenOf.get(gc.id) ?? []) {
        add(ggc);
        for (const gggc of index.childrenOf.get(ggc.id) ?? []) add(gggc);
      }
    }
  }

  // Spouses' parents and children (stepchildren)
  for (const sp of spouses) {
    for (const spPar of index.parentsOf.get(sp.id) ?? []) add(spPar);
    for (const spChild of index.childrenOf.get(sp.id) ?? []) add(spChild);
    for (const spU of index.unionsOf.get(sp.id) ?? []) add(spU.spouse);
  }

  return map;
}

function buildAliasesForPerson(
  p: Person,
  isImmediateFamily: boolean,
): string[] {
  const out = new Set<string>();
  const add = (s?: string | null) => {
    const clean = s?.replace(/\s+/g, " ").trim();
    if (clean && clean.length >= 3) out.add(clean);
  };

  const full = [p.firstName, p.middleName, p.lastName]
    .filter(Boolean)
    .join(" ");
  const firstLast = `${p.firstName} ${p.lastName}`;
  add(full);
  add(firstLast);
  add(formatDisplayName(p));

  if (p.maidenName && p.maidenName !== p.lastName) {
    add(`${p.firstName} ${p.maidenName}`);
    if (p.middleName) {
      add(`${p.firstName} ${p.middleName} ${p.maidenName}`);
    }
    add(`${p.firstName} (${p.maidenName}) ${p.lastName}`);
  }

  if (p.nickname) {
    add(`${p.firstName} ('${p.nickname}') ${p.lastName}`);
    add(`${p.firstName} ("${p.nickname}") ${p.lastName}`);
    add(`${p.firstName} '${p.nickname}' ${p.lastName}`);
    add(`${p.nickname} ${p.lastName}`);
    if (p.maidenName) {
      add(`${p.firstName} ('${p.nickname}') ${p.maidenName}`);
      add(`${p.firstName} ("${p.nickname}") ${p.maidenName}`);
      add(`${p.nickname} ${p.maidenName}`);
    }
    if (p.middleName) {
      add(`${p.firstName} ${p.middleName} ('${p.nickname}') ${p.lastName}`);
      if (p.maidenName) {
        add(`${p.firstName} ${p.middleName} ('${p.nickname}') ${p.maidenName}`);
      }
    }
    if (isImmediateFamily && p.nickname.length >= 3) {
      add(p.nickname);
    }
  }

  // Honorific variants commonly used in archive prose
  for (const title of ["Dr.", "Col.", "Capt.", "Maj.", "Rev."]) {
    add(`${title} ${full}`);
    add(`${title} ${firstLast}`);
  }

  // First-name-only allowed ONLY for immediate relatives if unambiguous
  if (isImmediateFamily && p.firstName.length >= 3) {
    add(p.firstName);
  }

  return Array.from(out);
}

const STOP_SINGLE_WORDS = new Set([
  "May",
  "June",
  "April",
  "March",
  "August",
  "King",
  "Duke",
  "Earl",
  "Mark",
  "Mary",
  "John",
  "James",
  "William",
  "Thomas",
  "George",
  "Henry",
  "Frank",
  "Jack",
  "Gene",
  "Rose",
  "Anna",
  "Anne",
  "Hans",
  "Ole",
  "Lars",
  "Anders",
  "Peter",
  "Paul",
  "Will",
  "Bill",
  "Bob",
  "Tom",
  "Jim",
  "Joe",
  "Sam",
  "Art",
  "Bud",
  "Grace",
  "Hope",
  "Grant",
  "Stone",
  "Wood",
  "West",
  "North",
  "South",
  "East",
  "Young",
  "Green",
  "Brown",
  "White",
  "Black",
  "Smith",
  "Baker",
  "Miller",
  "Tune",
  "Bean",
  "Bell",
  "Bond",
  "Hill",
  "Hall",
  "Park",
  "Lake",
  "Lane",
  "Dale",
  "Clay",
  "Ford",
  "Rock",
  "Pine",
  "Long",
  "Little",
  "Short",
  "State",
  "County",
]);

function renderInlineSegment(
  text: string,
  regex: RegExp | null,
  aliasToPerson: Map<string, Person>,
  mentionedIds: Set<string>,
  onSelectPerson: (id: string) => void,
  keyPrefix: string,
) {
  if (!regex) return [text];

  const nodes: React.ReactNode[] = [];
  let lastIdx = 0;
  regex.lastIndex = 0;
  let match = regex.exec(text);

  while (match !== null) {
    const matched = match[0];
    const start = match.index;
    const person = aliasToPerson.get(matched.toLowerCase());
    if (!person || mentionedIds.has(person.id)) {
      match = regex.exec(text);
      continue;
    }

    // Show a clean inline pill on the first mention of each relative so prose stays calm & scannable.
    mentionedIds.add(person.id);

    if (start > lastIdx) {
      nodes.push(
        <Fragment key={`${keyPrefix}-t-${lastIdx}`}>
          {text.slice(lastIdx, start)}
        </Fragment>,
      );
    }

    // Consume an optional redundant parenthetical lifespan immediately following a matched name, e.g. " (1833–1921)"
    let end = start + matched.length;
    const rest = text.slice(end);
    const redundantYears = rest.match(
      /^\s*\((?:c\.\s*|b\.\s*|d\.\s*)?\d{4}(?:\s*[–—-]\s*(?:c\.\s*)?\d{4})?\)/,
    );
    if (redundantYears) {
      end += redundantYears[0].length;
      regex.lastIndex = end;
    }

    nodes.push(
      <PersonPill
        key={`${keyPrefix}-p-${start}-${person.id}`}
        personId={person.id}
        label={matched}
        person={person}
        onSelectPerson={onSelectPerson}
      />,
    );
    lastIdx = end;
    match = regex.exec(text);
  }

  if (lastIdx < text.length) {
    nodes.push(
      <Fragment key={`${keyPrefix}-t-end`}>{text.slice(lastIdx)}</Fragment>,
    );
  }
  return nodes;
}

export function StoryText({
  story,
  currentPerson,
  index,
  onSelectPerson,
  className = "space-y-3",
  paragraphClassName = "text-pretty text-ink/90 text-sm leading-relaxed",
}: StoryTextProps) {
  const { regex, aliasToPerson } = useMemo(() => {
    const neighborhood = collectFamilyNeighborhood(currentPerson, index);
    const immediateIds = new Set<string>([
      ...(index.parentsOf.get(currentPerson.id) ?? []).map((p) => p.id),
      ...(index.childrenOf.get(currentPerson.id) ?? []).map((p) => p.id),
      ...(index.unionsOf.get(currentPerson.id) ?? []).map((u) => u.spouse.id),
    ]);

    const aliasMap = new Map<string, Person | "AMBIGUOUS">();
    const register = (alias: string, p: Person) => {
      const key = alias.toLowerCase();
      const existing = aliasMap.get(key);
      if (!existing) {
        aliasMap.set(key, p);
      } else if (existing !== "AMBIGUOUS" && existing.id !== p.id) {
        aliasMap.set(key, "AMBIGUOUS");
      }
    };

    // 1. Family neighborhood (parents, spouses, children, siblings, grandparents, grandchildren, etc.)
    for (const p of neighborhood.values()) {
      const isImm = immediateIds.has(p.id);
      for (const alias of buildAliasesForPerson(p, isImm)) {
        const isSingleWord = !alias.includes(" ");
        if (isSingleWord && STOP_SINGLE_WORDS.has(alias)) continue;
        register(alias, p);
      }
    }

    // 2. Archive-wide multi-word full names (safe against homonyms via AMBIGUOUS guard)
    for (const p of index.byId.values()) {
      if (p.id === currentPerson.id || neighborhood.has(p.id)) continue;
      for (const alias of buildAliasesForPerson(p, false)) {
        if (!alias.includes(" ")) continue;
        register(alias, p);
      }
    }

    const candidates: Candidate[] = [];
    const cleanMap = new Map<string, Person>();
    for (const [key, val] of aliasMap.entries()) {
      if (val === "AMBIGUOUS") continue;
      // Avoid matching the current person's own first/last name
      if (
        key === currentPerson.firstName.toLowerCase() ||
        key ===
          `${currentPerson.firstName} ${currentPerson.lastName}`.toLowerCase()
      ) {
        continue;
      }
      cleanMap.set(key, val);
      candidates.push({ alias: key, person: val });
    }

    if (candidates.length === 0) {
      return { regex: null as RegExp | null, aliasToPerson: cleanMap };
    }

    candidates.sort((a, b) => b.alias.length - a.alias.length);
    const pattern = candidates.map((c) => escapeRegExp(c.alias)).join("|");
    // Word-boundary safe (handles Unicode names & apostrophe-possessives cleanly)
    const built = new RegExp(
      `(?<![\\p{L}\\p{N}])(?:${pattern})(?![\\p{L}\\p{N}])`,
      "giu",
    );
    return { regex: built, aliasToPerson: cleanMap };
  }, [currentPerson, index]);

  const paragraphs = useMemo(
    () =>
      story
        .split(/\n\s*\n/)
        .map((p) => p.trim())
        .filter(Boolean),
    [story],
  );

  const mentionedIds = new Set<string>();

  return (
    <div className={className}>
      {paragraphs.map((para, pIdx) => {
        // Support explicit [[personId|Label]] or [[personId]] tokens first, then auto-match names in plain segments
        const tokenRe = /\[\[([a-z0-9-]+)(?:\|([^\]]+))?\]\]/gi;
        const parts: React.ReactNode[] = [];
        let last = 0;
        let m = tokenRe.exec(para);
        while (m !== null) {
          if (m.index > last) {
            parts.push(
              ...renderInlineSegment(
                para.slice(last, m.index),
                regex,
                aliasToPerson,
                mentionedIds,
                onSelectPerson,
                `p${pIdx}-pre-${last}`,
              ),
            );
          }
          const pid = m[1];
          const target = index.byId.get(pid);
          if (target) {
            mentionedIds.add(target.id);
            parts.push(
              <PersonPill
                key={`p${pIdx}-tok-${m.index}-${pid}`}
                personId={target.id}
                label={m[2] ?? formatDisplayName(target)}
                person={target}
                onSelectPerson={onSelectPerson}
              />,
            );
          } else {
            parts.push(m[2] ?? m[0]);
          }
          last = m.index + m[0].length;
          m = tokenRe.exec(para);
        }
        if (last < para.length) {
          parts.push(
            ...renderInlineSegment(
              para.slice(last),
              regex,
              aliasToPerson,
              mentionedIds,
              onSelectPerson,
              `p${pIdx}-tail-${last}`,
            ),
          );
        }

        return (
          <p
            key={`para-${pIdx}-${para.slice(0, 16)}`}
            className={paragraphClassName}
          >
            {parts}
          </p>
        );
      })}
    </div>
  );
}
