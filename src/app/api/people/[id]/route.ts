import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";

import { getDb, hasDatabaseConfig } from "@/db";
import { people } from "@/db/schema";
import type { FactVerificationMap } from "@/lib/types";

const factStatusEnum = z.enum(["confirmed", "likely", "needs_check"]);

const patchPersonSchema = z.object({
  firstName: z.string().min(1).max(120).optional(),
  middleName: z.string().max(120).optional().nullable(),
  lastName: z.string().min(1).max(120).optional(),
  maidenName: z.string().max(120).optional().nullable(),
  nickname: z.string().max(120).optional().nullable(),
  sex: z.enum(["Male", "Female", "Unknown"]).optional(),
  isLiving: z.boolean().optional(),
  birthYear: z.number().int().min(1400).max(2030).optional().nullable(),
  birthDateText: z.string().max(120).optional().nullable(),
  birthPlace: z.string().max(240).optional().nullable(),
  deathYear: z.number().int().min(1400).max(2030).optional().nullable(),
  deathDateText: z.string().max(120).optional().nullable(),
  deathPlace: z.string().max(240).optional().nullable(),
  burialPlace: z.string().max(240).optional().nullable(),
  occupation: z.string().max(240).optional().nullable(),
  avatarUrl: z.string().url().optional().nullable(),
  story: z.string().max(10000).optional().nullable(),
  notes: z.string().max(10000).optional().nullable(),
  confidence: z.enum(["verified", "probable", "needs_confirmation"]).optional(),
  factVerifications: z
    .object({
      name: factStatusEnum.optional(),
      birth: factStatusEnum.optional(),
      death: factStatusEnum.optional(),
      occupation: factStatusEnum.optional(),
    })
    .optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  if (!hasDatabaseConfig()) {
    return NextResponse.json(
      {
        error:
          "Vercel Postgres is not connected to this environment yet. Connect the Postgres database in Vercel to persist edits.",
      },
      { status: 503 },
    );
  }

  try {
    const { id } = await context.params;
    const body = await request.json();
    const parsed = patchPersonSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid update payload", issues: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const db = getDb();
    const { factVerifications: incomingFacts, ...rest } = parsed.data;

    let mergedFacts: FactVerificationMap | undefined;
    if (incomingFacts) {
      const [existing] = await db
        .select({ factVerifications: people.factVerifications })
        .from(people)
        .where(eq(people.id, id));
      if (!existing) {
        return NextResponse.json(
          { error: "Person not found" },
          { status: 404 },
        );
      }
      mergedFacts = {
        ...(existing.factVerifications ?? {}),
        ...incomingFacts,
      };
    }

    const [updated] = await db
      .update(people)
      .set({
        ...rest,
        ...(mergedFacts !== undefined
          ? { factVerifications: mergedFacts }
          : {}),
        updatedAt: new Date(),
      })
      .where(eq(people.id, id))
      .returning();

    if (!updated) {
      return NextResponse.json({ error: "Person not found" }, { status: 404 });
    }

    return NextResponse.json({ person: updated });
  } catch (err) {
    console.error("failed to update person:", err);
    return NextResponse.json(
      { error: "Failed to update person" },
      { status: 500 },
    );
  }
}
