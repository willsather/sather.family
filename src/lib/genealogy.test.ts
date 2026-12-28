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
import { type InlineNode, parseChatBlocks } from "./chat-markdown";
import {
  buildArchiveIndex,
  buildFanChartWedges,
  buildPlacesAndRoutes,
  findRelationshipPaths,
  getGenerationCompleteness,
} from "./genealogy";
import {
  computeCombinedHeritage,
  computeHeritageBreakdown,
  formatHeritagePercent,
} from "./heritage";
import { computePersonVerification } from "./verification";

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

describe("pedigree heritage breakdown engine", () => {
  it("computes exact 50% Norwegian heritage for Will Sather and sums to 100.0%", async () => {
    const archive = await getFamilyArchive();
    const index = buildArchiveIndex(archive);

    const will = computeHeritageBreakdown(index, "william-sather");
    expect(will.totalPercentage).toBeCloseTo(100, 6);

    const byCode = new Map(will.entries.map((e) => [e.code, e]));
    expect(byCode.get("NO")?.percentage).toBeCloseTo(50, 6);
    expect(byCode.get("DE")?.percentage).toBeCloseTo(4.6875, 6);
    expect(byCode.get("US_COLONIAL")?.percentage).toBeGreaterThan(40);
    expect(byCode.get("UNKNOWN")?.percentage).toBeCloseTo(1.3671875, 6);

    // Pedigree collapse: Andreas Kassenborg & Tone Kragnes appear twice on paternal line
    const kassenborg = byCode
      .get("NO")
      ?.ancestors.find((a) => a.id === "andreas-gulbrandson-kassenborg");
    expect(kassenborg?.occurrences).toBe(2);
    expect(kassenborg?.percentage).toBeCloseTo(3.125, 6);

    // Specific Norwegian historical regions extracted
    const noRegions = byCode.get("NO")?.regions.map((r) => r.region) ?? [];
    expect(noRegions).toEqual(
      expect.arrayContaining(["Hedmark, Norway", "Telemark, Norway"]),
    );
  });

  it("computes exact European paper-trail shares for Allison Sather and sums to 100.0%", async () => {
    const archive = await getFamilyArchive();
    const index = buildArchiveIndex(archive);

    const allison = computeHeritageBreakdown(index, "allison-sather");
    expect(allison.totalPercentage).toBeCloseTo(100, 6);
    expect(allison.unknownPercentage).toBe(0);

    const byCode = new Map(allison.entries.map((e) => [e.code, e]));
    expect(byCode.get("NL")?.percentage).toBeCloseTo(25, 6);
    expect(byCode.get("IT")?.percentage).toBeCloseTo(25, 6);
    expect(byCode.get("DE")?.percentage).toBeCloseTo(18.75, 6);
    expect(byCode.get("SI")?.percentage).toBeCloseTo(12.5, 6);
    expect(byCode.get("PL")?.percentage).toBeCloseTo(12.5, 6);
    expect(byCode.get("GB")?.percentage).toBeCloseTo(6.25, 6);

    // Historical regions include Friesland, Groningen, Marche, Piedmont, Ostfriesland, Kent, Carniola
    expect(byCode.get("NL")?.regions.map((r) => r.region)).toEqual(
      expect.arrayContaining([
        "Friesland, Netherlands",
        "Groningen, Netherlands",
      ]),
    );
    expect(byCode.get("IT")?.regions.map((r) => r.region)).toEqual(
      expect.arrayContaining(["Marche, Italy", "Piedmont, Italy"]),
    );
    expect(byCode.get("DE")?.regions.map((r) => r.region)).toEqual(
      expect.arrayContaining(["Ostfriesland, Germany"]),
    );
    expect(byCode.get("GB")?.regions.map((r) => r.region)).toEqual(
      expect.arrayContaining(["Kent, England"]),
    );
    expect(byCode.get("SI")?.regions.map((r) => r.region)).toEqual(
      expect.arrayContaining(["Carniola, Slovenia"]),
    );
  });

  it("computes 50/50 combined Mendelian heritage for Will & Allison summing to 100.0%", async () => {
    const archive = await getFamilyArchive();
    const index = buildArchiveIndex(archive);

    const combined = computeCombinedHeritage(
      index,
      "william-sather",
      "allison-sather",
    );
    expect(combined.totalPercentage).toBeCloseTo(100, 6);

    const byCode = new Map(combined.entries.map((e) => [e.code, e]));
    expect(byCode.get("NO")?.percentage).toBeCloseTo(25, 6);
    expect(byCode.get("NL")?.percentage).toBeCloseTo(12.5, 6);
    expect(byCode.get("IT")?.percentage).toBeCloseTo(12.5, 6);
    expect(byCode.get("DE")?.percentage).toBeCloseTo(11.71875, 6);
    expect(byCode.get("SI")?.percentage).toBeCloseTo(6.25, 6);
    expect(byCode.get("PL")?.percentage).toBeCloseTo(6.25, 6);
    expect(byCode.get("GB")?.percentage).toBeCloseTo(3.173828125, 6);
    expect(byCode.get("UNKNOWN")?.percentage).toBeCloseTo(0.68359375, 6);
  });

  it("always sums to 100.0% for every person in the archive and formats percentages cleanly", async () => {
    const archive = await getFamilyArchive();
    const index = buildArchiveIndex(archive);

    for (const person of archive.people) {
      const breakdown = computeHeritageBreakdown(index, person.id);
      expect(
        breakdown.totalPercentage,
        `total heritage for ${person.id}`,
      ).toBeCloseTo(100, 6);
    }

    expect(formatHeritagePercent(50)).toBe("50%");
    expect(formatHeritagePercent(12.5)).toBe("12.5%");
    expect(formatHeritagePercent(6.25)).toBe("6.25%");
    expect(formatHeritagePercent(43.9453125)).toBe("43.9%");
  });
});

