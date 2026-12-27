import type { NewPersonRow } from "../schema";
import type { SeedArtifact, SeedSource } from "./artifacts";
import type { SeedLifeEvent } from "./events";
import type { SeedParentChild, SeedUnion } from "./relations";

/**
 * Curated Sparks, Wester, Siddle & Goodwin family papers (/Users/willsather/Desktop/sparks papers)
 * + verified Revolutionary War Patriot siblings of Walter Sparks (sparks-revwar dossier).
 */
export const SPARKS_PAPERS_PEOPLE: NewPersonRow[] = [
  // ── 1. Dr. Sherman Paul Sparks's young brothers (Randal Sparks Ancestral Chart, IMG_0818) ──
  {
    id: "sp-walter-sparks-young",
    firstName: "Walter",
    lastName: "Sparks",
    sex: "Male",
    isLiving: false,
    birthPlace: "Cumberland County, Illinois, United States",
    birthCountry: "US",
    familySide: "sparks",
    confidence: "verified",
    factVerifications: { name: "confirmed" },
    story:
      "Brother of Dr. Sherman Paul Sparks and son of Ernest Melvin Sparks and Nancy Jane Keller of Toledo, Cumberland County, Illinois. Recorded on the family's handwritten Sparks Ancestral Chart as having died young.",
    notes:
      "Named on Randal Paul Sparks's handwritten Husband's Ancestral Chart ('Walter Sparks - died, Sherman's Brothers').",
  },
  {
    id: "sp-melvin-earl-sparks",
    firstName: "Melvin",
    middleName: "Earl",
    lastName: "Sparks",
    sex: "Male",
    isLiving: false,
    birthPlace: "Cumberland County, Illinois, United States",
    birthCountry: "US",
    familySide: "sparks",
    confidence: "verified",
    factVerifications: { name: "confirmed" },
    story:
      "Young brother of Dr. Sherman Paul Sparks and son of Ernest Melvin Sparks and Nancy Jane Keller of Cumberland County, Illinois. Passed away at age three, as recorded on the family's handwritten Sparks Ancestral Chart.",
    notes:
      "Named on Randal Paul Sparks's handwritten Husband's Ancestral Chart ('Melvin Earl - 3 yr, died, Sherman's Brothers').",
  },

  // ── 2. Bateman R. Sparks's children & 2nd wife (TSQ #140 pp. 3153–3154 & Chart IMG_0819) ──
  {
    id: "sp-john-e-sparks",
    firstName: "John",
    middleName: "E.",
    lastName: "Sparks",
    sex: "Male",
    isLiving: false,
    birthYear: 1867,
    birthMonth: 5,
    birthDay: 19,
    birthDateText: "May 19, 1867",
    birthPlace: "Vigo County, Indiana, United States",
    birthCountry: "US",
    familySide: "sparks",
    confidence: "verified",
    factVerifications: { name: "confirmed", birth: "confirmed" },
    story:
      "Eldest son of Civil War veteran Bateman R. Sparks and Catherine E. Habermeir, born May 19, 1867 in Indiana. Pictured seated at center in the classic studio portrait alongside his younger brothers Ernest Melvin Sparks and George Augustus Sparks preserved by Dr. Sherman P. Sparks.",
    notes:
      "Birth date May 19, 1867 established by Bateman R. Sparks's July 5, 1898 Bureau of Pensions questionnaire (The Sparks Quarterly #140, p. 3153; photo caption prints 'John R.' while pension text gives 'John E.').",
  },
  {
    id: "sp-george-augustus-sparks",
    firstName: "George",
    middleName: "Augustus",
    lastName: "Sparks",
    nickname: "Augustus",
    sex: "Male",
    isLiving: false,
    birthYear: 1870,
    birthMonth: 3,
    birthDay: 17,
    birthDateText: "March 17, 1870",
    birthPlace: "Vigo County, Indiana, United States",
    birthCountry: "US",
    occupation: "Pharmacist",
    familySide: "sparks",
    confidence: "verified",
    factVerifications: { name: "confirmed", birth: "confirmed" },
    story:
      "Twin son of Bateman R. Sparks and Catherine E. Habermeir, born March 17, 1870 (his twin brother Isaac W. Sparks died at four months old). Pictured standing at right in the studio portrait with brothers John and Ernest Melvin Sparks, and remembered on the family ancestral chart as a pharmacist.",
    notes:
      "Established by Bateman's 1898 Bureau of Pensions questionnaire (TSQ #140, p. 3153) and Sparks Ancestral Chart ('Augustus - Pharmacist').",
  },
  {
    id: "sp-isaac-w-sparks",
    firstName: "Isaac",
    middleName: "W.",
    lastName: "Sparks",
    sex: "Male",
    isLiving: false,
    birthYear: 1870,
    birthMonth: 3,
    birthDay: 17,
    birthDateText: "March 17, 1870",
    birthPlace: "Vigo County, Indiana, United States",
    birthCountry: "US",
    deathYear: 1870,
    deathMonth: 7,
    deathDay: 26,
    deathDateText: "July 26, 1870",
    deathPlace: "Indiana / Illinois, United States",
    deathCountry: "US",
    familySide: "sparks",
    confidence: "verified",
    factVerifications: {
      name: "confirmed",
      birth: "confirmed",
      death: "confirmed",
    },
    story:
      "Infant twin son of Bateman R. Sparks and Catherine E. Habermeir, born March 17, 1870 alongside twin brother George Augustus Sparks and named after Bateman's younger Civil War comrade brother Isaac H. Sparks. Died July 26, 1870 at four months of age.",
    notes:
      "Established by Bateman R. Sparks's July 5, 1898 Bureau of Pensions questionnaire (TSQ #140, p. 3153).",
  },
  {
    id: "sp-mary-j-shup-sparks",
    firstName: "Mary",
    middleName: "J.",
    lastName: "Shup",
    maidenName: "Shup",
    sex: "Female",
    isLiving: false,
    birthPlace: "Illinois, United States",
    birthCountry: "US",
    familySide: "sparks",
    confidence: "verified",
    factVerifications: { name: "confirmed" },
    story:
      "Second wife of Civil War veteran Bateman R. Sparks, whom she married on February 22, 1876 in Cumberland County, Illinois. Mother of Henry Donham Sparks (born August 4, 1879) and Mary C. ('Molly') Sparks (born December 14, 1882).",
    notes:
      "Documented in The Sparks Quarterly Whole No. 140 (Dec. 1987), p. 3154.",
  },
  {
    id: "sp-mary-c-molly-sparks",
    firstName: "Mary",
    middleName: "C.",
    lastName: "Sparks",
    nickname: "Molly",
    sex: "Female",
    isLiving: false,
    birthYear: 1882,
    birthMonth: 12,
    birthDay: 14,
    birthDateText: "December 14, 1882",
    birthPlace: "Cumberland County, Illinois, United States",
    birthCountry: "US",
    familySide: "sparks",
    confidence: "verified",
    factVerifications: { name: "confirmed", birth: "confirmed" },
    story:
      "Daughter of Bateman R. Sparks and his second wife Mary J. Shup, born December 14, 1882 in Cumberland County, Illinois. Remembered on the family ancestral chart as 'Molly', half-sister of Ernest Melvin Sparks.",
    notes:
      "Established by TSQ #140, p. 3154 (Dec 14, 1882) and Randal Sparks Ancestral Chart ('1/2 Brother Henry Sparks, Molly').",
  },

  // ── 3. Ezra & Catherine (Griffey) Sparks's eldest Civil War son (TSQ #140 pp. 3165–3166) ──
  {
    id: "sp-george-william-griffey-sparks",
    firstName: "George",
    middleName: "William Griffey",
    lastName: "Sparks",
    sex: "Male",
    isLiving: false,
    birthYear: 1820,
    birthDateText: "c. 1820",
    birthDateApprox: true,
    birthPlace: "Jefferson County, Kentucky, United States",
    birthCountry: "US",
    deathYear: 1880,
    deathMonth: 4,
    deathDay: 25,
    deathDateText: "April 25, 1880",
    deathPlace: "Vigo County, Indiana, United States",
    deathCountry: "US",
    occupation: "Farmer · Union Civil War Soldier (11th IN Veteran Infantry)",
    familySide: "sparks",
    confidence: "verified",
    factVerifications: {
      name: "confirmed",
      birth: "confirmed",
      death: "confirmed",
    },
    story:
      "Eldest son of Ezra Sparks and Catherine Griffey, born c. 1820 in Jefferson County, Kentucky and carrying his mother's maiden name. Married Sarah Hodges on April 7, 1842 in Vigo County, Indiana (father of ten children, including Civil War cavalry drummer John Ezra Sparks) and served in Company C, 11th Regiment Indiana Veteran Infantry (March–July 1865); died April 25, 1880 from a cavalry-horse injury sustained at Parkersburg, WV. His widow's 1890 pension deposition preserves the key family detail that Ezra's wife Catherine died of cancer.",
    notes:
      "Established by NARA Civil War Widow's Pension Cert. No. 281,000 abstracted in The Sparks Quarterly #140, pp. 3165–3166.",
  },

  // ── 4. Billie June Wester's full Wester siblings & Carrie's 2nd husband/Thomas children (Aunt Betty's Packet) ──
  {
    id: "sp-robert-doyle-wester",
    firstName: "Robert",
    middleName: "Doyle",
    lastName: "Wester",
    sex: "Male",
    isLiving: false,
    birthYear: 1923,
    birthMonth: 8,
    birthDay: 5,
    birthDateText: "August 5, 1923",
    birthPlace: "Delta County, Texas, United States",
    birthCountry: "US",
    deathYear: 1979,
    deathMonth: 3,
    deathDay: 13,
    deathDateText: "March 13, 1979",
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
      "Eldest child of Robert Corbett Wester and Ethel Carrie Siddle, born August 5, 1923 in Delta County, Texas, and older brother of Billie June (Wester) Sparks. Married Agnes McDonald on May 30, 1964 and passed away March 13, 1979.",
    notes:
      "Documented in Aunt Betty Ruth (Wester) Groff's handwritten family record to Linda Sparks.",
  },
  {
    id: "sp-betty-ruth-wester-groff",
    firstName: "Betty",
    middleName: "Ruth",
    lastName: "Groff",
    maidenName: "Wester",
    nickname: "Aunt Betty",
    sex: "Female",
    isLiving: false,
    birthYear: 1929,
    birthMonth: 10,
    birthDay: 18,
    birthDateText: "October 18, 1929",
    birthPlace: "Delta County, Texas, United States",
    birthCountry: "US",
    familySide: "sparks",
    confidence: "verified",
    factVerifications: { name: "confirmed", birth: "confirmed" },
    story:
      "Younger sister of Billie June (Wester) Sparks, born October 18, 1929 to Robert Corbett Wester and Ethel Carrie Siddle. Married Marion Allen Groff Jr. (mother of Marion Allen Groff III, b. 1949, and Janet Ruth, b. 1953) and preserved the entire Goodwin, Siddle, Wester, Thomas, and Toon family tree in a detailed handwritten packet sent to Linda Sparks.",
    notes:
      "Author of the handwritten Goodwin–Siddle–Wester family packet signed 'My love, Betty' in the Sparks family papers.",
  },
  {
    id: "sp-donald-lewis-wester",
    firstName: "Donald",
    middleName: "Lewis",
    lastName: "Wester",
    sex: "Male",
    isLiving: false,
    birthYear: 1931,
    birthMonth: 8,
    birthDay: 4,
    birthDateText: "August 4, 1931",
    birthPlace: "Texas, United States",
    birthCountry: "US",
    deathYear: 1932,
    deathMonth: 5,
    deathDay: 2,
    deathDateText: "May 2, 1932",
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
      "Infant son of Robert Corbett Wester and Ethel Carrie Siddle, born August 4, 1931 and died May 2, 1932 at nearly nine months old; younger brother of Billie June (Wester) Sparks.",
    notes:
      "Recorded in Aunt Betty Ruth (Wester) Groff's handwritten family record.",
  },
  {
    id: "sp-loy-thomas",
    firstName: "Loy",
    lastName: "Thomas",
    sex: "Male",
    isLiving: false,
    birthCountry: "US",
    familySide: "sparks",
    confidence: "verified",
    factVerifications: { name: "confirmed" },
    story:
      "Second husband of Ethel Carrie (Siddle) Wester and father of Geneva Loy, Jackie Lynn, and Mary Margaret Thomas—half-siblings of Billie June (Wester) Sparks.",
    notes:
      "Documented in Aunt Betty Ruth Groff's family record and Carrie's 1973 Cooper Review obituary.",
  },
  {
    id: "sp-geneva-loy-thomas-carder",
    firstName: "Geneva",
    middleName: "Loy",
    lastName: "Carder",
    maidenName: "Thomas",
    sex: "Female",
    isLiving: false,
    birthYear: 1937,
    birthMonth: 7,
    birthDay: 4,
    birthDateText: "July 4, 1937",
    birthPlace: "Texas, United States",
    birthCountry: "US",
    familySide: "sparks",
    confidence: "verified",
    factVerifications: { name: "confirmed", birth: "confirmed" },
    story:
      "Daughter of Loy Thomas and Ethel Carrie Siddle, born July 4, 1937, and maternal half-sister of Billie June (Wester) Sparks. Married Jay Bruce Carder on December 31, 1953 and raised five children across Rockwall, Texas and Pewee Valley / Louisville, Kentucky.",
    notes:
      "Documented in Aunt Betty Ruth Groff's handwritten Goodwin–Siddle–Wester family record.",
  },
  {
    id: "sp-jackie-lynn-thomas",
    firstName: "Jackie",
    middleName: "Lynn",
    lastName: "Thomas",
    sex: "Male",
    isLiving: false,
    birthYear: 1939,
    birthMonth: 4,
    birthDay: 29,
    birthDateText: "April 29, 1939",
    birthPlace: "Texas, United States",
    birthCountry: "US",
    deathYear: 1940,
    deathMonth: 8,
    deathDay: 24,
    deathDateText: "August 24, 1940",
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
      "Infant son of Loy Thomas and Ethel Carrie Siddle, born April 29, 1939 and passed away August 24, 1940 at fifteen months of age; maternal half-brother of Billie June (Wester) Sparks.",
    notes: "Recorded in Aunt Betty Ruth Groff's handwritten family record.",
  },
  {
    id: "sp-mary-margaret-thomas",
    firstName: "Mary",
    middleName: "Margaret",
    lastName: "Curfman",
    maidenName: "Thomas",
    sex: "Female",
    isLiving: true,
    birthYear: 1941,
    birthMonth: 8,
    birthDay: 31,
    birthDateText: "August 31, 1941",
    birthPlace: "Texas, United States",
    birthCountry: "US",
    familySide: "sparks",
    confidence: "verified",
    factVerifications: { name: "confirmed", birth: "confirmed" },
    story:
      "Youngest daughter of Loy Thomas and Ethel Carrie Siddle, born August 31, 1941, and maternal half-sister of Billie June (Wester) Sparks. Married (1) Gene Lemley (son Richard Gene) and (2) Duane Curfman (son Kenneth).",
    notes: "Documented in Aunt Betty Ruth Groff's handwritten family record.",
  },

  // ── 5. Carrie Ethel Siddle's 3 full Siddle siblings (Aunt Betty's Packet, IMG_0817) ──
  {
    id: "sp-richard-elmer-siddle",
    firstName: "Richard",
    middleName: "Elmer",
    lastName: "Siddle",
    sex: "Male",
    isLiving: false,
    birthYear: 1901,
    birthMonth: 12,
    birthDay: 1,
    birthDateText: "December 1, 1901",
    birthPlace: "Texas, United States",
    birthCountry: "US",
    deathYear: 1961,
    deathMonth: 1,
    deathDay: 9,
    deathDateText: "January 9, 1961",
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
      "Son of Henry Joshua Siddle and Bessie Goodwin, born December 1, 1901, and younger brother of Ethel Carrie Siddle. Married August 12, 1922 (father of Lillian Juanelle, born June 11, 1923) and died January 9, 1961.",
    notes:
      "Documented in Aunt Betty Ruth Groff's handwritten Siddle family notes.",
  },
  {
    id: "sp-edye-lorene-siddle-eddy",
    firstName: "Edye",
    middleName: "Lorene",
    lastName: "Eddy",
    maidenName: "Siddle",
    sex: "Female",
    isLiving: false,
    birthYear: 1904,
    birthMonth: 8,
    birthDay: 25,
    birthDateText: "August 25, 1904",
    birthPlace: "Texas, United States",
    birthCountry: "US",
    familySide: "sparks",
    confidence: "verified",
    factVerifications: { name: "confirmed", birth: "confirmed" },
    story:
      "Daughter of Henry Joshua Siddle and Bessie Goodwin, born August 25, 1904, and younger sister of Ethel Carrie Siddle. Married Oscar Eddy on December 27, 1918 in Texas.",
    notes:
      "Documented in Aunt Betty Ruth Groff's handwritten Siddle family notes.",
  },
  {
    id: "sp-lily-beatrice-siddle-mcbride",
    firstName: "Lily",
    middleName: "Beatrice",
    lastName: "McBride",
    maidenName: "Siddle",
    sex: "Female",
    isLiving: false,
    birthYear: 1907,
    birthMonth: 5,
    birthDay: 4,
    birthDateText: "May 4, 1907",
    birthPlace: "Texas, United States",
    birthCountry: "US",
    familySide: "sparks",
    confidence: "verified",
    factVerifications: { name: "confirmed", birth: "confirmed" },
    story:
      "Youngest child of Henry Joshua Siddle and Bessie Goodwin, born May 4, 1907 (less than two years before her father's death), and sister of Ethel Carrie Siddle. Married Horace McBride on June 30, 1935 (mother of Martha Jane, b. March 12, 1941).",
    notes:
      "Documented in Aunt Betty Ruth Groff's handwritten Siddle family notes.",
  },

  // ── 6. Bessie Goodwin's 4 full Goodwin siblings (Aunt Betty's Packet, IMG_0814 & 0816) ──
  {
    id: "sp-william-franklin-goodwin",
    firstName: "William",
    middleName: "Franklin",
    lastName: "Goodwin",
    nickname: "Willie",
    sex: "Male",
    isLiving: false,
    birthYear: 1878,
    birthMonth: 4,
    birthDay: 19,
    birthDateText: "April 19, 1878",
    birthPlace: "Texarkana, Arkansas, United States",
    birthCountry: "US",
    deathYear: 1937,
    deathMonth: 4,
    deathDay: 10,
    deathDateText: "April 10, 1937",
    deathPlace: "Texas / Arkansas, United States",
    deathCountry: "US",
    familySide: "sparks",
    confidence: "verified",
    factVerifications: {
      name: "confirmed",
      birth: "confirmed",
      death: "confirmed",
    },
    story:
      "Eldest child of Andrew Jackson Goodwin and Laura Maranda Clifford, born April 19, 1878 in Texarkana, Arkansas, and older brother of Bessie (Goodwin) Siddle Toon. Married Jessie Morrill (three daughters: Mary Blanche, Thelma, and Thaddis Fae) and died April 10, 1937 (buried April 13, 1937).",
    notes:
      "Documented in Aunt Betty Ruth Groff's handwritten Goodwin family record.",
  },
  {
    id: "sp-richard-edward-goodwin",
    firstName: "Richard",
    middleName: "Edward",
    lastName: "Goodwin",
    sex: "Male",
    isLiving: false,
    birthYear: 1880,
    birthMonth: 9,
    birthDay: 9,
    birthDateText: "September 9, 1880",
    birthPlace: "Texas / Arkansas, United States",
    birthCountry: "US",
    deathYear: 1945,
    deathMonth: 9,
    deathDay: 8,
    deathDateText: "September 8, 1945",
    deathCountry: "US",
    familySide: "sparks",
    confidence: "verified",
    factVerifications: {
      name: "confirmed",
      birth: "confirmed",
      death: "confirmed",
    },
    story:
      "Second child of Andrew Jackson Goodwin and Laura Maranda Clifford, born September 9, 1880, and older brother of Bessie (Goodwin) Siddle Toon. Passed away September 8, 1945, one day before his sixty-fifth birthday.",
    notes:
      "Documented in Aunt Betty Ruth Groff's handwritten Goodwin family record.",
  },
  {
    id: "sp-hautie-goodwin-watkins",
    firstName: "Hautie",
    lastName: "Watkins",
    maidenName: "Goodwin",
    sex: "Female",
    isLiving: false,
    birthYear: 1888,
    birthMonth: 1,
    birthDay: 27,
    birthDateText: "January 27, 1888",
    birthPlace: "Texas, United States",
    birthCountry: "US",
    deathYear: 1953,
    deathMonth: 11,
    deathDay: 8,
    deathDateText: "November 8, 1953",
    deathCountry: "US",
    familySide: "sparks",
    confidence: "verified",
    factVerifications: {
      name: "confirmed",
      birth: "confirmed",
      death: "confirmed",
    },
    story:
      "Fourth child of Andrew Jackson Goodwin and Laura Maranda Clifford, born January 27, 1888, and younger sister of Bessie (Goodwin) Siddle Toon. Married R. L. Watkins and died November 8, 1953.",
    notes:
      "Documented in Aunt Betty Ruth Groff's handwritten Goodwin family record.",
  },
  {
    id: "sp-mamie-goodwin",
    firstName: "Mamie",
    lastName: "Goodwin",
    maidenName: "Goodwin",
    sex: "Female",
    isLiving: false,
    birthYear: 1891,
    birthMonth: 3,
    birthDay: 12,
    birthDateText: "March 12, 1891",
    birthPlace: "Texas, United States",
    birthCountry: "US",
    familySide: "sparks",
    confidence: "verified",
    factVerifications: { name: "confirmed", birth: "confirmed" },
    story:
      "Youngest of the five children of Andrew Jackson Goodwin and Laura Maranda Clifford, born March 12, 1891, and younger sister of Bessie (Goodwin) Siddle Toon.",
    notes:
      "Documented in Aunt Betty Ruth Groff's handwritten Goodwin family record.",
  },

  // ── 7. Walter Sparks's Proven Revolutionary War Patriot Brothers & Brother-in-Law (sparks-revwar GPS proof) ──
  {
    id: "sp-james-sparks-revwar",
    firstName: "James",
    lastName: "Sparks",
    sex: "Male",
    isLiving: false,
    birthYear: 1752,
    birthDateText: "c. 1752",
    birthDateApprox: true,
    birthPlace: "Cranbury, Middlesex County, New Jersey",
    birthCountry: "US",
    birthLat: 40.3118,
    birthLng: -74.5193,
    deathYear: 1834,
    deathMonth: 5,
    deathDay: 25,
    deathDateText: "May 25, 1834",
    deathPlace: "Jackson County, Indiana, United States",
    deathCountry: "US",
    occupation:
      "Revolutionary War Soldier & Pack Horse Supplier (NARA S-32533)",
    familySide: "sparks",
    confidence: "verified",
    factVerifications: {
      name: "confirmed",
      birth: "confirmed",
      death: "confirmed",
    },
    story:
      "Eldest son of Richard Sparks Sr. (SFA #32.1) and elder brother of Walter Sparks; approved DAR Patriot (A107874) and SAR Patriot (P-294523). Served over five years in the Revolutionary War—three years and four months in frontier militia plus nearly two years supplying Fort Pitt and Fort McIntosh with his own pack horses—marching to relieve Fort Laurens under Col. Daniel Brodhead (surviving on roots and roasted hides) and earning Virginia Military Warrant #908 for 200 acres before settling in Kentucky and Jackson County, Indiana.",
    notes:
      "Established via NARA RevWar Pension S-32533 (TSQ #7 pp. 39–45; #167A), DAR #A107874, SAR #P-294523, and May 22, 1780 Yohogania Co. Grand Inquest (Crumrine Vol. II p. 411).",
  },
  {
    id: "sp-benjamin-sparks-revwar",
    firstName: "Benjamin",
    lastName: "Sparks",
    sex: "Male",
    isLiving: false,
    birthYear: 1754,
    birthDateText: "c. 1754",
    birthDateApprox: true,
    birthPlace: "Cranbury, Middlesex County, New Jersey",
    birthCountry: "US",
    birthLat: 40.3118,
    birthLng: -74.5193,
    deathYear: 1801,
    deathDateText: "July–September 1801",
    deathPlace:
      "Elizabeth Township, Allegheny County, Pennsylvania, United States",
    deathCountry: "US",
    occupation: "Revolutionary War Frontier Ranger (Capt. Thomas Moore's Co.)",
    familySide: "sparks",
    confidence: "verified",
    factVerifications: {
      name: "confirmed",
      birth: "confirmed",
      death: "confirmed",
    },
    story:
      "Son of Richard Sparks Sr. (SFA #32.2), elder brother of Walter Sparks, and DAR-recognized Revolutionary War Patriot. Appears on the 1775 Fort Pitt Virginia payroll (Pitts., 1) and served in Capt. Thomas Moore's Company of Westmoreland County Rangers on the Frontiers (1778–1783, including a May 1782 volunteer tour and £3 10s militia pay receipt). Married Rachel Pearce and remained on his father's Allegheny County homestead until his death in 1801.",
    notes:
      "Established via PA Archives 3rd Ser. Vol. 23 pp. 224 & 322, 5th Ser. Vol. 4 p. 456, 6th Ser. Vol. 2 pp. 346–347, Eckenrode p. 411, and TSQ #181/#186C.",
  },
  {
    id: "sp-daniel-sparks-revwar",
    firstName: "Daniel",
    lastName: "Sparks",
    sex: "Male",
    isLiving: false,
    birthYear: 1763,
    birthMonth: 2,
    birthDay: 10,
    birthDateText: "February 10, 1763",
    birthPlace: "Middlesex County, New Jersey",
    birthCountry: "US",
    deathYear: 1820,
    deathDateText: "c. 1820",
    deathDateApprox: true,
    deathPlace: "Clark / Scott County, Indiana, United States",
    deathCountry: "US",
    occupation:
      "Revolutionary War Soldier (George Rogers Clark 1782) · Major, KY Militia",
    familySide: "sparks",
    confidence: "verified",
    factVerifications: { name: "confirmed", birth: "confirmed" },
    story:
      "Youngest son of Richard Sparks Sr. (SFA #32.5) and younger brother of Walter Sparks; migrated to Jefferson County, Kentucky by 1781. Served alongside his brother-in-law Moses Kuykendall on the exact same two Virginia Illinois Papers rolls (I.P. D 111 & D 155): Capt. Aquilla Whitaker's May–June 1782 militia detachment and Gen. George Rogers Clark's autumn 1782 Shawnee expedition. Received a 1788 Virginia land grant on Beargrass Creek signed by Gov. Edmund Randolph and rose to Major of the 32nd Bullitt County Militia.",
    notes:
      "Established via Eckenrode (1912) p. 411 (I.P., D 111 & D 155), VA Land Grants Book 16 p. 809 (May 23, 1788), and TSQ #163B pp. 4150–4152.",
  },
  {
    id: "sp-moses-kuykendall",
    firstName: "Moses",
    lastName: "Kuykendall",
    sex: "Male",
    isLiving: false,
    birthYear: 1750,
    birthDateText: "c. 1748–1756",
    birthDateApprox: true,
    birthPlace: "Virginia / Pennsylvania",
    birthCountry: "US",
    deathYear: 1808,
    deathDateText: "bet. Aug 1807 & June 1808",
    deathPlace: "Jefferson County, Kentucky, United States",
    deathCountry: "US",
    occupation:
      "Revolutionary War Soldier (George Rogers Clark) · Founder of Kuykendall Station",
    familySide: "sparks",
    confidence: "verified",
    factVerifications: { name: "confirmed", death: "confirmed" },
    story:
      "Eldest son of Yohogania County Justice Benjamin Kuykendall and Sarah Ferree; second husband of Elizabeth ('Betsey') Sparks and stepfather who raised Hannah (Ketchum) Griffey. Served in Capt. William Harrod's Company at the Falls of the Ohio (1779–1780) and alongside brother-in-law Daniel Sparks under Capt. Aquilla Whitaker and Gen. George Rogers Clark in 1782 (Virginia Illinois Papers D 111 & D 155). Built Kuykendall Station and 'Kirkindol's Mill' (shown on John Filson's 1784 Map of Kentucky) and guaranteed Hannah Ketchum's 1792 marriage bond to Samuel Griffey.",
    notes:
      "Established via Collins's History of Kentucky Vol. I p. 12, Eckenrode (1912) p. 258 (I.P. D 111 & D 155), Jefferson Co. Deed Book 2 p. 270, and History of the Kuykendall Family (1919) pp. 229–233.",
  },
];

