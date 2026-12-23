import type { NewPersonRow } from "../schema";
import { REVIEW_PEOPLE } from "./archival-review";
import type { SeedArtifact, SeedSource } from "./artifacts";
import type { SeedParentChild, SeedUnion } from "./relations";

type Parent = [id: string, firstName: string, lastName: string];
type Marriage = {
  id: string;
  date: string;
  town: string;
  act: number;
  ark: string;
  spouses: [string, string];
  parents: [Parent, Parent, Parent, Parent];
  notes?: string;
};

// Parent pairs are ordered to match the two spouses in each original civil act.
const marriages: Marriage[] = [
  {
    id: "dutch-line-albert-slagter",
    date: "1861-04-27",
    town: "Grootegast",
    act: 4,
    ark: "gra:e1c21caf-dad4-9e6c-55c1-c96d6393d1c3",
    spouses: ["albert-slagter", "gerritje-westra"],
    parents: [
      ["johannes-klasens-slagter", "Johannes Klasens", "Slagter"],
      ["sietske-alberts-suiderhof", "Sietske Alberts", "Suiderhof"],
      ["jan-theunis-westra", "Jan Theunis", "Westra"],
      ["maaike-jans-kiestra", "Maaike Jans", "Kiestra"],
    ],
  },
  {
    id: "dutch-line-anne-dijkstra",
    date: "1870-08-13",
    town: "Kollumerland c.a.",
    act: 51,
    ark: "frl:aa063552-66ab-300c-75c5-9181e2c93848",
    spouses: ["anne-dijkstra", "pieterke-malda"],
    parents: [
      ["luitjen-brands-dijkstra", "Luitjen Brands", "Dijkstra"],
      ["trijntje-tjerks-stelma", "Trijntje Tjerks", "Stelma"],
      ["lipke-malda", "Lipke", "Malda"],
      ["trijntje-dijker", "Trijntje", "Dijker"],
    ],
    notes:
      "The original reads Lipke Malda and Trijntje Dijker, not Sipke Malda or Trijntje Dijkes as indexed.",
  },
  {
    id: "dutch-line-freerk-oosterhuis",
    date: "1866-04-23",
    town: "Hoogkerk",
    act: 4,
    ark: "gra:250f66d8-9439-6209-86df-3cbad5e348f5",
    spouses: ["freerk-oosterhuis", "trientje-leutscher"],
    parents: [
      ["freerk-alberts-oosterhuis", "Freerk Alberts", "Oosterhuis"],
      ["martje-klaasen-teisman", "Martje Klaasen", "Teisman"],
      ["jakob-rudolfs-leutscher", "Jakob Rudolfs", "Leutscher"],
      ["barber-jannes-leutscher", "Barber Jannes", "Leutscher"],
    ],
  },
  {
    id: "dutch-line-derk-tamminga",
    date: "1871-05-06",
    town: "Ten Boer",
    act: 12,
    ark: "gra:f73390ac-4bf7-127c-1c25-9effc026f6cd",
    spouses: ["derk-tamminga", "tiebegien-huisman"],
    parents: [
      ["willem-remkes-tamminga", "Willem Remkes", "Tamminga"],
      ["jantje-kornelis-van-timmeren", "Jantje Kornelis", "van Timmeren"],
      ["gerrit-hindriks-huisman", "Gerrit Hindriks", "Huisman"],
      ["hindriktje-jans-schoonveld", "Hindriktje Jans", "Schoonveld"],
    ],
  },
  {
    id: "dutch-line-johannes-klasens-slagter",
    date: "1825-01-20",
    town: "Grootegast",
    act: 4,
    ark: "gra:f64de0a4-33ac-86c5-1cde-d7c9c1a1d87a",
    spouses: ["johannes-klasens-slagter", "sietske-alberts-suiderhof"],
    parents: [
      ["klaas-wijbes", "Klaas", "Wijbes"],
      ["janke-joannes", "Janke", "Joannes"],
      ["albert-hattums-zuiderhoff", "Albert Hattums", "Zuiderhoff"],
      ["froukjen-sijes", "Froukjen", "Sijes"],
    ],
    notes:
      "The bride appears as Sijtske Alberts Zuiderhoff in 1825 and Sietske Alberts Suiderhof in her son's 1861 marriage act.",
  },
  {
    id: "dutch-line-jan-theunis-westra",
    date: "1840-05-14",
    town: "Kollumerland c.a.",
    act: 18,
    ark: "frl:f30d9820-c6ff-577e-7f2a-57ca44b28040",
    spouses: ["jan-theunis-westra", "maaike-jans-kiestra"],
    parents: [
      ["teunis-jans-westra", "Teunis Jans", "Westra"],
      ["gerritje-gerrits-kingma", "Gerritje Gerrits", "Kingma"],
      ["jan-jans-kiestra", "Jan Jans", "Kiestra"],
      ["trijntje-tebbes-de-boer", "Trijntje Tebbes", "de Boer"],
    ],
  },
  {
    id: "dutch-line-luitjen-brands-dijkstra",
    date: "1836-05-03",
    town: "Oostdongeradeel",
    act: 12,
    ark: "frl:dfcb4111-a2e5-20b5-052a-52e6940a0856",
    spouses: ["luitjen-brands-dijkstra", "trijntje-tjerks-stelma"],
    parents: [
      ["brand-luitjens-dijkstra", "Brand Luitjens", "Dijkstra"],
      ["anke-luitjens-bakker", "Anke Luitjens", "Bakker"],
      [
        "tjerk-willems-schoenmaker-stellema",
        "Tjerk Willems",
        "Schoenmaker Stellema",
      ],
      ["antje-cornelis", "Antje", "Cornelis"],
    ],
    notes:
      "The act records marriage consent from the commanding officer of the 2nd Division, Frisian Civic Guard; it does not document combat.",
  },
  {
    id: "dutch-line-lipke-malda",
    date: "1821-11-12",
    town: "Oostdongeradeel",
    act: 58,
    ark: "frl:aacdf3b4-73d6-270b-63cf-4ebbe7424c76",
    spouses: ["lipke-malda", "trijntje-dijker"],
    parents: [
      ["sijtse-malda", "Sijtse", "Malda"],
      ["grietje-sijtzes", "Grietje", "Sijtzes"],
      ["pieter-hendriks-dijker", "Pieter Hendriks", "Dijker"],
      ["antje-drewes", "Antje", "Drewes"],
    ],
    notes:
      "The earlier act spells the groom Liepke Sijtzes Molda and the bride Trijntje Pieters Dijker.",
  },
  {
    id: "dutch-line-freerk-alberts-oosterhuis",
    date: "1825-10-27",
    town: "Bedum",
    act: 22,
    ark: "gra:38c7ca2e-3ae8-2dac-8a31-36009f054570",
    spouses: ["freerk-alberts-oosterhuis", "martje-klaasen-teisman"],
    parents: [
      ["albert-gerrits-oosterhuis", "Albert Gerrits", "Oosterhuis"],
      ["aafke-freerks-oudman", "Aafke Freerks", "Oudman"],
      ["klaas-jans-teisman", "Klaas Jans", "Teisman"],
      ["janna-jans-havinga", "Janna Jans", "Havinga"],
    ],
  },
  {
    id: "dutch-line-jakob-rudolfs-leutscher",
    date: "1833-05-08",
    town: "Hoogkerk",
    act: 2,
    ark: "gra:d27578d9-d462-34ce-8d14-fb8b66b78b06",
    spouses: ["jakob-rudolfs-leutscher", "barber-jannes-leutscher"],
    parents: [
      ["rudolf-izaks-leutscher", "Rudolf Izaks", "Leutscher"],
      ["trientje-pieters-leutscher", "Trientje Pieters", "Leutscher"],
      ["jannes-izaks-leutscher", "Jannes Izaks", "Leutscher"],
      ["grietje-maniels-leutscher", "Grietje Maniels", "Leutscher"],
    ],
  },
  {
    id: "dutch-line-willem-remkes-tamminga",
    date: "1826-05-23",
    town: "Slochteren",
    act: 19,
    ark: "gra:634802cc-0966-ca4c-81d8-75f1064fc4ca",
    spouses: ["willem-remkes-tamminga", "jantje-kornelis-van-timmeren"],
    parents: [
      ["remke-willems-tamminga", "Remke Willems", "Tamminga"],
      ["grietje-derks-van-der-schuur", "Grietje Derks", "van der Schuur"],
      ["kornelis-kornelis-van-timmeren", "Kornelis Kornelis", "van Timmeren"],
      ["jantje-harms-huttinga", "Jantje Harms", "Huttinga"],
    ],
  },
  {
    id: "dutch-line-gerrit-hindriks-huisman",
    date: "1845-07-19",
    town: "Ten Boer",
    act: 19,
    ark: "gra:20fca283-3cff-5a6a-177e-dc26f5c84777",
    spouses: ["gerrit-hindriks-huisman", "hindriktje-jans-schoonveld"],
    parents: [
      ["hindrik-gerrits-huisman", "Hindrik Gerrits", "Huisman"],
      ["tibechijn-arends-visscher", "Tibechijn Arends", "Visscher"],
      ["jan-arends-schoonveld", "Jan Arends", "Schoonveld"],
      ["grietje-harmannus-wierenga", "Grietje Harmannus", "Wierenga"],
    ],
    notes: "The original records the bride as 27, rather than 26 as indexed.",
  },
];

