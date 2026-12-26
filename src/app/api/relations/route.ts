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
    confidence: z.enum(["verified", "probable", "needs_confirmation"]),
  }),
]);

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

    const [updated] = await db
      .update(unions)
      .set({ confidence: data.confidence })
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
