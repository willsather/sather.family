import { createHash } from "node:crypto";

import type { FactVerificationMap } from "./types";

export interface GedcomPerson {
  id: string;
  firstName: string;
  middleName?: string | null;
  lastName: string;
  maidenName?: string | null;
  nickname?: string | null;
  sex?: string | null;
  isLiving?: boolean | null;
  birthYear?: number | null;
  birthMonth?: number | null;
  birthDay?: number | null;
  birthDateText?: string | null;
  birthDateApprox?: boolean | null;
  birthPlace?: string | null;
  birthCountry?: string | null;
  birthLat?: number | null;
  birthLng?: number | null;
  deathYear?: number | null;
  deathMonth?: number | null;
  deathDay?: number | null;
  deathDateText?: string | null;
  deathDateApprox?: boolean | null;
  deathPlace?: string | null;
  deathCountry?: string | null;
  deathLat?: number | null;
  deathLng?: number | null;
  burialPlace?: string | null;
  burialLat?: number | null;
  burialLng?: number | null;
  occupation?: string | null;
  avatarUrl?: string | null;
  story?: string | null;
  notes?: string | null;
  confidence?: string | null;
  factVerifications?: FactVerificationMap | null;
  familySide?: string | null;
}

export interface GedcomParentChild {
  parentId: string;
  childId: string;
  relationshipType?: string | null;
  confidence?: string | null;
}

export interface GedcomUnion {
  id: string;
  person1Id: string;
  person2Id: string;
  status: string;
  startYear?: number | null;
  startMonth?: number | null;
  startDay?: number | null;
  startDateText?: string | null;
  startPlace?: string | null;
  endYear?: number | null;
  endDateText?: string | null;
  notes?: string | null;
  confidence?: string | null;
}

export interface GedcomLifeEvent {
  id: string;
  personId: string;
  eventType: string;
  title: string;
  year?: number | null;
  month?: number | null;
  day?: number | null;
  dateText?: string | null;
  place?: string | null;
  country?: string | null;
  lat?: number | null;
  lng?: number | null;
  description?: string | null;
  sortOrder?: number | null;
}

export interface GedcomArtifact {
  id: string;
  title: string;
  description?: string | null;
  artifactType: string;
  blobUrl?: string | null;
  blobPathname?: string | null;
  mimeType: string;
  width?: number | null;
  height?: number | null;
  year?: number | null;
  dateText?: string | null;
  place?: string | null;
  repository?: string | null;
  transcription?: string | null;
  translation?: string | null;
  analysis?: string | null;
  sourceUrl?: string | null;
  personIds: string[];
}

export interface GedcomSource {
  id: string;
  personId?: string | null;
  artifactId?: string | null;
  title: string;
  repository?: string | null;
  citation?: string | null;
  url?: string | null;
  verified?: boolean | null;
}

export interface GedcomArchiveData {
  people: GedcomPerson[];
  parentChild: GedcomParentChild[];
  unions: GedcomUnion[];
  lifeEvents: GedcomLifeEvent[];
  artifacts: GedcomArtifact[];
  sources: GedcomSource[];
}

const MONTHS = [
  "JAN",
  "FEB",
  "MAR",
  "APR",
  "MAY",
  "JUN",
  "JUL",
  "AUG",
  "SEP",
  "OCT",
  "NOV",
  "DEC",
] as const;

const MONTH_INDEX = new Map<string, number>(
  MONTHS.map((m, idx) => [m, idx + 1]),
);

const SCHEMA_EXTENSIONS: Array<[string, string]> = [
  ["_MIDN", "https://sather.family/gedcom/middle-name"],
  ["_MAIDEN", "https://sather.family/gedcom/maiden-name"],
  ["_LIVING", "https://sather.family/gedcom/is-living"],
  ["_SIDE", "https://sather.family/gedcom/family-side"],
  ["_CONF", "https://sather.family/gedcom/confidence"],
  ["_VERIF", "https://sather.family/gedcom/fact-verifications"],
  ["_COUNTRY", "https://sather.family/gedcom/country-iso2"],
  ["_STORY", "https://sather.family/gedcom/story"],
  ["_PRIM", "https://sather.family/gedcom/primary-portrait"],
  ["_ID", "https://sather.family/gedcom/entity-id"],
  ["_SORT", "https://sather.family/gedcom/sort-order"],
  ["_STATUS", "https://sather.family/gedcom/union-status"],
  ["_P1", "https://sather.family/gedcom/union-person1"],
  ["_P2", "https://sather.family/gedcom/union-person2"],
  ["_REL", "https://sather.family/gedcom/relationship-type"],
  ["_END_YEAR", "https://sather.family/gedcom/end-year"],
  ["_END_DATE_TEXT", "https://sather.family/gedcom/end-date-text"],
  ["_TYPE", "https://sather.family/gedcom/artifact-type"],
  ["_PATH", "https://sather.family/gedcom/blob-pathname"],
  ["_WIDTH", "https://sather.family/gedcom/width"],
  ["_HEIGHT", "https://sather.family/gedcom/height"],
  ["_YEAR", "https://sather.family/gedcom/year"],
  ["_DATE_TEXT", "https://sather.family/gedcom/date-text"],
  ["_PLAC", "https://sather.family/gedcom/place"],
  ["_REPO", "https://sather.family/gedcom/repository"],
  ["_TRANS", "https://sather.family/gedcom/transcription"],
  ["_TRANSL", "https://sather.family/gedcom/translation"],
  ["_ANAL", "https://sather.family/gedcom/analysis"],
  ["_URL", "https://sather.family/gedcom/source-url"],
  ["_PERSON", "https://sather.family/gedcom/linked-person"],
  ["_ART", "https://sather.family/gedcom/linked-artifact"],
  ["_VERIFIED", "https://sather.family/gedcom/source-verified"],
];

