import type { NewPersonRow } from "../schema";
import type { SeedArtifact, SeedSource } from "./artifacts";
import type { SeedParentChild, SeedUnion } from "./relations";

const side = { isLiving: false, familySide: "koopman" } as const;
const dutch = { ...side, birthCountry: "NL" } as const;

export const REVIEW_PEOPLE: NewPersonRow[] = [
  {
    isLiving: false,
    familySide: "rutar",
    confidence: "verified",
    id: "luca-petroni-cagli",
    firstName: "Luca",
    lastName: "Petroni",
    sex: "Male",
    birthPlace: "Cagli, Pesaro e Urbino, Marche, Italy",
    birthCountry: "IT",
    story:
      "Named as the late father of Vitale Petroni (1808–1892) in Cagli Morti 1892, act 189.",
  },
  {
    isLiving: false,
    familySide: "rutar",
    confidence: "verified",
    id: "maria-rovelli-cagli",
    firstName: "Maria",
    lastName: "Rovelli",
    maidenName: "Rovelli",
    sex: "Female",
    birthPlace: "Cagli, Pesaro e Urbino, Marche, Italy",
    birthCountry: "IT",
    story:
      "Named as the late mother of Vitale Petroni (1808–1892) in Cagli Morti 1892, act 189.",
  },
  {
    isLiving: false,
    familySide: "rutar",
    confidence: "verified",
    id: "donino-donini",
    firstName: "Donino",
    lastName: "Donini",
    sex: "Male",
    story:
      "Father of Giovanni Donini in the 1868 marriage act and 1922 death act; already deceased at Giovanni’s marriage.",
  },
  {
    isLiving: false,
    familySide: "rutar",
    confidence: "verified",
    id: "francesca-curati",
    firstName: "Francesca",
    lastName: "Curati",
    sex: "Female",
    story:
      "Named as Giovanni’s mother in his 1868 banns and marriage act. Antonia Donini’s 1881 death act also records Francesca and Donino as her parents.",
  },
  {
    isLiving: false,
    familySide: "rutar",
    confidence: "verified",
    id: "giuseppe-maestrini-pieia",
    firstName: "Giuseppe",
    lastName: "Maestrini",
    sex: "Male",
    story:
      "Father of Filomena Maestrini in her marriage and death acts; already deceased in March 1868.",
  },
  {
    isLiving: false,
    familySide: "rutar",
    confidence: "verified",
    id: "antonia-sciamanna-pieia",
    firstName: "Maria Antonia",
    lastName: "Sciamanna",
    maidenName: "Sciamanna",
    nickname: "Antonia",
    sex: "Female",
    story:
      "Mother of Filomena Maestrini (and son Luigi Maestrini, d. 1897) in Cagli civil marriage and death acts. Lived in Pieia, parish of Massa, and died between March 1868 and August 1897.",
    notes:
      "Provisional/conflicted death candidate: Cagli Morti 1887 act 157 (an_ud3071216) records 'Maria Vittoria Sciamanna', age 84, born & died Massa #40, widow of Giuseppe Maestrini, dau. of Annibale Sciamanna & Catterina Pajoncini. Given-name conflict ('Vittoria' vs 'Antonia') requires checking unindexed 1868–1874 Cagli Morti before attaching Annibale & Catterina.",
  },
  {
    id: "giovanni-donini",
    firstName: "Giovanni",
    lastName: "Donini",
    sex: "Male",
    isLiving: false,
    familySide: "rutar",
    confidence: "verified",
    birthYear: 1838,
    birthMonth: 10,
    birthDay: 21,
    birthDateText: "October 21, 1838",
    birthPlace: "Acquaviva, Cagli, Pesaro e Urbino, Marche, Italy",
    birthCountry: "IT",
    deathYear: 1922,
    deathMonth: 7,
    deathDay: 25,
    deathDateText: "July 25, 1922",
    deathPlace: "Acquaviva, Cagli, Pesaro e Urbino, Marche, Italy",
    deathCountry: "IT",
    notes:
      "The 1868 banns quote his official birth extract and name Francesca Curati as his mother, in agreement with his marriage act. The later death act’s Felice Sabbatini entry is retained as a conflicting informant statement.",
    story:
      "Named as Erminia Donini’s father and a resident of Cagli in her original 1892 marriage act.",
  },
  {
    id: "filomena-maestrini",
    firstName: "Filomena",
    lastName: "Maestrini",
    sex: "Female",
    isLiving: false,
    familySide: "rutar",
    confidence: "verified",
    birthYear: 1842,
    birthMonth: 9,
    birthDay: 16,
    birthDateText: "September 16, 1842",
    birthPlace: "Massa, Cagli, Pesaro e Urbino, Marche, Italy",
    birthCountry: "IT",
    deathYear: 1904,
    deathMonth: 9,
    deathDay: 8,
    deathDateText: "September 8, 1904",
    deathPlace: "Acquaviva, Cagli, Pesaro e Urbino, Marche, Italy",
    deathCountry: "IT",
    notes:
      "Exact date from the birth extract quoted in the 1868 banns; the parish extract itself was not located.",
    story:
      "Named as Erminia Donini’s mother and a resident of Cagli in her original 1892 marriage act.",
  },
  {
    id: "albert-slagter",
    firstName: "Albert",
    lastName: "Slagter",
    sex: "Male",
    isLiving: false,
    familySide: "koopman",
    confidence: "verified",
    story:
      "Nineteenth-century Groningen patriarch and husband of Gerritje Westra. Father of Jan Teunis Slagter (of Oldehove and Grijpskerk), whose 1912 voyage aboard the S.S. Rotterdam carried a thirteen-member Slagter family party from the northern Netherlands to Michigan and northwestern Iowa.",
  },
  {
    id: "gerritje-westra",
    firstName: "Gerritje",
    lastName: "Westra",
    sex: "Female",
    isLiving: false,
    familySide: "koopman",
    confidence: "verified",
    story:
      "Wife of Albert Slagter in northern Groningen and mother of Jan Teunis Slagter. Her descendants bridged the polder villages of Oldehove and Grijpskerk to Michigan's Dutch Belt and the farms of Pipestone County, Minnesota.",
  },
  {
    id: "anne-dijkstra",
    firstName: "Anne",
    lastName: "Dijkstra",
    sex: "Male",
    isLiving: false,
    familySide: "koopman",
    confidence: "verified",
    story:
      "Frisian-Groningen borderland resident who married Oudwoude native Pieterke Malda. Father of Lutske Dijkstra (born August 25, 1873 in Waarden, Grijpskerk), whose family later emigrated to the American Midwest with Jan Teunis Slagter.",
  },
  {
    id: "pieterke-malda",
    firstName: "Pieterke",
    lastName: "Malda",
    birthYear: 1839,
    birthMonth: 1,
    birthDay: 6,
    birthDateText: "January 6, 1839",
    birthPlace: "Oudwoude, Friesland, Netherlands",
    birthCountry: "NL",
    sex: "Female",
    isLiving: false,
    familySide: "koopman",
    confidence: "verified",
    story:
      "Born January 6, 1839 in Oudwoude, Kollumerland, Friesland, just west of the Groningen provincial line. Married Anne Dijkstra and raised daughter Lutske Dijkstra (born 1873 in Waarden, Grijpskerk), linking Friesland's rural parishes to the Slagter and Jasper families of Minnesota.",
  },
  {
    id: "henry-siddle",
    firstName: "Henry",
    middleName: "Joshua",
    lastName: "Siddle",
    sex: "Male",
    isLiving: false,
    birthYear: 1879,
    birthMonth: 11,
    birthDay: 8,
    birthDateText: "November 8, 1879",
    birthPlace: "Lamar County, Texas",
    birthCountry: "US",
    birthLat: 33.66,
    birthLng: -95.55,
    deathYear: 1909,
    deathMonth: 2,
    deathDay: 18,
    deathDateText: "February 18, 1909",
    deathPlace: "Lamar County, Texas",
    deathCountry: "US",
    familySide: "sparks",
    confidence: "verified",
    factVerifications: {
      name: "confirmed",
      birth: "confirmed",
      death: "confirmed",
    },
    story:
      "Born November 8, 1879 in Texas to Joshua Hudson Siddall Jr. and Melissa Braddock (brother of Virgil Siddle); enumerated as infant 'Joshua' in 1880 and newlywed farmer 'H. J. Siddle' with wife Bessie Goodwin in Lamar County in 1900. Father of Ethel Carrie, Richard Elmer, Edye Lorene, and Lily Beatrice Siddle; died young on February 18, 1909 at age twenty-nine.",
    notes:
      "Middle name Joshua established by 1880 census & Carrie's 1972 TX death cert. Exact dates Nov 8, 1879 – Feb 18, 1909 independently confirmed by Aunt Betty Ruth (Wester) Groff's handwritten Siddle family record (matching cemetery memorials).",
  },
  {
    ...dutch,
    id: "andrew-slagter",
    firstName: "Andrew",
    nickname: "Anne (Dutch birth name)",
    lastName: "Slagter",
    sex: "Male",
    birthYear: 1896,
    birthMonth: 5,
    birthDay: 6,
    birthDateText: "May 6, 1896",
    birthPlace: "Niehove, Oldehove, Groningen, Netherlands",
    deathYear: 1955,
    deathMonth: 10,
    deathDay: 12,
    deathDateText: "October 12, 1955",
    deathPlace: "Pipestone, Minnesota",
    deathCountry: "US",
    confidence: "verified",
    story:
      "Jeannette Jasper's father. His 1917 draft card records him farming for his father in Georgetown Township, Ottawa County, Michigan. By 1925 he and Katie were raising their daughters in O'Brien County, Iowa. His father booked a family party on the SS Rotterdam in May 1912, consistent with his 1930 census report.",
  },
  {
    ...dutch,
    id: "katie-oosterhuis-slagter",
    firstName: "Katie",
    lastName: "Slagter",
    maidenName: "Oosterhuis",
    sex: "Female",
    nickname: "Trientje (Dutch birth name)",
    birthPlace: "Slochteren, Groningen, Netherlands",
    birthYear: 1899,
    birthMonth: 3,
    birthDay: 26,
    birthDateText: "March 26, 1899",
    confidence: "verified",
    story:
      "Born Trientje Oosterhuis to Jakob Oosterhuis and Hendrikje Tamminga. The 1925 Iowa census lists her with Andrew and their daughters. At age ten she traveled with her parents and younger sister on the Noordam, arriving in New York in May 1909, bound for Hospers, Iowa.",
    notes:
      "Slochteren birth act 95 supplies the birthplace, rather than Stedum as in the Iowa marriage index. Minnesota death index 1990-MN-001856 records January 1, 1990, not yet checked against the certificate.",
  },
  {
    ...dutch,
    id: "jakob-oosterhuis",
    firstName: "Jakob",
    lastName: "Oosterhuis",
    sex: "Male",
    birthPlace: "Leegkerk, Groningen, Netherlands",
    confidence: "verified",
    story:
      "Farmhand, age 28, when he married Hendrikje Tamminga in Stedum in 1898. The original Slochteren birth act names him as Katie Oosterhuis's father.",
  },
  {
    ...dutch,
    id: "hendrikje-tamminga",
    firstName: "Hendrikje",
    lastName: "Tamminga",
    sex: "Female",
    birthPlace: "Garmerwolde, Groningen, Netherlands",
    confidence: "verified",
    story:
      "Domestic servant, age 26, when she married Jakob Oosterhuis in Stedum in 1898. The original Slochteren birth act names her as Katie Oosterhuis's mother.",
  },
  {
    ...side,
    id: "freerk-oosterhuis",
    firstName: "Freerk",
    lastName: "Oosterhuis",
    sex: "Male",
    occupation: "Day laborer",
    confidence: "verified",
    story:
      "Nineteenth-century Groningen day laborer (*daglooner*) who married Trientje Leutscher. Father of farmhand Jakob Oosterhuis (born in Leegkerk), whose 1909 voyage aboard the S.S. Noordam brought the Oosterhuis family to Hospers, Iowa.",
  },
  {
    ...side,
    id: "trientje-leutscher",
    firstName: "Trientje",
    lastName: "Leutscher",
    sex: "Female",
    confidence: "verified",
    story:
      "Wife of Groningen day laborer Freerk Oosterhuis and mother of Jakob Oosterhuis. Her granddaughter Trientje ('Katie') Oosterhuis carried her given name across the Atlantic to Iowa and Minnesota.",
  },
  {
    ...side,
    id: "derk-tamminga",
    firstName: "Derk",
    lastName: "Tamminga",
    sex: "Male",
    occupation: "Day laborer",
    confidence: "verified",
    story:
      "Groningen day laborer (*daglooner*) and husband of Tiebegien Huisman. Father of Garmerwolde domestic servant Hendrikje Tamminga, who married Jakob Oosterhuis in Stedum in 1898 before sailing to America in 1909.",
  },
  {
    ...side,
    id: "tiebegien-huisman",
    firstName: "Tiebegien",
    lastName: "Huisman",
    sex: "Female",
    confidence: "verified",
    story:
      "Wife of Groningen day laborer Derk Tamminga and mother of Hendrikje Tamminga (married in Stedum in 1898), connecting the rural villages around Garmerwolde to the Slagter and Jasper line in Minnesota.",
  },
  {
    ...dutch,
    id: "jan-slagter-oldehove",
    firstName: "Jan",
    middleName: "Teunis",
    lastName: "Slagter",
    sex: "Male",
    confidence: "verified",
    story:
      "Son of Albert Slagter and Gerritje Westra; served in the Dutch Regiment of Grenadiers and Jagers, whose commanding officer granted written permission for his marriage to Lutske Dijkstra. In May 1912 he booked passage from Grijpskerk aboard the S.S. Rotterdam for a party of thirteen bound for Grand Rapids, Michigan, launching the American branch of the Slagter family.",
  },
  {
    ...dutch,
    id: "lutske-dijkstra",
    firstName: "Lutske",
    lastName: "Dijkstra",
    sex: "Female",
    birthYear: 1873,
    birthMonth: 8,
    birthDay: 25,
    birthDateText: "August 25, 1873",
    birthPlace: "Waarden, Grijpskerk, Groningen, Netherlands",
    confidence: "verified",
    story:
      "Born August 25, 1873 in Waarden, municipality of Grijpskerk, Groningen to Anne Dijkstra and Pieterke Malda. Married former Grenadiers and Jagers soldier Jan Teunis Slagter and raised their family—including son Andrew ('Anne') Slagter—through the 1912 migration to Michigan and northwestern Iowa.",
    notes:
      "Grijpskerk birth act 84 resolves the 1872 memorial date and the Iowa index spelling Cutske Dykstra.",
  },
  {
    id: "joseph-anthony-maracchini",
    firstName: "Joseph",
    middleName: "Anthony",
    lastName: "Maracchini",
    sex: "Male",
    isLiving: false,
    birthYear: 1915,
    birthMonth: 2,
    birthDay: 28,
    birthDateText: "February 28, 1915",
    birthPlace: "Dawson, Colfax County, New Mexico",
    birthCountry: "US",
    familySide: "rutar",
    confidence: "verified",
    story:
      "The younger Joseph Maracchini, not the Dawson mine victim. Registered for the draft on October 16, 1940 in Hibbing and named G. H. Romani as his uncle. An Army enlistment index reports induction at Fort Snelling on May 29, 1941; the underlying record has not been checked.",
  },
];

