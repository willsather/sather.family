import type { FamilyArchive, LifeEvent, Person, UnionLink } from "./types";

export type LineageQuadrant = 0 | 1 | 2 | 3;

export type VerificationTier = "confirmed" | "likely" | "needs_check";

export interface FanWedge {
  key: string;
  person: Person;
  generation: number; // 1 = parents, 2 = grandparents, etc.
  slot: number; // 0-indexed within generation
  totalSlots: number;
  startAngle: number; // degrees, 0 = straight up (-90 in svg coords)
  endAngle: number;
  innerRadius: number;
  outerRadius: number;
  quadrant: LineageQuadrant;
  linkConfidence: string;
  verificationTier: VerificationTier;
}

export interface EmptyFanSlot {
  key: string;
  childId: string;
  childName: string;
  role: "Father" | "Mother";
  generation: number;
  slot: number;
  totalSlots: number;
  startAngle: number;
  endAngle: number;
  innerRadius: number;
  outerRadius: number;
  quadrant: LineageQuadrant;
}

export interface FamilyPath {
  personIds: string[];
  label: string;
  steps: string[];
}

export interface PlaceCluster {
  id: string;
  label: string;
  country: string;
  lat: number;
  lng: number;
  people: Person[];
  events: Array<{
    person: Person;
    title: string;
    year: number | null;
    type: string;
  }>;
}

export interface MigrationRoute {
  id: string;
  fromLabel: string;
  toLabel: string;
  fromLat: number;
  fromLng: number;
  toLat: number;
  toLng: number;
  familySide: string;
  label: string;
  year: number | null;
}

export function formatFullName(p: Person): string {
  const parts = [p.firstName, p.middleName, p.lastName].filter(Boolean);
  return parts.join(" ");
}

export function formatDisplayName(p: Person): string {
  if (p.maidenName && p.maidenName !== p.lastName) {
    return `${p.firstName} ${p.lastName}`;
  }
  return `${p.firstName} ${p.lastName}`;
}

export function formatNameWithMaiden(p: Person): string {
  const base = [p.firstName, p.middleName, p.lastName]
    .filter(Boolean)
    .join(" ");
  if (p.maidenName && p.maidenName !== p.lastName) {
    return `${base} (née ${p.maidenName})`;
  }
  return base;
}

export function formatLifespan(p: Person): string {
  const bPrefix = p.birthDateApprox ? "c. " : "";
  const dPrefix = p.deathDateApprox ? "c. " : "";

  if (p.birthYear && p.deathYear) {
    return `${bPrefix}${p.birthYear} – ${dPrefix}${p.deathYear}`;
  }
  if (p.birthYear && p.isLiving) {
    return `Born ${bPrefix}${p.birthYear}`;
  }
  if (p.birthYear && !p.isLiving) {
    return `Born ${bPrefix}${p.birthYear}`;
  }
  if (p.deathYear) {
    return `d. ${dPrefix}${p.deathYear}`;
  }
  return p.isLiving ? "Living" : "Dates unknown";
}

export function getInitials(p: Person): string {
  const a = p.firstName.trim()[0] ?? "";
  const b = p.lastName.trim()[0] ?? "";
  return `${a}${b}`.toUpperCase();
}

export interface ArchiveIndex {
  byId: Map<string, Person>;
  parentsOf: Map<string, Person[]>;
  childrenOf: Map<string, Person[]>;
  parentChildConfidence: Map<string, string>;
  parentChildType: Map<string, string>;
  unionsOf: Map<string, Array<{ union: UnionLink; spouse: Person }>>;
  eventsOf: Map<string, LifeEvent[]>;
}

export function getParentChildConfidence(
  index: ArchiveIndex,
  parentId: string,
  childId: string,
): string | undefined {
  return index.parentChildConfidence.get(`${parentId}->${childId}`);
}

export function getParentChildType(
  index: ArchiveIndex,
  parentId: string,
  childId: string,
): string {
  return index.parentChildType.get(`${parentId}->${childId}`) ?? "biological";
}

export type SiblingKind = "full" | "half" | "step";

export interface ClassifiedSibling {
  person: Person;
  kind: SiblingKind;
  label: string | null;
}

