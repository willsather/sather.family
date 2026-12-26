import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";

import { getDb, hasDatabaseConfig } from "@/db";
import { parentChild, unions } from "@/db/schema";

const patchRelationSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("parent_child"),
    parentId: z.string().min(1),
    childId: z.string().min(1),
    confidence: z.enum(["verified", "probable", "needs_confirmation"]),
  }),
  z.object({
    type: z.literal("union"),
    unionId: z.string().min(1),
    confidence: z
      .enum(["verified", "probable", "needs_confirmation"])
      .optional(),
    startYear: z.number().int().min(1400).max(2035).optional().nullable(),
    startDateText: z.string().max(120).optional().nullable(),
    startPlace: z.string().max(240).optional().nullable(),
    endDateText: z.string().max(120).optional().nullable(),
    status: z
      .enum(["married", "divorced", "partnered", "widowed", "unknown"])
      .optional(),
  }),
]);

function extractYearFromDateText(
  text: string | null | undefined,
): number | null {
  if (!text) return null;
  const m = text.match(/\b(1[4-9]\d{2}|20[0-3]\d)\b/);
  return m ? Number.parseInt(m[1], 10) : null;
}

export async function PATCH(request: Request) {
  if (!hasDatabaseConfig()) {
    return NextResponse.json(
      {
        error:
          "Vercel Postgres is not connected to this environment yet. Connect Postgres to persist relationship confirmations.",
      },
      { status: 503 },
    );
  }

  try {
    const body = await request.json();
    const parsed = patchRelationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid relation update", issues: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const db = getDb();
    const data = parsed.data;

    if (data.type === "parent_child") {
      const [updated] = await db
        .update(parentChild)
        .set({ confidence: data.confidence })
        .where(
          and(
            eq(parentChild.parentId, data.parentId),
            eq(parentChild.childId, data.childId),
          ),
        )
        .returning();

      if (!updated) {
        return NextResponse.json(
          { error: "Parent-child link not found" },
          { status: 404 },
        );
      }
      return NextResponse.json({ relation: updated });
    }

    const updateSet: Record<string, unknown> = {};
    if (data.confidence !== undefined) updateSet.confidence = data.confidence;
    if (data.status !== undefined) updateSet.status = data.status;
    if (data.startDateText !== undefined) {
      updateSet.startDateText = data.startDateText;
      if (data.startYear === undefined) {
        const parsedYear = extractYearFromDateText(data.startDateText);
        if (parsedYear !== null) updateSet.startYear = parsedYear;
      }
    }
    if (data.startYear !== undefined) updateSet.startYear = data.startYear;
    if (data.startPlace !== undefined) updateSet.startPlace = data.startPlace;
    if (data.endDateText !== undefined)
      updateSet.endDateText = data.endDateText;

    if (Object.keys(updateSet).length === 0) {
      return NextResponse.json(
        { error: "No union fields provided to update" },
        { status: 400 },
      );
    }

    const [updated] = await db
      .update(unions)
      .set(updateSet)
      .where(eq(unions.id, data.unionId))
      .returning();

    if (!updated) {
      return NextResponse.json({ error: "Union not found" }, { status: 404 });
    }
    return NextResponse.json({ union: updated });
  } catch (err) {
    console.error("failed to update relation:", err);
    return NextResponse.json(
      { error: "Failed to update relationship" },
      { status: 500 },
    );
  }
}
