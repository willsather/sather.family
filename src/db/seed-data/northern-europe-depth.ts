import type { NewPersonRow } from "../schema";
import type { SeedArtifact, SeedSource } from "./artifacts";
import type { SeedParentChild, SeedUnion } from "./relations";

const tinn = {
  isLiving: false,
  familySide: "juve",
  birthCountry: "NO",
  deathCountry: "NO",
} as const;

const ringsaker = {
  isLiving: false,
  familySide: "juve",
  birthCountry: "NO",
} as const;

const ostfriesland = {
  isLiving: false,
  familySide: "koopman",
  birthCountry: "DE",
  deathCountry: "DE",
} as const;

export const NORTHERN_EUROPE_PEOPLE: NewPersonRow[] = [
  // kirsti monsdatter lier's father established by 1827 ringsaker marriage scan
  {
    isLiving: false,
    familySide: "sather",
    birthCountry: "NO",
    deathCountry: "NO",
    id: "mons-eriksen-lier",
    firstName: "Mons",
    lastName: "Eriksen",
    sex: "Male",
    birthPlace: "Lier, Ringsaker, Hedmark, Norway",
    birthLat: 61.018,
    birthLng: 10.618,
    confidence: "verified",
    story:
      "Rooted at the Lier farm in the Brøttum hills of Ringsaker parish overlooking Lake Mjøsa, Mons Eriksen was the father of Kirsti Monsdatter Lier—named in the Ringsaker ministerial book when Kirsti married her second husband, Johannes Monsen Aastad, on April 4, 1827. Through Kirsti's marriages at Nordre Sæther, he stands at the Norwegian headwaters of the American Sather family.",
  },
  // gro jonsdatter tveten's established tinn/dal lineage (gen 6-7)
  {
    ...tinn,
    id: "john-nielsen-tveten",
    firstName: "John",
    middleName: "Nielsen",
    lastName: "Tveten",
    sex: "Male",
    birthYear: 1818,
    birthMonth: 1,
    birthDay: 24,
    birthDateText: "January 24, 1818",
    birthPlace: "Gaustad, Mæl, Tinn, Telemark, Norway",
    birthLat: 59.911,
    birthLng: 8.758,
    deathYear: 1914,
    deathMonth: 6,
    deathDay: 11,
    deathDateText: "June 11, 1914",
    deathPlace: "Tveito, Dal, Tinn, Telemark, Norway",
    occupation: "Freeholder farmer (Selveier)",
    confidence: "verified",
    story:
      "Born January 24, 1818 at Gaustad beneath the steep walls of Vestfjorddalen in Tinn, Telemark to Niels Gjermundsen and Gro Jonsdatter Søum, John became a freeholder farmer (selveier) at Tveten in Dal parish. On April 9, 1848 he married Aaste Gunnufsdatter Svadde at Dal Church—with neighbor Ole Pedersen Bøen, who would become his daughter Gro's father-in-law twenty years later, standing as witness. John and Aaste raised nine children on Tveten, including Gro (who emigrated to Minnesota aboard the Bark Rjukan in 1869), and John lived to age 96 at Tveito.",
  },
  {
    ...tinn,
    id: "aaste-gunnufsdatter-svadde",
    firstName: "Aaste",
    middleName: "Gunnufsdatter",
    lastName: "Tveten",
    maidenName: "Svadde",
    sex: "Female",
    birthYear: 1827,
    birthMonth: 1,
    birthDay: 25,
    birthDateText: "January 25, 1827",
    birthPlace: "Svadde, Dal, Tinn, Telemark, Norway",
    birthLat: 59.882,
    birthLng: 8.636,
    confidence: "verified",
    story:
      "Born January 25, 1827 at the mountain farm of Svadde in Dal parish, Tinn, Telemark to Gunnuf Torbjørnsen and Gunhild Østensdatter Ingulfsland. She married freeholder John Nielsen Tveten at Dal Church on April 9, 1848 and managed a lively upland farmstead at Tveten, raising nine children—among them daughter Gro (b. February 17, 1849) and teenage son Nils, who crossed the Atlantic together in April 1869 to homestead in Clay County, Minnesota.",
  },
  {
    ...tinn,
    id: "niels-gjermundsen-tveten",
    firstName: "Niels",
    lastName: "Gjermundsen",
    sex: "Male",
    birthYear: 1789,
    birthDateText: "c. 1789–1790",
    birthDateApprox: true,
    birthPlace: "Tinn, Telemark, Norway",
    confidence: "verified",
    story:
      "Born around 1789–1790 in the highland parish of Tinn, Telemark, Niels Gjermundsen married Gro Jonsdatter Søum at Dal Church on May 31, 1814—just two weeks after Norway signed its constitution at Eidsvoll. Father of freeholder John Nielsen Tveten, Niels spent his retirement years as a føderaadsmand (retired farm pensioner) on the Tveten farm, where the 1865 Norwegian census captured him at age 77 surrounded by his grandchildren.",
  },
  {
    ...tinn,
    id: "gro-jonsdatter-soum",
    firstName: "Gro",
    lastName: "Jonsdatter",
    maidenName: "Søum",
    sex: "Female",
    birthPlace: "Søum, Tinn, Telemark, Norway",
    confidence: "verified",
    story:
      "Raised at the Søum farm in Tinn, Telemark, Gro Jonsdatter married Niels Gjermundsen at Dal Church on May 31, 1814. Together they established their household in Vestfjorddalen and welcomed son John Nielsen Tveten in January 1818; Gro's own given name passed down to her granddaughter Gro Jonsdatter Tveten Bøen, who carried the family's Telemark traditions to the Red River Valley.",
  },
  {
    ...tinn,
    id: "gunnuf-torbjornsen-svadde",
    firstName: "Gunnuf",
    lastName: "Torbjørnsen",
    sex: "Male",
    birthYear: 1796,
    birthDateText: "c. 1796",
    birthDateApprox: true,
    birthPlace: "Svadde, Dal, Tinn, Telemark, Norway",
    confidence: "verified",
    story:
      "Born around 1796 at Svadde in the rugged mountain valley of Dal parish, Tinn, Telemark, Gunnuf Torbjørnsen farmed his ancestral upland holding above Vestfjorddalen. He married Gunhild Østensdatter Ingulfsland at Dal Church on January 15, 1826, and a year later they celebrated the birth of their daughter Aaste, who married into the neighboring Tveten farm.",
  },
  {
    ...tinn,
    id: "gunhild-ostensdatter-ingulfsland",
    firstName: "Gunhild",
    lastName: "Østensdatter",
    maidenName: "Ingulfsland",
    sex: "Female",
    birthYear: 1808,
    birthDateText: "c. 1808",
    birthDateApprox: true,
    birthPlace: "Ingulfsland, Dal, Tinn, Telemark, Norway",
    confidence: "verified",
    story:
      "Born around 1808 at the Ingulfsland farm in Dal parish, Tinn—set along the steep valley leading toward Mount Gaustatoppen—Gunhild Østensdatter married farmer Gunnuf Torbjørnsen Svadde at Dal Church on January 15, 1826. She and Gunnuf raised their family at Svadde, including daughter Aaste (born January 25, 1827), grandmother of Minnesota pioneer Edna Elenora (Boen) Juve.",
  },

  // simen simensen bergsengstuen's parents (us-norway bridge remains provisional)
  {
    ...ringsaker,
    id: "simen-jensen-bergsengstuen",
    firstName: "Simen",
    lastName: "Jensen",
    sex: "Male",
    birthYear: 1796,
    birthMonth: 12,
    birthDay: 29,
    birthDateText: "December 29, 1796",
    birthPlace: "Fåberg, Oppland, Norway",
    birthLat: 61.167,
    birthLng: 10.404,
    confidence: "verified",
    story:
      "Born December 29, 1796 in Fåberg near Lillehammer, Simen Jensen crossed the parish border south into Brøttum, Ringsaker to marry freeholder's daughter Eli Nielsdatter of Bergsengstuen at Brøttum Church on November 15, 1821. Farming as a selveier (freeholder) at Bergsengstuen, he and Eli raised a large household including son Simen (born March 6, 1844, provisionally matched to Wisconsin homesteader Simon S. Bergseng); the 1865 census records Simen at age 70 still living in retirement on Bergsengstuen.",
    notes:
      "Father of Simen Simensen Bergsengstuen (b. March 6, 1844). Link to Wisconsin immigrant Simon S. Bergseng is provisional pending a U.S. marriage, death, or emigration record.",
  },
  {
    ...ringsaker,
    id: "eli-nielsdatter-bergsengstuen",
    firstName: "Eli",
    lastName: "Nielsdatter",
    sex: "Female",
    birthYear: 1801,
    birthDateText: "c. 1801",
    birthDateApprox: true,
    birthPlace: "Bergsengstuen, Brøttum, Ringsaker, Hedmark, Norway",
    birthLat: 61.018,
    birthLng: 10.618,
    confidence: "verified",
    story:
      "Born around 1801 as a freeholder's daughter on the Bergsengstuen farm in Brøttum, Ringsaker—the very same parish along Lake Mjøsa that nurtured the Sather and Sletvold families. She married Fåberg native Simen Jensen at Brøttum Church on November 15, 1821 and raised their children at Bergsengstuen, including son Simen (b. March 6, 1844) and son Even, whose family name echoed across western Wisconsin.",
  },

  // margaretha willms's ostfriesland parents (compiled osb + brother's indexed records: provisional)
  {
    ...ostfriesland,
    id: "johann-willms-wiesede",
    firstName: "Johann",
    lastName: "Willms",
    sex: "Male",
    birthYear: 1818,
    birthMonth: 3,
    birthDay: 27,
    birthDateText: "March 27, 1818",
    birthPlace: "Wiesede, Reepsholt, Ostfriesland, Germany",
    birthLat: 53.469,
    birthLng: 7.775,
    deathYear: 1897,
    deathMonth: 4,
    deathDay: 3,
    deathDateText: "Buried April 3, 1897",
    deathPlace: "Reepsholt, Ostfriesland, Germany",
    confidence: "probable",
    story:
      "Born March 27, 1818 in Wiesede, Reepsholt parish, Ostfriesland—son of colonist Johann Focken Willms—Johann came of age among the moorland farms and heathlands of East Frisia. He married Gesche Maria Dirks on October 1, 1848 in Reepsholt; before Gesche's early death in 1856, they welcomed children including Dirck Janßen Willms and (provisionally) Margaretha (Willms) Bohlken, both of whom emigrated to Plymouth County, Iowa. Johann remained in Ostfriesland and was buried at Reepsholt on April 3, 1897.",
    notes:
      "Provisional via OSB Reepsholt #6804/#6812, OSB Leerhafe #5286a, OSB Ardorf #1342, and brother Dirck Janßen Willms's indexed Iowa records (FS KNHS-JW9). Original Reepsholt church book scan not yet checked.",
  },
  {
    ...ostfriesland,
    id: "gesche-maria-dirks-willms",
    firstName: "Gesche",
    middleName: "Maria",
    lastName: "Willms",
    maidenName: "Dirks",
    sex: "Female",
    birthYear: 1826,
    birthMonth: 7,
    birthDay: 12,
    birthDateText: "July 12, 1826",
    birthPlace: "Ovelgönne, Leerhafe, Ostfriesland, Germany",
    birthLat: 53.524,
    birthLng: 7.832,
    deathYear: 1856,
    deathMonth: 1,
    deathDay: 13,
    deathDateText: "January 13, 1856",
    deathPlace: "Reepsholt, Ostfriesland, Germany",
    confidence: "probable",
    story:
      "Born July 12, 1826 in Ovelgönne in the East Frisian parish of Leerhafe, Gesche Maria Dirks married Johann Willms of neighboring Wiesede on October 1, 1848 in Reepsholt. Their first child arrived in 1849—matching the October 18, 1849 Upschört birth of Iowa pioneer Margaretha (Willms) Bohlken—alongside son Dirck Janßen Willms. Gesche died tragically young at age 29 on January 13, 1856 in Reepsholt.",
    notes:
      "Provisional via OSB Reepsholt #6812 (married Johann Willms October 1, 1848; first child born 1849) and Dirck Janßen Willms's indexed Iowa records (FS KNHS-JW9). Original church book scan not yet checked.",
  },
  {
    ...ostfriesland,
    id: "johann-focken-willms",
    firstName: "Johann",
    middleName: "Focken",
    lastName: "Willms",
    sex: "Male",
    birthPlace: "Wiesede, Reepsholt, Ostfriesland, Germany",
    occupation: "Colonist (Kolonist)",
    confidence: "probable",
    story:
      "A Kolonist (moorland settler-farmer) in Wiesede within Reepsholt parish, Ostfriesland, Johann Focken Willms carved out a livelihood reclaiming sandy heath and fenland along the East Frisian Geest during the early nineteenth century. Local parish lineage books (OSB Reepsholt and Ardorf) identify him as the father of Johann Willms (born March 27, 1818 in Wiesede) and provisional grandfather of Plymouth County pioneer Margaretha (Willms) Bohlken.",
    notes:
      "Lead via OSB Ardorf #1343 and OSB Reepsholt #6804 naming him as father of Johann Willms (b. March 27, 1818 Wiesede). Verify full OSB Reepsholt #6804 sheet and parish book.",
  },
];