/**
 * Classifies all full siblings, half-siblings, and step-siblings for a person.
 * - Full: shares both biological parents (or shares the sole recorded biological parent with no conflicting parent)
 * - Half: shares 1 biological parent while at least one sibling has a different biological parent (or step-parent link)
 * - Step: shares 0 biological parents, connected via a step-parent link or a marriage between their parents
 */
export function classifySiblings(
  index: ArchiveIndex,
  personId: string,
): ClassifiedSibling[] {
  const allParents = index.parentsOf.get(personId) ?? [];
  const bioParents = new Set(
    allParents
      .filter((p) => getParentChildType(index, p.id, personId) === "biological")
      .map((p) => p.id),
  );
  const nonBioParents = new Set(
    allParents
      .filter((p) => getParentChildType(index, p.id, personId) !== "biological")
      .map((p) => p.id),
  );

  // Gather candidate siblings from all parents + spouses of biological parents
  const candidates = new Map<string, Person>();
  for (const p of allParents) {
    for (const c of index.childrenOf.get(p.id) ?? []) {
      if (c.id !== personId) candidates.set(c.id, c);
    }
    for (const { union, spouse } of index.unionsOf.get(p.id) ?? []) {
      if (union.status === "unmarried") continue;
      for (const c of index.childrenOf.get(spouse.id) ?? []) {
        if (c.id !== personId) candidates.set(c.id, c);
      }
    }
  }

  const results: ClassifiedSibling[] = [];
  for (const cand of candidates.values()) {
    const cParents = index.parentsOf.get(cand.id) ?? [];
    const cBio = new Set(
      cParents
        .filter(
          (p) => getParentChildType(index, p.id, cand.id) === "biological",
        )
        .map((p) => p.id),
    );
    const cNonBio = new Set(
      cParents
        .filter(
          (p) => getParentChildType(index, p.id, cand.id) !== "biological",
        )
        .map((p) => p.id),
    );

    let sharedBio = 0;
    for (const pid of bioParents) {
      if (cBio.has(pid)) sharedBio += 1;
    }

    // Children adopted by the same parents are siblings (not step-siblings)
    const adoptedParents = new Set(
      allParents
        .filter((p) => getParentChildType(index, p.id, personId) === "adopted")
        .map((p) => p.id),
    );
    const cAdopted = new Set(
      cParents
        .filter((p) => getParentChildType(index, p.id, cand.id) === "adopted")
        .map((p) => p.id),
    );
    let sharedAdopted = 0;
    for (const pid of adoptedParents) {
      if (cAdopted.has(pid)) sharedAdopted += 1;
    }

    let kind: SiblingKind;
    if (sharedBio >= 2 || sharedAdopted >= 2) {
      kind = "full";
    } else if (sharedBio === 1 || sharedAdopted === 1) {
      // Check if either person has a second biological parent that differs, OR a step-parent link
      const hasOtherBio =
        Array.from(bioParents).some((id) => !cBio.has(id)) ||
        Array.from(cBio).some((id) => !bioParents.has(id));
      const hasStepLink =
        Array.from(nonBioParents).some((id) => !adoptedParents.has(id)) ||
        Array.from(cNonBio).some((id) => !cAdopted.has(id));
      kind = hasOtherBio || hasStepLink ? "half" : "full";
    } else {
      kind = "step";
    }

    const sexNoun =
      cand.sex === "Male"
        ? "brother"
        : cand.sex === "Female"
          ? "sister"
          : "sibling";
    const label =
      kind === "half"
        ? `Half-${sexNoun}`
        : kind === "step"
          ? `Step-${sexNoun}`
          : null;

    results.push({ person: cand, kind, label });
  }

  const order: Record<SiblingKind, number> = { full: 0, half: 1, step: 2 };
  results.sort((a, b) => {
    if (order[a.kind] !== order[b.kind]) return order[a.kind] - order[b.kind];
    return (a.person.birthYear ?? 9999) - (b.person.birthYear ?? 9999);
  });
  return results;
}

