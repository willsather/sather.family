import blobManifest from "../blob-manifest.json";
import type { NewPersonRow } from "../schema";
import {
  REVIEW_ARTIFACTS,
  REVIEW_PARENT_CHILD,
  REVIEW_PEOPLE,
  REVIEW_SOURCES,
  REVIEW_UNIONS,
} from "./archival-review";
import { ARTIFACTS, type SeedArtifact, SOURCES } from "./artifacts";
import { EXTENDED_ARTIFACTS, EXTENDED_SOURCES } from "./artifacts-extended";
import { BLM_PATENT_ARTIFACTS, BLM_PATENT_SOURCES } from "./blm-land-patents";
import {
  DUTCH_DEPTH_ARTIFACTS,
  DUTCH_DEPTH_PARENT_CHILD,
  DUTCH_DEPTH_PEOPLE,
  DUTCH_DEPTH_SOURCES,
  DUTCH_DEPTH_UNIONS,
} from "./dutch-depth";
import { LIFE_EVENTS } from "./events";
import {
  FS_ARTIFACTS,
  FS_PARENT_CHILD,
  FS_PEOPLE,
  FS_SOURCES,
  FS_UNIONS,
} from "./familysearch-expansion";
import {
  LINDA_ARTIFACTS,
  LINDA_PARENT_CHILD,
  LINDA_PEOPLE,
  LINDA_SOURCES,
  LINDA_UNIONS,
} from "./linda-edwards-expansion";
import {
  MARACCHINI_ARTIFACTS,
  MARACCHINI_PARENT_CHILD,
  MARACCHINI_PEOPLE,
  MARACCHINI_SOURCES,
} from "./maracchini-review";
import {
  MILITARY_IMMIGRATION_ARTIFACTS,
  MILITARY_IMMIGRATION_SOURCES,
} from "./military-immigration-docs";
import {
  MODERN_VITAL_ARTIFACTS,
  MODERN_VITAL_SOURCES,
} from "./modern-vital-docs";
import {
  NORTHERN_EUROPE_ARTIFACTS,
  NORTHERN_EUROPE_PARENT_CHILD,
  NORTHERN_EUROPE_PEOPLE,
  NORTHERN_EUROPE_SOURCES,
  NORTHERN_EUROPE_UNIONS,
} from "./northern-europe-depth";
import { KOOPMAN_PEOPLE } from "./people-koopman";
import { MATERNAL_PEOPLE } from "./people-maternal";
import { PATERNAL_PEOPLE } from "./people-paternal";
import {
  PIEDMONT_ARTIFACTS,
  PIEDMONT_PARENT_CHILD,
  PIEDMONT_PEOPLE,
  PIEDMONT_SOURCES,
  PIEDMONT_UNIONS,
} from "./piedmont-depth";
import {
  PRESS_CLIPPING_ARTIFACTS,
  PRESS_CLIPPING_SOURCES,
} from "./press-clippings";
import { PARENT_CHILD, UNIONS } from "./relations";
import {
  REVWAR_SPARKS_ARTIFACTS,
  REVWAR_SPARKS_SOURCES,
} from "./revwar-sparks-docs";
import {
  SLOVENIA_RUTAR_ARTIFACTS,
  SLOVENIA_RUTAR_PARENT_CHILD,
  SLOVENIA_RUTAR_PEOPLE,
  SLOVENIA_RUTAR_SOURCES,
  SLOVENIA_RUTAR_UNIONS,
} from "./slovenia-rutar-depth";
import {
  US_GAPS_ARTIFACTS,
  US_GAPS_PARENT_CHILD,
  US_GAPS_PEOPLE,
  US_GAPS_SOURCES,
  US_GAPS_UNIONS,
} from "./us-gaps-depth";