function escapeGedcom(value: string): string {
  return value.replace(/^@/, "@@");
}

function unescapeGedcom(value: string): string {
  return value.replace(/^@@/, "@");
}

function formatGedcomDate(
  year?: number | null,
  month?: number | null,
  day?: number | null,
  approx?: boolean | null,
): string | null {
  if (year == null) return null;
  const m = month && month >= 1 && month <= 12 ? MONTHS[month - 1] : null;
  return [
    approx ? "ABT" : null,
    m && day != null ? String(day) : null,
    m,
    String(year),
  ]
    .filter(Boolean)
    .join(" ");
}

function parseGedcomDate(raw?: string | null): {
  year: number | null;
  month: number | null;
  day: number | null;
  approx: boolean;
} {
  if (!raw) return { year: null, month: null, day: null, approx: false };
  const tokens = raw.trim().split(/\s+/);
  let approx = false;
  if (tokens[0] === "ABT") {
    approx = true;
    tokens.shift();
  }
  let year: number | null = null;
  let month: number | null = null;
  let day: number | null = null;
  if (tokens.length === 1) {
    const y = Number.parseInt(tokens[0], 10);
    if (!Number.isNaN(y)) year = y;
  } else if (tokens.length === 2) {
    month = MONTH_INDEX.get(tokens[0]) ?? null;
    const y = Number.parseInt(tokens[1], 10);
    if (!Number.isNaN(y)) year = y;
  } else if (tokens.length >= 3) {
    const d = Number.parseInt(tokens[0], 10);
    if (!Number.isNaN(d)) day = d;
    month = MONTH_INDEX.get(tokens[1]) ?? null;
    const y = Number.parseInt(tokens[2], 10);
    if (!Number.isNaN(y)) year = y;
  }
  return { year, month, day, approx };
}

function formatLat(lat: number): string {
  return `${lat >= 0 ? "N" : "S"}${Math.abs(lat)}`;
}

function formatLng(lng: number): string {
  return `${lng >= 0 ? "E" : "W"}${Math.abs(lng)}`;
}

function parseLat(raw?: string | null): number | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  const sign = trimmed.startsWith("S") ? -1 : 1;
  const num = Number.parseFloat(trimmed.replace(/^[NS]/i, ""));
  return Number.isNaN(num) ? null : sign * num;
}

function parseLng(raw?: string | null): number | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  const sign = trimmed.startsWith("W") ? -1 : 1;
  const num = Number.parseFloat(trimmed.replace(/^[EW]/i, ""));
  return Number.isNaN(num) ? null : sign * num;
}

export function computeGedcomHash(text: string): string {
  return createHash("sha256").update(text, "utf8").digest("hex");
}

