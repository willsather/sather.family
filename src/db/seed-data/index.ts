import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

import {
  computeGedcomHash,
  type GedcomArtifact,
  type GedcomLifeEvent,
  type GedcomParentChild,
  type GedcomSource,
  type GedcomUnion,
  parseGedcomToArchive,
} from "@/lib/gedcom";

import type { NewPersonRow } from "../schema";

export const SEED_GEDCOM_PATH = path.join(
  process.cwd(),
  "data",
  "sather-family.ged",
);

export const SEED_GEDCOM_AVAILABLE = existsSync(SEED_GEDCOM_PATH);

const rawGedcom = SEED_GEDCOM_AVAILABLE
  ? readFileSync(SEED_GEDCOM_PATH, "utf8")
  : "";
const parsed = SEED_GEDCOM_AVAILABLE
  ? parseGedcomToArchive(rawGedcom)
  : {
      people: [],
      parentChild: [],
      unions: [],
      lifeEvents: [],
      artifacts: [],
      sources: [],
    };

export const SEED_GEDCOM_HASH = SEED_GEDCOM_AVAILABLE
  ? computeGedcomHash(rawGedcom)
  : "";
export const SEED_PEOPLE: NewPersonRow[] = parsed.people.map((p) => ({
  ...p,
  sex: p.sex ?? "Unknown",
  isLiving: p.isLiving ?? false,
  birthDateApprox: p.birthDateApprox ?? false,
  deathDateApprox: p.deathDateApprox ?? false,
  confidence: p.confidence ?? "verified",
  factVerifications: p.factVerifications ?? {},
  familySide: p.familySide ?? "sather",
}));
export const SEED_PARENT_CHILD: GedcomParentChild[] = parsed.parentChild;
export const SEED_UNIONS: GedcomUnion[] = parsed.unions;
export const SEED_LIFE_EVENTS: GedcomLifeEvent[] = parsed.lifeEvents;
export const SEED_ARTIFACTS: GedcomArtifact[] = parsed.artifacts;
export const SEED_SOURCES: GedcomSource[] = parsed.sources;
