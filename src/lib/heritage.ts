import {
  type ArchiveIndex,
  formatDisplayName,
  formatFullName,
  getOrderedParents,
  getVerificationTier,
  type VerificationTier,
} from "./genealogy";
import type { Person } from "./types";

export type HeritageCountryCode =
  | "NO"
  | "NL"
  | "IT"
  | "DE"
  | "GB"
  | "PL"
  | "SI"
  | "HR"
  | "US_COLONIAL"
  | "UNKNOWN"
  | (string & {});

export interface HeritageAncestor {
  id: string;
  name: string;
  birthPlace: string | null;
  birthYear: number | null;
  weight: number; // exact fraction 0..1
  percentage: number; // exact weight * 100
  generation: number; // closest generation if appearing via multiple paths
  occurrences: number; // >1 under pedigree collapse
  region: string | null;
  verificationTier: VerificationTier;
}

export interface HeritageRegionShare {
  region: string;
  weight: number;
  percentage: number;
  ancestorIds: string[];
}

export interface HeritageMissingSlot {
  childId: string;
  childName: string;
  role: "Father" | "Mother";
  generation: number;
  weight: number;
  percentage: number;
}

export interface HeritageCountryEntry {
  code: HeritageCountryCode;
  label: string;
  shortLabel: string;
  color: string;
  weight: number;
  percentage: number;
  regions: HeritageRegionShare[];
  ancestors: HeritageAncestor[];
  missingSlots?: HeritageMissingSlot[];
}

export interface HeritageBreakdown {
  subjectLabel: string;
  subjectIds: string[];
  totalPercentage: number;
  documentedForeignPercentage: number;
  usColonialPercentage: number;
  unknownPercentage: number;
  entries: HeritageCountryEntry[];
}

interface CountryMeta {
  label: string;
  shortLabel: string;
  color: string;
}

const COUNTRY_META: Record<string, CountryMeta> = {
  NO: { label: "Norway", shortLabel: "Norwegian", color: "#3B6B8C" },
  NL: { label: "Netherlands", shortLabel: "Dutch", color: "#C97A3D" },
  IT: { label: "Italy", shortLabel: "Italian", color: "#5B8A65" },
  DE: { label: "Germany", shortLabel: "German", color: "#8B6D4B" },
  GB: { label: "England", shortLabel: "English", color: "#8E5B6D" },
  PL: { label: "Poland", shortLabel: "Polish", color: "#B55858" },
  SI: { label: "Slovenia", shortLabel: "Slovenian", color: "#4D8580" },
  HR: { label: "Croatia", shortLabel: "Croatian", color: "#6E7899" },
  IE: { label: "Ireland", shortLabel: "Irish", color: "#4B7A57" },
  SE: { label: "Sweden", shortLabel: "Swedish", color: "#527B9E" },
  DK: { label: "Denmark", shortLabel: "Danish", color: "#A15258" },
  FR: { label: "France", shortLabel: "French", color: "#5C6D99" },
  CA: { label: "Canada", shortLabel: "Canadian", color: "#B05D50" },
  US_COLONIAL: {
    label: "Colonial / Early American",
    shortLabel: "Early American",
    color: "#A68B6B",
  },
  UNKNOWN: {
    label: "Uncharted / Open",
    shortLabel: "Uncharted",
    color: "#D3CDC0",
  },
};

export function getHeritageCountryMeta(code: string): CountryMeta {
  return (
    COUNTRY_META[code] ?? {
      label: code,
      shortLabel: code,
      color: "#7C756A",
    }
  );
}