export function serializeArchiveToGedcom(data: GedcomArchiveData): string {
  const lines: string[] = [];

  const emit = (level: number, tag: string, value?: string | null) => {
    if (value == null) {
      lines.push(`${level} ${tag}`);
      return;
    }
    const parts = value.split(/\r?\n/);
    const first = parts[0] ?? "";
    lines.push(
      first.length > 0
        ? `${level} ${tag} ${escapeGedcom(first)}`
        : `${level} ${tag}`,
    );
    for (let i = 1; i < parts.length; i++) {
      const part = parts[i];
      lines.push(
        part.length > 0
          ? `${level + 1} CONT ${escapeGedcom(part)}`
          : `${level + 1} CONT`,
      );
    }
  };

  const emitRef = (level: number, tag: string, xref: string) => {
    lines.push(`${level} ${tag} @${xref}@`);
  };

  const emitEventBlock = (
    level: number,
    tag: string,
    opts: {
      value?: string | null;
      id?: string | null;
      type?: string | null;
      year?: number | null;
      month?: number | null;
      day?: number | null;
      approx?: boolean | null;
      dateText?: string | null;
      place?: string | null;
      country?: string | null;
      lat?: number | null;
      lng?: number | null;
      description?: string | null;
      sortOrder?: number | null;
    },
  ) => {
    emit(level, tag, opts.value ?? null);
    if (opts.id) emit(level + 1, "_ID", opts.id);
    if (opts.type) emit(level + 1, "TYPE", opts.type);
    const gedDate = formatGedcomDate(
      opts.year,
      opts.month,
      opts.day,
      opts.approx,
    );
    if (gedDate) {
      emit(level + 1, "DATE", gedDate);
      if (opts.dateText != null) emit(level + 2, "PHRASE", opts.dateText);
    } else if (opts.dateText != null) {
      emit(level + 1, "_DATE_TEXT", opts.dateText);
    }
    if (opts.place != null || opts.lat != null || opts.lng != null) {
      emit(level + 1, "PLAC", opts.place ?? "");
      if (opts.lat != null || opts.lng != null) {
        emit(level + 2, "MAP");
        if (opts.lat != null) emit(level + 3, "LATI", formatLat(opts.lat));
        if (opts.lng != null) emit(level + 3, "LONG", formatLng(opts.lng));
      }
    }
    if (opts.country != null) emit(level + 1, "_COUNTRY", opts.country);
    if (opts.sortOrder != null)
      emit(level + 1, "_SORT", String(opts.sortOrder));
    if (opts.description != null) emit(level + 1, "NOTE", opts.description);
  };

  const indiByPersonId = new Map<string, string>();
  const personSexById = new Map<string, string>();
  data.people.forEach((p, idx) => {
    indiByPersonId.set(p.id, `I${idx + 1}`);
    personSexById.set(p.id, p.sex ?? "Unknown");
  });

  const objeByArtifactId = new Map<string, string>();
  data.artifacts.forEach((a, idx) => {
    objeByArtifactId.set(a.id, `M${idx + 1}`);
  });

  const eventsByPerson = new Map<string, GedcomLifeEvent[]>();
  for (const ev of data.lifeEvents) {
    const list = eventsByPerson.get(ev.personId) ?? [];
    list.push(ev);
    eventsByPerson.set(ev.personId, list);
  }

  const artifactsByPerson = new Map<string, string[]>();
  for (const art of data.artifacts) {
    for (const pid of art.personIds) {
      const list = artifactsByPerson.get(pid) ?? [];
      list.push(art.id);
      artifactsByPerson.set(pid, list);
    }
  }

  // Header
  emit(0, "HEAD");
  emit(1, "GEDC");
  emit(2, "VERS", "7.0");
  emit(1, "SOUR", "SATHER.FAMILY");
  emit(2, "NAME", "sather.family");
  emit(1, "SCHMA");
  for (const [tag, uri] of SCHEMA_EXTENSIONS) {
    emit(2, "TAG", `${tag} ${uri}`);
  }

  // Individuals
  for (const p of data.people) {
    const xref = indiByPersonId.get(p.id);
    if (!xref) continue;
    lines.push(`0 @${xref}@ INDI`);
    emit(1, "EXID", p.id);
    emit(2, "TYPE", "https://sather.family/person");

    const given = [p.firstName, p.middleName].filter(Boolean).join(" ");
    const surname = p.lastName === "(unknown)" ? "" : p.lastName;
    emit(1, "NAME", `${given} /${surname}/`);
    emit(2, "GIVN", p.firstName);
    if (p.middleName != null) emit(2, "_MIDN", p.middleName);
    emit(2, "SURN", p.lastName);
    if (p.nickname != null) emit(2, "NICK", p.nickname);

    if (p.maidenName != null) {
      if (p.maidenName !== p.lastName) {
        emit(1, "NAME", `${given} /${p.maidenName}/`);
        emit(2, "TYPE", "BIRTH");
        emit(2, "SURN", p.maidenName);
      } else {
        emit(1, "_MAIDEN", p.maidenName);
      }
    }

    const sexCode = p.sex === "Male" ? "M" : p.sex === "Female" ? "F" : "U";
    emit(1, "SEX", sexCode);
    emit(1, "_LIVING", p.isLiving ? "Y" : "N");
    emit(1, "_SIDE", p.familySide ?? "sather");
    emit(1, "_CONF", p.confidence ?? "verified");
    if (p.factVerifications && Object.keys(p.factVerifications).length > 0) {
      emit(1, "_VERIF", JSON.stringify(p.factVerifications));
    }

    if (
      p.birthYear != null ||
      p.birthDateText != null ||
      p.birthPlace != null ||
      p.birthCountry != null ||
      p.birthLat != null ||
      p.birthLng != null
    ) {
      emitEventBlock(1, "BIRT", {
        year: p.birthYear,
        month: p.birthMonth,
        day: p.birthDay,
        approx: p.birthDateApprox,
        dateText: p.birthDateText,
        place: p.birthPlace,
        country: p.birthCountry,
        lat: p.birthLat,
        lng: p.birthLng,
      });
    }

    if (
      p.deathYear != null ||
      p.deathDateText != null ||
      p.deathPlace != null ||
      p.deathCountry != null ||
      p.deathLat != null ||
      p.deathLng != null
    ) {
      emitEventBlock(1, "DEAT", {
        year: p.deathYear,
        month: p.deathMonth,
        day: p.deathDay,
        approx: p.deathDateApprox,
        dateText: p.deathDateText,
        place: p.deathPlace,
        country: p.deathCountry,
        lat: p.deathLat,
        lng: p.deathLng,
      });
    }

    if (p.burialPlace != null || p.burialLat != null || p.burialLng != null) {
      emitEventBlock(1, "BURI", {
        place: p.burialPlace,
        lat: p.burialLat,
        lng: p.burialLng,
      });
    }

    if (p.occupation != null) emit(1, "OCCU", p.occupation);

    if (p.avatarUrl != null) {
      emit(1, "OBJE");
      emit(2, "FILE", p.avatarUrl);
      emit(3, "FORM", "image/jpeg");
      emit(2, "_PRIM", "Y");
    }

    for (const artId of artifactsByPerson.get(p.id) ?? []) {
      const mref = objeByArtifactId.get(artId);
      if (mref) emitRef(1, "OBJE", mref);
    }

    if (p.story != null) emit(1, "_STORY", p.story);
    if (p.notes != null) emit(1, "NOTE", p.notes);

    for (const ev of eventsByPerson.get(p.id) ?? []) {
      emitEventBlock(1, "EVEN", {
        value: ev.title,
        id: ev.id,
        type: ev.eventType,
        year: ev.year,
        month: ev.month,
        day: ev.day,
        dateText: ev.dateText,
        place: ev.place,
        country: ev.country,
        lat: ev.lat,
        lng: ev.lng,
        description: ev.description,
        sortOrder: ev.sortOrder,
      });
    }
  }

  // Families: first all explicit unions, then lossless parent-child links
  interface FamBlock {
    union?: GedcomUnion;
    singleParentId?: string;
    children: Array<{
      childId: string;
      links: GedcomParentChild[];
    }>;
  }

  const unionBlocks: FamBlock[] = data.unions.map((u) => ({
    union: u,
    children: [],
  }));
  const unionByPair = new Map<string, FamBlock>();
  for (const b of unionBlocks) {
    if (!b.union) continue;
    const key = [b.union.person1Id, b.union.person2Id].sort().join("|");
    if (!unionByPair.has(key)) unionByPair.set(key, b);
  }

  const singleBlocks = new Map<string, FamBlock>();
  const relsByChild = new Map<string, GedcomParentChild[]>();
  for (const rel of data.parentChild) {
    const list = relsByChild.get(rel.childId) ?? [];
    list.push(rel);
    relsByChild.set(rel.childId, list);
  }

  for (const [childId, rels] of relsByChild) {
    const used = new Set<string>();
    for (let i = 0; i < rels.length; i++) {
      const r1 = rels[i];
      if (used.has(r1.parentId)) continue;
      let matched = false;
      for (let j = i + 1; j < rels.length; j++) {
        const r2 = rels[j];
        if (used.has(r2.parentId)) continue;
        const pairKey = [r1.parentId, r2.parentId].sort().join("|");
        const block = unionByPair.get(pairKey);
        if (
          block &&
          (r1.relationshipType ?? "biological") ===
            (r2.relationshipType ?? "biological") &&
          (r1.confidence ?? "verified") === (r2.confidence ?? "verified")
        ) {
          block.children.push({ childId, links: [r1, r2] });
          used.add(r1.parentId);
          used.add(r2.parentId);
          matched = true;
          break;
        }
      }
      if (!matched) {
        let sb = singleBlocks.get(r1.parentId);
        if (!sb) {
          sb = { singleParentId: r1.parentId, children: [] };
          singleBlocks.set(r1.parentId, sb);
        }
        sb.children.push({ childId, links: [r1] });
        used.add(r1.parentId);
      }
    }
  }

  const allFamilies = [...unionBlocks, ...singleBlocks.values()];
  allFamilies.forEach((fam, idx) => {
    lines.push(`0 @F${idx + 1}@ FAM`);
    if (fam.union) {
      const u = fam.union;
      emit(1, "EXID", u.id);
      emit(2, "TYPE", "https://sather.family/union");
      const p1Xref = indiByPersonId.get(u.person1Id);
      const p2Xref = indiByPersonId.get(u.person2Id);
      if (!p1Xref || !p2Xref) {
        throw new Error(`Unknown union partner in ${u.id}`);
      }
      const p1Sex = personSexById.get(u.person1Id);
      const p2Sex = personSexById.get(u.person2Id);
      if (p1Sex === "Female" && p2Sex === "Male") {
        emitRef(1, "HUSB", p2Xref);
        emitRef(1, "WIFE", p1Xref);
      } else {
        emitRef(1, "HUSB", p1Xref);
        emitRef(1, "WIFE", p2Xref);
      }
      emitRef(1, "_P1", p1Xref);
      emitRef(1, "_P2", p2Xref);
      emit(1, "_STATUS", u.status);
      emit(1, "_CONF", u.confidence ?? "verified");

      if (
        u.status !== "unmarried" &&
        (u.startYear != null ||
          u.startDateText != null ||
          u.startPlace != null ||
          u.status === "married")
      ) {
        emitEventBlock(1, "MARR", {
          year: u.startYear,
          month: u.startMonth,
          day: u.startDay,
          dateText: u.startDateText,
          place: u.startPlace,
        });
      }
      if (
        u.status === "divorced" ||
        u.endYear != null ||
        u.endDateText != null
      ) {
        emit(1, "DIV");
        if (u.endYear != null) emit(2, "_END_YEAR", String(u.endYear));
        if (u.endDateText != null) emit(2, "_END_DATE_TEXT", u.endDateText);
      }
      if (u.notes != null) emit(1, "NOTE", u.notes);
    } else if (fam.singleParentId) {
      const pXref = indiByPersonId.get(fam.singleParentId);
      if (!pXref) {
        throw new Error(`Unknown single parent ${fam.singleParentId}`);
      }
      const pSex = personSexById.get(fam.singleParentId);
      emitRef(1, pSex === "Female" ? "WIFE" : "HUSB", pXref);
      emit(1, "_STATUS", "single_parent");
    }

    for (const ch of fam.children) {
      const cXref = indiByPersonId.get(ch.childId);
      if (!cXref) throw new Error(`Unknown child ${ch.childId}`);
      const first = ch.links[0];
      emitRef(1, "CHIL", cXref);
      emit(2, "_REL", first.relationshipType ?? "biological");
      emit(2, "_CONF", first.confidence ?? "verified");
    }
  });

  // Artifacts (OBJE)
  for (const art of data.artifacts) {
    const xref = objeByArtifactId.get(art.id);
    if (!xref) continue;
    lines.push(`0 @${xref}@ OBJE`);
    emit(1, "EXID", art.id);
    emit(2, "TYPE", "https://sather.family/artifact");
    emit(1, "FILE", art.blobUrl ?? "");
    emit(2, "FORM", art.mimeType ?? "image/jpeg");
    emit(3, "MEDI", art.artifactType);
    emit(2, "TITL", art.title);
    if (art.blobPathname != null) emit(2, "_PATH", art.blobPathname);
    emit(1, "_TYPE", art.artifactType);
    if (art.width != null) emit(1, "_WIDTH", String(art.width));
    if (art.height != null) emit(1, "_HEIGHT", String(art.height));
    if (art.year != null) emit(1, "_YEAR", String(art.year));
    if (art.dateText != null) emit(1, "_DATE_TEXT", art.dateText);
    if (art.place != null) emit(1, "_PLAC", art.place);
    if (art.repository != null) emit(1, "_REPO", art.repository);
    if (art.sourceUrl != null) emit(1, "_URL", art.sourceUrl);
    if (art.description != null) emit(1, "NOTE", art.description);
    if (art.transcription != null) emit(1, "_TRANS", art.transcription);
    if (art.translation != null) emit(1, "_TRANSL", art.translation);
    if (art.analysis != null) emit(1, "_ANAL", art.analysis);
    for (const pid of art.personIds) {
      const pXref = indiByPersonId.get(pid);
      if (pXref) emitRef(1, "_PERSON", pXref);
    }
  }

  // Sources (SOUR)
  data.sources.forEach((src, idx) => {
    lines.push(`0 @S${idx + 1}@ SOUR`);
    emit(1, "EXID", src.id);
    emit(2, "TYPE", "https://sather.family/source");
    emit(1, "TITL", src.title);
    if (src.repository != null) emit(1, "_REPO", src.repository);
    if (src.citation != null) emit(1, "TEXT", src.citation);
    if (src.url != null) emit(1, "WWW", src.url);
    emit(1, "_VERIFIED", src.verified === false ? "N" : "Y");
    if (src.personId) {
      const pXref = indiByPersonId.get(src.personId);
      if (pXref) emitRef(1, "_PERSON", pXref);
    }
    if (src.artifactId) {
      const mXref = objeByArtifactId.get(src.artifactId);
      if (mXref) emitRef(1, "_ART", mXref);
    }
  });

  emit(0, "TRLR");
  return `${lines.join("\n")}\n`;
}

