import blobManifest from "@/db/blob-manifest.json";

export interface ArtifactHighlight {
  /** Left offset as percentage (0–100) of the displayed image width */
  x: number;
  /** Top offset as percentage (0–100) of the displayed image height */
  y: number;
  /** Width as percentage (0–100) */
  w: number;
  /** Height as percentage (0–100) */
  h: number;
  /** Short descriptive caption for this highlighted region */
  label: string;
}

export interface ArtifactEnhancement {
  /** Highlight boxes for the primary (default) artifact scan */
  highlights?: ArtifactHighlight[];
  /** Optional full surrounding newspaper / archival page scan URL */
  fullPageUrl?: string;
  /** Highlight boxes on the full-page view showing where the family mention appears */
  fullPageHighlights?: ArtifactHighlight[];
  /** Label override for the default view button (defaults to "Clipped" or "Excerpt") */
  clipLabel?: string;
  /** Label override for the full-page view button (defaults to "Full page") */
  fullPageLabel?: string;
}

const manifest = blobManifest as Record<
  string,
  { url: string; pathname: string }
>;

const fullPage = (id: string) => manifest[`fullpage:${id}`]?.url;

/**
 * Grid-verified document highlight boxes and full-page toggles.
 * Every coordinate pair (x, y, w, h) was measured directly against a 5% overlay
 * grid on the live Vercel Blob image.
 */
