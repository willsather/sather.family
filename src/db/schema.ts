import {
  boolean,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

import type { FactVerificationMap } from "@/lib/types";

export const people = pgTable(
  "people",
  {
    id: text("id").primaryKey(),
    firstName: text("first_name").notNull(),
    middleName: text("middle_name"),
    lastName: text("last_name").notNull(),
    maidenName: text("maiden_name"),
    nickname: text("nickname"),
    sex: text("sex").notNull().default("Unknown"),
    isLiving: boolean("is_living").notNull().default(false),

    birthYear: integer("birth_year"),
    birthMonth: integer("birth_month"),
    birthDay: integer("birth_day"),
    birthDateText: text("birth_date_text"),
    birthDateApprox: boolean("birth_date_approx").notNull().default(false),
    birthPlace: text("birth_place"),
    birthCountry: text("birth_country"),
    birthLat: doublePrecision("birth_lat"),
    birthLng: doublePrecision("birth_lng"),

    deathYear: integer("death_year"),
    deathMonth: integer("death_month"),
    deathDay: integer("death_day"),
    deathDateText: text("death_date_text"),
    deathDateApprox: boolean("death_date_approx").notNull().default(false),
    deathPlace: text("death_place"),
    deathCountry: text("death_country"),
    deathLat: doublePrecision("death_lat"),
    deathLng: doublePrecision("death_lng"),

    burialPlace: text("burial_place"),
    burialLat: doublePrecision("burial_lat"),
    burialLng: doublePrecision("burial_lng"),

    occupation: text("occupation"),
    avatarUrl: text("avatar_url"),
    story: text("story"),
    notes: text("notes"),
    confidence: text("confidence").notNull().default("verified"),
    factVerifications: jsonb("fact_verifications")
      .$type<FactVerificationMap>()
      .notNull()
      .default({}),
    familySide: text("family_side").notNull().default("sather"),

    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("people_last_name_idx").on(table.lastName),
    index("people_family_side_idx").on(table.familySide),
  ],
);

export const parentChild = pgTable(
  "parent_child",
  {
    id: serial("id").primaryKey(),
    parentId: text("parent_id")
      .notNull()
      .references(() => people.id, { onDelete: "cascade" }),
    childId: text("child_id")
      .notNull()
      .references(() => people.id, { onDelete: "cascade" }),
    relationshipType: text("relationship_type").notNull().default("biological"),
    confidence: text("confidence").notNull().default("verified"),
  },
  (table) => [
    uniqueIndex("parent_child_unique_idx").on(table.parentId, table.childId),
    index("parent_child_parent_idx").on(table.parentId),
    index("parent_child_child_idx").on(table.childId),
  ],
);

export const unions = pgTable(
  "unions",
  {
    id: text("id").primaryKey(),
    person1Id: text("person1_id")
      .notNull()
      .references(() => people.id, { onDelete: "cascade" }),
    person2Id: text("person2_id")
      .notNull()
      .references(() => people.id, { onDelete: "cascade" }),
    status: text("status").notNull().default("married"),
    startYear: integer("start_year"),
    startMonth: integer("start_month"),
    startDay: integer("start_day"),
    startDateText: text("start_date_text"),
    startPlace: text("start_place"),
    endYear: integer("end_year"),
    endDateText: text("end_date_text"),
    notes: text("notes"),
    confidence: text("confidence").notNull().default("verified"),
  },
  (table) => [
    index("unions_person1_idx").on(table.person1Id),
    index("unions_person2_idx").on(table.person2Id),
  ],
);

export const lifeEvents = pgTable(
  "life_events",
  {
    id: text("id").primaryKey(),
    personId: text("person_id")
      .notNull()
      .references(() => people.id, { onDelete: "cascade" }),
    eventType: text("event_type").notNull(),
    title: text("title").notNull(),
    year: integer("year"),
    month: integer("month"),
    day: integer("day"),
    dateText: text("date_text"),
    place: text("place"),
    country: text("country"),
    lat: doublePrecision("lat"),
    lng: doublePrecision("lng"),
    description: text("description"),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (table) => [
    index("life_events_person_idx").on(table.personId),
    index("life_events_year_idx").on(table.year),
  ],
);

export const artifacts = pgTable(
  "artifacts",
  {
    id: text("id").primaryKey(),
    title: text("title").notNull(),
    description: text("description"),
    artifactType: text("artifact_type").notNull().default("photo"),
    blobUrl: text("blob_url"),
    blobPathname: text("blob_pathname"),
    mimeType: text("mime_type").notNull().default("image/jpeg"),
    width: integer("width"),
    height: integer("height"),
    year: integer("year"),
    dateText: text("date_text"),
    place: text("place"),
    repository: text("repository"),
    transcription: text("transcription"),
    translation: text("translation"),
    analysis: text("analysis"),
    sourceUrl: text("source_url"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("artifacts_year_idx").on(table.year)],
);

export const artifactPeople = pgTable(
  "artifact_people",
  {
    id: serial("id").primaryKey(),
    artifactId: text("artifact_id")
      .notNull()
      .references(() => artifacts.id, { onDelete: "cascade" }),
    personId: text("person_id")
      .notNull()
      .references(() => people.id, { onDelete: "cascade" }),
    role: text("role").default("subject"),
    tagX: doublePrecision("tag_x"),
    tagY: doublePrecision("tag_y"),
    tagW: doublePrecision("tag_w"),
    tagH: doublePrecision("tag_h"),
  },
  (table) => [
    uniqueIndex("artifact_people_unique_idx").on(
      table.artifactId,
      table.personId,
    ),
    index("artifact_people_person_idx").on(table.personId),
  ],
);

export const sources = pgTable(
  "sources",
  {
    id: text("id").primaryKey(),
    personId: text("person_id").references(() => people.id, {
      onDelete: "cascade",
    }),
    artifactId: text("artifact_id").references(() => artifacts.id, {
      onDelete: "set null",
    }),
    title: text("title").notNull(),
    repository: text("repository"),
    citation: text("citation"),
    url: text("url"),
    verified: boolean("verified").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("sources_person_idx").on(table.personId)],
);

export const archiveMeta = pgTable("archive_meta", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export type PersonRow = typeof people.$inferSelect;
export type NewPersonRow = typeof people.$inferInsert;
export type ParentChildRow = typeof parentChild.$inferSelect;
export type UnionRow = typeof unions.$inferSelect;
export type LifeEventRow = typeof lifeEvents.$inferSelect;
export type ArtifactRow = typeof artifacts.$inferSelect;
export type ArtifactPersonRow = typeof artifactPeople.$inferSelect;
export type SourceRow = typeof sources.$inferSelect;