export const SPARKS_PAPERS_PARENT_CHILD: SeedParentChild[] = [
  // Dr. Sherman's brothers -> Ernest & Nancy
  ...(["sp-walter-sparks-young", "sp-melvin-earl-sparks"] as const).flatMap(
    (childId) => [
      {
        parentId: "ernest-melvin-sparks",
        childId,
        confidence: "verified" as const,
      },
      { parentId: "nancy-j-sparks", childId, confidence: "verified" as const },
    ],
  ),

  // Bateman & Catherine's sons
  ...(
    [
      "sp-john-e-sparks",
      "sp-george-augustus-sparks",
      "sp-isaac-w-sparks",
    ] as const
  ).flatMap((childId) => [
    { parentId: "bateman-r-sparks", childId, confidence: "verified" as const },
    {
      parentId: "catherine-habermeir-sparks",
      childId,
      confidence: "verified" as const,
    },
  ]),

  // Bateman & Mary J. Shup's children (Henry Donham + Mary C. "Molly")
  {
    parentId: "sp-mary-j-shup-sparks",
    childId: "henry-donham-sparks",
    confidence: "verified",
  },
  {
    parentId: "bateman-r-sparks",
    childId: "sp-mary-c-molly-sparks",
    confidence: "verified",
  },
  {
    parentId: "sp-mary-j-shup-sparks",
    childId: "sp-mary-c-molly-sparks",
    confidence: "verified",
  },

  // George W. G. Sparks -> Ezra & Catherine Griffey Sparks
  {
    parentId: "ezra-sparks",
    childId: "sp-george-william-griffey-sparks",
    confidence: "verified",
  },
  {
    parentId: "catherine-griffey-sparks",
    childId: "sp-george-william-griffey-sparks",
    confidence: "verified",
  },

  // Billie June's full Wester siblings -> Robert Corbett Wester & Carrie Ethel Siddle
  ...(
    [
      "sp-robert-doyle-wester",
      "sp-betty-ruth-wester-groff",
      "sp-donald-lewis-wester",
    ] as const
  ).flatMap((childId) => [
    {
      parentId: "fs-robert-corbert-wester-g97v-cj6",
      childId,
      confidence: "verified" as const,
    },
    {
      parentId: "fs-carrie-ethel-siddle-k41k-vyr",
      childId,
      confidence: "verified" as const,
    },
  ]),

  // Carrie & Loy Thomas's children
  ...(
    [
      "sp-geneva-loy-thomas-carder",
      "sp-jackie-lynn-thomas",
      "sp-mary-margaret-thomas",
    ] as const
  ).flatMap((childId) => [
    { parentId: "sp-loy-thomas", childId, confidence: "verified" as const },
    {
      parentId: "fs-carrie-ethel-siddle-k41k-vyr",
      childId,
      confidence: "verified" as const,
    },
  ]),

  // Carrie's full Siddle siblings -> Henry Joshua Siddle & Bessie Goodwin
  ...(
    [
      "sp-richard-elmer-siddle",
      "sp-edye-lorene-siddle-eddy",
      "sp-lily-beatrice-siddle-mcbride",
    ] as const
  ).flatMap((childId) => [
    { parentId: "henry-siddle", childId, confidence: "verified" as const },
    {
      parentId: "fs-bessie-goodwin-khwf-h7n",
      childId,
      confidence: "verified" as const,
    },
  ]),

  // Bessie's full Goodwin siblings -> Andrew Jackson Goodwin & Laura Maranda Clifford
  ...(
    [
      "sp-william-franklin-goodwin",
      "sp-richard-edward-goodwin",
      "sp-hautie-goodwin-watkins",
      "sp-mamie-goodwin",
    ] as const
  ).flatMap((childId) => [
    {
      parentId: "fs-andrew-jackson-goodwin-lkpw-9ys",
      childId,
      confidence: "verified" as const,
    },
    {
      parentId: "fs-laura-maranda-clifford-lkpw-sss",
      childId,
      confidence: "verified" as const,
    },
  ]),

  // Richard Sparks Sr.'s 3 newly added RevWar Patriot sons
  {
    parentId: "richard-sparks",
    childId: "sp-james-sparks-revwar",
    confidence: "verified",
  },
  {
    parentId: "richard-sparks",
    childId: "sp-benjamin-sparks-revwar",
    confidence: "verified",
  },
  {
    parentId: "richard-sparks",
    childId: "sp-daniel-sparks-revwar",
    confidence: "verified",
  },
];

