import type { NewPersonRow } from "../schema";
import type { SeedArtifact, SeedSource } from "./artifacts";
import type { SeedParentChild, SeedUnion } from "./relations";

export const SLOVENIA_RUTAR_PEOPLE: NewPersonRow[] = [
  // Gen 6 — sole Rutar childbearing couple in Župnija Golo in 1888 (probable pending NŠAL 1888 baptism)
  {
    id: "anton-rutar-sr-golo",
    firstName: "Anton",
    lastName: "Rutar",
    nickname: "Anton Sr.",
    sex: "Male",
    isLiving: false,
    birthYear: 1844,
    birthDateApprox: true,
    birthDateText: "c. 1844",
    birthPlace: "Carniola, Austria (now Slovenia; born outside Golo)",
    birthCountry: "SI",
    birthLat: 45.9206,
    birthLng: 14.5586,
    deathYear: 1903,
    deathDateApprox: true,
    deathDateText: "between Oct 1903 and Jun 1917",
    deathPlace: "Dolenje Golo 1, Ig, Carniola, Austria (now Slovenia)",
    deathCountry: "SI",
    occupation: "Hausbesitzer / hišar (householder); formerly Knecht",
    story:
      "Arrived in Župnija Golo as a farmhand (Knecht) at Gorenje Golo 7 and acquired Dolenje Golo 1 through his July 2, 1876 first marriage to Ursula Artristide (d. March 11, 1879 after childbirth). On January 28, 1880 he married Ursula Volek of Gorenje Golo 6. Their household at Dolenje Golo 1—just 13 houses down the road from Franc Šteblaj at Dolenje Golo 14—is the sole Rutar childbearing family in the entire parish of Golo in 1888.",
    notes:
      "Provisional father of Anthony ('Anton') Rutar (b. May 14, 1888): confirmed as sole Rutar couple in Golo 1869–1911 marriages & 1877–1891 deaths, with children Franciska (b. May 1887) and Maria (b. Dec 1882). Request May 14, 1888 baptism & Status Animarum Golo #1 (1772–1892) from Nadškofijski arhiv Ljubljana (arhiv.lj@rkc.si) to confirm.",
    confidence: "probable",
    familySide: "rutar",
  },
  {
    id: "ursula-volek-rutar",
    firstName: "Ursula",
    lastName: "Rutar",
    maidenName: "Volek",
    sex: "Female",
    isLiving: false,
    birthYear: 1858,
    birthMonth: 11,
    birthDay: 7,
    birthDateText: "November 7, 1858",
    birthPlace: "Gorenje Golo 6, Ig, Carniola, Austria (now Slovenia)",
    birthCountry: "SI",
    birthLat: 45.9206,
    birthLng: 14.5586,
    deathPlace: "Dolenje Golo 1, Ig, Carniola, Austria (now Slovenia)",
    deathCountry: "SI",
    story:
      "Born and baptized November 7, 1858 at Gorenje Golo 6 to Valentin Volek and Maria Susman. Married widower Anton Rutar Sr. at Dolenje Golo 1 on January 28, 1880, becoming stepmother to infant Jera (b. March 10, 1879) and mother to Maria (b. Dec 1882), Franciska (b. May 1887), and provisionally Anton Jr. (b. May 14, 1888). Matches the surviving dependent mother noted on Anton's 1917 WWI draft card.",
    notes:
      "Provisional mother of Anthony ('Anton') Rutar (pending NŠAL 1888 baptism extract). Her own Nov 7, 1858 baptism (Golo 00499 p. 40) and Jan 28, 1880 marriage (Golo 00505 p. 29) are Established from Matricula Online originals.",
    confidence: "probable",
    familySide: "rutar",
  },
  // Gen 7 — parents of Anton Sr. & Ursula Volek (established as their parents; provisional to Will/Ally pending 1888 bridge)
  {
    id: "rochus-rutar-golo",
    firstName: "Rochus",
    lastName: "Rutar",
    nickname: "Rütter",
    sex: "Male",
    isLiving: false,
    birthCountry: "SI",
    birthPlace: "Carniola, Austria (now Slovenia)",
    birthLat: 45.9206,
    birthLng: 14.5586,
    occupation: "Zimmermaler (house painter)",
    story:
      "A skilled Zimmermaler (interior house painter) in Habsburg-era Carniola, Rochus Rutar married Johana Pirc and fathered Anton Rutar Sr. (born c. 1844 outside the parish of Golo). On Anton's 1876 Golo marriage register, the parish priest carefully wrote his name as 'Rochus Rutar (Rütter)'—preserving the exact phonetic link behind the 'Anton Ruter' spelling on his grandson's 1907 S.S. Kroonland ship manifest.",
    notes:
      "Named in both of Anton Rutar Sr.'s Golo marriages (1876 p. 26 writes 'Rochus Rutar (Rütter), Zimmermaler'; 1880 p. 29 writes 'Rochus Rutar, Zimmermaler'). Provisional Gen 7 ancestor pending NŠAL 1888 baptism confirmation of Anton Jr.",
    confidence: "probable",
    familySide: "rutar",
  },
  {
    id: "johana-pirc-rutar",
    firstName: "Johana",
    lastName: "Rutar",
    maidenName: "Pirc",
    sex: "Female",
    isLiving: false,
    birthCountry: "SI",
    birthPlace: "Carniola, Austria (now Slovenia)",
    birthLat: 45.9206,
    birthLng: 14.5586,
    story:
      "Born into the Pirc family of nineteenth-century Carniola in the Austrian Empire, Johana married house painter Rochus Rutar. Together they raised their son Anton Rutar Sr., who moved to the hilltop parish of Župnija Golo south of Ljubljana as a young farmhand before acquiring house Dolenje Golo 1 and raising the next generation of the Rutar line.",
    notes:
      "Named as mother of Anton Rutar Sr. in both Golo marriages (1876 p. 26 & 1880 p. 29). Provisional Gen 7 ancestor pending NŠAL 1888 baptism confirmation of Anton Jr.",
    confidence: "probable",
    familySide: "rutar",
  },
  {
    id: "valentin-volek-golo",
    firstName: "Valentin",
    lastName: "Volek",
    sex: "Male",
    isLiving: false,
    birthCountry: "SI",
    birthPlace: "Gorenje Golo 6, Ig, Carniola, Austria (now Slovenia)",
    birthLat: 45.9206,
    birthLng: 14.5586,
    occupation: "1/2 Hübler (smallholder farmer), later Auszügler",
    story:
      "A half-holder smallholder farmer (1/2 Hübler) at house Gorenje Golo 6 in the forested hills of Župnija Golo south of Ljubljana, Valentin Volek married Maria Susman and celebrated the birth and baptism of their daughter Ursula on November 7, 1858. By the time Ursula married Anton Rutar Sr. on January 28, 1880, Valentin had retired as an Auszügler and proudly served as one of the witnesses at her wedding.",
    notes:
      "Established father of Ursula Volek (1858 baptism, 1880 marriage; witnessed 1880 marriage). Provisional Gen 7 ancestor pending NŠAL 1888 baptism confirmation of Anton Jr.",
    confidence: "probable",
    familySide: "rutar",
  },
  {
    id: "maria-susman-volek",
    firstName: "Maria",
    lastName: "Volek",
    maidenName: "Susman",
    sex: "Female",
    isLiving: false,
    birthCountry: "SI",
    birthPlace: "Gorenje Golo 6, Ig, Carniola, Austria (now Slovenia)",
    birthLat: 45.9206,
    birthLng: 14.5586,
    story:
      "Maria Susman married smallholder farmer Valentin Volek and made her home at house Gorenje Golo 6 in the upland parish of Golo, Carniola. Together they welcomed daughter Ursula on November 7, 1858, whose marriage down the hill at Dolenje Golo 1 in January 1880 connected the Volek and Susman families to the Rutar household.",
    notes:
      "Established mother of Ursula Volek (1858 baptism, 1880 marriage). Provisional Gen 7 ancestor pending NŠAL 1888 baptism confirmation of Anton Jr.",
    confidence: "probable",
    familySide: "rutar",
  },
];