export const REVIEW_PARENT_CHILD: SeedParentChild[] = [
  {
    parentId: "luca-petroni-cagli",
    childId: "fs-vitale-petroni-ghdf-cj7",
    confidence: "verified",
  },
  {
    parentId: "maria-rovelli-cagli",
    childId: "fs-vitale-petroni-ghdf-cj7",
    confidence: "verified",
  },
  {
    parentId: "donino-donini",
    childId: "giovanni-donini",
    confidence: "verified",
  },
  {
    parentId: "francesca-curati",
    childId: "giovanni-donini",
    confidence: "verified",
  },
  {
    parentId: "giuseppe-maestrini-pieia",
    childId: "filomena-maestrini",
    confidence: "verified",
  },
  {
    parentId: "antonia-sciamanna-pieia",
    childId: "filomena-maestrini",
    confidence: "verified",
  },
  {
    parentId: "giovanni-donini",
    childId: "fs-erminia-donini-g4km-cy4",
    confidence: "verified",
  },
  {
    parentId: "filomena-maestrini",
    childId: "fs-erminia-donini-g4km-cy4",
    confidence: "verified",
  },
  {
    parentId: "albert-slagter",
    childId: "jan-slagter-oldehove",
    confidence: "verified",
  },
  {
    parentId: "gerritje-westra",
    childId: "jan-slagter-oldehove",
    confidence: "verified",
  },
  {
    parentId: "anne-dijkstra",
    childId: "lutske-dijkstra",
    confidence: "verified",
  },
  {
    parentId: "pieterke-malda",
    childId: "lutske-dijkstra",
    confidence: "verified",
  },
  {
    parentId: "henry-siddle",
    childId: "fs-carrie-ethel-siddle-k41k-vyr",
    confidence: "verified",
  },
  {
    parentId: "fs-bessie-goodwin-khwf-h7n",
    childId: "fs-carrie-ethel-siddle-k41k-vyr",
    confidence: "verified",
  },
  {
    parentId: "andrew-slagter",
    childId: "jeanette-slagter-jasper",
    confidence: "verified",
  },
  {
    parentId: "katie-oosterhuis-slagter",
    childId: "jeanette-slagter-jasper",
    confidence: "verified",
  },
  {
    parentId: "jakob-oosterhuis",
    childId: "katie-oosterhuis-slagter",
    confidence: "verified",
  },
  {
    parentId: "hendrikje-tamminga",
    childId: "katie-oosterhuis-slagter",
    confidence: "verified",
  },
  {
    parentId: "freerk-oosterhuis",
    childId: "jakob-oosterhuis",
    confidence: "verified",
  },
  {
    parentId: "trientje-leutscher",
    childId: "jakob-oosterhuis",
    confidence: "verified",
  },
  {
    parentId: "derk-tamminga",
    childId: "hendrikje-tamminga",
    confidence: "verified",
  },
  {
    parentId: "tiebegien-huisman",
    childId: "hendrikje-tamminga",
    confidence: "verified",
  },
  {
    parentId: "jan-slagter-oldehove",
    childId: "andrew-slagter",
    confidence: "verified",
  },
  {
    parentId: "lutske-dijkstra",
    childId: "andrew-slagter",
    confidence: "verified",
  },
  {
    parentId: "fs-giuseppe-maracchini-gz8f-2n8",
    childId: "joseph-anthony-maracchini",
    confidence: "probable",
  },
  {
    parentId: "fs-clara-neirotti-gz8f-flr",
    childId: "joseph-anthony-maracchini",
    confidence: "probable",
  },
];

