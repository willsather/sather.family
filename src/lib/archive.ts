import { asc } from "drizzle-orm";

import { getDb, hasDatabaseConfig } from "@/db";
import { ensureMigratedAndSeeded, RETIRED_ARTIFACT_IDS } from "@/db/bootstrap";
import {
  artifactPeople,
  artifacts,
  lifeEvents,
  parentChild,
  people,
  sources,
  unions,
} from "@/db/schema";
import {
  SEED_ARTIFACTS,
  SEED_LIFE_EVENTS,
  SEED_PARENT_CHILD,
  SEED_PEOPLE,
  SEED_SOURCES,
  SEED_UNIONS,
} from "@/db/seed-data";

import type { Artifact, FamilyArchive, Person } from "./types";

function buildSeedArchive(): FamilyArchive {
  const normalizedPeople: Person[] = SEED_PEOPLE.map((p) => ({
    id: p.id,
    firstName: p.firstName,
    middleName: p.middleName ?? null,
    lastName: p.lastName,
    maidenName: p.maidenName ?? null,
    nickname: p.nickname ?? null,
    sex: p.sex ?? "Unknown",
    isLiving: p.isLiving ?? false,
    birthYear: p.birthYear ?? null,
    birthMonth: p.birthMonth ?? null,
    birthDay: p.birthDay ?? null,
    birthDateText: p.birthDateText ?? null,
    birthDateApprox: p.birthDateApprox ?? false,
    birthPlace: p.birthPlace ?? null,
    birthCountry: p.birthCountry ?? null,
    birthLat: p.birthLat ?? null,
    birthLng: p.birthLng ?? null,
    deathYear: p.deathYear ?? null,
    deathMonth: p.deathMonth ?? null,
    deathDay: p.deathDay ?? null,
    deathDateText: p.deathDateText ?? null,
    deathDateApprox: p.deathDateApprox ?? false,
    deathPlace: p.deathPlace ?? null,
    deathCountry: p.deathCountry ?? null,
    deathLat: p.deathLat ?? null,
    deathLng: p.deathLng ?? null,
    burialPlace: p.burialPlace ?? null,
    burialLat: p.burialLat ?? null,
    burialLng: p.burialLng ?? null,
    occupation: p.occupation ?? null,
    avatarUrl: p.avatarUrl ?? null,
    story: p.story ?? null,
    notes: p.notes ?? null,
    confidence: p.confidence ?? "verified",
    factVerifications: p.factVerifications ?? {},
    familySide: p.familySide ?? "sather",
  }));

  const normalizedArtifacts: Artifact[] = SEED_ARTIFACTS.map((a) => ({
    id: a.id,
    title: a.title,
    description: a.description ?? null,
    artifactType: a.artifactType,
    blobUrl: a.blobUrl ?? null,
    blobPathname: a.blobPathname ?? null,
    mimeType: a.mimeType,
    width: null,
    height: null,
    year: a.year ?? null,
    dateText: a.dateText ?? null,
    place: a.place ?? null,
    repository: a.repository ?? null,
    transcription: a.transcription ?? null,
    translation: a.translation ?? null,
    analysis: a.analysis ?? null,
    sourceUrl: a.sourceUrl ?? null,
    personIds: a.personIds,
  }));

  return {
    people: normalizedPeople,
    parentChild: SEED_PARENT_CHILD.map((r) => ({
      parentId: r.parentId,
      childId: r.childId,
      relationshipType: r.relationshipType ?? "biological",
      confidence: r.confidence ?? "verified",
    })),
    unions: SEED_UNIONS.map((u) => ({
      id: u.id,
      person1Id: u.person1Id,
      person2Id: u.person2Id,
      status: u.status,
      startYear: u.startYear ?? null,
      startMonth: u.startMonth ?? null,
      startDay: u.startDay ?? null,
      startDateText: u.startDateText ?? null,
      startPlace: u.startPlace ?? null,
      endYear: u.endYear ?? null,
      endDateText: u.endDateText ?? null,
      notes: u.notes ?? null,
      confidence: u.confidence ?? "verified",
    })),
    lifeEvents: SEED_LIFE_EVENTS.map((e, idx) => ({
      id: e.id,
      personId: e.personId,
      eventType: e.eventType,
      title: e.title,
      year: e.year ?? null,
      month: e.month ?? null,
      day: e.day ?? null,
      dateText: e.dateText ?? null,
      place: e.place ?? null,
      country: e.country ?? null,
      lat: e.lat ?? null,
      lng: e.lng ?? null,
      description: e.description ?? null,
      sortOrder: e.sortOrder ?? idx,
    })),
    artifacts: normalizedArtifacts,
    sources: SEED_SOURCES.map((s) => ({
      id: s.id,
      personId: s.personId ?? null,
      artifactId: s.artifactId ?? null,
      title: s.title,
      repository: s.repository ?? null,
      citation: s.citation ?? null,
      url: s.url ?? null,
      verified: s.verified ?? true,
    })),
    storageMode: "seed",
  };
}

