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
  KATHRYN_BOOK_ARTIFACTS,
  KATHRYN_BOOK_LIFE_EVENTS,
  KATHRYN_BOOK_PARENT_CHILD,
  KATHRYN_BOOK_PEOPLE,
  KATHRYN_BOOK_SOURCES,
  KATHRYN_BOOK_UNIONS,
} from "./kathryn-book";
import {
  LINDA_DEPTH_PARENT_CHILD,
  LINDA_DEPTH_PEOPLE,
  LINDA_DEPTH_SOURCES,
  LINDA_DEPTH_UNIONS,
} from "./linda-depth";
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
  SPARKS_PAPERS_ARTIFACTS,
  SPARKS_PAPERS_LIFE_EVENTS,
  SPARKS_PAPERS_PARENT_CHILD,
  SPARKS_PAPERS_PEOPLE,
  SPARKS_PAPERS_SOURCES,
  SPARKS_PAPERS_UNIONS,
} from "./sparks-papers";
import {
  US_GAPS_ARTIFACTS,
  US_GAPS_PARENT_CHILD,
  US_GAPS_PEOPLE,
  US_GAPS_SOURCES,
  US_GAPS_UNIONS,
} from "./us-gaps-depth";
import {
  WAVE3_ARTIFACTS,
  WAVE3_PARENT_CHILD,
  WAVE3_PEOPLE,
  WAVE3_SOURCES,
  WAVE3_UNIONS,
} from "./wave3-verification-depth";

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
  // Wave 3 — Verified via original Digitalarkivet & AlleFriezen/OpenArchieven civil acts
  "fs-jens-kristian-augustinusen-lzj2-6xs",
  "fs-anne-olsdatter-lwvq-m1l",
  "fs-augustinus-jensen-kdb5-x63",
  "fs-anne-davidsdatter-khsr-4f4",
  "fs-ole-gulbrandsen-mdyw-ymk",
  "fs-kari-gulbrandsdatter-2wmg-4r2",
  "fs-rasmus-johannes-ose-lvcw-zl3",
  "fs-berthe-marie-velle-lvcw-zyl",
  "fs-anders-colbensen-mx6h-knf",
  "fs-berte-maria-davidsdatter-mork-mx6w-265",
  "fs-lars-knudsen-khjr-qfl",
  "fs-oline-severine-larsdr-mx8j-zmr",
  "fs-antje-anna-de-vries-llmh-7jy",
  "fs-sybe-hiddes-de-vries-k42g-rch",
  "fs-akke-klazes-wiersma-kn7h-mbr",
  "fs-hidde-jacobs-de-vries-lhz8-t5v",
  "fs-antje-sybes-jorna-gvqx-bv8",
  "fs-klaas-aukes-wiersma-2wvc-8lc",
  "fs-klaaske-douwes-westra-l8qk-3ms",
  "fs-dingena-van-vuren-l1pk-gdn",
  "fs-gerrit-lems-9qyc-pq7",
  "fs-hilligje-veldhoen-lz5b-ynb",
  "fs-bastiaan-de-jong-2cys-zs9",
  "fs-maria-kapteijn-kz7p-3jw",
  "fs-jan-hendrik-jasper-9v32-my9",
  "fs-kaatje-jans-van-den-burg-9v32-myq",
  "fs-jacob-meikes-myke-elsma-gmt9-dhk",
  "fs-tjamke-jacobs-hempenius-gmtm-1z9",
  "fs-jacobus-jans-jasper-ghwh-y2r",
  "fs-riemke-jacobs-elsma-llml-njb",
  // Kathryn (Pendley) Edwards Family Memory Book — verified via original certificates, discharges & sworn 1932 affidavit
  "fs-ernest-neophus-pendley-knzg-dvx",
  "fs-lena-greenfield-kzpb-cyv",
  "fs-milburn-pendley-klyd-5lh",
  "fs-florence-earl-tune-lz5q-s53",
  "fs-dr-james-thomas-sanford-greenfield-klj2-f2g",
  "fs-luticia-lutitia-lavendar-k2qq-y8b",
  "fs-john-calvert-lavender-lrmx-7mk",
  "fs-mary-frances-potts-lhdy-g5f",
  "fs-martha-patsey-humphrey-2w3y-b57",
  // Tier-1 Established Colonial / Early-Statehood & Datterode Hessen proofs
  "fs-conrad-ronshausen-l7ps-lvc",
  "fs-dorothee-juliane-lange-l55j-6nd",
  "fs-nancy-j-benesh-kvkb-ctc",
  "fs-capt-thomas-truman-greenfield-lvzp-h17",
  "fs-priscilla-beckett-kjz3-qbq",
  "fs-winnefred-speight-turner-kjh9-4d4",
  "fs-larkin-sylvester-pendley-lhnd-t6w",
  "fs-william-pickard-tune-lcj4-ql1",
  "fs-elizabeth-ann-beckum-lcj4-qtp",
  "fs-samuel-adley-shull-l5p7-ylq",
  "fs-mary-ellen-jones-9ccm-q6l",
  "fs-john-calvin-potts-lr4v-phn",
  "fs-anderson-lavendar-lwfv-pm5",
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

