import {
  REVIEW_ARTIFACTS,
  REVIEW_PARENT_CHILD,
  REVIEW_PEOPLE,
  REVIEW_SOURCES,
  REVIEW_UNIONS,
} from "./archival-review";
import { ARTIFACTS, SOURCES } from "./artifacts";
import { EXTENDED_ARTIFACTS, EXTENDED_SOURCES } from "./artifacts-extended";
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
import { KOOPMAN_PEOPLE } from "./people-koopman";
import { MATERNAL_PEOPLE } from "./people-maternal";
import { PATERNAL_PEOPLE } from "./people-paternal";
import { PARENT_CHILD, UNIONS } from "./relations";

// The old source-count heuristic is not evidence of verification. Retain tree
// imports as provisional research, except identities rechecked against originals.
const reviewedIdentities = new Set([
  "fs-giuseppe-maracchini-gz8f-2n8",
  "fs-clara-neirotti-gz8f-flr",
  "fs-pietro-panichi-ps3g-vfs",
  "fs-erminia-donini-g4km-cy4",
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

export const SEED_PEOPLE = [
  ...PATERNAL_PEOPLE,
  ...MATERNAL_PEOPLE,
  ...KOOPMAN_PEOPLE,
  ...FS_PEOPLE.map((p) => (reviewedIdentities.has(p.id) ? p : asTreeLead(p))),
  ...LINDA_PEOPLE.map(asTreeLead),
  ...REVIEW_PEOPLE,
  ...DUTCH_DEPTH_PEOPLE,
  ...MARACCHINI_PEOPLE,
];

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
      ))
      ? p
      : asProvisional(p),
  ),
  ...LINDA_PARENT_CHILD.map(asProvisional),
  ...REVIEW_PARENT_CHILD,
  ...DUTCH_DEPTH_PARENT_CHILD,
  ...MARACCHINI_PARENT_CHILD,
];
export const SEED_UNIONS = [
  ...UNIONS,
  ...FS_UNIONS.map((u) =>
    u.id === "union-fs-fs-erminia-donini-g4-fs-pietro-panichi-ps"
      ? u
      : asProvisional(u),
  ),
  ...LINDA_UNIONS.map(asProvisional),
  ...REVIEW_UNIONS,
  ...DUTCH_DEPTH_UNIONS,
];
export const SEED_LIFE_EVENTS = LIFE_EVENTS;
export const SEED_ARTIFACTS = [
  ...ARTIFACTS,
  ...EXTENDED_ARTIFACTS,
  ...FS_ARTIFACTS,
  ...LINDA_ARTIFACTS,
  ...REVIEW_ARTIFACTS,
  ...DUTCH_DEPTH_ARTIFACTS,
  ...MARACCHINI_ARTIFACTS,
];
export const SEED_SOURCES = [
  ...SOURCES,
  ...EXTENDED_SOURCES,
  ...FS_SOURCES,
  ...LINDA_SOURCES,
  ...REVIEW_SOURCES,
  ...DUTCH_DEPTH_SOURCES,
  ...MARACCHINI_SOURCES,
];
