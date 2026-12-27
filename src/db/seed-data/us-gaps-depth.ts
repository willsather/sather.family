import type { NewPersonRow } from "../schema";
import type { SeedArtifact, SeedSource } from "./artifacts";
import type { SeedParentChild, SeedUnion } from "./relations";

const sparks = { isLiving: false, familySide: "sparks" } as const;
const fsImg = (ark: string) =>
  `https://www.familysearch.org/ark:/61903/3:1:${ark}`;

export const US_GAPS_PEOPLE: NewPersonRow[] = [
  // henry joshua siddle's established texas -> mississippi -> north carolina lineage (gen 6-8)
  {
    ...sparks,
    id: "joshua-hudson-siddle",
    firstName: "Joshua",
    middleName: "Hudson",
    lastName: "Siddall",
    nickname: "Josh",
    sex: "Male",
    birthYear: 1855,
    birthMonth: 8,
    birthDateText: "August 1855",
    birthPlace: "Tippah County, Mississippi",
    birthCountry: "US",
    birthLat: 34.77,
    birthLng: -88.91,
    occupation: "Farmer",
    confidence: "verified",
    story:
      "Born August 1855 near Ruckersville in Tippah County, Mississippi to Joshua Siddall Jr. and Margaret M. Wilhite, growing up next door to his grandfather Joshua Sr. Joining the post-Reconstruction migration west to the blackland prairies of Northeast Texas, he married Melissa (provisionally Braddock) around 1876 and settled in Lamar County. By 1900, three consecutive households in Precinct 2 held Josh and Melissa alongside their farming sons J. D. and newlywed Henry Joshua Siddle.",
  },
  {
    ...sparks,
    id: "melissa-braddock-siddle",
    firstName: "Melissa",
    lastName: "Siddall",
    maidenName: "Braddock",
    sex: "Female",
    birthYear: 1853,
    birthMonth: 2,
    birthDateText: "February 1853",
    birthPlace: "Mississippi",
    birthCountry: "US",
    confidence: "verified",
    story:
      "Born February 1853 in Mississippi to parents from South Carolina and Tennessee, Melissa married fellow Mississippian Joshua Hudson Siddall around 1876 and journeyed with him to Lamar County, Texas. Across the 1880 and 1900 censuses in Precinct 2, she ran a bustling farm household as the mother of eight children—six surviving in 1900, including sons J. D., Henry Joshua, and William Holmes Siddle, whose 1968 Texas death record preserves her Braddock surname.",
    notes:
      "Maiden name Braddock is provisional via son William Holmes Siddle's 1968 Texas death certificate (which wrote 'Rebecca Barddock', conflating Melissa's given name with her mother's).",
  },
  {
    ...sparks,
    id: "joshua-siddall-jr",
    firstName: "Joshua",
    lastName: "Siddall",
    nickname: "Joshua Jr.",
    sex: "Male",
    birthYear: 1827,
    birthDateText: "c. 1826–1828",
    birthDateApprox: true,
    birthPlace: "Tennessee / Alabama",
    birthCountry: "US",
    occupation: "Farmer",
    confidence: "verified",
    story:
      "Born around 1826–1828 in Tennessee or northern Alabama to Tippah County pioneer Joshua Hudson Siddall Sr. and Nancy, Joshua Jr. came of age on the freshly settled Chickasaw Cession frontier of north Mississippi. He married Margaret M. Wilhite, co-administered George Wilhite's Tippah County estate in 1858, and farmed in Ruckersville right beside his father in 1860 (Dwellings 334 and 335). Remaining in Tippah County through the Civil War and 1870, he raised sons John and Joshua Hudson Siddall.",
    notes:
      "Birthplace varies between Tennessee (1860 census; sons' 1900 census reports) and Alabama (1870 census).",
  },
  {
    ...sparks,
    id: "margaret-wilhite-siddall",
    firstName: "Margaret",
    middleName: "M.",
    lastName: "Siddall",
    maidenName: "Wilhite",
    sex: "Female",
    birthYear: 1832,
    birthDateText: "c. 1830–1834",
    birthDateApprox: true,
    birthPlace: "Tennessee",
    birthCountry: "US",
    confidence: "verified",
    story:
      "Born in Tennessee around 1830–1834, Margaret married farmer Joshua Siddall Jr. and settled in the crossroads village of Ruckersville in Tippah County, Mississippi, where they raised sons John and Joshua Hudson Siddall. Tippah County probate records from January 1861 name Joshua and Margaret among the heirs of George Wilhite, and by the 1870 census Margaret welcomed 77-year-old North Carolina native Nancy Wilhite into her household.",
    notes:
      "Maiden name Wilhite is provisional, supported by 77-year-old Nancy Wilhite (b. North Carolina) living in her 1870 Tippah County household.",
  },
  {
    ...sparks,
    id: "joshua-siddall-sr",
    firstName: "Joshua",
    middleName: "Hudson",
    lastName: "Siddall",
    nickname: "Joshua Sr.",
    sex: "Male",
    birthYear: 1792,
    birthDateText: "c. 1792",
    birthDateApprox: true,
    birthPlace: "North Carolina",
    birthCountry: "US",
    confidence: "verified",
    story:
      "Born around 1792 in North Carolina, Joshua Hudson Siddall Sr. pushed west through Tennessee and Alabama to become one of the earliest American pioneers of Tippah County, Mississippi. In 1836 he was one of three landowners who sold tracts to establish the new county seat of Ripley—contributing 18 acres in Section 14, remembered today by Siddall Street on the eastern edge of Ripley's Historic District. He and his wife Nancy later farmed at Ruckersville right next to their son Joshua Jr. in 1860.",
  },
  {
    ...sparks,
    id: "nancy-siddall",
    firstName: "Nancy",
    lastName: "Siddall",
    sex: "Female",
    birthYear: 1808,
    birthDateText: "c. 1807–1810",
    birthDateApprox: true,
    birthPlace: "Virginia",
    birthCountry: "US",
    confidence: "verified",
    story:
      "Born in Virginia around 1807–1810, Nancy married North Carolina native Joshua Hudson Siddall Sr. and shared in the rugged pioneer founding of Tippah County, Mississippi during the 1830s, signing county land deeds by her mark alongside him in 1841. She raised their family—including son Joshua Siddall Jr.—near Ripley and Ruckersville, and remained in Tippah County next door to Joshua Jr. as a widow on the 1870 census.",
  },

  // lula elizabeth armstrong's parents (provisional via 1944 texas death certificate #22452)
  {
    ...sparks,
    id: "john-armstrong-nc",
    firstName: "John",
    lastName: "Armstrong",
    sex: "Male",
    birthPlace: "North Carolina",
    birthCountry: "US",
    confidence: "probable",
    story:
      "A North Carolina native who moved south to Louisiana during the mid-nineteenth century, John Armstrong married Louisiana-born Elizabeth Goldsmith. Together they welcomed daughter Lula Elizabeth Armstrong in Louisiana on October 21, 1867—the family memory of John's North Carolina roots enduring through Lula's 1910 and 1930 Texas censuses and her May 1944 Delta County death certificate.",
    notes:
      "Provisional: named on daughter Lula Elizabeth (Armstrong) Wester's 1944 Texas death certificate #22452 (b. North Carolina), matching Lula's 1910 and 1930 census reports. No 1870/1880 census confirmed yet.",
  },
  {
    ...sparks,
    id: "elizabeth-goldsmith-armstrong",
    firstName: "Elizabeth",
    lastName: "Armstrong",
    maidenName: "Goldsmith",
    sex: "Female",
    birthPlace: "Louisiana",
    birthCountry: "US",
    confidence: "probable",
    story:
      "Born into the Goldsmith family of Louisiana, Elizabeth married North Carolina native John Armstrong and gave birth to their daughter Lula Elizabeth Armstrong in Louisiana on October 21, 1867. Her name and Louisiana heritage were preserved decades later in Cooper, Delta County, Texas on Lula's 1930 census return and 1944 Texas death certificate.",
    notes:
      "Provisional: named on daughter Lula Elizabeth (Armstrong) Wester's 1944 Texas death certificate #22452 (b. Louisiana), matching Lula's 1930 census report. No 1870/1880 census confirmed yet.",
  },
];