async function queryArchiveFromDb(): Promise<FamilyArchive | null> {
  const db = getDb();
  const [
    peopleRows,
    relRows,
    unionRows,
    eventRows,
    artifactRows,
    artifactPeopleRows,
    sourceRows,
  ] = await Promise.all([
    db.select().from(people).orderBy(asc(people.birthYear)),
    db.select().from(parentChild),
    db.select().from(unions),
    db
      .select()
      .from(lifeEvents)
      .orderBy(asc(lifeEvents.year), asc(lifeEvents.sortOrder)),
    db.select().from(artifacts).orderBy(asc(artifacts.year)),
    db.select().from(artifactPeople),
    db.select().from(sources),
  ]);

  if (peopleRows.length === 0) {
    return null;
  }

  const peopleByArtifact = new Map<string, string[]>();
  for (const row of artifactPeopleRows) {
    const list = peopleByArtifact.get(row.artifactId) ?? [];
    list.push(row.personId);
    peopleByArtifact.set(row.artifactId, list);
  }

  return {
    people: peopleRows.map((p) => ({
      id: p.id,
      firstName: p.firstName,
      middleName: p.middleName,
      lastName: p.lastName,
      maidenName: p.maidenName,
      nickname: p.nickname,
      sex: p.sex,
      isLiving: p.isLiving,
      birthYear: p.birthYear,
      birthMonth: p.birthMonth,
      birthDay: p.birthDay,
      birthDateText: p.birthDateText,
      birthDateApprox: p.birthDateApprox,
      birthPlace: p.birthPlace,
      birthCountry: p.birthCountry,
      birthLat: p.birthLat,
      birthLng: p.birthLng,
      deathYear: p.deathYear,
      deathMonth: p.deathMonth,
      deathDay: p.deathDay,
      deathDateText: p.deathDateText,
      deathDateApprox: p.deathDateApprox,
      deathPlace: p.deathPlace,
      deathCountry: p.deathCountry,
      deathLat: p.deathLat,
      deathLng: p.deathLng,
      burialPlace: p.burialPlace,
      burialLat: p.burialLat,
      burialLng: p.burialLng,
      occupation: p.occupation,
      avatarUrl: p.avatarUrl,
      story: p.story,
      notes: p.notes,
      confidence: p.confidence,
      factVerifications: p.factVerifications ?? {},
      familySide: p.familySide,
    })),
    parentChild: relRows.map((r) => ({
      parentId: r.parentId,
      childId: r.childId,
      relationshipType: r.relationshipType,
      confidence: r.confidence,
    })),
    unions: unionRows,
    lifeEvents: eventRows,
    artifacts: artifactRows.map((a) => ({
      id: a.id,
      title: a.title,
      description: a.description,
      artifactType: a.artifactType,
      blobUrl: a.blobUrl,
      blobPathname: a.blobPathname,
      mimeType: a.mimeType,
      width: a.width,
      height: a.height,
      year: a.year,
      dateText: a.dateText,
      place: a.place,
      repository: a.repository,
      transcription: a.transcription,
      translation: a.translation,
      analysis: a.analysis,
      sourceUrl: a.sourceUrl,
      personIds: peopleByArtifact.get(a.id) ?? [],
    })),
    sources: sourceRows,
    storageMode: "postgres",
  };
}

