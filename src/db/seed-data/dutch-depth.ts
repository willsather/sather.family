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

const DUTCH_DEPTH_STORIES: Record<string, string> = {
  // Slagter–Westra (Grootegast & Kollumerland c.a.)
  "johannes-klasens-slagter":
    "Son of Klaas Wijbes and Janke Joannes, Johannes Klasens Slagter came of age in the Westerkwartier borderlands of Groningen during the early years of the Kingdom of the Netherlands. On January 20, 1825 he married Sietske Alberts Suiderhof (recorded as Sijtske Zuiderhoff) in Grootegast. Together they raised son Albert Slagter, whose April 27, 1861 Grootegast wedding launched the Slagter line that later crossed the Atlantic aboard the S.S. Rotterdam in 1912.",
  "sietske-alberts-suiderhof":
    "Daughter of Albert Hattums Zuiderhoff and Froukjen Sijes, Sietske (also spelled Sijtske) married Johannes Klasens Slagter in Grootegast, Groningen on January 20, 1825. Living along the rural clay-and-peat border between Groningen and Friesland, she and Johannes raised son Albert Slagter, grandfather of Michigan and Iowa immigrant Andrew Slagter.",
  "jan-theunis-westra":
    "Son of Teunis Jans Westra and Gerritje Gerrits Kingma, Jan Theunis Westra grew up among the green dairy polders of northeastern Friesland. He married Maaike Jans Kiestra in Kollumerland c.a. on May 14, 1840 and named their daughter Gerritje after his mother; Gerritje's 1861 marriage to Albert Slagter in nearby Grootegast united the Frisian Westra and Groningen Slagter families.",
  "maaike-jans-kiestra":
    "Daughter of Jan Jans Kiestra and Trijntje Tebbes de Boer, Maaike Jans Kiestra married Jan Theunis Westra in Kollumerland c.a., Friesland on May 14, 1840. Together they raised daughter Gerritje Westra, who crossed into neighboring Grootegast, Groningen to marry Albert Slagter in April 1861 and became the grandmother of Dutch-American pioneer Andrew Slagter.",

  // Dijkstra–Malda (Oostdongeradeel & Kollumerland c.a.)
  "luitjen-brands-dijkstra":
    "Son of Brand Luitjens Dijkstra and Anke Luitjens Bakker, Luitjen Brands Dijkstra lived in the coastal terp-and-dike farmland of Oostdongeradeel in northeastern Friesland. Serving in the 2nd Division of the Frisian Civic Guard (schutterij) during the uneasy years after the 1830 Belgian Revolution, he obtained written marriage consent from his commanding officer before marrying Trijntje Tjerks Stelma on May 3, 1836. Their son Anne Dijkstra later married Pieterke Malda in Kollumerland c.a. in 1870.",
  "trijntje-tjerks-stelma":
    "Daughter of Tjerk Willems Schoenmaker Stellema and Antje Cornelis, Trijntje Tjerks Stelma married Frisian Civic Guard member Luitjen Brands Dijkstra in Oostdongeradeel, Friesland on May 3, 1836. Together they raised son Anne Dijkstra, whose daughter Lutske Dijkstra (born 1873 in Waarden, Grijpskerk) married Jan Slagter and helped bring the family to America in 1912.",
  "lipke-malda":
    "Son of Sijtse Malda and Grietje Sijtzes, Lipke Malda (recorded as Liepke Sijtzes Molda on his wedding act) married Trijntje Pieters Dijker in Oostdongeradeel, Friesland on November 12, 1821. By January 6, 1839, Lipke and Trijntje were living in the village of Oudwoude in Kollumerland c.a., where they welcomed their daughter Pieterke Malda, future wife of Anne Dijkstra.",
  "trijntje-dijker":
    "Daughter of Pieter Hendriks Dijker and Antje Drewes, Trijntje Pieters Dijker married Lipke Malda in Oostdongeradeel, Friesland on November 12, 1821. Making her home in the quiet village of Oudwoude in Kollumerland c.a., she gave birth to daughter Pieterke Malda on January 6, 1839, whose descendants bridged rural Friesland and Groningen to the American Midwest.",

  // Oosterhuis–Leutscher (Bedum & Hoogkerk)
  "freerk-alberts-oosterhuis":
    "Son of Albert Gerrits Oosterhuis and Aafke Freerks Oudman, Freerk Alberts Oosterhuis came from the rich clay farmland of Groningen's Hogeland north of Groningen city. He married Martje Klaasen Teisman in Bedum on October 27, 1825, and together they raised son Freerk Oosterhuis, whose grandson Jakob Oosterhuis later sailed aboard the Noordam in 1909 to settle near Hospers, Iowa.",
  "martje-klaasen-teisman":
    "Daughter of Klaas Jans Teisman and Janna Jans Havinga, Martje Klaasen Teisman married Freerk Alberts Oosterhuis in Bedum, Groningen on October 27, 1825. She and Freerk raised their son Freerk Oosterhuis, whose April 23, 1866 wedding in Hoogkerk joined the Oosterhuis and Leutscher lineages.",
  "jakob-rudolfs-leutscher":
    "Son of Rudolf Izaks Leutscher and Trientje Pieters Leutscher, Jakob Rudolfs Leutscher married Barber Jannes Leutscher in Hoogkerk, just west of Groningen city, on May 8, 1833—a union connecting two branches of the local Leutscher family whose fathers shared the patronymic Izaks. Their daughter Trientje Leutscher married Freerk Oosterhuis in Hoogkerk in April 1866.",
  "barber-jannes-leutscher":
    "Daughter of Jannes Izaks Leutscher and Grietje Maniels Leutscher, Barber Jannes Leutscher married Jakob Rudolfs Leutscher in Hoogkerk, Groningen on May 8, 1833. Together they raised daughter Trientje Leutscher (named in the Dutch tradition after Jakob's mother), grandmother of Iowa immigrant Katie (Trientje Oosterhuis) Slagter.",

  // Tamminga–Huisman (Slochteren & Ten Boer)
  "willem-remkes-tamminga":
    "Son of Remke Willems Tamminga and Grietje Derks van der Schuur, Willem Remkes Tamminga lived in the Duurswold parish of Slochteren east of Groningen city. He married Jantje Kornelis van Timmeren in Slochteren on May 23, 1826; their son Derk Tamminga married Tiebegien Huisman in Ten Boer in 1871 and became the grandfather of Katie (Oosterhuis) Slagter.",
  "jantje-kornelis-van-timmeren":
    "Daughter of Kornelis Kornelis van Timmeren and Jantje Harms Huttinga, Jantje Kornelis van Timmeren married Willem Remkes Tamminga in Slochteren, Groningen on May 23, 1826. She and Willem raised son Derk Tamminga, whose daughter Hendrikje Tamminga was born in Garmerwolde before emigrating with her husband Jakob Oosterhuis to Iowa in 1909.",
  "gerrit-hindriks-huisman":
    "Son of Hindrik Gerrits Huisman and Tibechijn Arends Visscher, Gerrit Hindriks Huisman settled in the canal-laced clay country of Ten Boer northeast of Groningen city. On July 19, 1845 he married Hindriktje Jans Schoonveld in Ten Boer; they named their daughter Tiebegien after Gerrit's mother, and Tiebegien married Derk Tamminga in Ten Boer in May 1871.",
  "hindriktje-jans-schoonveld":
    "Daughter of Jan Arends Schoonveld and Grietje Harmannus Wierenga, Hindriktje Jans Schoonveld was 27 years old when she married Gerrit Hindriks Huisman in Ten Boer, Groningen on July 19, 1845. Together they raised daughter Tiebegien Huisman, maternal grandmother of Dutch-American immigrant Katie (Oosterhuis) Slagter.",

  // Earlier generation (Gen 9/10 parents from 1821–1845 civil marriage acts)
  "klaas-wijbes":
    "Living in the Groningen–Friesland borderlands during the late eighteenth and early nineteenth centuries, Klaas Wijbes married Janke Joannes and fathered Johannes Klasens Slagter. His patronymic name marks the final generation before the 1811 Dutch civil registry standardized the family surname Slagter, attested on Johannes's January 20, 1825 Grootegast marriage act.",
  "janke-joannes":
    "Wife of Klaas Wijbes in rural Groningen during the transition from patronymics to hereditary family names. Named on the January 20, 1825 Grootegast civil marriage register as the mother of Johannes Klasens Slagter, she stands among the earliest verified foremothers of the Slagter line.",
  "albert-hattums-zuiderhoff":
    "Patriarch of the Zuiderhoff (Suiderhof) household in the Westerkwartier region of Groningen, Albert Hattums married Froukjen Sijes in the late eighteenth or early nineteenth century. He is preserved in Groningen's civil archives as the father of Sietske (Sijtske) Alberts Zuiderhoff on her January 20, 1825 marriage act in Grootegast.",
  "froukjen-sijes":
    "Bearing a classic Frisian-Groningen patronymic, Froukjen Sijes married Albert Hattums Zuiderhoff and raised their family near Grootegast. She is named on the January 20, 1825 Grootegast civil marriage act as the mother of bride Sijtske Alberts Zuiderhoff, bridging eighteenth-century northern Dutch parish life to the Slagter lineage.",
  "teunis-jans-westra":
    "Born into the rural Frisian Westra family of the late eighteenth century, Teunis Jans Westra married Gerritje Gerrits Kingma in northeastern Friesland. Named on the May 14, 1840 Kollumerland c.a. marriage act of his son Jan Theunis Westra, he anchored the Westra branch that later united with the Slagters of Grootegast.",
  "gerritje-gerrits-kingma":
    "Member of the longstanding Frisian Kingma family, Gerritje Gerrits married Teunis Jans Westra and raised son Jan Theunis Westra in northeastern Friesland. Remembered on Jan's May 14, 1840 Kollumerland c.a. marriage register, her distinctive given name passed directly to her granddaughter Gerritje (Westra) Slagter.",
  "jan-jans-kiestra":
    "Living in northeastern Friesland around the turn of the nineteenth century, Jan Jans Kiestra married Trijntje Tebbes de Boer and raised their family in the farming communities around Kollumerland c.a. He is documented on the May 14, 1840 Kollumerland c.a. civil marriage act as the father of Maaike Jans Kiestra.",
  "trijntje-tebbes-de-boer":
    "Daughter of a Tebbe in the Frisian de Boer family, Trijntje Tebbes married Jan Jans Kiestra and raised daughter Maaike Jans Kiestra in northeastern Friesland. Her name is preserved on Maaike's May 14, 1840 Kollumerland c.a. marriage register to Jan Theunis Westra.",
  "brand-luitjens-dijkstra":
    "Patriarch of the Oostdongeradeel Dijkstra branch in coastal northeastern Friesland, Brand Luitjens Dijkstra married Anke Luitjens Bakker and passed his own father's name to his son Luitjen Brands Dijkstra. He is documented on Luitjen's May 3, 1836 Oostdongeradeel civil marriage act.",
  "anke-luitjens-bakker":
    "Born into the Frisian Bakker family, Anke Luitjens married Brand Luitjens Dijkstra in the coastal polder district of Oostdongeradeel, Friesland. She is named on the May 3, 1836 Oostdongeradeel marriage register as the mother of Civic Guard militiaman Luitjen Brands Dijkstra.",
  "tjerk-willems-schoenmaker-stellema":
    "Carrying the evocative double name Schoenmaker ('shoemaker') Stellema, Tjerk Willems lived in northeastern Friesland during the turn of the nineteenth century, when village craft names were crystallizing into permanent family surnames. He and his wife Antje Cornelis were the parents of Trijntje Tjerks Stelma, who married in Oostdongeradeel on May 3, 1836.",
  "antje-cornelis":
    "Wife of Tjerk Willems Schoenmaker Stellema in coastal northeastern Friesland, Antje Cornelis raised daughter Trijntje Tjerks Stelma in the rural communities of Oostdongeradeel. Her name is preserved on Trijntje's May 3, 1836 civil marriage register.",
  "sijtse-malda":
    "Eighteenth-century Frisian patriarch of the Malda (Molda) family in the coastal region of Oostdongeradeel. He and his wife Grietje Sijtzes were the parents of Lipke Malda—named on Lipke's November 12, 1821 Oostdongeradeel marriage act—whose family later settled in Oudwoude.",
  "grietje-sijtzes":
    "Married to Sijtse Malda in northeastern Friesland, Grietje Sijtzes raised son Lipke (Liepke Sijtzes) Malda during the Napoleonic era. She is preserved in Frisian civil archives through Lipke's November 12, 1821 Oostdongeradeel marriage register.",
  "pieter-hendriks-dijker":
    "Living in the dike-lined polders of northeastern Friesland, Pieter Hendriks Dijker married Antje Drewes and fathered Trijntje Pieters Dijker. Named on Trijntje's November 12, 1821 Oostdongeradeel marriage act to Lipke Malda, his surname reflects the sea-wall landscape of coastal Friesland.",
  "antje-drewes":
    "Wife of Pieter Hendriks Dijker in northeastern Friesland, Antje Drewes raised daughter Trijntje Pieters Dijker before Trijntje's November 12, 1821 wedding in Oostdongeradeel. Through her granddaughter Pieterke Malda of Oudwoude, her line connects directly to the Slagter–Jasper family in America.",
  "albert-gerrits-oosterhuis":
    "Living in Groningen's agricultural Hogeland during the late eighteenth and early nineteenth centuries, Albert Gerrits Oosterhuis married Aafke Freerks Oudman and raised son Freerk Alberts Oosterhuis. He is documented on Freerk's October 27, 1825 Bedum civil marriage act, anchoring four generations of Groningen Oosterhuis ancestors before the family's 1909 Iowa migration.",
  "aafke-freerks-oudman":
    "Born into the Oudman family of northern Groningen, Aafke Freerks married Albert Gerrits Oosterhuis and passed her father's name Freerk to her son Freerk Alberts Oosterhuis—a name carried through multiple generations. She is named on Freerk's October 27, 1825 civil marriage register in Bedum.",
  "klaas-jans-teisman":
    "Resident of the rural Groningen villages around Bedum in the late eighteenth and early nineteenth centuries, Klaas Jans Teisman married Janna Jans Havinga. Named on the October 27, 1825 Bedum marriage act of his daughter Martje Klaasen Teisman, he represents the deep Hogeland roots of the Oosterhuis line.",
  "janna-jans-havinga":
    "Bearing the quintessential Groningen surname Havinga, Janna Jans married Klaas Jans Teisman and raised daughter Martje Klaasen Teisman near Bedum. Her name is preserved on Martje's October 27, 1825 Bedum civil marriage register to Freerk Alberts Oosterhuis.",
  "rudolf-izaks-leutscher":
    "Son of an Izak in the Leutscher family of western Groningen, Rudolf Izaks married Trientje Pieters Leutscher and raised son Jakob Rudolfs Leutscher near Hoogkerk. Named on Jakob's May 8, 1833 Hoogkerk civil marriage act, Rudolf stood at the head of a close-knit Groningen family that remained rooted in Hoogkerk for generations.",
  "trientje-pieters-leutscher":
    "Wife of Rudolf Izaks Leutscher in the Hoogkerk area just west of Groningen city, Trientje Pieters raised son Jakob Rudolfs Leutscher. Named on Jakob's May 8, 1833 Hoogkerk marriage act, her given name Trientje echoed down through her granddaughter Trientje Leutscher and great-great-granddaughter Trientje ('Katie') Oosterhuis.",
  "jannes-izaks-leutscher":
    "Sharing the patronymic Izaks with his counterpart Rudolf in the Hoogkerk Leutscher clan, Jannes Izaks Leutscher married Grietje Maniels Leutscher in rural Groningen. He is recorded on the May 8, 1833 Hoogkerk civil marriage act as the father of bride Barber Jannes Leutscher.",
  "grietje-maniels-leutscher":
    "Wife of Jannes Izaks Leutscher in the countryside near Hoogkerk, Groningen, Grietje Maniels raised daughter Barber Jannes Leutscher. She is preserved in the Groninger Archieven on Barber's May 8, 1833 Hoogkerk civil marriage register.",
  "remke-willems-tamminga":
    "Patriarch of the Slochteren Tamminga branch in Groningen's Duurswold district, Remke Willems Tamminga married Grietje Derks van der Schuur and passed his father's given name to son Willem Remkes Tamminga. He is documented on Willem's May 23, 1826 Slochteren civil marriage act.",
  "grietje-derks-van-der-schuur":
    "Member of the Groningen van der Schuur family, Grietje Derks married Remke Willems Tamminga in the Slochteren district east of Groningen city. Named on her son Willem Remkes Tamminga's May 23, 1826 Slochteren marriage act, she passed her father's name Derk down to her grandson Derk Tamminga.",
  "kornelis-kornelis-van-timmeren":
    "Carrying the doubled patronymic Kornelis Kornelis, van Timmeren lived in the rural parishes of eastern Groningen during the late eighteenth and early nineteenth centuries. Married to Jantje Harms Huttinga, he is documented on the May 23, 1826 Slochteren civil marriage register as the father of Jantje Kornelis van Timmeren.",
  "jantje-harms-huttinga":
    "Bearing the Groningen surname Huttinga, Jantje Harms married Kornelis Kornelis van Timmeren and passed her own name to their daughter Jantje Kornelis van Timmeren. She is recorded in the Groninger Archieven on her daughter's May 23, 1826 Slochteren marriage act.",
  "hindrik-gerrits-huisman":
    "Living in the fertile Fivelingo claylands around Ten Boer, Groningen, Hindrik Gerrits Huisman married Tibechijn Arends Visscher and fathered Gerrit Hindriks Huisman. Named on Gerrit's July 19, 1845 Ten Boer civil marriage act, he belongs to the deep eastern-Groningen farming stock of the Tamminga–Huisman line.",
  "tibechijn-arends-visscher":
    "Wife of Hindrik Gerrits Huisman in the Ten Boer district of Groningen, Tibechijn Arends Visscher raised son Gerrit Hindriks Huisman during the early nineteenth century. Preserved on Gerrit's July 19, 1845 Ten Boer marriage register, her distinctive regional name passed to her granddaughter Tiebegien (Huisman) Tamminga.",
  "jan-arends-schoonveld":
    "Rooted in the canal-drained meadows of Groningen near Ten Boer, Jan Arends Schoonveld married Grietje Harmannus Wierenga and fathered Hindriktje Jans Schoonveld. He is recorded on Hindriktje's July 19, 1845 Ten Boer civil marriage act to Gerrit Hindriks Huisman.",
  "grietje-harmannus-wierenga":
    "Bearing the classic Groningen surname Wierenga (derived from the ancient dwelling mounds, or wierden, of the northern coast), Grietje Harmannus married Jan Arends Schoonveld. Named on the July 19, 1845 Ten Boer marriage act of her daughter Hindriktje Jans Schoonveld, she anchors the Wierenga–Schoonveld line in Groningen.",
};

export const DUTCH_DEPTH_PEOPLE: NewPersonRow[] = marriages.flatMap(
  ({ parents }) =>
    parents.map(([id, firstName, lastName], index) => ({
      id,
      firstName,
      lastName,
      sex: index % 2 ? "Female" : "Male",
      isLiving: false,
      story: DUTCH_DEPTH_STORIES[id],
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
