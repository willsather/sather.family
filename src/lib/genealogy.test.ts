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

  it("keeps reviewed parentage distinct from older tree leads", () => {
    const parents = (id: string) =>
      SEED_PARENT_CHILD.filter((rel) => rel.childId === id);
    expect(
      parents("jeanette-slagter-jasper")
        .map((rel) => rel.parentId)
        .sort(),
    ).toEqual(["andrew-slagter", "katie-oosterhuis-slagter"]);
    expect(
      parents("andrew-slagter")
        .map((rel) => rel.parentId)
        .sort(),
    ).toEqual(["jan-slagter-oldehove", "lutske-dijkstra"]);
    expect(
      parents("fs-carrie-ethel-siddle-k41k-vyr")
        .map((rel) => rel.parentId)
        .sort(),
    ).toEqual(["fs-bessie-goodwin-khwf-h7n", "henry-siddle"]);
    expect(
      parents("alipio-panichi").find(
        (rel) => rel.parentId === "fs-erminia-donini-g4km-cy4",
      )?.confidence,
    ).toBe("verified");
    expect(
      parents("fs-dr-thomas-gerrard-truman-greenfield-knhb-984").every(
        (rel) => rel.confidence === "probable",
      ),
    ).toBe(true);
    expect(
      parents("fs-erminia-donini-g4km-cy4")
        .map((rel) => rel.parentId)
        .sort(),
    ).toEqual(["filomena-maestrini", "giovanni-donini"]);
    expect(
      SEED_UNIONS.find(
        (u) => u.id === "union-fs-fs-erminia-donini-g4-fs-pietro-panichi-ps",
      )?.startDateText,
    ).toBe("October 30, 1892");
    const pairs = SEED_PARENT_CHILD.map(
      (rel) => `${rel.parentId}:${rel.childId}`,
    );
    expect(new Set(pairs).size).toBe(pairs.length);
  });

  it("keeps the original Dutch parent links and provisional Italian bridge", () => {
    const generationSizes: number[] = [];
    let ancestors = ["jeanette-slagter-jasper"];
    for (let i = 0; i < 5; i++) {
      ancestors = SEED_PARENT_CHILD.filter(
        (r) => ancestors.includes(r.childId) && r.confidence === "verified",
      ).map((r) => r.parentId);
      generationSizes.push(new Set(ancestors).size);
    }
    expect(generationSizes).toEqual([2, 4, 8, 16, 32]);
    const italianBridge = SEED_PARENT_CHILD.filter(
      (r) => r.childId === "fs-giuseppe-maracchini-gz8f-2n8",
    );
    expect(italianBridge.map((r) => r.parentId).sort()).toEqual([
      "luigi-maracchini-montelago",
      "maria-baiocco-montelago",
    ]);
    expect(italianBridge.every((r) => r.confidence === "verified")).toBe(true);
    expect(
      SEED_ARTIFACTS.find((a) => a.id === "art-review-maracchini-birth-1877")
        ?.sourceUrl,
    ).toContain("3QS7-89QS-BBK5");
  });

  it("does not restore rejected dates or places to the archive", () => {
    expect(
      SEED_PEOPLE.find((p) => p.id === "anthony-rutar")?.birthCountry,
    ).toBe("SI");
    expect(
      SEED_PEOPLE.find((p) => p.id === "anthony-rutar")?.birthLat,
    ).toBeCloseTo(45.9206, 3);
    expect(
      SEED_PEOPLE.find((p) => p.id === "fs-catherine-fortune-lwfv-l2c")
        ?.deathYear,
    ).toBeNull();
    expect(
      SEED_UNIONS.find((u) => u.id === "union-peder-gro-boen")?.startYear,
    ).toBe(1868);
    expect(
      SEED_LIFE_EVENTS.find((e) => e.id === "ev-rutar-1950-census")?.dateText,
    ).toBe("April 8, 1950 (sheet 75)");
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

  it("preserves resolved archival breakthroughs across branches", () => {
    const byId = new Map(SEED_PEOPLE.map((p) => [p.id, p]));
    const parentsOf = (childId: string) =>
      SEED_PARENT_CHILD.filter((pc) => pc.childId === childId).map(
        (pc) => pc.parentId,
      );

    // Rose Panichi 1904 birth year (MNHS 1904-25037)
    expect(byId.get("rose-panichi")?.birthYear).toBe(1904);
    // Gro Tveten 1849 birth & June 7, 1868 Dal marriage
    expect(byId.get("gro-tveten-boen")?.birthYear).toBe(1849);
    expect(parentsOf("gro-tveten-boen")).toEqual(
      expect.arrayContaining([
        "john-nielsen-tveten",
        "aaste-gunnufsdatter-svadde",
      ]),
    );
    // Henry Joshua Siddle -> Gen 8 Joshua Siddall Sr. (c. 1792 NC)
    expect(byId.get("henry-siddle")?.middleName).toBe("Joshua");
    expect(parentsOf("joshua-siddall-jr")).toEqual(
      expect.arrayContaining(["joshua-siddall-sr", "nancy-siddall"]),
    );
    // Giuseppe Antonio Neirotti -> Francesco Neirotti & Teresa Malacarne -> Giovanni Neirotti
    expect(parentsOf("fs-giuseppe-neirotti-g4ng-cqp")).toEqual(
      expect.arrayContaining([
        "francesco-neirotti-torino",
        "teresa-malacarne-neirotti",
      ]),
    );
    expect(parentsOf("fs-angelo-bretto-gshs-r8s")).toEqual(
      expect.arrayContaining([
        "domenico-bretto-montanaro",
        "maria-ferrero-bretto",
      ]),
    );
    // Vitale Petroni -> Luca Petroni & Maria Rovelli
    expect(parentsOf("fs-vitale-petroni-ghdf-cj7")).toEqual(
      expect.arrayContaining(["luca-petroni-cagli", "maria-rovelli-cagli"]),
    );
  });
});