export function buildArchiveIndex(archive: FamilyArchive): ArchiveIndex {
  const byId = new Map<string, Person>();
  for (const p of archive.people) {
    byId.set(p.id, p);
  }

  const parentsOf = new Map<string, Person[]>();
  const childrenOf = new Map<string, Person[]>();
  const parentChildConfidence = new Map<string, string>();
  const parentChildType = new Map<string, string>();

  for (const rel of archive.parentChild) {
    const parent = byId.get(rel.parentId);
    const child = byId.get(rel.childId);
    if (!parent || !child) continue;
    parentChildConfidence.set(
      `${parent.id}->${child.id}`,
      rel.confidence ?? "verified",
    );
    parentChildType.set(
      `${parent.id}->${child.id}`,
      rel.relationshipType ?? "biological",
    );

    const pList = parentsOf.get(child.id) ?? [];
    if (!pList.some((x) => x.id === parent.id)) {
      pList.push(parent);
      parentsOf.set(child.id, pList);
    }

    const cList = childrenOf.get(parent.id) ?? [];
    if (!cList.some((x) => x.id === child.id)) {
      cList.push(child);
      childrenOf.set(parent.id, cList);
    }
  }

  // keep father first, mother second for consistent left/right fan placement
  for (const [, list] of parentsOf) {
    list.sort((a, b) => {
      if (a.sex === "Male" && b.sex !== "Male") return -1;
      if (a.sex !== "Male" && b.sex === "Male") return 1;
      return a.id.localeCompare(b.id);
    });
  }

  for (const [, list] of childrenOf) {
    list.sort((a, b) => (a.birthYear ?? 9999) - (b.birthYear ?? 9999));
  }

  const unionsOf = new Map<
    string,
    Array<{ union: UnionLink; spouse: Person }>
  >();
  for (const u of archive.unions) {
    const p1 = byId.get(u.person1Id);
    const p2 = byId.get(u.person2Id);
    if (!p1 || !p2) continue;

    const l1 = unionsOf.get(p1.id) ?? [];
    l1.push({ union: u, spouse: p2 });
    unionsOf.set(p1.id, l1);

    const l2 = unionsOf.get(p2.id) ?? [];
    l2.push({ union: u, spouse: p1 });
    unionsOf.set(p2.id, l2);
  }

  const eventsOf = new Map<string, LifeEvent[]>();
  for (const ev of archive.lifeEvents) {
    const list = eventsOf.get(ev.personId) ?? [];
    list.push(ev);
    eventsOf.set(ev.personId, list);
  }

  return {
    byId,
    parentsOf,
    childrenOf,
    parentChildConfidence,
    parentChildType,
    unionsOf,
    eventsOf,
  };
}

export function getOrderedParents(
  index: ArchiveIndex,
  personId: string,
): [Person | null, Person | null] {
  const parents = (index.parentsOf.get(personId) ?? []).filter(
    (p) => getParentChildType(index, p.id, personId) === "biological",
  );
  if (parents.length === 0) return [null, null];
  if (parents.length === 1) {
    return parents[0].sex === "Female"
      ? [null, parents[0]]
      : [parents[0], null];
  }
  return [parents[0], parents[1]];
}

// matches the 4 muted archival lineage tones from the reference screenshots
export const QUADRANT_PALETTE: Record<
  LineageQuadrant,
  { base: [number, number, number]; label: string }
> = {
  0: { base: [219, 206, 187], label: "Paternal Paternal" }, // warm sand
  1: { base: [195, 223, 198], label: "Paternal Maternal" }, // soft botanical sage
  2: { base: [190, 211, 226], label: "Maternal Paternal" }, // soft archival slate
  3: { base: [225, 194, 194], label: "Maternal Maternal" }, // dusty rose
};

export function getWedgeFill(
  quadrant: LineageQuadrant,
  generation: number,
  isHovered: boolean,
  isSelected: boolean,
): string {
  const [r, g, b] = QUADRANT_PALETTE[quadrant].base;
  // gently soften outer rings toward warm parchment while preserving color legibility
  const t = Math.min((generation - 1) * 0.085, 0.52);
  let nr = Math.round(r + (248 - r) * t);
  let ng = Math.round(g + (246 - g) * t);
  let nb = Math.round(b + (240 - b) * t);

  if (isSelected) {
    nr = Math.max(0, nr - 26);
    ng = Math.max(0, ng - 26);
    nb = Math.max(0, nb - 26);
  } else if (isHovered) {
    nr = Math.max(0, nr - 14);
    ng = Math.max(0, ng - 14);
    nb = Math.max(0, nb - 14);
  }

  return `rgb(${nr}, ${ng}, ${nb})`;
}