export const REVIEW_UNIONS: SeedUnion[] = [
  {
    id: "union-giovanni-filomena-cagli",
    person1Id: "giovanni-donini",
    person2Id: "filomena-maestrini",
    status: "married",
    startYear: 1868,
    startMonth: 3,
    startDateText: "March 1868 (likely March 29)",
    startPlace: "Cagli, Pesaro e Urbino, Marche, Italy",
    confidence: "verified",
    notes:
      "Marriage act 4 establishes the union. The date line appears to read March 29; the indexed date is not yet independently legible in the saved image.",
  },
  {
    id: "union-jan-lutske-slagter",
    person1Id: "jan-slagter-oldehove",
    person2Id: "lutske-dijkstra",
    status: "married",
    startYear: 1890,
    startMonth: 8,
    startDay: 9,
    startDateText: "August 9, 1890",
    startPlace: "Grijpskerk, Groningen, Netherlands",
    confidence: "verified",
  },
  {
    id: "union-andrew-katie-slagter",
    person1Id: "andrew-slagter",
    person2Id: "katie-oosterhuis-slagter",
    status: "married",
    confidence: "verified",
  },
  {
    id: "union-jakob-hendrikje-oosterhuis",
    person1Id: "jakob-oosterhuis",
    person2Id: "hendrikje-tamminga",
    status: "married",
    startYear: 1898,
    startMonth: 5,
    startDay: 18,
    startDateText: "May 18, 1898",
    startPlace: "Stedum, Groningen, Netherlands",
    confidence: "verified",
  },
];

const fsRecord = (ark: string) =>
  `https://www.familysearch.org/ark:/61903/1:1:${ark}`;
const dutchMarriage =
  "https://www.openarchieven.nl/gra:69503b15-76fa-be5f-5575-0d3acbdf930f";
const dawsonNews =
  "https://www.silogic.com/genealogy/Dawson/1923%20Feb%2015%20Dawson%20News%20-%20Explosion%20in%20No.%201%20Mine.jpg";