// The old source-count heuristic is not evidence of verification. Retain tree
// imports as provisional research, except identities rechecked against originals.
const reviewedIdentities = new Set([
  "fs-giuseppe-maracchini-gz8f-2n8",
  "fs-clara-neirotti-gz8f-flr",
  "fs-pietro-panichi-ps3g-vfs",
  "fs-erminia-donini-g4km-cy4",
  "fs-antonio-panichi-ghdf-z42",
  "fs-anna-petroni-ghdf-c9l",
  "fs-vitale-petroni-ghdf-cj7",
  "fs-francesca-petrelli-ghdf-cmf",
  "fs-giuseppe-neirotti-g4ng-cqp",
  "fs-maria-bretto-g4ng-hs7",
  "fs-angelo-bretto-gshs-r8s",
  "fs-maria-carneglia-gsh3-qf1",
  "fs-lula-elizabeth-armstrong-l6m6-47h",
  "fs-michael-dalesky-gss8-n2z",
  "fs-magadaline-desota-gss8-fj2",
  "fs-robert-corbert-wester-g97v-cj6",
  "fs-carrie-ethel-siddle-k41k-vyr",
  "fs-dora-eugene-edwards-gx29-h73",
  "fs-kathryn-ann-pendley-gx29-42n",
  "fs-meike-mike-jasper-llmh-7nf",
  "fs-jacobus-jans-jasper-ghwh-y2r",
  "fs-riemke-jacobs-elsma-llml-njb",
]);
const asProvisional = <T extends { confidence?: string }>(row: T): T => ({
  ...row,
  confidence: "probable",
});

const asTreeLead = <
  T extends {
    confidence?: string;
    story?: string | null;
    notes?: string | null;
  },
>(
  person: T,
): T => ({
  ...asProvisional(person),
  story: person.story?.startsWith("Documented ancestor in")
    ? null
    : person.story,
  notes: person.notes?.replace(
    / \(\d+ primary sources attached\)\.$/,
    ". Lead: this tree entry requires claim-by-claim verification.",
  ),
});

const BLOBS = blobManifest as Record<string, { url: string; pathname: string }>;

function withPortraitAvatar(person: NewPersonRow): NewPersonRow {
  if (person.avatarUrl) return person;
  const hit = BLOBS[`portrait:${person.id}`];
  if (!hit) return person;
  return { ...person, avatarUrl: hit.url };
}

export const SEED_PEOPLE = [
  ...PATERNAL_PEOPLE,
  ...MATERNAL_PEOPLE,
  ...KOOPMAN_PEOPLE,
  ...FS_PEOPLE.map((p) => (reviewedIdentities.has(p.id) ? p : asTreeLead(p))),
  ...LINDA_PEOPLE.map((p) =>
    reviewedIdentities.has(p.id)
      ? { ...p, confidence: "verified" as const }
      : asTreeLead(p),
  ),
  ...REVIEW_PEOPLE,
  ...DUTCH_DEPTH_PEOPLE,
  ...MARACCHINI_PEOPLE,
  ...NORTHERN_EUROPE_PEOPLE,
  ...US_GAPS_PEOPLE,
  ...PIEDMONT_PEOPLE,
  ...SLOVENIA_RUTAR_PEOPLE,
].map(withPortraitAvatar);

