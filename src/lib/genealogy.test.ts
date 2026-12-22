import { describe, expect, it } from "vitest";

import {
  SEED_ARTIFACTS,
  SEED_LIFE_EVENTS,
  SEED_PARENT_CHILD,
  SEED_PEOPLE,
  SEED_SOURCES,
  SEED_UNIONS,
} from "@/db/seed-data";

import { getFamilyArchive } from "./archive";
import {
  buildArchiveIndex,
  buildFanChartWedges,
  buildPlacesAndRoutes,
  findRelationshipPaths,
  getGenerationCompleteness,
} from "./genealogy";

describe("canonical seed dataset integrity", () => {
  const personIds = new Set(SEED_PEOPLE.map((p) => p.id));

  it("has unique person IDs", () => {
    expect(personIds.size).toBe(SEED_PEOPLE.length);
  });

  it("has valid parent-child foreign keys", () => {
    for (const rel of SEED_PARENT_CHILD) {
      expect(
        personIds.has(rel.parentId),
        `missing parent ${rel.parentId}`,
      ).toBe(true);
      expect(personIds.has(rel.childId), `missing child ${rel.childId}`).toBe(
        true,
      );
    }
  });

  it("has valid union foreign keys", () => {
    for (const u of SEED_UNIONS) {
      expect(personIds.has(u.person1Id), `missing person1 ${u.person1Id}`).toBe(
        true,
      );
      expect(personIds.has(u.person2Id), `missing person2 ${u.person2Id}`).toBe(
        true,
      );
    }
  });

  it("has valid life event, artifact, and source foreign keys", () => {
    for (const ev of SEED_LIFE_EVENTS) {
      expect(
        personIds.has(ev.personId),
        `missing event person ${ev.personId}`,
      ).toBe(true);
    }
    for (const art of SEED_ARTIFACTS) {
      for (const pid of art.personIds) {
        expect(personIds.has(pid), `missing artifact person ${pid}`).toBe(true);
      }
    }
    const artifactIds = new Set(SEED_ARTIFACTS.map((a) => a.id));
    for (const src of SEED_SOURCES) {
      if (src.personId) {
        expect(
          personIds.has(src.personId),
          `missing source person ${src.personId}`,
        ).toBe(true);
      }
      if (src.artifactId) {
        expect(
          artifactIds.has(src.artifactId),
          `missing source artifact ${src.artifactId}`,
        ).toBe(true);
      }
    }
  });
});

describe("genealogy graph engine", () => {
  it("builds multi-generation fan chart wedges for Will, Allison, and Combined views", async () => {
    const archive = await getFamilyArchive();
    const index = buildArchiveIndex(archive);

    const willFan = buildFanChartWedges(index, "william-sather", 8);
    expect(willFan.maxObservedGen).toBe(8);
    expect(willFan.wedges.length).toBeGreaterThan(35);

    const allisonFan = buildFanChartWedges(index, "allison-sather", 5);
    expect(allisonFan.maxObservedGen).toBeGreaterThanOrEqual(3);
    expect(allisonFan.wedges.length).toBeGreaterThanOrEqual(12);

    const combinedFan = buildFanChartWedges(
      index,
      "william-sather",
      6,
      "allison-sather",
    );
    expect(combinedFan.wedges.length).toBeGreaterThan(35);
  });

  it("detects multiple genealogical paths for pedigree collapse ancestors", async () => {
    const archive = await getFamilyArchive();
    const index = buildArchiveIndex(archive);

    const kassenborg = findRelationshipPaths(
      index,
      "william-sather",
      "andreas-gulbrandson-kassenborg",
    );
    expect(kassenborg.paths.length).toBe(2);

    const kragnes = findRelationshipPaths(
      index,
      "william-sather",
      "olav-aamundsson-kragnes",
    );
    expect(kragnes.paths.length).toBe(3);

    const sparksRoot = findRelationshipPaths(
      index,
      "william-sather",
      "richard-sparks",
    );
    expect(sparksRoot.primaryLabel).toBe("6th great-grandfather");
    expect(sparksRoot.paths.length).toBe(2);
  });

  it("computes generation completeness and migration routes", async () => {
    const archive = await getFamilyArchive();
    const index = buildArchiveIndex(archive);

    const willCov = getGenerationCompleteness(index, "william-sather", 3);
    expect(willCov[0].found).toBe(2);
    expect(willCov[1].found).toBe(4);
    expect(willCov[2].found).toBe(8); // 8 of 8 great-grandparents verified!

    const allisonCov = getGenerationCompleteness(index, "allison-sather", 4);
    expect(allisonCov[0].found).toBe(2);
    expect(allisonCov[1].found).toBe(4);
    expect(allisonCov[2].found).toBe(8); // 8 of 8 great-grandparents verified!
    expect(allisonCov[3].found).toBeGreaterThanOrEqual(6);

    const { places, routes } = buildPlacesAndRoutes(archive);
    expect(places.length).toBeGreaterThan(15);
    expect(routes.length).toBeGreaterThan(8);
  });
});