interface GedcomNode {
  level: number;
  xref: string | null;
  tag: string;
  value: string | null;
  children: GedcomNode[];
}

function parseGedcomTree(text: string): GedcomNode[] {
  const roots: GedcomNode[] = [];
  const stack: GedcomNode[] = [];

  const rawLines = text.split(/\r?\n/);
  for (const raw of rawLines) {
    if (!raw.trim()) continue;
    const match = raw.match(
      /^(\d+)\s+(?:@([^@]+)@\s+)?([A-Za-z0-9_]+)(?:\s(.*))?$/,
    );
    if (!match) continue;
    const level = Number.parseInt(match[1], 10);
    const xref = match[2] ?? null;
    const tag = match[3];
    const value = match[4] !== undefined ? unescapeGedcom(match[4]) : null;

    if (tag === "CONT" && stack.length > 0) {
      // Attach continuation directly to the immediate parent node
      while (stack.length > 0 && stack[stack.length - 1].level >= level) {
        stack.pop();
      }
      const parent = stack[stack.length - 1];
      if (parent) {
        parent.value = `${parent.value ?? ""}\n${value ?? ""}`;
      }
      continue;
    }

    const node: GedcomNode = { level, xref, tag, value, children: [] };
    while (stack.length > 0 && stack[stack.length - 1].level >= level) {
      stack.pop();
    }
    if (stack.length === 0) {
      roots.push(node);
    } else {
      stack[stack.length - 1].children.push(node);
    }
    stack.push(node);
  }
  return roots;
}