export const NORTHERN_EUROPE_PARENT_CHILD: SeedParentChild[] = [
  {
    parentId: "mons-eriksen-lier",
    childId: "kirsti-mondsdatter-lier-sather",
    confidence: "verified",
  },
  {
    parentId: "john-nielsen-tveten",
    childId: "gro-tveten-boen",
    confidence: "verified",
  },
  {
    parentId: "aaste-gunnufsdatter-svadde",
    childId: "gro-tveten-boen",
    confidence: "verified",
  },
  {
    parentId: "niels-gjermundsen-tveten",
    childId: "john-nielsen-tveten",
    confidence: "verified",
  },
  {
    parentId: "gro-jonsdatter-soum",
    childId: "john-nielsen-tveten",
    confidence: "verified",
  },
  {
    parentId: "gunnuf-torbjornsen-svadde",
    childId: "aaste-gunnufsdatter-svadde",
    confidence: "verified",
  },
  {
    parentId: "gunhild-ostensdatter-ingulfsland",
    childId: "aaste-gunnufsdatter-svadde",
    confidence: "verified",
  },
  {
    parentId: "simen-jensen-bergsengstuen",
    childId: "simons-s-bergseng",
    confidence: "probable",
  },
  {
    parentId: "eli-nielsdatter-bergsengstuen",
    childId: "simons-s-bergseng",
    confidence: "probable",
  },
  {
    parentId: "johann-willms-wiesede",
    childId: "margaretha-willms-bohlken",
    confidence: "probable",
  },
  {
    parentId: "gesche-maria-dirks-willms",
    childId: "margaretha-willms-bohlken",
    confidence: "probable",
  },
  {
    parentId: "johann-focken-willms",
    childId: "johann-willms-wiesede",
    confidence: "probable",
  },
];