export function getVerificationTier(
  person: Person,
  linkConfidence?: string | null,
): VerificationTier {
  const notes = person.notes ?? "";
  if (
    person.confidence === "needs_confirmation" ||
    linkConfidence === "needs_confirmation" ||
    notes.includes("[Family disputed")
  ) {
    return "needs_check";
  }
  if (person.confidence === "probable" || linkConfidence === "probable") {
    return "likely";
  }
  return "confirmed";
}

const CONFIDENCE_PALETTE: Record<
  VerificationTier,
  { base: [number, number, number]; label: string }
> = {
  confirmed: { base: [164, 206, 173], label: "Confirmed" },
  likely: { base: [242, 209, 134], label: "Likely" },
  needs_check: { base: [235, 168, 160], label: "Needs confirmation" },
};

export function getConfidenceWedgeFill(
  tier: VerificationTier,
  generation: number,
  isHovered: boolean,
  isSelected: boolean,
): string {
  const [r, g, b] = CONFIDENCE_PALETTE[tier].base;
  const t = Math.min((generation - 1) * 0.055, 0.34);
  let nr = Math.round(r + (248 - r) * t);
  let ng = Math.round(g + (246 - g) * t);
  let nb = Math.round(b + (240 - b) * t);

  if (isSelected) {
    nr = Math.max(0, nr - 28);
    ng = Math.max(0, ng - 28);
    nb = Math.max(0, nb - 28);
  } else if (isHovered) {
    nr = Math.max(0, nr - 16);
    ng = Math.max(0, ng - 16);
    nb = Math.max(0, nb - 16);
  }

  return `rgb(${nr}, ${ng}, ${nb})`;
}

export function getRingRadii(generation: number): {
  inner: number;
  outer: number;
} {
  // gen 1 starts outside root portrait medallion
  const baseRadius = 112;
  let inner = baseRadius;
  for (let g = 1; g < generation; g++) {
    inner += ringThickness(g);
  }
  return { inner, outer: inner + ringThickness(generation) };
}

function ringThickness(generation: number): number {
  if (generation === 1) return 86;
  if (generation === 2) return 96;
  if (generation === 3) return 108;
  if (generation === 4) return 114;
  if (generation === 5) return 118;
  if (generation === 6) return 116;
  return 108;
}

