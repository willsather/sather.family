import type { SeedArtifact, SeedSource } from "./artifacts";

const mnhs = (uuid: string, type: string) =>
  `https://www.mnhs.org/search/people/record?uuid=${uuid}&record_type=${type}`;

export const MODERN_VITAL_ARTIFACTS: SeedArtifact[] = [
  {
    id: "art-mod-sather-mnhs-certs",
    title:
      "Carl John & Bernice (Garden) Sather — Official MNHS Birth & Death Certificates",
    description:
      "Official Minnesota Historical Society certificates document Carl's 1900 Clay County birth (1900-04339) and 1994 death (1994-MN-025950), plus Bernice's 1908 Norman County birth (indexed 'Burnes Garden', 1908-17678).",
    artifactType: "birth_record",
    mimeType: "text/plain",
    year: 1900,
    dateText: "1900, 1908 & 1994",
    place: "Clay, Norman & Rice Counties, Minnesota",
    repository:
      "Minnesota Historical Society (1900-04339, 1908-17678, 1994-MN-025950) & Wright Funeral Home",
    transcription:
      "Birth 1900-04339: Carl Johan Sather, b. Dec 13, 1900, Clay Co., m.m.n. Berg. Birth 1908-17678: Burnes [Bernice] Garden, b. Jan 23, 1908, Norman Co. Death 1994-MN-025950: Carl John Sather, d. Sep 13, 1994, Rice Co. (Fargo Forum obit Sep 15, 1994, p. B-8). Bernice died Mar 12, 2010 (Wright Funeral Home obit).",
    sourceUrl: mnhs("74eca557-f189-48d3-b15d-951bc13ffa22", "birth-records"),
    personIds: ["carl-sather", "bernice-sather"],
  },
  {
    id: "art-mod-juve-morken-mnhs-certs",
    title:
      "Gordon Kenneth & Mildred Elanor (Morken) Juve — MNHS Birth Certificates & Century Farm",
    description:
      "Official MNHS birth records document Gordon (1914-05954, clerk-spelled 'Gordo Kenneth Juve', m.m.n. Boem) and Mildred Elanor Morken (1919-17089, establishing her full middle name).",
    artifactType: "birth_record",
    mimeType: "text/plain",
    year: 1914,
    dateText: "1914, 1919 & 1991–1992",
    place: "Clay & Marshall Counties, Minnesota",
    repository:
      "Minnesota Historical Society (1914-05954, 1919-17089), Concordia Cemetery Register & Fargo Forum",
    transcription:
      "Birth 1914-05954: Gordo [Gordon] Kenneth Juve, b. Apr 24, 1914, Clay Co., m.m.n. Boem. Birth 1919-17089: Mildred Elanor Morken, b. Apr 13, 1919, Marshall Co., m.m.n. Bergseng. Honored Aug 1991 as Minnesota Century Farm (1882). Gordon obit: Fargo Forum, Nov 30, 1992, p. B-6.",
    sourceUrl: mnhs("32080343-d8d0-4da9-b41e-4658ceda5b2e", "birth-records"),
    personIds: ["gordon-juve", "mildred-juve"],
  },
  {
    id: "art-mod-al-genelle-50th-2010",
    title:
      "Allen & Genelle (Juve) Sather — 50th Wedding Anniversary Notice (May 2010)",
    description:
      "Detroit Lakes Tribune feature announcing Al and Genelle Sather's 50th wedding anniversary celebration on May 15, 2010, establishing their May 1960 marriage.",
    artifactType: "newspaper",
    mimeType: "text/plain",
    year: 2010,
    dateText: "May 12, 2010 (married May 1960)",
    place: "Detroit Lakes, Becker County, Minnesota",
    repository: "Detroit Lakes Tribune (dl-online.com)",
    sourceUrl: "https://www.dl-online.com/news/sather-50th",
    personIds: ["allen-sather", "genelle-sather"],
  },
  {
    id: "art-mod-koopman-mnhs-certs",
    title:
      "William Henry & Margaret Volga (Luschen) Koopman — MNHS Deaths & WWI Bonus",
    description:
      "Official MNHS certificates document William's 1960 death (1960-MN-014484), WWI Service Questionnaire (WW1Q-11273490) and WWI Bonus (WW1B-38306), and Margaret Volga Koopman's 1983 death (1983-MN-001780).",
    artifactType: "death_record",
    mimeType: "text/plain",
    year: 1960,
    dateText: "1918, 1960 & 1983",
    place: "Pipestone County, Minnesota",
    repository:
      "Minnesota Historical Society (1960-MN-014484, 1983-MN-001780, WW1Q-11273490, WW1B-38306)",
    transcription:
      "Death 1960-MN-014484: William Henry Koopman, b. Jan 13, 1894, d. Oct 13, 1960, Pipestone Co., m.m.n. HEATHFIELD (Pipestone County Star obit Oct 17, 1960, p. 5 col. 4). WWI Questionnaire WW1Q-11273490 & Bonus WW1B-38306 (Allowed). Death 1983-MN-001780: Margaret Volga Koopman, b. May 27, 1899, d. Jan 14, 1983, m.m.n. BOHLKEN.",
    sourceUrl: mnhs("a18bac40-cf0a-46ef-80dc-818b160ad148", "death-records"),
    personIds: ["william-henry-koopman", "margaret-luschen-koopman"],
  },
  {
    id: "art-mod-jasper-mnhs-certs",
    title:
      "Donald Roy & Jeannette Lucille (Slagter) Jasper — Official MNHS Death Certificates",
    description:
      "Official Pipestone County MNHS death records confirm Donald (1968-MN-028890, m.m.n. VISSER) and Jeannette Lucille Jasper (1987-MN-015926: born May 30, 1924, died June 2, 1987, m.m.n. OOSTERHUIS).",
    artifactType: "death_record",
    mimeType: "text/plain",
    year: 1987,
    dateText: "November 8, 1968 & June 2, 1987",
    place: "Pipestone County, Minnesota",
    repository:
      "Minnesota Historical Society (1968-MN-028890, 1987-MN-015926) & Stephens Funeral Service",
    transcription:
      "Death 1968-MN-028890: Donald Jasper, b. Jun 14, 1921, d. Nov 8, 1968, Pipestone Co., m.m.n. VISSER (Holland Cemetery FG #67908478, 'PFC Donald Roy Jasper'). Death 1987-MN-015926: Jeanette Lucille Jasper, b. May 30, 1924, d. Jun 2, 1987, Pipestone Co., m.m.n. OOSTERHUIS.",
    sourceUrl: mnhs("b95b243a-ebe6-4318-9a7d-4f91f6176ab3", "death-records"),
    personIds: [
      "donald-roy-jasper",
      "jeanette-slagter-jasper",
      "audrey-kay-koopman",
    ],
  },
  {
    id: "art-mod-rutar-panichi-hibbing-records",
    title:
      "Walter Rutar & Roseann Panichi — MNHS Birth, Hibbing High School Yearbooks & Panichi Obituaries",
    description:
      "Official MNHS birth (1934-25751), Hibbing HS Hematite yearbook entries (Walter 1950 Sophomore p. 92; Roseann 1955 Senior p. 56), and Alipio Panichi's MNHS death (1966-MN-015743) & WWI Bonus (WW1B-5470).",
    artifactType: "document",
    mimeType: "text/plain",
    year: 1950,
    dateText: "1934–2003",
    place: "Hibbing, St. Louis County, Minnesota",
    repository:
      "Minnesota Historical Society (1934-25751, 1966-MN-015743, WW1B-5470) & IRRC Yearbook/Obituary Archive",
    transcription:
      "Birth 1934-25751: Walter Rutar, b. Nov 4, 1934, St. Louis Co., m.m.n. Deleski. Hibbing HS Hematite: Walter Rutar, 1950 Sophomore p. 92; Roseann Panichi, 1955 Senior p. 56. Alipio Panichi: Death 1966-MN-015743, WWI Bonus WW1B-5470 (Allowed), IRRC Obit CB 506B & 507; Rose Panichi IRRC Obit Vol. 29 p. 0184.",
    sourceUrl: "https://www.ironrangeresearchcenter.org/details/12/59305",
    personIds: [
      "walter-ferdinand-rutar",
      "roseann-panichi-rutar",
      "alipio-panichi",
      "rose-panichi",
    ],
  },
];

export const MODERN_VITAL_SOURCES: SeedSource[] = MODERN_VITAL_ARTIFACTS.map(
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
