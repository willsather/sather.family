import blobManifest from "@/db/blob-manifest.json";

export interface DocumentHighlight {
  /** Normalized 0–100 percentages relative to the image box */
  x: number;
  y: number;
  w: number;
  h: number;
  label?: string;
}

export interface ArtifactEnhancement {
  fullPageUrl?: string;
  clipLabel?: string;
  fullPageLabel?: string;
  highlights?: DocumentHighlight[];
  fullPageHighlights?: DocumentHighlight[];
}

const BLOBS = blobManifest as Record<string, { url: string; pathname: string }>;
const fullPage = (id: string) => BLOBS[`fullpage:${id}`]?.url;

const ENHANCEMENTS: Record<string, ArtifactEnhancement> = {
  // === Naturalization & Ship manifests ===
  "art-doc-anthony-rutar-kroonland-1907": {
    highlights: [
      {
        x: 2,
        y: 28,
        w: 96,
        h: 5.5,
        label:
          "Line 2 [INS stamp 14-34307 4/7-38 505]: Anton Ruter (18, Slovenian, Golje [Golo]) → Eveleth, MN",
      },
    ],
  },
  "art-doc-anthony-rutar-declaration-1938": {
    highlights: [
      {
        x: 26,
        y: 31,
        w: 61,
        h: 3.5,
        label: "Race Slovenian · Born Gola, Yugoslavia, May 14, 1888",
      },
      {
        x: 26,
        y: 46.5,
        w: 62,
        h: 5.5,
        label:
          "Last residence Gola · Antwerp → NY March 5, 1907, 'Ruter, Anton', SS Kroonland",
      },
      {
        x: 27,
        y: 63.5,
        w: 22,
        h: 19,
        label: "Affixed portrait & signature of Anton Rutar (May 18, 1938)",
      },
    ],
  },
  // === Ship manifests & emigration protocols ===
  "art-doc-maracchini-moltke-1906": {
    highlights: [
      {
        x: 4,
        y: 68.5,
        w: 92,
        h: 4.5,
        label:
          "Line 19: Giuseppe Maracchini (28, Sassoferrato) → Wife Clara Neirotti, Box 434, Hibbing",
      },
    ],
  },
  "art-review-panichi-lagascogne-1909": {
    fullPageUrl: fullPage("art-review-panichi-lagascogne-1909"),
    clipLabel: "Manifest p. 1",
    fullPageLabel: "Manifest p. 2",
    highlights: [
      {
        x: 5,
        y: 69.5,
        w: 91,
        h: 7.5,
        label:
          "Lines 22–24: Arcangelo, Francesco & Alipio Panichi (17, Cagli — Father Pietro)",
      },
    ],
    fullPageHighlights: [
      {
        x: 5,
        y: 68.5,
        w: 90,
        h: 7.5,
        label:
          "Line 24: Destination Hibbing, joining Vincenzo (Box 415); ever in U.S. before: 'no'",
      },
    ],
  },
  "art-review-oosterhuis-noordam-arrival": {
    highlights: [
      {
        x: 5,
        y: 24.5,
        w: 90,
        h: 11,
        label:
          "Lines 2–5: Jakob, Hendrikje, Trientje (Katie, 10) & Dirkje Oosterhuis → Hospers, IA",
      },
    ],
  },
  "art-doc-sather-oslo-emigration-1869": {
    highlights: [
      {
        x: 9,
        y: 74,
        w: 85,
        h: 7,
        label:
          "#422: Kristian Johannesen Sæter (Agronom, 32) & Matea (24) — 40 Spd., S.S. Humber → Sparta",
      },
    ],
  },

  // === Censuses & population registers ===
  "art-review-siddle-1900-lamar": {
    highlights: [
      {
        x: 5,
        y: 55,
        w: 90,
        h: 22.5,
        label:
          "Dw. 326–328: Parents J. H. & Melissa Siddle, brother J. D., & newlyweds H. J. & Bessie Siddle",
      },
    ],
  },
  "art-review-delesky-1910-1930-mn": {
    highlights: [
      {
        x: 7,
        y: 31,
        w: 86,
        h: 12,
        label:
          "227 Oak St. (Fam. 88–89): Mike & Helena Delesky right above Joe & Wanda Kosky",
      },
    ],
  },
  "art-doc-jasper-huins-population-1871": {
    highlights: [
      {
        x: 2,
        y: 20,
        w: 82,
        h: 8.5,
        label:
          "House #7: Jacobus, Riemke, Jan & Meike Jasper — departed 1 Apr 1871 → N. Amerika",
      },
    ],
  },

  // === European parish & military rosters ===
  "art-review-boen-tveten-marriage-1868": {
    highlights: [
      {
        x: 4,
        y: 51,
        w: 88,
        h: 11.5,
        label:
          "D 4 (June 7, 1868): Peder Olsen Bøen (25½) × Gro Johnsdatter Tveten (19)",
      },
    ],
  },
  "art-review-gro-tveten-baptism-1849": {
    highlights: [
      {
        x: 4,
        y: 23,
        w: 88,
        h: 6,
        label:
          "D 9 (Feb 17 / Mar 18, 1849): Gro — parents John Nielsen & Aaste Gunufsdtr Tveten",
      },
    ],
  },
  "art-doc-juve-1850-double-wedding": {
    highlights: [
      {
        x: 2,
        y: 25,
        w: 94,
        h: 16,
        label:
          "Feb 12, 1850 Double Wedding: #2 Olaf Johnsen Juve × Gunhild Kragenæs & #3 brother Gjermund",
      },
    ],
  },
  "art-review-neirotti-bretto-marriage-1871": {
    highlights: [
      {
        x: 52,
        y: 12,
        w: 41,
        h: 68,
        label:
          "Act 3 (Feb 5, 1871): Giuseppe Neirotti (fu Francesco del fu Giovanni & Teresa Malacarne) × Maria Bretto",
      },
    ],
  },
  "art-mil-walter-sparks-1782-militia": {
    highlights: [
      {
        x: 7,
        y: 77.5,
        w: 32,
        h: 3.5,
        label:
          "1st Class: Walter Sparks (Aug 6, 1782, Capt. Joseph Beckett's Co.)",
      },
    ],
  },
  "art-mil-bateman-sparks-1901-roster": {
    highlights: [
      {
        x: 6,
        y: 20,
        w: 88,
        h: 2.5,
        label: "Brother Isaac Sparks — Mar 4, 1865 – Oct 15, 1865",
      },
      {
        x: 6,
        y: 26,
        w: 88,
        h: 4.5,
        label:
          "Bateman R. Sparks — Mattoon, June 1, 1862 – June 1, 1865 (Co. A, 54th IL)",
      },
    ],
  },
  "art-review-heathfield-wisconsin-roster": {
    highlights: [
      {
        x: 5,
        y: 82.5,
        w: 88,
        h: 3,
        label:
          "Charles Heathfield — Spring Green, Feb 1, 1865 – Disch. Sept 9, 1865, disability",
      },
    ],
  },

  // === Newspaper clippings with full surrounding pages + exact article highlights ===
  "art-press-bohlken-james-boys-1931": {
    fullPageUrl: fullPage("art-press-bohlken-james-boys-1931"),
    fullPageHighlights: [
      {
        x: 86,
        y: 8,
        w: 13,
        h: 52,
        label:
          "Col. 8: 'THOUGHT JAMES BOYS OFFICERS' — Siefke Bohlken Obituary",
      },
    ],
  },
  "art-press-maria-luschen-1926": {
    fullPageUrl: fullPage("art-press-maria-luschen-1926"),
    fullPageHighlights: [
      {
        x: 82,
        y: 17,
        w: 13,
        h: 64,
        label:
          "Col. 7: 'MRS. LUSCHEN IS CALLED' — Maria Louise (Bohlken) Luschen",
      },
    ],
  },
  "art-press-gerhard-luschen-1938": {
    fullPageUrl: fullPage("art-press-gerhard-luschen-1938"),
    fullPageHighlights: [
      {
        x: 77,
        y: 82,
        w: 14,
        h: 16,
        label: "Col. 7: 'Gert Luschen Passes Away'",
      },
    ],
  },
  "art-press-slagter-wedding-1922": {
    fullPageUrl: fullPage("art-press-slagter-wedding-1922"),
    fullPageHighlights: [
      {
        x: 1,
        y: 25,
        w: 16,
        h: 11,
        label: "Col. 1: Oosterhuis–Slagter Wedding Notice (Jan 24, 1922)",
      },
    ],
  },
  "art-press-jacobus-jasper-1896": {
    fullPageUrl: fullPage("art-press-jacobus-jasper-1896"),
    fullPageHighlights: [
      {
        x: 29,
        y: 74,
        w: 13,
        h: 20,
        label: "Col. 3: 'A Pioneer's Sudden Death' — J. J. Jasper Obituary",
      },
      {
        x: 67,
        y: 76,
        w: 30,
        h: 21,
        label:
          "Ad for G. L. Van de Steeg's store — where Jacobus passed away outside",
      },
    ],
  },
  "art-press-lula-wester-1944": {
    fullPageUrl: fullPage("art-press-lula-wester-1944"),
    fullPageHighlights: [
      {
        x: 54,
        y: 50,
        w: 13,
        h: 20,
        label:
          "Col. 5: 'Mrs. Lula Elizabeth Wester Dies Thursday' (b. Shreveport, LA)",
      },
    ],
  },
  "art-press-robert-wester-1957": {
    fullPageUrl: fullPage("art-press-robert-wester-1957"),
    fullPageHighlights: [
      {
        x: 77,
        y: 60,
        w: 13,
        h: 17,
        label: "Col. 7: 'R. C. Wester Funeral Held'",
      },
    ],
  },
  "art-press-billie-sparks-1959": {
    fullPageUrl: fullPage("art-press-billie-sparks-1959"),
    fullPageHighlights: [
      {
        x: 35,
        y: 57,
        w: 13,
        h: 9,
        label:
          "Col. 3: Funeral of Mrs. Sherman Sparks at Hillcrest Mausoleum, Dallas",
      },
    ],
  },
  "art-review-siddle-obituary": {
    fullPageUrl: fullPage("art-review-siddle-obituary"),
    fullPageHighlights: [
      {
        x: 18,
        y: 15,
        w: 12,
        h: 21,
        label:
          "Col. 2: 'Mrs. Carrie Thomas' — naming parents Henry Joshua & Bessie Siddle",
      },
    ],
  },
};

export function getArtifactEnhancement(
  artifactId: string,
): ArtifactEnhancement | undefined {
  return ENHANCEMENTS[artifactId];
}
