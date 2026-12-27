import type { NewPersonRow } from "../schema";
import type { SeedArtifact, SeedSource } from "./artifacts";
import type { SeedParentChild, SeedUnion } from "./relations";

const piedmont = {
  isLiving: false,
  familySide: "rutar",
  birthCountry: "IT",
  deathCountry: "IT",
  confidence: "verified",
} as const;

const fsImg = (ark: string) =>
  `https://www.familysearch.org/ark:/61903/3:1:${ark}`;

export const PIEDMONT_PEOPLE: NewPersonRow[] = [
  {
    ...piedmont,
    id: "francesco-neirotti-torino",
    firstName: "Francesco",
    lastName: "Neirotti",
    sex: "Male",
    birthPlace: "Torino Province, Piedmont, Italy",
    deathDateText: "Between May 1842 and January 14, 1871",
    deathPlace: "Torino Province, Piedmont, Italy",
    occupation: "Ox-herder / Farmer (Bovaro)",
    story:
      "Son of Giovanni Neirotti, Francesco worked as a bovaro (ox-herder and tenant farmer) on the fertile plains ringing Turin in the Kingdom of Sardinia-Piedmont. He and his wife Teresa Malacarne lived in Nichelino when their son Giovanni Antonio was baptized in 1838, and in Borgaro Torinese when their son Giuseppe Antonio arrived on May 24, 1842—a baptismal register Francesco signed in his own hand. He passed away before Giuseppe's February 1871 wedding in Lingotto.",
  },
  {
    ...piedmont,
    id: "teresa-malacarne-neirotti",
    firstName: "Teresa",
    lastName: "Neirotti",
    maidenName: "Malacarne",
    sex: "Female",
    birthPlace: "Torino Province, Piedmont, Italy",
    deathDateText: "Between May 1842 and January 14, 1871",
    deathPlace: "Torino Province, Piedmont, Italy",
    story:
      "Born into the Malacarne family of Torino Province in Piedmont, Teresa married ox-herder Francesco Neirotti before March 1838 and raised her family in the agricultural communes just outside Turin. She gave birth to sons Giovanni Antonio in Nichelino (1838) and Giuseppe Antonio in Borgaro Torinese (May 24, 1842), whose descendants later crossed the Atlantic to Minnesota's Mesabi Iron Range. Teresa died before her son Giuseppe's marriage in early 1871.",
    notes:
      "Six original Italian civil and parish acts establish her surname as Malacarne, resolving the truncated 'Malara*' transcription on Giuseppe's 1929 Minnesota death index.",
  },
  {
    ...piedmont,
    id: "giovanni-neirotti-torino",
    firstName: "Giovanni",
    lastName: "Neirotti",
    sex: "Male",
    birthPlace: "Torino Province, Piedmont, Italy",
    deathDateText: "Before February 5, 1871",
    deathPlace: "Torino Province, Piedmont, Italy",
    story:
      "Earliest identified patriarch of the Neirotti line in the Turin countryside of Piedmont, living during the late eighteenth and early nineteenth centuries under the House of Savoy. He was the father of ox-herder Francesco Neirotti and paternal grandfather of Giuseppe Antonio Neirotti, who honored his memory as 'fu Giovanni' on his February 5, 1871 marriage register in the parish of Lingotto.",
  },
  {
    ...piedmont,
    id: "domenico-bretto-montanaro",
    firstName: "Domenico",
    lastName: "Bretto",
    sex: "Male",
    birthPlace: "Montanaro, Torino, Piedmont, Italy",
    birthLat: 45.233,
    birthLng: 7.855,
    deathDateText: "Before June 26, 1848",
    deathPlace: "Montanaro, Torino, Piedmont, Italy",
    story:
      "Born in the Canavese town of Montanaro northeast of Turin, Domenico married Maria Ferrero and established his household in the shadow of the Alpine foothills. Together they raised their son Angelo Bretto (born c. 1824–1825), whose daughter Maria would eventually bring the Bretto lineage to Hibbing, Minnesota. Domenico passed away in Montanaro before June 1848, when his son's first child was brought to the font.",
  },
  {
    ...piedmont,
    id: "maria-ferrero-bretto",
    firstName: "Maria",
    lastName: "Bretto",
    maidenName: "Ferrero",
    sex: "Female",
    birthPlace: "Montanaro, Torino, Piedmont, Italy",
    birthLat: 45.233,
    birthLng: 7.855,
    deathDateText: "Between November 1855 and January 19, 1864",
    deathPlace: "Montanaro, Torino, Piedmont, Italy",
    story:
      "A native of Montanaro in Piedmont's Canavese district, Maria Ferrero married Domenico Bretto and became the mother of Angelo Bretto. Even after Domenico's death before 1848, she remained a steady presence in her grandchildren's lives, stepping forward at the parish church of Montanaro in November 1855 to present her grandson Angelo Domenico for baptism as his 'nonna paterna.' She died in Montanaro before Angelo's second marriage in January 1864.",
  },
  {
    ...piedmont,
    id: "antonio-cornelio-montanaro",
    firstName: "Antonio",
    lastName: "Cornelio",
    sex: "Male",
    birthPlace: "Torino Province, Piedmont, Italy",
    deathDateText: "Between November 1855 and November 14, 1860",
    deathPlace: "Torino Province, Piedmont, Italy",
    story:
      "Patriarch of the Cornelio (also rendered Carneglia or Cerneglio) family of Torino Province in northern Italy. He was the father of Maria Cornelio, who married Angelo Bretto and raised their family between Montanaro and the outskirts of Turin; parish registers show Antonio still living through his grandchildren's 1848 and 1855 baptisms before his death prior to November 14, 1860.",
  },
];

