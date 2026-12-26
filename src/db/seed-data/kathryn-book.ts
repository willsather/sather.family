import type { NewPersonRow } from "../schema";
import type { SeedArtifact, SeedSource } from "./artifacts";
import type { SeedLifeEvent } from "./events";
import type { SeedParentChild, SeedUnion } from "./relations";

/**
 * Primary family records, photographs, military discharges, football programs,
 * and handwritten memoir from Kathryn Ann (Pendley) Edwards's memory book
 * compiled for her daughter Linda Ann (Edwards) Sparks.
 */
export const KATHRYN_BOOK_PEOPLE: NewPersonRow[] = [
  // ---- Dora Eugene & Kathryn Ann (Pendley) Edwards's eldest child ----
  {
    id: "kb-danny-edwards",
    firstName: "Danny",
    lastName: "Edwards",
    nickname: "Dan",
    sex: "Male",
    isLiving: true,
    birthYear: 1948,
    birthDateText: "1948",
    birthDateApprox: true,
    birthPlace: "Dallas, Dallas County, Texas, United States",
    birthCountry: "US",
    birthLat: 32.7767,
    birthLng: -96.797,
    familySide: "sparks",
    confidence: "verified",
    story:
      "Eldest child of Dora Eugene ('Gene') Edwards and Kathryn Ann (Pendley) Edwards, and older brother of Linda Ann (Edwards) Sparks. Kathryn wrote in her San Diego memoir that she was pregnant with Dan during their April 1948 train ride home to 1500 Apple Street, Dallas; enumerated as age 1 ('Danny, son') in the April 11, 1950 Dallas U.S. Census (ED 259-218, Sheet 4).",
    notes:
      "Confirmed by Kathryn's 1948 memoir ('pregnant with Dan') and April 11, 1950 Dallas Census (ED 259-218, Sheet 4, Line 24: 'Danny, son, age 1, b. Texas'). Confirm exact birth date and middle name with family.",
  },

  // ---- Kathryn Ann Pendley's 4 siblings (children of Ernest Neophus Pendley & Lena Greenfield) ----
  {
    id: "kb-eugene-bud-pendley",
    firstName: "Eugene",
    middleName: "M.",
    lastName: "Pendley",
    nickname: "Bud",
    sex: "Male",
    isLiving: false,
    birthYear: 1925,
    birthMonth: 9,
    birthDay: 9,
    birthDateText: "September 9, 1925",
    birthPlace: "Midlothian, Ellis County, Texas, United States",
    birthCountry: "US",
    birthLat: 32.4824,
    birthLng: -96.9945,
    deathYear: 2004,
    deathMonth: 9,
    deathDay: 7,
    deathDateText: "September 7, 2004",
    deathPlace: "Kemp, Kaufman County, Texas, United States",
    deathCountry: "US",
    familySide: "sparks",
    confidence: "verified",
    story:
      "Son of Ernest Neophus Pendley and Lena Greenfield, and brother of Kathryn Ann (Pendley) Edwards (known to Linda Sparks as 'Uncle Bud' and in childhood photos as 'Buddy'). Photographed with his grandmother Granny Lu (Luticia Lavender Greenfield) right before enlisting in the U.S. Navy in 1942.",
    notes:
      "Verified via SSA NUMIDENT (born Sep 9, 1925, Midlothian, Ellis Co., TX to Earnest Pendley & Lena Greenfield; died Sep 7, 2004, Zip 75143) and Kathryn's memory book ('Uncle Bud — last picture before enlisted in Navy 42').",
  },
  {
    id: "kb-naomi-pendley",
    firstName: "Naomi",
    lastName: "Pendley",
    maidenName: "Pendley",
    sex: "Female",
    isLiving: false,
    birthPlace: "Ellis County, Texas, United States",
    birthCountry: "US",
    birthLat: 32.4824,
    birthLng: -96.9945,
    familySide: "sparks",
    confidence: "verified",
    story:
      "Elder sister of Kathryn Ann (Pendley) Edwards and daughter of Ernest Neophus Pendley and Lena Greenfield. Featured throughout Kathryn's memory book as a child with Granny Lu, Aunt Mary, Buddy, Louine, and five-year-old Kathryn.",
    notes:
      "Documented across 4 captioned photographs in Kathryn's memory book ('Me about 5, Naomi & Granny Lu', 'Naomi, Buddy, Aunt Mary', 'Mother holding Buddy & Louine in front - Naomi on left'). Confirm exact birth/death dates and married surname.",
  },
  {
    id: "kb-louine-pendley",
    firstName: "Louine",
    lastName: "Pendley",
    maidenName: "Pendley",
    sex: "Female",
    isLiving: false,
    birthPlace: "Texas, United States",
    birthCountry: "US",
    birthLat: 32.7767,
    birthLng: -96.797,
    familySide: "sparks",
    confidence: "verified",
    story:
      "Sister of Kathryn Ann (Pendley) Edwards and daughter of Ernest Neophus Pendley and Lena Greenfield. Lived at 1500 Apple Street in Dallas with Mother Lena, Kathryn, and Delaine, and went skating at Fair Park the night Kathryn met Dora Eugene ('Gene') Edwards.",
    notes:
      "Documented in Kathryn's handwritten memoir (1500 Apple St., Fair Park skating rink) and childhood/adult photographs ('Delaine, Jerry, Louine'). Confirm exact birth/death dates and married surname.",
  },
  {
    id: "kb-delaine-pendley",
    firstName: "Delaine",
    lastName: "Pendley",
    maidenName: "Pendley",
    sex: "Female",
    isLiving: false,
    birthPlace: "Texas, United States",
    birthCountry: "US",
    birthLat: 32.7767,
    birthLng: -96.797,
    familySide: "sparks",
    confidence: "verified",
    story:
      "Sister of Kathryn Ann (Pendley) Edwards and daughter of Ernest Neophus Pendley and Lena Greenfield. Lived at 1500 Apple Street in Dallas with Mother Lena, Louine, and Kathryn, and accompanied Kathryn and Louine to the Fair Park skating rink the evening Kathryn met Gene Edwards.",
    notes:
      "Documented in Kathryn's handwritten memoir and captioned family photos ('Buddy, Aunt Mary, Mother, Delaine, me, Louine'; 'Delaine, Jerry, Louine'). Confirm exact birth/death dates and married surname.",
  },

  // ---- Lena Greenfield's 4 full siblings (children of Dr. J. T. S. Greenfield & Luticia "Granny Lu" Lavender) ----
  {
    id: "kb-mary-turner-greenfield",
    firstName: "Mary",
    middleName: "Turner",
    lastName: "Greenfield",
    maidenName: "Greenfield",
    nickname: "Aunt Mary",
    sex: "Female",
    isLiving: false,
    birthYear: 1891,
    birthDateText: "1891",
    birthPlace: "Williamsport, Maury County, Tennessee, United States",
    birthCountry: "US",
    birthLat: 35.6987,
    birthLng: -87.2325,
    deathYear: 1990,
    deathDateText: "1990",
    deathPlace: "Texas, United States",
    deathCountry: "US",
    familySide: "sparks",
    confidence: "verified",
    story:
      "Eldest child of Dr. James Thomas Sanford Greenfield and Luticia ('Granny Lu') Lavender, and elder sister of Lena (Greenfield) Pendley. Photographed in the Ovilla one-room schoolhouse class portrait (c. 1900) and throughout Kathryn's memory book with Granny Lu, Lena, Earl, Duke, and Tom.",
    notes:
      "Aunt Mary in Kathryn's memory book (6 photos); birth/death years 1891–1990 corroborated by Greenfield family records.",
  },
  {
    id: "kb-thomas-gurod-greenfield",
    firstName: "Thomas",
    middleName: "Gurod",
    lastName: "Greenfield",
    nickname: "Uncle Tom / Sweetie",
    sex: "Male",
    isLiving: false,
    birthYear: 1892,
    birthDateText: "1892",
    birthPlace: "Williamsport, Maury County, Tennessee, United States",
    birthCountry: "US",
    birthLat: 35.6987,
    birthLng: -87.2325,
    deathYear: 1968,
    deathDateText: "1968",
    deathPlace: "Texas, United States",
    deathCountry: "US",
    occupation: "Farmer · WWI U.S. Army Private",
    familySide: "sparks",
    confidence: "verified",
    story:
      "Son of Dr. James Thomas Sanford Greenfield and Luticia ('Granny Lu') Lavender, and Kathryn Ann Pendley's favorite uncle ('Sweetie'), who bought her bus ticket to San Diego in 1947 to join Gene Edwards. Inducted into the U.S. Army on August 26, 1918 at Waxahachie, Texas (Serial #3978499, Private, 28th Co., 7th Bn., 165th Depot Brigade; 5'10½\", blue eyes, light hair, farmer) and honorably discharged February 4, 1919 at Camp Travis, Texas.",
    notes:
      "Full name Thomas Gurod Greenfield and WWI service verified by original Feb 4, 1919 Honorable Discharge & Enlistment Record in Kathryn's memory book (enlisted age 25 in Aug 1918 -> b. 1892/1893; family tree records 1892–1968).",
  },
  {
    id: "kb-earl-moore-greenfield",
    firstName: "Earl",
    middleName: "Moore",
    lastName: "Greenfield",
    nickname: "Uncle Earl",
    sex: "Male",
    isLiving: false,
    birthYear: 1894,
    birthDateText: "1894",
    birthPlace: "Williamsport, Maury County, Tennessee, United States",
    birthCountry: "US",
    birthLat: 35.6987,
    birthLng: -87.2325,
    deathYear: 1984,
    deathDateText: "1984",
    deathPlace: "Texas, United States",
    deathCountry: "US",
    occupation: "WWI U.S. Navy Veteran",
    familySide: "sparks",
    confidence: "verified",
    story:
      "Son of Dr. James Thomas Sanford Greenfield and Luticia ('Granny Lu') Lavender, and brother of Lena (Greenfield) Pendley. Served in the U.S. Navy during World War I (photographed in sailor dress uniform in Kathryn's memory book) and married Aunt Kathryn.",
    notes:
      "Uncle Earl in Kathryn's memory book (WWI Navy portrait & family reunion photos with wife Aunt Kathryn); years 1894–1984 corroborated by Greenfield family records.",
  },
  {
    id: "kb-kathryn-greenfield",
    firstName: "Kathryn",
    lastName: "Greenfield",
    nickname: "Aunt Kathryn",
    sex: "Female",
    isLiving: false,
    birthCountry: "US",
    familySide: "sparks",
    confidence: "verified",
    story:
      "Wife of Earl Moore ('Uncle Earl') Greenfield, photographed in Kathryn's memory book alongside Uncle Tom, Uncle Earl, Witt Lavender, and her brother Jack.",
    notes:
      "Identified in Kathryn's memory book caption: 'Aunt Kathryn (Earl's wife), Uncle Tom, Uncle Earl, Witt & Jack (Aunt Kathryn's brother)'.",
  },
  {
    id: "kb-dewey-duke-greenfield",
    firstName: "Dewey",
    middleName: "Lee",
    lastName: "Greenfield",
    nickname: "Uncle Duke",
    sex: "Male",
    isLiving: false,
    birthYear: 1898,
    birthDateText: "1898",
    birthPlace: "Williamsport, Maury County, Tennessee, United States",
    birthCountry: "US",
    birthLat: 35.6987,
    birthLng: -87.2325,
    deathYear: 1969,
    deathDateText: "1969",
    deathPlace: "Texas, United States",
    deathCountry: "US",
    familySide: "sparks",
    confidence: "verified",
    story:
      "Youngest son of Dr. James Thomas Sanford Greenfield and Luticia ('Granny Lu') Lavender, and brother of Lena (Greenfield) Pendley. Known in the family as 'Uncle Duke'; father of sons Bobby and Harold Greenfield.",
    notes:
      "Uncle Duke in Kathryn's memory book (with sons Bobby & Harold, Granny Lu, and Uncle Tom); full name Dewey Lee Greenfield (1898–1969) corroborated by Greenfield family records.",
  },

  // ---- Luticia ("Granny Lu") Lavender's 7 siblings (all 8 sworn in the April 30, 1932 Affidavit) ----
  {
    id: "kb-wence-c-lavender",
    firstName: "Wence",
    middleName: "C.",
    lastName: "Lavender",
    sex: "Male",
    isLiving: false,
    birthPlace: "Maury County, Tennessee, United States",
    birthCountry: "US",
    familySide: "sparks",
    confidence: "verified",
    story:
      "Son of John Calvert Lavender and Mary Frances ('Babe') Potts, and brother of Luticia ('Granny Lu') Lavender Greenfield. Listed first among the eight living Lavender children in the April 30, 1932 sworn heirship affidavit, then residing in Carnegie, Oklahoma.",
    notes:
      "Named as #1 living child in April 30, 1932 Freestone Co., TX sworn affidavit: 'Wence C. Lavender, Carnegie, Oklahoma'.",
  },
  {
    id: "kb-p-l-lavender",
    firstName: "P.",
    middleName: "L.",
    lastName: "Lavender",
    sex: "Male",
    isLiving: false,
    birthPlace: "Maury County, Tennessee, United States",
    birthCountry: "US",
    familySide: "sparks",
    confidence: "verified",
    story:
      "Child of John Calvert Lavender and Mary Frances ('Babe') Potts, and sibling of Luticia ('Granny Lu') Lavender Greenfield. Residing on Route #2, Midlothian, Texas in April 1932.",
    notes:
      "Named as #3 living child in April 30, 1932 sworn affidavit: 'P. L. Lavender, Midlothian, Texas, R#2'. Confirm full given names.",
  },
  {
    id: "kb-viola-lavender-cox",
    firstName: "Viola",
    lastName: "Cox",
    maidenName: "Lavender",
    nickname: "Aunt Viola",
    sex: "Female",
    isLiving: false,
    birthYear: 1882,
    birthMonth: 5,
    birthDay: 1,
    birthDateText: "May 1, 1882",
    birthPlace: "Williamsport, Maury County, Tennessee, United States",
    birthCountry: "US",
    birthLat: 35.6987,
    birthLng: -87.2325,
    deathYear: 1968,
    deathMonth: 7,
    deathDay: 15,
    deathDateText: "July 15, 1968",
    deathPlace: "Midlothian, Ellis County, Texas, United States",
    deathCountry: "US",
    familySide: "sparks",
    confidence: "verified",
    story:
      "Daughter of John Calvert Lavender and Mary Frances ('Babe') Potts, and sister of Luticia ('Granny Lu') Lavender Greenfield. Widowed by 1932 on Route #2, Midlothian, Texas; mother of daughters Mary Elizabeth and Selma, photographed with Granny Lu and Aunt Dena ('3 Sisters') in Kathryn's memory book.",
    notes:
      "Verified by April 30, 1932 sworn affidavit ('Viola (Lavender) Cox, widow, Midlothian, Texas, R#2'), Kathryn's memory book photos, and SSA NUMIDENT (b. May 1, 1882, Williamsport, TN to John C. Lavender & Mary Potts; d. Jul 15, 1968, Zip 76065).",
  },
  {
    id: "kb-j-b-lavender",
    firstName: "J.",
    middleName: "B.",
    lastName: "Lavender",
    sex: "Male",
    isLiving: false,
    birthPlace: "Maury County, Tennessee, United States",
    birthCountry: "US",
    familySide: "sparks",
    confidence: "verified",
    story:
      "Child of John Calvert Lavender and Mary Frances ('Babe') Potts, and sibling of Luticia ('Granny Lu') Lavender Greenfield. Residing on Route #2, Midlothian, Texas in April 1932.",
    notes:
      "Named as #5 living child in April 30, 1932 sworn affidavit: 'J. B. Lavender, Midlothian, Texas, R#2'. Confirm full given names.",
  },
  {
    id: "kb-grover-c-lavender",
    firstName: "Grover",
    middleName: "C.",
    lastName: "Lavender",
    nickname: "Grover",
    sex: "Male",
    isLiving: false,
    birthYear: 1887,
    birthMonth: 8,
    birthDay: 23,
    birthDateText: "August 23, 1887",
    birthPlace: "Maury County, Tennessee, United States",
    birthCountry: "US",
    birthLat: 35.6987,
    birthLng: -87.2325,
    deathYear: 1951,
    deathMonth: 9,
    deathDay: 29,
    deathDateText: "September 29, 1951",
    deathPlace: "Midlothian, Ellis County, Texas, United States",
    deathCountry: "US",
    familySide: "sparks",
    confidence: "verified",
    story:
      "One of the Lavender triplets (Grover, Witt, and Dena) born August 23, 1887 in Tennessee to John Calvert Lavender and Mary Frances ('Babe') Potts, and younger brother of Granny Lu. Resided on Route #2, Midlothian, Texas; married Gena Sollman.",
    notes:
      "Verified by April 30, 1932 sworn affidavit (#6 'G. C. Lavender'), Kathryn's memory book ('Grover on left — one of triplets, they were Grover, Witt, & Dena'), Ellis Co. cemetery index (1887–1951), and SSA NUMIDENT (b. Aug 23, 1887, TN; d. Sep 29, 1951).",
  },
  {
    id: "kb-witt-t-lavender",
    firstName: "Witt",
    middleName: "T.",
    lastName: "Lavender",
    nickname: "Witt",
    sex: "Male",
    isLiving: false,
    birthYear: 1887,
    birthMonth: 8,
    birthDay: 23,
    birthDateText: "August 23, 1887",
    birthPlace: "Maury County, Tennessee, United States",
    birthCountry: "US",
    birthLat: 35.6987,
    birthLng: -87.2325,
    familySide: "sparks",
    confidence: "verified",
    story:
      "One of the Lavender triplets (Grover, Witt, and Dena) born August 23, 1887 in Tennessee to John Calvert Lavender and Mary Frances ('Babe') Potts, and younger brother of Granny Lu. Resided on Route #2, Midlothian, Texas and photographed outdoors with Uncle Tom and Uncle Earl Greenfield.",
    notes:
      "Verified by April 30, 1932 sworn affidavit (#7 'W. T. Lavender, Midlothian, Texas, R#2') and Kathryn's memory book ('triplets: Grover, Witt, & Dena'; photo with Uncle Tom & Uncle Earl).",
  },
  {
    id: "kb-dena-lavender-petty",
    firstName: "Dena",
    lastName: "Petty",
    maidenName: "Lavender",
    nickname: "Aunt Dena",
    sex: "Female",
    isLiving: false,
    birthYear: 1887,
    birthMonth: 8,
    birthDay: 23,
    birthDateText: "August 23, 1887",
    birthPlace: "Maury County, Tennessee, United States",
    birthCountry: "US",
    birthLat: 35.6987,
    birthLng: -87.2325,
    familySide: "sparks",
    confidence: "verified",
    story:
      "One of the Lavender triplets (Grover, Witt, and Dena) born August 23, 1887 in Tennessee to John Calvert Lavender and Mary Frances ('Babe') Potts, and younger sister of Luticia ('Granny Lu') Lavender Greenfield. Resided on Route #3, Lewisville, Texas in 1932 and photographed with Granny Lu and Aunt Viola ('3 Sisters') as well as in a later color portrait with Granny Lu.",
    notes:
      "Verified by April 30, 1932 sworn affidavit (#8 'Dena (Lavender) Petty, Louisville [Lewisville], Texas, R#3') and Kathryn's memory book (spelled 'Dena' and 'Deana').",
  },

  // ---- Potts / Humphrey ancestors & relatives sworn in the April 30, 1932 Affidavit ----
  {
    id: "kb-louis-humphrey",
    firstName: "Louis",
    lastName: "Humphrey",
    sex: "Male",
    isLiving: false,
    birthCountry: "US",
    familySide: "sparks",
    confidence: "verified",
    story:
      "Father of Martha ('Patsy') Humphrey Potts and brother of William Pelham Humphrey (whose historic Beaumont/Spindletop, Texas estate prompted the 1932 heirship affidavits across Texas).",
    notes:
      "Established by the April 30, 1932 sworn Freestone County, Texas affidavit of 91-year-old Mrs. Martha Potts Byers: 'Patsy Humphrey Potts being a daughter of Louis Humphrey, who was a brother of William Pelham Humphrey'.",
  },
  {
    id: "kb-martha-potts-byers",
    firstName: "Martha",
    lastName: "Byers",
    maidenName: "Potts",
    sex: "Female",
    isLiving: false,
    birthYear: 1841,
    birthDateText: "c. 1841",
    birthDateApprox: true,
    birthCountry: "US",
    deathPlace: "Teague, Freestone County, Texas, United States",
    deathCountry: "US",
    familySide: "sparks",
    confidence: "verified",
    story:
      "Daughter of John Potts and Patsy (Humphrey) Potts. At age 91 on April 30, 1932, while living in Teague, Freestone County, Texas with her daughter Mrs. Maggie Looney, she swore by her mark ('X') the heirloom heirship affidavit detailing the Potts–Humphrey–Lavender lineage and all eight children of John C. Lavender and Mary ('Babe') Potts. Photographed sitting on the porch beside Granny Lu in Kathryn's memory book.",
    notes:
      "Age 91 on April 30, 1932 (b. c. 1841); witnessed by daughter Mrs. Maggie Looney. Photographed with Granny Lu ('Martha Potts — relative of Granny Lu's, she is the one signed her X on legal paper').",
  },
];