const PORTRAIT_KEY_OVERRIDES: Record<string, string> = {
  "fs-dora-eugene-edwards-gx29-h73": "portrait-dora-eugene-edwards",
  "fs-kathryn-ann-pendley-gx29-42n": "portrait-kathryn-ann-pendley",
  "fs-lena-greenfield-kzpb-cyv": "portrait-lena-greenfield",
  "fs-luticia-lutitia-lavendar-k2qq-y8b": "portrait-luticia-lavender",
  "fs-dr-james-thomas-sanford-greenfield-klj2-f2g": "portrait-jts-greenfield",
  "kb-thomas-gurod-greenfield": "portrait-thomas-gurod-greenfield",
  "kb-earl-moore-greenfield": "portrait-earl-moore-greenfield",
  "kb-eugene-bud-pendley": "portrait-eugene-bud-pendley",
  "kb-grover-c-lavender": "portrait-grover-lavender",
};

function withPortraitAvatar(person: NewPersonRow): NewPersonRow {
  if (person.avatarUrl) return person;
  const overrideKey = PORTRAIT_KEY_OVERRIDES[person.id];
  const hit =
    (overrideKey ? BLOBS[overrideKey] : undefined) ??
    BLOBS[`portrait:${person.id}`];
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
  ...WAVE3_PEOPLE,
  ...KATHRYN_BOOK_PEOPLE,
  ...LINDA_DEPTH_PEOPLE,
  ...SPARKS_PAPERS_PEOPLE,
].map(withPortraitAvatar);

export const SEED_PARENT_CHILD = [
  ...PARENT_CHILD,
  ...FS_PARENT_CHILD.map((p) =>
    (reviewedIdentities.has(p.parentId) &&
      (reviewedIdentities.has(p.childId) ||
        [
          "alipio-panichi",
          "wanda-deleski-rutar",
          "billie-june-wester-sparks",
          "rose-panichi",
          "james-jasper",
          "otillia-borg-sather",
          "mary-garden",
          "hendrika-van-vuren-visser",
          "pleun-lems",
          "maria-de-jong-lems",
        ].includes(p.childId))) ||
    (p.childId === "fs-pietro-panichi-ps3g-vfs" &&
      ["fs-antonio-panichi-ghdf-z42", "fs-anna-petroni-ghdf-c9l"].includes(
        p.parentId,
      ))
      ? { ...p, confidence: "verified" as const }
      : asProvisional(p),
  ),
  ...LINDA_PARENT_CHILD.map((p) =>
    (p.childId === "linda-ann-sparks" &&
      [
        "fs-dora-eugene-edwards-gx29-h73",
        "fs-kathryn-ann-pendley-gx29-42n",
      ].includes(p.parentId)) ||
    (reviewedIdentities.has(p.parentId) && reviewedIdentities.has(p.childId))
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
  ...WAVE3_PARENT_CHILD,
  ...KATHRYN_BOOK_PARENT_CHILD,
  ...LINDA_DEPTH_PARENT_CHILD,
  ...SPARKS_PAPERS_PARENT_CHILD,
];
export const SEED_UNIONS = [
  ...UNIONS,
  ...FS_UNIONS.map((u) =>
    [
      "union-fs-fs-erminia-donini-g4-fs-pietro-panichi-ps",
      "union-fs-fs-clara-neirotti-gz-fs-giuseppe-maracchi",
      "union-fs-fs-giuseppe-neirotti-fs-maria-bretto-g4ng",
      "union-fs-fs-angelo-bretto-gsh-fs-maria-carneglia-g",
    ].includes(u.id) ||
    (reviewedIdentities.has(u.person1Id) && reviewedIdentities.has(u.person2Id))
      ? { ...u, confidence: "verified" as const }
      : asProvisional(u),
  ),
  ...LINDA_UNIONS.map((u) =>
    u.id === "union-linda-fs-edward-forrest--fs-goldie-pearl-gi" ||
    (reviewedIdentities.has(u.person1Id) && reviewedIdentities.has(u.person2Id))
      ? { ...u, confidence: "verified" as const }
      : asProvisional(u),
  ),
  ...REVIEW_UNIONS,
  ...DUTCH_DEPTH_UNIONS,
  ...NORTHERN_EUROPE_UNIONS,
  ...US_GAPS_UNIONS,
  ...PIEDMONT_UNIONS,
  ...SLOVENIA_RUTAR_UNIONS,
  ...WAVE3_UNIONS,
  ...KATHRYN_BOOK_UNIONS,
  ...LINDA_DEPTH_UNIONS,
  ...SPARKS_PAPERS_UNIONS,
];
function withBlobMedia(artifact: SeedArtifact): SeedArtifact {
  if (artifact.blobUrl) return artifact;
  const hit =
    (artifact.blobKey ? BLOBS[artifact.blobKey] : undefined) ??
    BLOBS[artifact.id];
  if (!hit) return artifact;
  return {
    ...artifact,
    blobUrl: hit.url,
    blobPathname: hit.pathname,
    mimeType: hit.pathname.endsWith(".png") ? "image/png" : "image/jpeg",
  };
}

export const SEED_LIFE_EVENTS = [
  ...LIFE_EVENTS,
  ...KATHRYN_BOOK_LIFE_EVENTS,
  ...SPARKS_PAPERS_LIFE_EVENTS,
];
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
  ...WAVE3_ARTIFACTS,
  ...KATHRYN_BOOK_ARTIFACTS,
  ...SPARKS_PAPERS_ARTIFACTS,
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
  ...WAVE3_SOURCES,
  ...KATHRYN_BOOK_SOURCES,
  ...LINDA_DEPTH_SOURCES,
  ...SPARKS_PAPERS_SOURCES,
];