export function buildFanChartWedges(
  index: ArchiveIndex,
  rootId: string,
  maxGenerations: number,
  combinedSpouseId?: string | null,
): {
  wedges: FanWedge[];
  emptySlots: EmptyFanSlot[];
  maxObservedGen: number;
  outerMostRadius: number;
} {
  const wedges: FanWedge[] = [];
  const emptySlots: EmptyFanSlot[] = [];
  let maxObservedGen = 0;
  const totalSpan = 216; // -108 deg to +108 deg, matches the wide graceful fan arc
  const startDeg = -totalSpan / 2;

  const pushEmpty = (
    child: Person,
    role: "Father" | "Mother",
    generation: number,
    slot: number,
    totalSlots: number,
    quadrant: LineageQuadrant,
  ) => {
    if (generation > maxGenerations) return;
    const span = totalSpan / totalSlots;
    const wStart = startDeg + slot * span;
    const wEnd = wStart + span;
    const { inner, outer } = getRingRadii(generation);
    emptySlots.push({
      key: `empty-${child.id}-${role}-${generation}-${slot}`,
      childId: child.id,
      childName: formatDisplayName(child),
      role,
      generation,
      slot,
      totalSlots,
      startAngle: wStart,
      endAngle: wEnd,
      innerRadius: inner,
      outerRadius: outer,
      quadrant,
    });
  };

  const walk = (
    person: Person,
    childId: string,
    generation: number,
    slot: number,
    totalSlots: number,
    quadrant: LineageQuadrant,
  ) => {
    if (generation > maxGenerations) return;
    if (generation > maxObservedGen) maxObservedGen = generation;

    const span = totalSpan / totalSlots;
    const wStart = startDeg + slot * span;
    const wEnd = wStart + span;
    const { inner, outer } = getRingRadii(generation);
    const linkConfidence =
      index.parentChildConfidence.get(`${person.id}->${childId}`) ?? "verified";

    wedges.push({
      key: `${person.id}-${generation}-${slot}`,
      person,
      generation,
      slot,
      totalSlots,
      startAngle: wStart,
      endAngle: wEnd,
      innerRadius: inner,
      outerRadius: outer,
      quadrant,
      linkConfidence,
      verificationTier: getVerificationTier(person, linkConfidence),
    });

    if (generation < maxGenerations) {
      const [father, mother] = getOrderedParents(index, person.id);
      const nextFatherQuad: LineageQuadrant =
        !combinedSpouseId && generation === 1 ? (slot === 0 ? 0 : 2) : quadrant;
      const nextMotherQuad: LineageQuadrant =
        !combinedSpouseId && generation === 1 ? (slot === 0 ? 1 : 3) : quadrant;

      if (father) {
        walk(
          father,
          person.id,
          generation + 1,
          slot * 2,
          totalSlots * 2,
          nextFatherQuad,
        );
      } else {
        pushEmpty(
          person,
          "Father",
          generation + 1,
          slot * 2,
          totalSlots * 2,
          nextFatherQuad,
        );
      }
      if (mother) {
        walk(
          mother,
          person.id,
          generation + 1,
          slot * 2 + 1,
          totalSlots * 2,
          nextMotherQuad,
        );
      } else {
        pushEmpty(
          person,
          "Mother",
          generation + 1,
          slot * 2 + 1,
          totalSlots * 2,
          nextMotherQuad,
        );
      }
    }
  };

  if (combinedSpouseId) {
    // unified sather family view: will & allison share the center medallion;
    // gen 1 holds all 4 parents across the 4 archival color quadrants
    const [wFather, wMother] = getOrderedParents(index, rootId);
    const [aFather, aMother] = getOrderedParents(index, combinedSpouseId);
    if (wFather) walk(wFather, rootId, 1, 0, 4, 0);
    if (wMother) walk(wMother, rootId, 1, 1, 4, 1);
    if (aFather) walk(aFather, combinedSpouseId, 1, 2, 4, 2);
    if (aMother) walk(aMother, combinedSpouseId, 1, 3, 4, 3);
  } else {
    const [father, mother] = getOrderedParents(index, rootId);
    if (father) walk(father, rootId, 1, 0, 2, 0);
    if (mother) walk(mother, rootId, 1, 1, 2, 2);
  }

  const effectiveGen = Math.max(maxObservedGen, 3);
  const { outer } = getRingRadii(effectiveGen);
  return { wedges, emptySlots, maxObservedGen, outerMostRadius: outer };
}

export function polarToCartesian(
  radius: number,
  angleDeg: number,
): { x: number; y: number } {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: radius * Math.cos(rad),
    y: radius * Math.sin(rad),
  };
}

export function describeArcWedge(
  innerR: number,
  outerR: number,
  startDeg: number,
  endDeg: number,
): string {
  const outerStart = polarToCartesian(outerR, startDeg);
  const outerEnd = polarToCartesian(outerR, endDeg);
  const innerEnd = polarToCartesian(innerR, endDeg);
  const innerStart = polarToCartesian(innerR, startDeg);
  const largeArc = endDeg - startDeg > 180 ? 1 : 0;

  return [
    `M ${outerStart.x.toFixed(2)} ${outerStart.y.toFixed(2)}`,
    `A ${outerR.toFixed(2)} ${outerR.toFixed(2)} 0 ${largeArc} 1 ${outerEnd.x.toFixed(2)} ${outerEnd.y.toFixed(2)}`,
    `L ${innerEnd.x.toFixed(2)} ${innerEnd.y.toFixed(2)}`,
    `A ${innerR.toFixed(2)} ${innerR.toFixed(2)} 0 ${largeArc} 0 ${innerStart.x.toFixed(2)} ${innerStart.y.toFixed(2)}`,
    "Z",
  ].join(" ");
}

