import { writeFileSync } from "node:fs";
import path from "node:path";

import {
  SEED_ARTIFACTS,
  SEED_LIFE_EVENTS,
  SEED_PARENT_CHILD,
  SEED_PEOPLE,
  SEED_SOURCES,
  SEED_UNIONS,
} from "../src/db/seed-data";

// GEDCOM 7 snapshot. The output may contain living people; never write it to
// public/, check it into git, or serve it via an unauthenticated export route.
const output = process.argv[2];
if (!output || !path.isAbsolute(output) || path.extname(output) !== ".ged") {
  throw new Error("Pass an absolute .ged path in private storage");
}
const relative = path.relative(process.cwd(), output);
if (!relative.startsWith(`..${path.sep}`)) {
  throw new Error("Write the GEDCOM outside the project directory");
}

const lines: string[] = [];
const escapeValue = (value: string) => value.replace(/^@/, "@@");
function line(level: number, tag: string, value?: string | null) {
  if (!value) {
    lines.push(`${level} ${tag}`);
    return;
  }
  const [first, ...rest] = value.split(/\r?\n/);
  lines.push(`${level} ${tag} ${escapeValue(first)}`);
  for (const text of rest) lines.push(`${level + 1} CONT ${escapeValue(text)}`);
}
function ref(level: number, tag: string, id: string) {
  lines.push(`${level} ${tag} @${id}@`);
}
const months = "JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC".split(" ");
function date(
  year?: number | null,
  month?: number | null,
  day?: number | null,
  approx?: boolean | null,
) {
  if (!year) return null;
  const m = month && months[month - 1];
  return [approx && "ABT", m && day, m, year].filter(Boolean).join(" ");
}
const ids = new Map(SEED_PEOPLE.map((person, n) => [person.id, `I${n + 1}`]));
const personRef = (tag: string, id: string) => {
  const key = ids.get(id);
  if (!key) throw new Error(`Unknown person ${id}`);
  ref(1, tag, key);
};

interface ExportFamily {
  partners: string[];
  union?: (typeof SEED_UNIONS)[number];
  children: Map<string, string[]>;
}
const families: ExportFamily[] = SEED_UNIONS.map((union) => ({
  partners: [union.person1Id, union.person2Id],
  union,
  children: new Map<string, string[]>(),
}));
const singles = new Map<string, ExportFamily>();
const byChild = new Map<string, typeof SEED_PARENT_CHILD>();
for (const rel of SEED_PARENT_CHILD) {
  const list = byChild.get(rel.childId) ?? [];
  list.push(rel);
  byChild.set(rel.childId, list);
}
for (const [child, parents] of byChild) {
  const assigned = new Set<string>();
  for (const rel of parents) {
    if (assigned.has(rel.parentId)) continue;
    // Only combine parents when the archive already records that partnership.
    const family = families.find(
      (f) =>
        f.partners.length === 2 &&
        f.partners.includes(rel.parentId) &&
        f.partners.every((id) =>
          parents.some((p) => p.parentId === id && !assigned.has(id)),
        ),
    );
    if (family) {
      const joined = parents.filter((p) =>
        family.partners.includes(p.parentId),
      );
      family.children.set(
        child,
        joined.map((p) => `${p.parentId}: ${p.confidence ?? "verified"}`),
      );
      joined.forEach((p) => assigned.add(p.parentId));
    } else {
      const single = singles.get(rel.parentId) ?? {
        partners: [rel.parentId],
        children: new Map<string, string[]>(),
      };
      single.children.set(child, [
        `${rel.parentId}: ${rel.confidence ?? "verified"}`,
      ]);
      // Single-parent families avoid inventing a spouse or union.
      singles.set(rel.parentId, single);
      assigned.add(rel.parentId);
    }
  }
}
const allFamilies = [...families, ...singles.values()];
const evidence = [
  ...SEED_SOURCES.map((s) => ({
    ...s,
    people: s.personId ? [s.personId] : [],
  })),
  ...SEED_ARTIFACTS.filter((a) => a.sourceUrl).map((a) => ({
    title: a.title,
    repository: a.repository,
    citation: a.analysis ?? a.description,
    url: a.sourceUrl,
    people: a.personIds,
  })),
];

