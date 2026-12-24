export interface ArtifactFilterDef {
  slug: string;
  label: string;
  href: string;
  /** Empty array means match all artifact types */
  types: readonly string[];
}

export const ARTIFACT_FILTERS: readonly ArtifactFilterDef[] = [
  { slug: "all", label: "All", href: "/artifacts", types: [] },
  {
    slug: "photos",
    label: "Photographs",
    href: "/artifacts/photos",
    types: ["photo"],
  },
  {
    slug: "gravestones",
    label: "Gravestones",
    href: "/artifacts/gravestones",
    types: ["gravestone"],
  },
  {
    slug: "censuses",
    label: "Censuses",
    href: "/artifacts/censuses",
    types: ["census"],
  },
  {
    slug: "military",
    label: "Military",
    href: "/artifacts/military",
    types: ["military", "military_record"],
  },
  {
    slug: "immigration",
    label: "Immigration",
    href: "/artifacts/immigration",
    types: ["ship_manifest"],
  },
  {
    slug: "births",
    label: "Births",
    href: "/artifacts/births",
    types: ["birth_record"],
  },
  {
    slug: "marriages",
    label: "Marriages",
    href: "/artifacts/marriages",
    types: ["marriage_record"],
  },
  {
    slug: "deaths",
    label: "Deaths",
    href: "/artifacts/deaths",
    types: ["death_record"],
  },
  {
    slug: "documents",
    label: "Documents",
    href: "/artifacts/documents",
    types: ["document"],
  },
  {
    slug: "obituaries",
    label: "Obituaries",
    href: "/artifacts/obituaries",
    types: ["obituary"],
  },
  {
    slug: "press",
    label: "Press",
    href: "/artifacts/press",
    types: ["newspaper"],
  },
];

export function getArtifactFilterBySlug(
  slug: string,
): ArtifactFilterDef | undefined {
  return ARTIFACT_FILTERS.find((f) => f.slug === slug);
}

export function getArtifactFilterFromPathname(
  pathname: string,
): ArtifactFilterDef {
  const match = pathname.match(/^\/artifacts\/([^/?#]+)/);
  if (match?.[1]) {
    const hit = getArtifactFilterBySlug(match[1]);
    if (hit) return hit;
  }
  return ARTIFACT_FILTERS[0];
}

export function matchesArtifactFilter(
  artifactType: string,
  filter: ArtifactFilterDef,
): boolean {
  if (filter.types.length === 0) return true;
  return filter.types.includes(artifactType);
}
