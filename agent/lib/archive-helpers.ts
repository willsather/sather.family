import { getFamilyArchive } from "../../src/lib/archive";
import {
  type ArchiveIndex,
  buildArchiveIndex,
  formatDisplayName,
  formatFullName,
  formatLifespan,
  getVerificationTier,
  type VerificationTier,
} from "../../src/lib/genealogy";
import type { Artifact, FamilyArchive, Person } from "../../src/lib/types";

export interface ArchiveContext {
  archive: FamilyArchive;
  index: ArchiveIndex;
}

export async function loadArchive(): Promise<ArchiveContext> {
  const archive = await getFamilyArchive();
  const index = buildArchiveIndex(archive);
  return { archive, index };
}

export function verificationLabel(
  tier: VerificationTier,
): "Confirmed" | "Likely" | "Unresolved" {
  if (tier === "confirmed") return "Confirmed";
  if (tier === "likely") return "Likely";
  return "Unresolved";
}

export interface PersonCardData {
  id: string;
  name: string;
  fullName: string;
  lifespan: string;
  birthYear: number | null;
  deathYear: number | null;
  birthPlace: string | null;
  birthCountry: string | null;
  occupation: string | null;
  avatarUrl: string | null;
  familySide: string;
  verificationTier: VerificationTier;
  verificationLabel: "Confirmed" | "Likely" | "Unresolved";
}

export function toPersonCard(person: Person): PersonCardData {
  const tier = getVerificationTier(person);
  return {
    id: person.id,
    name: formatDisplayName(person),
    fullName: formatFullName(person),
    lifespan: formatLifespan(person),
    birthYear: person.birthYear,
    deathYear: person.deathYear,
    birthPlace: person.birthPlace,
    birthCountry: person.birthCountry,
    occupation: person.occupation,
    avatarUrl: person.avatarUrl,
    familySide: person.familySide,
    verificationTier: tier,
    verificationLabel: verificationLabel(tier),
  };
}

export interface ArtifactCardData {
  id: string;
  title: string;
  artifactType: string;
  year: number | null;
  dateText: string | null;
  place: string | null;
  repository: string | null;
  blobUrl: string | null;
  sourceUrl: string | null;
  description: string | null;
  linkedPeople: Array<{ id: string; name: string }>;
}

export function toArtifactCard(
  artifact: Artifact,
  index: ArchiveIndex,
): ArtifactCardData {
  const linkedPeople = artifact.personIds
    .map((id) => index.byId.get(id))
    .filter((p): p is Person => Boolean(p))
    .map((p) => ({ id: p.id, name: formatDisplayName(p) }));

  return {
    id: artifact.id,
    title: artifact.title,
    artifactType: artifact.artifactType,
    year: artifact.year,
    dateText: artifact.dateText,
    place: artifact.place,
    repository: artifact.repository,
    blobUrl: artifact.blobUrl,
    sourceUrl: artifact.sourceUrl,
    description: artifact.description,
    linkedPeople,
  };
}

function normalize(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export function resolvePerson(
  archive: FamilyArchive,
  index: ArchiveIndex,
  queryOrId: string,
): Person | null {
  const raw = queryOrId.trim();
  if (!raw) return null;

  const exactById = index.byId.get(raw);
  if (exactById) return exactById;

  const q = normalize(raw);
  if (
    q === "will" ||
    q === "will sather" ||
    q === "william sather" ||
    q === "william michael sather"
  ) {
    return index.byId.get("william-sather") ?? null;
  }
  if (
    q === "allison" ||
    q === "ally" ||
    q === "allison sather" ||
    q === "ally sather" ||
    q === "allison koopman" ||
    q === "allison koopman sather"
  ) {
    return index.byId.get("allison-sather") ?? null;
  }

  // Prefer exact slugified ID match (e.g. "Richard Sparks" -> "richard-sparks")
  const slug = q.replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const slugMatch = index.byId.get(slug);
  if (slugMatch) return slugMatch;

  // Exact full name or display name match (prefer earliest-born direct ancestor if multiple share a name)
  const exactMatches = archive.people.filter(
    (person) =>
      normalize(formatFullName(person)) === q ||
      normalize(formatDisplayName(person)) === q,
  );
  if (exactMatches.length > 0) {
    exactMatches.sort((a, b) => (a.birthYear ?? 9999) - (b.birthYear ?? 9999));
    return exactMatches[0];
  }

  // Score token overlap across name, maiden name, nickname, and id
  const tokens = q.split(/\s+/).filter(Boolean);
  let best: { person: Person; score: number } | null = null;
  for (const person of archive.people) {
    const haystack = normalize(
      [
        person.id,
        person.firstName,
        person.middleName,
        person.lastName,
        person.maidenName,
        person.nickname,
      ]
        .filter(Boolean)
        .join(" "),
    );
    let hits = 0;
    for (const token of tokens) {
      if (haystack.includes(token)) hits += 1;
    }
    if (hits === 0) continue;
    const score = hits / tokens.length + (haystack.includes(q) ? 0.5 : 0);
    if (!best || score > best.score) {
      best = { person, score };
    }
  }

  return best && best.score >= 0.5 ? best.person : null;
}

export function normalizeText(value: string | null | undefined): string {
  return value ? normalize(value) : "";
}