export const REVIEW_ARTIFACTS: SeedArtifact[] = [
  {
    id: "art-review-vitale-petroni-death-1892",
    title: "Vitale Petroni — Cagli death act (1892)",
    description:
      "Original Cagli Morti 1892 act 189 records Vitale Petroni's death at Castell'Onesto #8, age 84, naming parents Luca Petroni and Maria Rovelli.",
    artifactType: "death_record",
    mimeType: "text/plain",
    year: 1892,
    dateText: "August 1, 1892",
    place: "Castell'Onesto, Cagli, Pesaro e Urbino, Marche, Italy",
    repository:
      "Archivio di Stato di Pesaro, Sezione di Urbino; Cagli, Morti 1892, act 189, p. 82",
    transcription:
      "Castell'Onesto al numero otto … Petroni Vitale, di anni ottantaquattro, possidente … nato in Cagli, da fu Luca … e da fu Rovelli Maria … Vedovo di Petrelli Francesca.",
    analysis:
      "Established Gen 7 parents Luca Petroni & Maria Rovelli and proves Francesca Petrelli died before August 1, 1892.",
    sourceUrl: "https://antenati.cultura.gov.it/ark:/12657/an_ud3074843",
    personIds: [
      "fs-vitale-petroni-ghdf-cj7",
      "fs-francesca-petrelli-ghdf-cmf",
      "luca-petroni-cagli",
      "maria-rovelli-cagli",
    ],
  },
  {
    id: "art-review-anna-petroni-death-1908",
    title: "Anna Petroni — Cagli death act (1908)",
    description:
      "Original Cagli Morti 1908 act 265 records Anna Petroni's death at Acquaviva #36, age 72, naming parents Vitale Petroni and Francesca Petrelli and living husband Antonio Panichi.",
    artifactType: "death_record",
    mimeType: "text/plain",
    year: 1908,
    dateText: "December 13, 1908",
    place: "Acquaviva, Cagli, Pesaro e Urbino, Marche, Italy",
    repository:
      "Archivio di Stato di Pesaro, Sezione di Urbino; Cagli, Morti 1908, act 265, p. 123",
    transcription:
      "Acquaviva al numero trentasei … Petroni Anna, di anni settantadue, contadina … nata in Cagli, da fu Vitale … e da fu Petrelli Francesca … moglie di Panichi Antonio.",
    analysis:
      "Established death date, parentage, and proves Antonio Panichi was still alive on December 13, 1908 (died between Dec 14, 1908 and Feb 10, 1931).",
    sourceUrl: "https://antenati.cultura.gov.it/ark:/12657/an_ud3092885",
    personIds: [
      "fs-anna-petroni-ghdf-c9l",
      "fs-antonio-panichi-ghdf-z42",
      "fs-vitale-petroni-ghdf-cj7",
      "fs-francesca-petrelli-ghdf-cmf",
    ],
  },
  {
    id: "art-review-cagli-donini-banns",
    title:
      "Giovanni Donini and Filomena Maestrini — 1868 banns and birth extracts",
    artifactType: "marriage_record",
    mimeType: "text/plain",
    year: 1868,
    dateText: "March 12, 1868",
    place: "Cagli, Marche, Italy",
    repository:
      "Archivio di Stato di Pesaro, Sezione di Urbino, Cagli; Matrimoni, pubblicazioni 1868, act 11, pp. 10–11",
    sourceUrl:
      "https://antenati.cultura.gov.it/ark:/12657/an_ua3058553/0AAgkX9",
    personIds: [
      "giovanni-donini",
      "filomena-maestrini",
      "donino-donini",
      "francesca-curati",
      "giuseppe-maestrini-pieia",
      "antonia-sciamanna-pieia",
    ],
    description:
      "The banns name Donino Donini and Francesca Curati for Giovanni, and Giuseppe Maestrini and Antonia Sciamanna for Filomena. The continuation quotes the submitted birth extracts: October 21, 1838 and September 16, 1842, respectively.",
    analysis:
      "Continuation: https://antenati.cultura.gov.it/ark:/12657/an_ua3058553/w9JEPly. The banns and marriage agree on Francesca; both belong to the same marriage process, not two independent birth records. Corroborating household evidence comes from Antonia Donini’s death act. The underlying parish extracts were not viewed separately.",
  },
  {
    id: "art-review-antonia-donini-death",
    title: "Antonia Donini — Cagli death act",
    artifactType: "death_record",
    mimeType: "text/plain",
    year: 1881,
    dateText: "September 23, 1881",
    repository: "Cagli Morti 1881, act 187 / Antenati",
    sourceUrl: "https://antenati.cultura.gov.it/ark:/12657/an_ud3067186",
    personIds: ["francesca-curati", "donino-donini"],
    description:
      "Names Donino Donini and Francesca Curati as the parents of Antonia Donini of Acquaviva. Giuseppe Stroppa was one of the declarants.",
  },
  {
    id: "art-review-maria-donini-death",
    title: "Maria Donini — Cagli death act",
    artifactType: "death_record",
    mimeType: "text/plain",
    year: 1900,
    dateText: "December 25, 1900",
    repository: "Cagli Morti 1900, act 267 / Antenati",
    sourceUrl: "https://antenati.cultura.gov.it/ark:/12657/an_ud3084681",
    personIds: ["donino-donini", "giovanni-donini"],
    description:
      "Names Donino Donini and Felice Sabatini as the parents of Maria Donini, widow of Giuseppe Stroppa.",
    analysis:
      "Helps explain the appearance of Felice in the same extended family. The chronology of Donino’s marriages and the reason for Giovanni’s death-record discrepancy remain inferences.",
  },
  {
    id: "art-review-oosterhuis-noordam-arrival",
    title: "Katie Oosterhuis — named Noordam arrival manifest",
    artifactType: "ship_manifest",
    mimeType: "text/plain",
    year: 1909,
    dateText: "May 11, 1909",
    place: "New York, United States",
    repository:
      "New York passenger arrival lists, NARA T715 roll 1263, Noordam, lines 2–5 / FamilySearch",
    description:
      "Lists Jacob Oosterhuis, 39; wife Hendrikje, 37; and daughters Trientje, 10, and Tiebigie (as written), 6. Last residence Stedum; destination Hospers, Iowa. The ship sailed from Rotterdam May 1.",
    analysis:
      "The named manifest matches the four fares in the Rotterdam booking ledger. It establishes Katie’s 1909 arrival, superseding the 1912 year in the 1930 census.",
    sourceUrl: "https://www.familysearch.org/ark:/61903/3:1:3Q9M-C9TS-318V",
    personIds: [
      "katie-oosterhuis-slagter",
      "jakob-oosterhuis",
      "hendrikje-tamminga",
    ],
  },
  {
    id: "art-review-jasper-archer-birth-notice",
    title: "Slagter birth notices — De Volksvriend, Archer and Sanborn",
    artifactType: "newspaper",
    mimeType: "text/plain",
    year: 1924,
    dateText: "June 5, 1924",
    place: "Archer, O’Brien County, Iowa",
    repository:
      "De Volksvriend, June 5, 1924, page 3 / Sioux County newspaper archive",
    description:
      "The Archer column announces a baby girl at A. Slagter’s and says Grandmother Haak of Sanborn was helping. The Sanborn column identifies Andrew Slagter and places his family at Archer.",
    analysis:
      "Strong evidence for Archer as Jeannette’s birthplace when compared with the census household and Minnesota death index. The notice does not name the child or specify the exact birth location. The civil birth certificate is still open.",
    sourceUrl:
      "https://siouxcounty.advantage-preservation.com/Viewer/DownloadPDFFile?PubDateId=65531416",
    personIds: [
      "jeanette-slagter-jasper",
      "andrew-slagter",
      "katie-oosterhuis-slagter",
    ],
  },
  {
    id: "art-review-panichi-rex-1938",
    title: "Alipio and Rosa Panichi — 1938 return aboard the Rex",
    artifactType: "ship_manifest",
    mimeType: "text/plain",
    year: 1938,
    dateText: "June 8, 1938",
    place: "New York, United States",
    repository:
      "New York passenger lists, S.S. Rex, U.S. citizens list, sheet 1, lines 23–24 / FamilySearch",
    description:
      "Alipio and Rosa Panichi of Hibbing sailed from Naples on May 31 and arrived in New York on June 8, 1938, on the U.S. citizens list.",
    transcription:
      "Panichi, Alipio, 45; Deming, N.M., June 24th 1918. Panichi, Rosa, 33; Aug. 28th 1905, Hibbing, Minn.",
    analysis:
      "Established return trip, not first immigration. The manifest reports Alipio’s naturalization in Deming on June 24, 1918; seek the court record. Rosa’s reported birth year conflicts with 1904 on her cemetery record; the manifest and the Social Security index both report 1905, but the birth register is still needed.",
    sourceUrl: "https://www.familysearch.org/ark:/61903/3:1:33SQ-G5FQ-TKH",
    personIds: ["alipio-panichi", "rose-panichi"],
  },
  {
    id: "art-review-erminia-nati",
    title: "Erminia Teresa Donini — Cagli birth act",
    artifactType: "birth_record",
    mimeType: "text/plain",
    year: 1869,
    dateText: "November 28, 1869",
    repository:
      "Archivio di Stato di Pesaro, Sezione di Urbino, Cagli; Nati 1869, second copy, act 318, p. 258",
    sourceUrl:
      "https://antenati.cultura.gov.it/ark:/12657/an_ua3115835/5dVjKYY",
    personIds: [
      "fs-erminia-donini-g4km-cy4",
      "giovanni-donini",
      "filomena-maestrini",
      "donino-donini",
      "giuseppe-maestrini-pieia",
    ],
    description:
      "Erminia Teresa was born at 7 p.m. at La Madonna, in the parish of Acquaviva. The midwife recorded the parents as Giovanni Donini, 31, son of the late Donino, and Filomena Maestrini, 27, daughter of the late Giuseppe.",
    analysis:
      "The original gives the exact date, place, names and parentage; it supersedes the estimated birth year from the 1892 marriage act.",
  },
  {
    id: "art-review-donini-maestrini-marriage",
    title: "Giovanni Donini and Filomena Maestrini — Cagli marriage act",
    artifactType: "marriage_record",
    mimeType: "text/plain",
    year: 1868,
    dateText: "March 1868 (likely March 29)",
    repository:
      "Archivio di Stato di Pesaro, Sezione di Urbino, Cagli; Matrimoni 1868, act 4, pp. 7–8",
    sourceUrl:
      "https://antenati.cultura.gov.it/ark:/12657/an_ua3058786/LqMQqPR",
    personIds: [
      "giovanni-donini",
      "filomena-maestrini",
      "donino-donini",
      "francesca-curati",
      "giuseppe-maestrini-pieia",
      "antonia-sciamanna-pieia",
    ],
    description:
      "Giovanni of Acquaviva, age 30, was recorded as son of Donino Donini and Francesca Curati, both deceased. Filomena, age 26 and born in Massa, was recorded as daughter of the late Giuseppe Maestrini and Antonia Sciamanna of Pieia.",
    analysis:
      "The marriage and parent names are legible; the 29th is a provisional reading. The 1922 death act names a different mother for Giovanni.",
  },
  {
    id: "art-review-filomena-death",
    title: "Filomena Maestrini — Cagli death act",
    artifactType: "death_record",
    mimeType: "text/plain",
    year: 1904,
    dateText: "September 8, 1904",
    repository:
      "Archivio di Stato di Pesaro, Sezione di Urbino, Cagli; Morti 1904, act 170, p. 89",
    sourceUrl: "https://antenati.cultura.gov.it/ark:/12657/an_ud3088406",
    personIds: [
      "filomena-maestrini",
      "giovanni-donini",
      "giuseppe-maestrini-pieia",
      "antonia-sciamanna-pieia",
    ],
    description:
      "Filomena died aged 62 at Acquaviva no. 27. The act names her husband Giovanni and confirms her parents Giuseppe Maestrini and Antonia Sciamanna.",
    analysis: "The parent names agree with her 1868 marriage act.",
  },
  {
    id: "art-review-giovanni-death",
    title: "Giovanni Donini — Cagli death act",
    artifactType: "death_record",
    mimeType: "text/plain",
    year: 1922,
    dateText: "July 25, 1922",
    repository:
      "Archivio di Stato di Pesaro, Sezione di Urbino, Cagli; Morti 1922, act 90, p. 49",
    sourceUrl: "https://antenati.cultura.gov.it/ark:/12657/an_ud3105293",
    personIds: ["giovanni-donini", "filomena-maestrini", "donino-donini"],
    description:
      "Giovanni died aged 84 at Acquaviva no. 27, widower of Filomena. The informant gave his parents as Donino Donini and Felice Sabbatini.",
    analysis:
      "The death, spouse and father are corroborated. The later informant’s maternity claim is outweighed by Giovanni’s 1868 banns and marriage. A separate death act names Felice as the mother of Maria Donini; why Felice was named here cannot be proved.",
  },
  {
    id: "art-review-donini-panichi-marriage",
    title: "Pietro Panichi and Erminia Donini — Cagli marriage act",
    description:
      "Original civil act records the October 30, 1892 marriage in Cagli and names both spouses’ parents.",
    artifactType: "marriage_record",
    mimeType: "text/plain",
    year: 1892,
    dateText: "October 30, 1892",
    place: "Cagli, Pesaro e Urbino, Marche, Italy",
    repository:
      "Archivio di Stato di Pesaro, Sezione di Urbino; Cagli, Matrimoni 1892, act 59, p. 61",
    transcription:
      "Panichi Pietro, di anni ventotto, agricoltore, nato in Cagli, residente in Cagli, figlio di Antonio … e di Anna Petroni …; Donini Erminia, di anni ventitre, agricoltora, nata in Cagli, residente in Cagli, figlia di Giovanni … e di Maestrini Filomena …",
    translation:
      "Pietro Panichi, 28, farmer, born and resident in Cagli, son of Antonio and Anna Petroni; Erminia Donini, 23, farmer, born and resident in Cagli, daughter of Giovanni and Filomena Maestrini.",
    analysis:
      "Established: marriage, birthplace and parentage as recorded. Erminia’s age implies a birth about 1868–1869 but does not supply her exact birth date. Check Cagli births and the marriage attachments for the birth act.",
    sourceUrl:
      "https://antenati.cultura.gov.it/ark:/12657/an_ua3058924/wEoZaxr",
    personIds: [
      "fs-erminia-donini-g4km-cy4",
      "fs-pietro-panichi-ps3g-vfs",
      "giovanni-donini",
      "filomena-maestrini",
      "fs-antonio-panichi-ghdf-z42",
      "fs-anna-petroni-ghdf-c9l",
    ],
  },
  {
    id: "art-review-rutar-wwi",
    title: "Anton Rutar — signed 1917 draft card from Gilbert",
    description:
      "The original registration links Anton of Gilbert to the Hibbing man by his exact birth date and ties to the published draft call by serial and order numbers.",
    artifactType: "military",
    mimeType: "text/plain",
    year: 1917,
    dateText: "June 5, 1917",
    place: "Gilbert, St. Louis County, Minnesota",
    repository:
      "National Archives, M1509, roll MN68, St. Louis County Local Board 2 (J–Z), via FamilySearch",
    transcription:
      "Anton Rutar, 29, Gilbert, Minn.; May 14, 1888; birthplace: Libau [reading uncertain], Austria; an alien; farm laborer; mother and one sister solely dependent; single; previous military service: no. Serial 2012, order 299, precinct card 117.",
    analysis:
      "Established registration and identity: the exact birth date matches his signed 1942 card, and serial 2012/order 299 match the Eveleth News. The card gives a town spelling but not enough evidence to identify a modern locality or name either parent. Draft registration does not establish later military service.",
    sourceUrl:
      "https://www.familysearch.org/ark:/61903/3:1:33SQ-G18P-N7N?cc=1968530",
    personIds: ["anthony-rutar"],
  },
  {
    id: "art-review-heathfield-wisconsin-roster",
    title: "Charles Heathfield — 49th Wisconsin Infantry roster",
    description:
      "The Wisconsin Adjutant General's published roster places Charles Heathfield of Westfield in Company E, with enlistment and discharge dates in 1865.",
    artifactType: "military",
    mimeType: "text/plain",
    year: 1886,
    repository:
      "Roster of Wisconsin Volunteers, War of the Rebellion, vol. II, p. 855, via Internet Archive",
    transcription:
      "Heathfield, Charles. Westfield. Feb. 1, ’65. Disch. Sept. 9, ’65, disability.",
    analysis:
      "Established service in Company E in 1865. The retrospective state roster was compiled from service rolls; it does not document the earlier battles claimed by the county biography.",
    sourceUrl:
      "https://archive.org/details/rosterofwisconsi02wisco/page/n862/mode/1up",
    personIds: ["charles-heathfield"],
  },
  {
    id: "art-review-panichi-birth",
    title: "Alipio Panichi — Cagli birth act 406",
    description:
      "Born December 11, 1893 in a house at Acquaviva. Antonio Panichi reported the birth while Pietro was away; the act names mother Erminia Donini and father Pietro Panichi.",
    artifactType: "birth_record",
    mimeType: "text/plain",
    year: 1893,
    repository:
      "Archivio di Stato di Pesaro, Sezione di Urbino; Cagli, Nati, 1893, p. 273",
    sourceUrl: "https://antenati.cultura.gov.it/ark:/12657/an_ud3139774",
    personIds: [
      "fs-erminia-donini-g4km-cy4",
      "fs-pietro-panichi-ps3g-vfs",
      "alipio-panichi",
      "fs-antonio-panichi-ghdf-z42",
    ],
    analysis:
      "Established parentage and birth date. Erminia is described as a homemaker. The act does not give her age, maiden family, or birthplace.",
  },
  {
    id: "art-review-panichi-death",
    title: "Pietro Panichi — Cagli death act 18",
    description:
      "Pietro died at Acquaviva on February 10, 1931, age 66. His parents were the late Antonio Panichi and Anna Petroni; his wife was Erminia Donini.",
    artifactType: "death_record",
    mimeType: "text/plain",
    year: 1931,
    repository:
      "Archivio di Stato di Pesaro, Sezione di Urbino; Cagli, Morti, 1931, p. 11",
    sourceUrl: "https://antenati.cultura.gov.it/ark:/12657/an_ud3110480",
    personIds: [
      "fs-pietro-panichi-ps3g-vfs",
      "fs-erminia-donini-g4km-cy4",
      "fs-antonio-panichi-ghdf-z42",
      "fs-anna-petroni-ghdf-c9l",
    ],
    analysis:
      "Established: the original Cagli record distinguishes the place of death from Urbino, the archive section. Pietro was described as husband of Erminia, not widower. Their 1892 marriage act independently names all four parents.",
  },
  {
    id: "art-review-rutar-1920",
    title: "1920 census — Anton Ruter in Leiding Township (probable match)",
    description:
      "Anton Ruter, 31, single, a hired farm laborer with Frank Klink; the census lists Yugoslavia, Slovenian and an immigration year read as 1908.",
    artifactType: "census",
    mimeType: "text/plain",
    year: 1920,
    repository:
      "National Archives / FamilySearch, Leiding Township, ED 177, sheet 8B, line 64",
    sourceUrl: "https://www.familysearch.org/ark:/61903/1:1:MW1J-ZSN",
    personIds: ["anthony-rutar"],
    analysis:
      "Provisional identity based on age, name, language and the same township as the 1940 census. If this is the Hibbing man, the reported 1908 immigration year conflicts with the 1907 candidate manifest.",
  },
  {
    id: "art-review-eveleth-draft-call",
    title: "Anton Rutar of Gilbert — 1917 Eveleth district draft list",
    description:
      "The August 2 Eveleth News lists Anton Rutar of Gilbert, serial 2012, order 299, among those called to report.",
    artifactType: "newspaper",
    mimeType: "text/plain",
    year: 1917,
    repository:
      "The Eveleth News, August 2, 1917, p. 5 / Minnesota Digital Newspaper Hub",
    sourceUrl:
      "https://newspapers.mnhs.org/jsp/viewer.jsp?doc_id=fc18a54b-6677-45a2-ae64-057de3f61047/mnhi0031/1HMA3T5B/17080201",
    personIds: ["anthony-rutar"],
    analysis:
      "Established identity: serial 2012 and order 299 match his signed 1917 card, which gives his exact birth date. The call list does not show that he served; the 1950 census marks no U.S. service in either world war.",
  },
  {
    id: "art-review-slagter-birth",
    title: "Anne (Andrew) Slagter — Oldehove birth act",
    description:
      "Born May 6, 1896 in Niehove to Jan Teunis Slagter and Lutske Dijkstra.",
    artifactType: "birth_record",
    mimeType: "text/plain",
    year: 1896,
    repository: "Groninger Archieven, Oldehove act 38",
    sourceUrl:
      "https://www.openarchieven.nl/gra:572de4ab-ce9f-5475-9af1-8e246bb49252/en",
    personIds: ["andrew-slagter", "jan-slagter-oldehove", "lutske-dijkstra"],
    analysis:
      "Exact date and municipality match Andrew’s 1917 Michigan draft card; the Iowa marriage index names the same parents with spelling variants.",
  },
  {
    id: "art-review-slagter-marriage",
    title: "Jan Teunis Slagter and Lutske Dijkstra — Grijpskerk marriage",
    description:
      "The August 9, 1890 act names Albert Slagter and Gerritje Westra as Jan’s parents and Anne Dijkstra and Pieterke Malda as Lutske’s.",
    artifactType: "marriage_record",
    mimeType: "text/plain",
    year: 1890,
    repository: "Groninger Archieven, Grijpskerk act 27",
    sourceUrl:
      "https://www.openarchieven.nl/gra:808a9e99-ba71-db96-040c-f7bb570063ff/en",
    personIds: [
      "jan-slagter-oldehove",
      "lutske-dijkstra",
      "albert-slagter",
      "gerritje-westra",
      "anne-dijkstra",
      "pieterke-malda",
    ],
    analysis:
      "Original records consent of the commanding officer of the Regiment Grenadiers en Jagers. The act does not establish combat or campaign service.",
  },
  {
    id: "art-review-dijkstra-birth",
    title: "Lutske Dijkstra — Grijpskerk birth act",
    description:
      "Lutske was born August 25, 1873 in Waarden to Anne Dijkstra and Pieterke Malda.",
    artifactType: "birth_record",
    mimeType: "text/plain",
    year: 1873,
    repository: "Groninger Archieven, Grijpskerk act 84",
    sourceUrl:
      "https://www.openarchieven.nl/gra:6efdccf1-4646-5fbe-7228-c7e073b2277f/en",
    personIds: ["lutske-dijkstra", "anne-dijkstra", "pieterke-malda"],
    analysis: "The original resolves a conflicting 1872 memorial date.",
  },
  {
    id: "art-review-oosterhuis-birth",
    title: "Trientje (Katie) Oosterhuis — Slochteren birth act",
    description:
      "Born March 26, 1899 in Slochteren to Jakob Oosterhuis and Hendrikje Tamminga.",
    artifactType: "birth_record",
    mimeType: "text/plain",
    year: 1899,
    repository: "Groninger Archieven, Slochteren act 95",
    sourceUrl:
      "https://www.openarchieven.nl/gra:f4ce8581-cb64-a76c-7c8b-fa266a44910b/en",
    personIds: [
      "katie-oosterhuis-slagter",
      "jakob-oosterhuis",
      "hendrikje-tamminga",
    ],
    analysis:
      "Matches Katie’s exact date in Minnesota’s death index, with mother’s surname indexed as Taminga; the Iowa marriage index independently names both parents.",
  },
  {
    id: "art-review-slagter-passage",
    title: "Jan Slagter — SS Rotterdam passage booking",
    description:
      "May 11, 1912; Jan Slagter, Grijpskerk to Grand Rapids, Michigan; 13 fares, contract 1070.",
    artifactType: "ship_manifest",
    mimeType: "text/plain",
    year: 1912,
    repository: "Stadsarchief Rotterdam, HAL 318-04, reg. 885, fol. 43",
    sourceUrl:
      "https://www.openarchieven.nl/srt:4E5C6330-BD3A-4036-A766-7D21562DDF4A/en",
    personIds: ["jan-slagter-oldehove", "lutske-dijkstra", "andrew-slagter"],
    analysis:
      "Established booking for Jan. Andrew’s inclusion is plausible given the family party size and his census and draft card; the ledger does not name each passenger or establish arrival.",
  },
  {
    id: "art-review-oosterhuis-passage-1909",
    title: "Jacob Oosterhuis — SS Noordam passage booking",
    description:
      "May 1, 1909; Jacob Oosterhuis, Stedum to Hospers, Iowa; two adult and two half fares, contract 24109.",
    artifactType: "ship_manifest",
    mimeType: "text/plain",
    year: 1909,
    repository: "Stadsarchief Rotterdam, HAL 318-04, reg. 853, fol. 22",
    sourceUrl:
      "https://www.openarchieven.nl/srt:C0D9002D-7E66-4C69-B681-92C19A59E5A2/en",
    personIds: [
      "jakob-oosterhuis",
      "hendrikje-tamminga",
      "katie-oosterhuis-slagter",
    ],
    analysis:
      "The booking ledger only names Jacob; the separate named New York arrival manifest confirms Katie traveled with him.",
  },
  {
    id: "art-review-oosterhuis-passage-1904",
    title: "Freerke Oosterhuis — SS Noordam passage booking",
    description:
      "May 14, 1904; Freerke Oosterhuis, Groningen to Hospers, Iowa; three adult fares, contract 3466.",
    artifactType: "ship_manifest",
    mimeType: "text/plain",
    year: 1904,
    repository: "Stadsarchief Rotterdam, HAL 318-04, reg. 805, fol. 32",
    sourceUrl:
      "https://www.openarchieven.nl/srt:2F012F0B-19E3-4458-BDF6-830803227A9F/en",
    personIds: ["freerk-oosterhuis", "trientje-leutscher"],
    analysis:
      "Records a booking for Freerke, not a named roster for the party or evidence of completed arrival.",
  },
  {
    id: "art-review-siddle-obituary",
    title: "Carrie Ethel (Siddle Wester) Thomas — Cooper Review obituary",
    description:
      "Her obituary names Henry Siddle and Bessie Goodwin as her parents. It lists William Toon among her surviving siblings, not as her father.",
    artifactType: "obituary",
    mimeType: "text/plain",
    year: 1973,
    dateText: "January 4, 1973",
    place: "Cooper, Delta County, Texas",
    repository: "The Cooper Review, p. 6, via the Portal to Texas History",
    analysis:
      "Rejects the previous direct ancestry link to William Macklin Toon. Do not silently resolve Henry’s unclear middle name from online trees.",
    sourceUrl: "https://texashistory.unt.edu/ark:/67531/metapth1541384/m1/6/",
    personIds: [
      "fs-carrie-ethel-siddle-k41k-vyr",
      "henry-siddle",
      "fs-bessie-goodwin-khwf-h7n",
    ],
  },
  {
    id: "art-review-slagter-1925",
    title: "1925 Iowa state census — Andrew and Katie Slagter household",
    description:
      "The original schedule lists Andrew and Katie Slagter with daughters Henriette L. and Jenete L. in O'Brien County.",
    artifactType: "census",
    mimeType: "text/plain",
    year: 1925,
    place: "O'Brien County, Iowa",
    repository: "Iowa State Census / FamilySearch",
    transcription:
      "Slagter Andrew, head; Slagter Katie, wife; Slagter Henriette L., daughter; Slagter Jenete L. [spelling as read], daughter.",
    analysis:
      "Established: these two daughters appear with the couple. Andrew's 1955 death notice names the same daughters by their married names.",
    sourceUrl: fsRecord("QKQQ-Z84C"),
    personIds: [
      "andrew-slagter",
      "katie-oosterhuis-slagter",
      "jeanette-slagter-jasper",
    ],
  },
  {
    id: "art-review-slagter-1930",
    title: "1930 U.S. census — Slagter immigration year",
    description:
      "Andrew, a farmer, and Kate appear at the bottom of sheet 4A in Floyd Township.",
    artifactType: "census",
    mimeType: "text/plain",
    year: 1930,
    place: "Floyd Township, O'Brien County, Iowa",
    repository:
      "National Archives / FamilySearch, ED 71-13, sheet 4A, lines 49–50",
    transcription:
      "Andrew Slagter, 33, head, Netherlands, immigration 1912, farmer. Kate, 31, wife, Netherlands, immigration 1912.",
    analysis:
      "Andrew’s booking is consistent with 1912. Katie’s 1912 response is superseded by the named 1909 arrival record; why it was reported as 1912 is unknown.",
    sourceUrl: fsRecord("XMV8-C83"),
    personIds: ["andrew-slagter", "katie-oosterhuis-slagter"],
  },
  {
    id: "art-review-slagter-wwi",
    title: "Andrew Slagter — WWI draft registration",
    description:
      "Andrew signed his registration in Ottawa County, Michigan, on June 5, 1917.",
    artifactType: "military",
    mimeType: "text/plain",
    year: 1917,
    dateText: "June 5, 1917",
    place: "Georgetown Township, Ottawa County, Michigan",
    repository: "National Archives / FamilySearch",
    transcription:
      "Andrew Slagter; born May 6, 1896; Oldehove [as normalized], Netherlands; residence Jenison, Michigan; farming; employed by father. Prior military service: no.",
    analysis:
      "Established: draft registration, birthplace as declared, and work on his father's farm. The card does not name his father or establish military service.",
    sourceUrl: fsRecord("W47J-82ZM"),
    personIds: ["andrew-slagter"],
  },
  {
    id: "art-review-slagter-notice",
    title: "Andrew Slagter — 1955 death notice",
    description:
      "The scanned notice names Katie Oosterhuis Slagter and daughter Jeanette Jasper.",
    artifactType: "obituary",
    mimeType: "text/plain",
    year: 1955,
    place: "Pipestone, Minnesota",
    repository: "FamilySearch obituary clippings",
    transcription:
      "SLAGTER—Andrew; Oct. 12, 1955; Pipestone, Minn. Wife, Katie Slagter, née Oosterhuis; children: Mrs. Floyd Zienstra (Henrietta), Mrs. Dan Jasper (Jeanette).",
    analysis:
      "The clipping says “Dan,” not Donald. The 1950 Jasper census and the children's birth and obituary records independently identify Jeanette's husband as Donald Roy Jasper.",
    sourceUrl: fsRecord("QGPB-MNPC"),
    personIds: [
      "andrew-slagter",
      "katie-oosterhuis-slagter",
      "jeanette-slagter-jasper",
    ],
  },
  {
    id: "art-review-jasper-1950",
    title: "1950 U.S. census — Donald and Jeannette Jasper",
    description:
      "The Fountain Prairie schedule lists both spouses as Iowa-born and reports the Netherlands for both of Jeannette's parents in the sample questions.",
    artifactType: "census",
    mimeType: "text/plain",
    year: 1950,
    dateText: "April 12, 1950",
    place: "Fountain Prairie Township, Pipestone County, Minnesota",
    repository:
      "National Archives / FamilySearch, ED 59-7, sheet 5, lines 15–18",
    transcription:
      "Donald R. Jasper, head, 28, Iowa, farmer; Jeanette L., wife, 25, Iowa; father and mother both Netherlands (sample-line answers).",
    analysis:
      "Corrects the previously recorded Minnesota birth state. Contemporary newspaper notices point to Archer, Iowa; the civil birth act is still open.",
    sourceUrl: fsRecord("6FM5-XHTN"),
    personIds: [
      "donald-roy-jasper",
      "jeanette-slagter-jasper",
      "audrey-kay-koopman",
    ],
  },
  {
    id: "art-review-jasper-draft",
    title: "Donald Roy Jasper — 1942 draft registration",
    description:
      "Signed card distinguishes his Iowa birthplace from his Minnesota residence.",
    artifactType: "military",
    mimeType: "text/plain",
    year: 1942,
    dateText: "April 1, 1942 (board stamp April 2)",
    place: "Pipestone County, Minnesota",
    repository: "National Archives / FamilySearch",
    transcription:
      "Donald Roy Jasper; born June 14, 1921, Lyon, Iowa; residence Burke, Pipestone, Minnesota; contact James M. Jasper; employer Henry J. Brockhouse.",
    analysis:
      "Established: the registrant reported Lyon, Iowa, in the town-or-county field. The card alone does not establish an exact town or military service.",
    sourceUrl: fsRecord("QLFS-685N"),
    personIds: ["donald-roy-jasper", "james-jasper"],
  },
  {
    id: "art-review-oosterhuis-marriage",
    title: "Jakob Oosterhuis and Hendrikje Tamminga — Stedum marriage act",
    description:
      "Original civil marriage act no. 7 includes the couple's parents, birthplaces, and occupations.",
    artifactType: "marriage_record",
    mimeType: "text/plain",
    year: 1898,
    dateText: "May 18, 1898",
    place: "Stedum, Groningen, Netherlands",
    repository: "Groninger Archieven / AlleGroningers, Stedum, act 7",
    transcription:
      "Jakob Oosterhuis, oud achtentwintig jaren, van beroep boerenknecht, geboren te Leegkerk … zoon van Freerk Oosterhuis … en van Trientje Leutscher … Hendrikje Tamminga, oud zesentwintig jaren, van beroep dienstmeid, geboren te Garmerwolde … dochter van Derk Tamminga … en van Tiebegien Huisman.",
    translation:
      "Jakob Oosterhuis, 28, farmhand, born in Leegkerk, son of Freerk Oosterhuis and Trientje Leutscher; Hendrikje Tamminga, 26, domestic servant, born in Garmerwolde, daughter of Derk Tamminga and Tiebegien Huisman.",
    analysis:
      "Established for this couple's marriage and named parents. Original Slochteren birth act 95 separately names them as Katie’s parents.",
    sourceUrl: dutchMarriage,
    personIds: [
      "jakob-oosterhuis",
      "hendrikje-tamminga",
      "freerk-oosterhuis",
      "trientje-leutscher",
      "derk-tamminga",
      "tiebegien-huisman",
    ],
  },
  {
    id: "art-review-rutar-draft",
    title: "Anton Rutar — 1942 draft registration",
    description:
      "Signed Selective Service card records the name Anton, his May 14, 1888 birth and his home near Gheen.",
    artifactType: "military",
    mimeType: "text/plain",
    year: 1942,
    dateText: "April 27, 1942",
    place: "Gheen, St. Louis County, Minnesota",
    repository: "National Archives / FamilySearch, Local Board 6, Hibbing",
    transcription:
      "Anton Rutar; age 53; May 14, 1888; Austria; Township 64, Range 20, St. Louis, Minn.; mailing address Gheen; Mrs. Anton Rutar; self-employed.",
    analysis:
      "Established: registration and self-reported birth particulars. No village is recorded; draft registration is not military service.",
    sourceUrl: fsRecord("QKCC-69YZ"),
    personIds: ["anthony-rutar"],
  },
  {
    id: "art-review-rutar-1940",
    title: "1940 U.S. census — Tony and Wanda Rutar",
    description:
      "Leiding Township schedule records Tony as a farmer and includes Walter in the household.",
    artifactType: "census",
    mimeType: "text/plain",
    year: 1940,
    place: "Leiding Township, St. Louis County, Minnesota",
    repository: "National Archives / FamilySearch, ED 69-90, sheet 6A",
    transcription:
      "Rutar, Tony, head, 52, Austria, farmer; Wanda, wife, 48, Poland; Walter, son, 5, Minnesota.",
    analysis:
      "Established: household and reported countries. Different surnames among household members should not be normalized into assumed biological relationships.",
    sourceUrl: fsRecord("KS2Q-K1B"),
    personIds: [
      "anthony-rutar",
      "wanda-deleski-rutar",
      "walter-ferdinand-rutar",
    ],
  },
  {
    id: "art-review-maracchini-draft",
    title: "Joseph Anthony Maracchini — 1940 draft registration",
    description:
      "The younger Joseph's signed card independently anchors the family in Dawson and Hibbing.",
    artifactType: "military",
    mimeType: "text/plain",
    year: 1940,
    dateText: "October 16, 1940",
    place: "Hibbing, St. Louis County, Minnesota",
    repository: "National Archives / FamilySearch, Local Board 6, Hibbing",
    transcription:
      "Joseph Anthony Maracchini; born February 28, 1915, Dawson, New Mexico; G. H. Romani, uncle; employer Sam Marcucci.",
    analysis:
      "Established: identity, birthplace as declared, draft registration and named uncle. Not the elder Giuseppe/Joseph who died in Dawson.",
    sourceUrl: fsRecord("QLF3-NNWH"),
    personIds: ["joseph-anthony-maracchini"],
  },
  {
    id: "art-review-clara-death",
    title: "Clara Maracchini — 1919 New Mexico death certificate",
    description:
      "The visible certificate names Clara Marachini, a native of Italy, who died in Dawson on October 11, 1919.",
    artifactType: "document",
    mimeType: "text/plain",
    year: 1919,
    dateText: "October 11, 1919",
    place: "Dawson, Colfax County, New Mexico",
    repository: "New Mexico Department of Health / FamilySearch",
    transcription:
      "Clara Marachini … 11th day of Oct A.D. 1919 … Dawson … County of Colfax … age of 33 years … native of Italy.",
    analysis:
      "Established: death date and place. Conflicted: age 33 implies about 1886, while the cemetery transcription gives 1884. This visible sheet does not name her parents.",
    sourceUrl: fsRecord("FLYM-7NY"),
    personIds: ["fs-clara-neirotti-gz8f-flr"],
  },
  {
    id: "art-review-dawson-news",
    title: "The Dawson News — February 1923 mine disaster",
    description:
      "The contemporary front page lists Gios Marachino among the recovered victims after the February 8 explosion in Mine No. 1.",
    artifactType: "newspaper",
    mimeType: "text/plain",
    year: 1923,
    dateText: "February 15, 1923",
    place: "Dawson, Colfax County, New Mexico",
    repository: "The Dawson News, vol. III, no. 3, p. 1 / DiVecchio archive",
    transcription:
      "Explosion in No. 1 Mine … Bodies recovered: … Gios Marachino …",
    analysis:
      "Original notice plus granddaughter Roseann's 2006 account strongly identify the miner as Giuseppe (Joseph) Maracchini. Neither source establishes his parents or Italian birthplace.",
    sourceUrl: dawsonNews,
    personIds: ["fs-giuseppe-maracchini-gz8f-2n8"],
  },
];