export function ancestorTitle(generation: number, sex: string): string {
  const male = sex === "Male";
  const female = sex === "Female";
  if (generation === 0) return "You";
  if (generation === 1) return male ? "Father" : female ? "Mother" : "Parent";
  if (generation === 2) {
    return male ? "Grandfather" : female ? "Grandmother" : "Grandparent";
  }
  if (generation === 3) {
    return male
      ? "Great-grandfather"
      : female
        ? "Great-grandmother"
        : "Great-grandparent";
  }
  const n = generation - 2;
  const ord = ordinal(n);
  return male
    ? `${ord} great-grandfather`
    : female
      ? `${ord} great-grandmother`
      : `${ord} great-grandparent`;
}

function ordinal(n: number): string {
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`;
  const mod10 = n % 10;
  if (mod10 === 1) return `${n}st`;
  if (mod10 === 2) return `${n}nd`;
  if (mod10 === 3) return `${n}rd`;
  return `${n}th`;
}

export function findRelationshipPaths(
  index: ArchiveIndex,
  rootId: string,
  targetId: string,
): { primaryLabel: string; paths: FamilyPath[] } {
  if (rootId === targetId) {
    return { primaryLabel: "Root person", paths: [] };
  }

  const target = index.byId.get(targetId);
  if (!target) return { primaryLabel: "Relative", paths: [] };

  // 1. check direct ancestor paths via dfs (captures pedigree collapse multiple paths!)
  const ancestorPaths: FamilyPath[] = [];
  const dfsAncestors = (currId: string, path: string[], steps: string[]) => {
    if (path.length > 14) return;
    if (currId === targetId) {
      const gen = path.length - 1;
      ancestorPaths.push({
        personIds: [...path],
        label: ancestorTitle(gen, target.sex),
        steps: [...steps],
      });
      return;
    }
    const parents = (index.parentsOf.get(currId) ?? []).filter(
      (p) => getParentChildType(index, p.id, currId) === "biological",
    );
    for (const p of parents) {
      if (path.includes(p.id)) continue;
      const stepLabel =
        p.sex === "Male" ? "Father" : p.sex === "Female" ? "Mother" : "Parent";
      dfsAncestors(p.id, [...path, p.id], [...steps, stepLabel]);
    }
  };
  dfsAncestors(rootId, [rootId], []);

  if (ancestorPaths.length > 0) {
    ancestorPaths.sort((a, b) => a.personIds.length - b.personIds.length);
    return {
      primaryLabel: ancestorPaths[0].label,
      paths: ancestorPaths,
    };
  }

  // 2. check direct spouse
  const rootUnions = index.unionsOf.get(rootId) ?? [];
  const directSpouse = rootUnions.find((u) => u.spouse.id === targetId);
  if (directSpouse) {
    const label =
      target.sex === "Female"
        ? "Wife"
        : target.sex === "Male"
          ? "Husband"
          : "Spouse";
    return {
      primaryLabel: label,
      paths: [{ personIds: [rootId, targetId], label, steps: [label] }],
    };
  }

  // 3. check if target is an ancestor of root's spouse (in-law line!)
  for (const { spouse } of rootUnions) {
    const spousePaths: FamilyPath[] = [];
    const dfsSpouse = (currId: string, path: string[], steps: string[]) => {
      if (path.length > 12) return;
      if (currId === targetId) {
        const gen = path.length - 2;
        const base = ancestorTitle(gen, target.sex);
        const label =
          gen === 1
            ? `${base}-in-law`
            : `${spouse.firstName}'s ${base.toLowerCase()}`;
        spousePaths.push({ personIds: [...path], label, steps: [...steps] });
        return;
      }
      for (const p of (index.parentsOf.get(currId) ?? []).filter(
        (parent) =>
          getParentChildType(index, parent.id, currId) === "biological",
      )) {
        if (path.includes(p.id)) continue;
        dfsSpouse(
          p.id,
          [...path, p.id],
          [...steps, p.sex === "Male" ? "Father" : "Mother"],
        );
      }
    };
    dfsSpouse(
      spouse.id,
      [rootId, spouse.id],
      [spouse.sex === "Female" ? "Wife" : "Spouse"],
    );
    if (spousePaths.length > 0) {
      return { primaryLabel: spousePaths[0].label, paths: spousePaths };
    }
  }

  // 4. general shortest path via bfs (siblings, aunts/uncles, cousins, in-laws)
  type QueueItem = { id: string; path: string[]; steps: string[] };
  const queue: QueueItem[] = [{ id: rootId, path: [rootId], steps: [] }];
  const visited = new Set<string>([rootId]);

  while (queue.length > 0) {
    const current = queue.shift();
    if (!current || current.path.length > 9) continue;

    const neighbors: Array<{ next: Person; step: string }> = [];
    for (const p of index.parentsOf.get(current.id) ?? []) {
      neighbors.push({ next: p, step: p.sex === "Male" ? "Father" : "Mother" });
    }
    for (const c of index.childrenOf.get(current.id) ?? []) {
      neighbors.push({ next: c, step: c.sex === "Male" ? "Son" : "Daughter" });
    }
    for (const u of index.unionsOf.get(current.id) ?? []) {
      neighbors.push({ next: u.spouse, step: "Spouse" });
    }

    for (const { next, step } of neighbors) {
      if (visited.has(next.id)) continue;
      const nextPath = [...current.path, next.id];
      const nextSteps = [...current.steps, step];
      if (next.id === targetId) {
        const label = summarizeCollateralPath(nextSteps, target.sex);
        return {
          primaryLabel: label,
          paths: [{ personIds: nextPath, label, steps: nextSteps }],
        };
      }
      visited.add(next.id);
      queue.push({ id: next.id, path: nextPath, steps: nextSteps });
    }
  }

  return { primaryLabel: "Extended family", paths: [] };
}