export const SLOVENIA_RUTAR_PARENT_CHILD: SeedParentChild[] = [
  {
    parentId: "anton-rutar-sr-golo",
    childId: "anthony-rutar",
    relationshipType: "biological",
    confidence: "probable",
  },
  {
    parentId: "ursula-volek-rutar",
    childId: "anthony-rutar",
    relationshipType: "biological",
    confidence: "probable",
  },
  {
    parentId: "rochus-rutar-golo",
    childId: "anton-rutar-sr-golo",
    relationshipType: "biological",
    confidence: "verified",
  },
  {
    parentId: "johana-pirc-rutar",
    childId: "anton-rutar-sr-golo",
    relationshipType: "biological",
    confidence: "verified",
  },
  {
    parentId: "valentin-volek-golo",
    childId: "ursula-volek-rutar",
    relationshipType: "biological",
    confidence: "verified",
  },
  {
    parentId: "maria-susman-volek",
    childId: "ursula-volek-rutar",
    relationshipType: "biological",
    confidence: "verified",
  },
];

export const SLOVENIA_RUTAR_UNIONS: SeedUnion[] = [
  {
    id: "union-anton-rutar-sr-ursula-volek",
    person1Id: "anton-rutar-sr-golo",
    person2Id: "ursula-volek-rutar",
    status: "married",
    startYear: 1880,
    startMonth: 1,
    startDay: 28,
    startDateText: "January 28, 1880",
    startPlace: "Dolenje Golo 1, Župnija Golo, Ig, Slovenia",
    confidence: "verified",
  },
  {
    id: "union-rochus-rutar-johana-pirc",
    person1Id: "rochus-rutar-golo",
    person2Id: "johana-pirc-rutar",
    status: "married",
    confidence: "probable",
  },
  {
    id: "union-valentin-volek-maria-susman",
    person1Id: "valentin-volek-golo",
    person2Id: "maria-susman-volek",
    status: "married",
    confidence: "verified",
  },
];