export const SPARKS_PAPERS_UNIONS: SeedUnion[] = [
  {
    id: "union-sp-robert-carrie-wester",
    person1Id: "fs-robert-corbert-wester-g97v-cj6",
    person2Id: "fs-carrie-ethel-siddle-k41k-vyr",
    status: "married",
    startYear: 1922,
    startMonth: 6,
    startDay: 3,
    startDateText: "June 3, 1922",
    startPlace: "Delta County, Texas, United States",
    confidence: "verified",
  },
  {
    id: "union-sp-carrie-loy-thomas",
    person1Id: "fs-carrie-ethel-siddle-k41k-vyr",
    person2Id: "sp-loy-thomas",
    status: "married",
    startPlace: "Texas, United States",
    confidence: "verified",
  },
  {
    id: "union-sp-bateman-mary-shup",
    person1Id: "bateman-r-sparks",
    person2Id: "sp-mary-j-shup-sparks",
    status: "married",
    startYear: 1876,
    startMonth: 2,
    startDay: 22,
    startDateText: "February 22, 1876",
    startPlace: "Cumberland County, Illinois, United States",
    confidence: "verified",
  },
  {
    id: "union-sp-betsey-moses-kuykendall",
    person1Id: "elizabeth-sparks-ketchum",
    person2Id: "sp-moses-kuykendall",
    status: "married",
    startPlace: "Pennsylvania / Kentucky, United States",
    confidence: "verified",
  },
];