function summarizeCollateralPath(steps: string[], sex: string): string {
  const joined = steps.join(" → ");
  if (
    steps.length === 2 &&
    (steps[0] === "Father" || steps[0] === "Mother") &&
    (steps[1] === "Son" || steps[1] === "Daughter")
  ) {
    return sex === "Male" ? "Brother" : sex === "Female" ? "Sister" : "Sibling";
  }
  if (
    steps.length === 3 &&
    (steps[0] === "Father" || steps[0] === "Mother") &&
    (steps[1] === "Father" || steps[1] === "Mother") &&
    (steps[2] === "Son" || steps[2] === "Daughter")
  ) {
    return sex === "Male"
      ? "Uncle"
      : sex === "Female"
        ? "Aunt"
        : "Aunt / Uncle";
  }
  if (
    steps.length === 4 &&
    steps[0] !== "Spouse" &&
    steps[1] !== "Spouse" &&
    (steps[2] === "Son" || steps[2] === "Daughter") &&
    (steps[3] === "Son" || steps[3] === "Daughter")
  ) {
    return "First cousin";
  }
  if (
    steps[0] === "Spouse" &&
    steps.length === 3 &&
    (steps[2] === "Son" || steps[2] === "Daughter")
  ) {
    return sex === "Male"
      ? "Brother-in-law"
      : sex === "Female"
        ? "Sister-in-law"
        : "Sibling-in-law";
  }
  return joined;
}

export interface GenerationCoverage {
  generation: number;
  label: string;
  expected: number;
  found: number;
  uniquePeople: number;
}

export function getGenerationCompleteness(
  index: ArchiveIndex,
  rootId: string,
  maxGen = 6,
): GenerationCoverage[] {
  const labels = [
    "",
    "Parents",
    "Grandparents",
    "Great-grandparents",
    "2x Great-grandparents",
    "3x Great-grandparents",
    "4x Great-grandparents",
    "5x Great-grandparents",
    "6x Great-grandparents",
  ];

  const rows: GenerationCoverage[] = [];
  let currentSlots: Array<Person | null> = [index.byId.get(rootId) ?? null];

  for (let g = 1; g <= maxGen; g++) {
    const nextSlots: Array<Person | null> = [];
    const unique = new Set<string>();
    let found = 0;

    for (const p of currentSlots) {
      if (!p) {
        nextSlots.push(null, null);
        continue;
      }
      const [father, mother] = getOrderedParents(index, p.id);
      nextSlots.push(father, mother);
      if (father) {
        found++;
        unique.add(father.id);
      }
      if (mother) {
        found++;
        unique.add(mother.id);
      }
    }

    rows.push({
      generation: g,
      label: labels[g] ?? `Generation ${g}`,
      expected: 2 ** g,
      found,
      uniquePeople: unique.size,
    });
    currentSlots = nextSlots;
  }

  return rows;
}