const US_STATE_NAMES: ReadonlyArray<readonly [RegExp, string]> = [
  [/\b(?:virginia|va)\b/i, "Virginia"],
  [/\b(?:north carolina|nc)\b/i, "North Carolina"],
  [/\b(?:south carolina|sc)\b/i, "South Carolina"],
  [/\b(?:pennsylvania|pa)\b/i, "Pennsylvania"],
  [/\b(?:new jersey|nj)\b/i, "New Jersey"],
  [/\b(?:maryland|md)\b/i, "Maryland"],
  [/\b(?:ohio|oh)\b/i, "Ohio"],
  [/\b(?:tennessee|tn)\b/i, "Tennessee"],
  [/\b(?:kentucky|ky)\b/i, "Kentucky"],
  [/\b(?:mississippi|ms)\b/i, "Mississippi"],
  [/\b(?:alabama|al)\b/i, "Alabama"],
  [/\b(?:georgia|ga)\b/i, "Georgia"],
  [/\b(?:louisiana|la)\b/i, "Louisiana"],
  [/\b(?:indiana|in)\b/i, "Indiana"],
  [/\b(?:illinois|il)\b/i, "Illinois"],
  [/\b(?:minnesota|mn)\b/i, "Minnesota"],
  [/\b(?:wisconsin|wi)\b/i, "Wisconsin"],
  [/\b(?:iowa|ia)\b/i, "Iowa"],
  [/\b(?:michigan|mi)\b/i, "Michigan"],
  [/\b(?:new york|ny)\b/i, "New York"],
  [/\b(?:massachusetts|ma)\b/i, "Massachusetts"],
  [/\b(?:connecticut|ct)\b/i, "Connecticut"],
  [/\b(?:missouri|mo)\b/i, "Missouri"],
  [/\b(?:texas|tx)\b/i, "Texas"],
  [/\b(?:california|ca)\b/i, "California"],
  [/\b(?:delaware|de)\b/i, "Delaware"],
  [/\b(?:west virginia|wv)\b/i, "West Virginia"],
];

function inferBirthCountry(person: Person): string | null {
  if (person.birthCountry) {
    return person.birthCountry.toUpperCase();
  }
  const bp = person.birthPlace ?? "";
  if (!bp) return null;
  if (
    /\b(?:united states|usa|u\.s\.a\.|british colonial america)\b/i.test(bp) ||
    US_STATE_NAMES.some(([re]) => re.test(bp))
  ) {
    return "US";
  }
  if (/\bnorway\b/i.test(bp)) return "NO";
  if (/\bnetherlands|holland\b/i.test(bp)) return "NL";
  if (/\bitaly\b/i.test(bp)) return "IT";
  if (/\bgermany|prussia|ostfriesland\b/i.test(bp)) return "DE";
  if (/\bengland|scotland|wales|united kingdom\b/i.test(bp)) return "GB";
  if (/\bpoland\b/i.test(bp)) return "PL";
  if (/\bslovenia|carniola\b/i.test(bp)) return "SI";
  return null;
}

