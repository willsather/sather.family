import type { NewPersonRow } from "../schema";
import type { SeedArtifact, SeedSource } from "./artifacts";
import type { SeedParentChild, SeedUnion } from "./relations";

export const WAVE3_PEOPLE: NewPersonRow[] = [
  // Gen 8 — Established parents of Hendrik Visser (Heerjansdam Marriage #10, Apr 30, 1862)
  {
    id: "isaak-visser-sr-heerjansdam",
    firstName: "Isaäk",
    lastName: "Visser",
    sex: "Male",
    isLiving: false,
    birthPlace: "Zuid-Holland, Netherlands",
    birthCountry: "NL",
    birthLat: 51.835,
    birthLng: 4.565,
    story:
      "Living along the fertile river polders of Zuid-Holland south of Rotterdam, Isaäk Visser married Anna Hemmes and fathered Hendrik Visser, whose April 30, 1862 civil wedding to Hendrika van Vuren in Heerjansdam preserves both parents' names. His own biblical given name lived on through his grandson Isaac ('Izaäk') Visser, who carried the family name from Barendrecht to Lyon County, Iowa in 1893.",
    notes:
      "Established father of Hendrik Visser (Heerjansdam civil marriage #10, April 30, 1862, OpenArchieven rad:898FA473).",
    confidence: "verified",
    familySide: "koopman",
  },
  {
    id: "anna-hemmes-visser",
    firstName: "Anna",
    lastName: "Visser",
    maidenName: "Hemmes",
    sex: "Female",
    isLiving: false,
    birthPlace: "Zuid-Holland, Netherlands",
    birthCountry: "NL",
    birthLat: 51.835,
    birthLng: 4.565,
    story:
      "Anna Hemmes married Isaäk Visser in the river-island district of Zuid-Holland and raised their son Hendrik Visser near Heerjansdam and Barendrecht. Named on Hendrik's April 30, 1862 Heerjansdam marriage act, she was the paternal grandmother of Iowa immigrant Isaac Visser and great-grandmother of Henrietta (Visser) Jasper.",
    notes:
      "Established mother of Hendrik Visser (Heerjansdam civil marriage #10, April 30, 1862, OpenArchieven rad:898FA473).",
    confidence: "verified",
    familySide: "koopman",
  },
  // Gen 8 — Established parents of Jan Hendriks Jasper & Caatje Jans van den Burg (Aengwirden Marriage #9, Aug 18, 1825)
  {
    id: "hendrik-alberts-jasper",
    firstName: "Hendrik",
    middleName: "Alberts",
    lastName: "Jasper",
    sex: "Male",
    isLiving: false,
    birthPlace: "Friesland, Netherlands",
    birthCountry: "NL",
    birthLat: 52.978,
    birthLng: 5.908,
    occupation: "Veenwerker (peat worker), Luinjeberd",
    story:
      "Working as a veenwerker (peat cutter and bog laborer) in the fen village of Luinjeberd in Aengwirden, Friesland, Hendrik Alberts Jasper dug the turf that heated nineteenth-century Dutch towns and canals. He and his wife Rinske Jans Haxe raised son Jan Hendriks Jasper (b. 1802), who married Caatje Jans van den Burg in Aengwirden on August 18, 1825 and founded the Jasper line that later farmed in Sioux and Pipestone Counties.",
    notes:
      "Established father of Jan Hendriks Jasper (Aengwirden civil marriage #9, Aug 18, 1825 & Berlikum 1849 death act).",
    confidence: "verified",
    familySide: "koopman",
  },
  {
    id: "rinske-jans-haxe-jasper",
    firstName: "Rinske",
    middleName: "Jans",
    lastName: "Jasper",
    maidenName: "Haxe",
    sex: "Female",
    isLiving: false,
    birthPlace: "Friesland, Netherlands",
    birthCountry: "NL",
    birthLat: 52.978,
    birthLng: 5.908,
    story:
      "Rinske Jans Haxe (also written Renske Jans Haksen in Frisian civil registers) married Luinjeberd peat worker Hendrik Alberts Jasper in the low-lying fenlands of Aengwirden, Friesland. She was the mother of Jan Hendriks Jasper—named on both his August 18, 1825 Aengwirden marriage act and his 1849 Berlikum death record—and great-great-grandmother of Minnesota farmer James Jasper.",
    notes:
      "Established mother of Jan Hendriks Jasper (Aengwirden civil marriage #9, Aug 18, 1825; spelled Renske Jans Haksen on 1849 death act).",
    confidence: "verified",
    familySide: "koopman",
  },
  {
    id: "jan-berends-van-den-burg",
    firstName: "Jan",
    middleName: "Berends",
    lastName: "van den Burg",
    sex: "Male",
    isLiving: false,
    birthPlace: "Friesland, Netherlands",
    birthCountry: "NL",
    birthLat: 53.244,
    birthLng: 5.654,
    deathYear: 1815,
    deathDateText: "1815",
    deathPlace: "Berlikum, Menaldumadeel, Friesland, Netherlands",
    deathCountry: "NL",
    story:
      "Jan Berends van den Burg lived in northwestern Friesland between Leeuwarden and the market village of Berlikum in Menaldumadeel, where he and his wife Dieuwke Ymes van Schepen welcomed daughter Caatje around 1806. Widowed when Dieuwke died in Leeuwarden in July 1810, Jan passed away himself in Berlikum in 1815—leaving young Caatje orphaned a decade before her 1825 marriage to Jan Hendriks Jasper.",
    notes:
      "Established father of Caatje Jans van den Burg (Aengwirden civil marriage #9, Aug 18, 1825 & 1846 Berlikum death act).",
    confidence: "verified",
    familySide: "koopman",
  },
  {
    id: "dieuwke-ymes-van-schepen",
    firstName: "Dieuwke",
    middleName: "Ymes",
    lastName: "van den Burg",
    maidenName: "van Schepen",
    sex: "Female",
    isLiving: false,
    birthPlace: "Friesland, Netherlands",
    birthCountry: "NL",
    birthLat: 53.201,
    birthLng: 5.799,
    deathYear: 1810,
    deathMonth: 7,
    deathDay: 1,
    deathDateText: "July 1, 1810",
    deathPlace: "Leeuwarden, Friesland, Netherlands",
    deathCountry: "NL",
    story:
      "Born into the Frisian van Schepen family, Dieuwke Ymes married Jan Berends van den Burg and became the mother of Caatje Jans van den Burg (born c. 1806). Dieuwke passed away in Leeuwarden on July 1, 1810—just days before the Kingdom of Holland was annexed into Napoleon's empire—when her daughter Caatje was still a toddler.",
    notes:
      "Established mother of Caatje Jans van den Burg (Aengwirden civil marriage #9, Aug 18, 1825).",
    confidence: "verified",
    familySide: "koopman",
  },
  // Gen 8 — Established parents of Jacob Meikes Elsma & Tjamke Jacobs Hempenius (Baarderadeel Marriage #24, May 28, 1831)
  {
    id: "meike-jacobs-elsma",
    firstName: "Meike",
    middleName: "Jacobs",
    lastName: "Elsma",
    sex: "Male",
    isLiving: false,
    birthPlace: "Friesland, Netherlands",
    birthCountry: "NL",
    birthLat: 53.156,
    birthLng: 5.667,
    deathYear: 1828,
    deathMonth: 8,
    deathDay: 14,
    deathDateText: "August 14, 1828",
    deathPlace: "Huins, Baarderadeel, Friesland, Netherlands",
    deathCountry: "NL",
    story:
      "Son of mid-eighteenth-century Frisians Jacob Walters and Geertje Johannes, Meike Jacobs Elsma made his home in the small terp village of Huins in Baarderadeel, Friesland. He married Rimke Pieters de Vries and fathered Jacob Meikes Elsma (1802–1869), whose given name Meike later echoed across the Atlantic in Iowa immigrant Meike ('Mike') Jasper. Meike died at Huins on August 14, 1828.",
    notes:
      "Established father of Jacob Meikes Elsma (Baarderadeel marriage #24, May 28, 1831, which also names his parents Jacob Walters & Geertje Johannes).",
    confidence: "verified",
    familySide: "koopman",
  },
  {
    id: "rimke-pieters-elsma",
    firstName: "Rimke",
    middleName: "Pieters",
    lastName: "Elsma",
    maidenName: "de Vries",
    sex: "Female",
    isLiving: false,
    birthPlace: "Friesland, Netherlands",
    birthCountry: "NL",
    birthLat: 53.156,
    birthLng: 5.667,
    deathYear: 1818,
    deathMonth: 5,
    deathDay: 10,
    deathDateText: "May 10, 1818",
    deathPlace: "Huins, Baarderadeel, Friesland, Netherlands",
    deathCountry: "NL",
    story:
      "Daughter of Pieter Gijskes de Vries and Akke Geerds, Rimke Pieters married Meike Jacobs Elsma and lived in the green dairy pastures surrounding the mound village of Huins in Baarderadeel, Friesland. She was the mother of Jacob Meikes Elsma (1802–1869) and grandmother of Riemke Elsma Jasper, who carried her name forward. Rimke died in Huins on May 10, 1818.",
    notes:
      "Established mother of Jacob Meikes Elsma (Baarderadeel marriage #24, May 28, 1831, which also names her parents Pieter Gijskes de Vries & Akke Geerds).",
    confidence: "verified",
    familySide: "koopman",
  },
  {
    id: "jacob-sikkes-hempenius",
    firstName: "Jacob",
    middleName: "Sikkes",
    lastName: "Hempenius",
    sex: "Male",
    isLiving: false,
    birthPlace: "Friesland, Netherlands",
    birthCountry: "NL",
    birthLat: 53.226,
    birthLng: 5.722,
    deathYear: 1808,
    deathMonth: 9,
    deathDay: 16,
    deathDateText: "September 16, 1808",
    deathPlace: "Engelum, Menaldumadeel, Friesland, Netherlands",
    deathCountry: "NL",
    story:
      "Bearing the Latinized Frisian surname Hempenius, Jacob Sikkes married Hendrikje Jacobs and settled in the village of Engelum in Menaldumadeel, just northwest of Leeuwarden. Father of Tjamke Jacobs Hempenius (who later married Jacob Meikes Elsma in Baarderadeel in May 1831), Jacob passed away in Engelum on September 16, 1808.",
    notes:
      "Established father of Tjamke Jacobs Hempenius (Baarderadeel civil marriage #24, May 28, 1831).",
    confidence: "verified",
    familySide: "koopman",
  },
  {
    id: "hendrikje-jacobs-hempenius",
    firstName: "Hendrikje",
    middleName: "Jacobs",
    lastName: "Hempenius",
    sex: "Female",
    isLiving: false,
    birthPlace: "Friesland, Netherlands",
    birthCountry: "NL",
    birthLat: 52.98,
    birthLng: 5.443,
    story:
      "Wife of Jacob Sikkes Hempenius of Engelum in Menaldumadeel, Hendrikje Jacobs was widowed in September 1808 and later made her home in the historic Zuiderzee port town of Workum in southwestern Friesland. More than two decades after her husband's death, she traveled to Baarderadeel to attend the May 28, 1831 civil wedding of her daughter Tjamke Jacobs Hempenius to Jacob Meikes Elsma.",
    notes:
      "Established mother of Tjamke Jacobs Hempenius (present at daughter's May 28, 1831 marriage, residing at Workum).",
    confidence: "verified",
    familySide: "koopman",
  },
];