function childOf(node: GedcomNode, tag: string): GedcomNode | undefined {
  return node.children.find((c) => c.tag === tag);
}

function childrenOf(node: GedcomNode, tag: string): GedcomNode[] {
  return node.children.filter((c) => c.tag === tag);
}

function parseXrefValue(val?: string | null): string | null {
  if (!val) return null;
  const m = val.match(/^@([^@]+)@$/);
  return m ? m[1] : null;
}

function parseEventFields(node: GedcomNode) {
  const dateNode = childOf(node, "DATE");
  const parsedDate = parseGedcomDate(dateNode?.value);
  const phraseNode = dateNode ? childOf(dateNode, "PHRASE") : undefined;
  const dateTextNode = childOf(node, "_DATE_TEXT");
  const dateText = phraseNode?.value ?? dateTextNode?.value ?? null;

  const placNode = childOf(node, "PLAC");
  const mapNode = placNode ? childOf(placNode, "MAP") : undefined;
  const lat = parseLat(mapNode ? childOf(mapNode, "LATI")?.value : null);
  const lng = parseLng(mapNode ? childOf(mapNode, "LONG")?.value : null);
  const place =
    placNode?.value && placNode.value.length > 0 ? placNode.value : null;

  const country = childOf(node, "_COUNTRY")?.value ?? null;
  const description = childOf(node, "NOTE")?.value ?? null;
  const sortRaw = childOf(node, "_SORT")?.value;
  const sortOrder = sortRaw != null ? Number.parseInt(sortRaw, 10) : null;

  return {
    year: parsedDate.year,
    month: parsedDate.month,
    day: parsedDate.day,
    approx: parsedDate.approx,
    dateText,
    place,
    country,
    lat,
    lng,
    description,
    sortOrder,
  };
}