export const NORTHERN_EUROPE_UNIONS: SeedUnion[] = [
  {
    id: "union-john-aaste-tveten",
    person1Id: "john-nielsen-tveten",
    person2Id: "aaste-gunnufsdatter-svadde",
    status: "married",
    startYear: 1848,
    startMonth: 4,
    startDay: 9,
    startDateText: "April 9, 1848",
    startPlace: "Dal Church, Tinn, Telemark, Norway",
    confidence: "verified",
  },
  {
    id: "union-niels-gro-tveten",
    person1Id: "niels-gjermundsen-tveten",
    person2Id: "gro-jonsdatter-soum",
    status: "married",
    startYear: 1814,
    startMonth: 5,
    startDay: 31,
    startDateText: "May 31, 1814",
    startPlace: "Dal Church, Tinn, Telemark, Norway",
    confidence: "verified",
  },
  {
    id: "union-gunnuf-gunhild-svadde",
    person1Id: "gunnuf-torbjornsen-svadde",
    person2Id: "gunhild-ostensdatter-ingulfsland",
    status: "married",
    startYear: 1826,
    startMonth: 1,
    startDay: 15,
    startDateText: "January 15, 1826",
    startPlace: "Dal Church, Tinn, Telemark, Norway",
    confidence: "verified",
  },
  {
    id: "union-simen-eli-bergsengstuen",
    person1Id: "simen-jensen-bergsengstuen",
    person2Id: "eli-nielsdatter-bergsengstuen",
    status: "married",
    startYear: 1821,
    startMonth: 11,
    startDay: 15,
    startDateText: "November 15, 1821",
    startPlace: "Brøttum Church, Ringsaker, Hedmark, Norway",
    confidence: "verified",
  },
  {
    id: "union-johann-gesche-willms",
    person1Id: "johann-willms-wiesede",
    person2Id: "gesche-maria-dirks-willms",
    status: "married",
    startYear: 1848,
    startMonth: 10,
    startDay: 1,
    startDateText: "October 1, 1848",
    startPlace: "Reepsholt, Ostfriesland, Germany",
    confidence: "probable",
  },
];