export const SLOVENIA_RUTAR_ARTIFACTS: SeedArtifact[] = [
  {
    id: "art-si-golo-1880-rutar-volek-marriage",
    title:
      "Anton Rutar Sr. & Ursula Volek — 1880 Župnija Golo Marriage Register",
    description:
      "Original parish marriage entry (fol. 28, entry 5) uniting widower Anton Rutar of Dolenje Golo 1 (s/o Rochus Rutar, Zimmermaler & Johana Pirc) and Ursula Volek of Gorenje Golo 6.",
    artifactType: "marriage_record",
    mimeType: "image/jpeg",
    year: 1880,
    dateText: "January 28, 1880",
    place: "Golo, Ig, Carniola, Austria (now Slovenia)",
    repository:
      "Nadškofijski arhiv Ljubljana / Matricula Online (Golo 00505, p. 29)",
    transcription:
      "1880 Jänner 28 | Dolnje Golo 1: Anton Rutar, Hausbesitzer, 35, Witwer (Rochus Rutar, Zimmermaler & Johana Pirc) × Gornje Golo 6: Ursula Volek, Auszüglers Tochter, 21 (Valentin Volek, Auszügler & Maria Susman). Witnesses: Valentin Volek, Mathias Lavrič.",
    analysis:
      "Sole Rutar childbearing couple in Župnija Golo in 1888, living 13 houses from Franc Šteblaj (Dolenje Golo 14). Provisional parents of Anton Jr. pending NŠAL's May 14, 1888 baptism extract.",
    sourceUrl:
      "https://data.matricula-online.eu/en/slovenia/ljubljana/golo/00505/?pg=29",
    personIds: [
      "anton-rutar-sr-golo",
      "ursula-volek-rutar",
      "rochus-rutar-golo",
      "johana-pirc-rutar",
      "valentin-volek-golo",
      "maria-susman-volek",
      "anthony-rutar",
    ],
  },
  {
    id: "art-si-golo-1876-rutar-artristide-marriage",
    title:
      "Anton Rutar Sr. & Ursula Artristide — 1876 Golo First Marriage ('Rütter')",
    description:
      "Original 1876 Golo parish marriage entry explicitly writing 'Rochus Rutar (Rütter), Zimmermaler'—explaining the 1907 S.S. Kroonland spelling 'Anton Ruter.'",
    artifactType: "marriage_record",
    mimeType: "image/jpeg",
    year: 1876,
    dateText: "July 2, 1876",
    place: "Golo, Ig, Carniola, Austria (now Slovenia)",
    repository:
      "Nadškofijski arhiv Ljubljana / Matricula Online (Golo 00505, p. 26)",
    transcription:
      "1876 Juli 2 | Gornje Golo 7: Anton Rutar, Knecht, 32 (Rochus Rutar (Rütter), Zimmermaler & Johana Pirc) × Dolnje Golo 1: Ursula Artristide, 19 (Johann Artristide & Maria Tekavec).",
    sourceUrl:
      "https://data.matricula-online.eu/en/slovenia/ljubljana/golo/00505/?pg=26",
    personIds: [
      "anton-rutar-sr-golo",
      "rochus-rutar-golo",
      "johana-pirc-rutar",
    ],
  },
  {
    id: "art-si-golo-1858-ursula-volek-baptism",
    title: "Ursula Volek — 1858 Župnija Golo Baptism Entry (Gorenje Golo 6)",
    description:
      "Original parish baptism register entry establishing Ursula Volek's birth and baptism on November 7, 1858 at OberGolo (Gorenje Golo) 6.",
    artifactType: "birth_record",
    mimeType: "image/jpeg",
    year: 1858,
    dateText: "November 7, 1858",
    place: "Gorenje Golo 6, Ig, Carniola, Austria (now Slovenia)",
    repository:
      "Nadškofijski arhiv Ljubljana / Matricula Online (Golo 00499, fol. 39, p. 40)",
    transcription:
      "1858 November 7 | OberGolo 6 | Ursula (f., Cath., legit.) | Valentin Volek, 1/2 Hübler & Maria Susman | Godparents: Joh. Jershin, Maria Mavz.",
    sourceUrl:
      "https://data.matricula-online.eu/en/slovenia/ljubljana/golo/00499/?pg=40",
    personIds: [
      "ursula-volek-rutar",
      "valentin-volek-golo",
      "maria-susman-volek",
    ],
  },
];

