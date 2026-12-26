import { defineTool } from "eve/tools";

import {
  getGenerationCompleteness,
  getVerificationTier,
} from "../../src/lib/genealogy";
import { loadArchive, toPersonCard } from "../lib/archive-helpers";

export default defineTool({
  description:
    "Get an overview of the entire sather.family archive: total people, verified/probable/unresolved counts, artifact and primary source counts, generation completeness for Will and Allison, country breakdown, and top open verification gaps.",
  label: {
    start: () => "Summarizing archive coverage",
  },
  inputSchema: {
    type: "object",
    properties: {},
  },
  async execute() {
    const { archive, index } = await loadArchive();

    let confirmedPeople = 0;
    let likelyPeople = 0;
    let unresolvedPeople = 0;

    const countryCountsMap = new Map<string, number>();
    const openGaps = [];

    for (const p of archive.people) {
      const tier = getVerificationTier(p);
      if (tier === "confirmed") confirmedPeople += 1;
      else if (tier === "likely") likelyPeople += 1;
      else unresolvedPeople += 1;

      const c = p.birthCountry ?? "Unknown";
      countryCountsMap.set(c, (countryCountsMap.get(c) ?? 0) + 1);

      if (tier !== "confirmed") {
        openGaps.push({
          ...toPersonCard(p),
          notes: p.notes,
        });
      }
    }

    const birthYears = archive.people
      .map((p) => p.birthYear)
      .filter((y): y is number => y != null);
    const earliestBirthYear =
      birthYears.length > 0 ? Math.min(...birthYears) : null;

    const willCoverage = getGenerationCompleteness(index, "william-sather", 6);
    const allisonCoverage = getGenerationCompleteness(
      index,
      "allison-sather",
      6,
    );

    const countryCounts = Array.from(countryCountsMap.entries())
      .map(([country, count]) => ({ country, count }))
      .sort((a, b) => b.count - a.count);

    return {
      cardType: "summary" as const,
      storageMode: archive.storageMode,
      totals: {
        people: archive.people.length,
        confirmedPeople,
        likelyPeople,
        unresolvedPeople,
        artifacts: archive.artifacts.length,
        artifactsWithMedia: archive.artifacts.filter((a) => Boolean(a.blobUrl))
          .length,
        sources: archive.sources.length,
        lifeEvents: archive.lifeEvents.length,
      },
      earliestBirthYear,
      willCoverage,
      allisonCoverage,
      countryCounts,
      openVerificationGaps: openGaps.slice(0, 10),
    };
  },
});
