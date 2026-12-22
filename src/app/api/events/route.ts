import { NextResponse } from "next/server";
import { z } from "zod";

import { getDb, hasDatabaseConfig } from "@/db";
import { lifeEvents } from "@/db/schema";

const createEventSchema = z.object({
  personId: z.string().min(1),
  eventType: z.string().min(1).max(60),
  title: z.string().min(1).max(200),
  year: z.number().int().min(1400).max(2030).optional().nullable(),
  dateText: z.string().max(120).optional().nullable(),
  place: z.string().max(240).optional().nullable(),
  description: z.string().max(4000).optional().nullable(),
});

export async function POST(request: Request) {
  if (!hasDatabaseConfig()) {
    return NextResponse.json(
      {
        error:
          "Vercel Postgres is not connected to this environment yet. Connect Postgres to save life events.",
      },
      { status: 503 },
    );
  }

  try {
    const body = await request.json();
    const parsed = createEventSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid life event data", issues: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const d = parsed.data;
    const id = `ev-${d.personId}-${Date.now().toString(36)}`;
    const db = getDb();
    const [created] = await db
      .insert(lifeEvents)
      .values({
        id,
        personId: d.personId,
        eventType: d.eventType,
        title: d.title,
        year: d.year ?? null,
        dateText: d.dateText ?? (d.year ? String(d.year) : null),
        place: d.place ?? null,
        description: d.description ?? null,
      })
      .returning();

    return NextResponse.json({ event: created }, { status: 201 });
  } catch (err) {
    console.error("failed to create event:", err);
    return NextResponse.json(
      { error: "Failed to save life event" },
      { status: 500 },
    );
  }
}