export const KATHRYN_BOOK_PARENT_CHILD: SeedParentChild[] = [
  // Danny Edwards -> Dora & Kathryn
  {
    parentId: "fs-dora-eugene-edwards-gx29-h73",
    childId: "kb-danny-edwards",
    confidence: "verified",
  },
  {
    parentId: "fs-kathryn-ann-pendley-gx29-42n",
    childId: "kb-danny-edwards",
    confidence: "verified",
  },

  // Kathryn's 4 Pendley siblings -> Ernest Neophus Pendley & Lena Greenfield
  ...(
    [
      "kb-eugene-bud-pendley",
      "kb-naomi-pendley",
      "kb-louine-pendley",
      "kb-delaine-pendley",
    ] as const
  ).flatMap((childId) => [
    {
      parentId: "fs-ernest-neophus-pendley-knzg-dvx",
      childId,
      confidence: "verified" as const,
    },
    {
      parentId: "fs-lena-greenfield-kzpb-cyv",
      childId,
      confidence: "verified" as const,
    },
  ]),

  // Lena's 4 Greenfield siblings -> Dr. J. T. S. Greenfield & Luticia "Granny Lu" Lavender
  ...(
    [
      "kb-mary-turner-greenfield",
      "kb-thomas-gurod-greenfield",
      "kb-earl-moore-greenfield",
      "kb-dewey-duke-greenfield",
    ] as const
  ).flatMap((childId) => [
    {
      parentId: "fs-dr-james-thomas-sanford-greenfield-klj2-f2g",
      childId,
      confidence: "verified" as const,
    },
    {
      parentId: "fs-luticia-lutitia-lavendar-k2qq-y8b",
      childId,
      confidence: "verified" as const,
    },
  ]),

  // Granny Lu's 7 Lavender siblings -> John Calvert Lavender & Mary Frances ("Babe") Potts
  ...(
    [
      "kb-wence-c-lavender",
      "kb-p-l-lavender",
      "kb-viola-lavender-cox",
      "kb-j-b-lavender",
      "kb-grover-c-lavender",
      "kb-witt-t-lavender",
      "kb-dena-lavender-petty",
    ] as const
  ).flatMap((childId) => [
    {
      parentId: "fs-john-calvert-lavender-lrmx-7mk",
      childId,
      confidence: "verified" as const,
    },
    {
      parentId: "fs-mary-frances-potts-lhdy-g5f",
      childId,
      confidence: "verified" as const,
    },
  ]),

  // Louis Humphrey -> Martha ("Patsy") Humphrey Potts
  {
    parentId: "kb-louis-humphrey",
    childId: "fs-martha-patsey-humphrey-2w3y-b57",
    confidence: "verified",
  },
  // Martha (Potts) Byers -> John Calvin Potts & Martha ("Patsy") Humphrey Potts
  {
    parentId: "fs-john-calvin-potts-lr4v-phn",
    childId: "kb-martha-potts-byers",
    confidence: "verified",
  },
  {
    parentId: "fs-martha-patsey-humphrey-2w3y-b57",
    childId: "kb-martha-potts-byers",
    confidence: "verified",
  },
];