export const SPARKS_PAPERS_LIFE_EVENTS: SeedLifeEvent[] = [
  {
    id: "ev-sp-walter-oath-1778",
    personId: "walter-sparks",
    eventType: "military",
    title: "Took Revolutionary War Oath of Allegiance (Yohogania County, VA)",
    year: 1778,
    dateText: "May 25, 1778",
    place: "Yohogania County, Virginia (Allegheny County, Pennsylvania)",
    description:
      "Appeared in open court alongside Lt. Elijah Hart and swore the Oath of Allegiance and Fidelity to the Commonwealth of Virginia (Crumrine, Annals of the Carnegie Museum Vol. II, pp. 220–221).",
  },
  {
    id: "ev-sp-walter-militia-1782",
    personId: "walter-sparks",
    eventType: "military",
    title:
      "Drafted — 1st Class, Capt. Joseph Beckett's Co., Westmoreland Co. Militia",
    year: 1782,
    dateText: "August 6, 1782",
    place: "Rostraver Township, Westmoreland County, Pennsylvania",
    description:
      "Drafted in the 1st Class of Capt. Joseph Beckett's Company, 5th Battalion, Westmoreland County Militia (Lt. Col. Theophilus Phillips) and ordered to rendezvous August 8, 1782 (PA Archives 6th Ser., Vol. II, p. 344). Fellow ranger Edward Brant later testified in 1832 that he served as substitute for Walter Sparks.",
  },
  {
    id: "ev-sp-richard-sr-court-1778",
    personId: "richard-sparks",
    eventType: "residence",
    title:
      "Appointed Appraiser of Son-in-Law Samuel Ketchum's Estate & Road Viewer",
    year: 1778,
    dateText: "August 24, 1778 – December 1779",
    place: "Yohogania County, Virginia (Allegheny County, Pennsylvania)",
    description:
      "Served Yohogania County Court during the Revolutionary War as appraiser of Samuel Ketchum's estate (Aug 24 & Oct 26, 1778) and court-appointed road viewer (Apr 27 & Dec 27, 1779).",
  },
  {
    id: "ev-sp-bateman-capture-1862",
    personId: "bateman-r-sparks",
    eventType: "military",
    title:
      "Union Army Enlistment (54th IL Infantry) & Brief Confederate Capture",
    year: 1862,
    dateText: "June 1, 1862 – May 30, 1865",
    place: "Mattoon, Illinois / Little Rock, Arkansas",
    description:
      "Enlisted June 1, 1862 in Co. A, 54th Illinois Infantry under Gen. Sherman. Recalled in Dr. Sherman Sparks's 1975 letter: while loading his musket, a Rebel horseman charged him—Bateman fired and singed the Rebel's shirt, was struck by the flat of the sword, tied up and gagged, and freed hours later when Union Regulars recaptured the ground. Suffered sunstroke in Aug 1862, rejoined 1864, and served alongside brother Isaac H. Sparks until discharged near Little Rock.",
  },
  {
    id: "ev-sp-ernest-nancy-wedding-1898",
    personId: "ernest-melvin-sparks",
    eventType: "marriage",
    title: "Married Nancy Jane Keller in Toledo, Illinois",
    year: 1898,
    dateText: "December 31, 1898",
    place: "Toledo, Cumberland County, Illinois",
    description:
      "Ernest Melvin Sparks and Nancy Jane Keller married on New Year's Eve 1898 in Toledo, Cumberland County, Illinois, as documented on both Leigha's and Randy's Sparks family ancestral charts.",
  },
  {
    id: "ev-sp-sherman-chemistry-medschool",
    personId: "sherman-paul-sparks",
    eventType: "education",
    title:
      "Taught Chemistry for 10 Years & Graduated Medical School in Kirksville, MO",
    year: 1945,
    dateText: "1930s – c. 1945",
    place: "Illinois / Kirksville, Missouri",
    description:
      "Taught chemistry for ten years before entering osteopathic medical school in Kirksville, Missouri—where he also became a Master Mason—before establishing a 50-year medical practice in Rockwall, Texas.",
  },
  {
    id: "ev-sp-sherman-billie-wedding-1946",
    personId: "sherman-paul-sparks",
    eventType: "marriage",
    title: "Married Billie June Wester in Dallas, Texas",
    year: 1946,
    dateText: "February 1946",
    place: "Dallas, Dallas County, Texas",
    description:
      "Dr. Sherman Paul Sparks married Cooper, Texas native Billie June Wester in Dallas in February 1946; they settled in Rockwall and raised sons Randal Paul and Robert Dale Sparks.",
  },
  {
    id: "ev-sp-sherman-rockwall-civic",
    personId: "sherman-paul-sparks",
    eventType: "occupation",
    title:
      "50 Years in Rockwall — Clinic-Hospital, Yellowjackets Physician, Pilot & Civic Founder",
    year: 1954,
    dateText: "1950 – 2001",
    place: "Rockwall, Rockwall County, Texas",
    description:
      "Founded Rockwall Osteopathic Clinic-Hospital; served 30 years as team physician for Rockwall Yellowjackets football, City & County Health Officer, Rockwall ISD PTA President, 1954 Rockwall Centennial Chairman, Rotary President & Goodwill Club Christmas chair, pioneer pilot at Rockwall Municipal Airport, and original Chairman of the Rockwall County Republican Party.",
  },
  {
    id: "ev-sp-carrie-wester-wedding-1922",
    personId: "fs-carrie-ethel-siddle-k41k-vyr",
    eventType: "marriage",
    title: "Married Robert Corbett Wester",
    year: 1922,
    dateText: "June 3, 1922",
    place: "Delta County, Texas",
    description:
      "School teacher Ethel Carrie Siddle married Robert Corbett Wester on June 3, 1922; mother of Robert Doyle, Billie June, Betty Ruth, and infant Donald Lewis Wester.",
  },
];