function matchRegionFromPlace(country: string, place: string): string | null {
  const clean = place.trim();
  if (!clean) return null;

  if (country === "NO") {
    if (/\bhedmark\b/i.test(clean)) return "Hedmark, Norway";
    if (/\btelemark\b/i.test(clean)) return "Telemark, Norway";
    if (/\boppland|innlandet|valdres|toten|lillehammer\b/i.test(clean)) {
      return "Oppland / Innlandet, Norway";
    }
    if (/\bakershus|nannestad\b/i.test(clean)) return "Akershus, Norway";
    if (/\bmøre og romsdal|more og romsdal\b/i.test(clean)) {
      return "Møre og Romsdal, Norway";
    }
    if (/\bbuskerud\b/i.test(clean)) return "Buskerud, Norway";
    if (/\brogaland\b/i.test(clean)) return "Rogaland, Norway";
    if (/\btrøndelag|trondelag\b/i.test(clean)) return "Trøndelag, Norway";
    return null;
  }

  if (country === "NL") {
    if (/\bfriesland\b/i.test(clean)) return "Friesland, Netherlands";
    if (/\bgroningen\b/i.test(clean)) return "Groningen, Netherlands";
    if (/\bzuid-holland|south holland\b/i.test(clean)) {
      return "Zuid-Holland, Netherlands";
    }
    if (/\bnoord-holland|north holland\b/i.test(clean)) {
      return "Noord-Holland, Netherlands";
    }
    if (/\bdrenthe\b/i.test(clean)) return "Drenthe, Netherlands";
    if (/\bgelderland\b/i.test(clean)) return "Gelderland, Netherlands";
    return null;
  }

  if (country === "IT") {
    if (/\bmarche|pesaro|ancona|cagli|sassoferrato\b/i.test(clean)) {
      return "Marche, Italy";
    }
    if (/\bpiedmont|piemonte|torino|turin\b/i.test(clean)) {
      return "Piedmont, Italy";
    }
    if (/\blombard/i.test(clean)) return "Lombardy, Italy";
    if (/\bveneto\b/i.test(clean)) return "Veneto, Italy";
    if (/\btuscany|toscana\b/i.test(clean)) return "Tuscany, Italy";
    if (/\bsicil/i.test(clean)) return "Sicily, Italy";
    return null;
  }

  if (country === "DE") {
    if (/\bostfriesland|east frisia|wittmund|friedeburg\b/i.test(clean)) {
      return "Ostfriesland, Germany";
    }
    if (/\blower saxony|niedersachsen|hannover|hanover\b/i.test(clean)) {
      return "Lower Saxony, Germany";
    }
    if (/\bbavaria|bayern\b/i.test(clean)) return "Bavaria, Germany";
    if (/\bprussia|preußen\b/i.test(clean)) return "Prussia, Germany";
    if (/\bhesse|hessen\b/i.test(clean)) return "Hesse, Germany";
    if (/\bwestphalia|westfalen\b/i.test(clean)) return "Westphalia, Germany";
    return null;
  }

  if (country === "GB") {
    if (/\bkent\b/i.test(clean)) return "Kent, England";
    if (/\byorkshire\b/i.test(clean)) return "Yorkshire, England";
    if (/\bsussex\b/i.test(clean)) return "Sussex, England";
    if (/\blondon\b/i.test(clean)) return "London, England";
    return null;
  }

  if (country === "SI") {
    if (/\bcarniola|kranjska|golo|ig\b/i.test(clean)) {
      return "Carniola, Slovenia";
    }
    if (/\bstyria|štajerska\b/i.test(clean)) return "Styria, Slovenia";
    return null;
  }

  if (country === "PL") {
    if (/\brussian poland\b/i.test(clean)) {
      return "Russian Poland (town unconfirmed)";
    }
    if (/\bgalicia\b/i.test(clean)) return "Galicia, Poland";
    if (/\bpomerania\b/i.test(clean)) return "Pomerania, Poland";
    return null;
  }

  if (country === "US_COLONIAL") {
    const matchedStates: string[] = [];
    for (const [re, name] of US_STATE_NAMES) {
      if (re.test(clean) && !matchedStates.includes(name)) {
        matchedStates.push(name);
      }
    }
    if (matchedStates.length > 0) {
      return matchedStates.slice(0, 2).join(" / ");
    }
    return null;
  }

  return null;
}

function extractHistoricalRegion(
  person: Person,
  countryCode: HeritageCountryCode,
  index: ArchiveIndex,
): string | null {
  if (countryCode === "UNKNOWN") return null;

  const direct = person.birthPlace
    ? matchRegionFromPlace(countryCode, person.birthPlace)
    : null;
  if (direct) return direct;

  // If an immigrant's own birthPlace is generic (e.g. "Italy"), check immediate parents
  // from the same country to preserve documented regional origins (e.g. Piedmont, Italy).
  if (countryCode !== "US_COLONIAL") {
    const parents = index.parentsOf.get(person.id) ?? [];
    const parentRegions = new Set<string>();
    for (const parent of parents) {
      const parentCountry = inferBirthCountry(parent);
      if (parentCountry === countryCode && parent.birthPlace) {
        const pr = matchRegionFromPlace(countryCode, parent.birthPlace);
        if (pr) parentRegions.add(pr);
      }
    }
    if (parentRegions.size > 0) {
      return Array.from(parentRegions).sort().join(" / ");
    }
  }

  if (countryCode === "US_COLONIAL") {
    return "Early United States (state unrecorded)";
  }

  const meta = getHeritageCountryMeta(countryCode);
  return `${meta.label} (region unrecorded)`;
}