export const US_GAPS_PARENT_CHILD: SeedParentChild[] = [
  {
    parentId: "joshua-hudson-siddle",
    childId: "henry-siddle",
    confidence: "verified",
  },
  {
    parentId: "melissa-braddock-siddle",
    childId: "henry-siddle",
    confidence: "verified",
  },
  {
    parentId: "joshua-siddall-jr",
    childId: "joshua-hudson-siddle",
    confidence: "verified",
  },
  {
    parentId: "margaret-wilhite-siddall",
    childId: "joshua-hudson-siddle",
    confidence: "verified",
  },
  {
    parentId: "joshua-siddall-sr",
    childId: "joshua-siddall-jr",
    confidence: "verified",
  },
  {
    parentId: "nancy-siddall",
    childId: "joshua-siddall-jr",
    confidence: "verified",
  },
  {
    parentId: "john-armstrong-nc",
    childId: "fs-lula-elizabeth-armstrong-l6m6-47h",
    confidence: "probable",
  },
  {
    parentId: "elizabeth-goldsmith-armstrong",
    childId: "fs-lula-elizabeth-armstrong-l6m6-47h",
    confidence: "probable",
  },
];

export const US_GAPS_UNIONS: SeedUnion[] = [
  {
    id: "union-henry-bessie-siddle",
    person1Id: "henry-siddle",
    person2Id: "fs-bessie-goodwin-khwf-h7n",
    status: "married",
    startYear: 1899,
    startDateText: "c. 1899 (index: July 6, 1899)",
    startPlace: "Texas",
    confidence: "verified",
    notes:
      "1900 Lamar County census records them married 1 year; Texas marriage index 1:1:QK8B-7XLG gives July 6, 1899 (scan restricted).",
  },
  {
    id: "union-joshua-melissa-siddle",
    person1Id: "joshua-hudson-siddle",
    person2Id: "melissa-braddock-siddle",
    status: "married",
    startYear: 1876,
    startDateText: "c. 1876",
    confidence: "verified",
  },
  {
    id: "union-joshua-margaret-siddall",
    person1Id: "joshua-siddall-jr",
    person2Id: "margaret-wilhite-siddall",
    status: "married",
    confidence: "verified",
  },
  {
    id: "union-joshua-nancy-siddall-sr",
    person1Id: "joshua-siddall-sr",
    person2Id: "nancy-siddall",
    status: "married",
    confidence: "verified",
  },
  {
    id: "union-john-elizabeth-armstrong",
    person1Id: "john-armstrong-nc",
    person2Id: "elizabeth-goldsmith-armstrong",
    status: "married",
    confidence: "probable",
  },
];