export const SPARKS_PAPERS_ARTIFACTS: SeedArtifact[] = [
  {
    id: "art-sp-dr-sherman-farewell-2001",
    title:
      "“Farewell to Dr. Sherman” — Guest Column by Jane Bounds (The Rockwall Success, 2001)",
    description:
      "Heartfelt newspaper tribute published upon Dr. Sherman Paul Sparks's death at age 92 after 50 years as Rockwall's family physician, written by 40-year Rockwall Success publisher Jane Bounds.",
    artifactType: "newspaper",
    blobKey: "sp-dr-sherman-farewell-2001",
    mimeType: "image/jpeg",
    year: 2001,
    dateText: "May 2001",
    place: "Rockwall, Rockwall County, Texas",
    repository: "Sparks Family Closet Papers (The Rockwall Success clipping)",
    transcription:
      "Farewell to Dr. Sherman — Guest Column by Jane Bounds: Rockwall pauses in tribute this week to Dr. Sherman Paul Sparks, a family practitioner in this community for 50 years. Death came to him at the age of 92, but to me he was always young at heart with his hearty laugh, inspiring attitude and personality... He was a man for all seasons, a Renaissance man, who taught chemistry for 10 years before entering medical school, displayed musical talents and even boasted to me, 'I can even sew a dress!' ... He served as city and county health officer, president of Rockwall ISD PTA, past chairman of the Rockwall Centennial Association in 1954... For 30 years, Dr. Sherman was a volunteer at the Rockwall County Detention Center and team physician for his beloved Rockwall Yellowjackets football team. He was an avid pilot, a real pioneer at Rockwall Municipal Airport, now Ralph M. Hall Airport... As a member and past president of Rockwall Rotary Club, he chaired the Goodwill Club, whereby Christmas gifts were beautifully wrapped and distributed to persons less fortunate... A special room, filled to capacity from floor to ceiling, was reserved at his hospital for this labor of love... He became a Master Mason 55 years ago in Kirksville, Mo., later transferring his membership to East Trinity Masonic Lodge, locally... We remember his work as a standard-bearer in the Republican Party of Rockwall County, as its original chairman. Those were the days when only eight or nine registered GOP party members voted in the primaries held at his medical offices.",
    analysis:
      "Rich primary community tribute documenting Dr. Sherman's 10-year pre-med chemistry teaching career, Kirksville MO medical school & Masonry, 30 years as Yellowjackets team doctor, 1954 Centennial leadership, Goodwill Club Christmas room, aviation pioneering, and Rockwall GOP founding.",
    personIds: [
      "sherman-paul-sparks",
      "randal-paul-sparks",
      "robert-dale-sparks",
    ],
  },
  {
    id: "art-sp-leigha-ancestral-chart",
    title:
      "Leigha Ann Sparks — Handwritten Two-Page Ancestral Chart (Sparks, Wester, Edwards & Pendley)",
    description:
      "Two-page handwritten family chart tracing Leigha Ann Sparks through both paternal (Sparks, Keller, Wester, Siddle) and maternal (Edwards, Gill/Dearth, Pendley, Greenfield, Lavender) lines.",
    artifactType: "document",
    blobKey: "sp-leigha-ancestral-chart",
    mimeType: "image/jpeg",
    place: "Texas, United States",
    repository: "Sparks Family Closet Papers",
    transcription:
      "Leigha Ann — Father: Randal Paul Sparks; Grandfather: Sherman Paul Sparks (Married Feb, 1946, Dallas, TX) & Billie June Wester (6-15-26 – 4-13-1959, Dallas TX); Great-grandparents: Ernest Melvin Sparks (9-6-1872 Terre Haute Indiana – 6-1948 West of Toledo; Married 12-31-1898 Toledo) & Nancy Jane Keller (12-14-1875 Toledo IL – 9-1974 West of Toledo); Bateman R. Sparks (1840s Vigo Co. IN, Civil War, Farmer) & Katherine Habermeir; Ezra Sparks / Walter Sparks ('Fought 2 battles in PA Regiment') / Richard Sparks. Mother: Linda Ann Edwards (10-29-49); Dora Eugene Edwards (6-26-27 – 7-12-78; 'Lived with Golda's parents before orphanage 4 years old'; married 6-18-47 Ottumwa Iowa Naval Air Base) & Kathryn Ann Pendley (11-25-27); Lena Greenfield Pendley ('died at age 88 with leukemia').",
    analysis:
      "Preserves key family dates (Sherman & Billie Feb 1946 Dallas wedding; Ernest & Nancy Dec 31, 1898 Toledo wedding), Lena's leukemia cause of death at 88, and the crucial childhood detail that Dora Eugene Edwards lived with Golda's parents (Isaac & Julia Gill) until age 4 before entering the Children's Home.",
    personIds: [
      "leigha-sather",
      "randal-paul-sparks",
      "linda-ann-sparks",
      "sherman-paul-sparks",
      "billie-june-wester-sparks",
      "ernest-melvin-sparks",
      "nancy-j-sparks",
      "bateman-r-sparks",
      "ezra-sparks",
      "walter-sparks",
      "richard-sparks",
      "fs-dora-eugene-edwards-gx29-h73",
      "fs-lena-greenfield-kzpb-cyv",
    ],
  },
  {
    id: "art-sp-randy-ancestral-chart",
    title:
      "Randal Paul Sparks — 3-Page Handwritten Ancestral Chart (Sparks, Keller, Wester & Revolutionary War Line)",
    description:
      "Three-page handwritten Sparks ancestral chart documenting Randal Paul Sparks back through Dr. Sherman Sparks, Ernest Melvin Sparks, Bateman R. Sparks, Ezra Sparks, Revolutionary War patriot Walter Sparks, and Richard Sparks Sr.",
    artifactType: "document",
    blobKey: "sp-randy-ancestral-chart",
    mimeType: "image/jpeg",
    place: "Rockwall / Dallas, Texas",
    repository: "Sparks Family Closet Papers",
    transcription:
      "Page 1: Randal Paul Sparks (31 Aug 47, Dallas TX, Physician); Sherman P. Sparks (Jan 1909, Cumberland Co. IL, Physician; brothers: Walter Sparks - died, Melvin Earl - 3 yr, died) & Billie June Wester (June 15, 1926, Delta Co./Cooper TX – April 13, 1959, Dallas TX; married Feb 1946 Dallas Co.); Ernest Melvin Sparks (Sept 6, 1872 Terre Haute Ind – June 1948 West of Toledo; m. Dec 31, 1898 Toledo) & Nancy Jane Keller (Dec 14, 1875 – Sept 1974); Bob (Robert Wester) 'Daddy Bob' (Cooper TX) & Carrie Toon. Page 2: Bateman R. Sparks (1840s Vigo Co. IN, Civil War, Farmer) & Katherine Habermeir (3 sons: John Sparks, Augustus 'Pharmacist', Ernest; 1/2 brother Henry Sparks, Molly); Ezra Sparks. Page 3: Walter Sparks (American Revolution — 'fought in 2 Battles in Pennsylvania Regiment') -> Richard Sparks.",
    analysis:
      "Identifies Sherman's two brothers who died young (Walter & 3-year-old Melvin Earl), confirms George Augustus Sparks's occupation as a pharmacist, records Robert Wester's family nickname 'Daddy Bob', and reflects family memory of Walter Sparks's Revolutionary War service.",
    personIds: [
      "randal-paul-sparks",
      "sherman-paul-sparks",
      "billie-june-wester-sparks",
      "ernest-melvin-sparks",
      "nancy-j-sparks",
      "bateman-r-sparks",
      "catherine-habermeir-sparks",
      "ezra-sparks",
      "walter-sparks",
      "richard-sparks",
      "sp-walter-sparks-young",
      "sp-melvin-earl-sparks",
      "sp-george-augustus-sparks",
    ],
  },
  {
    id: "art-sp-jackie-sparks-lineage-note",
    title:
      "Jackie Sparks — Direct 8-Generation Sparks Lineage Note (Walter 1760 to Davis E.)",
    description:
      "Handwritten direct paternal Sparks lineage note on 'Jackie Sparks' personalized stationery tracing eight generations from Walter Sparks (1760) through Ezra, Bateman (1841), Ernest M., Sherman, Randy, William, and Davis E.",
    artifactType: "document",
    blobKey: "sp-jackie-sparks-lineage-note",
    mimeType: "image/jpeg",
    place: "Texas, United States",
    repository: "Sparks Family Closet Papers",
    transcription:
      "Jackie Sparks stationery: Walter - 1760 (4 Greats) -> Ezra (3) -> Bateman 1841 (2) -> Ernest M (1) -> Sherman (Gr) -> Randy -> William -> Davis E.",
    personIds: [
      "walter-sparks",
      "ezra-sparks",
      "bateman-r-sparks",
      "ernest-melvin-sparks",
      "sherman-paul-sparks",
      "randal-paul-sparks",
      "william-ernest-sparks",
    ],
  },
  {
    id: "art-sp-betty-wester-goodwin-chart",
    title:
      "Aunt Betty Ruth (Wester) Groff — Goodwin–Siddle–Wester Lineage Chart & Letter to Linda Sparks",
    description:
      "Handwritten descendant diagram ('A Chart to help you to go by') and warm cover letter signed 'My love, Betty' sent by Billie June Wester's sister Betty Ruth (Wester) Groff to Linda Sparks.",
    artifactType: "letter",
    blobKey: "sp-betty-wester-goodwin-chart",
    mimeType: "image/jpeg",
    place: "Texas, United States",
    repository: "Sparks Family Closet Papers",
    transcription:
      "Chart: Andrew Jackson Goodwin | Laura Maranda -> (1) William m. Jessie Morrill (Mary Blanche, Thelma, Thaddis Fae); (2) Richard Edward; (3) Bessie m. Henry J. Siddle -> 4 children: Ethel Carrie (m. 1st Robert Wester -> Robert Doyle, Billie June, Betty Ruth, Donald Lewis; m. 2nd Loy Thomas -> Geneva Loy, Jackie Lynn, Mary Margaret), Richard Elmer, Edye Lorene, Lily Beatrice; Bessie 2nd Husband W. M. Toon (5 children); (4) Hautie; (5) Mamie. Letter: 'Dear Linda, The Wester part of this will have to wait. Don't know much about them. So when the weather cools off I will go down to Cooper & see what I can find out. All is well here. Hot & Hotter. Give Randy a hug. Am cooking supper so I must go. My love, Betty.'",
    personIds: [
      "sp-betty-ruth-wester-groff",
      "linda-ann-sparks",
      "fs-andrew-jackson-goodwin-lkpw-9ys",
      "fs-laura-maranda-clifford-lkpw-sss",
      "fs-bessie-goodwin-khwf-h7n",
      "henry-siddle",
      "fs-carrie-ethel-siddle-k41k-vyr",
      "fs-robert-corbert-wester-g97v-cj6",
      "billie-june-wester-sparks",
    ],
  },
  {
    id: "art-sp-betty-goodwin-siddle-notes",
    title:
      "Aunt Betty Ruth Groff — Complete 4-Page Goodwin, Siddle, Wester, Thomas & Toon Vital Dates Record",
    description:
      "Four-page handwritten vital register compiled by Betty Ruth (Wester) Groff recording exact birth, marriage, death, and burial dates across five generations from Andrew Jackson Goodwin (b. 1850) through Billie June Wester's siblings and cousins.",
    artifactType: "document",
    blobKey: "sp-betty-goodwin-siddle-notes",
    mimeType: "image/jpeg",
    place: "Texas, United States",
    repository: "Sparks Family Closet Papers",
    transcription:
      "Andrew Jackson Goodwin (4/20/1850 – 1/20/1920) m. Laura Maranda (8/26/1854 – 10/15/1898), 5 children: (1) William Franklin 'Willie' (4/19/1878 Texarkana AR – 4/10/1937); (2) Richard Edward (9/9/1880 – 9/8/1945); (3) Bessie (3/25/1883 or 4/24/1883 – 1971) m. 1st Henry J. Siddle (11/8/1879 – 2/18/1909; brother Virgil & wife Mary) -> Ethel Carrie (6/8/1900 Delta Co. – 12/21/1972, bur. 12/23/1972 Masonic Cem., Pilot Point TX; School Teacher; Baptist; m. 6/3/1922 Robert Wester d. 8/18/1957 -> Robert Doyle 8/5/1923–3/13/1979, Billie June 6/15/1926–4/13/1959, Betty Ruth 10/18/1929 m. Marion Allen Groff Jr., Donald Lewis 8/4/1931–5/2/1932; m. 2nd Loy Thomas -> Geneva Loy 7/4/1937 m. Jay Bruce Carder 12/31/1953, Jackie Lynn 4/29/1939–8/24/1940, Mary Margaret 8/31/1941), Richard Elmer (12/1/1901–1/9/1961), Edye Lorene (8/25/1904 m. Oscar Eddy), Lily Beatrice (5/4/1907 m. Horace McBride); Bessie m. 2nd 5/10/1910 William M. Toon (b. 3/27/1879 Scottsboro AL) -> Irene Christene, Weldon Mavin, Myrtle Mozelle, Gladys Faye, Hazel Bill; (4) Hautie (1/27/1888–11/8/1953 m. R. L. Watkins); (5) Mamie (3/12/1891).",
    analysis:
      "Confirms Henry Joshua Siddle's exact dates (Nov 8, 1879 – Feb 18, 1909), Carrie & Robert Wester's June 3, 1922 wedding, Carrie's profession as a school teacher & Pilot Point Masonic Cemetery burial, and every sibling/half-sibling across the Goodwin, Siddle, Wester, Thomas, and Toon lines.",
    personIds: [
      "fs-andrew-jackson-goodwin-lkpw-9ys",
      "fs-laura-maranda-clifford-lkpw-sss",
      "fs-bessie-goodwin-khwf-h7n",
      "henry-siddle",
      "fs-carrie-ethel-siddle-k41k-vyr",
      "fs-robert-corbert-wester-g97v-cj6",
      "billie-june-wester-sparks",
      "fs-william-macklin-toon-kg3w-c4s",
      "sp-betty-ruth-wester-groff",
      "sp-robert-doyle-wester",
      "sp-donald-lewis-wester",
      "sp-loy-thomas",
      "sp-richard-elmer-siddle",
      "sp-william-franklin-goodwin",
    ],
  },
  {
    id: "art-sp-tsq140-bateman-sparks",
    title:
      "The Sparks Quarterly #140 (Dec. 1987, pp. 3151–3154) — Dr. Sherman’s Highlighted Feature on Bateman R. Sparks, Catherine Habermeir & Sons",
    description:
      "Dr. Sherman Paul Sparks's own annotated copy (orange highlighter on Bateman R. Sparks and Dr. Sherman P. Sparks) of The Sparks Quarterly Whole No. 140, featuring Dr. Sherman's April 3, 1975 Civil War letter, Catherine E. Habermeir's portrait, the studio portrait of John, Ernest & George Sparks, and Bateman's 1898 pension family questionnaire.",
    artifactType: "document",
    blobKey: "sp-tsq140-bateman-sparks",
    mimeType: "image/jpeg",
    year: 1987,
    dateText: "December 1987",
    place: "Ann Arbor, Michigan / Rockwall, Texas",
    repository:
      "Sparks Family Closet Papers (The Sparks Quarterly, Whole No. 140, pp. 3151–3154)",
    transcription:
      "Bateman R. Sparks, son of Ezra and Catherine (Griffey) Sparks, b. April 10, 1841, Vigo Co., IN; enrolled June 1, 1862, Co. A, 54th Regt. Illinois Volunteer Infantry (5'7½\", light complexion, brown hair, blue eyes); discharged near Little Rock, AR May 30, 1865. Dr. Sherman P. Sparks's April 3, 1975 letter: 'Bateman Sparks was in the Civil War and was under General Sherman [for whom Dr. Sparks was named]; he was captured by the South for a few hours. Just before his capture and while loading his musket, before he could get the ball loaded, a Rebel on horseback charged him and he fired burning off the Rebel's shirt but was struck on the head by the flat side of the sword by the Rebel. He was caught, tied up and gaged, but in a few hours the Regulars came back and recaptured the territory my grandfather was tied up in and he was freed.' July 5, 1898 Bureau of Pensions questionnaire: married Catherine E. Habermeir July 1, 1866 (Vigo Co., IN), divorced Nov. 22, 1876; children John E. (May 19, 1867), twins Isaac W. (d. Jul 26, 1870) & George A. (Mar 17, 1870), and Ernest M. (Sept 3, 1872). Dr. Sherman noted Catherine's father disliked Bateman and took her away; she later married a Mr. Hartley (daughter Anna Hartley). Bateman married Mary J. Shup Feb 22, 1876 (children Henry D., Aug 4, 1879 & Mary C., Dec 14, 1882) and died April 29, 1918 at Kankakee State Hospital.",
    personIds: [
      "bateman-r-sparks",
      "catherine-habermeir-sparks",
      "ernest-melvin-sparks",
      "sherman-paul-sparks",
      "sp-john-e-sparks",
      "sp-george-augustus-sparks",
      "sp-isaac-w-sparks",
      "sp-mary-j-shup-sparks",
      "henry-donham-sparks",
      "sp-mary-c-molly-sparks",
    ],
  },
  {
    id: "art-sp-tsq140-isaac-sparks-pension",
    title:
      "The Sparks Quarterly #140 (pp. 3155, 3169–3170) — Isaac H. Sparks Portrait & Civil War Pension Abstract (Inv. Cert. 802,909)",
    description:
      "Three-page spread combining Dr. Sherman Sparks's family portrait of great-uncle Isaac H. Sparks (1844–1917) with wife Nancy Jane (Scott) and daughter Cora alongside the complete NARA Civil War pension abstract for Co. A, 54th Illinois Infantry.",
    artifactType: "military",
    blobKey: "sp-tsq140-isaac-sparks-pension",
    mimeType: "image/jpeg",
    year: 1987,
    dateText: "December 1987 (abstracting 1889–1917 NARA pension)",
    place: "Toledo, Cumberland County, Illinois / Pine Bluff, Arkansas",
    repository:
      "Sparks Family Closet Papers (The Sparks Quarterly, Whole No. 140, pp. 3155, 3169–3170)",
    transcription:
      "Isaac H. Sparks, son of Ezra and Catherine (Griffey) Sparks, b. June 14, 1844, Vigo Co., IN; enrolled March 4, 1865 in Co. A, 54th Illinois Infantry alongside brother Bateman Sparks (5'11\", dark complexion, brown hair, grey eyes); discharged Oct 15, 1865 at Little Rock, AR. Contracted chronic illness from stagnant slough water near Pine Bluff, AR in July 1865. Married (1) Nancy Jane Scott March 28, 1869 (six children, only Cora E., b. 1870, surviving childhood), (2) Barbara Grisamore, (3) Elizabeth Dressler; died Oct 7, 1917.",
    personIds: [
      "isaac-h-sparks",
      "bateman-r-sparks",
      "ezra-sparks",
      "catherine-griffey-sparks",
    ],
  },
  {
    id: "art-sp-tsq140-george-john-sparks-pensions",
    title:
      "The Sparks Quarterly #140 (pp. 3165–3168) — George W. G. Sparks & John Ezra Sparks Civil War Pension Abstracts",
    description:
      "Four-page NARA Civil War pension compilation covering Ezra & Catherine's eldest son George William Griffey Sparks (11th Indiana Veteran Infantry, Wid. Cert. 281,000) and grandson John Ezra Sparks (6th Indiana Cavalry, alias John Davis)—preserving Sarah Sparks's 1890 sworn testimony that Catherine (Griffey) Sparks died of cancer.",
    artifactType: "military",
    blobKey: "sp-tsq140-george-john-sparks-pensions",
    mimeType: "image/jpeg",
    year: 1987,
    dateText: "December 1987 (abstracting 1887–1916 NARA pensions)",
    place: "Vigo County, Indiana / Henderson County, Kentucky",
    repository:
      "Sparks Family Closet Papers (The Sparks Quarterly, Whole No. 140, pp. 3165–3168)",
    transcription:
      "George William Griffey Sparks (b. ca. 1820, Jefferson Co., KY – d. Apr 25, 1880), son of Ezra & Catherine (Griffey) Sparks; m. Sarah Hodges Apr 7, 1842, Vigo Co., IN; served Co. C, 11th Regt. Indiana Veteran Infantry (Mar–Jul 1865). Widow Sarah Sparks's April 19, 1890 deposition states all of his family were healthy and 'His mother [Catherine Griffey Sparks] had died from a cancer.' Also includes son John Ezra Sparks (b. Mar 19, 1844, Louisville, KY; drummer, Co. B, 6th Indiana Cavalry; captured at Richmond KY Aug 1862; later lived in Henderson Co., KY under alias John Davis).",
    personIds: [
      "sp-george-william-griffey-sparks",
      "ezra-sparks",
      "catherine-griffey-sparks",
      "walter-sparks",
    ],
  },
  {
    id: "art-sp-tsq140-walter-jr-griffey-proof",
    title:
      "The Sparks Quarterly #140 (pp. 3157–3158) — Walter Sparks Jr. & 1846 Jefferson County Proof of Samuel Griffey",
    description:
      "Two-page excerpt from The Sparks Quarterly #140 documenting Walter Sparks Jr.'s Kentucky migrations (1826–1877) and citing Jefferson County Marriage Bond Book 4, p. 111 (July 22, 1846), proving Samuel Griffey was still alive in 1846 raising his orphaned granddaughter Louisa Antle.",
    artifactType: "document",
    blobKey: "sp-tsq140-walter-jr-griffey-proof",
    mimeType: "image/jpeg",
    year: 1987,
    dateText: "December 1987 (citing 1846–1877 KY records)",
    place: "Jefferson, Spencer & Muhlenberg Counties, Kentucky",
    repository:
      "Sparks Family Closet Papers (The Sparks Quarterly, Whole No. 140, pp. 3157–3158)",
    transcription:
      "Alexander K. Sparks (son of Walter Sparks Jr. & Nancy King) married Louisa Antle in Jefferson Co., KY (bond dated July 22, 1846, Book 4, p. 111): Louisa had no living parents and had 'been raised by her grandfather, Samuel Griffy who consents [to her marriage] in person.' Louisa was daughter of William & Sally (Griffey) Antle (married 1824, Sally being sister of Catherine Griffey, wife of Ezra Sparks).",
    analysis:
      "Resolves Samuel Griffey's lifespan cleanly—proving he was still alive and giving marriage consent in person in Jefferson County, Kentucky on July 22, 1846.",
    personIds: [
      "samuel-griffey",
      "catherine-griffey-sparks",
      "walter-sparks",
      "ezra-sparks",
    ],
  },
];