interface MutableBucket {
  code: HeritageCountryCode;
  weight: number;
  ancestors: Map<string, HeritageAncestor>;
  regions: Map<string, { weight: number; ancestorIds: Set<string> }>;
  missingSlots: HeritageMissingSlot[];
}

function ensureBucket(
  buckets: Map<HeritageCountryCode, MutableBucket>,
  code: HeritageCountryCode,
): MutableBucket {
  let bucket = buckets.get(code);
  if (!bucket) {
    bucket = {
      code,
      weight: 0,
      ancestors: new Map(),
      regions: new Map(),
      missingSlots: [],
    };
    buckets.set(code, bucket);
  }
  return bucket;
}

function creditAncestor(
  buckets: Map<HeritageCountryCode, MutableBucket>,
  code: HeritageCountryCode,
  person: Person,
  weight: number,
  generation: number,
  linkConfidence: string | undefined,
  index: ArchiveIndex,
) {
  const bucket = ensureBucket(buckets, code);
  bucket.weight += weight;

  const region = extractHistoricalRegion(person, code, index);
  const existing = bucket.ancestors.get(person.id);
  if (existing) {
    existing.weight += weight;
    existing.percentage = existing.weight * 100;
    existing.generation = Math.min(existing.generation, generation);
    existing.occurrences += 1;
  } else {
    bucket.ancestors.set(person.id, {
      id: person.id,
      name: formatFullName(person),
      birthPlace: person.birthPlace,
      birthYear: person.birthYear,
      weight,
      percentage: weight * 100,
      generation,
      occurrences: 1,
      region,
      verificationTier: getVerificationTier(person, linkConfidence),
    });
  }

  if (region) {
    const r = bucket.regions.get(region) ?? {
      weight: 0,
      ancestorIds: new Set<string>(),
    };
    r.weight += weight;
    r.ancestorIds.add(person.id);
    bucket.regions.set(region, r);
  }
}

function creditMissingSlot(
  buckets: Map<HeritageCountryCode, MutableBucket>,
  child: Person,
  role: "Father" | "Mother",
  generation: number,
  weight: number,
) {
  const bucket = ensureBucket(buckets, "UNKNOWN");
  bucket.weight += weight;
  bucket.missingSlots.push({
    childId: child.id,
    childName: formatDisplayName(child),
    role,
    generation,
    weight,
    percentage: weight * 100,
  });
}