export const WAVE3_PARENT_CHILD: SeedParentChild[] = [
  {
    parentId: "isaak-visser-sr-heerjansdam",
    childId: "hendrik-visser",
    relationshipType: "biological",
    confidence: "verified",
  },
  {
    parentId: "anna-hemmes-visser",
    childId: "hendrik-visser",
    relationshipType: "biological",
    confidence: "verified",
  },
  {
    parentId: "hendrik-alberts-jasper",
    childId: "fs-jan-hendrik-jasper-9v32-my9",
    relationshipType: "biological",
    confidence: "verified",
  },
  {
    parentId: "rinske-jans-haxe-jasper",
    childId: "fs-jan-hendrik-jasper-9v32-my9",
    relationshipType: "biological",
    confidence: "verified",
  },
  {
    parentId: "jan-berends-van-den-burg",
    childId: "fs-kaatje-jans-van-den-burg-9v32-myq",
    relationshipType: "biological",
    confidence: "verified",
  },
  {
    parentId: "dieuwke-ymes-van-schepen",
    childId: "fs-kaatje-jans-van-den-burg-9v32-myq",
    relationshipType: "biological",
    confidence: "verified",
  },
  {
    parentId: "meike-jacobs-elsma",
    childId: "fs-jacob-meikes-myke-elsma-gmt9-dhk",
    relationshipType: "biological",
    confidence: "verified",
  },
  {
    parentId: "rimke-pieters-elsma",
    childId: "fs-jacob-meikes-myke-elsma-gmt9-dhk",
    relationshipType: "biological",
    confidence: "verified",
  },
  {
    parentId: "jacob-sikkes-hempenius",
    childId: "fs-tjamke-jacobs-hempenius-gmtm-1z9",
    relationshipType: "biological",
    confidence: "verified",
  },
  {
    parentId: "hendrikje-jacobs-hempenius",
    childId: "fs-tjamke-jacobs-hempenius-gmtm-1z9",
    relationshipType: "biological",
    confidence: "verified",
  },
];