export const KATHRYN_BOOK_UNIONS: SeedUnion[] = [
  {
    id: "union-kb-earl-kathryn-greenfield",
    person1Id: "kb-earl-moore-greenfield",
    person2Id: "kb-kathryn-greenfield",
    status: "married",
    confidence: "verified",
    notes: "Documented in Kathryn's memory book ('Aunt Kathryn, Earl's wife').",
  },
];

export const KATHRYN_BOOK_LIFE_EVENTS: SeedLifeEvent[] = [
  {
    id: "ev-kb-lavender-cw-enlist",
    personId: "fs-john-calvert-lavender-lrmx-7mk",
    eventType: "military",
    title: "Enlisted in Co. K, 2nd U.S. Volunteer Infantry (Civil War)",
    year: 1864,
    month: 10,
    day: 13,
    dateText: "October 13, 1864",
    place: "Tennessee",
    country: "US",
    description:
      "Enrolled for one year under Capt. Carter Berkley, Co. K, 2nd Regiment U.S. Volunteer Infantry.",
    sortOrder: 10,
  },
  {
    id: "ev-kb-lavender-cw-discharge",
    personId: "fs-john-calvert-lavender-lrmx-7mk",
    eventType: "military",
    title: "Honorably Discharged at Fort Leavenworth, Kansas",
    year: 1865,
    month: 11,
    day: 7,
    dateText: "November 7, 1865",
    place: "Fort Leavenworth, Kansas",
    country: "US",
    description:
      "Discharged from Co. K, 2nd U.S. Volunteer Infantry; rail/river transportation furnished Dec 6, 1865 from Fort Leavenworth to St. Louis, MO.",
    sortOrder: 15,
  },
  {
    id: "ev-kb-tom-greenfield-wwi",
    personId: "kb-thomas-gurod-greenfield",
    eventType: "military",
    title: "WWI U.S. Army Service (165th Depot Brigade)",
    year: 1918,
    month: 8,
    day: 26,
    dateText: "August 26, 1918 – February 4, 1919",
    place: "Camp Travis, San Antonio, Texas",
    country: "US",
    description:
      "Inducted at Waxahachie, TX (Serial #3978499); Private, 28th Co., 7th Bn., 165th Depot Brigade; honorably discharged Feb 4, 1919.",
    sortOrder: 10,
  },
  {
    id: "ev-kb-bud-pendley-navy",
    personId: "kb-eugene-bud-pendley",
    eventType: "military",
    title: "Enlisted in the U.S. Navy (WWII)",
    year: 1942,
    dateText: "1942",
    place: "Texas",
    country: "US",
    description:
      "Photographed with grandmother Granny Lu shortly before enlisting in the U.S. Navy in 1942.",
    sortOrder: 10,
  },
  {
    id: "ev-kb-dora-navy-enlist",
    personId: "fs-dora-eugene-edwards-gx29-h73",
    eventType: "military",
    title: "Enlisted in the U.S. Navy (WWII)",
    year: 1945,
    month: 6,
    day: 23,
    dateText: "June 23, 1945",
    place: "Marietta, Washington County, Ohio",
    country: "US",
    description:
      "Left high school as a senior and enlisted three days before his 18th birthday (Serial #570 85 85); trained at NTC Great Lakes, IL and NAS Dallas (Grand Prairie), TX.",
    sortOrder: 10,
  },
  {
    id: "ev-kb-dora-football-1946",
    personId: "fs-dora-eugene-edwards-gx29-h73",
    eventType: "milestone",
    title: "Ottumwa Naval Pre-Flight Seahawks Football (#43 End)",
    year: 1946,
    month: 10,
    day: 20,
    dateText: "October 20, 1946",
    place: "Ottumwa, Iowa / Jacksonville, Florida",
    country: "US",
    description:
      "Served as Commissary cook and played End (#43, 6'0\", 160 lbs, S1/c) for the Ottumwa Naval Pre-Flight School Seahawks, including the Oct 20, 1946 game against Jax Navy at Jacksonville Municipal Stadium.",
    sortOrder: 15,
  },
  {
    id: "ev-kb-dora-engaged",
    personId: "fs-dora-eugene-edwards-gx29-h73",
    eventType: "milestone",
    title: "Engaged to Kathryn Ann Pendley (Valentine's Day)",
    year: 1947,
    month: 2,
    day: 14,
    dateText: "February 14, 1947",
    place: "Pappa's Show Land, Dallas, Texas",
    country: "US",
    description:
      "Celebrated engagement on Valentine's Day 1947 during his first leave back to Texas after proposing by letter from Iowa.",
    sortOrder: 18,
  },
  {
    id: "ev-kb-kathryn-engaged",
    personId: "fs-kathryn-ann-pendley-gx29-42n",
    eventType: "milestone",
    title: "Engaged to Dora Eugene ('Gene') Edwards",
    year: 1947,
    month: 2,
    day: 14,
    dateText: "February 14, 1947",
    place: "Pappa's Show Land, Dallas, Texas",
    country: "US",
    description:
      "Met Gene at the Fair Park skating rink in Dallas with sisters Louine and Delaine; engaged Valentine's Day 1947.",
    sortOrder: 18,
  },
  {
    id: "ev-kb-dora-navy-discharge-1948",
    personId: "fs-dora-eugene-edwards-gx29-h73",
    eventType: "military",
    title: "Honorably Discharged from Active U.S. Navy Duty",
    year: 1948,
    month: 4,
    day: 27,
    dateText: "April 27, 1948",
    place: "U.S. Naval Training Center, San Diego, California",
    country: "US",
    description:
      "Seaman, USN (2 yrs 10 mos 5 days active service; World War II Victory Medal). Returned by train with pregnant wife Kathryn to 1500 Apple Street, Dallas.",
    sortOrder: 25,
  },
  {
    id: "ev-kb-dora-navy-reserve-1953",
    personId: "fs-dora-eugene-edwards-gx29-h73",
    eventType: "military",
    title: "Honorably Discharged from U.S. Naval Reserve",
    year: 1953,
    month: 4,
    day: 27,
    dateText: "April 27, 1953",
    place: "Eighth Naval District, New Orleans, Louisiana",
    country: "US",
    description:
      "Completed 5 years in U.S. Naval Reserve (USNR-R); total net service 7 years, 10 months, 5 days.",
    sortOrder: 30,
  },
];