line(0, "HEAD");
line(1, "GEDC");
line(2, "VERS", "7.0");
line(1, "SOUR", "SATHER.FAMILY");
for (const person of SEED_PEOPLE) {
  lines.push(`0 @${ids.get(person.id)}@ INDI`);
  const given = [person.firstName, person.middleName].filter(Boolean).join(" ");
  const surname = person.maidenName ?? person.lastName;
  line(1, "NAME", `${given} /${surname === "(unknown)" ? "" : surname}/`);
  if (person.maidenName && person.maidenName !== person.lastName)
    line(1, "NAME", `${given} /${person.lastName}/`);
  if (person.sex === "Male" || person.sex === "Female")
    line(1, "SEX", person.sex === "Male" ? "M" : "F");
  for (const [tag, year, month, day, place, text, approx] of [
    [
      "BIRT",
      person.birthYear,
      person.birthMonth,
      person.birthDay,
      person.birthPlace,
      person.birthDateText,
      person.birthDateApprox,
    ],
    [
      "DEAT",
      person.deathYear,
      person.deathMonth,
      person.deathDay,
      person.deathPlace,
      person.deathDateText,
      person.deathDateApprox,
    ],
  ] as const) {
    if (!(year || place || text)) continue;
    line(1, tag);
    const value = date(year, month, day, approx);
    if (value) line(2, "DATE", value);
    if (place) line(2, "PLAC", place);
    if (text) line(2, "NOTE", `Archive date text: ${text}`);
  }
  if (person.burialPlace) {
    line(1, "BURI");
    line(2, "PLAC", person.burialPlace);
  }
  for (const event of SEED_LIFE_EVENTS.filter(
    (e) => e.personId === person.id,
  )) {
    line(1, "EVEN");
    line(2, "TYPE", event.title);
    const value = date(event.year, event.month, event.day);
    if (value) line(2, "DATE", value);
    if (event.place) line(2, "PLAC", event.place);
    if (event.description) line(2, "NOTE", event.description);
  }
  if (person.story) line(1, "NOTE", person.story);
  if (person.notes) line(1, "NOTE", person.notes);
  line(
    1,
    "NOTE",
    `Archive ID: ${person.id}; record confidence: ${person.confidence ?? "ungraded"}. Person-level citations are research references, not verification of every fact.`,
  );
  if (person.isLiving) line(1, "RESN", "PRIVACY");
  allFamilies.forEach((f, n) => {
    if (f.partners.includes(person.id)) ref(1, "FAMS", `F${n + 1}`);
    if (f.children.has(person.id)) {
      ref(1, "FAMC", `F${n + 1}`);
      line(2, "NOTE", f.children.get(person.id)?.join("; "));
    }
  });
  evidence.forEach((s, n) => {
    if (s.people.includes(person.id)) ref(1, "SOUR", `S${n + 1}`);
  });
}
allFamilies.forEach((f, i) => {
  lines.push(`0 @F${i + 1}@ FAM`);
  const firstIsFemale =
    SEED_PEOPLE.find((p) => p.id === f.partners[0])?.sex === "Female";
  f.partners.forEach((p, n) =>
    personRef(n === Number(firstIsFemale) ? "HUSB" : "WIFE", p),
  );
  for (const child of f.children.keys()) personRef("CHIL", child);
  if (f.union?.status === "married") {
    line(1, "MARR");
    const value = date(f.union.startYear, f.union.startMonth, f.union.startDay);
    if (value) line(2, "DATE", value);
    if (f.union.startPlace) line(2, "PLAC", f.union.startPlace);
    if (f.union.notes) line(2, "NOTE", f.union.notes);
  }
});
evidence.forEach((s, n) => {
  lines.push(`0 @S${n + 1}@ SOUR`);
  line(1, "TITL", s.title);
  if (s.repository) line(1, "PUBL", s.repository);
  if (s.citation) line(1, "NOTE", s.citation);
  if (s.url) line(1, "NOTE", s.url);
});
line(0, "TRLR");
writeFileSync(output, `${lines.join("\n")}\n`, { flag: "wx", mode: 0o600 });
console.log(
  `Wrote ${ids.size} individuals, ${allFamilies.length} families and ${evidence.length} source records to ${output}`,
);