export function parseGedcomToArchive(text: string): GedcomArchiveData {
  const roots = parseGedcomTree(text);

  const people: GedcomPerson[] = [];
  const parentChild: GedcomParentChild[] = [];
  const unions: GedcomUnion[] = [];
  const lifeEvents: GedcomLifeEvent[] = [];
  const artifacts: GedcomArtifact[] = [];
  const sources: GedcomSource[] = [];

  const personIdByXref = new Map<string, string>();
  const artifactIdByXref = new Map<string, string>();

  // Pass 1: Individuals & Objects (to build xref -> canonical ID maps)
  for (const rec of roots) {
    if (rec.tag === "INDI" && rec.xref) {
      const id = childOf(rec, "EXID")?.value ?? rec.xref;
      personIdByXref.set(rec.xref, id);
    } else if (rec.tag === "OBJE" && rec.xref) {
      const id = childOf(rec, "EXID")?.value ?? rec.xref;
      artifactIdByXref.set(rec.xref, id);
    }
  }

  // Pass 2: Full extraction
  for (const rec of roots) {
    if (rec.tag === "INDI" && rec.xref) {
      const id = personIdByXref.get(rec.xref);
      if (!id) continue;
      const nameNodes = childrenOf(rec, "NAME");
      const primaryName = nameNodes[0];
      const birthName = nameNodes.find(
        (n) => childOf(n, "TYPE")?.value === "BIRTH",
      );

      let firstName = childOf(primaryName ?? rec, "GIVN")?.value ?? "";
      const middleName = childOf(primaryName ?? rec, "_MIDN")?.value ?? null;
      let lastName = childOf(primaryName ?? rec, "SURN")?.value ?? "";
      const nickname = childOf(primaryName ?? rec, "NICK")?.value ?? null;

      if (!firstName && primaryName?.value) {
        const m = primaryName.value.match(/^(.*?)\s*\/(.*?)\//);
        if (m) {
          firstName = m[1].trim();
          if (!lastName) lastName = m[2].trim() || "(unknown)";
        }
      }

      const maidenName =
        (birthName ? childOf(birthName, "SURN")?.value : null) ??
        childOf(rec, "_MAIDEN")?.value ??
        null;

      const sexRaw = childOf(rec, "SEX")?.value;
      const sex =
        sexRaw === "M" ? "Male" : sexRaw === "F" ? "Female" : "Unknown";
      const isLiving = childOf(rec, "_LIVING")?.value === "Y";
      const familySide = childOf(rec, "_SIDE")?.value ?? "sather";
      const confidence = childOf(rec, "_CONF")?.value ?? "verified";
      const verifRaw = childOf(rec, "_VERIF")?.value;
      const factVerifications: FactVerificationMap = verifRaw
        ? (JSON.parse(verifRaw) as FactVerificationMap)
        : {};

      const birtNode = childOf(rec, "BIRT");
      const birt = birtNode ? parseEventFields(birtNode) : null;
      const deatNode = childOf(rec, "DEAT");
      const deat = deatNode ? parseEventFields(deatNode) : null;
      const buriNode = childOf(rec, "BURI");
      const buri = buriNode ? parseEventFields(buriNode) : null;

      const primaryObje = childrenOf(rec, "OBJE").find(
        (o) => childOf(o, "_PRIM")?.value === "Y",
      );
      const avatarUrl = primaryObje
        ? (childOf(primaryObje, "FILE")?.value ?? null)
        : null;

      people.push({
        id,
        firstName,
        middleName,
        lastName,
        maidenName,
        nickname,
        sex,
        isLiving,
        birthYear: birt?.year ?? null,
        birthMonth: birt?.month ?? null,
        birthDay: birt?.day ?? null,
        birthDateText: birt?.dateText ?? null,
        birthDateApprox: birt?.approx ?? false,
        birthPlace: birt?.place ?? null,
        birthCountry: birt?.country ?? null,
        birthLat: birt?.lat ?? null,
        birthLng: birt?.lng ?? null,
        deathYear: deat?.year ?? null,
        deathMonth: deat?.month ?? null,
        deathDay: deat?.day ?? null,
        deathDateText: deat?.dateText ?? null,
        deathDateApprox: deat?.approx ?? false,
        deathPlace: deat?.place ?? null,
        deathCountry: deat?.country ?? null,
        deathLat: deat?.lat ?? null,
        deathLng: deat?.lng ?? null,
        burialPlace: buri?.place ?? null,
        burialLat: buri?.lat ?? null,
        burialLng: buri?.lng ?? null,
        occupation: childOf(rec, "OCCU")?.value ?? null,
        avatarUrl,
        story: childOf(rec, "_STORY")?.value ?? null,
        notes: childOf(rec, "NOTE")?.value ?? null,
        confidence,
        factVerifications,
        familySide,
      });

      for (const evNode of childrenOf(rec, "EVEN")) {
        const ef = parseEventFields(evNode);
        lifeEvents.push({
          id:
            childOf(evNode, "_ID")?.value ??
            `ev-${id}-${lifeEvents.length + 1}`,
          personId: id,
          eventType: childOf(evNode, "TYPE")?.value ?? "milestone",
          title: evNode.value ?? "",
          year: ef.year,
          month: ef.month,
          day: ef.day,
          dateText: ef.dateText,
          place: ef.place,
          country: ef.country,
          lat: ef.lat,
          lng: ef.lng,
          description: ef.description,
          sortOrder: ef.sortOrder ?? 0,
        });
      }
    } else if (rec.tag === "FAM") {
      const status = childOf(rec, "_STATUS")?.value ?? "married";
      const p1Xref =
        parseXrefValue(childOf(rec, "_P1")?.value) ??
        parseXrefValue(childOf(rec, "HUSB")?.value) ??
        parseXrefValue(childOf(rec, "WIFE")?.value);
      const p2Xref =
        parseXrefValue(childOf(rec, "_P2")?.value) ??
        (parseXrefValue(childOf(rec, "HUSB")?.value) &&
        parseXrefValue(childOf(rec, "WIFE")?.value)
          ? parseXrefValue(childOf(rec, "WIFE")?.value)
          : null);

      const p1Id = p1Xref ? (personIdByXref.get(p1Xref) ?? null) : null;
      const p2Id = p2Xref ? (personIdByXref.get(p2Xref) ?? null) : null;

      if (status !== "single_parent" && p1Id && p2Id) {
        const unionId =
          childOf(rec, "EXID")?.value ?? rec.xref ?? `union-${p1Id}-${p2Id}`;
        const marrNode = childOf(rec, "MARR");
        const marr = marrNode ? parseEventFields(marrNode) : null;
        const divNode = childOf(rec, "DIV");
        const endYearRaw = divNode
          ? childOf(divNode, "_END_YEAR")?.value
          : null;
        const endYear =
          endYearRaw != null ? Number.parseInt(endYearRaw, 10) : null;
        const endDateText = divNode
          ? (childOf(divNode, "_END_DATE_TEXT")?.value ?? null)
          : null;

        unions.push({
          id: unionId,
          person1Id: p1Id,
          person2Id: p2Id,
          status,
          startYear: marr?.year ?? null,
          startMonth: marr?.month ?? null,
          startDay: marr?.day ?? null,
          startDateText: marr?.dateText ?? null,
          startPlace: marr?.place ?? null,
          endYear,
          endDateText,
          notes: childOf(rec, "NOTE")?.value ?? null,
          confidence: childOf(rec, "_CONF")?.value ?? "verified",
        });
      }

      const parentIds = [p1Id, p2Id].filter(Boolean) as string[];
      for (const chilNode of childrenOf(rec, "CHIL")) {
        const cXref = parseXrefValue(chilNode.value);
        const childId = cXref ? personIdByXref.get(cXref) : null;
        if (!childId) continue;
        const relType = childOf(chilNode, "_REL")?.value ?? "biological";
        const conf = childOf(chilNode, "_CONF")?.value ?? "verified";
        for (const parentId of parentIds) {
          parentChild.push({
            parentId,
            childId,
            relationshipType: relType,
            confidence: conf,
          });
        }
      }
    } else if (rec.tag === "OBJE" && rec.xref) {
      const id = artifactIdByXref.get(rec.xref);
      if (!id) continue;
      const fileNode = childOf(rec, "FILE");
      const formNode = fileNode ? childOf(fileNode, "FORM") : undefined;
      const widthRaw = childOf(rec, "_WIDTH")?.value;
      const heightRaw = childOf(rec, "_HEIGHT")?.value;
      const yearRaw = childOf(rec, "_YEAR")?.value;
      const personIds = childrenOf(rec, "_PERSON")
        .map((n) => parseXrefValue(n.value))
        .map((x) => (x ? personIdByXref.get(x) : null))
        .filter(Boolean) as string[];

      artifacts.push({
        id,
        title: (fileNode ? childOf(fileNode, "TITL")?.value : null) ?? id,
        description: childOf(rec, "NOTE")?.value ?? null,
        artifactType: childOf(rec, "_TYPE")?.value ?? "photo",
        blobUrl:
          fileNode?.value && fileNode.value.length > 0 ? fileNode.value : null,
        blobPathname: fileNode
          ? (childOf(fileNode, "_PATH")?.value ?? null)
          : null,
        mimeType: formNode?.value ?? "image/jpeg",
        width: widthRaw != null ? Number.parseInt(widthRaw, 10) : null,
        height: heightRaw != null ? Number.parseInt(heightRaw, 10) : null,
        year: yearRaw != null ? Number.parseInt(yearRaw, 10) : null,
        dateText: childOf(rec, "_DATE_TEXT")?.value ?? null,
        place: childOf(rec, "_PLAC")?.value ?? null,
        repository: childOf(rec, "_REPO")?.value ?? null,
        transcription: childOf(rec, "_TRANS")?.value ?? null,
        translation: childOf(rec, "_TRANSL")?.value ?? null,
        analysis: childOf(rec, "_ANAL")?.value ?? null,
        sourceUrl: childOf(rec, "_URL")?.value ?? null,
        personIds,
      });
    } else if (rec.tag === "SOUR") {
      const id =
        childOf(rec, "EXID")?.value ?? rec.xref ?? `src-${sources.length + 1}`;
      const pXref = parseXrefValue(childOf(rec, "_PERSON")?.value);
      const mXref = parseXrefValue(childOf(rec, "_ART")?.value);
      sources.push({
        id,
        personId: pXref ? (personIdByXref.get(pXref) ?? null) : null,
        artifactId: mXref ? (artifactIdByXref.get(mXref) ?? null) : null,
        title: childOf(rec, "TITL")?.value ?? id,
        repository: childOf(rec, "_REPO")?.value ?? null,
        citation: childOf(rec, "TEXT")?.value ?? null,
        url: childOf(rec, "WWW")?.value ?? null,
        verified: childOf(rec, "_VERIFIED")?.value !== "N",
      });
    }
  }

  return { people, parentChild, unions, lifeEvents, artifacts, sources };
}