export const KATHRYN_BOOK_ARTIFACTS: SeedArtifact[] = [
  // ---- Combined Multi-Page / Front+Back Primary Documents ----
  {
    id: "art-kb-lavender-civil-war-discharge",
    title:
      "1865 Civil War Honorable Discharge & 1868 Oath of Identity — Pvt. John C. Lavender (Front & Back)",
    description:
      "Combined front and back scan of the original November 7, 1865 Civil War Honorable Discharge issued at Fort Leavenworth, Kansas to Private John Calvert Lavender (Company K, 2nd Regiment U.S. Volunteer Infantry), with his sworn September 23, 1868 Oath of Identity from Williamsport, Maury County, Tennessee on the reverse.",
    artifactType: "military_record",
    blobKey: "kb-lavender-civil-war-discharge",
    mimeType: "image/jpeg",
    year: 1865,
    dateText: "November 7, 1865 / September 23, 1868",
    place: "Fort Leavenworth, Kansas / Williamsport, Maury County, Tennessee",
    repository: "Kathryn (Pendley) Edwards Family Memory Book (Linda Sparks)",
    transcription:
      "FRONT: 'To all whom it may Concern — Know ye, That John C. Lavender, a Private of Captain Carter Berkley's Company (K), 2nd Regiment of U.S. Infantry Volunteers, who was enrolled on the 13th day of October 1864 to serve one year or during the war, is hereby DISCHARGED from the service of the United States this 7th day of November 1865, at Fort Leavenworth... born in the State of Tennessee, is 28 [or 32] years of age, 6 feet 0½ inches high, dark complexion, gray eyes, black hair, and by occupation, when enrolled, a Farmer.' Top endorsement: 'Transportation furnished by Capt. H. L. Thayer AQM from Fort Leavenworth Kans to St. Louis Mo Dec 6/65' · 'Claim 295,881 of 1906' · Stamp: 'JUL 28 1910'.\nBACK (Oath of Identity): 'I John C. Lavender of the town of Williamsport, County of Maury in the State of Tennessee... this 23rd day of September 1868... declares that he is the identical John C. Lavender who was a Private in Co. K, 2nd U.S. Vols.' Signed 'John C. (his X mark) Lavender', attested by Jas. B. Greenfield. Stamps: 'BOUNTY REJECTED DEC 27 1875', 'Ctf 691,058 Jno. C. Lavender K 2 U.S. Vols.', 'W. H. WILLS, Attorney at Law, Washington D.C.'",
    analysis:
      "Remarkable surviving 1865 original military discharge documenting John Calvert Lavender's Civil War service in the 2nd U.S. Volunteer Infantry on the western frontier and his residence in Williamsport, Maury County, Tennessee.",
    personIds: [
      "fs-john-calvert-lavender-lrmx-7mk",
      "fs-luticia-lutitia-lavendar-k2qq-y8b",
    ],
  },
  {
    id: "art-kb-greenfield-lavender-marriage-1890",
    title:
      "1890 Marriage Certificate — Dr. J. T. S. Greenfield & Luticia Lavender (Maury County, TN)",
    description:
      "Certified Maury County, Tennessee Marriage Certificate (issued June 11, 1936 with embossed red county seal) recording the June 19, 1890 marriage of J. T. S. Greenfield and Luticia Lavender by R. C. Puckett, J.P.",
    artifactType: "marriage_record",
    blobKey: "kb-greenfield-lavender-marriage-1890",
    mimeType: "image/jpeg",
    year: 1890,
    dateText: "June 19, 1890",
    place: "Columbia, Maury County, Tennessee",
    repository: "Kathryn (Pendley) Edwards Family Memory Book (Linda Sparks)",
    transcription:
      "MARRIAGE CERTIFICATE — State of Tennessee, Maury County. This Certifies, that J. T. S. Greenfield and Luticia Lavender were united by R. C. Puckett, J.P. in the Holy Bonds of Matrimony on the 19th day of June in the year of our Lord, 1890, as appears of record in my office in Marriage Record, Book No. W-7, Page 18, License 82. Given under my hand and seal of said County at office in Columbia, Tennessee, this 11 day of June 1936. W. O. Witherspoon, Clerk of the County Court.",
    analysis:
      "Confirms the exact June 19, 1890 marriage date, Book W-7 Page 18 License 82, and official 'Lavender' spelling for Granny Lu.",
    personIds: [
      "fs-dr-james-thomas-sanford-greenfield-klj2-f2g",
      "fs-luticia-lutitia-lavendar-k2qq-y8b",
      "fs-lena-greenfield-kzpb-cyv",
    ],
  },
  {
    id: "art-kb-potts-lavender-affidavit-1932",
    title:
      "1932 Sworn Heirship Affidavit — Mrs. Martha Potts Byers (Age 91) Naming All 8 Lavender Siblings",
    description:
      "Photostat of the April 30, 1932 Freestone County, Texas sworn affidavit by 91-year-old Mrs. Martha Potts Byers (living in Teague, TX with daughter Mrs. Maggie Looney), proving the Potts–Humphrey–Lavender lineage and listing all eight living children of John C. Lavender and Mary ('Babe') Potts.",
    artifactType: "document",
    blobKey: "kb-potts-lavender-affidavit-1932",
    mimeType: "image/jpeg",
    year: 1932,
    dateText: "April 30, 1932",
    place: "Teague, Freestone County, Texas",
    repository: "Kathryn (Pendley) Edwards Family Memory Book (Linda Sparks)",
    transcription:
      "THE STATE OF TEXAS, County of Freestone. Before me... personally appeared Mrs. Martha Potts Byers... That she is now 91 years old; that she lives in Teague, Freestone County, Texas, with her daughter, Mrs. Maggie Looney; That she was acquainted with Mary Potts, nick named 'Babe', who married John C. Lavender, both of whom are now dead; That the said 'Babe' Potts was affiant's niece, the latter being a daughter of Polly Potts, sister of affiant; That Polly Potts and affiant are daughters of Patsy Humphrey Potts and John Potts, the said Patsy Humphrey Potts being a daughter of Louis Humphrey, who was a brother of William Pelham Humphrey... That the said Mary ('Babe') Potts had one sister named Frances, and one brother named William, both of whom are now dead; That there were born to the said Mary ('Babe') Lavender and her husband John C. Lavender the following named children, all of whom are now living:\n1. Wence C. Lavender, Carnegie, Oklahoma;\n2. Luticia (Lavender) Greenfield, widow, Midlothian, Texas, R#2;\n3. P. L. Lavender, Midlothian, Texas, R#2;\n4. Viola (Lavender) Cox, widow, Midlothian, Texas, R#2;\n5. J. B. Lavender, Midlothian, Texas, R#2;\n6. G. C. Lavender, Midlothian, Texas, R#2;\n7. W. T. Lavender, Midlothian, Texas, R#2;\n8. Dena (Lavender) Petty, Louisville [Lewisville], Texas, R#3.\nWitness: Mrs. Maggie Looney · Signed: Mrs. Martha (her X mark) Potts Byers · Sworn April 30, 1932 before G. W. Fryer, Notary Public, Freestone County, Texas.",
    analysis:
      "Kathryn's caption noted 'We don't know what it was?' — the reference to William Pelham Humphrey identifies this as a 1932 heirship claim tied to the famous Pelham Humphrey Spindletop/Beaumont Texas oil-land estate. It documents all 8 Lavender siblings, adds Patsy Humphrey's father Louis Humphrey, and surfaces an important generational discrepancy (whether Mary 'Babe' Potts was the daughter of Polly Potts, granddaughter of John & Patsy Potts, rather than their direct daughter).",
    personIds: [
      "fs-luticia-lutitia-lavendar-k2qq-y8b",
      "fs-john-calvert-lavender-lrmx-7mk",
      "fs-mary-frances-potts-lhdy-g5f",
      "fs-martha-patsey-humphrey-2w3y-b57",
      "kb-louis-humphrey",
      "kb-martha-potts-byers",
      "kb-wence-c-lavender",
      "kb-p-l-lavender",
      "kb-viola-lavender-cox",
      "kb-j-b-lavender",
      "kb-grover-c-lavender",
      "kb-witt-t-lavender",
      "kb-dena-lavender-petty",
    ],
  },
  {
    id: "art-kb-greenfield-wwi-discharge",
    title:
      "1919 WWI U.S. Army Honorable Discharge & Enlistment Record — Pvt. Thomas Gurod Greenfield (Front & Back)",
    description:
      "Combined front and back scan of Uncle Tom ('Sweetie') Greenfield's original February 4, 1919 U.S. Army Honorable Discharge (Camp Travis, TX) and Enlistment Record (inducted August 26, 1918 at Waxahachie, TX).",
    artifactType: "military_record",
    blobKey: "kb-greenfield-wwi-discharge",
    mimeType: "image/jpeg",
    year: 1919,
    dateText: "February 4, 1919",
    place: "Camp Travis, San Antonio, Texas",
    repository: "Kathryn (Pendley) Edwards Family Memory Book (Linda Sparks)",
    transcription:
      "FRONT: Honorable Discharge from The United States Army — Thomas Gurod Greenfield, #3978499, Private, 28th Co., 7th Bn., 165th Depot Brigade; honorably discharged Feb 4, 1919 at Camp Travis, Texas (demobilization); born Williamsport, Tennessee, age 25 when enlisted, Farmer, blue eyes, light hair, fair complexion, 5 ft 10½ in. Paid in full $13.06 + $60 bonus Apr 30, 1919.\nBACK (Enlistment Record): Inducted Aug 26, 1918 at Waxahachie, Texas; Single; Character: Excellent; Service honest & faithful; signed 'Thomas G. Greenfield'. Filed Dallas County Vol. 26 Page 185 (May 12, 1945).",
    analysis:
      "Establishes Uncle Tom's exact legal name (Thomas Gurod Greenfield), Williamsport, TN birthplace, Waxahachie induction, and Camp Travis discharge.",
    personIds: [
      "kb-thomas-gurod-greenfield",
      "fs-luticia-lutitia-lavendar-k2qq-y8b",
      "fs-dr-james-thomas-sanford-greenfield-klj2-f2g",
    ],
  },
  {
    id: "art-kb-kathryn-memoir-story",
    title:
      "Kathryn Ann (Pendley) Edwards — 3-Page Handwritten Memoir: Dallas Naval Station, Ottumwa & San Diego (1945–1948)",
    description:
      "Complete 3-page handwritten narrative by Kathryn Ann (Pendley) Edwards written for her daughter Linda Sparks, recounting how she met Gene Edwards at the Fair Park skating rink in Dallas, their Valentine's Day 1947 engagement, her flooded train trip to Ottumwa, Iowa to marry him on June 18, 1947, his Navy football and cooking, and their San Diego station before his April 1948 discharge.",
    artifactType: "letter",
    blobKey: "kb-kathryn-memoir-story",
    mimeType: "image/jpeg",
    year: 1947,
    dateText: "1945–1948",
    place: "Dallas, TX · Ottumwa, IA · San Diego, CA",
    repository: "Kathryn (Pendley) Edwards Family Memory Book (Linda Sparks)",
    transcription:
      "PAGE 1 — Dallas Naval Station: 'Gene quit hi school as a senior and enlisted in Navy. He was at Naval Base in Grand Prairie... A bunch of them came into Dallas and went to Skating Rink at Fair Park — on same night Louine, Delaine & me had gone skating — Well, we skated together rest of evening and he took us all home. We rode street car and then walked two blocks. Lived on Apple St. with Mother (Lena)... He got orders to go to Iowa and we wrote or talked every day... Stamps were 3¢ and servicemen were free — Anyway got where missed each other too much and he popped question in letter! His first leave came back to Texas and we were engaged on Valentine Day '47. I was either naive or brave, packing a bag, catching train, off to get married and no family with me. Of course didn't know run into flood. Water came over train tracks & we were detoured to K.C...'\nPAGE 2 — Ottumwa, Iowa: 'stationed in Iowa, about year — Cooked and learned to survive a flood — sailors sent around to towns to help... We were married a week later — No time for leave. He was off about 12 hours — stayed in Hotel downtown Ottumwa. He really turned out good cook and played football for Naval Station. He loved it — After about 3–4 months they were shipping out, so I came back by bus to stay on Apple Street with Mother, Louine & Delaine — He finally got orders to San Diego and assigned to ship. So I packed my trunk and rode bus again. Sweetie (favorite uncle) bought me a ticket.'\nPAGE 3 — San Diego: 'Gene was on ship in port, on duty 24 hours and then off 24... San Diego was beautiful but then it came December and didn't seem like Christmas — It was so warm... Discharged 4-21-48 [prepared 4/21, effective 4/27]. We were ready — the Doctor didn't want me to fly, so we caught train home — I was so sick, pregnant with Dan and swaying train didn't help — We had a 6 hour layover in El Paso... then we made it to 1500 Apple Street. Stayed with Mother, Louine and Delaine till found place to live...'",
    analysis:
      "First-hand family primary narrative establishing Gene & Kathryn's courtship, 1500 Apple Street residence with Lena/Louine/Delaine, Uncle Sweetie's generosity, the June 1947 Ottumwa flood wedding, and Dan's 1948 birth.",
    personIds: [
      "fs-kathryn-ann-pendley-gx29-42n",
      "fs-dora-eugene-edwards-gx29-h73",
      "fs-lena-greenfield-kzpb-cyv",
      "kb-louine-pendley",
      "kb-delaine-pendley",
      "kb-thomas-gurod-greenfield",
      "kb-danny-edwards",
      "linda-ann-sparks",
    ],
  },
  {
    id: "art-kb-edwards-1946-program-cover",
    title:
      "1946 Navy Football Game Program Cover — Jax Navy vs. Ottumwa Naval Pre-Flight School (Oct 20, 1946)",
    description:
      "Original full-color game program cover (illustrated by Larry Tisdale, 15¢) for Jax Navy vs. Ottumwa Naval Pre-Flight School Seahawks, played Sunday, October 20, 1946 at Jacksonville Municipal Stadium, where Dora Eugene Edwards played End (#43).",
    artifactType: "document",
    blobKey: "kb-edwards-1946-program-cover",
    mimeType: "image/jpeg",
    year: 1946,
    dateText: "October 20, 1946",
    place: "Jacksonville Municipal Stadium, Jacksonville, Florida",
    repository: "Kathryn (Pendley) Edwards Family Memory Book (Linda Sparks)",
    transcription:
      "PROGRAM 15¢ — JAX NAVY vs OTTUMWA NAVAL PRE-FLIGHT SCHOOL — 20 October, 1946 — SUNDAY 2 O'clock — JACKSONVILLE MUNICIPAL STADIUM.",
    personIds: ["fs-dora-eugene-edwards-gx29-h73"],
  },
  {
    id: "art-kb-edwards-1946-program-spread",
    title:
      "1946 Navy Football Program Center Spread — Sea Hawks vs. Jax Navy Starting Line-Ups",
    description:
      "Combined two-page center spread ('TIME OUT for COKE') from the October 20, 1946 Jax Navy vs. Ottumwa Pre-Flight Sea Hawks football program showing the probable starting line-ups, officials, and referee signals.",
    artifactType: "document",
    blobKey: "kb-edwards-1946-program-spread",
    mimeType: "image/jpeg",
    year: 1946,
    dateText: "October 20, 1946",
    place: "Jacksonville Municipal Stadium, Jacksonville, Florida",
    repository: "Kathryn (Pendley) Edwards Family Memory Book (Linda Sparks)",
    transcription:
      "TIME OUT for COKE — Probable Starting Line-Up: SEA HAWKS (#26 Tapley FB, #76 Murphy LH, #30 Moseley RH, #36 Lee QB, #58 Murphy LE, #32 Tyson LG, #35 Brannen C, #46 Henry RG, #80 Steiner RT, #97 Moulton RE) vs. JAX NAVY.",
    personIds: ["fs-dora-eugene-edwards-gx29-h73"],
  },
  {
    id: "art-kb-edwards-1946-preflight-roster",
    title:
      "1946 Ottumwa Pre-Flight Football Roster — #43 Dora E. Edwards (End, 6'0\", 160 lbs, Marietta, OH)",
    description:
      "Official printed roster page from the October 20, 1946 game program listing Dora Eugene Edwards as #43, Age 19, 6'0\", 160 lbs, Position: End (E), Rate: S1/c, Home: Marietta, Ohio.",
    artifactType: "document",
    blobKey: "kb-edwards-1946-preflight-roster",
    mimeType: "image/jpeg",
    year: 1946,
    dateText: "October 20, 1946",
    place: "Ottumwa, Iowa / Jacksonville, Florida",
    repository: "Kathryn (Pendley) Edwards Family Memory Book (Linda Sparks)",
    transcription:
      "OTTUMWA PRE-FLIGHT ROSTER — Line 16: No. 43 | Name: Edwards, D. | Age: 19 | Hgt: 6' | Wgt: 160 | Pos: E | Rate: S1/c | Home: Marietta, Ohio.",
    analysis:
      "Primary printed Navy sports roster confirming Dora Eugene Edwards's jersey number (#43), position (End), size (6'0\", 160 lbs), rate (Seaman 1st Class), and Marietta, Ohio hometown.",
    personIds: ["fs-dora-eugene-edwards-gx29-h73"],
  },
  {
    id: "art-kb-edwards-marriage-certificate-1947",
    title:
      "1947 Certificate of Marriage — D. E. Edwards & Kathryn Ann Pendley (NAS Ottumwa, Iowa)",
    description:
      "Original State of Iowa, Wapello County Certificate of Marriage uniting D. E. Edwards and Kathryn Ann Pendley on June 18, 1947 at Naval Air Station Ottumwa, Iowa by Chaplain Edwin N. Faye (USNR), accompanied by three Iowa snapshots.",
    artifactType: "marriage_record",
    blobKey: "kb-edwards-marriage-certificate-1947",
    mimeType: "image/jpeg",
    year: 1947,
    dateText: "June 18, 1947",
    place: "Naval Air Station, Ottumwa, Wapello County, Iowa",
    repository: "Kathryn (Pendley) Edwards Family Memory Book (Linda Sparks)",
    transcription:
      "Certificate of Marriage — STATE OF IOWA, WAPELLO COUNTY. This Is To Certify, That on the 18th day of JUNE A.D. 1947 at NAVAL AIR STATION - OTTUMWA in said County... I duly Joined in Marriage D. E. EDWARDS and KATHRYN ANN PENDLEY. Given under my hand the Eighteenth day of JUNE A.D. 1947. Edwin N. Faye, CHAPLAIN - USNR. Marriage solemnized in the presence of William R. Severns and Connie Shay.",
    analysis:
      "Establishes the exact June 18, 1947 wedding date and NAS Ottumwa, Wapello County, Iowa location (correcting the earlier assumption of Dallas, Texas).",
    personIds: [
      "fs-dora-eugene-edwards-gx29-h73",
      "fs-kathryn-ann-pendley-gx29-42n",
    ],
  },
  {
    id: "art-kb-edwards-wedding-ring-receipt-1947",
    title:
      "1947 Diamond Wedding Ring Receipt — Arnold Jewelry & Music Co., Ottumwa, IA ($43.21)",
    description:
      "Original customer receipt (#00938) dated June 10, 1947 from Arnold Jewelry & Music Co., 109 S. Market St., Ottumwa, Iowa for Kathryn's diamond wedding ring (#798), paid in cash ($35.42 + $7.08 federal tax + $0.71 state tax = $43.21) eight days before their wedding.",
    artifactType: "document",
    blobKey: "kb-edwards-wedding-ring-receipt-1947",
    mimeType: "image/jpeg",
    year: 1947,
    dateText: "June 10, 1947",
    place: "109 S. Market St., Ottumwa, Wapello County, Iowa",
    repository: "Kathryn (Pendley) Edwards Family Memory Book (Linda Sparks)",
    transcription:
      "CUSTOMER'S COPY — Arnold Jewelry & Music Co., Phone 316, 109 S. Market St., Ottumwa, IA. Date: 6-10-1947 · Cash ✓ · Dia. Wed. Ring #798 — $35.42 + Fed $7.08 = $42.50 + St. tax $0.71 = $43.21 · Receipt 00938.",
    personIds: [
      "fs-dora-eugene-edwards-gx29-h73",
      "fs-kathryn-ann-pendley-gx29-42n",
    ],
  },
  {
    id: "art-kb-edwards-marriage-ceremony",
    title:
      "1947 Typed Marriage Ceremony Vows & Prayer — NAS Ottumwa, Iowa (Pages 1–2)",
    description:
      "Combined two-page typed marriage ceremony script ('God is love... Faith, Hope and Love') kept from Dora Eugene & Kathryn Ann (Pendley) Edwards's June 18, 1947 wedding officiated by Navy Chaplain Edwin N. Faye.",
    artifactType: "document",
    blobKey: "kb-edwards-marriage-ceremony",
    mimeType: "image/jpeg",
    year: 1947,
    dateText: "June 18, 1947",
    place: "Naval Air Station, Ottumwa, Wapello County, Iowa",
    repository: "Kathryn (Pendley) Edwards Family Memory Book (Linda Sparks)",
    personIds: [
      "fs-dora-eugene-edwards-gx29-h73",
      "fs-kathryn-ann-pendley-gx29-42n",
    ],
  },
  {
    id: "art-kb-edwards-gi-bill-1948",
    title:
      "1948 GI Bill Certificate of Eligibility (VA Form 7-1950) — Dora Eugene Edwards",
    description:
      "Original Veterans Administration Form 7-1950 filled out and signed by Dora Eugene Edwards on April 26, 1948 (approved May 5, 1948 in Dallas, TX), listing address 1500 Apple St., Dallas, Texas, Serial #570-85-85, and New Matamoras, Ohio birthplace.",
    artifactType: "military_record",
    blobKey: "kb-edwards-gi-bill-1948",
    mimeType: "image/jpeg",
    year: 1948,
    dateText: "April 26, 1948",
    place: "Dallas, Dallas County, Texas",
    repository: "Kathryn (Pendley) Edwards Family Memory Book (Linda Sparks)",
    transcription:
      "VA FORM 7-1950 — EDUCATION OR TRAINING (Public Law 346) — EDWARDS, DORA EUGENE, 1500 Apple St., Dallas, Texas · Serial No. 570-85-85 · Branch: Navy · Honorable Discharge · Place of Birth: New Matamoras, Ohio · DOB: 6-26-27 · Signed: Dora Eugene Edwards (4-26-48) · Certified eligible for 3 years, 1 month, 3 days (approved 5-5-48, Dallas, Texas).",
    personIds: ["fs-dora-eugene-edwards-gx29-h73"],
  },
  {
    id: "art-kb-edwards-navy-separation-1948",
    title:
      "1948 Notice of Separation from U.S. Naval Service (NAVPERS-553) — Dora Eugene Edwards",
    description:
      "Complete WWII U.S. Navy separation record (NAVPERS-553, April 27, 1948) with Dora Eugene Edwards's signature, right index fingerprint, full station list (Great Lakes, Dallas, Ottumwa, San Diego, HQ Com-11), World War II Victory Medal, and post-war job preference ('Street Car Operator, Texas').",
    artifactType: "military_record",
    blobKey: "kb-edwards-navy-separation-1948",
    mimeType: "image/jpeg",
    year: 1948,
    dateText: "April 27, 1948",
    place: "U.S. Naval Training Center, San Diego, California",
    repository: "Kathryn (Pendley) Edwards Family Memory Book (Linda Sparks)",
    transcription:
      "NAVPERS-553 — NOTICE OF SEPARATION FROM U.S. NAVAL SERVICE (4-27-48; prepared 4-21-48) — 570 85 85 · EDWARDS, Dora Eugene · Seaman, USN · 1500 Apple St., Dallas, Texas · Marital Status: Married · DOB & Place: 6-26-27, New Matamoras, Ohio · Home at entry: Marietta, Ohio · Enlisted: 6-23-45 at Marietta, Ohio · Net Service: 02 yrs 10 mos 05 days · Ratings: AS, S2, S1, SN · Stations: NTC Great Lakes, Ill.; NAS Dallas, Texas; USNPFS NAS Ottumwa, Iowa; NTC San Diego, Calif.; Headquarters Com-11 · Medal: World War II Victory Medal · Civilian Occupation: Farmer · Job Preference: Street Car Operator, Texas · Additional Training: Finish High School (3 yrs H.S. completed) · Signed: Dora Eugene Edwards (with right index fingerprint).",
    personIds: [
      "fs-dora-eugene-edwards-gx29-h73",
      "fs-kathryn-ann-pendley-gx29-42n",
    ],
  },
  {
    id: "art-kb-edwards-navy-discharge-1948",
    title:
      "1948 U.S. Navy Honorable Discharge (NAVPERS-660) — Dora Eugene Edwards (Front & Back)",
    description:
      "Combined front and back scan of Dora Eugene Edwards's official April 27, 1948 Honorable Discharge from the United States Navy at NTC San Diego, signed by Commander J. D. Grant, with full service record and Ohio WWII Compensation Claim #725399 on reverse.",
    artifactType: "military_record",
    blobKey: "kb-edwards-navy-discharge-1948",
    mimeType: "image/jpeg",
    year: 1948,
    dateText: "April 27, 1948",
    place: "U.S. Naval Training Center, San Diego, California",
    repository: "Kathryn (Pendley) Edwards Family Memory Book (Linda Sparks)",
    transcription:
      "FRONT: Honorable Discharge from the Armed Forces of the United States of America — DORA EUGENE EDWARDS, SEAMAN — Honorably Discharged from the United States Navy on the 27th day of April 1948 — J. D. Grant, Commander, U.S. Navy, NTC San Diego, CA · Stamp: 'OHIO WORLD WAR II COMPENSATION APPLIED FOR, CLAIM NO. 725399'.\nBACK: Serial 570 85 85 · Born 26 June 1927, New Matamoras, Ohio · Entered 23 June 1945 · Stations: NTC Great Lakes, NAS Dallas, USNPFS NAS Ottumwa, NTC San Diego, HQ 11th Naval District · Authorized Medal: World War II Victory Medal · $100.00 MOP paid 27 Apr 1948.",
    personIds: ["fs-dora-eugene-edwards-gx29-h73"],
  },
  {
    id: "art-kb-edwards-truman-certificate",
    title:
      "WWII White House Certificate of Appreciation Signed by President Harry S. Truman — Dora Eugene Edwards",
    description:
      "Original White House certificate honoring Dora Eugene Edwards's World War II service in the U.S. Armed Forces, bearing the facsimile signature of President Harry S. Truman.",
    artifactType: "military_record",
    blobKey: "kb-edwards-truman-certificate",
    mimeType: "image/jpeg",
    year: 1948,
    dateText: "c. 1948",
    place: "The White House, Washington, D.C.",
    repository: "Kathryn (Pendley) Edwards Family Memory Book (Linda Sparks)",
    transcription:
      "DORA EUGENE EDWARDS — To you who answered the call of your country and served in its Armed Forces to bring about the total defeat of the enemy, I extend the heartfelt thanks of a grateful Nation... — Harry S. Truman, The White House.",
    personIds: ["fs-dora-eugene-edwards-gx29-h73"],
  },
  {
    id: "art-kb-edwards-navy-reserve-discharge-1953",
    title:
      "1953 U.S. Naval Reserve Honorable Discharge (USNR-R) — Dora Eugene Edwards (Front & Back)",
    description:
      "Combined front and back scan of Dora Eugene Edwards's April 27, 1953 Honorable Discharge from the U.S. Naval Reserve (Headquarters Eighth Naval District, New Orleans, LA), showing 7 years, 10 months, 5 days total net naval service.",
    artifactType: "military_record",
    blobKey: "kb-edwards-navy-reserve-discharge-1953",
    mimeType: "image/jpeg",
    year: 1953,
    dateText: "April 27, 1953",
    place: "Eighth Naval District, New Orleans, Louisiana",
    repository: "Kathryn (Pendley) Edwards Family Memory Book (Linda Sparks)",
    transcription:
      "FRONT: Honorable Discharge — DORA EUGENE EDWARDS, SEAMAN, USNR-R — 27th day of April 1953 — E. A. Black, ENS, USNR.\nBACK: Headquarters Eighth Naval District, New Orleans, LA · Serial 570 85 85 · Inactive entry: 28 April 1948 · Service this enlistment: 5 yrs · Total Net Service: 07 yrs 10 mos 05 da.",
    personIds: ["fs-dora-eugene-edwards-gx29-h73"],
  },
  {
    id: "art-kb-edwards-carter-memorial-1978",
    title:
      "1978 Presidential Memorial Certificate Signed by President Jimmy Carter — Dora E. Edwards",
    description:
      "Presidential Memorial Certificate issued after Dora Eugene Edwards's July 12, 1978 death honoring his military service, signed by President Jimmy Carter.",
    artifactType: "military_record",
    blobKey: "kb-edwards-carter-memorial-1978",
    mimeType: "image/jpeg",
    year: 1978,
    dateText: "1978",
    place: "Washington, D.C. / Euless, Texas",
    repository: "Kathryn (Pendley) Edwards Family Memory Book (Linda Sparks)",
    transcription:
      "The United States of America honors the memory of DORA E. EDWARDS — This certificate is awarded by a grateful nation in recognition of devoted and selfless consecration to the service of our country in the Armed Forces of the United States. — Jimmy Carter, President of the United States.",
    personIds: ["fs-dora-eugene-edwards-gx29-h73"],
  },
  {
    id: "art-kb-edwards-tx-commercial-license",
    title:
      "Texas Commercial Operators License (#3984701) — Dora Eugene Edwards (308 Fuller Dr., Euless, TX)",
    description:
      "Original Texas Department of Public Safety Commercial Operators License (expiring June 26, 1979) with color portrait, signature ('D. E. Edwards'), DOB 06-26-27, height 6'01\", blue eyes, and home address 308 Fuller Dr., Euless, TX 76039.",
    artifactType: "document",
    blobKey: "kb-edwards-tx-commercial-license",
    mimeType: "image/jpeg",
    year: 1975,
    dateText: "c. 1975–1978 (exp. 1979)",
    place: "308 Fuller Dr., Euless, Tarrant County, Texas",
    repository: "Kathryn (Pendley) Edwards Family Memory Book (Linda Sparks)",
    transcription:
      "TEXAS DEPT. OF PUBLIC SAFETY — COMMERCIAL OPERATORS LICENSE — No. 3984701 · Expires on Birth Date 1979 · Restriction A · DOB 06-26-27 · Height 6'01\" · Sex M · Eyes BLUE · EDWARDS, DORA EUGENE · 308 FULLER DR, EULESS TEX 76039 · Signature: D. E. Edwards.",
    personIds: ["fs-dora-eugene-edwards-gx29-h73"],
  },

  // ---- Family Portraits & Photographs ----
  {
    id: "art-kb-photo-jts-greenfield",
    title:
      "Studio Portrait — Dr. James Thomas Sanford Greenfield (1830/31–1899)",
    description:
      "Rare 19th-century studio portrait of Dr. James Thomas Sanford Greenfield ('J. T. S. Greenfield — Granny Lu's husband 1830–1899') wearing a dark felt hat and full white beard.",
    artifactType: "photo",
    blobKey: "kb-photo-jts-greenfield",
    mimeType: "image/jpeg",
    year: 1895,
    dateText: "c. 1890s",
    place: "Maury County, Tennessee",
    repository: "Kathryn (Pendley) Edwards Family Memory Book (Linda Sparks)",
    transcription:
      "Caption: 'J. T. S. Greenfield — Granny Lu's husband — 1830–1899'.",
    personIds: [
      "fs-dr-james-thomas-sanford-greenfield-klj2-f2g",
      "fs-luticia-lutitia-lavendar-k2qq-y8b",
    ],
  },
  {
    id: "art-kb-photo-granny-lu-uncle-bud",
    title:
      "Granny Lu (Luticia Lavender Greenfield) & Uncle Bud (Eugene M. Pendley) Before Navy Enlistment (1942)",
    description:
      "Portrait of 72-year-old Luticia ('Granny Lu') Lavender Greenfield with her grandson Eugene M. ('Uncle Bud') Pendley shortly before he enlisted in the U.S. Navy in 1942.",
    artifactType: "photo",
    blobKey: "kb-photo-granny-lu-uncle-bud",
    mimeType: "image/jpeg",
    year: 1942,
    dateText: "1942",
    place: "Dallas / Midlothian, Texas",
    repository: "Kathryn (Pendley) Edwards Family Memory Book (Linda Sparks)",
    transcription:
      "Caption: 'Granny Lu & Uncle Bud — this was his last picture before enlisted in Navy '42'.",
    personIds: [
      "fs-luticia-lutitia-lavendar-k2qq-y8b",
      "kb-eugene-bud-pendley",
    ],
  },
  {
    id: "art-kb-photo-lena-engaged-1919",
    title: "Lena (Greenfield) Pendley — Engagement Studio Portrait (1919)",
    description:
      "Sepia studio portrait of 23-year-old Lena Greenfield captioned 'Mother - Engaged 1919' prior to her marriage to Ernest Neophus Pendley.",
    artifactType: "photo",
    blobKey: "kb-photo-lena-engaged-1919",
    mimeType: "image/jpeg",
    year: 1919,
    dateText: "1919",
    place: "Ellis County, Texas",
    repository: "Kathryn (Pendley) Edwards Family Memory Book (Linda Sparks)",
    transcription: "Caption: 'Mother - Engaged 1919'.",
    personIds: [
      "fs-lena-greenfield-kzpb-cyv",
      "fs-ernest-neophus-pendley-knzg-dvx",
    ],
  },
  {
    id: "art-kb-photo-kathryn-age5-siblings",
    title:
      "Kathryn Ann Pendley (Age 5), Sister Naomi & Granny Lu + Pendley Siblings Group Photo (c. 1932)",
    description:
      "Two childhood photographs: top shows five-year-old Kathryn Ann Pendley with older sister Naomi and Granny Lu; bottom shows Buddy, Aunt Mary, Mother (Lena), Delaine, Kathryn, and Louine.",
    artifactType: "photo",
    blobKey: "kb-photo-kathryn-age5-siblings",
    mimeType: "image/jpeg",
    year: 1932,
    dateText: "c. 1932–1936",
    place: "Midlothian / Dallas, Texas",
    repository: "Kathryn (Pendley) Edwards Family Memory Book (Linda Sparks)",
    transcription:
      "Top: 'Me (about 5), Naomi & Granny Lu'. Bottom: 'Buddy, Aunt Mary, Mother, Delaine, me, Louine'.",
    personIds: [
      "fs-kathryn-ann-pendley-gx29-42n",
      "fs-luticia-lutitia-lavendar-k2qq-y8b",
      "fs-lena-greenfield-kzpb-cyv",
      "kb-naomi-pendley",
      "kb-eugene-bud-pendley",
      "kb-mary-turner-greenfield",
      "kb-delaine-pendley",
      "kb-louine-pendley",
    ],
  },
  {
    id: "art-kb-photo-greenfield-siblings-sisters",
    title:
      "Granny Lu with All 5 Greenfield Children & The Three Lavender Sisters (Granny Lu, Aunt Viola, Aunt Dena)",
    description:
      "Top photo shows all five Greenfield children together with their mother: Uncle Duke, Granny Lu, Aunt Mary, Mother (Lena), Uncle Earl, and Uncle Tom. Bottom photo shows the three Lavender sisters: Granny Lu, Aunt Viola (Cox), and Aunt Dena (Petty).",
    artifactType: "photo",
    blobKey: "kb-photo-greenfield-siblings-sisters",
    mimeType: "image/jpeg",
    year: 1945,
    dateText: "c. 1940s–1950s",
    place: "Midlothian / Dallas, Texas",
    repository: "Kathryn (Pendley) Edwards Family Memory Book (Linda Sparks)",
    transcription:
      "Top: 'Uncle Duke, Granny Lu, Aunt Mary, Mother, Uncle Earl & Uncle Tom'. Bottom: '3 Sisters — Granny Lu, Aunt Viola, Aunt Dena'.",
    personIds: [
      "fs-luticia-lutitia-lavendar-k2qq-y8b",
      "fs-lena-greenfield-kzpb-cyv",
      "kb-dewey-duke-greenfield",
      "kb-mary-turner-greenfield",
      "kb-earl-moore-greenfield",
      "kb-thomas-gurod-greenfield",
      "kb-viola-lavender-cox",
      "kb-dena-lavender-petty",
    ],
  },
  {
    id: "art-kb-photo-lavender-relatives-martha-potts",
    title:
      "Aunt Viola & Daughters, Greenfield Family, and 91-Year-Old Martha Potts Byers with Granny Lu",
    description:
      "Four family snapshots including Aunt Viola (Lavender) Cox with daughters Mary Elizabeth & Selma and Granny Lu; Aunt Mary, Lena, Uncle Earl & Granny Lu; and Granny Lu sitting on a porch beside 91-year-old Martha (Potts) Byers ('she is the one signed her X on legal paper').",
    artifactType: "photo",
    blobKey: "kb-photo-lavender-relatives-martha-potts",
    mimeType: "image/jpeg",
    year: 1932,
    dateText: "c. 1920s–1932",
    place: "Ellis / Freestone County, Texas",
    repository: "Kathryn (Pendley) Edwards Family Memory Book (Linda Sparks)",
    transcription:
      "Top: 'Aunt Viola & daughters Mary Elizabeth & Selma & Granny Lu' · Middle: 'Aunt Mary & Granny Lena, Uncle Earl & Granny Lu' · Bottom left: 'Martha Potts - relative of Granny Lu's, she is the one signed her X on legal paper, Granny Lu sitting with her' · Bottom right: 'Granny Lu & Babies in bonnets?'.",
    personIds: [
      "fs-luticia-lutitia-lavendar-k2qq-y8b",
      "kb-viola-lavender-cox",
      "kb-mary-turner-greenfield",
      "fs-lena-greenfield-kzpb-cyv",
      "kb-earl-moore-greenfield",
      "kb-martha-potts-byers",
    ],
  },
  {
    id: "art-kb-photo-uncle-earl-wwi-navy",
    title:
      "Uncle Earl (Earl Moore Greenfield) in WWI U.S. Navy Uniform + Granny Lu, Uncle Sweetie & Aunt Viola",
    description:
      "Album page featuring Earl Moore Greenfield's World War I U.S. Navy studio photograph alongside snapshots of Granny Lu with Uncle Tom ('Sweetie') holding a baby (possibly Naomi) and Granny Lu with sister Aunt Viola.",
    artifactType: "photo",
    blobKey: "kb-photo-uncle-earl-wwi-navy",
    mimeType: "image/jpeg",
    year: 1918,
    dateText: "c. 1918–1930s",
    place: "Texas",
    repository: "Kathryn (Pendley) Edwards Family Memory Book (Linda Sparks)",
    transcription:
      "Top left: 'Granny Lu & Sweetie can't ID baby maybe Naomi?' · Top right: 'Aunt Viola & relative & Granny Lu' · Bottom right: 'Uncle Earl in Navy World War I'.",
    personIds: [
      "kb-earl-moore-greenfield",
      "fs-luticia-lutitia-lavendar-k2qq-y8b",
      "kb-thomas-gurod-greenfield",
      "kb-viola-lavender-cox",
      "kb-naomi-pendley",
    ],
  },
  {
    id: "art-kb-photo-ovilla-school-grover-triplet",
    title:
      "Ovilla One-Room Schoolhouse (c. 1900), Triplet Grover C. Lavender & Lena Pendley with Children",
    description:
      "Early-1900s Ovilla, Ellis County, Texas one-room schoolhouse class photograph (believed to include young Aunt Mary Greenfield seated far left), studio portrait of triplet Grover C. Lavender ('one of triplets: Grover, Witt, & Dena'), and Lena Pendley outdoors with Buddy, Louine, and Naomi.",
    artifactType: "photo",
    blobKey: "kb-photo-ovilla-school-grover-triplet",
    mimeType: "image/jpeg",
    year: 1905,
    dateText: "c. 1900–1927",
    place: "Ovilla / Midlothian, Ellis County, Texas",
    repository: "Kathryn (Pendley) Edwards Family Memory Book (Linda Sparks)",
    transcription:
      "Top: 'Ovilla - 1 room school house early 1900 & think its Aunt Mary left first little girl' · Bottom left: 'Grover on left — one of triplets, they were Grover, Witt, & Dena' · Bottom right: 'Mother holding Buddy & Louine in front - Naomi on left at front'.",
    personIds: [
      "kb-mary-turner-greenfield",
      "kb-grover-c-lavender",
      "kb-witt-t-lavender",
      "kb-dena-lavender-petty",
      "fs-lena-greenfield-kzpb-cyv",
      "kb-eugene-bud-pendley",
      "kb-louine-pendley",
      "kb-naomi-pendley",
    ],
  },
  {
    id: "art-kb-photo-uncle-tom-wwi",
    title:
      "Uncle Tom ('Sweetie' — Thomas Gurod Greenfield) — WWI U.S. Army Photographs (1918–1919)",
    description:
      "Three World War I photographs of Thomas Gurod Greenfield: formal Army uniform portrait, 'Enlisted 1918' group photo, and 'Discharged' group photo.",
    artifactType: "photo",
    blobKey: "kb-photo-uncle-tom-wwi",
    mimeType: "image/jpeg",
    year: 1918,
    dateText: "1918–1919",
    place: "Camp Travis / Waxahachie, Texas",
    repository: "Kathryn (Pendley) Edwards Family Memory Book (Linda Sparks)",
    transcription:
      "Captions: 'Uncle Tom (Sweetie) World War I' · 'Enlisted 1918' · 'Discharged'.",
    personIds: ["kb-thomas-gurod-greenfield"],
  },
  {
    id: "art-kb-photo-greenfield-reunion-duke-earl",
    title:
      "Greenfield & Lavender Reunion — Uncle Duke (with Sons Bobby & Harold), Granny Lu, Uncle Tom, Uncle Earl & Aunt Kathryn",
    description:
      "Three family photographs showing Uncle Duke Greenfield with sons Bobby & Harold alongside Granny Lu & Uncle Tom; Naomi, Buddy & Aunt Mary; and Aunt Kathryn (Earl's wife), Uncle Tom, Uncle Earl, triplet Witt Lavender, and Aunt Kathryn's brother Jack.",
    artifactType: "photo",
    blobKey: "kb-photo-greenfield-reunion-duke-earl",
    mimeType: "image/jpeg",
    year: 1940,
    dateText: "c. 1930s–1950s",
    place: "Midlothian / Dallas, Texas",
    repository: "Kathryn (Pendley) Edwards Family Memory Book (Linda Sparks)",
    transcription:
      "Top: 'Uncle Duke - sons Bobby & Harold, Granny Lu & Uncle Tom - 2 kids Uncle Earl's grandchildren' · Right: 'Naomi, Buddy, Aunt Mary' · Bottom: 'Aunt Kathryn (Earl's wife), Uncle Tom, Uncle Earl, Witt & Jack (Aunt Kathryn's brother)'.",
    personIds: [
      "kb-dewey-duke-greenfield",
      "fs-luticia-lutitia-lavendar-k2qq-y8b",
      "kb-thomas-gurod-greenfield",
      "kb-earl-moore-greenfield",
      "kb-kathryn-greenfield",
      "kb-witt-t-lavender",
      "kb-naomi-pendley",
      "kb-eugene-bud-pendley",
      "kb-mary-turner-greenfield",
    ],
  },
  {
    id: "art-kb-photo-granny-lu-dena-mary",
    title:
      "Granny Lu with Sister Aunt Dena, Aunt Mary, and Connie + Sisters Delaine & Louine",
    description:
      "Four family photographs including a later color portrait of sisters Luticia ('Granny Lu') Greenfield and Dena (Lavender) Petty, Granny Lu with daughter Aunt Mary, Granny Lu with Connie, and Delaine, Jerry & Louine.",
    artifactType: "photo",
    blobKey: "kb-photo-granny-lu-dena-mary",
    mimeType: "image/jpeg",
    year: 1965,
    dateText: "c. 1950s–1970",
    place: "Dallas / Midlothian, Texas",
    repository: "Kathryn (Pendley) Edwards Family Memory Book (Linda Sparks)",
    transcription:
      "Captions: 'Granny Lu & Connie' · 'Sisters — Granny Lu & Dena' · 'Granny Lu & Aunt Mary' · 'Delaine, Jerry, Louine'.",
    personIds: [
      "fs-luticia-lutitia-lavendar-k2qq-y8b",
      "kb-dena-lavender-petty",
      "kb-mary-turner-greenfield",
      "kb-delaine-pendley",
      "kb-louine-pendley",
    ],
  },
  {
    id: "art-kb-photo-dora-baby-and-16",
    title:
      "Dora Eugene ('Gene') Edwards — Only Baby Photo (1927) & High School Portrait at Age 16 (1943)",
    description:
      "Two treasured childhood photographs of Dora Eugene Edwards: his only known baby photograph ('Baby Dad — only picture '27', born June 26, 1927) and a 1943 snapshot at age 16 with high school friends noting he 'loved sports, played football & basketball'.",
    artifactType: "photo",
    blobKey: "kb-photo-dora-baby-and-16",
    mimeType: "image/jpeg",
    year: 1927,
    dateText: "1927 & 1943",
    place: "Washington County, Ohio",
    repository: "Kathryn (Pendley) Edwards Family Memory Book (Linda Sparks)",
    transcription:
      "Top: 'Baby Dad — only picture '27 (6/26/27)'. Bottom: '\"Sixteen\" — Loved sports, played football & basketball. High school girl friends — 1943'.",
    personIds: ["fs-dora-eugene-edwards-gx29-h73"],
  },
  {
    id: "art-kb-photo-dora-navy-1945",
    title:
      "Dora Eugene Edwards — First U.S. Navy Studio Portrait (Grand Prairie, 1945) & Ottumwa Liberty Card",
    description:
      "1945 Frontier Studios portrait of 18-year-old Seaman Dora Eugene Edwards at NAS Dallas (Grand Prairie, TX), a sailor buddy snapshot, and his original U.S.N.P.F.S. Ottumwa, Iowa Liberty Card (#1088, stamped 'MINOR', Serial #570 85 85, Commissary).",
    artifactType: "photo",
    blobKey: "kb-photo-dora-navy-1945",
    mimeType: "image/jpeg",
    year: 1945,
    dateText: "1945",
    place: "Grand Prairie (NAS Dallas), Texas / Ottumwa, Iowa",
    repository: "Kathryn (Pendley) Edwards Family Memory Book (Linda Sparks)",
    transcription:
      "Caption: 'First Navy pictures — Grand Prairie 1945'. Liberty Card #1088: U.S.N.P.F.S. Ottumwa, Iowa — MINOR — EDWARDS, Dora E. — Serial No. 570 85 85 — Rate S1 — Dept: Commissary — W. E. Withrow LCDR.",
    personIds: ["fs-dora-eugene-edwards-gx29-h73"],
  },
  {
    id: "art-kb-photo-dora-football-action",
    title:
      "Dora Eugene Edwards (#43) — U.S. Navy Football Action Portrait (Ottumwa Pre-Flight, 1946)",
    description:
      "Full-page posed action photograph of 19-year-old Dora Eugene ('Gene') Edwards in leather Wilson football helmet and Navy Pre-Flight uniform over the football on the practice field at Ottumwa Naval Pre-Flight School, Iowa.",
    artifactType: "photo",
    blobKey: "kb-photo-dora-football-action",
    mimeType: "image/jpeg",
    year: 1946,
    dateText: "Fall 1946",
    place: "Ottumwa Naval Pre-Flight School, Ottumwa, Iowa",
    repository: "Kathryn (Pendley) Edwards Family Memory Book (Linda Sparks)",
    analysis:
      "Signed in lower right corner; documents Gene's season playing End (#43) for the 1946 Ottumwa Naval Pre-Flight Seahawks.",
    personIds: ["fs-dora-eugene-edwards-gx29-h73"],
  },
  {
    id: "art-kb-photo-ottumwa-football-team",
    title:
      "1946 Ottumwa Naval Pre-Flight School Football Team Photograph (#43 Dora E. Edwards)",
    description:
      "Official team photograph of the 1946 Ottumwa Naval Pre-Flight School Seahawks football team — Dora Eugene Edwards (#43) stands in the back row between #66 and #82.",
    artifactType: "photo",
    blobKey: "kb-photo-ottumwa-football-team",
    mimeType: "image/jpeg",
    year: 1946,
    dateText: "Fall 1946",
    place: "Ottumwa Naval Pre-Flight School, Ottumwa, Iowa",
    repository: "Kathryn (Pendley) Edwards Family Memory Book (Linda Sparks)",
    transcription:
      "OTTUMWA NAVAL PRE-FLIGHT SCHOOL FOOTBALL TEAM (Back row, 4th numbered player from right: #43 Dora E. Edwards).",
    personIds: ["fs-dora-eugene-edwards-gx29-h73"],
  },
  {
    id: "art-kb-photo-ottumwa-cooks-liberty-cards",
    title:
      "'The Cooks of Ottumwa '46' & U.S. Navy Liberty Cards (Ottumwa, IA & San Diego, CA)",
    description:
      "1946 mess-hall photograph captioned 'The Cooks of Ottumwa '46' (Dora Eugene Edwards standing far left behind the serving line) with his U.S.N.P.F.S. Ottumwa Commissary Liberty Card and U.S. Naval Training Center San Diego Public Works Liberty Card.",
    artifactType: "photo",
    blobKey: "kb-photo-ottumwa-cooks-liberty-cards",
    mimeType: "image/jpeg",
    year: 1946,
    dateText: "1946–1947",
    place: "Ottumwa, Iowa / San Diego, California",
    repository: "Kathryn (Pendley) Edwards Family Memory Book (Linda Sparks)",
    transcription:
      "Caption: 'The Cooks of Ottumwa '46'. San Diego card: U.S. Naval Training Center, San Diego, California, Public Works Department — EDWARDS, Dora E., Rate S1 — H. L. Chapman, LCDR, USN.",
    personIds: ["fs-dora-eugene-edwards-gx29-h73"],
  },
  {
    id: "art-kb-photo-engagement-1947",
    title:
      "Engagement Dinner at Pappa's Show Land (Valentine's Day, Feb 14, 1947) — Gene & Kathryn",
    description:
      "Nightclub engagement dinner photograph signed 'I love you! Kat' celebrating Gene & Kathryn's Valentine's Day 1947 engagement in Dallas with the Mays, paired with three candid photo-booth & leave snapshots.",
    artifactType: "photo",
    blobKey: "kb-photo-engagement-1947",
    mimeType: "image/jpeg",
    year: 1947,
    dateText: "February 14, 1947",
    place: "Pappa's Show Land, Dallas, Texas",
    repository: "Kathryn (Pendley) Edwards Family Memory Book (Linda Sparks)",
    transcription:
      "Caption: 'Engagement dinner at Pappa's Show Land — February 14, 1947 with the Mays'. Signed on photo: 'I love you! Kat'.",
    personIds: [
      "fs-dora-eugene-edwards-gx29-h73",
      "fs-kathryn-ann-pendley-gx29-42n",
    ],
  },
  {
    id: "art-kb-photo-wedding-cake-1947",
    title:
      "Wedding Cake Photograph — Dora Eugene & Kathryn Ann (Pendley) Edwards (June 18, 1947)",
    description:
      "Joyful wedding photograph of newlyweds Gene Edwards (in U.S. Navy dress blues) and Kathryn Ann Pendley (in white suit and corsage) cutting their wedding cake on June 18, 1947 in Ottumwa, Iowa.",
    artifactType: "photo",
    blobKey: "kb-photo-wedding-cake-1947",
    mimeType: "image/jpeg",
    year: 1947,
    dateText: "June 18, 1947",
    place: "Ottumwa, Wapello County, Iowa",
    repository: "Kathryn (Pendley) Edwards Family Memory Book (Linda Sparks)",
    transcription: "Caption: 'June 18, 1947'.",
    personIds: [
      "fs-dora-eugene-edwards-gx29-h73",
      "fs-kathryn-ann-pendley-gx29-42n",
    ],
  },
  {
    id: "art-kb-photo-gene-kathryn-1970s",
    title:
      "1970s Studio Portrait — Dora Eugene ('Gene') & Kathryn Ann (Pendley) Edwards",
    description:
      "Warm color studio portrait of Gene and Kathryn Edwards in the 1970s, kept as the closing portrait of Kathryn's memory book for Linda Sparks.",
    artifactType: "photo",
    blobKey: "kb-photo-gene-kathryn-1970s",
    mimeType: "image/jpeg",
    year: 1975,
    dateText: "c. 1970s",
    place: "Euless / Dallas, Texas",
    repository: "Kathryn (Pendley) Edwards Family Memory Book (Linda Sparks)",
    personIds: [
      "fs-dora-eugene-edwards-gx29-h73",
      "fs-kathryn-ann-pendley-gx29-42n",
    ],
  },
];