export const REVIEW_SOURCES: SeedSource[] = [
  {
    id: "src-review-panichi-1909-arrival-index",
    personId: "alipio-panichi",
    title: "Alipio Panichi — La Provence, 1909 passenger-list index",
    repository: "New York, Book Indexes to Passenger Lists / FamilySearch",
    url: fsRecord("Q23L-VDJS"),
    verified: false,
    citation:
      "Lead: the handwritten index names Alipio alongside Arcangelo and Francesco Panichi. Need the original arrival manifest to identify the traveler and establish first arrival.",
  },
  ...REVIEW_ARTIFACTS.map((a) => ({
    id: a.id.replace(/^art-/, "src-"),
    personId: a.personIds[0],
    artifactId: a.id,
    title: a.title,
    repository: a.repository ?? "Archive",
    url: a.sourceUrl,
    verified: !["art-review-rutar-1920"].includes(a.id),
  })),
  {
    id: "src-review-slagter-marriage-index",
    personId: "andrew-slagter",
    title: "Andrew Slagter and Katie Oosterhuis — Iowa marriage index",
    repository: "FamilySearch",
    url: fsRecord("XJXN-NQB"),
    verified: false,
    citation:
      "Lead: index names Jan Slagter and Cutske Dykstra, and Jacob Oosterhuis and Hendrikje Tammings. Original not checked.",
  },
  {
    id: "src-review-jasper-death-index",
    personId: "jeanette-slagter-jasper",
    title: "Jeannette Lucille Jasper — Minnesota death index",
    repository: "FamilySearch",
    url: fsRecord("V47K-P3Y"),
    verified: false,
    citation:
      "Provisional: May 30, 1924 – June 2, 1987; mother's maiden name Oosterhuis. Obtain certificate to check full details.",
  },
  {
    id: "src-review-rutar-naturalization",
    personId: "anthony-rutar",
    title: "Anton and Wanda Rutar — naturalization index",
    repository: "Iron Range Research Center",
    url: "https://www.ironrangeresearchcenter.org/details/7/571621/",
    verified: false,
    citation:
      "Virginia, St. Louis County, Minnesota; code 280, reel 46, vol. 43, p. 91. Wanda has a companion entry on the same page (571623). Request the original; the index does not prove naturalization or birthplace.",
  },
  {
    id: "src-review-donini-cagli",
    personId: "fs-erminia-donini-g4km-cy4",
    title: "Erminia Donini named in Alipio Panichi's Cagli birth index",
    repository: "FamilySearch / Pesaro e Urbino civil registration",
    url: fsRecord("27DB-49T"),
    verified: false,
    citation:
      "Index citation. The original birth act was located separately on Antenati (Cagli, 1893, act 406). Their 1892 marriage act separately identifies Erminia’s parents.",
  },
  {
    id: "src-review-maracchini-enlistment",
    personId: "joseph-anthony-maracchini",
    title: "Joseph A. Maracchini — WWII Army enlistment index",
    repository: "National Archives / FamilySearch",
    url: fsRecord("K8G8-K6F"),
    verified: false,
    citation:
      "Provisional: indexed May 29, 1941 induction at Fort Snelling. No claim about unit, theater, or combat.",
  },
  {
    id: "src-review-maracchini-alien-registration",
    personId: "fs-giuseppe-maracchini-gz8f-2n8",
    title: "Joe and Clara Marankino/Marankini — 1918 alien registration index",
    repository: "Iron Range Research Center",
    url: "https://www.ironrangeresearchcenter.org/details/0/149759",
    verified: false,
    citation:
      "Joe, age 40, roll 347 frame 0505; Clara (entry 149760), age 33, frame 0507. Stuntz/Hibbing. Order originals for town and arrival details.",
  },
  {
    id: "src-review-maracchini-naturalization-index",
    personId: "fs-giuseppe-maracchini-gz8f-2n8",
    title: "Giuseppe and Clara Maracchini — naturalization index",
    repository: "Iron Range Research Center",
    url: "https://www.ironrangeresearchcenter.org/details/7/239894",
    verified: false,
    citation:
      "Indexed as Guiseppe Marachini and Clara Maracchini (companion entry /239895), Hibbing, code 300, reel 1, vol. 1 p. 177. Verify document type and content before inferring citizenship.",
  },
];