export const PIEDMONT_PARENT_CHILD: SeedParentChild[] = [
  {
    parentId: "francesco-neirotti-torino",
    childId: "fs-giuseppe-neirotti-g4ng-cqp",
    confidence: "verified",
  },
  {
    parentId: "teresa-malacarne-neirotti",
    childId: "fs-giuseppe-neirotti-g4ng-cqp",
    confidence: "verified",
  },
  {
    parentId: "giovanni-neirotti-torino",
    childId: "francesco-neirotti-torino",
    confidence: "verified",
  },
  {
    parentId: "domenico-bretto-montanaro",
    childId: "fs-angelo-bretto-gshs-r8s",
    confidence: "verified",
  },
  {
    parentId: "maria-ferrero-bretto",
    childId: "fs-angelo-bretto-gshs-r8s",
    confidence: "verified",
  },
  {
    parentId: "antonio-cornelio-montanaro",
    childId: "fs-maria-carneglia-gsh3-qf1",
    confidence: "verified",
  },
];

export const PIEDMONT_UNIONS: SeedUnion[] = [
  {
    id: "union-francesco-teresa-neirotti",
    person1Id: "francesco-neirotti-torino",
    person2Id: "teresa-malacarne-neirotti",
    status: "married",
    confidence: "verified",
    notes:
      "Married before March 23, 1838 (baptism of eldest known son in Nichelino).",
  },
  {
    id: "union-domenico-maria-bretto",
    person1Id: "domenico-bretto-montanaro",
    person2Id: "maria-ferrero-bretto",
    status: "married",
    confidence: "verified",
  },
];

