import type { SeedArtifact, SeedSource } from "./artifacts";

const fsImg = (ark: string) =>
  `https://www.familysearch.org/ark:/61903/3:1:${ark}`;

export const MILITARY_IMMIGRATION_ARTIFACTS: SeedArtifact[] = [
  {
    id: "art-doc-anthony-rutar-kroonland-1907",
    title:
      "Anton Rutar — 1907 S.S. Kroonland arrival manifest (Golo, Slovenia → Eveleth)",
    description:
      "Original Ellis Island arrival sheet (List 38, Sheet 43, Line 2) bearing the exact handwritten INS verification stamp '14-34307 4/7-38 505' linking directly to Anton Rutar's 1938 Virginia, MN Declaration of Intention.",
    artifactType: "ship_manifest",
    mimeType: "image/jpeg",
    year: 1907,
    dateText: "March 5, 1907 (sailed Antwerp Feb 23)",
    place: "Ellis Island, New York, United States",
    repository:
      "New York Passenger Arrival Lists, S.S. Kroonland, List 38, Sheet 43, Line 2 / FamilySearch",
    transcription:
      "Line 2 [stamp above: 14-34307 4/7-38 505]: Anton Ruter | 18 | M | S | lab | Read/Write: Yes/Yes | Nationality: Austria | Race: Slovenian | Last residence: Golje [Golo] | Destination: Eveleth, Minn. | Paid by self | $10 | Joining: acquaintance Franc Hoblaj [Šteblaj], Eveleth Minn B 528 | Height 5'5\", Lt complexion, Bl. hair, Br. eyes | Birthplace: [ditto Golpe = Golo]. Line 1 neighbor: Franz Komla from Škrilje (same parish, Župnija Golo).",
    analysis:
      "Established origin in Golo (Občina Ig, ~12 km south of Ljubljana, Slovenia), NOT Gola, Croatia. Confirmed by four converging proofs: Slovenian race, Line 1 neighbor from Škrilje (constituent village of Župnija Golo), Eveleth contact Šteblaj (core Golo surname), and 1917 draft card 'Libau' (= Laibach/Ljubljana).",
    sourceUrl: "https://www.familysearch.org/ark:/61903/3:1:3Q9M-C95S-Z3N3-K",
    personIds: ["anthony-rutar"],
  },
  {
    id: "art-doc-anthony-rutar-declaration-1938",
    title:
      "Anton Rutar — 1938 Declaration of Intention & Portrait (Virginia, MN #12094)",
    description:
      "Signed original U.S. Declaration of Intention (#12094, Certification #14-34307) establishing Anton Rutar's portrait, physical description, 'Gola, Yugoslavia' birthplace, wife Wanda, all 4 children, and exact March 5, 1907 S.S. Kroonland arrival.",
    artifactType: "document",
    mimeType: "image/jpeg",
    year: 1938,
    dateText: "May 18, 1938",
    place: "Virginia, St. Louis County, Minnesota",
    repository:
      "District Court of St. Louis County, Virginia, MN (Form 2202-L-A #12094) / FamilySearch Memory 203555649",
    transcription:
      "Anton Rutar, Rte. 1, Gheen, St. Louis County, Minnesota … Farming - WPA Laborer, aged 50 … 5 ft 9 in, 180 lbs, Light complexion, Gray eyes, Brown & Gray hair … race Slovenian; nationality Yugoslavian. Born in Gola, Yugoslavia, on May 14, 1888. Wife Wanda, married Nov 24, 1932 at Virginia, MN; born Poland Mar 6, 1891, entered NY 1907. Children: Margaret (June 6, 1930), Anthony (March 4, 1932), Walter (November 4, 1934), Dolores (September 29, 1937). Last foreign residence: Gola, Yugoslavia. Emigrated from Antwerp, Belgium … New York, N.Y. under name Ruter, Anton, March 5, 1907 on vessel SS Kroonland.",
    analysis:
      "Established primary proof linking Anthony Rutar directly to the March 5, 1907 S.S. Kroonland passenger 'Ruter, Anton' and resolving his sworn birthplace/last residence as Gola, Yugoslavia (exact modern parish under cross-check against Slovenian/Croatian records).",
    sourceUrl: "https://www.familysearch.org/memories/memory/203555649",
    personIds: [
      "anthony-rutar",
      "wanda-deleski-rutar",
      "walter-ferdinand-rutar",
    ],
  },
  // frisian farmhouse auction & population registers (donald roy jasper's dutch ancestors)
  {
    id: "art-doc-jasper-weerhaan-auction-1871",
    title:
      "Leeuwarder Courant (1871) — Auction of Jacobus Jasper's farmhouse 'de Weerhaan'",
    description:
      "Seven weeks before sailing to America, Jacobus Jans Jasper auctioned his Huins farmhouse 'de Weerhaan' (two rooms, stalls for 6 cows, and terp land) for fl. 1,481.",
    artifactType: "newspaper",
    mimeType: "text/plain",
    year: 1871,
    dateText: "January 27 & February 7, 1871",
    place: "Huins, Baarderadeel, Friesland, Netherlands",
    repository:
      "Leeuwarder Courant (Delpher) & AlleFriezen Notarial Act 00013 (Notary J. C. van Assen, Jorwerd)",
    transcription:
      "Verkooping te Huins … op Dingsdag den 7 Februarij 1871 … Eene hechte en sterke HUIZINGE, de Weerhaan genaamd, op Revert, aan den Grindweg onder Huins, bevattende 2 ruime Kamers, BUITHUIS met Stalling voor 6 Koeijen … groot 25 are en 30 c., bij Jacobus J. Jasper in eigen gebruik … Aanvaarding in Maart 1871. [Sold for fl. 1,481 to Haye Tjeerds de Vries.]",
    analysis:
      "Established pre-emigration sale directly funding the family's April 1, 1871 departure from Huins to North America.",
    sourceUrl:
      "https://www.delpher.nl/nl/kranten/view?coll=ddd&identifier=ddd:010586069:mpeg21:a0051",
    personIds: [
      "fs-jacobus-jans-jasper-ghwh-y2r",
      "fs-riemke-jacobs-elsma-llml-njb",
      "fs-meike-mike-jasper-llmh-7nf",
    ],
  },
  {
    id: "art-doc-jasper-huins-population-1871",
    title:
      "Huins Population Register (Blad 22) — Jasper household departure 'N. Amerika'",
    description:
      "Original Frisian Bevolkingsregister (House No. 7) lists Jacobus, Riemke, Jan, and 17-month-old Meike Jasper departing Huins on April 1, 1871 for North America.",
    artifactType: "census",
    mimeType: "text/plain",
    year: 1871,
    dateText: "April 1, 1871",
    place: "Huins, Baarderadeel, Friesland, Netherlands",
    repository:
      "AlleFriezen, Baarderadeel Bevolkingsregister 1860–1890, inv. 470, Blad 22, House No. 7",
    transcription:
      "Jasper, Jacobus Jans (b. 31 Dec 1840 Berlikum, Arbeider); Elsma, Riemke Jacobs (b. 7 Junij 1841 Huins); Jasper, Jan Jacobus (b. 15 Nov 1866 Huins); Jasper, Meike Jacobus (b. 25 Oct 1869 Huins) — Vertrokken: 1 Apr 1871 -> N. Amerika.",
    analysis:
      "Established exact emigration date and corrects earlier tree birth dates for both Meike (Oct 25, not Dec 24, 1869) and Riemke (June 7, not June 9, 1841), corroborated by Baarderadeel Birth Acts #158 and #67.",
    sourceUrl:
      "https://www.openarchieven.nl/frl:307238fe-5144-db78-4f33-77bdf2b9ab3f/en",
    personIds: [
      "fs-jacobus-jans-jasper-ghwh-y2r",
      "fs-riemke-jacobs-elsma-llml-njb",
      "fs-meike-mike-jasper-llmh-7nf",
    ],
  },
  {
    id: "art-doc-dutch-vital-scans-collection",
    title:
      "Groningen & Friesland Original Civil Vital Scans (19 Verified Acts)",
    description:
      "Visually verified Dutch civil birth, marriage, death, and population register scans for Slagter, Dijkstra, Oosterhuis, Tamminga, Huisman, Jasper, and de Vries ancestors.",
    artifactType: "birth_record",
    mimeType: "text/plain",
    year: 1867,
    dateText: "1825–1915",
    place: "Groningen & Friesland, Netherlands",
    repository:
      "AlleGroningers & AlleFriezen via OpenArchieven (26 saved scans)",
    analysis:
      "Established originals across 19 civil acts and 6 population-register sheets, fixing index errors for Jan Teunis Slagter's birthplace (Grootegast, not Sebaldeburen) and Tiebegien Huisman's death date (Feb 27, not Feb 20, 1907), and documenting Kollum/Achlum households for Dijkstra & de Vries.",
    sourceUrl:
      "https://www.openarchieven.nl/gra:18066d7b-29e5-0fb4-0d39-4c230fa1d4e6/en",
    personIds: [
      "jan-slagter-oldehove",
      "albert-slagter",
      "gerritje-westra",
      "anne-dijkstra",
      "jakob-oosterhuis",
      "hendrikje-tamminga",
      "derk-tamminga",
      "tiebegien-huisman",
      "fs-antje-anna-de-vries-llmh-7jy",
    ],
  },
  // giuseppe maracchini's established transatlantic bridge (sassoferrato -> hibbing -> dawson)
  {
    id: "art-doc-maracchini-moltke-1906",
    title:
      "Giuseppe Maracchini — 1906 S.S. Moltke return manifest (Sassoferrato → Hibbing)",
    description:
      "Original Ellis Island arrival manifest establishes Giuseppe Maracchini's Sassoferrato birthplace, 1899 first U.S. arrival, and wife Clara Neirotti at Box 434, Hibbing.",
    artifactType: "ship_manifest",
    mimeType: "text/plain",
    year: 1906,
    dateText: "October 16, 1906 (sailed Genoa Oct 2)",
    place: "Ellis Island, New York, United States",
    repository:
      "New York Passenger Arrival Lists, S.S. Moltke, List 10, Line 19 / FamilySearch",
    transcription:
      "Line 19: Maracchini, Giuseppe, 28, M, Married, farm laborer, reads/writes yes/yes, Italian, NON IMMIGRANT ALIEN; last residence & birthplace: Sassoferrato; destination: Hibbing, Minnesota; paid by Wife; $7; previously in U.S.: yes, 1899/1906, Hibbing, Minnesota; joining Wife Clara Neirotti, Box 434, Hibbing, Minnesota; 5'7\", sallow complexion, dark hair, black eyes. (Line 20: Andrea Morelli of Sassoferrato joining brother-in-law Bart Marachini.)",
    analysis:
      "Established transatlantic bridge proving Hibbing/Dawson miner Giuseppe Maracchini is the Giuseppe Maracchini born in Sassoferrato (act 278, Nov 2/4, 1877) to Luigi Maracchini and Maria Baiocco—further corroborated by brother Bartolomeo Maracchini's Sept 1903 La Savoie manifest (33S7-816T-9Q5Q) from Sassoferrato joining 'Brothers Gppe & Alesdro' in Hibbing.",
    sourceUrl: fsImg("3Q9M-C95M-FNXS"),
    personIds: [
      "fs-giuseppe-maracchini-gz8f-2n8",
      "fs-clara-neirotti-gz8f-flr",
      "luigi-maracchini-montelago",
      "maria-baiocco-montelago",
    ],
  },
  {
    id: "art-doc-bohlken-hermann-1868",
    title:
      "Gerhard Bohlken — 1868 S.S. Hermann arrival manifest (provisional match)",
    description:
      "New York passenger list records 22-year-old Gerhard Bohlken from Hannover arriving November 16, 1868 aboard S.S. Hermann from Bremen.",
    artifactType: "ship_manifest",
    mimeType: "text/plain",
    year: 1868,
    dateText: "November 16, 1868",
    place: "Castle Garden, New York, United States",
    repository: "New York Passenger Lists, S.S. Hermann, #536 / FamilySearch",
    transcription:
      "Passenger #536: Gerhard Bohlken, age 22, male, origin Hannover, destination U.S. of A., Steerage and Upper Deck.",
    analysis:
      "Provisional match to Gerd Siefken Bohlken (b. Jan 14, 1846, Hoheesche/Reepsholt, Kingdom of Hanover): matches age, vessel, and exact arrival date, though the manifest omits middle name Siefken and specific Ostfriesland village.",
    sourceUrl: fsImg("939V-R991-PF"),
    personIds: ["gerd-siefken-bohlken"],
  },

  // polish village lead — zigmond dellasky's signed 1917 wwi draft card
  {
    id: "art-doc-zigmond-dellasky-wwi-1917",
    title: "Zigmond Dellasky (Wanda's brother) — 1917 WWI draft card",
    description:
      "Signed June 1, 1917 St. Louis County draft card at Logging Camp #59, Cusson, provides the family's first primary Polish birthplace clue: 'Wanchansky, Russia'.",
    artifactType: "military_record",
    mimeType: "text/plain",
    year: 1917,
    dateText: "June 1, 1917",
    place: "Camp #59, Cusson, St. Louis County, Minnesota",
    repository: "NARA WWI Draft Registration Cards / FamilySearch",
    transcription:
      "Zigmond Dellasky (signed), age 21, Cusson, Minn., DOB Sept [Don't know] 1895, Naturalized citizen, born Wanchansky, Russia; Cookee in logging camps for Virginia & Rainy Lake Co., Camp #59; supports Father and mother; Single; tall, slender, gray eyes, brown hair.",
    analysis:
      "Established primary reading ('Wanchansky, Russia'), providing a phonetic birthplace lead (e.g., Wąchock in Radom gubernia or Warszawski) for Wanda Deleski's Russian Poland parents Mike & Michalena (Lasota) Deleski.",
    sourceUrl: fsImg("33SQ-G18P-C7F"),
    personIds: [
      "wanda-deleski-rutar",
      "fs-michael-dalesky-gss8-n2z",
      "fs-magadaline-desota-gss8-fj2",
    ],
  },

  // signed wwi & wwii draft cards for confirmed ancestors across all four branches
  {
    id: "art-doc-alipio-panichi-wwii-1942",
    title: "Alipio Panichi — 1942 WWII draft registration card",
    description:
      "Signed Old Man's Draft card (#U 4536) in Hibbing records Alipio's 8th Ave East address, self-employment, wife Rose, and physical description.",
    artifactType: "military_record",
    mimeType: "text/plain",
    year: 1942,
    dateText: "April 25, 1942",
    place: "Hibbing, St. Louis County, Minnesota",
    repository: "NARA WWII Draft Registration Cards / FamilySearch",
    transcription:
      "Alipio Panichi (signed), age 48, 1833 8th Ave East, Hibbing, Minn. (tel. 839), DOB Dec 11, 1893, Italy; contact Rose Panichi; employer Self; 5'7\", 200 lbs, brown eyes, black hair, dark complexion.",
    sourceUrl: fsImg("3Q9M-C91R-5HQ8"),
    personIds: ["alipio-panichi", "rose-panichi"],
  },
  {
    id: "art-doc-carl-sather-wwii-1942",
    title: "Carl John Sather — 1942 WWII draft registration card",
    description:
      "Signed February 14, 1942 Clay County registration card (#T 1584) records Ulen residence, physical traits, and a scar on his left hand.",
    artifactType: "military_record",
    mimeType: "text/plain",
    year: 1942,
    dateText: "February 14, 1942",
    place: "Moorhead, Clay County, Minnesota",
    repository: "NARA WWII Draft Registration Cards / FamilySearch",
    transcription:
      "Carl John Sather (signed Carl J. Sather), age 41, Ulen, Minnesota, DOB Dec. 13, 1900, Ulen, MN; contact Mrs. Carl Sather (Wife); employer Self; 5'7½\", 185 lbs, blue eyes, brown hair, ruddy complexion; Scar on left hand.",
    sourceUrl: fsImg("3Q9M-CSJB-GSSP-1"),
    personIds: ["carl-sather", "bernice-sather"],
  },
  {
    id: "art-doc-gordon-juve-wwii-1940",
    title: "Gordon Kenneth Juve — 1940 WWII draft registration card",
    description:
      "Signed October 16, 1940 registration card (#3070) in Kragnes records Gordon's Glyndon farm, wife Mildred Eleanor, and physical description.",
    artifactType: "military_record",
    mimeType: "text/plain",
    year: 1940,
    dateText: "October 16, 1940",
    place: "Kragnes Township, Clay County, Minnesota",
    repository: "NARA WWII Draft Registration Cards / FamilySearch",
    transcription:
      "Gordon Kenneth Juve (signed), age 26, RR #1, Glyndon, Clay, Minn. (tel. 21F21 Fargo), DOB April 24, 1914, Moorhead, MN; contact Mrs. Mildred Elanor Juve (Wife); 5'10\", 155 lbs, hazel eyes, brown hair, light complexion.",
    sourceUrl: fsImg("3Q9M-CSJB-GSZR"),
    personIds: ["gordon-juve", "mildred-juve"],
  },
  {
    id: "art-doc-alden-juve-wwi-wwii",
    title: "Alden Oberlin Juve — 1918 WWI & 1942 WWII draft cards",
    description:
      "Original signed draft cards trace Alden from farming in Kragnes Township (1918) to working for Bergland Oil Co. in Moorhead while living in Fargo (1942).",
    artifactType: "military_record",
    mimeType: "text/plain",
    year: 1918,
    dateText: "September 12, 1918 & April 27, 1942",
    place: "Clay County, Minnesota & Fargo, North Dakota",
    repository: "NARA WWI & WWII Draft Registration Cards / FamilySearch",
    transcription:
      "1918: Alden Oberlin Juve, 35, RD #1 Glyndon, DOB Oct 29, 1882, Farmer, next of kin Edna Juve. 1942 (#U 3163): 301 15 St. S., Fargo, ND, b. Crookston, MN, employer Bergland Oil Co., Moorhead; 5'7\", 150 lbs, blue eyes, gray hair, ruddy complexion.",
    sourceUrl: fsImg("3Q9M-CS9Q-23LS-N"),
    personIds: ["alden-oberlin-juve", "edna-elenora-juve"],
  },
  {
    id: "art-doc-martin-morken-wwi-wwii",
    title: "Martin Adolph Morken — 1918 WWI & 1942 WWII draft cards",
    description:
      "Signed draft cards trace Martin from farming near Grygla, Marshall County (1918) back to Glyndon, Clay County (1942) with wife Emma.",
    artifactType: "military_record",
    mimeType: "text/plain",
    year: 1918,
    dateText: "September 12, 1918 & April 26, 1942",
    place: "Grygla, Marshall County & Glyndon, Clay County, Minnesota",
    repository: "NARA WWI & WWII Draft Registration Cards / FamilySearch",
    transcription:
      "1918: Martin A. Morken, 33, Grygla, Minn., DOB Apr 8, 1885, Farmer, blue eyes, blond hair. 1942 (#U 1554): Glyndon, Clay, Minn., contact Mrs. Emma Morken; 5'6\", 160 lbs, blue eyes, brown/bald hair, light complexion.",
    sourceUrl: fsImg("3Q9M-C91R-K7W"),
    personIds: ["martin-adolf-morken", "emma-morken"],
  },
  {
    id: "art-doc-bob-wester-wwi-1918",
    title: "Robert Corbert Wester — 1918 WWI draft registration card",
    description:
      "Signed June 5, 1918 Delta County card confirms Robert's April 23, 1897 birth date and names nearest relative Mrs. L. E. Wester (Lula Armstrong) in Cooper, Texas.",
    artifactType: "military_record",
    mimeType: "text/plain",
    year: 1918,
    dateText: "June 5, 1918",
    place: "Cooper, Delta County, Texas",
    repository: "NARA WWI Draft Registration Cards / FamilySearch",
    transcription:
      "Bob Corbet Wester (signed Bob C. Wester), age 21, R 1 Cooper, Tex., DOB Apr 23, 1897, Delta Co., Tex.; nearest relative Mrs. L. E. Wester, R 1 Cooper; tall, medium build, grey eyes, light hair.",
    sourceUrl: fsImg("33SQ-GYTG-SH8M"),
    personIds: [
      "fs-robert-corbert-wester-g97v-cj6",
      "fs-lula-elizabeth-armstrong-l6m6-47h",
    ],
  },
  {
    id: "art-doc-wm-koopman-wwi-wwii",
    title: "William Henry Koopman — 1917 WWI & 1942 WWII draft cards",
    description:
      "Original signed Pipestone County draft cards document William supporting his widowed mother in 1917 and self-employed on 8th Ave SW in 1942 (both giving DOB Jan 12, 1894).",
    artifactType: "military_record",
    mimeType: "text/plain",
    year: 1917,
    dateText: "June 5, 1917 & April 25, 1942",
    place: "Pipestone, Pipestone County, Minnesota",
    repository: "NARA WWI & WWII Draft Registration Cards / FamilySearch",
    transcription:
      "1917: William Henry Koopman (signed), 23, RFD #1 Pipestone, DOB Jan 12, 1894, farm laborer for R. J. Whitehead, dependent Mother, gray eyes, light brown hair. 1942 (#U 1074): 8th Ave S.W., Pipestone, contact Mrs. Wm. H. Koopman, self-employed; 5'9½\", 162 lbs, gray eyes, brown hair, ruddy complexion.",
    sourceUrl: fsImg("3Q9M-C91R-V7ZH-1"),
    personIds: ["william-henry-koopman", "margaret-luschen-koopman"],
  },
  {
    id: "art-doc-andrew-slagter-wwi-wwii",
    title:
      "Andrew Slagter — 1917 Michigan WWI & 1942 Minnesota WWII draft cards",
    description:
      "Signed draft cards trace Andrew from farming with his father in Jenison, Ottawa County, Michigan (1917, birthplace Oldehove, Netherlands) to Route 3, Pipestone, Minnesota with wife Katie (1942).",
    artifactType: "military_record",
    mimeType: "text/plain",
    year: 1917,
    dateText: "June 5, 1917 & April 27, 1942",
    place: "Jenison, Ottawa County, Michigan & Pipestone, Minnesota",
    repository: "NARA WWI & WWII Draft Registration Cards / FamilySearch",
    transcription:
      "1917: Andrew Slagter (signed), 21, RR 2 Jenison, Mich., DOB May 6, 1896, Oldehover, Netherland, farming for Father, light blue eyes, light hair. 1942 (#U 134): Route #3, Pipestone, MN, contact Mrs. Katie Slagter, self-employed; 5'6\", 180 lbs, gray eyes, brown hair, ruddy complexion.",
    sourceUrl: fsImg("33S7-81Z2-GYB"),
    personIds: ["andrew-slagter", "katie-oosterhuis-slagter"],
  },
  {
    id: "art-doc-donald-jasper-wwii-1942",
    title: "Donald Roy Jasper — 1942 WWII draft registration card",
    description:
      "Signed April 1, 1942 Pipestone County card (#T 851) records 20-year-old Donald working near Edgerton/Woodstock, naming father James M. Jasper.",
    artifactType: "military_record",
    mimeType: "text/plain",
    year: 1942,
    dateText: "April 1, 1942",
    place: "Burke Township / Woodstock, Pipestone County, Minnesota",
    repository: "NARA WWII Draft Registration Cards / FamilySearch",
    transcription:
      "Donald Roy Jasper (signed), age 20, Burke, Pipestone, Minn. (RFD Woodstock, tel. 9-F-21), DOB June 14, 1921, Lyon, IA; contact James M. Jasper; employer Henry J. Brockhouse, Edgerton, MN; 5'10\", 168 lbs, brown eyes, brown hair, light complexion.",
    sourceUrl: fsImg("3Q9M-CSJB-V3ZH-J"),
    personIds: ["donald-roy-jasper"],
  },
];

export const MILITARY_IMMIGRATION_SOURCES: SeedSource[] =
  MILITARY_IMMIGRATION_ARTIFACTS.map((a) => ({
    id: a.id.replace(/^art-/, "src-"),
    artifactId: a.id,
    personId: a.personIds[0],
    title: a.title,
    repository: a.repository ?? "Archive",
    url: a.sourceUrl,
    verified: a.id !== "art-doc-bohlken-hermann-1868",
  }));
