import { NextResponse } from "next/server";
import { z } from "zod";

import { getDb, hasDatabaseConfig } from "@/db";
import { parentChild, people, unions } from "@/db/schema";

const createPersonSchema = z.object({
  firstName: z.string().min(1).max(120),
  middleName: z.string().max(120).optional().nullable(),
  lastName: z.string().min(1).max(120),
  maidenName: z.string().max(120).optional().nullable(),
  nickname: z.string().max(120).optional().nullable(),
  sex: z.enum(["Male", "Female", "Unknown"]).default("Unknown"),
  isLiving: z.boolean().default(false),
  birthYear: z.number().int().min(1400).max(2030).optional().nullable(),
  birthDateText: z.string().max(120).optional().nullable(),
  birthPlace: z.string().max(240).optional().nullable(),
  birthCountry: z.string().max(10).optional().nullable(),
  deathYear: z.number().int().min(1400).max(2030).optional().nullable(),
  deathDateText: z.string().max(120).optional().nullable(),
  deathPlace: z.string().max(240).optional().nullable(),
  burialPlace: z.string().max(240).optional().nullable(),
  occupation: z.string().max(240).optional().nullable(),
  story: z.string().max(10000).optional().nullable(),
  notes: z.string().max(10000).optional().nullable(),
  confidence: z
    .enum(["verified", "probable", "needs_confirmation"])
    .default("verified"),
  familySide: z
    .enum(["sather", "juve", "sparks", "koopman", "rutar", "shared"])
    .default("sather"),
  parentIds: z.array(z.string()).optional(),
  childIds: z.array(z.string()).optional(),
  spouseId: z.string().optional().nullable(),
});

function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export async function POST(request: Request) {
  if (!hasDatabaseConfig()) {
    return NextResponse.json(
      {
        error:
          "Vercel Postgres is not connected to this environment yet. Connect the Postgres database in Vercel and run migrations to save new records.",
      },
      { status: 503 },
    );
  }

  try {
    const body = await request.json();
    const parsed = createPersonSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid person data", issues: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const d = parsed.data;
    const baseSlug = slugify(`${d.firstName}-${d.lastName}`);
    const id = `${baseSlug}-${Date.now().toString(36).slice(-4)}`;

    const db = getDb();
    const [created] = await db
      .insert(people)
      .values({
        id,
        firstName: d.firstName,
        middleName: d.middleName ?? null,
        lastName: d.lastName,
        maidenName: d.maidenName ?? null,
        nickname: d.nickname ?? null,
        sex: d.sex,
        isLiving: d.isLiving,
        birthYear: d.birthYear ?? null,
        birthDateText:
          d.birthDateText ?? (d.birthYear ? String(d.birthYear) : null),
        birthPlace: d.birthPlace ?? null,
        birthCountry: d.birthCountry ?? null,
        deathYear: d.deathYear ?? null,
        deathDateText:
          d.deathDateText ?? (d.deathYear ? String(d.deathYear) : null),
        deathPlace: d.deathPlace ?? null,
        burialPlace: d.burialPlace ?? null,
        occupation: d.occupation ?? null,
        story: d.story ?? null,
        notes: d.notes ?? null,
        confidence: d.confidence,
        familySide: d.familySide,
      })
      .returning();

    for (const parentId of d.parentIds ?? []) {
      if (parentId) {
        await db
          .insert(parentChild)
          .values({ parentId, childId: id })
          .onConflictDoNothing();
      }
    }

    for (const childId of d.childIds ?? []) {
      if (childId) {
        await db
          .insert(parentChild)
          .values({ parentId: id, childId })
          .onConflictDoNothing();
      }
    }

    if (d.spouseId) {
      await db
        .insert(unions)
        .values({
          id: `union-${id}-${d.spouseId}`,
          person1Id: id,
          person2Id: d.spouseId,
          status: "married",
        })
        .onConflictDoNothing();
    }

    return NextResponse.json({ person: created }, { status: 201 });
  } catch (err) {
    console.error("failed to create person:", err);
    return NextResponse.json(
      { error: "Failed to save person" },
      { status: 500 },
    );
  }
}
