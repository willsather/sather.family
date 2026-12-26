import { defineTool } from "eve/tools";

import {
  loadArchive,
  normalizeText,
  resolvePerson,
  toArtifactCard,
} from "../lib/archive-helpers";

export default defineTool({
  description:
    "Search historical documents, photographs, ship manifests, BLM land patents, draft cards, census pages, vital certificates, and newspaper clippings in the sather.family archive.",
  label: {
    start: (input) => {
      const q = (input as { query?: string }).query;
      return q
        ? `Searching documents for “${q}”`
        : "Searching archive documents";
    },
  },
  inputSchema: {
    type: "object",
    properties: {
      query: {
        type: "string",
        description:
          "Free-text search across title, description, place, repository, transcription, translation, and analysis.",
      },
      artifactType: {
        type: "string",
        description:
          "Optional artifact type filter (e.g., photo, document, census, vital, military, immigration, newspaper, land, letter).",
      },
      personNameOrId: {
        type: "string",
        description:
          "Filter to artifacts linked to a specific person's name or ID.",
      },
      yearFrom: {
        type: "integer",
        description: "Filter artifacts on or after this year.",
      },
      yearTo: {
        type: "integer",
        description: "Filter artifacts on or before this year.",
      },
      place: {
        type: "string",
        description: "Filter by location/place mentioned on the artifact.",
      },
      limit: {
        type: "integer",
        minimum: 1,
        maximum: 16,
        default: 6,
        description: "Maximum artifacts to return (default 6, max 16).",
      },
    },
  },
  async execute(rawInput) {
    const input = rawInput as {
      query?: string;
      artifactType?: string;
      personNameOrId?: string;
      yearFrom?: number;
      yearTo?: number;
      place?: string;
      limit?: number;
    };

    const { archive, index } = await loadArchive();
    const q = normalizeText(input.query);
    const typeFilter = normalizeText(input.artifactType);
    const placeFilter = normalizeText(input.place);
    const limit = Math.min(16, Math.max(1, Number(input.limit ?? 6)));

    let resolvedPersonId: string | null = null;
    if (input.personNameOrId) {
      const p = resolvePerson(archive, index, input.personNameOrId);
      resolvedPersonId = p?.id ?? null;
    }

    const matches = archive.artifacts.filter((art) => {
      if (input.personNameOrId) {
        if (!resolvedPersonId || !art.personIds.includes(resolvedPersonId)) {
          return false;
        }
      }

      if (typeFilter) {
        const at = normalizeText(art.artifactType);
        const title = normalizeText(art.title);
        if (!at.includes(typeFilter) && !title.includes(typeFilter)) {
          return false;
        }
      }

      if (
        input.yearFrom != null &&
        (art.year == null || art.year < input.yearFrom)
      ) {
        return false;
      }
      if (
        input.yearTo != null &&
        (art.year == null || art.year > input.yearTo)
      ) {
        return false;
      }

      if (placeFilter) {
        const loc = normalizeText(
          [art.place, art.title, art.description].filter(Boolean).join(" "),
        );
        if (!loc.includes(placeFilter)) return false;
      }

      if (q) {
        const linkedNames = art.personIds
          .map((id) => index.byId.get(id))
          .filter(Boolean)
          .map((p) => `${p?.firstName} ${p?.lastName} ${p?.maidenName ?? ""}`)
          .join(" ");
        const haystack = normalizeText(
          [
            art.title,
            art.description,
            art.artifactType,
            art.place,
            art.repository,
            art.transcription,
            art.translation,
            art.analysis,
            linkedNames,
          ]
            .filter(Boolean)
            .join(" "),
        );
        const tokens = q.split(/\s+/).filter(Boolean);
        if (!tokens.every((t) => haystack.includes(t))) return false;
      }

      return true;
    });

    matches.sort((a, b) => {
      const aImg = a.blobUrl ? 0 : 1;
      const bImg = b.blobUrl ? 0 : 1;
      if (aImg !== bImg) return aImg - bImg;
      return (a.year ?? 9999) - (b.year ?? 9999);
    });

    return {
      cardType: "artifacts" as const,
      totalMatches: matches.length,
      artifacts: matches.slice(0, limit).map((a) => toArtifactCard(a, index)),
    };
  },
});