export function buildPlacesAndRoutes(archive: FamilyArchive): {
  places: PlaceCluster[];
  routes: MigrationRoute[];
} {
  const byId = new Map(archive.people.map((p) => [p.id, p]));
  const clusterMap = new Map<string, PlaceCluster>();

  const addPoint = (
    label: string,
    country: string,
    lat: number,
    lng: number,
    person: Person,
    eventTitle: string,
    year: number | null,
    type: string,
  ) => {
    // bucket nearby coordinates (~15km) so town/cemetery pins cluster cleanly
    const key = `${Math.round(lat * 4) / 4},${Math.round(lng * 4) / 4}`;
    let cluster = clusterMap.get(key);
    if (!cluster) {
      cluster = {
        id: key,
        label,
        country,
        lat,
        lng,
        people: [],
        events: [],
      };
      clusterMap.set(key, cluster);
    }
    if (!cluster.people.some((x) => x.id === person.id)) {
      cluster.people.push(person);
    }
    cluster.events.push({ person, title: eventTitle, year, type });
  };

  for (const p of archive.people) {
    if (p.birthLat != null && p.birthLng != null && p.birthPlace) {
      addPoint(
        p.birthPlace,
        p.birthCountry ?? "US",
        p.birthLat,
        p.birthLng,
        p,
        `Born ${p.birthDateText ?? p.birthYear ?? ""}`.trim(),
        p.birthYear,
        "birth",
      );
    }
    if (p.burialLat != null && p.burialLng != null && p.burialPlace) {
      addPoint(
        p.burialPlace.split("(")[0].trim(),
        p.deathCountry ?? "US",
        p.burialLat,
        p.burialLng,
        p,
        `Buried (${p.deathYear ?? ""})`.trim(),
        p.deathYear,
        "burial",
      );
    }
  }

  for (const ev of archive.lifeEvents) {
    const person = byId.get(ev.personId);
    if (!person || ev.lat == null || ev.lng == null || !ev.place) continue;
    addPoint(
      ev.place,
      ev.country ?? "US",
      ev.lat,
      ev.lng,
      person,
      ev.title,
      ev.year,
      ev.eventType,
    );
  }

  // build migration arcs where a person moved significantly from birth to death/burial
  const routes: MigrationRoute[] = [];
  const seenRouteKeys = new Set<string>();

  for (const p of archive.people) {
    const toLat = p.burialLat ?? p.deathLat;
    const toLng = p.burialLng ?? p.deathLng;
    const toLabel = p.burialPlace ?? p.deathPlace;
    if (
      p.birthLat != null &&
      p.birthLng != null &&
      toLat != null &&
      toLng != null &&
      p.birthPlace &&
      toLabel
    ) {
      const dist = Math.hypot(p.birthLat - toLat, p.birthLng - toLng);
      if (dist > 3) {
        const key = `${Math.round(p.birthLat)},${Math.round(p.birthLng)}->${Math.round(toLat)},${Math.round(toLng)}`;
        if (!seenRouteKeys.has(key)) {
          seenRouteKeys.add(key);
          routes.push({
            id: `route-${p.id}`,
            fromLabel: p.birthPlace,
            toLabel: toLabel.split("(")[0].trim(),
            fromLat: p.birthLat,
            fromLng: p.birthLng,
            toLat,
            toLng,
            familySide: p.familySide,
            label: `${formatDisplayName(p)}: ${p.birthPlace.split(",")[0]} → ${toLabel.split(",")[0]}`,
            year: p.birthYear,
          });
        }
      }
    }
  }

  const places = Array.from(clusterMap.values()).sort(
    (a, b) => b.people.length - a.people.length,
  );

  return { places, routes };
}