export const DUTCH_DEPTH_PEOPLE: NewPersonRow[] = marriages.flatMap(
  ({ parents }) =>
    parents.map(([id, firstName, lastName], index) => ({
      id,
      firstName,
      lastName,
      sex: index % 2 ? "Female" : "Male",
      isLiving: false,
      familySide: "koopman",
      confidence: "verified",
    })),
);
const names = new Map(
  [...REVIEW_PEOPLE, ...DUTCH_DEPTH_PEOPLE].map((p) => [
    p.id,
    `${p.firstName} ${p.lastName}`,
  ]),
);
const isoDate = new Intl.DateTimeFormat("en-US", {
  dateStyle: "long",
  timeZone: "UTC",
});
const formatDate = (date: string) =>
  isoDate.format(new Date(`${date}T00:00:00Z`));
export const DUTCH_DEPTH_PARENT_CHILD: SeedParentChild[] = marriages.flatMap(
  ({ parents, spouses }) =>
    parents.map(([parentId], i) => ({
      parentId,
      childId: spouses[i < 2 ? 0 : 1],
      confidence: "verified",
    })),
);
export const DUTCH_DEPTH_UNIONS: SeedUnion[] = marriages.map((m) => {
  const [startYear, startMonth, startDay] = m.date.split("-").map(Number);
  return {
    id: `union-${m.id}`,
    person1Id: m.spouses[0],
    person2Id: m.spouses[1],
    status: "married",
    startYear,
    startMonth,
    startDay,
    startDateText: formatDate(m.date),
    startPlace: `${m.town}, Netherlands`,
    confidence: "verified",
    notes: m.notes,
  };
});

