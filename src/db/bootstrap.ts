import path from "node:path";
import { and, eq, inArray, sql } from "drizzle-orm";
import { migrate } from "drizzle-orm/node-postgres/migrator";

export const RETIRED_ARTIFACT_IDS = [
  "art-edwards-john-nancy-gravestone",
  "art-edwards-1950-ludlow-census",
  "art-edwards-ec-gravestone",
  "art-edwards-preshia-gravestone",
] as const;

export const RETIRED_SOURCE_IDS = [
  "src-edwards-rinard-mills-fg",
  "src-edwards-1950-ludlow-census",
] as const;

import { getDb } from "./index";
import {
  artifactPeople,
  artifacts,
  lifeEvents,
  parentChild,
  people,
  sources,
  unions,
} from "./schema";
import {
  SEED_ARTIFACTS,
  SEED_LIFE_EVENTS,
  SEED_PARENT_CHILD,
  SEED_PEOPLE,
  SEED_SOURCES,
  SEED_UNIONS,
} from "./seed-data";

export async function seedArchive() {
  const db = getDb();

  for (let i = 0; i < SEED_PEOPLE.length; i += 100) {
    const chunk = SEED_PEOPLE.slice(i, i + 100);
    await db
      .insert(people)
      .values(chunk)
      .onConflictDoUpdate({
        target: people.id,
        set: {
          firstName: sql`excluded.first_name`,
          lastName: sql`excluded.last_name`,
          maidenName: sql`excluded.maiden_name`,
          nickname: sql`excluded.nickname`,
          sex: sql`excluded.sex`,
          isLiving: sql`excluded.is_living`,
          birthYear: sql`excluded.birth_year`,
          birthMonth: sql`excluded.birth_month`,
          birthDay: sql`excluded.birth_day`,
          middleName: sql`CASE WHEN ${people.notes} LIKE '%[Family %' THEN ${people.middleName} ELSE excluded.middle_name END`,
          birthDateText: sql`CASE WHEN ${people.notes} LIKE '%[Family %' THEN ${people.birthDateText} ELSE excluded.birth_date_text END`,
          birthDateApprox: sql`excluded.birth_date_approx`,
          birthPlace: sql`CASE WHEN ${people.notes} LIKE '%[Family %' THEN ${people.birthPlace} ELSE excluded.birth_place END`,
          birthCountry: sql`excluded.birth_country`,
          birthLat: sql`excluded.birth_lat`,
          birthLng: sql`excluded.birth_lng`,
          deathYear: sql`excluded.death_year`,
          deathMonth: sql`excluded.death_month`,
          deathDay: sql`excluded.death_day`,
          deathDateText: sql`CASE WHEN ${people.notes} LIKE '%[Family %' THEN ${people.deathDateText} ELSE excluded.death_date_text END`,
          deathDateApprox: sql`excluded.death_date_approx`,
          deathPlace: sql`CASE WHEN ${people.notes} LIKE '%[Family %' THEN ${people.deathPlace} ELSE excluded.death_place END`,
          deathCountry: sql`excluded.death_country`,
          deathLat: sql`excluded.death_lat`,
          deathLng: sql`excluded.death_lng`,
          burialPlace: sql`excluded.burial_place`,
          burialLat: sql`excluded.burial_lat`,
          burialLng: sql`excluded.burial_lng`,
          occupation: sql`CASE WHEN ${people.notes} LIKE '%[Family %' THEN ${people.occupation} ELSE excluded.occupation END`,
          avatarUrl: sql`CASE WHEN ${people.avatarUrl} IS NOT NULL AND ${people.avatarUrl} <> '' THEN ${people.avatarUrl} ELSE excluded.avatar_url END`,
          story: sql`CASE WHEN ${people.notes} LIKE '%[Family %' AND ${people.story} IS NOT NULL AND ${people.story} NOT LIKE 'Documented ancestor in%' AND length(${people.story}) >= 200 THEN ${people.story} ELSE excluded.story END`,
          notes: sql`CASE WHEN ${people.notes} LIKE '%[Family %' THEN ${people.notes} ELSE excluded.notes END`,
          confidence: sql`CASE WHEN ${people.notes} LIKE '%[Family %' THEN ${people.confidence} ELSE excluded.confidence END`,
          factVerifications: sql`COALESCE(excluded.fact_verifications, '{}'::jsonb) || COALESCE(${people.factVerifications}, '{}'::jsonb)`,
          familySide: sql`excluded.family_side`,
          updatedAt: new Date(),
        },
      });
  }

  // Remove the superseded biological relationship on existing databases, too.
  await db
    .delete(parentChild)
    .where(
      and(
        eq(parentChild.parentId, "fs-william-macklin-toon-kg3w-c4s"),
        eq(parentChild.childId, "fs-carrie-ethel-siddle-k41k-vyr"),
        eq(parentChild.relationshipType, "biological"),
      ),
    );

  await db
    .insert(parentChild)
    .values(
      SEED_PARENT_CHILD.map((rel) => ({
        parentId: rel.parentId,
        childId: rel.childId,
        relationshipType: rel.relationshipType ?? "biological",
        confidence: rel.confidence ?? "verified",
      })),
    )
    .onConflictDoUpdate({
      target: [parentChild.parentId, parentChild.childId],
      set: {
        confidence: sql`CASE WHEN ${parentChild.confidence} = 'verified' THEN 'verified' ELSE excluded.confidence END`,
        relationshipType: sql`excluded.relationship_type`,
      },
    });

  await db
    .insert(unions)
    .values(
      SEED_UNIONS.map((u) => ({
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
    )
    .onConflictDoUpdate({
      target: unions.id,
      set: {
        status: sql`excluded.status`,
        startYear: sql`COALESCE(${unions.startYear}, excluded.start_year)`,
        startMonth: sql`COALESCE(${unions.startMonth}, excluded.start_month)`,
        startDay: sql`COALESCE(${unions.startDay}, excluded.start_day)`,
        startDateText: sql`CASE WHEN ${unions.startDateText} IS NOT NULL AND ${unions.startDateText} <> '' THEN ${unions.startDateText} ELSE excluded.start_date_text END`,
        startPlace: sql`CASE WHEN ${unions.id} = 'union-fs-dora-kathryn-edwards' AND ${unions.startPlace} = 'Dallas, Texas' THEN excluded.start_place WHEN ${unions.startPlace} IS NOT NULL AND ${unions.startPlace} <> '' THEN ${unions.startPlace} ELSE excluded.start_place END`,
        endYear: sql`COALESCE(${unions.endYear}, excluded.end_year)`,
        endDateText: sql`COALESCE(${unions.endDateText}, excluded.end_date_text)`,
        notes: sql`excluded.notes`,
        confidence: sql`CASE WHEN ${unions.confidence} = 'verified' THEN 'verified' ELSE excluded.confidence END`,
      },
    });

  await db
    .insert(lifeEvents)
    .values(
      SEED_LIFE_EVENTS.map((ev, idx) => ({
        id: ev.id,
        personId: ev.personId,
        eventType: ev.eventType,
        title: ev.title,
        year: ev.year ?? null,
        month: ev.month ?? null,
        day: ev.day ?? null,
        dateText: ev.dateText ?? null,
        place: ev.place ?? null,
        country: ev.country ?? null,
        lat: ev.lat ?? null,
        lng: ev.lng ?? null,
        description: ev.description ?? null,
        sortOrder: ev.sortOrder ?? idx,
      })),
    )
    .onConflictDoUpdate({
      target: lifeEvents.id,
      set: {
        eventType: sql`excluded.event_type`,
        title: sql`excluded.title`,
        year: sql`excluded.year`,
        dateText: sql`excluded.date_text`,
        place: sql`excluded.place`,
        country: sql`excluded.country`,
        lat: sql`excluded.lat`,
        lng: sql`excluded.lng`,
        description: sql`excluded.description`,
      },
    });

  await db
    .insert(artifacts)
    .values(
      SEED_ARTIFACTS.map((art) => ({
        id: art.id,
        title: art.title,
        description: art.description,
        artifactType: art.artifactType,
        blobUrl: art.blobUrl ?? null,
        blobPathname: art.blobPathname ?? null,
        mimeType: art.mimeType,
        year: art.year ?? null,
        dateText: art.dateText ?? null,
        place: art.place ?? null,
        repository: art.repository ?? null,
        transcription: art.transcription ?? null,
        translation: art.translation ?? null,
        analysis: art.analysis ?? null,
        sourceUrl: art.sourceUrl ?? null,
      })),
    )
    .onConflictDoUpdate({
      target: artifacts.id,
      set: {
        title: sql`excluded.title`,
        description: sql`excluded.description`,
        artifactType: sql`excluded.artifact_type`,
        blobUrl: sql`excluded.blob_url`,
        blobPathname: sql`excluded.blob_pathname`,
        mimeType: sql`excluded.mime_type`,
        year: sql`excluded.year`,
        dateText: sql`excluded.date_text`,
        place: sql`excluded.place`,
        repository: sql`excluded.repository`,
        transcription: sql`excluded.transcription`,
        translation: sql`excluded.translation`,
        analysis: sql`excluded.analysis`,
        sourceUrl: sql`excluded.source_url`,
      },
    });

  await db.delete(sources).where(inArray(sources.id, [...RETIRED_SOURCE_IDS]));
  await db
    .delete(artifacts)
    .where(inArray(artifacts.id, [...RETIRED_ARTIFACT_IDS]));

  const artifactLinks = SEED_ARTIFACTS.flatMap((art) =>
    art.personIds.map((personId) => ({ artifactId: art.id, personId })),
  );
  await db.insert(artifactPeople).values(artifactLinks).onConflictDoNothing();

  await db
    .insert(sources)
    .values(
      SEED_SOURCES.map((src) => ({
        id: src.id,
        personId: src.personId ?? null,
        artifactId: src.artifactId ?? null,
        title: src.title,
        repository: src.repository,
        citation: src.citation ?? null,
        url: src.url ?? null,
        verified: src.verified ?? true,
      })),
    )
    .onConflictDoUpdate({
      target: sources.id,
      set: {
        title: sql`excluded.title`,
        repository: sql`excluded.repository`,
        citation: sql`excluded.citation`,
        url: sql`excluded.url`,
        verified: sql`excluded.verified`,
      },
    });
}

let bootstrapPromise: Promise<void> | null = null;

// applies pending drizzle migrations and seeds once when a fresh environment database is empty
export function ensureMigratedAndSeeded(): Promise<void> {
  if (!bootstrapPromise) {
    bootstrapPromise = (async () => {
      const db = getDb();
      await migrate(db, {
        migrationsFolder: path.join(process.cwd(), "drizzle"),
      });
      const [peopleRows, artRows, linkRows] = await Promise.all([
        db
          .select({
            id: people.id,
            avatarUrl: people.avatarUrl,
            birthDateText: people.birthDateText,
            story: people.story,
          })
          .from(people),
        db
          .select({ id: artifacts.id, blobUrl: artifacts.blobUrl })
          .from(artifacts),
        db
          .select({
            parentId: parentChild.parentId,
            childId: parentChild.childId,
            confidence: parentChild.confidence,
          })
          .from(parentChild),
      ]);
      const dbAvatarById = new Map(peopleRows.map((p) => [p.id, p.avatarUrl]));
      const dbBirthById = new Map(
        peopleRows.map((p) => [p.id, p.birthDateText]),
      );
      const dbBlobById = new Map(artRows.map((a) => [a.id, a.blobUrl]));
      const dbLinkConfByKey = new Map(
        linkRows.map((r) => [`${r.parentId}->${r.childId}`, r.confidence]),
      );
      const blobsCurrent = SEED_ARTIFACTS.every(
        (a) => !a.blobUrl || dbBlobById.get(a.id) === a.blobUrl,
      );
      const avatarsCurrent = SEED_PEOPLE.every(
        (p) => !p.avatarUrl || Boolean(dbAvatarById.get(p.id)),
      );
      const birthsCurrent = SEED_PEOPLE.every(
        (p) => !p.birthDateText || Boolean(dbBirthById.get(p.id)),
      );
      const linksCurrent = SEED_PARENT_CHILD.every(
        (r) =>
          (r.confidence ?? "verified") !== "verified" ||
          dbLinkConfByKey.get(`${r.parentId}->${r.childId}`) === "verified",
      );
      const dbWillStory =
        peopleRows.find((p) => p.id === "william-sather")?.story ?? "";
      const willStoryCurrent = !dbWillStory.includes(
        "created the sather.family archive",
      );
      const hasRetiredArtifacts = artRows.some((a) =>
        (RETIRED_ARTIFACT_IDS as readonly string[]).includes(a.id),
      );
      const [edwardsUnion] = await db
        .select({ status: unions.status })
        .from(unions)
        .where(
          eq(unions.id, "union-linda-fs-edward-forrest--fs-goldie-pearl-gi"),
        );
      const edwardsUnionCurrent = edwardsUnion?.status === "unmarried";
      const storiesCurrent =
        !peopleRows.some((p) =>
          (p.story ?? "").startsWith("Documented ancestor in"),
        ) &&
        (
          peopleRows.find((p) => p.id === "joshua-siddall-sr")?.story ?? ""
        ).includes("Ripley") &&
        Boolean(
          peopleRows.find((p) => p.id === "luigi-maracchini-montelago")?.story,
        ) &&
        (
          peopleRows.find(
            (p) => p.id === "fs-luticia-lutitia-lavendar-k2qq-y8b",
          )?.story ?? ""
        ).includes("74 years");
      if (
        peopleRows.length < SEED_PEOPLE.length ||
        artRows.length < SEED_ARTIFACTS.length ||
        !blobsCurrent ||
        !avatarsCurrent ||
        !birthsCurrent ||
        !linksCurrent ||
        !willStoryCurrent ||
        hasRetiredArtifacts ||
        !edwardsUnionCurrent ||
        !storiesCurrent
      ) {
        await seedArchive();
      }
    })().catch((err) => {
      bootstrapPromise = null;
      throw err;
    });
  }
  return bootstrapPromise;
}