export const WAVE3_UNIONS: SeedUnion[] = [
  {
    id: "union-isaak-visser-anna-hemmes",
    person1Id: "isaak-visser-sr-heerjansdam",
    person2Id: "anna-hemmes-visser",
    status: "married",
    confidence: "verified",
  },
  {
    id: "union-hendrik-jasper-rinske-haxe",
    person1Id: "hendrik-alberts-jasper",
    person2Id: "rinske-jans-haxe-jasper",
    status: "married",
    confidence: "verified",
  },
  {
    id: "union-jan-vandenburg-dieuwke-vanschepen",
    person1Id: "jan-berends-van-den-burg",
    person2Id: "dieuwke-ymes-van-schepen",
    status: "married",
    confidence: "verified",
  },
  {
    id: "union-meike-elsma-rimke-pieters",
    person1Id: "meike-jacobs-elsma",
    person2Id: "rimke-pieters-elsma",
    status: "married",
    confidence: "verified",
  },
  {
    id: "union-jacob-hempenius-hendrikje-jacobs",
    person1Id: "jacob-sikkes-hempenius",
    person2Id: "hendrikje-jacobs-hempenius",
    status: "married",
    confidence: "verified",
  },
];

export const WAVE3_ARTIFACTS: SeedArtifact[] = [
  // === 7 NARA 1950 U.S. Census High-Resolution IIIF Original Scans ===
  {
    id: "art-c1950-sather-carl-keene",
    title:
      "1950 U.S. Census — Carl & Bernice Sather Household (Keene Twp, Farm #49)",
    description:
      "Original two-sheet NARA 1950 census schedule (ED 14-28, Sheets 6–7) enumerating Carl J. (49, $3,500 farm income, married 20 yrs), Bernice (42), Marilyn, Erling, Sylvia, Allen H. (8), Corriene, and Ronald Sather.",
    artifactType: "census",
    mimeType: "image/jpeg",
    year: 1950,
    dateText: "May 22, 1950",
    place: "Keene Township, Clay County, Minnesota",
    repository: "NARA 1950 U.S. Census (ED 14-28, Sheets 6–7)",
    transcription:
      "Farm #49: Carl J. Sather (49, Farmer, 60 hrs/wk, $3,500 1949 farm net income, married 20 yrs), Bernice (42, Farm Helper, 28 hrs), Marilyn (17), Erling M. (15), Sylvia C. (13), Allen H. (8), Corriene M. (3), Ronald D. (1).",
    sourceUrl:
      "https://1950census.archives.gov/iiif/2/1950census%2F43290879-Minnesota%2F43290879-Minnesota-111180%2F43290879-Minnesota-111180-0007.jpg/full/2400,/0/default.jpg",
    personIds: ["carl-sather", "bernice-sather", "allen-sather"],
  },
  {
    id: "art-c1950-juve-gordon-kragnes",
    title:
      "1950 U.S. Census — Gordon & Mildred Juve Household (Kragnes Twp, Farm #50)",
    description:
      "Original NARA 1950 census schedule (ED 14-29, Sheet 8) showing Gordon Juve (35, serving 77 hrs on Clay County District Court jury duty), Mildred (31), Genelle (8, 3rd grade), and Diane (6) next door to 81-year-old Edward Kassenborg.",
    artifactType: "census",
    mimeType: "image/jpeg",
    year: 1950,
    dateText: "April 21, 1950",
    place: "Kragnes Township, Clay County, Minnesota",
    repository: "NARA 1950 U.S. Census (ED 14-29, Sheet 8, Lines 8–11)",
    transcription:
      "Farm #50: Gordon Juve (35, Juror — Court, 77 hrs), Mildred (31), Genelle (8, Sample Line 10: 3rd grade), Diane (6).",
    sourceUrl:
      "https://1950census.archives.gov/iiif/2/1950census%2F43290879-Minnesota%2F43290879-Minnesota-111181%2F43290879-Minnesota-111181-0009.jpg/full/2400,/0/default.jpg",
    personIds: ["gordon-juve", "mildred-juve", "genelle-sather"],
  },
  {
    id: "art-c1950-juve-alden-fargo",
    title: "1950 U.S. Census — Alden O. & Edna E. (Boen) Juve (Fargo, ND)",
    description:
      "Original NARA 1950 census schedule (ED 9-70, Sheet 22, Lines 14–15) capturing retired Century Farm pioneers Alden O. Juve (67) and Edna E. Juve (60) at 301 Third Ave in Fargo, North Dakota.",
    artifactType: "census",
    mimeType: "image/jpeg",
    year: 1950,
    dateText: "May 9, 1950",
    place: "Fargo, Cass County, North Dakota",
    repository: "NARA 1950 U.S. Census (ED 9-70, Sheet 22, Lines 14–15)",
    transcription:
      "301 Third Ave, Fargo: Alden O. Juve (67, MN, retired), Edna E. Juve (60, MN).",
    sourceUrl:
      "https://1950census.archives.gov/iiif/2/1950census%2F43290879-North_Dakota%2F43290879-North_Dakota-066771%2F43290879-North_Dakota-066771-0023.jpg/full/2400,/0/default.jpg",
    personIds: ["alden-oberlin-juve", "edna-elenora-juve"],
  },
  {
    id: "art-c1950-morken-martin-moorhead",
    title:
      "1950 U.S. Census — Martin A. & Emma (Bergseng) Morken (Moorhead, MN)",
    description:
      "Original NARA 1950 census schedule (ED 14-42, Sheet 16, Lines 26–28) at 225 14th St N, Moorhead: Martin A. Morken (64, College Janitor, $1,900 wages, Sample Line 26: WWI Veteran = Yes), Emma (63, b. WI), and son Sidney T. (36, Railroad Loader).",
    artifactType: "census",
    mimeType: "image/jpeg",
    year: 1950,
    dateText: "April 6, 1950",
    place: "Moorhead, Clay County, Minnesota",
    repository: "NARA 1950 U.S. Census (ED 14-42, Sheet 16, Lines 26–28)",
    transcription:
      "225 14th St No: Martin A. Morken (64, MN, Janitor — College, 50 hrs, $1,900, Father Norway, WWI Vet = Yes), Emma (63, WI), Sidney T. (36, MN, Loader — Railroad).",
    sourceUrl:
      "https://1950census.archives.gov/iiif/2/1950census%2F43290879-Minnesota%2F43290879-Minnesota-111194%2F43290879-Minnesota-111194-0017.jpg/full/2400,/0/default.jpg",
    personIds: ["martin-adolf-morken", "emma-morken"],
  },
  {
    id: "art-c1950-koopman-pipestone",
    title:
      "1950 U.S. Census — William Henry & Margaret Koopman Household (Pipestone, MN)",
    description:
      "Original NARA 1950 census schedule (ED 59-20, Sheet 10, Lines 19–25) at 210 Seventh Ave SE, Pipestone: William (55, Filling Station Laborer), Margaret (51, Sample Line 20: Father Germany), Wayne (17), Lyle (15), Raymond (14), Ronnie (6), and Donnie (5, Kindergarten).",
    artifactType: "census",
    mimeType: "image/jpeg",
    year: 1950,
    dateText: "April 7, 1950",
    place: "Pipestone, Pipestone County, Minnesota",
    repository: "NARA 1950 U.S. Census (ED 59-20, Sheet 10, Lines 19–25)",
    transcription:
      "210 Seventh Ave SE: William Koopman (55, MN, Laborer — Filling Station, 54 hrs), Margaret (51, IA, Father Germany, Grade 8), Wayne (17), Lyle (15), Raymond (14), Ronnie (6), Donnie (5, Kindergarten).",
    sourceUrl:
      "https://1950census.archives.gov/iiif/2/1950census%2F43290879-Minnesota%2F43290879-Minnesota-166757%2F43290879-Minnesota-166757-0011.jpg/full/2400,/0/default.jpg",
    personIds: [
      "william-henry-koopman",
      "margaret-luschen-koopman",
      "ronald-gene-koopman",
    ],
  },
  {
    id: "art-c1950-panichi-alipio-hibbing",
    title:
      "1950 U.S. Census — Alipio & Rose Panichi Household (1833 8th Ave E, Hibbing)",
    description:
      "Original NARA 1950 census schedule (ED 69-109, Sheet 22, Lines 27–30) showing Alipio (56, Italy, naturalized), Rose (45, MN), Peter (22, Tavern Bartender), and Rose Ann (13, MN—corroborating her December 21, 1936 birth date).",
    artifactType: "census",
    mimeType: "image/jpeg",
    year: 1950,
    dateText: "April 13, 1950",
    place: "Hibbing, St. Louis County, Minnesota",
    repository: "NARA 1950 U.S. Census (ED 69-109, Sheet 22, Lines 27–30)",
    transcription:
      "1833 8th Ave E: Alipo Panichi (56, Italy, naturalized), Rose (45, MN), Peter (22, MN, Bartender — Tavern, 48 hrs), Rose Ann (13, MN).",
    sourceUrl:
      "https://1950census.archives.gov/iiif/2/1950census%2F43290879-Minnesota%2F43290879-Minnesota-009663%2F43290879-Minnesota-009663-0023.jpg/full/2400,/0/default.jpg",
    personIds: [
      "alipio-panichi",
      "rose-panichi",
      "peter-vincent-panichi",
      "roseann-panichi-rutar",
    ],
  },
  {
    id: "art-c1950-panichi-joe-stuntz",
    title: "1950 U.S. Census — Joe P. & Mary Ann Panichi (Stuntz Twp, Hwy 169)",
    description:
      "Original NARA 1950 census schedule (ED 69-173, Sheet 74, Lines 10–12) for Roseann's brother Joe P. Panichi (27, born New Mexico, WWII Veteran, Bartender $3,000/yr), Mary Ann (30, Waitress), and Joe Jr. (2).",
    artifactType: "census",
    mimeType: "image/jpeg",
    year: 1950,
    dateText: "May 4, 1950",
    place: "Stuntz Township, St. Louis County, Minnesota",
    repository: "NARA 1950 U.S. Census (ED 69-173, Sheet 74, Lines 10–12)",
    transcription:
      "Highway 169 Farm: Joe P. Panichi (27, NM, Bartender — tavern, 60 hrs, $3,000 wages, WWII Vet = Yes), Mary Ann (30, NE, Waitress — tavern), Joe Jr. (2, MN).",
    sourceUrl:
      "https://1950census.archives.gov/iiif/2/1950census%2F43290879-Minnesota%2F43290879-Minnesota-159179%2F43290879-Minnesota-159179-0042.jpg/full/2400,/0/default.jpg",
    personIds: ["alipio-panichi", "rose-panichi", "roseann-panichi-rutar"],
  },

  // === 5 Frisian Original Civil Acts (1823–1863, de Vries / Wiersma / Jasper / Elsma) ===
  {
    id: "art-nl-1863-sybe-devries-akke-wiersma-marr",
    title:
      "Sybe Hiddes de Vries & Akke Klazes Wiersma — 1863 Franekeradeel Marriage & 1834 Birth",
    description:
      "Original Frisian civil marriage act #20 (May 16, 1863, Franekeradeel) & companion Oct 13, 1834 Schraard birth scan establishing Antje ('Anna') de Vries's parents and all four grandparents.",
    artifactType: "marriage_record",
    mimeType: "image/jpeg",
    year: 1863,
    dateText: "May 16, 1863 (birth Oct 13, 1834)",
    place: "Franekeradeel / Schraard, Friesland, Netherlands",
    repository: "AlleFriezen / Tresoar (OpenArchieven frl:aeef80f9)",
    transcription:
      "Franekeradeel Marriage #20 (16 May 1863): Sybe Hiddes de Vries (28, boerenknecht, b. Schraard, s/o Hidde Jacobs de Vries & Antje Sybes Jorna) × Akke Klazes Wiersma (25, b. Achlum, d/o Klaas Aukes Wiersma & Klaaske Douwes Westra).",
    sourceUrl:
      "https://www.openarchieven.nl/frl:aeef80f9-f7d7-d453-6520-f775262596e4/en",
    personIds: [
      "fs-antje-anna-de-vries-llmh-7jy",
      "fs-sybe-hiddes-de-vries-k42g-rch",
      "fs-akke-klazes-wiersma-kn7h-mbr",
      "fs-hidde-jacobs-de-vries-lhz8-t5v",
      "fs-antje-sybes-jorna-gvqx-bv8",
      "fs-klaas-aukes-wiersma-2wvc-8lc",
      "fs-klaaske-douwes-westra-l8qk-3ms",
    ],
  },
  {
    id: "art-nl-1829-hidde-devries-antje-jorna-marr",
    title:
      "Hidde Jacobs de Vries & Antje Sybes Jorna — 1829 Wonseradeel Marriage Act",
    description:
      "Original Frisian civil marriage act #11 (April 11, 1829, Wonseradeel) naming 1700s parents Jacob Hiddes de Vries & Baukjen Yebs (Schettens) and Sybe Tjeerds Jorna (d. Mar 23, 1829, Jelsum) & Tjetje Tjeerds.",
    artifactType: "marriage_record",
    mimeType: "image/jpeg",
    year: 1829,
    dateText: "April 11, 1829",
    place: "Wonseradeel, Friesland, Netherlands",
    repository: "AlleFriezen / Tresoar (OpenArchieven frl:98361bcf)",
    sourceUrl:
      "https://www.openarchieven.nl/frl:98361bcf-0d6b-f7b4-a7f7-e904b6211811/en",
    personIds: [
      "fs-hidde-jacobs-de-vries-lhz8-t5v",
      "fs-antje-sybes-jorna-gvqx-bv8",
    ],
  },
  {
    id: "art-nl-1823-klaas-wiersma-klaaske-westra-marr",
    title:
      "Klaas Aukes Wiersma & Klaaske Douwes Westra — 1823 Franekeradeel Marriage Act",
    description:
      "Original Frisian civil marriage act #17 (June 15, 1823, Franekeradeel) naming 1700s Achlum carpenter Auke Klaazes Wiersma & Grietje Tjeerds and farmer Douwe Klaazes Westra & Grietje Sikkes.",
    artifactType: "marriage_record",
    mimeType: "image/jpeg",
    year: 1823,
    dateText: "June 15, 1823",
    place: "Achlum, Franekeradeel, Friesland, Netherlands",
    repository: "AlleFriezen / Tresoar (OpenArchieven frl:fdb791e9)",
    sourceUrl:
      "https://www.openarchieven.nl/frl:fdb791e9-4975-dfcf-30c9-5fb9c3026270/en",
    personIds: [
      "fs-klaas-aukes-wiersma-2wvc-8lc",
      "fs-klaaske-douwes-westra-l8qk-3ms",
    ],
  },
  {
    id: "art-nl-1825-jan-jasper-kaatje-vandenburg-marr",
    title:
      "Jan Hendriks Jasper & Caatje Jans van den Burg — 1825 Marriage & 1846 Berlikum Barge Death",
    description:
      "Original Aengwirden marriage act #9 (Aug 18, 1825) establishing Jacobus Jans Jasper's grandparents, paired with Caatje's Feb 5, 1846 death act recording she died at age 39 'in een schip te Berlikum' (aboard a barge).",
    artifactType: "marriage_record",
    mimeType: "image/jpeg",
    year: 1825,
    dateText: "August 18, 1825 & February 5, 1846",
    place: "Aengwirden & Berlikum, Friesland, Netherlands",
    repository: "AlleFriezen / Tresoar (OpenArchieven frl:858e7a90 & ef98d624)",
    sourceUrl:
      "https://www.openarchieven.nl/frl:858e7a90-3840-a55f-2785-58799d9dff67/en",
    personIds: [
      "fs-jacobus-jans-jasper-ghwh-y2r",
      "fs-jan-hendrik-jasper-9v32-my9",
      "fs-kaatje-jans-van-den-burg-9v32-myq",
      "hendrik-alberts-jasper",
      "rinske-jans-haxe-jasper",
      "jan-berends-van-den-burg",
      "dieuwke-ymes-van-schepen",
    ],
  },
  {
    id: "art-nl-1831-jacob-elsma-tjamke-hempenius-marr",
    title:
      "Jacob Meikes Elsma & Tjamke Jacobs Hempenius — 1831 Marriage Naming 4 Mid-1700s Grandparents",
    description:
      "Original Baarderadeel civil marriage act #24 (May 28, 1831) proving Riemke Elsma's parents, their 1808–1828 deaths, and all four mid-1700s Elsma grandparents (Jacob Walters & Geertje Johannes; Pieter Gijskes de Vries & Akke Geerds).",
    artifactType: "marriage_record",
    mimeType: "image/jpeg",
    year: 1831,
    dateText: "May 28, 1831",
    place: "Baarderadeel, Friesland, Netherlands",
    repository: "AlleFriezen / Tresoar (OpenArchieven frl:8ceb0afc)",
    sourceUrl:
      "https://www.openarchieven.nl/frl:8ceb0afc-83eb-e3de-9835-127e515c90de/en",
    personIds: [
      "fs-riemke-jacobs-elsma-llml-njb",
      "fs-jacob-meikes-myke-elsma-gmt9-dhk",
      "fs-tjamke-jacobs-hempenius-gmtm-1z9",
      "meike-jacobs-elsma",
      "rimke-pieters-elsma",
      "jacob-sikkes-hempenius",
      "hendrikje-jacobs-hempenius",
    ],
  },

  // === 6 Norwegian Digitalarkivet Original Scans (Nannestad & Sunnmøre) ===
  {
    id: "art-no-1830-jens-augustinusen-bap",
    title:
      "Jens Christian Augustinusen (1830) & Anne Olsdatter (1829) — Nannestad Baptisms",
    description:
      "Original Nannestad parish KLOK baptism scans establishing Jens Christian's birth on July 11, 1830 (correcting June 11) to Augustinus Jensen Herberg & Anne Davidsdtr, and Anne's Aug 18, 1829 birth to Ole Gulbrandsen & Kari Gulbrandsdtr.",
    artifactType: "birth_record",
    mimeType: "image/jpeg",
    year: 1830,
    dateText: "August 18, 1829 & July 11, 1830",
    place: "Nannestad, Akershus, Norway",
    repository:
      "Digitalarkivet — Nannestad KLOK 1815–1839, pp. 157 & 160 (pd00000037074440)",
    sourceUrl: "https://www.digitalarkivet.no/en/view/255/pd00000037074440",
    personIds: [
      "fs-jens-kristian-augustinusen-lzj2-6xs",
      "fs-anne-olsdatter-lwvq-m1l",
      "fs-augustinus-jensen-kdb5-x63",
      "fs-anne-davidsdatter-khsr-4f4",
      "fs-ole-gulbrandsen-mdyw-ymk",
      "fs-kari-gulbrandsdatter-2wmg-4r2",
    ],
  },
  {
    id: "art-no-1853-jens-anne-nannestad-marr",
    title:
      "Jens Christian Augustinusen & Anne Olsdatter — 1853 Nannestad Marriage (& 1829 Parents)",
    description:
      "Original Nannestad MINI marriage entry (March 21, 1853) naming fathers Augustinus Jensen & Ole Gulbrandsen, paired with Anne's parents' Dec 28, 1829 Nannestad marriage scan.",
    artifactType: "marriage_record",
    mimeType: "image/jpeg",
    year: 1853,
    dateText: "March 21, 1853 (parents Dec 28, 1829)",
    place: "Nannestad, Akershus, Norway",
    repository: "Digitalarkivet — Nannestad MINI (pv00000004028993 & 08878979)",
    sourceUrl: "https://www.digitalarkivet.no/en/view/327/pv00000004028993",
    personIds: [
      "fs-jens-kristian-augustinusen-lzj2-6xs",
      "fs-anne-olsdatter-lwvq-m1l",
      "fs-ole-gulbrandsen-mdyw-ymk",
      "fs-kari-gulbrandsdatter-2wmg-4r2",
    ],
  },
  {
    id: "art-no-1883-oslo-emig-jens-angelo",
    title:
      "Jens & Anna Augustinusen — 1883 Oslo Emigration Protocol (S.S. Angelo → Lake Park, MN)",
    description:
      "Original Kristiania/Oslo Police Emigrant Protocol (p. 391, L.-No. 2120) proving Jens (51) and Anna Augustinusen (52) of Nannestad sailed April 20, 1883 aboard the Wilson Line steamship S.S. Angelo on prepaid tickets to Lake Park, Minnesota.",
    artifactType: "ship_manifest",
    mimeType: "image/jpeg",
    year: 1883,
    dateText: "April 19–20, 1883",
    place: "Kristiania (Oslo), Norway → Lake Park, Minnesota",
    repository:
      "Digitalarkivet — Oslo Politidistrikt Emigrantprotokoll (source/43617, p. 391)",
    sourceUrl: "https://www.digitalarkivet.no/en/view/557/pe00000000981438",
    personIds: [
      "fs-jens-kristian-augustinusen-lzj2-6xs",
      "fs-anne-olsdatter-lwvq-m1l",
    ],
  },
  {
    id: "art-no-1860-rasmus-ose-bap",
    title:
      "Rasmus Johannes Ose (1859) & Berthe Marie Velle (1852) — Sunnmøre Baptisms",
    description:
      "Original Volda/Ørsta MINI baptism (born Dec 27, 1859 to Anders Kolbensen & Berte Maria Davidsdtr Ose) paired with Berthe Marie's June 29, 1852 Hjørundfjord baptism (Lars Knudsen Velle & Oline Severine Larsdtr Hustadnæs).",
    artifactType: "birth_record",
    mimeType: "image/jpeg",
    year: 1860,
    dateText: "June 29, 1852 & December 27, 1859",
    place: "Ørsta & Hjørundfjord, Møre og Romsdal, Norway",
    repository:
      "Digitalarkivet — Volda/Ørsta & Hjørundfjord MINI (pd00000004134975 & 14411988)",
    sourceUrl: "https://www.digitalarkivet.no/en/view/255/pd00000004134975",
    personIds: [
      "fs-rasmus-johannes-ose-lvcw-zl3",
      "fs-berthe-marie-velle-lvcw-zyl",
      "fs-anders-colbensen-mx6h-knf",
      "fs-berte-maria-davidsdatter-mork-mx6w-265",
      "fs-lars-knudsen-khjr-qfl",
      "fs-oline-severine-larsdr-mx8j-zmr",
    ],
  },
  {
    id: "art-no-1881-rasmus-berthe-orsta-marr",
    title:
      "Rasmus Johannes Ose & Berthe Marie Velle — July 3, 1881 Ørsta Wedding",
    description:
      "Original Volda/Ørsta MINI marriage entry (p. 161, no. 7) uniting Rasmus Johannes Andersen Ose and Berte Marie Larsdtr Velle on express banns—just five days before boarding their emigration steamer in Bergen.",
    artifactType: "marriage_record",
    mimeType: "image/jpeg",
    year: 1881,
    dateText: "July 3, 1881",
    place: "Ørsta, Volda, Møre og Romsdal, Norway",
    repository:
      "Digitalarkivet — Volda/Ørsta MINI 1877–1889, p. 161 (pv00000000543457)",
    sourceUrl: "https://www.digitalarkivet.no/en/view/327/pv00000000543457",
    personIds: [
      "fs-rasmus-johannes-ose-lvcw-zl3",
      "fs-berthe-marie-velle-lvcw-zyl",
      "fs-anders-colbensen-mx6h-knf",
      "fs-lars-knudsen-khjr-qfl",
    ],
  },
  {
    id: "art-no-1881-bergen-emig-rasmus-ose",
    title:
      "Rasmus Ose & Berthe Velle — July 8, 1881 Bergen Emigration Protocol (State Line)",
    description:
      "Original Bergen Police Emigrant Protocol (f. 99, seq. 2555–2556) showing newlyweds Rasmus Andersen Ose (21, Volden) and Berthe Larsdatter (29, Hjørundfjord) departing July 8, 1881 via State Linie alongside Velle neighbors.",
    artifactType: "ship_manifest",
    mimeType: "image/jpeg",
    year: 1881,
    dateText: "July 8, 1881",
    place: "Bergen, Norway → America (Norman County, MN)",
    repository:
      "Digitalarkivet — Bergen Politidistrikt Emigrantprotokoll (source/43598, f. 99)",
    sourceUrl: "https://www.digitalarkivet.no/en/view/557/pe00000000665634",
    personIds: [
      "fs-rasmus-johannes-ose-lvcw-zl3",
      "fs-berthe-marie-velle-lvcw-zyl",
    ],
  },
];