export const PIEDMONT_ARTIFACTS: SeedArtifact[] = [
  {
    id: "art-review-neirotti-bretto-marriage-1871",
    title:
      "Giuseppe Antonio Neirotti and Maria Bretto — 1871 Torino & Lingotto marriage",
    description:
      "Civil marriage act #116 (Torino/Collegno) and Lingotto parish marriage act #3 establish the February 5, 1871 wedding, all four Gen 6 parents, and both paternal grandfathers.",
    artifactType: "marriage_record",
    mimeType: "text/plain",
    year: 1871,
    dateText: "February 5, 1871",
    place: "Lingotto, Torino, Piedmont, Italy",
    repository:
      "Archivio Arcivescovile di Torino (Lingotto Act 3) & Tribunale di Torino (Act 116 / Collegno Act 5) / FamilySearch",
    transcription:
      "5 Febbraio 1871, Parrocchia di Lingotto: Neirotti Giuseppe Antonio, 28, nativo di Borgaro Torinese, dom. Collegno, figlio del fu Francesco del fu Giovanni e della Malacarne Teresa; e Bretto Maria, 21, nativa di Torino, dom. Lingotto, figlia del viv. Angelo del fu Domenico e della Cerneglio Maria. Signed: Neirotti Giuseppe.",
    analysis:
      "Established: clarifies that January 14, 1871 was only the civil publication, resolves Giuseppe's mother's true surname as Teresa Malacarne (not 'Malara*'), and extends both Neirotti and Bretto to Gen 7 (Giovanni Neirotti and Domenico Bretto).",
    sourceUrl: fsImg("3Q9M-CS8K-8PGJ"),
    personIds: [
      "fs-giuseppe-neirotti-g4ng-cqp",
      "fs-maria-bretto-g4ng-hs7",
      "francesco-neirotti-torino",
      "teresa-malacarne-neirotti",
      "giovanni-neirotti-torino",
      "fs-angelo-bretto-gshs-r8s",
      "fs-maria-carneglia-gsh3-qf1",
      "domenico-bretto-montanaro",
    ],
  },
  {
    id: "art-review-giuseppe-neirotti-baptism-1842",
    title: "Giuseppe Antonio Neirotti — 1842 Borgaro Torinese baptism",
    description:
      "Original parish act #20 establishes Giuseppe Antonio Neirotti's birth and baptism on May 24, 1842 in Borgaro Torinese to Francesco Neirotti and Teresa Malacarne.",
    artifactType: "birth_record",
    mimeType: "text/plain",
    year: 1842,
    dateText: "May 24, 1842",
    place: "Borgaro Torinese, Torino, Piedmont, Italy",
    repository:
      "Parrocchia di Maria Vergine Assunta, Borgaro Torinese, Act 20 / FamilySearch",
    transcription:
      "24 Maggio 1842: Giuseppe Antonio Neirotti, figlio di Francesco Neirotti (bovaro, dom. Borgaro Torinese, signed Francesco Neirotti) e di Teresa Malacarne.",
    analysis:
      "Established exact birth date and village, replacing the earlier 'April 1842, Turin' estimate.",
    sourceUrl: fsImg("3Q9M-CS6W-PSQ5-W"),
    personIds: [
      "fs-giuseppe-neirotti-g4ng-cqp",
      "francesco-neirotti-torino",
      "teresa-malacarne-neirotti",
    ],
  },
  {
    id: "art-review-maria-bretto-baptism-1850",
    title: "Maria Bretto — 1850 Pozzo di Strada (Torino) baptism",
    description:
      "Original parish act #17 establishes Maria Bretto's birth on April 3, 1850 in Pozzo di Strada, Torino, distinguishing her from older sister Maria Cattarina Bretto (b. 1848 Montanaro).",
    artifactType: "birth_record",
    mimeType: "text/plain",
    year: 1850,
    dateText: "April 3, 1850",
    place: "Pozzo di Strada, Torino, Piedmont, Italy",
    repository:
      "Parrocchia della Natività di Maria Vergine (Pozzo di Strada), Torino, Act 17 / FamilySearch",
    analysis:
      "Established exact birth date (matching her 1871 civil marriage act and 'nativa di Pozzo di Strada' on daughter Teresa's 1888 Caselle baptism), superseding 'about June 1849' and separating her from sister Maria Cattarina Bretto (m. Domenico Milano 1880, d. 1912 Montalenghe).",
    sourceUrl: fsImg("3Q9M-CS8K-FJSM"),
    personIds: [
      "fs-maria-bretto-g4ng-hs7",
      "fs-angelo-bretto-gshs-r8s",
      "fs-maria-carneglia-gsh3-qf1",
    ],
  },
  {
    id: "art-review-angelo-bretto-montanaro-1864",
    title:
      "Angelo Bretto — 1864 Montanaro second marriage & children's baptisms",
    description:
      "Montanaro parish marriage act #9 (January 19, 1864) and 1848–1860 baptisms establish Angelo's parents Domenico Bretto & Maria Ferrero, Maria Cornelio's father Antonio Cornelio, and Maria's 1860–1864 death window.",
    artifactType: "marriage_record",
    mimeType: "text/plain",
    year: 1864,
    dateText: "January 19, 1864",
    place: "Montanaro, Torino, Piedmont, Italy",
    repository:
      "Parrocchia dell'Assunta e San Nicolao, Montanaro, Act 9 / FamilySearch",
    transcription:
      "19 Gennajo 1864: Bretto Angelo, d'anni 39, nativo di Montanaro, figlio del fu Domenico e della fu Maria Ferrero, già vedovo di Cornelio Maria, sposò Maria Viola.",
    analysis:
      "Established Gen 7 parents Domenico Bretto & Maria Ferrero (corroborated by 1855 baptism naming 'Maria Ferreri nonna paterna') and narrows Maria Cornelio's death to Nov 14, 1860 – Jan 19, 1864.",
    sourceUrl: fsImg("3Q9M-CS8K-XSNN-Z"),
    personIds: [
      "fs-angelo-bretto-gshs-r8s",
      "fs-maria-carneglia-gsh3-qf1",
      "domenico-bretto-montanaro",
      "maria-ferrero-bretto",
      "antonio-cornelio-montanaro",
    ],
  },
];

export const PIEDMONT_SOURCES: SeedSource[] = PIEDMONT_ARTIFACTS.map((a) => ({
  id: a.id.replace(/^art-/, "src-"),
  artifactId: a.id,
  personId: a.personIds[0],
  title: a.title,
  repository: a.repository ?? "Archive",
  url: a.sourceUrl,
  verified: true,
}));