function finalizeBuckets(
  subjectLabel: string,
  subjectIds: string[],
  buckets: Map<HeritageCountryCode, MutableBucket>,
): HeritageBreakdown {
  const entries: HeritageCountryEntry[] = Array.from(buckets.values())
    .filter((b) => b.weight > 0)
    .map((b) => {
      const meta = getHeritageCountryMeta(b.code);
      const regions: HeritageRegionShare[] = Array.from(b.regions.entries())
        .map(([region, info]) => ({
          region,
          weight: info.weight,
          percentage: info.weight * 100,
          ancestorIds: Array.from(info.ancestorIds),
        }))
        .sort(
          (a, c) => c.weight - a.weight || a.region.localeCompare(c.region),
        );

      const ancestors = Array.from(b.ancestors.values()).sort(
        (a, c) =>
          c.weight - a.weight ||
          a.generation - c.generation ||
          a.name.localeCompare(c.name),
      );

      const entry: HeritageCountryEntry = {
        code: b.code,
        label: meta.label,
        shortLabel: meta.shortLabel,
        color: meta.color,
        weight: b.weight,
        percentage: b.weight * 100,
        regions,
        ancestors,
      };
      if (b.missingSlots.length > 0) {
        entry.missingSlots = [...b.missingSlots].sort(
          (a, c) => c.weight - a.weight || a.generation - c.generation,
        );
      }
      return entry;
    })
    .sort((a, b) => {
      // Keep UNKNOWN last when tied; otherwise strictly descending by share
      if (a.code === "UNKNOWN" && b.code !== "UNKNOWN" && a.weight === b.weight)
        return 1;
      if (b.code === "UNKNOWN" && a.code !== "UNKNOWN" && a.weight === b.weight)
        return -1;
      return b.weight - a.weight || a.label.localeCompare(b.label);
    });

  const totalWeight = entries.reduce((sum, e) => sum + e.weight, 0);
  const usColonialWeight =
    entries.find((e) => e.code === "US_COLONIAL")?.weight ?? 0;
  const unknownWeight = entries.find((e) => e.code === "UNKNOWN")?.weight ?? 0;
  const foreignWeight = entries
    .filter((e) => e.code !== "US_COLONIAL" && e.code !== "UNKNOWN")
    .reduce((sum, e) => sum + e.weight, 0);

  return {
    subjectLabel,
    subjectIds,
    totalPercentage: totalWeight * 100,
    documentedForeignPercentage: foreignWeight * 100,
    usColonialPercentage: usColonialWeight * 100,
    unknownPercentage: unknownWeight * 100,
    entries,
  };
}

export function computeHeritageBreakdown(
  index: ArchiveIndex,
  personId: string,
): HeritageBreakdown {
  const root = index.byId.get(personId);
  if (!root) {
    return {
      subjectLabel: personId,
      subjectIds: [personId],
      totalPercentage: 0,
      documentedForeignPercentage: 0,
      usColonialPercentage: 0,
      unknownPercentage: 0,
      entries: [],
    };
  }

  const buckets = new Map<HeritageCountryCode, MutableBucket>();

  const walk = (
    current: Person,
    weight: number,
    generation: number,
    path: Set<string>,
    linkConfidence: string | undefined,
  ) => {
    const inferredCountry = inferBirthCountry(current);

    // Stop at any non-US ancestral birth country (generation >= 1)
    if (generation > 0 && inferredCountry && inferredCountry !== "US") {
      creditAncestor(
        buckets,
        inferredCountry,
        current,
        weight,
        generation,
        linkConfidence,
        index,
      );
      return;
    }

    const [father, mother] = getOrderedParents(index, current.id);

    // Leaf node with no recorded parents
    if (!father && !mother) {
      if (inferredCountry && inferredCountry !== "US") {
        creditAncestor(
          buckets,
          inferredCountry,
          current,
          weight,
          generation,
          linkConfidence,
          index,
        );
      } else if (inferredCountry === "US") {
        creditAncestor(
          buckets,
          "US_COLONIAL",
          current,
          weight,
          generation,
          linkConfidence,
          index,
        );
      } else {
        // No parents and no documented birth country or place
        const bucket = ensureBucket(buckets, "UNKNOWN");
        bucket.weight += weight;
        bucket.missingSlots.push({
          childId: current.id,
          childName: formatDisplayName(current),
          role: "Father",
          generation: generation + 1,
          weight,
          percentage: weight * 100,
        });
      }
      return;
    }

    const halfWeight = weight / 2;

    if (father) {
      if (path.has(father.id)) {
        // Cycle guard without dropping weight
        creditMissingSlot(
          buckets,
          current,
          "Father",
          generation + 1,
          halfWeight,
        );
      } else {
        const nextPath = new Set(path);
        nextPath.add(father.id);
        const conf = index.parentChildConfidence.get(
          `${father.id}->${current.id}`,
        );
        walk(father, halfWeight, generation + 1, nextPath, conf);
      }
    } else {
      creditMissingSlot(buckets, current, "Father", generation + 1, halfWeight);
    }

    if (mother) {
      if (path.has(mother.id)) {
        creditMissingSlot(
          buckets,
          current,
          "Mother",
          generation + 1,
          halfWeight,
        );
      } else {
        const nextPath = new Set(path);
        nextPath.add(mother.id);
        const conf = index.parentChildConfidence.get(
          `${mother.id}->${current.id}`,
        );
        walk(mother, halfWeight, generation + 1, nextPath, conf);
      }
    } else {
      creditMissingSlot(buckets, current, "Mother", generation + 1, halfWeight);
    }
  };

  walk(root, 1, 0, new Set([root.id]), undefined);

  return finalizeBuckets(formatDisplayName(root), [root.id], buckets);
}