export const DUTCH_DEPTH_ARTIFACTS: SeedArtifact[] = marriages.map((m) => ({
  id: `art-${m.id}`,
  title: `${names.get(m.spouses[0])} and ${names.get(m.spouses[1])} — civil marriage act`,
  artifactType: "marriage_record",
  mimeType: "text/plain",
  year: Number(m.date.slice(0, 4)),
  dateText: formatDate(m.date),
  place: `${m.town}, Netherlands`,
  description: `${names.get(m.spouses[0])}, child of ${names.get(m.parents[0][0])} and ${names.get(m.parents[1][0])}, married ${names.get(m.spouses[1])}, child of ${names.get(m.parents[2][0])} and ${names.get(m.parents[3][0])}.`,
  analysis:
    m.notes ??
    "Established relationship and ceremony from the original civil marriage register. No exact birth date inferred from the age given at marriage.",
  repository: `${m.ark.startsWith("frl:") ? "AlleFriezen" : "Groninger Archieven"}, ${m.town}, act ${m.act} / Open Archieven`,
  sourceUrl: `https://www.openarchieven.nl/${m.ark}/en`,
  personIds: [...m.spouses, ...m.parents.map(([id]) => id)],
}));
DUTCH_DEPTH_ARTIFACTS.push({
  id: "art-dutch-line-pieterke-malda-birth",
  artifactType: "birth_record",
  mimeType: "text/plain",
  title: "Pieterke Malda — 1839 birth act",
  year: 1839,
  dateText: "January 6, 1839",
  place: "Oudwoude, Friesland, Netherlands",
  repository: "AlleFriezen, Kollumerland c.a., act 4 / Open Archieven",
  description:
    "Original record names Lipke Malda and Trijntje Dijker as Pieterke’s parents, corroborating her 1870 marriage act.",
  sourceUrl:
    "https://www.openarchieven.nl/frl:a8aea002-319c-5732-dd04-276194d60644/en",
  personIds: ["pieterke-malda", "lipke-malda", "trijntje-dijker"],
});

export const DUTCH_DEPTH_SOURCES: SeedSource[] = DUTCH_DEPTH_ARTIFACTS.map(
  (a) => ({
    id: a.id.replace(/^art-/, "src-"),
    artifactId: a.id,
    personId: a.personIds[0],
    title: a.title,
    repository: a.repository ?? "Archive",
    url: a.sourceUrl,
    verified: true,
  }),
);