export async function getFamilyArchive(): Promise<FamilyArchive> {
  if (!hasDatabaseConfig()) {
    return buildSeedArchive();
  }

  try {
    const existing = await queryArchiveFromDb();
    if (existing) {
      const dbArtById = new Map(
        existing.artifacts.map((a) => [a.id, a.blobUrl]),
      );
      const dbPersonAvatarById = new Map(
        existing.people.map((p) => [p.id, p.avatarUrl]),
      );
      const dbPersonBirthById = new Map(
        existing.people.map((p) => [p.id, p.birthDateText]),
      );
      const blobsCurrent = SEED_ARTIFACTS.every(
        (a) => !a.blobUrl || dbArtById.get(a.id) === a.blobUrl,
      );
      const avatarsCurrent = SEED_PEOPLE.every(
        (p) => !p.avatarUrl || Boolean(dbPersonAvatarById.get(p.id)),
      );
      const birthsCurrent = SEED_PEOPLE.every(
        (p) => !p.birthDateText || Boolean(dbPersonBirthById.get(p.id)),
      );
      const dbLinkConfByKey = new Map(
        existing.parentChild.map((r) => [
          `${r.parentId}->${r.childId}`,
          r.confidence,
        ]),
      );
      const linksCurrent = SEED_PARENT_CHILD.every(
        (r) =>
          (r.confidence ?? "verified") !== "verified" ||
          dbLinkConfByKey.get(`${r.parentId}->${r.childId}`) === "verified",
      );
      const dbWillStory =
        existing.people.find((p) => p.id === "william-sather")?.story ?? "";
      const willStoryCurrent = !dbWillStory.includes(
        "created the sather.family archive",
      );
      const noRetiredArtifacts = !existing.artifacts.some((a) =>
        (RETIRED_ARTIFACT_IDS as readonly string[]).includes(a.id),
      );
      const edwardsUnionCurrent =
        existing.unions.find(
          (u) => u.id === "union-linda-fs-edward-forrest--fs-goldie-pearl-gi",
        )?.status === "unmarried";
      const storiesCurrent =
        !existing.people.some((p) =>
          (p.story ?? "").startsWith("Documented ancestor in"),
        ) &&
        (
          existing.people.find((p) => p.id === "joshua-siddall-sr")?.story ?? ""
        ).includes("Ripley") &&
        Boolean(
          existing.people.find((p) => p.id === "luigi-maracchini-montelago")
            ?.story,
        ) &&
        (
          existing.people.find(
            (p) => p.id === "fs-luticia-lutitia-lavendar-k2qq-y8b",
          )?.story ?? ""
        ).includes("74 years");
      if (
        existing.people.length >= SEED_PEOPLE.length &&
        existing.artifacts.length >= SEED_ARTIFACTS.length &&
        blobsCurrent &&
        avatarsCurrent &&
        birthsCurrent &&
        linksCurrent &&
        willStoryCurrent &&
        noRetiredArtifacts &&
        edwardsUnionCurrent &&
        storiesCurrent
      ) {
        return existing;
      }
    }

    await ensureMigratedAndSeeded();
    return (await queryArchiveFromDb()) ?? buildSeedArchive();
  } catch (err) {
    // fresh vercel postgres environments or pending schema migrations (42P01 missing table, 42703 missing column)
    const pgCode =
      (err as { code?: string; cause?: { code?: string } })?.cause?.code ??
      (err as { code?: string })?.code;
    if (pgCode === "42P01" || pgCode === "42703") {
      try {
        await ensureMigratedAndSeeded();
        return (await queryArchiveFromDb()) ?? buildSeedArchive();
      } catch (bootErr) {
        console.warn("failed to bootstrap vercel postgres:", bootErr);
      }
    } else {
      console.warn("falling back to canonical seed archive:", err);
    }
    return buildSeedArchive();
  }
}
