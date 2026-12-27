import type { NewPersonRow } from "../schema";
import type { SeedArtifact, SeedSource } from "./artifacts";
import type { SeedParentChild } from "./relations";

const giuseppe = "fs-giuseppe-maracchini-gz8f-2n8";
const clara = "fs-clara-neirotti-gz8f-flr";
const luigi = "luigi-maracchini-montelago";
const maria = "maria-baiocco-montelago";
const bartolomeo = "bartolomeo-maracchini-montelago";
const blasi = "maria-blasi-montelago";
const angelo = "angelo-baiocco-sassoferrato";
const caterina = "caterina-franceschini-sassoferrato";
const domenico = "domenico-maracchini-montelago";
const oliva = "oliva-vitaletti-sassoferrato";
const place = "Sassoferrato, Ancona, Marche, Italy";
const italy = { birthCountry: "IT", birthPlace: place } as const;
const local = { deathCountry: "IT", deathPlace: place } as const;
const deceased = {
  isLiving: false,
  familySide: "rutar",
  confidence: "verified",
} as const;

export const MARACCHINI_PEOPLE: NewPersonRow[] = [
  {
    ...deceased,
    ...italy,
    ...local,
    id: luigi,
    firstName: "Luigi",
    lastName: "Maracchini",
    sex: "Male",
    birthYear: 1842,
    birthMonth: 10,
    birthDay: 20,
    birthDateText: "October 20, 1842",
    deathYear: 1926,
    deathMonth: 3,
    deathDay: 19,
    deathDateText: "March 19, 1926",
    occupation: "Farmer",
    story:
      "Born October 20, 1842 in Montelago, Sassoferrato in the Apennine hills of Marche to Bartolomeo Maracchini and Maria Blasi. Farmed in Sassoferrato alongside his wife Maria Baiocco and raised sons Giuseppe, Alessandro, and Bartolomeo, who emigrated to Minnesota's Mesabi Iron Range in the early 1900s; Luigi lived to age 83, dying March 19, 1926 in Sassoferrato.",
  },
  {
    ...deceased,
    ...italy,
    ...local,
    id: maria,
    firstName: "Maria",
    lastName: "Baiocco",
    sex: "Female",
    deathYear: 1923,
    deathMonth: 8,
    deathDay: 20,
    deathDateText: "August 20, 1923",
    story:
      "Daughter of Angelo Baiocco and Caterina Franceschini of Sassoferrato, Marche. Married Montelago farmer Luigi Maracchini and raised sons including Giuseppe Maracchini (who joined his brothers in Hibbing, Minnesota via the S.S. Moltke in 1906); died August 20, 1923 in Sassoferrato at age 76.",
    notes:
      "Death act gives age 76; precise birth date not yet checked. Names appear as Maria Baiocco in her death act and Giuseppe's birth act.",
  },
  {
    ...deceased,
    ...italy,
    ...local,
    id: bartolomeo,
    firstName: "Bartolomeo",
    lastName: "Maracchini",
    sex: "Male",
    deathYear: 1879,
    deathMonth: 10,
    deathDay: 22,
    deathDateText: "October 22, 1879",
    occupation: "Farmer",
    story:
      "Son of Domenico Maracchini and Oliva Vitaletti; nineteenth-century Apennine farmer in Montelago, Sassoferrato, Marche. Married Maria Blasi and fathered Luigi Maracchini (born 1842), living through Italian unification before his death October 22, 1879 in Sassoferrato.",
  },
  {
    ...deceased,
    id: blasi,
    firstName: "Maria",
    lastName: "Blasi",
    sex: "Female",
    story:
      "Wife of Montelago farmer Bartolomeo Maracchini and mother of Luigi Maracchini (born October 20, 1842 in Sassoferrato, Marche). Recorded as deceased by 1871 in Sassoferrato civil records, she anchors the Apennine roots of the Maracchini line.",
    notes:
      "Named in Luigi's birth certificate and death act. The birth certificate describes her as deceased in 1871.",
  },
  {
    ...deceased,
    id: angelo,
    firstName: "Angelo",
    lastName: "Baiocco",
    sex: "Male",
    occupation: "Farmer",
    story:
      "Nineteenth-century farmer of Sassoferrato, Ancona, in the Marche region of central Italy. Husband of Caterina Franceschini and father of Maria (Baiocco) Maracchini, named in Sassoferrato civil vital records.",
  },
  {
    ...deceased,
    id: caterina,
    firstName: "Caterina",
    lastName: "Franceschini",
    sex: "Female",
    story:
      "Resident of Sassoferrato, Marche, Italy; wife of farmer Angelo Baiocco and mother of Maria (Baiocco) Maracchini, whose children carried the family's Apennine heritage to Minnesota's Iron Range.",
  },
  {
    ...deceased,
    id: domenico,
    firstName: "Domenico",
    lastName: "Maracchini",
    sex: "Male",
    occupation: "Farmer",
    story:
      "Early nineteenth-century farmer of Montelago, Sassoferrato, Marche—the earliest documented patriarch of the Maracchini line in the archive. Husband of Oliva Vitaletti and father of Bartolomeo Maracchini (d. 1879).",
  },
  {
    ...deceased,
    id: oliva,
    firstName: "Oliva",
    lastName: "Vitaletti",
    sex: "Female",
    story:
      "Wife of Montelago farmer Domenico Maracchini and mother of Bartolomeo Maracchini in Sassoferrato, Ancona, Marche—the earliest documented matriarch on the Maracchini branch.",
  },
];

