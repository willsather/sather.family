import { defineTool } from "eve/tools";

import { getVerificationTier } from "../../src/lib/genealogy";
import {
  loadArchive,
  normalizeText,
  toPersonCard,
} from "../lib/archive-helpers";

export default defineTool({
  description:
    "Search people in the sather.family archive by name, surname, branch/family side, place, occupation, birth country (ISO code like NO, NL, IT, DE, GB, PL, SI, US), or verification tier.",
  label: {
    start: (input) => {
      const q = (
        input as { query?: string; surname?: string; country?: string }
      ).query;
      return q ? `Searching archive for “${q}”` : "Searching family archive";
    },
  },
  inputSchema: {
    type: "object",
    properties: {
      query: {
        type: "string",
        description:
          "Free-text search across names, maiden names, nicknames, places, occupations, stories, and notes.",
      },
      surname: {
        type: "string",
        description:
          "Filter by last name or maiden name (e.g., Sather, Panichi, Slagter).",
      },
      branch: {
        type: "string",
        description:
          "Filter by familySide/branch (e.g., sather, sparks, koopman, rutar, panichi).",
      },
      place: {
        type: "string",
        description:
          "Filter by birth, death, or burial place (e.g., Hedmark, Telemark, Cagli, Minnesota).",
      },
      occupation: {
        type: "string",
        description: "Filter by occupation (e.g., farmer, miner, blacksmith).",
      },
      country: {
        type: "string",
        description:
          "Filter by 2-letter birth country code (US, NO, NL, IT, DE, GB, PL, SI) or country name.",
      },
      verificationTier: {
        type: "string",
        enum: ["confirmed", "likely", "needs_check"],
        description:
          "Filter by verification status: confirmed, likely, or needs_check (Unresolved).",
      },
      limit: {
        type: "integer",
        minimum: 1,
        maximum: 20,
        default: 8,
        description: "Maximum number of people to return (default 8, max 20).",
      },
    },
  },
  async execute(rawInput) {
    const input = rawInput as {
      query?: string;
      surname?: string;
      branch?: string;
      place?: string;
      occupation?: string;
      country?: string;
      verificationTier?: "confirmed" | "likely" | "needs_check";
      limit?: number;
    };

    const { archive } = await loadArchive();
    const q = normalizeText(input.query);
    const surname = normalizeText(input.surname);
    const branch = normalizeText(input.branch);
    const place = normalizeText(input.place);
    const occupation = normalizeText(input.occupation);
    const country = normalizeText(input.country);
    const limit = Math.min(20, Math.max(1, Number(input.limit ?? 8)));

    const countryAliases: Record<string, string> = {
      norway: "no",
      norwegian: "no",
      netherlands: "nl",
      dutch: "nl",
      holland: "nl",
      italy: "it",
      italian: "it",
      germany: "de",
      german: "de",
      england: "gb",
      uk: "gb",
      "united kingdom": "gb",
      poland: "pl",
      polish: "pl",
      slovenia: "si",
      slovenian: "si",
      "united states": "us",
      usa: "us",
      america: "us",
    };
    const resolvedCountry = countryAliases[country] ?? country;

    const matches = archive.people.filter((person) => {
      if (input.verificationTier) {
        if (getVerificationTier(person) !== input.verificationTier) {
          return false;
        }
      }

      if (surname) {
        const last = normalizeText(person.lastName);
        const maiden = normalizeText(person.maidenName);
        if (!last.includes(surname) && !maiden.includes(surname)) return false;
      }

      if (branch) {
        const side = normalizeText(person.familySide);
        if (!side.includes(branch)) return false;
      }

      if (place) {
        const places = normalizeText(
          [person.birthPlace, person.deathPlace, person.burialPlace]
            .filter(Boolean)
            .join(" "),
        );
        if (!places.includes(place)) return false;
      }

      if (occupation) {
        if (!normalizeText(person.occupation).includes(occupation))
          return false;
      }

      if (resolvedCountry) {
        const bc = normalizeText(person.birthCountry);
        const bp = normalizeText(person.birthPlace);
        if (bc !== resolvedCountry && !bp.includes(country)) return false;
      }

      if (q) {
        const haystack = normalizeText(
          [
            person.id,
            person.firstName,
            person.middleName,
            person.lastName,
            person.maidenName,
            person.nickname,
            person.birthPlace,
            person.deathPlace,
            person.occupation,
            person.familySide,
            person.story,
            person.notes,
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
      const aVerified = getVerificationTier(a) === "confirmed" ? 0 : 1;
      const bVerified = getVerificationTier(b) === "confirmed" ? 0 : 1;
      if (aVerified !== bVerified) return aVerified - bVerified;
      return (b.birthYear ?? 0) - (a.birthYear ?? 0);
    });

    return {
      cardType: "people" as const,
      totalMatches: matches.length,
      people: matches.slice(0, limit).map(toPersonCard),
    };
  },
});