export const WAVE3_SOURCES: SeedSource[] = [
  {
    id: "src-c1950-sather-carl",
    artifactId: "art-c1950-sather-carl-keene",
    title:
      "1950 U.S. Census — Clay Co., MN, ED 14-28, Sheets 6–7 (Carl Sather)",
    repository: "National Archives and Records Administration (NARA)",
    url: "https://1950census.archives.gov/",
    verified: true,
  },
  {
    id: "src-c1950-juve-gordon",
    artifactId: "art-c1950-juve-gordon-kragnes",
    title: "1950 U.S. Census — Clay Co., MN, ED 14-29, Sheet 8 (Gordon Juve)",
    repository: "National Archives and Records Administration (NARA)",
    url: "https://1950census.archives.gov/",
    verified: true,
  },
  {
    id: "src-c1950-koopman-wm",
    artifactId: "art-c1950-koopman-pipestone",
    title:
      "1950 U.S. Census — Pipestone Co., MN, ED 59-20, Sheet 10 (William Koopman)",
    repository: "National Archives and Records Administration (NARA)",
    url: "https://1950census.archives.gov/",
    verified: true,
  },
  {
    id: "src-c1950-panichi-alipio",
    artifactId: "art-c1950-panichi-alipio-hibbing",
    title:
      "1950 U.S. Census — St. Louis Co., MN, ED 69-109, Sheet 22 (Alipio Panichi)",
    repository: "National Archives and Records Administration (NARA)",
    url: "https://1950census.archives.gov/",
    verified: true,
  },
  {
    id: "src-nl-1863-devries-wiersma",
    artifactId: "art-nl-1863-sybe-devries-akke-wiersma-marr",
    title:
      "Franekeradeel Civil Marriage #20 (May 16, 1863) — Sybe de Vries & Akke Wiersma",
    repository: "AlleFriezen / Tresoar (OpenArchieven)",
    url: "https://www.openarchieven.nl/frl:aeef80f9-f7d7-d453-6520-f775262596e4/en",
    verified: true,
  },
  {
    id: "src-nl-1831-elsma-hempenius",
    artifactId: "art-nl-1831-jacob-elsma-tjamke-hempenius-marr",
    title:
      "Baarderadeel Civil Marriage #24 (May 28, 1831) — Jacob Elsma & Tjamke Hempenius",
    repository: "AlleFriezen / Tresoar (OpenArchieven)",
    url: "https://www.openarchieven.nl/frl:8ceb0afc-83eb-e3de-9835-127e515c90de/en",
    verified: true,
  },
  {
    id: "src-no-1883-oslo-jens",
    artifactId: "art-no-1883-oslo-emig-jens-angelo",
    title:
      "Oslo Police Emigrant Protocol (1883, p. 391) — Jens & Anna Augustinusen",
    repository: "Digitalarkivet (National Archives of Norway)",
    url: "https://www.digitalarkivet.no/en/view/557/pe00000000981438",
    verified: true,
  },
  {
    id: "src-no-1881-bergen-rasmus",
    artifactId: "art-no-1881-bergen-emig-rasmus-ose",
    title:
      "Bergen Police Emigrant Protocol (1881, f. 99) — Rasmus Ose & Berthe Velle",
    repository: "Digitalarkivet (National Archives of Norway)",
    url: "https://www.digitalarkivet.no/en/view/557/pe00000000665634",
    verified: true,
  },
];
