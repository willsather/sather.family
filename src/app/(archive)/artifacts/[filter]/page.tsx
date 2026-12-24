import type { Metadata } from "next";
import { notFound } from "next/navigation";

import {
  ARTIFACT_FILTERS,
  getArtifactFilterBySlug,
} from "@/lib/artifact-filters";

export function generateStaticParams() {
  return ARTIFACT_FILTERS.filter((f) => f.slug !== "all").map((f) => ({
    filter: f.slug,
  }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ filter: string }>;
}): Promise<Metadata> {
  const { filter } = await params;
  const def = getArtifactFilterBySlug(filter);
  if (!def || def.slug === "all") {
    return { title: "Artifacts — Sather Family Tree" };
  }
  return {
    title: `${def.label} — Artifacts — Sather Family Tree`,
  };
}

export default async function FilteredArtifactsPage({
  params,
}: {
  params: Promise<{ filter: string }>;
}) {
  const { filter } = await params;
  const def = getArtifactFilterBySlug(filter);
  if (!def || def.slug === "all") {
    notFound();
  }
  return null;
}