const ARTIFACT_ENHANCEMENTS: Record<string, ArtifactEnhancement> = {
  // ── 1. U.S. Federal Censuses (1880–1950) ──────────────────────────────────
  "art-sparks-1950-census-rockwall": {
    highlights: [
      {
        x: 9.5,
        y: 47.4,
        w: 81.5,
        h: 6.5,
        label:
          "Lines 18–22: Dr. Sherman P. Sparks (41, Physician), Billie J. (23), James E. (17), Randal P. (2) & Robert D. (1)",
      },
    ],
  },
  "art-sparks-1950-census-urbana": {
    highlights: [
      {
        x: 7.5,
        y: 55.6,
        w: 85.0,
        h: 2.3,
        label:
          "Line 25 (205 E. Illinois): Nancy J. Sparks, Head, W, F, 74, Widowed, b. Illinois, Masseur",
      },
    ],
  },
  "doc-1950-census-rutar-hibbing": {
    highlights: [
      {
        x: 7.8,
        y: 61.0,
        w: 85.0,
        h: 4.5,
        label:
          "Lines 28–30: Tony Rutar (60, Yugoslavia, track gang), Wanda (58, Poland, cook) & Florence (23, waitress)",
      },
    ],
  },
  "art-fs-henry-koopman-1880-census": {
    highlights: [
      {
        x: 14.2,
        y: 58.2,
        w: 68.8,
        h: 1.8,
        label:
          "Line 24: Henry Koopman, W, M, age 18, Laborer, b. Wisconsin (parents b. Germany)",
      },
    ],
  },
  "art-fs-alipio-panichi-1940-census": {
    highlights: [
      {
        x: 8.2,
        y: 24.1,
        w: 85.5,
        h: 9.1,
        label:
          "Lines 3–8 (1833 8th Ave E): Alipio Panichi (45, Italy, Cocktail Lounge Proprietor), Rose (36), Joseph (16), Clara (13), Peter (12) & Rose Ann (3)",
      },
    ],
  },
  "art-fs-linda-edwards-1950-census": {
    highlights: [
      {
        x: 7.8,
        y: 55.4,
        w: 84.5,
        h: 5.9,
        label:
          "Lines 22–25 (909 Parkview): D. E. Edwards (22, Ohio, Warehouse Checker), Mrs. D. E. (22, TX), Danny (1) & Linda Ann (b. Oct)",
      },
    ],
  },
  "art-c1950-sather-carl-keene": {
    highlights: [
      {
        x: 8.2,
        y: 61.0,
        w: 85.5,
        h: 4.5,
        label:
          "Lines 28–30 (Farm #49): Carl J. Sather (49, Farmer), Bernice (42, Farm Helper) & Marilyn (17)",
      },
    ],
  },
  "art-c1950-juve-gordon-kragnes": {
    highlights: [
      {
        x: 7.5,
        y: 32.8,
        w: 85.0,
        h: 5.5,
        label:
          "Lines 8–11 (Farm #50): Gordon Juve (35), Mildred (31), Janelle (8) & Diane (6)",
      },
    ],
  },
  "art-c1950-juve-alden-fargo": {
    highlights: [
      {
        x: 8.2,
        y: 45.2,
        w: 85.0,
        h: 3.1,
        label:
          "Lines 14–15 (301 Third Ave): Alden O. Juve (67, b. MN) & Edna E. Juve (60, b. MN)",
      },
    ],
  },
  "art-c1950-morken-martin-moorhead": {
    highlights: [
      {
        x: 7.5,
        y: 61.2,
        w: 85.5,
        h: 4.5,
        label:
          "Lines 26–28 (205 1st Ave N): Martin A. Morken (64, College Janitor), Emma (63) & Sidney P. (36)",
      },
    ],
  },
  "art-c1950-koopman-pipestone": {
    highlights: [
      {
        x: 8.5,
        y: 48.6,
        w: 82.0,
        h: 9.6,
        label:
          "Lines 19–25 (210 6th Ave SE): William Koopman (55), Margaret (51), Wayne (17), Lyle (15), Raymond (14), Ronnie (6) & Donnie (5)",
      },
    ],
  },
  "art-c1950-panichi-alipio-hibbing": {
    highlights: [
      {
        x: 7.5,
        y: 61.6,
        w: 85.5,
        h: 5.8,
        label:
          "Lines 27–30 (1833 8th Ave E): Alipio Panichi (56, Italy, Tavern Bartender), Rose (45), Peter (22) & Rose Ann (13)",
      },
    ],
  },
  "art-c1950-panichi-joe-stuntz": {
    highlights: [
      {
        x: 7.5,
        y: 34.4,
        w: 86.0,
        h: 4.4,
        label:
          "Lines 10–12 (Hwy 169): Joe P. Panichi (27, b. New Mexico, Bartender), Mary Ann (30) & Joe Jr. (2)",
      },
    ],
  },
  "art-review-jasper-1950": {
    highlights: [
      {
        x: 8.0,
        y: 46.5,
        w: 84.5,
        h: 5.8,
        label:
          "Lines 15–18 (Farm #42): Donald R. Jasper (28, Farmer), Jeanette L. (25), Donna J. (6) & Audrey K. (3)",
      },
    ],
  },
  "art-review-siddle-1900-lamar": {
    highlights: [
      {
        x: 5.5,
        y: 61.9,
        w: 89.5,
        h: 17.5,
        label:
          "Lines 27–38: Three consecutive Siddle households — J. H. & Melissa, J. B. & Hannah, and H. J. & Bessie Siddle",
      },
    ],
  },
  "art-review-delesky-1910-1930-mn": {
    highlights: [
      {
        x: 7.0,
        y: 34.4,
        w: 85.5,
        h: 11.4,
        label:
          "Lines 60–67 (Families 88–89): Mike & Helena Delesky household directly above son-in-law Joe, Wanda & baby Annie",
      },
    ],
  },

  // ── 2. Ship Manifests, Emigration Protocols & Naturalization ──────────────
  "art-doc-sather-oslo-emigration-1869": {
    highlights: [
      {
        x: 7.0,
        y: 74.8,
        w: 87.0,
        h: 4.9,
        label:
          "Entry #422 (April 17, 1869): Kristian Johannesen Sæter (32) & Matea (24), Ringsaker → Sparta, WI",
      },
    ],
  },
  "art-no-1883-oslo-emig-jens-angelo": {
    highlights: [
      {
        x: 5.5,
        y: 65.0,
        w: 78.5,
        h: 4.5,
        label:
          "Entry #2120 (April 19–20, 1883): Jens Augustinusen (51) & Anna (52), Nannestad → Lake Park, MN aboard S.S. Angelo",
      },
    ],
  },
  "art-no-1881-bergen-emig-rasmus-ose": {
    highlights: [
      {
        x: 51.2,
        y: 15.8,
        w: 43.2,
        h: 6.4,
        label:
          "Entries #2555–2556 (State Line, July 8, 1881): Rasmus Andersen Ose (21, Volden) & wife Berthe Larsdatter (29)",
      },
    ],
  },
  "art-doc-jasper-huins-population-1871": {
    highlights: [
      {
        x: 2.0,
        y: 19.6,
        w: 78.5,
        h: 10.6,
        label:
          "Lines 1–4: Jacobus Jans Jasper, Riemke Jacobs Elsma & sons Jan & Meike — departed 16 Apr 1871 for 'N. Amerika'",
      },
    ],
  },
  "art-doc-bohlken-hermann-1868": {
    highlights: [
      {
        x: 5.0,
        y: 85.8,
        w: 86.0,
        h: 2.3,
        label:
          "Line 536: Gerhard Bohlken, age 22, Male, from Hannover → U.S.A. (S.S. Hermann)",
      },
    ],
  },
  "art-review-oosterhuis-noordam-arrival": {
    highlights: [
      {
        x: 4.5,
        y: 27.6,
        w: 89.0,
        h: 8.2,
        label:
          "Lines 2–5: Jacob Oosterhuis (39), wife Hendrikje (37), Trientje / Katie (10) & Fiekje — Stedum, Holland → Hospers, IA",
      },
    ],
  },
  "art-doc-anthony-rutar-kroonland-1907": {
    highlights: [
      {
        x: 5.0,
        y: 29.6,
        w: 91.0,
        h: 2.3,
        label:
          "Line 2: Anton Ruter (age 18, Goljo/Golo, Austria) → Eveleth, Minn. aboard S.S. Kroonland (Mar 5, 1907)",
      },
    ],
  },
  "art-fs-anton-rutar-ellis-1907": {
    highlights: [
      {
        x: 5.0,
        y: 29.6,
        w: 91.0,
        h: 2.3,
        label:
          "Line 2: Anton Ruter (age 18, Golo, Slovenia) → Eveleth, Minn. aboard S.S. Kroonland",
      },
    ],
  },
  "art-doc-anthony-rutar-declaration-1938": {
    highlights: [
      {
        x: 26.0,
        y: 30.8,
        w: 60.5,
        h: 3.4,
        label: "Race: Slovenian · Born in Gola, Yugoslavia on May 14, 1888",
      },
      {
        x: 26.0,
        y: 49.8,
        w: 60.5,
        h: 7.4,
        label:
          "Last foreign residence: Gola, Yugoslavia · Antwerp → New York on March 5, 1907 aboard SS Kroonland as 'Ruter, Anton'",
      },
      {
        x: 27.0,
        y: 63.8,
        w: 21.5,
        h: 23.0,
        label:
          "Authenticated 1938 portrait & original signature of Anton Rutar (Virginia, MN)",
      },
    ],
  },
  "art-doc-maracchini-moltke-1906": {
    highlights: [
      {
        x: 4.5,
        y: 66.2,
        w: 91.0,
        h: 2.6,
        label:
          "Line 19: Giuseppe Maracchini (28, Sassoferrato) returning to Hibbing, Minnesota (Box 416) aboard S.S. Moltke",
      },
    ],
  },
  "art-review-panichi-lagascogne-1909": {
    highlights: [
      {
        x: 4.5,
        y: 68.5,
        w: 91.0,
        h: 6.4,
        label:
          "Lines 22–24: Arcangelo, Francesco & Alipio Panichi (age 17, father Pietro in Cagli, Italy) → Hibbing, MN",
      },
    ],
    fullPageUrl: fullPage("art-review-panichi-lagascogne-1909"),
    clipLabel: "Page 1 (Names)",
    fullPageLabel: "Page 2 (Details)",
    fullPageHighlights: [
      {
        x: 7.5,
        y: 67.6,
        w: 87.5,
        h: 6.3,
        label:
          "Lines 22–24: Joining brother Vincenzo (Box 415, Hibbing, MN) · Birthplace: Cagli, Italy",
      },
    ],
  },

  // ── 3. Norwegian, Slovenian, Italian & Concordia Parish Registers ─────────
  "doc-ringsaker-marriage-1811": {
    highlights: [
      {
        x: 2.5,
        y: 69.5,
        w: 46.5,
        h: 4.5,
        label:
          "March 1811: Drag. Ole Pederss. Sætter & Pige Kirsti Monsd. Lier i Ringsaker (sponsors Even Svartungstad & Jørgen Herberg)",
      },
    ],
  },
  "art-doc-juve-1850-double-wedding": {
    highlights: [
      {
        x: 2.0,
        y: 24.8,
        w: 94.5,
        h: 16.4,
        label:
          "Entries #2 & #3 (Feb 12, 1850): Double wedding of brothers Olaf Johnsen Juve & Gunhild Olsd. Kragnes and Gjermund Johnsen Juve & Signe Olsd.",
      },
    ],
  },
  "art-review-boen-tveten-marriage-1868": {
    highlights: [
      {
        x: 3.5,
        y: 50.2,
        w: 89.0,
        h: 10.6,
        label:
          "Entry D. 4 (June 7, 1868): Peder Olsen Bøen (25½, father Ole Pedersen) & Gro Johnsdatter Tveten (19, father John Nilsen)",
      },
    ],
  },
  "art-review-gro-tveten-baptism-1849": {
    highlights: [
      {
        x: 3.5,
        y: 17.6,
        w: 88.5,
        h: 5.4,
        label:
          "Entry D. 9 (b. Feb 17 / bap. Mar 18, 1849): Gro — parents John Nielsen & Aaste Gunnufsdatter Tveten, Dal",
      },
    ],
  },
  "art-no-1830-jens-augustinusen-bap": {
    highlights: [
      {
        x: 2.5,
        y: 73.0,
        w: 46.0,
        h: 2.8,
        label:
          "Entry #784 (b. July 11 / bap. Aug 1, 1830): Jens Christian — Nannestad KLOK p. 160",
      },
    ],
  },
  "art-no-1853-jens-anne-nannestad-marr": {
    highlights: [
      {
        x: 7.0,
        y: 20.6,
        w: 63.0,
        h: 7.0,
        label:
          "Entry #4 (March 21, 1853): Jens Christian Augustinusen (23, father Augustinus Jensen) & Anne Olsdatter (21, father Ole Gulbrandsen)",
      },
    ],
  },
  "art-no-1860-rasmus-ose-bap": {
    highlights: [
      {
        x: 9.2,
        y: 67.2,
        w: 74.5,
        h: 5.5,
        label:
          "Entry #6 (b. Dec 27, 1859 / bap. Jan 8, 1860): Rasmus Johannes — parents Anders Kolbensen & Berte Maria Davidsd. Ose",
      },
    ],
  },
  "art-no-1881-rasmus-berthe-orsta-marr": {
    highlights: [
      {
        x: 6.2,
        y: 62.2,
        w: 73.5,
        h: 8.6,
        label:
          "Entry #7 (July 3, 1881): Rasmus Johannes Andersen Ose (b. 1859) & Berte Marie Larsdtr Velle (b. 1852)",
      },
    ],
  },
  "art-concordia-confirm-1898-book": {
    highlights: [
      {
        x: 2.0,
        y: 48.2,
        w: 77.5,
        h: 2.6,
        label:
          "Entry #20 (April 3, 1898): Alden Oberlin Juve — parents Joh. & Karine Juve — grade 'Meget god'",
      },
    ],
  },
  "art-concordia-confirm-1904-book": {
    highlights: [
      {
        x: 1.5,
        y: 28.4,
        w: 76.5,
        h: 2.4,
        label:
          "Entry #12 (Aug 21, 1904): Edna Elenora Boen (age 15) — parents Peder O. & Gro Boen, Moorhead, MN",
      },
    ],
  },
  "art-si-golo-1858-ursula-volek-baptism": {
    highlights: [
      {
        x: 7.0,
        y: 73.2,
        w: 86.5,
        h: 7.8,
        label:
          "Nov 7, 1858 (Ober Golo #6): Ursula — parents Valentin Volek (1/4 Hübler) & Maria Susman",
      },
    ],
  },
  "art-si-golo-1876-rutar-artristide-marriage": {
    highlights: [
      {
        x: 6.8,
        y: 25.8,
        w: 88.5,
        h: 14.5,
        label:
          "July 2, 1876: Anton Rutar (32, son of Rochus Rutar 'Rütter' & Johana Pirc) & Ursula Artristide (19)",
      },
    ],
  },
  "art-si-golo-1880-rutar-volek-marriage": {
    highlights: [
      {
        x: 6.0,
        y: 69.5,
        w: 88.0,
        h: 10.6,
        label:
          "Jan 21, 1880: Anton Rutar (35, widower, Dolnje Golo #1) & Ursula Volek (21, Gornje Golo #6, parents Valentin Volek & Maria Susman)",
      },
    ],
  },
  "art-review-neirotti-bretto-marriage-1871": {
    highlights: [
      {
        x: 52.2,
        y: 12.2,
        w: 40.5,
        h: 72.0,
        label:
          "Act N. 3 (Feb 5, 1871, Lingotto): Giuseppe Antonio Neirotti (28) & Maria Bretto (21) with parents & signatures",
      },
    ],
  },

  // ── 4. Military Rosters, Revolutionary War & Frontier Tax Lists ──────────
  "art-review-heathfield-wisconsin-roster": {
    highlights: [
      {
        x: 5.0,
        y: 84.1,
        w: 75.0,
        h: 1.5,
        label:
          "Heathfield, Charles · Westfield · Enlisted Feb. 1, 1865 · Discharged Sept. 9, 1865 (disability)",
      },
    ],
  },
  "art-mil-bateman-sparks-1901-roster": {
    highlights: [
      {
        x: 8.5,
        y: 18.2,
        w: 84.0,
        h: 1.5,
        label:
          "Sparkes, Isaac · Dement · Enlisted Mar. 4, 1865 · Mustered out Oct. 15, 1865",
      },
      {
        x: 8.5,
        y: 23.3,
        w: 84.0,
        h: 2.5,
        label:
          "Sparkes, Bateman R. · Mattoon · Enlisted June 1, 1862 · Mustered out June 1, 1865",
      },
    ],
  },
  "art-mil-walter-sparks-1782-militia": {
    highlights: [
      {
        x: 10.0,
        y: 77.6,
        w: 23.0,
        h: 2.2,
        label:
          "1st Class, Capt. Joseph Beckett's Company (Aug 6, 1782): Walter Sparks",
      },
    ],
  },
  "art-revwar-pa-tax-1773": {
    highlights: [
      {
        x: 12.2,
        y: 43.2,
        w: 78.2,
        h: 2.0,
        label: "1773 Rostraver Twp Taxables (p. 38): Richard Sparks — 4s 0d",
      },
    ],
  },
  "art-revwar-pa-rangers-1778-1783": {
    highlights: [
      {
        x: 15.5,
        y: 68.1,
        w: 23.5,
        h: 3.8,
        label:
          "PA Archives p. 224 (Capt. Thomas Moore's Co.): Benj. Sparks & Richard Sparks",
      },
    ],
    fullPageUrl: fullPage("art-revwar-pa-rangers-1778-1783"),
    clipLabel: "Page 224 (Roll 1)",
    fullPageLabel: "Page 322 (Roll 2)",
    fullPageHighlights: [
      {
        x: 56.5,
        y: 44.7,
        w: 22.0,
        h: 4.0,
        label:
          "PA Archives p. 322 (Thomas Moore's Company): Benj. Sparks & Rich'd Sparks",
      },
    ],
  },
  "art-revwar-pa-tax-1783": {
    highlights: [
      {
        x: 11.8,
        y: 62.9,
        w: 71.0,
        h: 5.5,
        label:
          "1783 Westmoreland County Return (p. 379): Benj'n Sparks (200 ac), Richard Sparks (170 ac) & Walter Sparks (150 ac)",
      },
    ],
  },
  "art-revwar-pa-tax-1786": {
    highlights: [
      {
        x: 6.5,
        y: 26.5,
        w: 77.0,
        h: 3.8,
        label:
          "1786 Westmoreland County Tax (p. 481): Benj'n Sparks (3s 4d) & Rich'd Sparks (4s 0d)",
      },
    ],
    fullPageUrl: fullPage("art-revwar-pa-tax-1786"),
    clipLabel: "1786 (p. 481)",
    fullPageLabel: "1791 (p. 663)",
    fullPageHighlights: [
      {
        x: 9.8,
        y: 50.9,
        w: 76.5,
        h: 3.7,
        label:
          "1791 Allegheny County Tax (p. 663): Richard Sparks (9s 1d) & Benjamin Sparks (4s 2d)",
      },
    ],
  },
  "art-revwar-heitman-col-richard-sparks": {
    highlights: [
      {
        x: 12.2,
        y: 54.0,
        w: 37.2,
        h: 7.4,
        label:
          "Sparks, Richard (Pa.): Capt. Levies of 1791 · Capt. 3rd Sublegion 1792 · Col. 2nd Inf. July 6, 1812 · died July 1, 1815",
      },
    ],
  },
  "art-revwar-waynes-legion-1792": {
    highlights: [
      {
        x: 14.5,
        y: 12.9,
        w: 75.5,
        h: 2.7,
        label:
          "Gen. Anthony Wayne's Sept 4, 1792 General Orders (p. 140): 'captains of riflemen, William Faulkner, Howell Lewis, Richard Sparks, and Uriah Springer'",
      },
    ],
  },
  "art-revwar-ky-randolph-grant-1788": {
    highlights: [
      {
        x: 20.0,
        y: 2.8,
        w: 79.0,
        h: 19.6,
        label:
          "Gov. Edmund Randolph Grant (May 23, 1788): 'Granted by the said Commonwealth unto Daniel Sparks' — 100 acres, Jefferson County, KY",
      },
    ],
    fullPageUrl: fullPage("art-revwar-ky-randolph-grant-1788"),
    clipLabel: "Page 1 (Grant)",
    fullPageLabel: "Page 2 (Signature)",
  },

  // ── 5. Historic Newspapers & Obituaries ──────────────────────────────────
  "art-press-bohlken-james-boys-1931": {
    fullPageUrl: fullPage("art-press-bohlken-james-boys-1931"),
    fullPageHighlights: [
      {
        x: 85.8,
        y: 8.2,
        w: 13.4,
        h: 50.0,
        label:
          "Col. 7: 'THOUGHT JAMES BOYS OFFICERS — Siefke Bohlken Had Many Thrilling Experiences Pioneering'",
      },
    ],
  },
  "art-press-maria-luschen-1926": {
    fullPageUrl: fullPage("art-press-maria-luschen-1926"),
    fullPageHighlights: [
      {
        x: 81.8,
        y: 17.3,
        w: 13.2,
        h: 4.5,
        label: "Col. 7 Deck Headline: 'MRS. LUSCHEN IS CALLED'",
      },
      {
        x: 81.8,
        y: 44.2,
        w: 13.2,
        h: 36.0,
        label:
          "Col. 7 Obituary: 'Mrs. Luschen Dies' — Mary Louise (Bohlken) Luschen",
      },
    ],
  },
  "art-press-gerhard-luschen-1938": {
    fullPageUrl: fullPage("art-press-gerhard-luschen-1938"),
    fullPageHighlights: [
      {
        x: 82.4,
        y: 82.0,
        w: 13.5,
        h: 15.2,
        label:
          "Col. 7: 'Gert Luschen Passes Away — Former Resident Here Dies At Home Near Pipestone'",
      },
    ],
  },
  "art-press-slagter-wedding-1922": {
    fullPageUrl: fullPage("art-press-slagter-wedding-1922"),
    fullPageHighlights: [
      {
        x: 2.0,
        y: 23.2,
        w: 13.8,
        h: 9.8,
        label:
          "Col. 1 (Weddings): 'Oosterhuis–Slagter' — Katie Oosterhuis & Andrew Slagter wedding notice",
      },
    ],
  },
  "art-press-jacobus-jasper-1896": {
    fullPageUrl: fullPage("art-press-jacobus-jasper-1896"),
    fullPageHighlights: [
      {
        x: 29.8,
        y: 12.2,
        w: 13.4,
        h: 19.5,
        label:
          "Col. 3: 'A Pioneer's Sudden Death — J. J. Jasper, a well-to-do farmer...'",
      },
    ],
  },
  "art-press-lula-wester-1944": {
    fullPageUrl: fullPage("art-press-lula-wester-1944"),
    fullPageHighlights: [
      {
        x: 55.4,
        y: 52.7,
        w: 12.6,
        h: 21.6,
        label:
          "Col. 5: 'Mrs. Lula Elizabeth Wester Dies Thursday' — naming surviving children incl. Robert Wester",
      },
    ],
  },
  "art-press-robert-wester-1957": {
    fullPageUrl: fullPage("art-press-robert-wester-1957"),
    fullPageHighlights: [
      {
        x: 80.8,
        y: 60.5,
        w: 12.2,
        h: 16.5,
        label:
          "Col. 7: 'R. C. Wester Funeral Held' — naming parents, Dallas residence & daughters Billie June Sparks and Betty Ruth Groff",
      },
    ],
  },
  "art-press-billie-sparks-1959": {
    fullPageUrl: fullPage("art-press-billie-sparks-1959"),
    fullPageHighlights: [
      {
        x: 33.0,
        y: 57.5,
        w: 11.4,
        h: 5.7,
        label:
          "Col. 3: Funeral notice of Mrs. Sherman Sparks at Hillcrest Mausoleum, Dallas (April 14, 1959)",
      },
    ],
  },
  "art-review-siddle-obituary": {
    fullPageUrl: fullPage("art-review-siddle-obituary"),
    fullPageHighlights: [
      {
        x: 18.5,
        y: 15.2,
        w: 11.5,
        h: 22.3,
        label:
          "Col. 2: 'Mrs. Carrie Thomas' — naming parents Henry Joshua & Bessie Siddle",
      },
    ],
  },
  "art-press-kassenborg-1898": {
    highlights: [
      {
        x: 10.8,
        y: 33.2,
        w: 55.2,
        h: 38.8,
        label:
          "'WHERE WRONG WAS DONE' — St. Paul Globe wheat-inspection affidavit citing A. G. Kassenborg (2,000 bu. Scotch Fife No. 1 hard)",
      },
    ],
  },
  "art-press-bernice-garden-1924": {
    highlights: [
      {
        x: 0.8,
        y: 36.2,
        w: 58.2,
        h: 63.0,
        label: "'SCHOOL NOTES — By Bernice Garden' (age 16, October 1924)",
      },
    ],
  },
  "art-press-panichi-tribute-1966": {
    highlights: [
      {
        x: 11.2,
        y: 45.6,
        w: 67.8,
        h: 14.8,
        label:
          "'ALIPIO PANICHI, one of Hibbing's best known and best liked sportsmen, died this week...'",
      },
    ],
  },
  "art-press-rutar-obit-1963": {
    highlights: [
      {
        x: 21.0,
        y: 53.4,
        w: 44.0,
        h: 11.6,
        label:
          "'Anthony Rutar, 74, Hibbing, died Thursday in Hibbing General Hospital.'",
      },
    ],
  },
  "art-press-torgrim-morken-1908": {
    highlights: [
      {
        x: 16.8,
        y: 30.8,
        w: 59.8,
        h: 45.4,
        label:
          "'Gammel Teledøl død.' — Torgrim O. Morken (b. Telemark 1846, emigrated 1867, first homesteader in Clay County, 1875)",
      },
    ],
  },
  "art-press-heathfield-1921": {
    highlights: [
      {
        x: 0.5,
        y: 82.0,
        w: 39.2,
        h: 17.5,
        label:
          "Bottom left: Charles Heathfield, Civil War veteran & Pipestone County pioneer death notice",
      },
    ],
  },

  // ── 6. Kathryn (Pendley) Edwards Family Memory Book & Notes ──────────────
  "art-kb-potts-lavender-affidavit-1932": {
    highlights: [
      {
        x: 19.5,
        y: 42.0,
        w: 72.5,
        h: 12.6,
        label:
          "Items 1–8: All 8 living Lavender siblings (1932) — Wence, Luticia ('Granny Lu'), P. L., Viola (Cox), J. B., and triplets Grover, Whit & Dena (Petty)",
      },
    ],
  },
  "art-kb-edwards-1946-preflight-roster": {
    highlights: [
      {
        x: 4.5,
        y: 40.3,
        w: 71.0,
        h: 2.0,
        label:
          "#43 Edwards, D. · Age 19 · 6' · 160 lbs · Pos: End · Rate: S1/c · Home: Marietta, Ohio",
      },
    ],
  },
  "art-kb-photo-ottumwa-football-team": {
    highlights: [
      {
        x: 62.6,
        y: 31.8,
        w: 4.4,
        h: 8.6,
        label: "Back row: #43 Dora Eugene ('Gene') Edwards (End, age 19)",
      },
    ],
  },
  "art-kb-notes-shiloh-cemetery-table": {
    highlights: [
      {
        x: 2.5,
        y: 12.2,
        w: 58.0,
        h: 11.0,
        label:
          "Pendley ancestors: Earnest N. (1900–1976), Milburn (1874–1948, Spanish-American War), Florence (1882–1958) & Lena Greenfield (1896–1984)",
      },
      {
        x: 3.5,
        y: 36.2,
        w: 40.0,
        h: 2.8,
        label: "Granny Lu: Luticia Greenfield — 11 Sep 1870 / 17 Oct 1973",
      },
      {
        x: 5.0,
        y: 67.4,
        w: 61.0,
        h: 5.4,
        label:
          "Lavender ancestors: J. C. Lavender (Mar 1833 / Aug 1921) & Mary (Mar 1847 / Jun 1911)",
      },
    ],
  },
  "art-walter-sparks-oath-1778": {
    highlights: [
      {
        x: 13.0,
        y: 84.0,
        w: 72.0,
        h: 5.0,
        label:
          "May 25, 1778: 'Elijah Hart and Walter Sparks came into Court and took the oath of Allegiance and Fidelity.'",
      },
    ],
  },
  "art-walter-sparks-beckett-1782": {
    highlights: [
      {
        x: 10.0,
        y: 77.2,
        w: 22.0,
        h: 2.8,
        label: "1 Class: Walter Sparks",
      },
      {
        x: 12.0,
        y: 86.2,
        w: 72.0,
        h: 5.0,
        label:
          "Signed August 6, 1782 by Capt. Joseph Beckett to Col. Edwd. Cook",
      },
    ],
  },
  "art-james-m-wester-cw-cards-1862": {
    highlights: [
      {
        x: 5.0,
        y: 11.0,
        w: 42.0,
        h: 8.5,
        label: "James M. Wester, Pvt., Co. F, 31 Reg't Mississippi Vols.",
      },
      {
        x: 5.0,
        y: 59.0,
        w: 42.0,
        h: 6.5,
        label: "Remarks: 'Died 15 Aug. Camp fever'",
      },
      {
        x: 53.0,
        y: 39.2,
        w: 43.0,
        h: 10.5,
        label:
          "Casualty Register: Deceased 15 Aug 1862, Green Well Springs, La., Camp fever",
      },
    ],
  },
  "art-c1930-panichi-alipio-hibbing": {
    highlights: [
      {
        x: 0.4,
        y: 13.8,
        w: 98.8,
        h: 14.0,
        label:
          "Family 73: Alipio (37, m. 34, WWI Vet), Rose C. (25, m. 21), Joseph P. (6, b. NM), Clara A. (3 9/12, MN), Peter J. (2 5/12, MN)",
      },
    ],
  },
};

export function getArtifactEnhancement(
  artifactId: string,
): ArtifactEnhancement | null {
  return ARTIFACT_ENHANCEMENTS[artifactId] ?? null;
}
