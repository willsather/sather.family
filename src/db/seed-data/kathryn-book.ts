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
  // ---- Dora Eugene & Kathryn Ann (Pendley) Edwards's children (all 5 documented in Kathryn's questionnaire) ----
  {
    id: "kb-danny-edwards",
    firstName: "Danny",
    lastName: "Edwards",
    nickname: "Dan",
    sex: "Male",
    isLiving: false,
    birthYear: 1948,
    birthMonth: 11,
    birthDay: 6,
    birthDateText: "November 6, 1948",
    birthPlace: "Dallas, Dallas County, Texas, United States",
    birthCountry: "US",
    birthLat: 32.7767,
    birthLng: -96.797,
    deathYear: 1989,
    deathMonth: 3,
    deathDateText: "March 1989",
    deathCountry: "US",
    familySide: "sparks",
    confidence: "verified",
    factVerifications: {
      name: "confirmed",
      birth: "confirmed",
      death: "confirmed",
    },
    story:
      "Eldest child of Dora Eugene ('Gene') Edwards and Kathryn Ann (Pendley) Edwards, and older brother of Linda Ann (Edwards) Sparks. Born November 6, 1948 (walked at 10 months); enumerated at age 1 in the April 11, 1950 Dallas Census. Married Sandra in 1970 (father of Elizabeth, b. October 24, 1974) and Carol in 1982; died in March 1989.",
    notes:
      "Dates Nov 6, 1948 – March 1989, marriages to Sandra (1970) & Carol (1982), and daughter Elizabeth (Oct 24, 1974) confirmed by Kathryn's handwritten family date questionnaire.",
  },
  {
    id: "kb-bill-edwards",
    firstName: "Bill",
    lastName: "Edwards",
    nickname: "Billy",
    sex: "Male",
    isLiving: true,
    birthYear: 1955,
    birthMonth: 4,
    birthDay: 27,
    birthDateText: "April 27, 1955",
    birthPlace: "Dallas, Dallas County, Texas, United States",
    birthCountry: "US",
    birthLat: 32.7767,
    birthLng: -96.797,
    familySide: "sparks",
    confidence: "verified",
    factVerifications: { name: "confirmed", birth: "confirmed" },
    story:
      "Middle son of Dora Eugene ('Gene') Edwards and Kathryn Ann (Pendley) Edwards, born April 27, 1955 while the family lived on Grafton Street in Dallas—a milestone fondly recalled in older sister Linda's childhood notes. Younger brother of Dan and Linda and older brother of twins Patti and Mike, he married Lindsay (b. June 26, 1951) on October 10, 2009.",
    notes:
      "DOB April 27, 1955 and marriage to Lindsay (b. June 26, 1951) on Oct 10, 2009 confirmed by Kathryn's handwritten family date questionnaire and Linda's childhood notes.",
  },
  {
    id: "kb-patti-edwards",
    firstName: "Patti",
    lastName: "Edwards",
    sex: "Female",
    isLiving: true,
    birthYear: 1962,
    birthMonth: 1,
    birthDay: 3,
    birthDateText: "January 3, 1962",
    birthPlace: "Dallas, Dallas County, Texas, United States",
    birthCountry: "US",
    birthLat: 32.7767,
    birthLng: -96.797,
    familySide: "sparks",
    confidence: "verified",
    factVerifications: { name: "confirmed", birth: "confirmed" },
    story:
      "Twin daughter of Dora Eugene ('Gene') Edwards and Kathryn Ann (Pendley) Edwards, born January 3, 1962 in Dallas, Texas alongside her twin brother Mike. She grew up as the youngest daughter in the lively Edwards household in Dallas and Euless with older siblings Dan, Linda, and Bill.",
    notes:
      "DOB January 3, 1962 (twin with Mike Edwards) confirmed by Kathryn's handwritten family date questionnaire.",
  },
  {
    id: "kb-mike-edwards",
    firstName: "Mike",
    lastName: "Edwards",
    sex: "Male",
    isLiving: true,
    birthYear: 1962,
    birthMonth: 1,
    birthDay: 3,
    birthDateText: "January 3, 1962",
    birthPlace: "Dallas, Dallas County, Texas, United States",
    birthCountry: "US",
    birthLat: 32.7767,
    birthLng: -96.797,
    familySide: "sparks",
    confidence: "verified",
    factVerifications: { name: "confirmed", birth: "confirmed" },
    story:
      "Twin son of Dora Eugene ('Gene') Edwards and Kathryn Ann (Pendley) Edwards (twin brother of Patti Edwards), born January 3, 1962. Married Lynda (b. October 12, 1960) on May 7, 1994; father of Miranda Kathryn (b. July 20, 1995) and Maggie / Margaret Courtney (b. June 21, 1997).",
    notes:
      "DOB January 3, 1962, marriage to Lynda (May 7, 1994), and daughters Miranda Kathryn & Margaret Courtney ('Maggie') confirmed by Kathryn's handwritten family date questionnaire.",
  },

  // ---- Kathryn Ann Pendley's 4 siblings + spouses ----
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
    factVerifications: {
      name: "confirmed",
      birth: "confirmed",
      death: "confirmed",
    },
    story:
      "Born September 9, 1925 in Midlothian/Ovilla, Ellis County, Texas to Ernest Neophus Pendley and Lena Greenfield, and known throughout the family as 'Uncle Bud' or 'Buddy.' Photographed alongside Granny Lu right before enlisting in the U.S. Navy during World War II in 1942, he later worked as a masonry craftsman for Baylor Hospital in Dallas until retiring in 1988. Married to Fairy Lee Plant (1922–2001) and father of daughters Belinda, Susanne, and Tammy, he lived at Cedar Creek Lake from 1974 until his death on September 7, 2004, and was buried at Shiloh Cemetery in Ovilla.",
    notes:
      "Verified via SSA NUMIDENT, Kathryn's memory book, and Kathryn's sibling date sheet (born 9-9-1925, died 9-7-2004).",
  },
  {
    id: "kb-fairy-plant-pendley",
    firstName: "Fairy",
    middleName: "Lee",
    lastName: "Pendley",
    maidenName: "Plant",
    sex: "Female",
    isLiving: false,
    birthYear: 1922,
    birthMonth: 11,
    birthDay: 9,
    birthDateText: "November 9, 1922",
    birthPlace: "Giddings, Lee County, Texas, United States",
    birthCountry: "US",
    deathYear: 2001,
    deathMonth: 8,
    deathDay: 11,
    deathDateText: "August 11, 2001",
    deathPlace: "Texas, United States",
    deathCountry: "US",
    familySide: "sparks",
    confidence: "verified",
    factVerifications: {
      name: "confirmed",
      birth: "confirmed",
      death: "confirmed",
    },
    story:
      "Born November 9, 1922 in Giddings, Lee County, Texas to Charlie Plant and Laomi Clampet, she married World War II Navy veteran Eugene M. ('Uncle Bud') Pendley. Together they raised three daughters—Belinda, Susanne, and Tammy—in the Dallas area before settling in 1974 near Cedar Creek Lake in eastern Texas. She died on August 11, 2001, remembered fondly in Kathryn Ann Edwards's family records.",
    notes:
      "Dates Nov 9, 1922 – Aug 2001 on Kathryn's sibling sheet; exact Aug 11, 2001 death and maiden name Fairy Lee Plant corroborated by SSA NUMIDENT.",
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
    factVerifications: { name: "confirmed" },
    story:
      "Born in Ellis County, Texas to Ernest Neophus Pendley and Lena Greenfield, she grew up as the elder sister of Kathryn Ann (Pendley) Edwards alongside siblings Eugene ('Bud'), Louine, and Delaine. Her childhood years in rural North Texas are vividly preserved across four captioned photographs in Kathryn's memory book, pictured with Granny Lu, Aunt Mary, Uncle Earl, and five-year-old Kathryn.",
    notes:
      "Documented across 4 captioned photographs in Kathryn's memory book. Confirm exact birth/death dates and married surname.",
  },
  {
    id: "kb-louine-pendley",
    firstName: "Louine",
    lastName: "Pendley",
    maidenName: "Pendley",
    sex: "Female",
    isLiving: false,
    birthYear: 1923,
    birthMonth: 4,
    birthDay: 18,
    birthDateText: "April 18, 1923",
    birthPlace: "Texas, United States",
    birthCountry: "US",
    birthLat: 32.7767,
    birthLng: -96.797,
    deathYear: 2007,
    deathMonth: 5,
    deathDay: 30,
    deathDateText: "May 30, 2007",
    deathCountry: "US",
    familySide: "sparks",
    confidence: "verified",
    factVerifications: {
      name: "confirmed",
      birth: "confirmed",
      death: "confirmed",
    },
    story:
      "Elder sister of Kathryn Ann (Pendley) Edwards and daughter of Ernest Neophus Pendley and Lena Greenfield (April 18, 1923 – May 30, 2007). Lived at 1500 Apple Street in Dallas with Mother Lena, Kathryn, and Delaine; accompanied Kathryn to the Fair Park skating rink the night Kathryn met Gene Edwards. Married Arnold (March 26, 1924 – March 27, 2011).",
    notes:
      "Exact dates April 18, 1923 – May 30, 2007 and husband Arnold (Mar 26, 1924 – Mar 27, 2011) confirmed by Kathryn's family genealogy sheet.",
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
    factVerifications: { name: "confirmed" },
    story:
      "Sister of Kathryn Ann (Pendley) Edwards and daughter of Ernest Neophus Pendley and Lena Greenfield. Lived at 1500 Apple Street and Bigelow in Dallas with Mother Lena and Louine, went skating at Fair Park the night Kathryn met Gene Edwards, and taught Gene how to drive when he bought his first car (a 1955 blue Ford).",
    notes:
      "Documented in Kathryn's memoir, Linda's childhood notes ('Delaine taught my Dad to drive'), and family photos. Confirm exact birth/death dates.",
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
    factVerifications: {
      name: "confirmed",
      birth: "confirmed",
      death: "confirmed",
    },
    story:
      "Born in 1891 in Williamsport, Maury County, Tennessee as the eldest child of Dr. James Thomas Sanford Greenfield and Luticia ('Granny Lu') Lavender, and elder sister of Lena (Greenfield) Pendley. After her father's death in 1899, she moved west with her widowed mother to Ellis County, Texas, where she was photographed in the c. 1900 Ovilla one-room schoolhouse class portrait. Beloved as 'Aunt Mary' across six family photos in Kathryn's memory book alongside Granny Lu, Lena, Earl, Duke, and Tom, she lived nearly a full century until 1990.",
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
    birthMonth: 9,
    birthDay: 24,
    birthDateText: "September 24, 1892",
    birthPlace: "Williamsport, Maury County, Tennessee, United States",
    birthCountry: "US",
    birthLat: 35.6987,
    birthLng: -87.2325,
    deathYear: 1968,
    deathMonth: 9,
    deathDay: 30,
    deathDateText: "September 30, 1968",
    deathPlace: "Texas, United States",
    deathCountry: "US",
    burialPlace: "Shiloh Cemetery, Ovilla, Ellis County, Texas",
    occupation: "Farmer · WWI U.S. Army Private",
    familySide: "sparks",
    confidence: "verified",
    factVerifications: {
      name: "confirmed",
      birth: "confirmed",
      death: "confirmed",
    },
    story:
      "Son of Dr. James Thomas Sanford Greenfield and Luticia ('Granny Lu') Lavender, and Kathryn Ann Pendley's favorite uncle ('Sweetie'), who bought her bus ticket to San Diego in 1947 to join Gene Edwards. Born September 24, 1892 in Williamsport, Tennessee; inducted into the U.S. Army on August 26, 1918 at Waxahachie, Texas (Serial #3978499, Private, 28th Co., 7th Bn., 165th Depot Brigade; 5'10½\", blue eyes, light hair, farmer) and honorably discharged February 4, 1919 at Camp Travis, Texas. Died September 30, 1968.",
    notes:
      "Full name Thomas Gurod Greenfield, exact dates Sep 24, 1892 – Sep 30, 1968, and WWI service confirmed by original Feb 4, 1919 Honorable Discharge and Shiloh Cemetery ledger.",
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
    factVerifications: {
      name: "confirmed",
      birth: "confirmed",
      death: "confirmed",
    },
    story:
      "Born in 1894 in Williamsport, Maury County, Tennessee to Dr. James Thomas Sanford Greenfield and Luticia ('Granny Lu') Lavender, he moved as a young boy to Ellis County, Texas after his father's death in 1899. Known fondly as 'Uncle Earl,' he served in the U.S. Navy during World War I—captured in a crisp sailor dress uniform portrait in Kathryn's memory book—and later married Aunt Kathryn. He lived to age ninety, dying in Texas in 1984.",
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
    factVerifications: { name: "confirmed" },
    story:
      "Married World War I U.S. Navy veteran Earl Moore ('Uncle Earl') Greenfield, becoming a cherished aunt in the extended Greenfield and Pendley family of North Texas. She appears in Kathryn Ann Edwards's family memory book at a Greenfield–Lavender reunion, photographed outdoors alongside Uncle Earl, Uncle Tom, cousin Witt Lavender, and her own brother Jack.",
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
    birthMonth: 3,
    birthDay: 8,
    birthDateText: "March 8, 1898",
    birthPlace: "Williamsport, Maury County, Tennessee, United States",
    birthCountry: "US",
    birthLat: 35.6987,
    birthLng: -87.2325,
    deathYear: 1969,
    deathMonth: 9,
    deathDay: 11,
    deathDateText: "September 11, 1969",
    deathPlace: "Texas, United States",
    deathCountry: "US",
    burialPlace: "Shiloh Cemetery, Ovilla, Ellis County, Texas",
    familySide: "sparks",
    confidence: "verified",
    factVerifications: {
      name: "confirmed",
      birth: "confirmed",
      death: "confirmed",
    },
    story:
      "Born March 8, 1898 in Williamsport, Maury County, Tennessee as the youngest child of Dr. James Thomas Sanford Greenfield and Luticia ('Granny Lu') Lavender, just months before his father's death in 1899. Raised in the close-knit Lavender–Greenfield settlement around Ovilla, Ellis County, Texas and known across the family as 'Uncle Duke,' he became the father of sons Bobby and Harold Greenfield. He died September 11, 1969 in Texas and was laid to rest alongside his parents and siblings at Shiloh Cemetery in Ovilla.",
    notes:
      "Exact dates March 8, 1898 – September 11, 1969 confirmed by Shiloh Cemetery ledger and Kathryn's memory book.",
  },

  // ---- Luticia ("Granny Lu") Lavender's 7 siblings + spouses ----
  {
    id: "kb-wence-c-lavender",
    firstName: "Winston",
    middleName: "C.",
    lastName: "Lavender",
    nickname: "Wence",
    sex: "Male",
    isLiving: false,
    birthYear: 1867,
    birthDateText: "1867",
    birthPlace: "Maury County, Tennessee, United States",
    birthCountry: "US",
    deathYear: 1937,
    deathDateText: "1937",
    deathCountry: "US",
    burialPlace: "Shiloh Cemetery, Ovilla, Ellis County, Texas",
    familySide: "sparks",
    confidence: "verified",
    factVerifications: {
      name: "confirmed",
      birth: "confirmed",
      death: "confirmed",
    },
    story:
      "Eldest son of John Calvert Lavender and Mary Frances ('Babe') Potts, and elder brother of Luticia ('Granny Lu') Lavender Greenfield (1867–1937; married Hattie, 1877–1938). Listed first among the eight living Lavender children in the April 30, 1932 sworn heirship affidavit ('Wence C. Lavender, Carnegie, Oklahoma').",
    notes:
      "Confirmed by April 30, 1932 sworn affidavit ('Wence C. Lavender') and Shiloh Cemetery ledger ('Winston C. Lavender, 1867/1937 - Father; Hattie 1877/1938 - Mother').",
  },
  {
    id: "kb-p-l-lavender",
    firstName: "Pete",
    middleName: "L.",
    lastName: "Lavender",
    nickname: "P. L.",
    sex: "Male",
    isLiving: false,
    birthYear: 1873,
    birthMonth: 1,
    birthDay: 8,
    birthDateText: "January 8, 1873",
    birthPlace: "Maury County, Tennessee, United States",
    birthCountry: "US",
    deathYear: 1963,
    deathMonth: 9,
    deathDay: 21,
    deathDateText: "September 21, 1963",
    deathCountry: "US",
    burialPlace: "Shiloh Cemetery, Ovilla, Ellis County, Texas",
    familySide: "sparks",
    confidence: "verified",
    factVerifications: {
      name: "confirmed",
      birth: "confirmed",
      death: "confirmed",
    },
    story:
      "Born January 8, 1873 in Maury County, Tennessee to Civil War veteran John Calvert Lavender and Mary Frances ('Babe') Potts, he joined the family's westward move to northern Ellis County, Texas. Known as 'Pete' or 'P. L.' Lavender, he married Carrie (September 12, 1882 – December 21, 1962) and lived on Route #2 near Midlothian, where he was listed among the eight living Lavender siblings in the April 30, 1932 sworn heirship affidavit. He lived to age ninety, dying September 21, 1963, and is buried at Shiloh Cemetery in Ovilla.",
    notes:
      "Confirmed by April 30, 1932 sworn affidavit ('P. L. Lavender, Midlothian, Texas, R#2') and Shiloh Cemetery ledger ('Pete Lavender, 8 Jan 1873 / 21 Sep 1963').",
  },
  {
    id: "kb-viola-lavender-cox",
    firstName: "Viola",
    middleName: "Frances",
    lastName: "Cox",
    maidenName: "Lavender",
    nickname: "Aunt Viola",
    sex: "Female",
    isLiving: false,
    birthYear: 1881,
    birthMonth: 5,
    birthDay: 1,
    birthDateText: "May 1, 1881",
    birthPlace: "Williamsport, Maury County, Tennessee, United States",
    birthCountry: "US",
    birthLat: 35.6987,
    birthLng: -87.2325,
    deathYear: 1968,
    deathMonth: 7,
    deathDay: 11,
    deathDateText: "July 11, 1968",
    deathPlace: "Midlothian, Ellis County, Texas, United States",
    deathCountry: "US",
    burialPlace: "Shiloh Cemetery, Ovilla, Ellis County, Texas",
    familySide: "sparks",
    confidence: "verified",
    factVerifications: {
      name: "confirmed",
      birth: "confirmed",
      death: "confirmed",
    },
    story:
      "Daughter of John Calvert Lavender and Mary Frances ('Babe') Potts, and sister of Luticia ('Granny Lu') Lavender Greenfield. Married James Frank Cox (Oct 5, 1880 – Feb 27, 1925); widowed by 1932 on Route #2, Midlothian, Texas; mother of daughters Mary Elizabeth and Selma, photographed with Granny Lu and Aunt Dena ('3 Sisters') in Kathryn's memory book.",
    notes:
      "Shiloh Cemetery ledger records 'Viola Frances Cox, 1 May 1881 / 11 Jul 1968' (SSA NUMIDENT records May 1, 1882 – July 15, 1968); also confirmed by April 30, 1932 sworn affidavit & memory book photos.",
  },
  {
    id: "kb-james-frank-cox",
    firstName: "James",
    middleName: "Frank",
    lastName: "Cox",
    sex: "Male",
    isLiving: false,
    birthYear: 1880,
    birthMonth: 10,
    birthDay: 5,
    birthDateText: "October 5, 1880",
    birthCountry: "US",
    deathYear: 1925,
    deathMonth: 2,
    deathDay: 27,
    deathDateText: "February 27, 1925",
    deathCountry: "US",
    burialPlace: "Shiloh Cemetery, Ovilla, Ellis County, Texas",
    familySide: "sparks",
    confidence: "verified",
    factVerifications: {
      name: "confirmed",
      birth: "confirmed",
      death: "confirmed",
    },
    story:
      "Born October 5, 1880, he married Viola Frances ('Aunt Viola') Lavender—daughter of John Calvert Lavender and Mary Frances ('Babe') Potts—and settled in the Ovilla–Midlothian farming community of Ellis County, Texas. Father of daughters Mary Elizabeth and Selma, he died young at age forty-four on February 27, 1925 and was buried at Shiloh Cemetery in Ovilla, where Viola was later laid beside him.",
    notes:
      "Dates confirmed by Shiloh Cemetery ledger in Kathryn's family papers.",
  },
  {
    id: "kb-j-b-lavender",
    firstName: "John",
    middleName: "Bolten",
    lastName: "Lavender",
    nickname: "J. B.",
    sex: "Male",
    isLiving: false,
    birthYear: 1884,
    birthMonth: 5,
    birthDay: 8,
    birthDateText: "May 8, 1884",
    birthPlace: "Williamsport, Maury County, Tennessee, United States",
    birthCountry: "US",
    birthLat: 35.6987,
    birthLng: -87.2325,
    deathYear: 1956,
    deathMonth: 2,
    deathDay: 10,
    deathDateText: "February 10, 1956",
    deathPlace: "Ellis County, Texas, United States",
    deathCountry: "US",
    familySide: "sparks",
    confidence: "verified",
    factVerifications: {
      name: "confirmed",
      birth: "confirmed",
      death: "confirmed",
    },
    story:
      "Born May 8, 1884 in Williamsport, Maury County, Tennessee to John Calvert Lavender and Mary Frances ('Babe') Potts, he was the younger brother of Luticia ('Granny Lu') Lavender Greenfield. Known as 'J. B.,' he relocated with the Lavender family to northern Ellis County, Texas—enumerated there on the 1910 census and recorded on Route #2 in Midlothian in the April 30, 1932 Potts–Lavender heirship affidavit. He died in Ellis County on February 10, 1956 at age seventy-one.",
    notes:
      "Full name John Bolten Lavender and exact dates confirmed by March 1944 SSA NUMIDENT (454-38-0766), 1910 Ellis Co. census, and April 30, 1932 sworn affidavit (#5 'J. B. Lavender, Midlothian, Texas, R#2').",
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
    burialPlace: "Shiloh Cemetery, Ovilla, Ellis County, Texas",
    familySide: "sparks",
    confidence: "verified",
    factVerifications: {
      name: "confirmed",
      birth: "confirmed",
      death: "confirmed",
    },
    story:
      "One of the Lavender triplets (Grover, Whit, and Dena) born August 23, 1887 in Tennessee to John Calvert Lavender and Mary Frances ('Babe') Potts, and younger brother of Granny Lu. Resided on Route #2, Midlothian, Texas; married Gena Sollman (Aug 20, 1898 – Feb 23, 1960); father of WWII Marine PFC J. C. Lavender (Feb 5, 1926 – Apr 27, 1993).",
    notes:
      "Confirmed by April 30, 1932 sworn affidavit, Kathryn's memory book, Shiloh Cemetery ledger (23 Aug 1887 – 29 Sep 1951), and SSA NUMIDENT.",
  },
  {
    id: "kb-witt-t-lavender",
    firstName: "Whit",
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
    deathYear: 1959,
    deathMonth: 12,
    deathDay: 6,
    deathDateText: "December 6, 1959",
    deathCountry: "US",
    burialPlace: "Shiloh Cemetery, Ovilla, Ellis County, Texas",
    familySide: "sparks",
    confidence: "verified",
    factVerifications: {
      name: "confirmed",
      birth: "confirmed",
      death: "confirmed",
    },
    story:
      "One of the Lavender triplets (Grover, Whit, and Dena) born August 23, 1887 in Tennessee to John Calvert Lavender and Mary Frances ('Babe') Potts, and younger brother of Granny Lu (died December 6, 1959). Resided on Route #2, Midlothian, Texas and photographed outdoors with Uncle Tom and Uncle Earl Greenfield.",
    notes:
      "Exact dates August 23, 1887 – December 6, 1959 confirmed by Shiloh Cemetery ledger ('Whit T. Lavender'), April 30, 1932 sworn affidavit ('W. T. Lavender'), and Kathryn's memory book.",
  },
  {
    id: "kb-dena-lavender-petty",
    firstName: "Dena",
    middleName: "Frances",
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
    deathYear: 1982,
    deathMonth: 12,
    deathDay: 6,
    deathDateText: "December 6, 1982",
    deathCountry: "US",
    burialPlace: "Shiloh Cemetery, Ovilla, Ellis County, Texas",
    familySide: "sparks",
    confidence: "verified",
    factVerifications: {
      name: "confirmed",
      birth: "confirmed",
      death: "confirmed",
    },
    story:
      "One of the Lavender triplets (Grover, Whit, and Dena) born August 23, 1887 in Tennessee to John Calvert Lavender and Mary Frances ('Babe') Potts, and younger sister of Luticia ('Granny Lu') Lavender Greenfield (died December 6, 1982). Married General Archibald Petty (Dec 2, 1885 – Nov 19, 1978); resided on Route #3, Lewisville, Texas in 1932 and photographed with Granny Lu and Aunt Viola ('3 Sisters') as well as in a later color portrait with Granny Lu.",
    notes:
      "Full name Dena Frances Petty and exact dates August 23, 1887 – December 6, 1982 confirmed by Shiloh Cemetery ledger, April 30, 1932 sworn affidavit, and Kathryn's memory book.",
  },
  {
    id: "kb-general-archibald-petty",
    firstName: "General",
    middleName: "Archibald",
    lastName: "Petty",
    sex: "Male",
    isLiving: false,
    birthYear: 1885,
    birthMonth: 12,
    birthDay: 2,
    birthDateText: "December 2, 1885",
    birthCountry: "US",
    deathYear: 1978,
    deathMonth: 11,
    deathDay: 19,
    deathDateText: "November 19, 1978",
    deathCountry: "US",
    burialPlace: "Shiloh Cemetery, Ovilla, Ellis County, Texas",
    familySide: "sparks",
    confidence: "verified",
    factVerifications: {
      name: "confirmed",
      birth: "confirmed",
      death: "confirmed",
    },
    story:
      "Born December 2, 1885 in Tennessee to Horatio M. Petty and Edna Ann Chapman, he moved to Texas as a youth and married triplet Dena Frances ('Aunt Dena') Lavender on March 30, 1910 in Ellis County. Together they raised their daughter Erline (1912–1972) and later resided near Lewisville in North Texas, staying closely tied to the Ovilla Lavender–Greenfield clan. He died November 19, 1978 at age ninety-two and rests beside Dena at Shiloh Cemetery in Ovilla.",
    notes:
      "Dates confirmed by Shiloh Cemetery ledger in Kathryn's family papers.",
  },

  // ---- Potts / Humphrey ancestors & relatives sworn in the April 30, 1932 Affidavit ----
  {
    id: "kb-louis-humphrey",
    firstName: "Lewis",
    lastName: "Humphrey",
    nickname: "Louis",
    sex: "Male",
    isLiving: false,
    birthYear: 1775,
    birthDateText: "c. 1775–1780",
    birthDateApprox: true,
    birthPlace: "Fluvanna County, Virginia, United States",
    birthCountry: "US",
    birthLat: 37.8432,
    birthLng: -78.2781,
    deathYear: 1861,
    deathMonth: 10,
    deathDay: 29,
    deathDateText: "October 29, 1861",
    deathPlace: "Maury County, Tennessee, United States",
    deathCountry: "US",
    familySide: "sparks",
    confidence: "verified",
    factVerifications: {
      name: "confirmed",
      birth: "confirmed",
      death: "confirmed",
    },
    story:
      "Born c. 1775–1780 in Virginia; married Delphia Humphrey on October 30, 1800 in Fluvanna County, Virginia (officiated by Rev. William Baskett). Received a 1828 Tennessee land grant and farmed in District 1, Maury County, Tennessee (enumerated age 75 in 1850 and age 80 in 1860); father of Martha ('Patsey') Humphrey Potts.",
    notes:
      "Established via Oct 30, 1800 Fluvanna Co., VA Marriage Certificate (FS 3:1:3QSQ-G9XF-NKMX), 1810 Fluvanna VA & 1850/1860 Maury TN censuses, and granddaughter Martha Potts Byers's 1932 sworn affidavit. Note: the 1932 Spindletop 'William Pelham Humphrey' brother claim reflects a nationwide 1931–1932 heirship solicitation campaign rather than Fluvanna Co. primary proof.",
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
  // All 4 newly added children of Dora & Kathryn (Danny, Bill, Patti, Mike)
  ...(
    [
      "kb-danny-edwards",
      "kb-bill-edwards",
      "kb-patti-edwards",
      "kb-mike-edwards",
    ] as const
  ).flatMap((childId) => [
    {
      parentId: "fs-dora-eugene-edwards-gx29-h73",
      childId,
      confidence: "verified" as const,
    },
    {
      parentId: "fs-kathryn-ann-pendley-gx29-42n",
      childId,
      confidence: "verified" as const,
    },
  ]),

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
  {
    id: "union-kb-bud-fairy-pendley",
    person1Id: "kb-eugene-bud-pendley",
    person2Id: "kb-fairy-plant-pendley",
    status: "married",
    confidence: "verified",
    notes:
      "Confirmed by Kathryn's sibling genealogy sheet ('Uncle Bud & Fairy').",
  },
  {
    id: "union-kb-viola-james-cox",
    person1Id: "kb-viola-lavender-cox",
    person2Id: "kb-james-frank-cox",
    status: "married",
    confidence: "verified",
    notes: "Confirmed by Shiloh Cemetery ledger & 1932 sworn affidavit.",
  },
  {
    id: "union-kb-dena-general-petty",
    person1Id: "kb-dena-lavender-petty",
    person2Id: "kb-general-archibald-petty",
    status: "married",
    confidence: "verified",
    notes: "Confirmed by Shiloh Cemetery ledger & 1932 sworn affidavit.",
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
  {
    id: "art-kb-notes-linda-childhood",
    title:
      "Handwritten Childhood Notes — Linda Edwards's Early Years in Dallas (909 Parkview, Al St. & Grafton St., Front & Back)",
    description:
      "Combined front and back scan of Linda Ann (Edwards) Sparks's handwritten family notes recalling 909 Parkview behind Mrs. Johnson's house, Dad walking to sell shoes on East Grand, Granny Lena at Lerner's Dress Store, moving to Al Street and Grafton Street when brother Bill was born, Dad working nights at GM and building a wooden bench back seat in their 1955 blue Ford, and Aunt Delaine teaching Dad to drive.",
    artifactType: "letter",
    blobKey: "kb-notes-linda-childhood",
    mimeType: "image/jpeg",
    year: 1955,
    dateText: "c. 1949–1957",
    place: "Dallas, Dallas County, Texas",
    repository: "Kathryn (Pendley) Edwards Family Memory Book (Linda Sparks)",
    transcription:
      "FRONT: 'Linda — Dallas home behind Mrs. Johnson's house, 909 Parkview — off East Grand & Samuel Park — Dad working selling shoes on East Grand. No car, walked to work — laundromat in red wagon. Dan was only 1 year old — walked at 10 months. No sewing machine, hand-made white batiste dress to bring home in. Dr. Harold had thought would be a girl. Granny Lena, Delaine, Louine (in high school) all lived close by on Bigelow. Granny Lena working downtown at Lerner's Dress Store. Train vacation to Ohio — moved to Al Street duplex. Daddy worked at a mattress company — freight & warehouse; next worked LaFrance selling material & shipping. Mother started bookkeeping at Western Auto... moved to house on Grafton St. Bill was born. I took care of Bill. Dad slept during day and worked nights at GM — bought first car 1955 — Blue Ford Demo model, no back seat — Dad built a bench'\nBACK: 'for back seat. Bill was 9 months took trip to Ohio — Billy. Delaine taught my Dad to drive. Learned to ride my bike into cars & scrubs. Linda in kindergarten — forced me to eat tomatoes — got sick & never liked tomatoes. First grade — cried a lot. 2nd: Harry Stone, Sarah Zumalt.'",
    personIds: [
      "linda-ann-sparks",
      "fs-dora-eugene-edwards-gx29-h73",
      "fs-kathryn-ann-pendley-gx29-42n",
      "kb-danny-edwards",
      "kb-bill-edwards",
      "fs-lena-greenfield-kzpb-cyv",
      "kb-delaine-pendley",
      "kb-louine-pendley",
    ],
  },
  {
    id: "art-kb-notes-forrest-edwards-ohio-wv",
    title:
      "Handwritten Family Notes — Forrest Edwards & Golda (Gill) Relatives in Marietta, OH & Wheeling, WV",
    description:
      "Handwritten family tree scratch sheet recording Forrest Edwards and Golda's Ohio & West Virginia relatives ('Marietta Ohio / Wheeling W.Va', corroborating Forrest Edwards's Wheeling SSDI record) plus Dallas street & employer notes ('Apple / Bennett back porch apt. Nabisco / Haskell - Aunt Mary').",
    artifactType: "letter",
    blobKey: "kb-notes-forrest-edwards-ohio-wv",
    mimeType: "image/jpeg",
    year: 1977,
    dateText: "1968 / 1977 notes",
    place: "Marietta, Ohio · Wheeling, West Virginia · Dallas, Texas",
    repository: "Kathryn (Pendley) Edwards Family Memory Book (Linda Sparks)",
    transcription:
      "'1968 / 1977 — Bump — Clarence Edwards (Mary) · Forest Edwards · Norma, Billy, Big John, Uncle Larry · Golda – Fred · Delbert / Mary (Steven), Charles / Carolyn (Cheryl, Cynthia, Craig), Carolyn -> Oregon (2 daughters, Tylene), David, Jean · Marietta Ohio / Wheeling W.VA · William Morris / Aunt Mary Naomi · Apple · Bennett back porch apt. Nabisco · Haskell - Aunt Mary.'",
    personIds: [
      "fs-edward-forrest-edwards-lrjk-ynj",
      "fs-goldie-pearl-gill-kz91-n2m",
      "fs-dora-eugene-edwards-gx29-h73",
      "linda-ann-sparks",
    ],
  },
  {
    id: "art-kb-notes-five-gen-dates",
    title:
      "Family Date Cards — Granny Lena (1896–1984), Granny Lou (1870–1973) & Summer 1971 Five-Generation Ages",
    description:
      "Combined scan of two handwritten family date cards confirming Granny Lena (May 18, 1896 – Nov. 24, 1984), Granny Lou (9-11-1870 – 10-17-73), and the Summer 1971 five-generation milestone when Leigha Sather was 3 months old (Granny Lu 100, Lena 75, Kathryn 44, Linda 22, Leigha 3 months).",
    artifactType: "document",
    blobKey: "kb-notes-five-gen-dates",
    mimeType: "image/jpeg",
    year: 1971,
    dateText: "Summer 1971 / 1984",
    place: "Dallas, Texas",
    repository: "Kathryn (Pendley) Edwards Family Memory Book (Linda Sparks)",
    transcription:
      "LEFT CARD: 'Granny Lena: May 18, 1896 – Nov. 24, 1984 · Granny Lou: 9-11-1870 – 10-17-73.'\nRIGHT CARD (5-Generation Ages, Summer 1971): 'Granny Lu 9-12-1871 (100) died 1973 · Lena 5-18-1896 (75) 1984 · Kathryn 11-25-1927 (44) · Linda (22) Summer of 1971 · Leigha 3 months.'",
    personIds: [
      "fs-luticia-lutitia-lavendar-k2qq-y8b",
      "fs-lena-greenfield-kzpb-cyv",
      "fs-kathryn-ann-pendley-gx29-42n",
      "linda-ann-sparks",
      "leigha-sather",
    ],
  },
  {
    id: "art-kb-notes-family-dates-questionnaire",
    title:
      "Kathryn Ann (Pendley) Edwards — 3-Page Handwritten Family Birth, Marriage & Death Date Questionnaire",
    description:
      "Combined 3-page family tree questionnaire filled out in Kathryn's hand confirming exact dates across four generations: Gene & Kathryn's June 18, 1947 Ottumwa marriage, Gene's Sparkman Hillcrest burial, Dan's Nov 6, 1948 – March 1989 dates, Linda & Randy's Jan 22, 1971 wedding, Terra (Dec 2, 1975), Billy (Jan 25, 1977), Bill (Apr 27, 1955), twins Patti & Mike (Jan 3, 1962), Louine (1923–2007), Uncle Bud (1925–2004), and Fairy (1922–2001).",
    artifactType: "document",
    blobKey: "kb-notes-family-dates-questionnaire",
    mimeType: "image/jpeg",
    year: 2011,
    dateText: "c. 2011",
    place: "Dallas, Texas",
    repository: "Kathryn (Pendley) Edwards Family Memory Book (Linda Sparks)",
    transcription:
      "PAGE 1: Marriage June 18, 1947, Ottumwa, Iowa · Gene June 26, 1927 – July 12, 1978, Sparkman Hillcrest · Dan Nov 6, 1948 – March 1989 (m. Sandra 1970, Carol 1982; Elizabeth Oct 24, 1974) · Linda m. Jan 22, 1971 · Leigha Aug 4, 1971, m. Michael Sather Apr 29, 1995 (Will Jan 6, 2000; Ben May 16, 2002; Jonathan May 10, 2004) · Nancy Aug 21, 1972 – July 24, 1975 · Terra Dec 2, 1975, m. Eric Hussar Mar 29, 2003.\nPAGE 2: Alex Jul 8, 2006; Wesley Sep 18, 2007; Cora Lee & Anna Kathryn Jan 31, 2009 · Billy Jan 25, 1977, m. Jackie (b. May 16) Mar 8, 2008 (Andersen May 8, 2010) · Bill Apr 27, 1955, m. Lindsay (b. Jun 26, 1951) Oct 10, 2009 · Patti Jan 3, 1962 · Mike Jan 3, 1962, m. Lynda (b. Oct 12, 1960) May 7, 1994 (Miranda Kathryn Jul 20, 1995; Maggie / Margaret Courtney Jun 21, 1997).\nPAGE 3 (Kathryn's siblings): Louine Apr 18, 1923 – May 30, 2007 (Arnold Mar 26, 1924 – Mar 27, 2011) · Uncle Bud Sep 9, 1925 – Sep 7, 2004 (Fairy Nov 9, 1922 – Aug 2001) · Kathryn 11-25-27.",
    personIds: [
      "fs-kathryn-ann-pendley-gx29-42n",
      "fs-dora-eugene-edwards-gx29-h73",
      "kb-danny-edwards",
      "linda-ann-sparks",
      "randal-paul-sparks",
      "leigha-sather",
      "nancy-marie-sparks",
      "terra-hussar",
      "william-ernest-sparks",
      "kb-bill-edwards",
      "kb-patti-edwards",
      "kb-mike-edwards",
      "kb-louine-pendley",
      "kb-eugene-bud-pendley",
      "kb-fairy-plant-pendley",
    ],
  },
  {
    id: "art-kb-notes-shiloh-cemetery-table",
    title:
      "Shiloh / Ovilla Cemetery Family Master Date Table — Pendley, Petty, Greenfield, Lavender & Cox",
    description:
      "Typed cemetery transcription sheet from Kathryn's family papers documenting exact gravestone birth/death dates and military markers for Milburn Pendley (Spanish-American War, Pvt 4 TX Inf), Florence, Ernest, Lena, Granny Lu, Thomas G. & Dewey Lee Greenfield, John C. & Mary Lavender, Winston, Pete, Grover, Whit, Dena & General Archibald Petty, and Viola & James Frank Cox.",
    artifactType: "document",
    blobKey: "kb-notes-shiloh-cemetery-table",
    mimeType: "image/jpeg",
    year: 1995,
    dateText: "1833–1993 burials",
    place: "Shiloh Cemetery, Ovilla, Ellis County, Texas",
    repository: "Kathryn (Pendley) Edwards Family Memory Book (Linda Sparks)",
    transcription:
      "PENDLEY: Zelma E. (30 Jan 1913) · Elsi (Dec 1901 / Jul 1970) · Earnest N. (24 Aug 1900 / 6 May 1976) · Milburn (11 Aug 1874 / 19 Oct 1948 - Pvt 4 TX Inf Sp Am War) · Florence (07 Dec 1882 / 19 Dec 1958) · Lena Greenfield (18 May 1896 / 24 Nov 1984).\nPETTY: General Archibald (2 Dec 1885 / 19 Nov 1978) · Dena Frances (23 Aug 1887 / 6 Dec 1982).\nGREENFIELD: Dewey Lee (8 Mar 1898 / 11 Sep 1969) · Thomas G. (24 Sep 1892 / 30 Sep 1968 - TX Pvt 28 Co 165 Depot Brig WWI) · Luticia (11 Sep 1870 / 17 Oct 1973).\nLAVENDER: Geo. C. (d. 21 Sep 1868, age 35y 14d) · Grover C. (23 Aug 1887 / 29 Sep 1951) · Gena (20 Aug 1898 / 23 Feb 1960) · J. C. (5 Feb 1926 / 27 Apr 1993 - PFC USMC WWII) · Betty Jo (23 Jun 1931) · Hattie (1877/1938) · Winston C. (1867/1937) · Whit T. (23 Aug 1887 / 6 Dec 1959) · Pete (8 Jan 1873 / 21 Sep 1963) · Carrie (12 Sep 1882 / 21 Dec 1962) · J. C. (Mar 1833 / Aug 1921) · Mary (Mar 1847 / Jun 1911 - wf of J.C.).\nCOX: James Frank (5 Oct 1880 / 27 Feb 1925) · Viola Frances (1 May 1881 / 11 Jul 1968) · Maggie (27 Oct 1884 / 5 Dec 1977) · Robert Ewell (1920–1921) · Bulah (1895) · Mary Frances (1865–1917) · Bacil True (1899–1911) · Frank Lynn (1922–1991).",
    personIds: [
      "fs-milburn-pendley-klyd-5lh",
      "fs-florence-earl-tune-lz5q-s53",
      "fs-ernest-neophus-pendley-knzg-dvx",
      "fs-lena-greenfield-kzpb-cyv",
      "fs-luticia-lutitia-lavendar-k2qq-y8b",
      "kb-thomas-gurod-greenfield",
      "kb-dewey-duke-greenfield",
      "fs-john-calvert-lavender-lrmx-7mk",
      "fs-mary-frances-potts-lhdy-g5f",
      "kb-wence-c-lavender",
      "kb-p-l-lavender",
      "kb-grover-c-lavender",
      "kb-witt-t-lavender",
      "kb-dena-lavender-petty",
      "kb-general-archibald-petty",
      "kb-viola-lavender-cox",
      "kb-james-frank-cox",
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