export const MARACCHINI_PARENT_CHILD: SeedParentChild[] = [
  // Established by Giuseppe's Oct 16, 1906 S.S. Moltke manifest (Sassoferrato -> wife Clara Neirotti, Hibbing)
  // and brother Bartolomeo's Sept 1903 La Savoie manifest (Sassoferrato -> brothers Gppe & Alesdro, Hibbing).
  { parentId: luigi, childId: giuseppe, confidence: "verified" },
  { parentId: maria, childId: giuseppe, confidence: "verified" },
  { parentId: bartolomeo, childId: luigi },
  { parentId: blasi, childId: luigi },
  { parentId: angelo, childId: maria },
  { parentId: caterina, childId: maria },
  { parentId: domenico, childId: bartolomeo },
  { parentId: oliva, childId: bartolomeo },
];

const fs = (image: string) =>
  `https://www.familysearch.org/ark:/61903/3:1:${image}`;
const sassoferrato =
  "Sassoferrato civil registration, Archivio di Stato di Ancona / FamilySearch";

export const MARACCHINI_ARTIFACTS: SeedArtifact[] = [
  {
    id: "art-review-maracchini-death-1923",
    artifactType: "death_record",
    mimeType: "text/plain",
    title: "Gios Marachino — Dawson death certificate",
    year: 1923,
    dateText: "February 8, 1923",
    place: "Dawson, Colfax County, New Mexico",
    description:
      "New Mexico death certificate no. 136 documents his work at Phelps-Dodge, death in the mine explosion, and burial on February 11.",
    repository:
      "New Mexico Department of Health, Colfax County, registered no. 136 / FamilySearch",
    transcription:
      "Gios Marachino … Nov. 4, 1877 … Sanaforato, Italy … Mach. coal contractor … Phelps-Dodge Corp. … Employment application … Accidental death in mine explosion.",
    analysis:
      "Established: death and burial details. The birth fields are attributed to an employment application, and parents are unknown on this record. The birth date differs by two days from the Sassoferrato act; the latter was filed November 4 but records birth November 2. Do not treat the ambiguous spouse field as proof of another marriage.",
    sourceUrl: fs("3Q9M-C9TK-RS12-W"),
    personIds: [giuseppe],
  },
  {
    id: "art-review-maracchini-birth-1877",
    artifactType: "birth_record",
    mimeType: "text/plain",
    title: "Giuseppe Maracchini — Montelago birth act (probable Dawson match)",
    year: 1877,
    dateText: "November 2, 1877 (registered November 4)",
    place: `Montelago, ${place}`,
    description:
      "Act 278 names Giuseppe, son of farmer Luigi Maracchini and Maria Baiocco, born in Montelago.",
    repository: `${sassoferrato}, Nati 1877, act 278, fol. 94`,
    transcription:
      "Maracchini Luigi, di anni trentacinque … del dì due del corrente mese … via Montelago … da Baiocco Maria sua moglie … Giuseppe.",
    translation:
      "Luigi Maracchini, 35, reported that his wife Maria Baiocco gave birth to Giuseppe on the second of that month at their home in Montelago.",
    analysis:
      "Established for the Italian child; strong but provisional link to the Dawson miner through name, approximate locality and the matching registration date. FamilySearch misindexes the mother as Maria Basili and points to a later folio; the original reads Baiocco, corroborated by Alessandro's birth extract and her death act.",
    sourceUrl: fs("3QS7-89QS-BBK5"),
    personIds: [giuseppe, luigi, maria],
  },
  {
    id: "art-review-luigi-birth-certificate",
    artifactType: "birth_record",
    mimeType: "text/plain",
    title: "Luigi Maracchini — birth certificate filed with marriage papers",
    year: 1871,
    place,
    description:
      "An official certificate issued June 23, 1871 records Luigi's birth on October 20, 1842. He lived in the parish of Montelago, son of Bartolomeo and the late Maria Blasi.",
    repository: `${sassoferrato}, marriage attachments, frame 504`,
    analysis:
      "The certified population-register entry and Luigi's 1926 death act agree on his parents. Prefer the exact birth date here to the approximate 1843 from age at death.",
    sourceUrl: fs("3QS7-89Q3-6C6J"),
    personIds: [luigi, bartolomeo, blasi],
  },
  {
    id: "art-review-luigi-death-1926",
    artifactType: "death_record",
    mimeType: "text/plain",
    title: "Luigi Maracchini — Sassoferrato death act",
    year: 1926,
    dateText: "March 19, 1926",
    place,
    description:
      "Luigi Maracchini died in the parish of Montelago, aged 83, son of Bartolomeo Maracchini and Maria Blasi, widower of Maria Baiocco.",
    repository: `${sassoferrato}, Morti 1926, act 62`,
    sourceUrl: fs("3QS7-L9QW-S3L7"),
    personIds: [luigi, bartolomeo, blasi, maria],
  },
  {
    id: "art-review-maria-baiocco-death",
    artifactType: "death_record",
    mimeType: "text/plain",
    title: "Maria Baiocco — Sassoferrato death act",
    year: 1923,
    dateText: "August 20, 1923",
    place,
    description:
      "Maria Baiocco, wife of Luigi Maracchini, died aged 76. The record names her parents Angelo Baiocco and Caterina Franceschini.",
    repository: `${sassoferrato}, Morti 1923, act 165`,
    sourceUrl: fs("3QS7-99QW-S1P"),
    personIds: [maria, luigi, angelo, caterina],
  },
  {
    id: "art-review-bartolomeo-death",
    artifactType: "death_record",
    mimeType: "text/plain",
    title: "Bartolomeo Maracchini — Sassoferrato death act",
    year: 1879,
    dateText: "October 22, 1879",
    place,
    description:
      "Luigi Maracchini reported the death of Bartolomeo, 73, on Via Montelago. The act names Bartolomeo's parents Domenico Maracchini and Oliva Vitaletti.",
    repository: `${sassoferrato}, Morti 1879, act 148`,
    sourceUrl: fs("3QS7-89Q3-8WLS"),
    personIds: [bartolomeo, luigi, domenico, oliva],
  },
  {
    id: "art-review-clara-neirotti-arrival",
    artifactType: "ship_manifest",
    mimeType: "text/plain",
    title: "Clara Neirotti — La Champagne passenger manifest",
    year: 1900,
    dateText: "May 6, 1900 (manifest heading)",
    place: "New York, United States",
    description:
      "The original manifest lists Maria Neirotti, Clara (15) and Teresa (11), last residence Caselle, bound for Duluth. It names Maria's husband as their destination contact.",
    repository:
      "New York passenger lists / FamilySearch, La Champagne, p. 185, lines 27–29",
    sourceUrl: fs("3Q9M-C9TH-N9CX-9"),
    personIds: [clara],
    analysis:
      "Strong probable match: Teresa later appears in the Hibbing Neirotti household as Teresa Romani, and Clara's son named Romani as his uncle. The companion arrival card says May 7 rather than the May 6 in the manifest heading. Caselle is last residence, not necessarily birthplace.",
  },
  {
    id: "art-review-clara-neirotti-baptism",
    artifactType: "birth_record",
    mimeType: "text/plain",
    title: "Clara Neirotti — Santa Caterina baptism (probable Dawson match)",
    year: 1884,
    dateText: "October 6, 1884",
    place: "Robassomero, Turin, Piedmont, Italy",
    description:
      "Act 30 records birth and baptism on October 6, 1884. The father is Giuseppe Neirotti, son of the late Francesco; the mother is Maria, daughter of Angelo, whose surname appears as Bretti.",
    repository:
      "Santa Caterina parish, Robassomero, 1884 baptisms, act 30 / FamilySearch",
    sourceUrl: fs("3Q9M-CS8G-FS67-6"),
    personIds: [clara],
    analysis:
      "Names and date support the identification, but keep the immigration and family links provisional pending a U.S. marriage or another direct linking record. The original does not say Francesco was Clara's father; he was her paternal grandfather.",
  },
];

export const MARACCHINI_SOURCES: SeedSource[] = MARACCHINI_ARTIFACTS.map(
  (record) => ({
    id: record.id.replace(/^art-/, "src-"),
    artifactId: record.id,
    personId: record.personIds[0],
    title: record.title,
    repository: record.repository ?? "Archive",
    url: record.sourceUrl,
    verified: ![
      "art-review-maracchini-birth-1877",
      "art-review-clara-neirotti-arrival",
      "art-review-clara-neirotti-baptism",
    ].includes(record.id),
  }),
);