describe("unified fact-by-fact verification", () => {
  it("breaks down Goldie Pearl Gill into explicit confirmed, likely, and unknown items", async () => {
    const archive = await getFamilyArchive();
    const index = buildArchiveIndex(archive);
    const goldie = index.byId.get("fs-goldie-pearl-gill-kz91-n2m");
    expect(goldie).toBeDefined();
    if (!goldie) return;

    const summary = computePersonVerification(archive, index, goldie);
    expect(summary.overall).toBe("likely");
    expect(summary.items.find((i) => i.id === "evidence")?.status).toBe(
      "confirmed",
    );
    expect(summary.items.find((i) => i.id === "birth")?.status).toBe("likely");
    expect(
      summary.items.some(
        (i) =>
          i.category === "marriage" &&
          i.label === "Co-parents" &&
          i.status === "confirmed" &&
          i.value.includes("Never married"),
      ),
    ).toBe(true);
    expect(summary.needsAttention.length).toBeGreaterThan(0);
  });

  it("marks thoroughly documented Christian Sather's core vital facts as confirmed while surfacing unconfirmed links honestly", async () => {
    const archive = await getFamilyArchive();
    const index = buildArchiveIndex(archive);
    const christian = index.byId.get("christian-johannesen-aastad-sather");
    expect(christian).toBeDefined();
    if (!christian) return;

    const summary = computePersonVerification(archive, index, christian);
    expect(summary.items.find((i) => i.id === "identity")?.status).toBe(
      "confirmed",
    );
    expect(summary.items.find((i) => i.id === "birth")?.status).toBe(
      "confirmed",
    );
    expect(summary.items.find((i) => i.id === "death")?.status).toBe(
      "confirmed",
    );
    expect(summary.items.find((i) => i.id === "evidence")?.status).toBe(
      "confirmed",
    );
    expect(summary.confirmedFacts).toBeGreaterThanOrEqual(3);
    expect(summary.progressLabel).toContain("facts confirmed");
  });

  it("reads verified parent-child links via canonical key format so confirmed links stay confirmed", async () => {
    const archive = await getFamilyArchive();
    const index = buildArchiveIndex(archive);
    const will = index.byId.get("william-sather");
    expect(will).toBeDefined();
    if (!will) return;

    const summary = computePersonVerification(archive, index, will);
    expect(
      summary.items.find((i) => i.id === "parent-michael-sather")?.status,
    ).toBe("confirmed");
    expect(
      summary.items.find((i) => i.id === "parent-leigha-sather")?.status,
    ).toBe("confirmed");
  });

  it("honors persisted per-fact overrides independently of coarse person confidence", async () => {
    const archive = await getFamilyArchive();
    const index = buildArchiveIndex(archive);
    const goldie = index.byId.get("fs-goldie-pearl-gill-kz91-n2m");
    expect(goldie).toBeDefined();
    if (!goldie) return;

    const patched = {
      ...goldie,
      factVerifications: {
        birth: "confirmed" as const,
        death: "needs_check" as const,
      },
    };
    const summary = computePersonVerification(archive, index, patched);
    expect(summary.items.find((i) => i.id === "birth")?.status).toBe(
      "confirmed",
    );
    expect(summary.items.find((i) => i.id === "death")?.status).toBe(
      "needs_check",
    );
    expect(summary.overall).toBe("needs_check");
    expect(summary.progressLabel).toContain("Needs check");
  });
});