export const US_GAPS_ARTIFACTS: SeedArtifact[] = [
  {
    id: "art-review-rose-panichi-birth-1904",
    title: "Rose Maracchini — 1904 Minnesota birth certificate index",
    description:
      "MNHS Birth Record 1904-25037 resolves Rose (Maracchini) Panichi's birth date as August 28, 1904 in St. Louis County, mother's maiden name Neirotti.",
    artifactType: "birth_record",
    mimeType: "text/plain",
    year: 1904,
    dateText: "August 28, 1904",
    place: "St. Louis County, Minnesota",
    repository: "Minnesota Historical Society, Birth Certificate 1904-25037",
    analysis:
      "Established: resolves the earlier 1904 vs. 1905 conflict (superseding 1905 on the 1938 Rex passenger manifest and SSDI). Alongside St. Louis County birth records for Mary (1902-23545), Pierena (1907-24002), and Elvira Angela (1909-25070).",
    sourceUrl:
      "https://www.mnhs.org/search/people/record?uuid=5cf37026-9f07-4abf-8fa3-a63aa31bce5e&record_type=birth-records",
    personIds: [
      "rose-panichi",
      "fs-giuseppe-maracchini-gz8f-2n8",
      "fs-clara-neirotti-gz8f-flr",
    ],
  },
  {
    id: "art-review-maracchini-neirotti-marriage-1901",
    title:
      "Joseph Maracchini and Clara Neirotti — 1901 St. Louis County marriage",
    description:
      "Minnesota Official Marriage System Certificate R-089 records the marriage of Joseph Marahini and Clara Nirotti on January 11, 1901, eight months after Clara's May 1900 arrival.",
    artifactType: "marriage_record",
    mimeType: "text/plain",
    year: 1901,
    dateText: "January 11, 1901",
    place: "St. Louis County, Minnesota",
    repository:
      "Minnesota Official Marriage System (MOMS), St. Louis County Cert. R-089",
    analysis:
      "Established marriage date closing the arrival-to-marriage gap between 15-year-old Clara Neirotti's May 6, 1900 La Champagne landing and daughter Mary's August 1902 St. Louis County birth. Order the original certificate to inspect witnesses and stated parents.",
    sourceUrl: "https://moms.mn.gov/",
    personIds: [
      "fs-giuseppe-maracchini-gz8f-2n8",
      "fs-clara-neirotti-gz8f-flr",
    ],
  },
  {
    id: "art-review-neirotti-hibbing-vital-network",
    title:
      "Neirotti & Bretto family — Hibbing MNHS deaths & 1918 Alien Registrations",
    description:
      "MNHS death certificates and IRRC 1918 Alien Registrations document Giuseppe & Maria (Bretto) Neirotti and sisters Aurelia Scipioni (m.m.n. BRETTO) and Teresa Romani (m.m.n. CORNEGLIO).",
    artifactType: "death_record",
    mimeType: "text/plain",
    year: 1931,
    dateText: "1918–1988",
    place: "Hibbing, St. Louis County, Minnesota",
    repository:
      "MNHS Death Certs 1929-MN-013822, 1931-MN-013341, 1960-MN-016635, 1988-MN-008613; IRRC Roll 348 Frames 0033 & 0035",
    analysis:
      "Establishes Hibbing vital dates for Giuseppe (d. Jan 20, 1929) and Maria (d. Apr 19, 1931) and provides independent U.S. corroboration of both Bretto (Aurelia's 1960 death) and grandmother Maria Carneglia (Teresa's 1988 death listing m.m.n. CORNEGLIO).",
    sourceUrl: "https://www.ironrangeresearchcenter.org/details/0/150091",
    personIds: [
      "fs-clara-neirotti-gz8f-flr",
      "fs-giuseppe-neirotti-g4ng-cqp",
      "fs-maria-bretto-g4ng-hs7",
      "fs-maria-carneglia-gsh3-qf1",
    ],
  },
  {
    id: "art-review-rutar-deleski-moms-mnhs",
    title:
      "Rutar & Delesky — St. Louis County marriage, deaths & 1918 Alien Registration",
    description:
      "MOMS Cert. 210-158 records Tony Rutar × Wanda Rutchasky on November 19, 1931; MNHS & IRRC trace parents Mike (d. Nov 14, 1942; 1918 Alien Reg Cusson) and Michalena (Lasota) Deleski (d. Feb 4, 1947).",
    artifactType: "marriage_record",
    mimeType: "text/plain",
    year: 1931,
    dateText: "1918–1947",
    place: "St. Louis County, Minnesota",
    repository:
      "MOMS Cert. 210-158; MNHS Deaths 1942-MN-013559 & 1947-MN-014908; IRRC Roll 331 Frame 0574",
    analysis:
      "Establishes Tony & Wanda's marriage date, Mike & Michalena's St. Louis County death dates, and mother's maiden name LASOTA across three children (Wanda, Zigmond, Helen). Pull Mike's 1918 Alien Registration (Roll 331 Frame 0574) and Zigmond's WWI Questionnaire (WW1Q-11241781, with photo) to pinpoint their Polish parish.",
    sourceUrl: "https://www.ironrangeresearchcenter.org/details/0/150794",
    personIds: [
      "anthony-rutar",
      "wanda-deleski-rutar",
      "fs-michael-dalesky-gss8-n2z",
      "fs-magadaline-desota-gss8-fj2",
    ],
  },
  {
    id: "art-review-panichi-lagascogne-1909",
    title: "Alipio Panichi — 1909 S.S. La Gascogne first arrival manifest",
    description:
      "Two-page Ellis Island arrival manifest establishes Alipio Panichi's first U.S. entry on May 4, 1909 (not 1912 and not S.S. La Provence as mislabeled in the book index).",
    artifactType: "ship_manifest",
    mimeType: "text/plain",
    year: 1909,
    dateText: "May 4, 1909 (sailed Le Havre April 24)",
    place: "Ellis Island, New York, United States",
    repository:
      "New York Passenger Arrival Lists, S.S. La Gascogne, List 13, Line 24 / FamilySearch (DGS 007673063, frames 683–684)",
    transcription:
      "Line 24: Panichi, Alipio (neph [of Arcangelo, 23 & Francesco, 31]), 17, M, S, laborer, reads/writes yes/yes, N. Italian; last residence & birthplace: Cagli, Italy; nearest relative: Father Pietro; destination: Hibbing, Minn., joining Brother Vincenzo, Box 415; $30; ever in U.S. before: no; 5'4\", brown complexion, auburn hair, brown eyes.",
    analysis:
      "Established first U.S. arrival (ever in U.S. before: 'no'), superseding the earlier 1912 claim and correcting the book index's ship-name error (La Provence). Note that line 16 on the same sheet heads to friend Stefano Donini at the same Hibbing Box 415.",
    sourceUrl: fsImg("3Q9M-C9TS-39DQ-C"),
    personIds: ["alipio-panichi", "fs-pietro-panichi-ps3g-vfs"],
  },
  {
    id: "art-review-siddle-1900-lamar",
    title:
      "1900 U.S. census — three consecutive Siddle households in Lamar County",
    description:
      "Precinct 2, Lamar County, Texas enumerates parents J. H. & Melissa Siddle (Dw. 326), brother J. D. Siddle (Dw. 327), and newlyweds H. J. & Bessie Siddle with uncle Walter (Dw. 328).",
    artifactType: "census",
    mimeType: "text/plain",
    year: 1900,
    dateText: "June 9, 1900",
    place: "Precinct 2, Lamar County, Texas",
    repository:
      "National Archives / FamilySearch, ED 73, sheet 17A, lines 27–38",
    transcription:
      "Dw. 326: Siddle, J. H., b. Aug 1855, Miss (parents Tenn/Ala); Melissa, b. Feb 1853, Miss (S.C./Tenn). Dw. 328: Siddle, H. J., b. Nov 1879, Texas (Miss/Miss), m. 1 yr; Bessie, b. Mar 1883, Texas; Walter, uncle, b. Apr 1872, Miss (Tenn/Ala).",
    analysis:
      "Established multi-generational proof connecting Henry Joshua Siddle (also enumerated as infant 'Joshua', age 7/12, in the 1880 Lamar County census) to parents Joshua Hudson Siddall and Melissa, corroborated by daughter Carrie's 1972 Texas death certificate naming 'Henry - Jousha Siddle'.",
    sourceUrl: fsImg("S3HT-DR99-Q74"),
    personIds: [
      "henry-siddle",
      "fs-bessie-goodwin-khwf-h7n",
      "joshua-hudson-siddle",
      "melissa-braddock-siddle",
    ],
  },
  {
    id: "art-review-siddall-1860-1870-tippah",
    title:
      "1860 & 1870 U.S. censuses — Siddall family in Tippah County, Mississippi",
    description:
      "Adjacent Ruckersville dwellings in 1860 and 1870 trace Joshua Hudson Siddall back through Joshua Siddall Jr. & Margaret to Joshua Siddall Sr. (b. c. 1792 NC) & Nancy.",
    artifactType: "census",
    mimeType: "text/plain",
    year: 1860,
    dateText: "1860 & 1870",
    place: "Ruckersville, Tippah County, Mississippi",
    repository: "National Archives / FamilySearch (1860 p. 44; 1870 p. 246)",
    transcription:
      "1860 Dw. 334: Joshua Siddall, 68, NC; Nancy, 53, VA. Dw. 335: Joshua Jr, 32, TN; Margaret, 30, TN; John, 10, MS; Joshua, 6, MS. 1870 Dw. 3: Joshua Siddull, 44, AL; Margaret M., 36, TN; Joshua, 14, MS; Nancy Wilhite, 77, NC.",
    analysis:
      "Established Gen 7–8 Siddall lineage in Tippah County; Nancy Wilhite's presence in the 1870 household provides a provisional clue for Margaret's maiden name.",
    sourceUrl: fsImg("33S7-9BS8-99N4"),
    personIds: [
      "joshua-hudson-siddle",
      "joshua-siddall-jr",
      "margaret-wilhite-siddall",
      "joshua-siddall-sr",
      "nancy-siddall",
    ],
  },
  {
    id: "art-review-lula-armstrong-death-1944",
    title: "Lula Elizabeth (Armstrong) Wester — 1944 Texas death certificate",
    description:
      "Texas death certificate #22452 resolves Lula's Louisiana birthplace across five primary records and names parents John Armstrong (NC) and Elizabeth Goldsmith (LA).",
    artifactType: "death_record",
    mimeType: "text/plain",
    year: 1944,
    dateText: "May 11, 1944",
    place: "Cooper, Delta County, Texas",
    repository: "Texas Department of Health, Certificate #22452 / FamilySearch",
    transcription:
      "Mrs. Lula E. Wester; born Oct. 21, 1867, La.; died May 11, 1944, Cooper, Delta County, Texas; Father: John Armstrong (North Carolina); Mother: Elizabeth Goldsmith (La.); Informant: Mrs. C. C. Pickens; buried Oaklawn Cem., Cooper.",
    analysis:
      "Established birthplace (Louisiana, corroborated by 1900, 1910, 1920, and 1930 Delta County censuses) and explains the North Carolina error on son Robert Wester's 1957 death certificate (North Carolina was Lula's father's birthplace). Parental identities remain provisional pending an 1870/1880 census match.",
    sourceUrl: fsImg("33SQ-GY1M-N6R"),
    personIds: [
      "fs-lula-elizabeth-armstrong-l6m6-47h",
      "john-armstrong-nc",
      "elizabeth-goldsmith-armstrong",
    ],
  },
  {
    id: "art-review-wanda-ks-marriage-1908",
    title: "Wanda Deleski and Joseph Rutkoski — 1908 Kansas marriage license",
    description:
      "Original Bourbon County, Kansas marriage register documents Wanda Deleski's first marriage in 1908, when both lived in Iola, Kansas.",
    artifactType: "marriage_record",
    mimeType: "text/plain",
    year: 1908,
    dateText: "January 28, 1908",
    place: "Fort Scott, Bourbon County, Kansas",
    repository:
      "Bourbon County, Kansas Marriage Records, p. 309 / FamilySearch",
    transcription:
      "Joseph Rutkoski of Iola, Kas., aged 21 years, and Wanda Deleski of Iola, Kas., aged 18 years; solemnized January 28, 1908 at Fort Scott, Kas. by B. Hudson, Probate Judge.",
    analysis:
      "Established first marriage, explaining Wanda's earlier children in St. Louis County under Rutkoski/Rutchasky/Ratskassky before her marriage to Anthony Rutar (~1928–1929).",
    sourceUrl: fsImg("33SQ-G5MV-9DCW"),
    personIds: ["wanda-deleski-rutar"],
  },
  {
    id: "art-review-delesky-1910-1930-mn",
    title:
      "1910 & 1930 U.S. censuses — Delesky and Rutkoski/Rutchasky households",
    description:
      "Original St. Louis County census schedules place Mike & Helena/Magdelin Delesky in the same building as Wanda in Virginia (1910) and two doors away in Leiding Township (1930).",
    artifactType: "census",
    mimeType: "text/plain",
    year: 1910,
    dateText: "April 28, 1910 & April 1930",
    place: "Virginia & Leiding Township, St. Louis County, Minnesota",
    repository:
      "National Archives / FamilySearch (1910 ED 237 sh. 14B; 1930 ED 69-139 sh. 7A)",
    transcription:
      "1910 (227 Oak St., Virginia): Fam. 88 Mike Delesky (50, Russia Pol, imm. 1897 Al), Helena (45, imm. 1905), Zigmon (15), Mary (13), Helen (2, KS); Fam. 89 Joe Kosky (24), Wanda (18, Russia Pol, imm. 1906), Annie (1, KS). 1930 (Leiding Twp.): Dw. 173 Wanda Rutchasky (39, Wd, imm. 1907 Pa); Dw. 175 Mike Delasky (64, imm. 1899 Na), Magdelin (56, imm. 1906 Na), Helen (21, KS).",
    analysis:
      "Established family cluster linking Wanda to parents Mike & Magdelin/Helena Delesky (Russian Poland) and showing Mike was naturalized by 1930. Exact Polish town ('Warsaw' is unverified) and mother's maiden name ('Lasota' on Wanda's MN death index) still require primary naturalization/vital scans.",
    sourceUrl: fsImg("33SQ-GRJ2-ZT5"),
    personIds: [
      "wanda-deleski-rutar",
      "fs-michael-dalesky-gss8-n2z",
      "fs-magadaline-desota-gss8-fj2",
    ],
  },
  {
    id: "art-review-koopman-mn-trail",
    title: "Henry Deadrick Koopman — 1880–1905 Wisconsin & Minnesota records",
    description:
      "Original 1880 Fredonia census, 1889 Pipestone marriage register, and 1895–1905 Minnesota censuses trace Henry's family while ruling out an unproven merge with Mequon's Gerhard Koopmann (1832–1905).",
    artifactType: "census",
    mimeType: "text/plain",
    year: 1900,
    dateText: "1880–1905",
    place:
      "Ozaukee County, Wisconsin & Pipestone/Lyon/Redwood Counties, Minnesota",
    repository:
      "National Archives & Minnesota State Censuses / FamilySearch (1880, 1889, 1895, 1900, 1905)",
    transcription:
      "1889 Pipestone Marriage: Henry Koopman & Mary J. Heathfield, Dec 11, 1889. 1900 Lyon Co.: Henry Koopmann (b. Jul 1861, WI, parents Germany/Germany), Charles D (b. Sep 1896, WI), Meta B (b. Aug 1899, MN). 1905 Redwood Co.: sons/daus include Gehart (9, WI) & Meeta (5, MN).",
    analysis:
      "Naming children Gehart and Meeta corroborates parental given names from the 1908 MN death index (Gerhardt Koopman & Metta Teucher), but no original Wisconsin record confirms 'Metta Teucher'. Mequon's Oldenburg Gerhard Koopmann (1832–1905) married Margaretha Crusius and Fredericke, with no Henry in his household—do not merge without the 1908 death certificate and German Lutheran baptism records.",
    sourceUrl: fsImg("S3HT-6XMS-LD4"),
    personIds: [
      "henry-deadrick-koopman",
      "fs-gerhardt-koopman-lv7f-syz",
      "fs-metta-teucher-lv7f-sby",
    ],
  },
];

export const US_GAPS_SOURCES: SeedSource[] = US_GAPS_ARTIFACTS.map((a) => ({
  id: a.id.replace(/^art-/, "src-"),
  artifactId: a.id,
  personId: a.personIds[0],
  title: a.title,
  repository: a.repository ?? "Archive",
  url: a.sourceUrl,
  verified: true,
}));
