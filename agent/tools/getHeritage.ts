import { defineTool } from "eve/tools";

import {
  computeCombinedHeritage,
  computeHeritageBreakdown,
} from "../../src/lib/heritage";
import {
  loadArchive,
  normalizeText,
  resolvePerson,
} from "../lib/archive-helpers";

const HERITAGE_FOOTNOTE =
  "Calculated from documented paper-trail ancestry (exact 1/2^n Mendelian shares). Real DNA ethnicity requires uploading a personal DNA test report—genetic inheritance also varies slightly around paper-trail averages.";

export default defineTool({
  description:
    "Compute the exact Mendelian Pedigree Heritage % breakdown (paper-trail ancestry, NOT DNA) for Will Sather, Allison Sather, Combined (Will & Ally), or any ancestor in the archive.",
  label: {
    start: (input) => {
      const subject = (input as { subject?: string }).subject;
      return subject
        ? `Computing pedigree heritage for ${subject}`
        : "Computing pedigree heritage";
    },
  },
  inputSchema: {
    type: "object",
    properties: {
      subject: {
        type: "string",
        default: "combined",
        description:
          "Use 'will' / 'william-sather', 'allison' / 'allison-sather', 'combined' (50/50 Mendelian average of Will & Allison), or any ancestor's ID or name.",
      },
    },
  },
  async execute(rawInput) {
    const { subject = "combined" } = rawInput as { subject?: string };
    const { archive, index } = await loadArchive();
    const norm = normalizeText(subject);

    if (
      !norm ||
      norm === "combined" ||
      norm === "both" ||
      norm === "will and allison" ||
      norm === "will & allison" ||
      norm === "will and ally" ||
      norm === "will & ally" ||
      norm === "sather family" ||
      norm === "family"
    ) {
      const breakdown = computeCombinedHeritage(
        index,
        "william-sather",
        "allison-sather",
      );
      return {
        found: true as const,
        cardType: "heritage" as const,
        breakdown,
        footnote: HERITAGE_FOOTNOTE,
      };
    }

    const person = resolvePerson(archive, index, subject);
    if (!person) {
      return {
        found: false as const,
        error: `Could not find person "${subject}" to compute pedigree heritage.`,
      };
    }

    const breakdown = computeHeritageBreakdown(index, person.id);
    return {
      found: true as const,
      cardType: "heritage" as const,
      breakdown,
      footnote: HERITAGE_FOOTNOTE,
    };
  },
});
