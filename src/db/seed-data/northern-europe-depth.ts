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
      "Born January 24, 1818 at Gaustad in Tinn and farmed Tveten in Dal parish with wife Aaste Gunnufsdatter Svadde. Married April 9, 1848 at Dal Church with Ole Pedersen Bøen—his future son-in-law's father—serving as witness.",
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
      "Born January 25, 1827 at Svadde in Dal parish, Tinn, to Gunnuf Torbjørnsen and Gunhild Østensdatter. Married John Nielsen Tveten on April 9, 1848 and raised nine children on Tveten farm.",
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
      "Father of John Nielsen Tveten; married Gro Jonsdatter Søum on May 31, 1814 at Dal Church and lived as a retired farmer (føderaadsmand) at Tveten in the 1865 census, age 77.",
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
      "Married Niels Gjermundsen on May 31, 1814 at Dal Church; mother of John Nielsen Tveten.",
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
      "Farmer at Svadde in Dal parish, Tinn; married Gunhild Østensdatter Ingulfsland on January 15, 1826.",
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
      "Married Gunnuf Torbjørnsen Svadde on January 15, 1826 at Dal Church; mother of Aaste Gunnufsdatter.",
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
      "Born in Fåberg and married Eli Nielsdatter of Bergsengstuen at Brøttum Church on November 15, 1821. Enumerated as a 70-year-old retired farmer at Bergsengstuen in 1865.",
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
      "Freeholder's daughter at Bergsengstuen in Brøttum; married Simen Jensen on November 15, 1821.",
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
    notes:
      "Lead via OSB Ardorf #1343 and OSB Reepsholt #6804 naming him as father of Johann Willms (b. March 27, 1818 Wiesede). Verify full OSB Reepsholt #6804 sheet and parish book.",
  },
];

export const NORTHERN_EUROPE_PARENT_CHILD: SeedParentChild[] = [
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