export function computeCombinedHeritage(
  index: ArchiveIndex,
  personIdA: string,
  personIdB: string,
): HeritageBreakdown {
  const a = computeHeritageBreakdown(index, personIdA);
  const b = computeHeritageBreakdown(index, personIdB);

  const buckets = new Map<HeritageCountryCode, MutableBucket>();

  const mergeHalf = (breakdown: HeritageBreakdown, factor: number) => {
    for (const entry of breakdown.entries) {
      const bucket = ensureBucket(buckets, entry.code);
      bucket.weight += entry.weight * factor;

      for (const anc of entry.ancestors) {
        const existing = bucket.ancestors.get(anc.id);
        const scaledWeight = anc.weight * factor;
        if (existing) {
          existing.weight += scaledWeight;
          existing.percentage = existing.weight * 100;
          existing.generation = Math.min(existing.generation, anc.generation);
          existing.occurrences += anc.occurrences;
        } else {
          bucket.ancestors.set(anc.id, {
            ...anc,
            weight: scaledWeight,
            percentage: scaledWeight * 100,
          });
        }
      }

      for (const reg of entry.regions) {
        const r = bucket.regions.get(reg.region) ?? {
          weight: 0,
          ancestorIds: new Set<string>(),
        };
        r.weight += reg.weight * factor;
        for (const id of reg.ancestorIds) {
          r.ancestorIds.add(id);
        }
        bucket.regions.set(reg.region, r);
      }

      for (const slot of entry.missingSlots ?? []) {
        const scaledWeight = slot.weight * factor;
        bucket.missingSlots.push({
          ...slot,
          weight: scaledWeight,
          percentage: scaledWeight * 100,
        });
      }
    }
  };

  const hasA = a.totalPercentage > 0;
  const hasB = b.totalPercentage > 0;
  if (hasA && hasB) {
    mergeHalf(a, 0.5);
    mergeHalf(b, 0.5);
  } else if (hasA) {
    mergeHalf(a, 1);
  } else if (hasB) {
    mergeHalf(b, 1);
  }

  const pA = index.byId.get(personIdA);
  const pB = index.byId.get(personIdB);
  const label =
    pA && pB
      ? `${pA.firstName} & ${pB.firstName} (Combined)`
      : `${a.subjectLabel} & ${b.subjectLabel}`;

  return finalizeBuckets(label, [personIdA, personIdB], buckets);
}

export function formatHeritagePercent(percentage: number): string {
  if (percentage <= 0) return "0%";
  if (percentage < 0.05) return "<0.1%";
  if (Math.abs(percentage - Math.round(percentage)) < 0.001) {
    return `${Math.round(percentage)}%`;
  }
  if (Math.abs(percentage * 2 - Math.round(percentage * 2)) < 0.001) {
    return `${percentage.toFixed(1)}%`;
  }
  if (Math.abs(percentage * 4 - Math.round(percentage * 4)) < 0.001) {
    return `${percentage.toFixed(2)}%`;
  }
  return `${percentage.toFixed(1)}%`;
}
