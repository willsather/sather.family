import { defineTool } from "eve/tools";

import { computeHeritageBreakdown } from "../../src/lib/heritage";
import { computePersonVerification } from "../../src/lib/verification";
import {
  loadArchive,
  resolvePerson,
  toArtifactCard,
  toPersonCard,
} from "../lib/archive-helpers";

export default defineTool({
  description:
    "Get the complete archival profile for a specific person: vital dates, places, parents, spouses, children, biography story, research notes, verification tier, top linked artifacts, primary sources, and pedigree heritage summary.",
  label: {
    start: (input) => {
      const target = (input as { personIdOrName?: string }).personIdOrName;
      return target
        ? `Reading profile for ${target}`
        : "Reading archival profile";
    },
  },
  inputSchema: {
    type: "object",
    required: ["personIdOrName"],
    properties: {
      personIdOrName: {
        type: "string",
        minLength: 1,
        description:
          "Person ID (e.g., 'william-sather', 'anthony-rutar') or full name (e.g., 'Christian Johannesen Aastad Sather').",
      },
    },
  },
  async execute(rawInput) {
    const { personIdOrName } = rawInput as { personIdOrName: string };
    const { archive, index } = await loadArchive();
    const person = resolvePerson(archive, index, personIdOrName);

    if (!person) {
      return {
        found: false as const,
        query: personIdOrName,
        error: `No person found matching "${personIdOrName}". Try searchPeople with a surname or partial name.`,
      };
    }

    const parents = (index.parentsOf.get(person.id) ?? []).map(toPersonCard);
    const children = (index.childrenOf.get(person.id) ?? []).map(toPersonCard);
    const spouses = (index.unionsOf.get(person.id) ?? []).map(
      ({ union, spouse }) => ({
        person: toPersonCard(spouse),
        status: union.status,
        marriageDate:
          union.startDateText ??
          (union.startYear ? String(union.startYear) : null),
        marriagePlace: union.startPlace,
        notes: union.notes,
      }),
    );

    const artifacts = archive.artifacts
      .filter((a) => a.personIds.includes(person.id))
      .slice(0, 8)
      .map((a) => toArtifactCard(a, index));

    const artifactIds = new Set(
      archive.artifacts
        .filter((a) => a.personIds.includes(person.id))
        .map((a) => a.id),
    );
    const sources = archive.sources
      .filter(
        (s) =>
          s.personId === person.id ||
          (s.artifactId ? artifactIds.has(s.artifactId) : false),
      )
      .slice(0, 12)
      .map((s) => ({
        id: s.id,
        title: s.title,
        repository: s.repository,
        citation: s.citation,
        url: s.url,
        verified: s.verified,
      }));

    const lifeEvents = (index.eventsOf.get(person.id) ?? []).map((e) => ({
      title: e.title,
      year: e.year,
      dateText: e.dateText,
      place: e.place,
      description: e.description,
    }));

    const heritage =
      parents.length > 0
        ? computeHeritageBreakdown(index, person.id).entries.map((e) => ({
            code: e.code,
            label: e.label,
            percentage: e.percentage,
          }))
        : null;

    const verification = computePersonVerification(archive, index, person);

    return {
      found: true as const,
      cardType: "person_detail" as const,
      person: toPersonCard(person),
      birthDateText: person.birthDateText,
      deathDateText: person.deathDateText,
      deathPlace: person.deathPlace,
      burialPlace: person.burialPlace,
      story: person.story,
      notes: person.notes,
      verification: {
        progressLabel: verification.progressLabel,
        confirmedFacts: verification.confirmedFacts,
        totalFacts: verification.totalFacts,
        facts: verification.items.map((i) => ({
          label: i.label,
          value: i.value,
          status: i.status,
          reason: i.reason,
        })),
      },
      parents,
      spouses,
      children,
      lifeEvents,
      artifacts,
      sources,
      heritage,
    };
  },
});
