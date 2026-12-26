import { defineTool } from "eve/tools";

import { findRelationshipPaths } from "../../src/lib/genealogy";
import {
  loadArchive,
  resolvePerson,
  toPersonCard,
} from "../lib/archive-helpers";

export default defineTool({
  description:
    "Compute exact kinship paths (including multiple pedigree collapse paths) between two people in the archive. Defaults fromPerson to Will Sather (or checks Allison Sather if target is on Allison's ancestry).",
  label: {
    start: (input) => {
      const target = (input as { targetPerson?: string }).targetPerson;
      return target
        ? `Tracing kinship paths to ${target}`
        : "Tracing kinship paths";
    },
  },
  inputSchema: {
    type: "object",
    required: ["targetPerson"],
    properties: {
      targetPerson: {
        type: "string",
        minLength: 1,
        description:
          "Target person ID or name (e.g., 'Richard Sparks', 'anthony-rutar').",
      },
      fromPerson: {
        type: "string",
        description:
          "Starting person ID or name. Defaults to 'william-sather' (pass 'allison-sather' for Allison's perspective).",
      },
    },
  },
  async execute(rawInput) {
    const { targetPerson, fromPerson } = rawInput as {
      targetPerson: string;
      fromPerson?: string;
    };
    const { archive, index } = await loadArchive();
    const target = resolvePerson(archive, index, targetPerson);
    if (!target) {
      return {
        found: false as const,
        error: `Could not find target person "${targetPerson}".`,
      };
    }

    let root = fromPerson
      ? resolvePerson(archive, index, fromPerson)
      : (index.byId.get("william-sather") ?? null);
    if (!root) {
      return {
        found: false as const,
        error: `Could not find starting person "${fromPerson}".`,
      };
    }

    let result = findRelationshipPaths(index, root.id, target.id);

    if (
      !fromPerson &&
      root.id === "william-sather" &&
      result.paths.length > 0 &&
      result.paths[0].steps[0] === "Wife"
    ) {
      const ally = index.byId.get("allison-sather");
      if (ally) {
        const allyResult = findRelationshipPaths(index, ally.id, target.id);
        if (allyResult.paths.length > 0) {
          root = ally;
          result = allyResult;
        }
      }
    }

    const paths = result.paths.map((fp) => ({
      label: fp.label,
      steps: fp.steps,
      nodes: fp.personIds
        .map((id) => index.byId.get(id))
        .filter((p): p is NonNullable<typeof p> => Boolean(p))
        .map(toPersonCard),
    }));

    return {
      found: true as const,
      cardType: "kinship" as const,
      from: toPersonCard(root),
      target: toPersonCard(target),
      primaryLabel: result.primaryLabel,
      pathCount: paths.length,
      hasPedigreeCollapse: paths.length > 1,
      paths,
    };
  },
});