export const KATHRYN_BOOK_SOURCES: SeedSource[] = [
  {
    id: "src-kb-kathryn-memory-book",
    personId: "fs-kathryn-ann-pendley-gx29-42n",
    artifactId: "art-kb-kathryn-memoir-story",
    title:
      "Kathryn Ann (Pendley) Edwards Family Memory Book (compiled for Linda Ann Sparks)",
    repository: "Private Family Archive (Linda Sparks)",
    citation:
      "Original 47-page family album containing 1865 Civil War discharge (John C. Lavender), 1890 Maury Co. TN marriage certificate, 1919 WWI Army discharge (Thomas G. Greenfield), 1932 Freestone Co. TX Potts–Lavender sworn affidavit, 1945–1953 WWII U.S. Navy records & 1946 Ottumwa Pre-Flight football program (Dora E. Edwards), June 18, 1947 Ottumwa IA marriage certificate, and 3-page handwritten memoir.",
  },
  {
    id: "src-kb-lavender-cw-1865",
    personId: "fs-john-calvert-lavender-lrmx-7mk",
    artifactId: "art-kb-lavender-civil-war-discharge",
    title:
      "U.S. Army Civil War Honorable Discharge & 1868 Oath of Identity — Pvt. John C. Lavender",
    repository: "Private Family Archive (Linda Sparks)",
    citation:
      "Co. K, 2nd U.S. Volunteer Infantry; enrolled Oct 13, 1864, discharged Nov 7, 1865 at Fort Leavenworth, KS; Oath of Identity sworn Sep 23, 1868, Williamsport, Maury Co., TN (Pension Ctf 691,058 / Claim 295,881).",
  },
  {
    id: "src-kb-greenfield-marr-1890",
    personId: "fs-luticia-lutitia-lavendar-k2qq-y8b",
    artifactId: "art-kb-greenfield-lavender-marriage-1890",
    title:
      "Maury County, Tennessee Marriage Certificate — J. T. S. Greenfield & Luticia Lavender (June 19, 1890)",
    repository: "Maury County Clerk (Columbia, TN) / Family Memory Book",
    citation:
      "Marriage Record Book W-7, Page 18, License 82 (certified copy issued June 11, 1936 by W. O. Witherspoon, Clerk).",
  },
  {
    id: "src-kb-potts-affidavit-1932",
    personId: "fs-luticia-lutitia-lavendar-k2qq-y8b",
    artifactId: "art-kb-potts-lavender-affidavit-1932",
    title:
      "Sworn Heirship Affidavit of Mrs. Martha Potts Byers (Age 91, Freestone County, TX, April 30, 1932)",
    repository: "Freestone County, Texas Notary / Family Memory Book",
    citation:
      "Affidavit sworn April 30, 1932 before G. W. Fryer, Notary Public, Teague, Freestone Co., TX; witnessed by Mrs. Maggie Looney — listing all 8 living Lavender children and Potts/Humphrey ancestry.",
  },
  {
    id: "src-kb-edwards-marr-1947",
    personId: "fs-dora-eugene-edwards-gx29-h73",
    artifactId: "art-kb-edwards-marriage-certificate-1947",
    title:
      "Wapello County, Iowa Certificate of Marriage — D. E. Edwards & Kathryn Ann Pendley (June 18, 1947)",
    repository: "Naval Air Station Ottumwa, Iowa / Family Memory Book",
    citation:
      "Solemnized June 18, 1947 at NAS Ottumwa, Wapello Co., IA by Chaplain Edwin N. Faye, USNR; witnesses William R. Severns & Connie Shay.",
  },
  {
    id: "src-kb-edwards-navy-1948",
    personId: "fs-dora-eugene-edwards-gx29-h73",
    artifactId: "art-kb-edwards-navy-separation-1948",
    title:
      "U.S. Navy Service & Discharge Packet (NAVPERS-553, NAVPERS-660, USNR-R) — Dora Eugene Edwards (1945–1953)",
    repository: "U.S. Navy / Family Memory Book",
    citation:
      "Serial #570 85 85; enlisted June 23, 1945 (Marietta, OH); active discharge April 27, 1948 (NTC San Diego, CA); reserve discharge April 27, 1953 (8th Naval District, New Orleans, LA); 1946 Ottumwa Pre-Flight Roster (#43 End).",
  },
  {
    id: "src-kb-numident-siblings",
    personId: "kb-eugene-bud-pendley",
    title:
      "SSA NUMIDENT Corroboration — Eugene M. Pendley (1925–2004), Viola Lavender Cox (1882–1968) & Grover C. Lavender (1887–1951)",
    repository: "U.S. Social Security Administration NUMIDENT",
    citation:
      "NUMIDENT records confirming birth/death dates and parents for Eugene M. Pendley (b. Sep 9, 1925, Midlothian, TX), Viola Lavender Cox (b. May 1, 1882, Williamsport, TN), and triplet Grover C. Lavender (b. Aug 23, 1887, TN).",
  },
];