export const NORTHERN_EUROPE_ARTIFACTS: SeedArtifact[] = [
  {
    id: "art-doc-sather-oslo-emigration-1869",
    title:
      "Christian & Mathia Sather — 1869 Kristiania Police Emigration Protocol",
    description:
      "Oslo Police Emigrant Protocol (p. 25, #422) documents Christian Sæter (agronomist, 32) and Mathia (24) contracting April 12, 1869 aboard S.S. Humber for Sparta, Wisconsin with 40 Spd. cash.",
    artifactType: "ship_manifest",
    mimeType: "text/plain",
    year: 1869,
    dateText: "April 12, 1869 (steamer April 17)",
    place: "Kristiania (Oslo), Norway",
    repository:
      "Digitalarkivet, Oslo Politidistrikt Emigrantprotokoll, source 43611, p. 25, L.-No. 422",
    transcription:
      "422 | April 12 | Kristian Johannesen Sæter, Agronom, 32; Matea, 24; Andreas Mikkelsen Aafsæt, Arb., 20 | Ringsaker | Cash: 40 Spd. | Agent: A. Sharpe | Route: Sparta | Steamer: S.S. Humber (17/4.69) | Fare: 144 Spd.",
    analysis:
      "Established exact emigration contract, ship (Wilson Line S.S. Humber to Hull), agent, cash carried, and Sparta, WI destination—signed on the exact same day Peder & Gro Bøen departed Dal, Tinn.",
    sourceUrl: "https://www.digitalarkivet.no/en/view/557/pe00000000395729",
    personIds: ["christian-johannesen-aastad-sather", "mathia-bjorklien"],
  },
  {
    id: "art-doc-sather-ringsaker-parish-scans",
    title:
      "Ringsaker Ministerial Books (1811–1851) — Sæther & Aastad original scans",
    description:
      "Five original Ringsaker parish scans document Ole & Kirsti's 1811 marriage, Peder's 1825 baptism, Johannes & Kirsti's 1827 marriage (naming father Mons Eriksen), and Christian's May 23, 1837 baptism.",
    artifactType: "birth_record",
    mimeType: "text/plain",
    year: 1837,
    dateText: "1811–1851",
    place: "Ringsaker, Hedmark, Norway",
    repository:
      "Digitalarkivet, Ringsaker Ministerialbøker (1799–1860; 5 saved original scans)",
    transcription:
      "1827 p. 281 #11: Johannes Monsen Aastad (29, father Mons Engebretsen) × widow Kjerstie Monsdr. Lier at Nordre Sæter (40, father Mons Eriksen). 1837 f. 86 #65: Christian, b. May 23, 1837, bap. June 4, Nordre Sæther.",
    analysis:
      "Established Christian's exact birth day (May 23, 1837) and Kirsti's father Mons Eriksen; note Kirsti's age 40 in 1827 implies birth c. 1787 rather than 1792.",
    sourceUrl: "https://www.digitalarkivet.no/en/view/255/pd00000010025875",
    personIds: [
      "christian-johannesen-aastad-sather",
      "johannes-monsen-aastad",
      "kirsti-mondsdatter-lier-sather",
      "mons-eriksen-lier",
      "ole-pederson-sather",
    ],
  },
  {
    id: "art-doc-juve-1850-double-wedding",
    title:
      "Ole Johnson Juve & Gunhild Kragnes — 1850 Vrådal double wedding scan",
    description:
      "Original Kviteseid ministerial book (p. 413, #2) establishes Ole and Gunhild married February 12, 1850 in a double wedding alongside Ole's brother Gjermund.",
    artifactType: "marriage_record",
    mimeType: "text/plain",
    year: 1850,
    dateText: "February 12, 1850",
    place: "Vrådal, Kviteseid, Telemark, Norway",
    repository:
      "Digitalarkivet, Kviteseid Ministerialbok 1836–1858, p. 413, nos. 2–3",
    transcription:
      "No. 2, Feb 12, 1850: Ungk. Olaf Johnsen Juve (32, father John Olsen Juve) × Pige Gunhild Olsdr. Kragenæs (21, father Olaf Aamundsen Kragenæs). No. 3, same day: brother Gjermund Johnsen Juve.",
    analysis:
      "Corrects the earlier January 15, 1850 marriage date; accompanied by verified Vrådal baptism scans for both Ole (1817, mother Jorand Gjermundsdatter) and Gunhild (Sep 7, 1828).",
    sourceUrl: "https://media.digitalarkivet.no/view/1381/424",
    personIds: ["ole-johnson-juve", "gunhild-olavsdatter-kragnes-juve"],
  },
  {
    id: "art-doc-morken-1867-outmigration",
    title:
      "Torgrim Olson Morken & family — 1846 baptism & 1867 Fyresdal emigration",
    description:
      "Heggland baptism register fixes Torgrim's birth as October 10, 1846; Fyresdal out-migration (p. 327, nos. 27–32) shows the entire Morken family departing March 26, 1867 for America.",
    artifactType: "ship_manifest",
    mimeType: "text/plain",
    year: 1867,
    dateText: "March 26, 1867",
    place: "Fyresdal, Telemark, Norway",
    repository:
      "Digitalarkivet, Fyresdal MINI 1855–1871, p. 327, nos. 27–32 & Heggland KLOK p. 62",
    transcription:
      "Udflyttede 1867 (Mar 26, destination America): Ole Torgrimsen Morken (59), Gro Nilsdr (55½), and children Thone (22), Torgrim (20½), Niels (17½), Saave (11½).",
    sourceUrl: "https://media.digitalarkivet.no/view/1361/290",
    personIds: ["torgrim-olson-morken"],
  },
  {
    id: "art-doc-mathea-sletvold-emigration-1866",
    title:
      "Mathea Hansdatter (Sletvoldseie) — 1847 Brøttum baptism & 1866 emigration",
    description:
      "Ringsaker out-migration (April 14, 1866) locks Mathea Hansdatter of Sletvoldseie (b. Oct 7, 1847) directly to her Brøttum baptism (parents Hans Larsen & Berte Hansdatter).",
    artifactType: "birth_record",
    mimeType: "text/plain",
    year: 1866,
    dateText: "October 7, 1847 & April 14, 1866",
    place: "Brøttum, Ringsaker, Hedmark, Norway",
    repository:
      "Digitalarkivet, Ringsaker Out-Migration pu00000000075140 & MINI fol. 157 no. 124",
    analysis:
      "Established Mathea's exact Brøttum origin, Sletvoldseie farm name, parents Hans Larsen & Berte Hansdatter, April 14, 1866 departure to America, and corrected October 7, 1847 birth date.",
    sourceUrl: "https://www.digitalarkivet.no/en/view/291/pu00000000075140",
    personIds: ["mathea-hansdatter", "hans-sletvold", "berta-hanson-sletvold"],
  },
  {
    id: "art-review-boen-tveten-marriage-1868",
    title: "Peder Olsen Bøen and Gro Jonsdatter Tveten — Dal marriage entry",
    description:
      "Original Tinn ministerial book and Dal klokkerbok both record the marriage on June 7, 1868, resolving the earlier 1869 off-by-one error.",
    artifactType: "marriage_record",
    mimeType: "text/plain",
    year: 1868,
    dateText: "June 7, 1868",
    place: "Dal Church, Tinn, Telemark, Norway",
    repository:
      "Digitalarkivet, Tinn Ministerialbok 1857–1878, p. 262, no. D 4 (corroborated by Dal Klokkerbok p. 203)",
    transcription:
      "D 4 | Juni 7 | Ungkarl Peder Olsen Bøen og Pige Gro Johnsdatter Tveten | Dal | 25½ / 19 | Ole Pedersen / John Nilsen | Forlovere: Vetle Olsen Øverland, John Olsen Dale.",
    analysis:
      "Established: visually verified on both the ministerial book and klokkerbok scans (the klokkerbok explicitly notes zero Dal marriages in 1869). Married 33 days before son Ole's legitimate birth on July 10, 1868.",
    sourceUrl: "https://www.digitalarkivet.no/en/view/327/pv00000002284026",
    personIds: ["peder-olsen-boen", "gro-tveten-boen", "john-nielsen-tveten"],
  },
  {
    id: "art-review-gro-tveten-baptism-1849",
    title: "Gro Jonsdatter Tveten — 1849 Dal baptism entry",
    description:
      "Original Tinn ministerial book establishes Gro's birth on February 17, 1849 (baptized March 18) to John Nielsen and Aaste Gunnufsdatter at Tveten.",
    artifactType: "birth_record",
    mimeType: "text/plain",
    year: 1849,
    dateText: "February 17, 1849 (baptized March 18)",
    place: "Dal sokn, Tinn, Telemark, Norway",
    repository:
      "Digitalarkivet, Tinn Ministerialbok 1844–1856, fol. 103, no. D 9",
    transcription:
      "1849 | D. 9 | 17 Febr. | 18 Marts | Gro | Ægte | John Nielsen og Aaste Gunufsdtr Tveten, Gdf.",
    analysis:
      "Established: corrects the previously recorded 1848 birth year and the online index's misreading of mother Aaste as Aase. Corroborated by her 1863 confirmation and 1869 out-migration date (17/2 49).",
    sourceUrl: "https://www.digitalarkivet.no/en/view/255/pd00000010777373",
    personIds: [
      "gro-tveten-boen",
      "john-nielsen-tveten",
      "aaste-gunnufsdatter-svadde",
    ],
  },
  {
    id: "art-review-tveten-svadde-marriage-1848",
    title: "John Nielsen Tveten and Aaste Gunnufsdatter Svadde — 1848 marriage",
    description:
      "Original Dal marriage entry names fathers Niels Gjermundsen and Gunnuf Torbjørnsen; Ole Pedersen Bøen served as witness.",
    artifactType: "marriage_record",
    mimeType: "text/plain",
    year: 1848,
    dateText: "April 9, 1848",
    place: "Dal Church, Tinn, Telemark, Norway",
    repository:
      "Digitalarkivet, Tinn Ministerialbok 1844–1856, fol. 299, no. D 7",
    analysis:
      "Established: connects Gro's parents directly to their fathers and reflects the close neighbor ties between the Tveten and Bøen farms in Dal parish.",
    sourceUrl: "https://www.digitalarkivet.no/en/view/327/pv00000002239561",
    personIds: [
      "john-nielsen-tveten",
      "aaste-gunnufsdatter-svadde",
      "niels-gjermundsen-tveten",
      "gunnuf-torbjornsen-svadde",
    ],
  },
  {
    id: "art-review-simen-bergsengstuen-baptism-1844",
    title:
      "Simen Simensen Bergsengstuen — 1844 Brøttum baptism (provisional match)",
    description:
      "Original Ringsaker ministerial book records Simen born March 6, 1844 (baptized April 14) to Simen Jensen and Eli Nielsdatter at Bergsengstuen.",
    artifactType: "birth_record",
    mimeType: "text/plain",
    year: 1844,
    dateText: "March 6, 1844 (baptized April 14)",
    place: "Brøttum, Ringsaker, Hedmark, Norway",
    repository:
      "Digitalarkivet, Ringsaker Ministerialbok 1837–1850, fol. 35, no. 36",
    transcription:
      "1844 | 36 | Marts 6 | April 14 | Simen | ægte | Simen Jensen og Eli Nilsdr. Bergsengstuen, Selveier.",
    analysis:
      "Established for the Norwegian child (correcting the Digitalarkivet index typo '03-16' against both the baptism and 1858 confirmation scans). The U.S.–Norway bridge to Simon S. Bergseng of Northfield, Wisconsin is supported by brother Even and foster brother Nils settling nearby, but remains provisional pending a Wisconsin marriage, death, or emigration record.",
    sourceUrl: "https://www.digitalarkivet.no/en/view/255/pd00000009974238",
    personIds: [
      "simons-s-bergseng",
      "simen-jensen-bergsengstuen",
      "eli-nielsdatter-bergsengstuen",
    ],
  },
  {
    id: "art-review-margaretha-willms-obituaries-1902",
    title: "Margaretha (Willms) Bohlken — 1902 Plymouth County obituaries",
    description:
      "Contemporary German family obituary and the August 13, 1902 Le Mars Globe-Post confirm her October 18, 1849 birth in Upschört and August 12, 1902 death.",
    artifactType: "obituary",
    mimeType: "text/plain",
    year: 1902,
    dateText: "August 12–13, 1902",
    place: "Preston Township, Plymouth County, Iowa",
    repository:
      "Le Mars Globe-Post / IAGenWeb Plymouth County Obituaries #372942",
    analysis:
      "Established death date (August 12, 1902, age 52) and corroborated birth date (October 18, 1849), rejecting the conflicting 1852 and 1933 dates. Brother Dirck Janßen Willms's 1937 obituary and East Frisian OSB Reepsholt #6812 provide provisional parentage (Johann Willms and Gesche Maria Dirks).",
    sourceUrl:
      "http://iagenweb.org/boards/plymouth/obituaries/index.cgi?read=372942",
    personIds: [
      "margaretha-willms-bohlken",
      "johann-willms-wiesede",
      "gesche-maria-dirks-willms",
    ],
  },
];

export const NORTHERN_EUROPE_SOURCES: SeedSource[] = [
  ...NORTHERN_EUROPE_ARTIFACTS.map((a) => ({
    id: a.id.replace(/^art-/, "src-"),
    artifactId: a.id,
    personId: a.personIds[0],
    title: a.title,
    repository: a.repository ?? "Archive",
    url: a.sourceUrl,
    verified: a.id !== "art-review-simen-bergsengstuen-baptism-1844",
  })),
  {
    id: "src-review-willms-osb-reepsholt-6812",
    personId: "margaretha-willms-bohlken",
    title:
      "Ostfriesland OSB Cross-Reference (Reepsholt #6804/#6812, Leerhafe #5286a)",
    repository: "tote-punkte-ostfriesland.de / Upstalsboom OSB indexes",
    url: "https://www.tote-punkte-ostfriesland.de/nachname/Dirks",
    verified: false,
    citation:
      "Provisional compiled OSB lead: Johann Willms (b. Mar 27, 1818 Wiesede, son of Johann Focken Willms) m. Gesche Maria Dirks (b. Jul 12, 1826 Ovelgönne, d. Jan 13, 1856) Oct 1, 1848; first child 1849. Verify original Reepsholt parish book.",
  },
];