export const SLOVENIA_RUTAR_SOURCES: SeedSource[] = [
  {
    id: "src-si-golo-1880-mar",
    artifactId: "art-si-golo-1880-rutar-volek-marriage",
    title: "Župnija Golo Marriage Register 1837–1911 (00505, p. 29)",
    repository: "Nadškofijski arhiv Ljubljana / Matricula Online",
    citation: "Jan 28, 1880, Dolnje Golo 1, Anton Rutar & Ursula Volek.",
    url: "https://data.matricula-online.eu/en/slovenia/ljubljana/golo/00505/?pg=29",
    verified: true,
  },
  {
    id: "src-si-golo-1876-mar",
    artifactId: "art-si-golo-1876-rutar-artristide-marriage",
    title: "Župnija Golo Marriage Register 1837–1911 (00505, p. 26)",
    repository: "Nadškofijski arhiv Ljubljana / Matricula Online",
    citation:
      "Jul 2, 1876, Gornje Golo 7 / Dolnje Golo 1, Anton Rutar (s/o Rochus Rutar [Rütter]) & Ursula Artristide.",
    url: "https://data.matricula-online.eu/en/slovenia/ljubljana/golo/00505/?pg=26",
    verified: true,
  },
  {
    id: "src-si-golo-1858-bap",
    artifactId: "art-si-golo-1858-ursula-volek-baptism",
    title: "Župnija Golo Baptism Register 1836–1862 (00499, p. 40)",
    repository: "Nadškofijski arhiv Ljubljana / Matricula Online",
    citation:
      "Nov 7, 1858, OberGolo 6, Ursula Volek (Valentin Volek & Maria Susman).",
    url: "https://data.matricula-online.eu/en/slovenia/ljubljana/golo/00499/?pg=40",
    verified: true,
  },
];