describe("chat markdown recursive parser", () => {
  it("parses headings, hr, nested bold/italic person links, parentheses in names, and trims duplicate lifespans", () => {
    const sample = `### Sather Branch (via [Allen Sather](#person/allen-sather))

- **[Christian Johannesen Aastad Sather](#person/christian-johannesen-aastad-sather)** (1837–1915) & **[Mathia (Bjørklien) Sather](#person/mathia-bjorklien)** (1845–1933) — **Confirmed**. ([1869 Protocol](#artifact/art-no-1869))
- *(Note: their daughter [Otillia (Berg) Sather](#person/otillia-sather) is listed as Minnesota-born.)*

---`;

    const blocks = parseChatBlocks(sample);
    expect(blocks.map((b) => b.type)).toEqual(["heading", "ul", "hr"]);

    const collect = (nodes: InlineNode[]): InlineNode[] =>
      nodes.flatMap((n) =>
        n.type === "bold" || n.type === "italic"
          ? [n, ...collect(n.children)]
          : [n],
      );

    const allInline = blocks.flatMap((b) =>
      b.type === "heading" || b.type === "p"
        ? collect(b.children)
        : b.type === "ul" || b.type === "ol"
          ? b.items.flatMap(collect)
          : [],
    );

    const personIds = allInline
      .filter(
        (n): n is Extract<InlineNode, { type: "person" }> =>
          n.type === "person",
      )
      .map((n) => n.personId);
    expect(personIds).toEqual([
      "allen-sather",
      "christian-johannesen-aastad-sather",
      "mathia-bjorklien",
      "otillia-sather",
    ]);

    const artifactIds = allInline
      .filter(
        (n): n is Extract<InlineNode, { type: "artifact" }> =>
          n.type === "artifact",
      )
      .map((n) => n.artifactId);
    expect(artifactIds).toEqual(["art-no-1869"]);

    // Zero raw markdown link syntax leaked into any text node
    const leaked = allInline.filter(
      (n) => n.type === "text" && /#person\/|#artifact\/|###/.test(n.text),
    );
    expect(leaked).toEqual([]);

    // Redundant (1837–1915) after person pill trimmed cleanly
    const rawYears = allInline.filter(
      (n) => n.type === "text" && n.text.includes("1837–1915"),
    );
    expect(rawYears).toEqual([]);
  });

  it("maps fact-confirmation ratios cleanly along the red-to-green spectrum", async () => {
    const { getFactSpectrumColor } = await import("./verification");
    const makeSummary = (
      confirmedFacts: number,
      totalFacts: number,
      needsCheck = 0,
    ) => ({
      overall: "likely" as const,
      items: [],
      needsAttention: [],
      counts: {
        confirmed: confirmedFacts,
        likely: totalFacts - confirmedFacts - needsCheck,
        needs_check: needsCheck,
        unknown: 0,
      },
      confirmedFacts,
      totalFacts,
      progressLabel: `${confirmedFacts}/${totalFacts} facts confirmed`,
    });

    expect(getFactSpectrumColor(makeSummary(0, 5)).fill).toBe("#c4625b");
    expect(getFactSpectrumColor(makeSummary(3, 6)).fill).toBe("#d8b464");
    expect(getFactSpectrumColor(makeSummary(6, 6)).fill).toBe("#6f9f78");
    expect(
      getFactSpectrumColor(makeSummary(5, 6, 1)).ratio,
    ).toBeLessThanOrEqual(0.35);
  });

  it("round-trips data/sather-family.ged losslessly through GEDCOM 7.0 serializer & parser", async () => {
    const { parseGedcomToArchive, serializeArchiveToGedcom } = await import(
      "./gedcom"
    );
    const serialized = serializeArchiveToGedcom({
      people: SEED_PEOPLE,
      parentChild: SEED_PARENT_CHILD,
      unions: SEED_UNIONS,
      lifeEvents: SEED_LIFE_EVENTS,
      artifacts: SEED_ARTIFACTS,
      sources: SEED_SOURCES,
    });
    expect(serialized).toContain("0 HEAD\n1 GEDC\n2 VERS 7.0");
    expect(serialized.trim().endsWith("0 TRLR")).toBe(true);

    const reparsed = parseGedcomToArchive(serialized);
    expect(reparsed.people.length).toBe(SEED_PEOPLE.length);
    expect(reparsed.parentChild.length).toBe(SEED_PARENT_CHILD.length);
    expect(reparsed.unions.length).toBe(SEED_UNIONS.length);
    expect(reparsed.lifeEvents.length).toBe(SEED_LIFE_EVENTS.length);
    expect(reparsed.artifacts.length).toBe(SEED_ARTIFACTS.length);
    expect(reparsed.sources.length).toBe(SEED_SOURCES.length);

    const edwards = reparsed.unions.find(
      (u) => u.id === "union-linda-fs-edward-forrest--fs-goldie-pearl-gi",
    );
    expect(edwards?.status).toBe("unmarried");

    const sherman = reparsed.people.find((p) => p.id === "sherman-paul-sparks");
    expect(sherman?.factVerifications?.birth).toBe("confirmed");
  });

  it("infers US flag for Minnesota/American places even when an immigrant's fallback birthCountry is European", async () => {
    const { inferCountryCode } = await import("./countries");
    expect(
      inferCountryCode(
        "Hibbing, St. Louis County, Minnesota, United States",
        "IT",
      ),
    ).toBe("US");
    expect(inferCountryCode("Hibbing, MN", "IT")).toBe("US");
    expect(
      inferCountryCode("Virginia, St. Louis County, Minnesota", "SI"),
    ).toBe("US");
    expect(
      inferCountryCode("Cagli, Pesaro e Urbino, Marche, Italy", "US"),
    ).toBe("IT");
    expect(inferCountryCode("Ostfriesland, Lower Saxony, Germany")).toBe("DE");
    expect(inferCountryCode("Zwischenbergen, Aurich, Hannover")).toBe("DE");
    expect(inferCountryCode(null, "IT")).toBe("IT");
  });

  it("formats concise places without showing both city and county", async () => {
    const { formatShortPlace } = await import("./countries");
    expect(
      formatShortPlace("Sumpter Township, Cumberland County, Illinois"),
    ).toBe("Sumpter Township, Illinois");
    expect(formatShortPlace("Jefferson County, Kentucky")).toBe(
      "Jefferson County, Kentucky",
    );
    expect(formatShortPlace("Illinois, United States")).toBe("Illinois");
    expect(
      formatShortPlace("Dallas, Dallas County, Texas, United States"),
    ).toBe("Dallas, Texas");
    expect(formatShortPlace("Bedford, Tarrant, Texas, United States")).toBe(
      "Bedford, Texas",
    );
    expect(formatShortPlace("Bowie, Montague, TX")).toBe("Bowie, Texas");
    expect(formatShortPlace("Velle, Ørsta, Møre og Romsdal, Norway")).toBe(
      "Velle, Norway",
    );
  });

  it("extracts military profiles accurately without commander-rank or spouse false positives", async () => {
    const { extractMilitaryProfile, splitEventCitations } = await import(
      "./military"
    );
    const archive = await getFamilyArchive();
    const byId = new Map(archive.people.map((p) => [p.id, p]));
    const evsOf = (id: string) =>
      archive.lifeEvents.filter((e) => e.personId === id);

    const mustGet = (id: string) => {
      const p = byId.get(id);
      if (!p) throw new Error(`Missing test person: ${id}`);
      return p;
    };

    const walter = extractMilitaryProfile(
      mustGet("walter-sparks"),
      evsOf("walter-sparks"),
    );
    expect(walter?.branchCode).toBe("continental-militia");
    expect(walter?.conflict).toBe("Revolutionary War");
    expect(walter?.rank).toBe("1st Class Militiaman");

    const bateman = extractMilitaryProfile(
      mustGet("bateman-r-sparks"),
      evsOf("bateman-r-sparks"),
    );
    expect(bateman?.branchCode).toBe("union-army");
    expect(bateman?.conflict).toBe("Civil War");

    const dora = extractMilitaryProfile(
      mustGet("fs-dora-eugene-edwards-gx29-h73"),
      evsOf("fs-dora-eugene-edwards-gx29-h73"),
    );
    expect(dora?.branchCode).toBe("us-navy");
    expect(dora?.conflict).toBe("World War II");

    const randy = extractMilitaryProfile(
      mustGet("randal-paul-sparks"),
      evsOf("randal-paul-sparks"),
    );
    expect(randy?.branchCode).toBe("us-air-force");

    const williamKoopman = extractMilitaryProfile(
      mustGet("william-henry-koopman"),
      evsOf("william-henry-koopman"),
      archive.artifacts.filter((a) =>
        a.personIds.includes("william-henry-koopman"),
      ),
    );
    expect(williamKoopman?.branchCode).toBe("us-army");
    expect(williamKoopman?.conflict).toBe("World War I");

    // Draft-card-only registrant and non-veteran spouse should NOT be flagged as servicemembers
    const carlSather = extractMilitaryProfile(
      mustGet("carl-sather"),
      evsOf("carl-sather"),
      archive.artifacts.filter((a) => a.personIds.includes("carl-sather")),
    );
    expect(carlSather).toBeNull();

    const luticia = extractMilitaryProfile(
      mustGet("fs-luticia-lutitia-lavendar-k2qq-y8b"),
      evsOf("fs-luticia-lutitia-lavendar-k2qq-y8b"),
    );
    expect(luticia).toBeNull();

    // Rosa Cecilia Panichi's 4 children including Joe (biological to Rose, step to Alipio) & Clara Bugliosi
    const roseKids = archive.parentChild
      .filter((r) => r.parentId === "rose-panichi")
      .map((r) => r.childId);
    expect(roseKids).toEqual(
      expect.arrayContaining([
        "joseph-peter-panichi",
        "clara-amelia-panichi-bugliosi",
        "peter-vincent-panichi",
        "roseann-panichi-rutar",
      ]),
    );
    const joeAlipio = archive.parentChild.find(
      (r) =>
        r.parentId === "alipio-panichi" && r.childId === "joseph-peter-panichi",
    );
    expect(joeAlipio?.relationshipType).toBe("step");
    const joeMil = extractMilitaryProfile(
      mustGet("joseph-peter-panichi"),
      evsOf("joseph-peter-panichi"),
    );
    expect(joeMil?.conflict).toBe("World War II");

    const split = splitEventCitations(
      "Drafted in the 1st Class of Capt. Joseph Beckett's Company (PA Archives 6th Ser., Vol. II, p. 344). Fellow ranger Edward Brant testified.",
    );
    expect(split.citations).toEqual(["PA Archives 6th Ser., Vol. II, p. 344"]);
    expect(split.prose).not.toContain("PA Archives");

    // Full / half / step sibling classification across blended families
    const { classifySiblings } = await import("./genealogy");
    const index = buildArchiveIndex(archive);

    const randySibs = classifySiblings(index, "randal-paul-sparks");
    expect(
      randySibs.find((s) => s.person.id === "robert-dale-sparks")?.kind,
    ).toBe("full");
    expect(
      randySibs.find((s) => s.person.id === "sib-james-e-sparks"),
    ).toMatchObject({ kind: "half", label: "Half-brother" });
    expect(
      randySibs.find((s) => s.person.id === "sib-david-p-sparks"),
    ).toMatchObject({ kind: "half", label: "Half-brother" });

    const aldenSibs = classifySiblings(index, "alden-oberlin-juve");
    expect(
      aldenSibs.find((s) => s.person.id === "sib-allard-eugene-bergland"),
    ).toMatchObject({ kind: "half", label: "Half-brother" });
    expect(
      aldenSibs.find((s) => s.person.id === "sib-rudolph-benjamin-bergland"),
    ).toMatchObject({ kind: "step", label: "Step-brother" });

    const walterSibs = classifySiblings(index, "walter-ferdinand-rutar");
    expect(walterSibs.length).toBe(13);
    expect(
      walterSibs.find((s) => s.person.id === "margaret-rutar-hermann")?.kind,
    ).toBe("full");
    expect(
      walterSibs.find((s) => s.person.id === "sib-anna-rutchasky-zidich"),
    ).toMatchObject({ kind: "half", label: "Half-sister" });

    const roseannSibs = classifySiblings(index, "roseann-panichi-rutar");
    expect(
      roseannSibs.find((s) => s.person.id === "joseph-peter-panichi"),
    ).toMatchObject({ kind: "half", label: "Half-brother" });

    // Tokenized & fuzzy search regression tests
    const { searchPeopleArchive } = await import("./search");
    const peterPanHits = searchPeopleArchive(archive.people, "peter pan", 10);
    expect(peterPanHits[0]?.id).toBe("peter-vincent-panichi");
    expect(searchPeopleArchive(archive.people, "pete panichi", 10)[0]?.id).toBe(
      "peter-vincent-panichi",
    );
    expect(
      searchPeopleArchive(archive.people, "peter pannichi", 10)[0]?.id,
    ).toBe("peter-vincent-panichi");
    expect(
      searchPeopleArchive(archive.people, "joe pan", 10).some(
        (p) => p.id === "joseph-peter-panichi",
      ),
    ).toBe(true);

    // Adopted children of Peter & Ruby Panichi
    const { getParentChildType } = await import("./genealogy");
    expect(
      getParentChildType(index, "peter-vincent-panichi", "paul-panichi"),
    ).toBe("adopted");
    expect(
      getParentChildType(index, "ruby-maras-panichi", "mary-beth-panichi"),
    ).toBe("adopted");
    expect(
      classifySiblings(index, "paul-panichi").find(
        (s) => s.person.id === "mary-beth-panichi",
      )?.kind,
    ).toBe("full");

    // StoryText matcher & archive-wide story cleanliness regression tests
    const { compileStoryMatcher, segmentStoryText } = await import(
      "./story-text-matcher"
    );
    const clara = mustGet("fs-clara-neirotti-gz8f-flr");
    expect(clara.story).toContain("S.S. La Champagne");
    expect(clara.story).not.toMatch(/S\.S\.\n/);

    const claraMatcher = compileStoryMatcher(clara, index, clara.story ?? "");
    const claraSeen = new Set<string>();
    const claraPills = (clara.story ?? "")
      .split(/\n\s*\n/)
      .flatMap((para) => segmentStoryText(para, claraMatcher, claraSeen))
      .filter((s) => s.type === "pill")
      .map((s) => `${s.text}=>${s.person?.id}`);
    expect(claraPills).toContain(
      "Giuseppe Antonio Neirotti=>fs-giuseppe-neirotti-g4ng-cqp",
    );
    expect(claraPills).toContain("Maria Bretto=>fs-maria-bretto-g4ng-hs7");
    expect(claraPills).toContain(
      "Giuseppe Maracchini=>fs-giuseppe-maracchini-gz8f-2n8",
    );
    expect(claraPills).toContain("Rose=>rose-panichi");
    expect(claraPills).toContain("Joseph Anthony=>joseph-anthony-maracchini");

    // Must not falsely link unrelated neighbor "Benjamin Applegate" on Richard Sparks's profile
    const richard = mustGet("richard-sparks");
    const richardMatcher = compileStoryMatcher(
      richard,
      index,
      richard.story ?? "",
    );
    const richardSegs = segmentStoryText(
      richard.story ?? "",
      richardMatcher,
      new Set(),
    );
    expect(
      richardSegs.some(
        (s) =>
          s.type === "pill" &&
          s.text === "Benjamin" &&
          s.person?.id === "sp-benjamin-sparks-revwar",
      ),
    ).toBe(false);

    // Zero broken abbreviation/initial paragraph splits across all stories
    const brokenBreakRe =
      /\b(?:S\.S|U\.S|St|Dr|Mr|Mrs|Rev|Capt|Col|Maj|Lt|Sgt|Jr|Sr|Co|Twp|Vol|No|bap|chr|bur|f|Mt|Ft|[A-Z])\.\n\n/;
    for (const p of archive.people) {
      if (p.story) {
        expect(p.story).not.toMatch(brokenBreakRe);
      }
    }

    // Life events formatting & artifact-linking regression tests
    const { formatBurialPlace } = await import("./countries");
    const { classifyEventNote, matchArtifactsForEvent, resolveCitationUrl } =
      await import("./event-artifacts");
    expect(
      formatBurialPlace(
        "Maple Hill Cemetery, Hibbing, St. Louis County, Minnesota",
      ),
    ).toBe("Maple Hill Cemetery in Hibbing, Minnesota");
    expect(
      formatBurialPlace(
        "Concordia Cemetery (Sect 8, Ln B3, Lot 8), Glyndon, Clay County, Minnesota",
      ),
    ).toBe("Concordia Cemetery (Sect 8, Ln B3, Lot 8) in Glyndon, Minnesota");

    const momCite = classifyEventNote(
      "MOMS St. Louis County Marriage Certificate 37000085.",
    );
    expect(momCite.prose).toBeNull();
    expect(momCite.citations[0]).toContain("37000085");
    expect(resolveCitationUrl(momCite.citations[0], [])).toBe(
      "https://moms.mn.gov/Search",
    );
    expect(
      resolveCitationUrl(
        "Active duty service documented in U.S. VA BIRLS records",
        [],
      ),
    ).toBe("https://www.birls.org/#search");

    const doraPerson = mustGet("fs-dora-eugene-edwards-gx29-h73");
    const doraArts = archive.artifacts.filter((a) =>
      a.personIds.includes(doraPerson.id),
    );
    const used = new Set<string>();
    const doraMarriageArts = matchArtifactsForEvent(
      {
        id: "union-fs-dora-kathryn-edwards",
        eventType: "marriage",
        year: 1947,
        title: "Married Kathryn Pendley",
        spouseId: "fs-kathryn-ann-pendley-gx29-42n",
      },
      doraPerson,
      doraArts,
      used,
    );
    expect(
      doraMarriageArts.some(
        (a) => a.id === "art-kb-edwards-marriage-certificate-1947",
      ),
    ).toBe(true);
  });
});