export const SEED_PARENT_CHILD = [
  ...PARENT_CHILD,
  ...FS_PARENT_CHILD.map((p) =>
    (p.childId === "alipio-panichi" &&
      ["fs-erminia-donini-g4km-cy4", "fs-pietro-panichi-ps3g-vfs"].includes(
        p.parentId,
      )) ||
    (p.childId === "fs-pietro-panichi-ps3g-vfs" &&
      ["fs-antonio-panichi-ghdf-z42", "fs-anna-petroni-ghdf-c9l"].includes(
        p.parentId,
      )) ||
    (p.childId === "fs-anna-petroni-ghdf-c9l" &&
      ["fs-vitale-petroni-ghdf-cj7", "fs-francesca-petrelli-ghdf-cmf"].includes(
        p.parentId,
      )) ||
    (p.childId === "fs-maria-bretto-g4ng-hs7" &&
      ["fs-angelo-bretto-gshs-r8s", "fs-maria-carneglia-gsh3-qf1"].includes(
        p.parentId,
      )) ||
    (p.childId === "wanda-deleski-rutar" &&
      ["fs-michael-dalesky-gss8-n2z", "fs-magadaline-desota-gss8-fj2"].includes(
        p.parentId,
      )) ||
    (p.childId === "billie-june-wester-sparks" &&
      [
        "fs-robert-corbert-wester-g97v-cj6",
        "fs-carrie-ethel-siddle-k41k-vyr",
      ].includes(p.parentId)) ||
    (p.childId === "rose-panichi" &&
      [
        "fs-giuseppe-maracchini-gz8f-2n8",
        "fs-clara-neirotti-gz8f-flr",
      ].includes(p.parentId)) ||
    (p.childId === "fs-clara-neirotti-gz8f-flr" &&
      ["fs-giuseppe-neirotti-g4ng-cqp", "fs-maria-bretto-g4ng-hs7"].includes(
        p.parentId,
      )) ||
    (p.childId === "fs-meike-mike-jasper-llmh-7nf" &&
      [
        "fs-jacobus-jans-jasper-ghwh-y2r",
        "fs-riemke-jacobs-elsma-llml-njb",
      ].includes(p.parentId)) ||
    (p.childId === "james-jasper" &&
      p.parentId === "fs-meike-mike-jasper-llmh-7nf") ||
    (p.childId === "fs-robert-corbert-wester-g97v-cj6" &&
      p.parentId === "fs-lula-elizabeth-armstrong-l6m6-47h")
      ? { ...p, confidence: "verified" as const }
      : asProvisional(p),
  ),
  ...LINDA_PARENT_CHILD.map((p) =>
    p.childId === "linda-ann-sparks" &&
    [
      "fs-dora-eugene-edwards-gx29-h73",
      "fs-kathryn-ann-pendley-gx29-42n",
    ].includes(p.parentId)
      ? { ...p, confidence: "verified" as const }
      : asProvisional(p),
  ),
  ...REVIEW_PARENT_CHILD,
  ...DUTCH_DEPTH_PARENT_CHILD,
  ...MARACCHINI_PARENT_CHILD,
  ...NORTHERN_EUROPE_PARENT_CHILD,
  ...US_GAPS_PARENT_CHILD,
  ...PIEDMONT_PARENT_CHILD,
  ...SLOVENIA_RUTAR_PARENT_CHILD,
];
export const SEED_UNIONS = [
  ...UNIONS,
  ...FS_UNIONS.map((u) =>
    [
      "union-fs-fs-erminia-donini-g4-fs-pietro-panichi-ps",
      "union-fs-fs-clara-neirotti-gz-fs-giuseppe-maracchi",
      "union-fs-fs-giuseppe-neirotti-fs-maria-bretto-g4ng",
      "union-fs-fs-angelo-bretto-gsh-fs-maria-carneglia-g",
    ].includes(u.id)
      ? u
      : asProvisional(u),
  ),
  ...LINDA_UNIONS.map(asProvisional),
  ...REVIEW_UNIONS,
  ...DUTCH_DEPTH_UNIONS,
  ...NORTHERN_EUROPE_UNIONS,
  ...US_GAPS_UNIONS,
  ...PIEDMONT_UNIONS,
  ...SLOVENIA_RUTAR_UNIONS,
];
function withBlobMedia(artifact: SeedArtifact): SeedArtifact {
  if (artifact.blobUrl) return artifact;
  const hit = BLOBS[artifact.id];
  if (!hit) return artifact;
  return {
    ...artifact,
    blobUrl: hit.url,
    blobPathname: hit.pathname,
    mimeType: hit.pathname.endsWith(".png") ? "image/png" : "image/jpeg",
  };
}

export const SEED_LIFE_EVENTS = LIFE_EVENTS;
export const SEED_ARTIFACTS = [
  ...ARTIFACTS,
  ...EXTENDED_ARTIFACTS,
  ...FS_ARTIFACTS,
  ...LINDA_ARTIFACTS,
  ...REVIEW_ARTIFACTS,
  ...DUTCH_DEPTH_ARTIFACTS,
  ...MARACCHINI_ARTIFACTS,
  ...NORTHERN_EUROPE_ARTIFACTS,
  ...US_GAPS_ARTIFACTS,
  ...PIEDMONT_ARTIFACTS,
  ...MILITARY_IMMIGRATION_ARTIFACTS,
  ...BLM_PATENT_ARTIFACTS,
  ...MODERN_VITAL_ARTIFACTS,
  ...PRESS_CLIPPING_ARTIFACTS,
  ...SLOVENIA_RUTAR_ARTIFACTS,
  ...REVWAR_SPARKS_ARTIFACTS,
].map(withBlobMedia);
export const SEED_SOURCES = [
  ...SOURCES,
  ...EXTENDED_SOURCES,
  ...FS_SOURCES,
  ...LINDA_SOURCES,
  ...REVIEW_SOURCES,
  ...DUTCH_DEPTH_SOURCES,
  ...MARACCHINI_SOURCES,
  ...NORTHERN_EUROPE_SOURCES,
  ...US_GAPS_SOURCES,
  ...PIEDMONT_SOURCES,
  ...MILITARY_IMMIGRATION_SOURCES,
  ...BLM_PATENT_SOURCES,
  ...MODERN_VITAL_SOURCES,
  ...PRESS_CLIPPING_SOURCES,
  ...SLOVENIA_RUTAR_SOURCES,
  ...REVWAR_SPARKS_SOURCES,
];
