import { NextResponse } from "next/server";

import { getFamilyArchive } from "@/lib/archive";

export const dynamic = "force-dynamic";

export async function GET() {
  const archive = await getFamilyArchive();
  return NextResponse.json(archive, {
    headers: { "Cache-Control": "no-store, max-age=0" },
  });
}
