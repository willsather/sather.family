import { put } from "@vercel/blob";
import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";

import { getDb, hasDatabaseConfig } from "@/db";
import { artifactPeople, artifacts, people } from "@/db/schema";

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get("file") as File | null;
    const title = String(formData.get("title") ?? "").trim();
    const description =
      String(formData.get("description") ?? "").trim() || null;
    const artifactType = String(formData.get("artifactType") ?? "photo").trim();
    const dateText = String(formData.get("dateText") ?? "").trim() || null;
    const yearRaw = String(formData.get("year") ?? "").trim();
    const year = yearRaw ? Number.parseInt(yearRaw, 10) : null;
    const place = String(formData.get("place") ?? "").trim() || null;
    const transcription =
      String(formData.get("transcription") ?? "").trim() || null;
    const translation =
      String(formData.get("translation") ?? "").trim() || null;
    const analysis = String(formData.get("analysis") ?? "").trim() || null;
    const setAsAvatar = formData.get("setAsAvatar") === "true";
    const personIdsRaw = String(formData.get("personIds") ?? "").trim();
    const personIds = personIdsRaw
      ? personIdsRaw
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)
      : [];

    if (!title && !file) {
      return NextResponse.json(
        { error: "Provide a title or file to upload" },
        { status: 400 },
      );
    }

    let blobUrl: string | null = null;
    let blobPathname: string | null = null;
    let mimeType = "text/plain";

    if (file && file.size > 0) {
      if (!process.env.BLOB_READ_WRITE_TOKEN) {
        return NextResponse.json(
          { error: "BLOB_READ_WRITE_TOKEN is not configured" },
          { status: 503 },
        );
      }
      const safeName = file.name
        .replace(/[^a-zA-Z0-9._-]+/g, "-")
        .toLowerCase();
      const pathname = `family/uploads/${Date.now()}-${safeName}`;
      const uploaded = await put(pathname, file, {
        access: "public",
        contentType: file.type || "application/octet-stream",
      });
      blobUrl = uploaded.url;
      blobPathname = uploaded.pathname;
      mimeType = file.type || "image/jpeg";
    }

    if (!hasDatabaseConfig()) {
      return NextResponse.json(
        {
          blobUrl,
          blobPathname,
          warning:
            "File uploaded to Vercel Blob, but Vercel Postgres is not connected yet to persist metadata.",
        },
        { status: 201 },
      );
    }

    const db = getDb();
    const id = `art-${Date.now().toString(36)}`;
    const [created] = await db
      .insert(artifacts)
      .values({
        id,
        title: title || file?.name || "Untitled artifact",
        description,
        artifactType,
        blobUrl,
        blobPathname,
        mimeType,
        year: Number.isNaN(year) ? null : year,
        dateText,
        place,
        transcription,
        translation,
        analysis,
      })
      .returning();

    for (const personId of personIds) {
      await db
        .insert(artifactPeople)
        .values({ artifactId: id, personId })
        .onConflictDoNothing();
    }

    if (setAsAvatar && blobUrl && personIds.length === 1) {
      await db
        .update(people)
        .set({ avatarUrl: blobUrl, updatedAt: new Date() })
        .where(eq(people.id, personIds[0]));
    }

    return NextResponse.json(
      { artifact: { ...created, personIds } },
      { status: 201 },
    );
  } catch (err) {
    console.error("failed to upload artifact:", err);
    return NextResponse.json(
      { error: "Failed to upload artifact" },
      { status: 500 },
    );
  }
}