export const SPARKS_PAPERS_SOURCES: SeedSource[] = [
  {
    id: "src-sp-dr-sherman-rockwall-2001",
    personId: "sherman-paul-sparks",
    title:
      "The Rockwall Success (May 2001) — 'Farewell to Dr. Sherman' by Jane Bounds",
    repository: "Sparks Family Closet Papers",
    citation:
      "Guest column by 40-year Rockwall Success publisher Jane Bounds documenting Dr. Sherman Paul Sparks's 50-year Rockwall practice, 10 years teaching chemistry, Kirksville medical school & Masonry, 30 years as Yellowjackets team doctor, 1954 Centennial chairmanship, Goodwill Club, aviation pioneering, and Rockwall GOP founding.",
  },
  {
    id: "src-sp-betty-groff-packet",
    personId: "fs-carrie-ethel-siddle-k41k-vyr",
    title:
      "Handwritten Goodwin, Siddle, Wester, Thomas & Toon Family Packet by Betty Ruth (Wester) Groff",
    repository: "Sparks Family Closet Papers",
    citation:
      "Six-page handwritten family chart, cover letter ('My love, Betty'), and vital register sent to Linda Sparks confirming Andrew Jackson Goodwin (1850–1920), Laura Maranda Clifford (1854–1898), Henry Joshua Siddle (1879–1909), Carrie & Robert Wester's June 3, 1922 wedding, and all siblings.",
  },
  {
    id: "src-sp-tsq140-1987",
    personId: "bateman-r-sparks",
    title:
      "The Sparks Quarterly, Whole No. 140 (December 1987, pp. 3151–3172) — Walter Sparks (ca. 1760–ca. 1827)",
    repository:
      "Sparks Family Association / Dr. Sherman P. Sparks Personal Copy",
    citation:
      "Annotated copy owned by Dr. Sherman P. Sparks quoting his April 3, 1975 Civil War letter on Bateman R. Sparks, Bateman's July 5, 1898 Bureau of Pensions questionnaire, Civil War pension abstracts for George W. G. Sparks (Wid. Cert. 281,000) & Isaac H. Sparks (Inv. Cert. 802,909), and Jefferson Co. Book 4 p. 111 (Samuel Griffey alive 1846).",
  },
  {
    id: "src-sp-walter-revwar-verified",
    personId: "walter-sparks",
    title:
      "Yohogania Co., VA Court Minutes (1778), PA Archives 6th Ser. Vol. II p. 344 (1782) & Edward Brant 1832 Pension",
    repository:
      "Annals of the Carnegie Museum Vol. II / Pennsylvania Archives / Indiana DAR Roster Vol. II",
    citation:
      "May 25, 1778 Yohogania Oath of Allegiance (pp. 220–221); Aug 6, 1782 1st Class, Capt. Joseph Beckett's Co., 5th Bn., Westmoreland Co. Militia (p. 344 — correcting earlier Capt. John Wall attribution); Edward Brant 1832 substitute oath (p. 19); NSSAR Patriot Ancestor (Dr. Sherman P. Sparks membership, TSQ #103/108 p. 2172).",
  },
];
