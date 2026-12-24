import blobManifest from "../blob-manifest.json";
import type { SeedArtifact, SeedSource } from "./artifacts";

const BLOBS = blobManifest as Record<string, { url: string; pathname: string }>;
const blob = (key: string) => BLOBS[key];

export const PRESS_CLIPPING_ARTIFACTS: SeedArtifact[] = [
  // historic family & veteran photographs (verified public archives)
  {
    id: "art-photo-wm-koopman-wwi-1919",
    title:
      "William Henry Koopman — WWI U.S. Army Uniform Portrait (Pipestone Honor Roll, 1919)",
    description:
      "Original published WWI portrait of Pvt. William Henry Koopman (Co. K, 131st Infantry, 33rd Division) in Army uniform and campaign hat from Pipestone County in the World War (1919).",
    artifactType: "photo",
    mimeType: "image/jpeg",
    year: 1919,
    dateText: "c. 1918–1919",
    place: "Pipestone County, Minnesota",
    repository:
      "Pipestone County in the World War (1919), leaf 57 / Internet Archive",
    sourceUrl:
      "https://archive.org/details/honorrollcontain01pipe/page/n56/mode/2up",
    personIds: ["william-henry-koopman"],
  },
  {
    id: "art-photo-gulbrand-kassenborg-cabinet",
    title:
      "Gulbrand Gulbrandson Kassenborg (1811–1888) — Pioneer Blacksmith Studio Portrait",
    description:
      "19th-century studio cabinet-card portrait of Valdres, Norway pioneer blacksmith Gulbrand Gulbrandson Kassenborg, double-lineage ancestor through both the Juve and Morken lines.",
    artifactType: "photo",
    mimeType: "image/jpeg",
    year: 1880,
    dateText: "c. 1870s–1880s",
    place: "Clay County, Minnesota",
    repository:
      "Concordia Lutheran Church Newsletter (June 2012, p. 4 — Along the Buffalo)",
    sourceUrl: "https://www.concordianews.org/newsletter/2012/201206.pdf",
    personIds: ["gulbrand-kassenborg"],
  },
  {
    id: "art-photo-concordia-ladies-aid-1900",
    title: "Concordia Ladies Aid Pioneer Women Group Photograph (c. 1898–1905)",
    description:
      "Labeled Concordia Lutheran Church Ladies Aid gathering at the Ole Midgarden farm featuring four confirmed direct ancestors: Gunhild (Kragnes) Juve, Gro (Tveten) Bøen, Tone (Kragnes) Kassenborg, and Anna Karine (Kassenborg) Juve Bergland.",
    artifactType: "photo",
    mimeType: "image/jpeg",
    year: 1900,
    dateText: "c. 1898–1905",
    place: "Morken / Moland Township, Clay County, Minnesota",
    repository: "Concordia Lutheran Church Historical Archive (gr05)",
    sourceUrl: "https://www.concordianews.org/images/cc/photos/gr05.htm",
    personIds: [
      "gunhild-olavsdatter-kragnes-juve",
      "gro-tveten-boen",
      "tone-kragnes",
      "anna-karine-juve",
    ],
  },
  {
    id: "art-photo-mildred-juve-1933-confirmation",
    title:
      "Mildred Elanor Morken (Juve) — 1933 Concordia Confirmation Class Studio Portrait",
    description:
      "Original studio photograph of Concordia Lutheran Church's 1933 Confirmation Class; 14-year-old Mildred Elanor Morken is seated third from left.",
    artifactType: "photo",
    mimeType: "image/jpeg",
    year: 1933,
    dateText: "1933",
    place: "Clay County, Minnesota",
    repository: "Concordia Lutheran Church Historical Archive (1933.htm)",
    sourceUrl:
      "https://www.concordianews.org/congregation/history/confirmation/1933.htm",
    personIds: ["mildred-juve"],
  },
  // rutar / panichi / maracchini (iron range & duluth newspapers)
  {
    id: "art-press-panichi-monarch-bar-1936",
    title: "The Monarch Bar — 1936 Hibbing Display Ad (A. Panichi)",
    description:
      "Original May 1, 1936 St. Louis County Independent display ad for G. A. McHardy and Alipio Panichi's Monarch Bar at 411 Howard Street in Hibbing.",
    artifactType: "newspaper",
    blobUrl: blob("press-panichi-monarch-bar-1936")?.url,
    blobPathname: blob("press-panichi-monarch-bar-1936")?.pathname,
    mimeType: "image/jpeg",
    year: 1936,
    dateText: "May 1, 1936",
    place: "Hibbing, St. Louis County, Minnesota",
    repository:
      "St. Louis County Independent / MN Digital Newspaper Hub (p. 4)",
    transcription:
      "G. A. McHardy — A. Panichi / SEE YOU —At— MONARCH BAR / 411 Howard Street, Hibbing / Range's most modern and elaborate bar and cocktail room.",
    sourceUrl:
      "https://www.mnhs.org/newspapers/lccn/sn83025244/1936-05-01/ed-1/seq-4",
    personIds: ["alipio-panichi", "rose-panichi"],
  },
  {
    id: "art-press-panichi-boxing-1937",
    title:
      "Alipio Panichi — 1937 Iron Range Boxing Promoter Feature (Duluth Herald)",
    description:
      "Sports feature profiling Alipio Panichi and Norm Chessen promoting professional boxing cards on the Iron Range in Hibbing.",
    artifactType: "newspaper",
    blobUrl: blob("press-panichi-boxing-1937")?.url,
    blobPathname: blob("press-panichi-boxing-1937")?.pathname,
    mimeType: "image/jpeg",
    year: 1937,
    dateText: "December 9, 1937",
    place: "Hibbing & Duluth, St. Louis County, Minnesota",
    repository: "The Duluth Herald / MN Digital Newspaper Hub (pp. 18–19)",
    transcription:
      "Hibbing Promoter Cops Fight 'Natural' — The fistic combine of A. Panichi and Norm Chessen … put the Big Village on the boxing map early this fall.",
    sourceUrl:
      "https://www.mnhs.org/newspapers/lccn/sn83016458/1937-12-09/ed-1/seq-18",
    personIds: ["alipio-panichi"],
  },
  {
    id: "art-press-panichi-tribute-1966",
    title: "Alipio Panichi — 1966 Duluth Herald Sports Column Tribute",
    description:
      "Memorial tribute recalling Alipio Panichi as 'one of Hibbing's best known and best liked sportsmen' for his Iron Range boxing promotion.",
    artifactType: "obituary",
    blobUrl: blob("press-panichi-tribute-1966")?.url,
    blobPathname: blob("press-panichi-tribute-1966")?.pathname,
    mimeType: "image/jpeg",
    year: 1966,
    dateText: "June 30, 1966",
    place: "Duluth & Hibbing, Minnesota",
    repository: "The Duluth Herald / MN Digital Newspaper Hub (p. 19)",
    sourceUrl:
      "https://www.mnhs.org/newspapers/lccn/sn83016458/1966-06-30/ed-1/seq-19",
    personIds: ["alipio-panichi"],
  },
  {
    id: "art-press-dawson-hibbing-1923",
    title:
      "Hibbing Daily News (Feb 9, 1923) — Front-Page Dawson Mine Explosion Coverage",
    description:
      "Front-page Iron Range coverage of the February 8, 1923 Dawson Mine No. 1 explosion in New Mexico, where former Hibbing miner Giuseppe Maracchini lost his life.",
    artifactType: "newspaper",
    blobUrl: blob("press-dawson-hibbing-1923")?.url,
    blobPathname: blob("press-dawson-hibbing-1923")?.pathname,
    mimeType: "image/jpeg",
    year: 1923,
    dateText: "February 9, 1923",
    place: "Hibbing, Minnesota / Dawson, New Mexico",
    repository: "Hibbing Daily News / MN Digital Newspaper Hub (p. 1)",
    transcription:
      "TWO MINERS SURVIVE BLAST IN DAWSON … Rescue Workers in New Mexico Are Mile From Scene of Explosion Early Today; Hundred Eighteen Men Still Imprisoned.",
    sourceUrl:
      "https://www.mnhs.org/newspapers/lccn/sn90059205/1923-02-09/ed-1/seq-1",
    personIds: ["fs-giuseppe-maracchini-gz8f-2n8", "rose-panichi"],
  },
  {
    id: "art-press-rutar-obit-1963",
    title: "Anthony Rutar — 1963 Duluth Herald Death Notice",
    description:
      "Notice recording Anthony Rutar, age 74, of Hibbing, dying Thursday, May 2, 1963 at Hibbing General Hospital.",
    artifactType: "obituary",
    blobUrl: blob("press-rutar-obit-1963")?.url,
    blobPathname: blob("press-rutar-obit-1963")?.pathname,
    mimeType: "image/jpeg",
    year: 1963,
    dateText: "May 4, 1963",
    place: "Hibbing, St. Louis County, Minnesota",
    repository: "The Duluth Herald / MN Digital Newspaper Hub (p. 2)",
    sourceUrl:
      "https://www.mnhs.org/newspapers/lccn/sn83016458/1963-05-04/ed-1/seq-2",
    personIds: ["anthony-rutar", "wanda-deleski-rutar"],
  },

  // sather / juve / morken / kassenborg (minnesota papers)
  {
    id: "art-press-bernice-garden-1924",
    title: "Bernice Garden (age 16) — 'School Notes' Newspaper Column (1924)",
    description:
      "Original October 3, 1924 Mahnomen Pioneer column written by 16-year-old Bernice Garden during her senior year at Mahnomen High School (Class of 1925).",
    artifactType: "newspaper",
    blobUrl: blob("press-bernice-garden-1924")?.url,
    blobPathname: blob("press-bernice-garden-1924")?.pathname,
    mimeType: "image/jpeg",
    year: 1924,
    dateText: "October 3, 1924",
    place: "Mahnomen, Mahnomen County, Minnesota",
    repository: "The Mahnomen Pioneer / MN Digital Newspaper Hub (p. 4)",
    transcription:
      "SCHOOL NOTES — By Bernice Garden: About twenty new students were enrolled in high school this week. The football team is going to have their field close to the school house, on Mr. Pederson's land…",
    sourceUrl:
      "https://www.mnhs.org/newspapers/lccn/sn83016586/1924-10-03/ed-1/seq-4",
    personIds: ["bernice-sather", "carl-sather"],
  },
  {
    id: "art-press-torgrim-morken-1908",
    title:
      "Torgrim O. Morken — 1908 Norwegian-Language Obituary (Minneapolis Tidende)",
    description:
      "Original October 15, 1908 obituary ('Gammel Teledøl død') honoring Torgrim Morken as one of Clay County's most respected pioneers and first homesteader of Morken Township.",
    artifactType: "obituary",
    blobUrl: blob("press-torgrim-morken-1908")?.url,
    blobPathname: blob("press-torgrim-morken-1908")?.pathname,
    mimeType: "image/jpeg",
    year: 1908,
    dateText: "October 15, 1908",
    place: "Morken Township, Clay County, Minnesota",
    repository: "Minneapolis Tidende / MN Digital Newspaper Hub (p. 10)",
    transcription:
      "Gammel Teledøl død — Torgrim O. Morken i Morken Township … født i Telemarken i 1846 og udvandrede til Amerika i 1867. I 1875 kom han op til Clay County …",
    sourceUrl:
      "https://www.mnhs.org/newspapers/lccn/sn83045534/1908-10-15/ed-1/seq-10",
    personIds: ["torgrim-olson-morken"],
  },
  {
    id: "art-press-kassenborg-1898",
    title:
      "Andreas G. Kassenborg — 1898 Front-Page Wheat Inspection Affidavit (St. Paul Globe)",
    description:
      "Front-page statewide newspaper exposure featuring Oakport pioneer A. G. Kassenborg's sworn affidavit on 2,000 bushels of Scotch Fife No. 1 hard wheat during the 1898 grain-inspection reform campaign.",
    artifactType: "newspaper",
    blobUrl: blob("press-kassenborg-1898")?.url,
    blobPathname: blob("press-kassenborg-1898")?.pathname,
    mimeType: "image/jpeg",
    year: 1898,
    dateText: "October 11, 1898",
    place: "Oakport, Clay County / St. Paul, Minnesota",
    repository: "The Saint Paul Globe / MN Digital Newspaper Hub (p. 1)",
    sourceUrl:
      "https://www.mnhs.org/newspapers/lccn/sn90059523/1898-10-11/ed-1/seq-1",
    personIds: ["andreas-gulbrandson-kassenborg"],
  },

  // koopman / bohlken / luschen / jasper / slagter / heathfield (iowa & mn)
  {
    id: "art-press-bohlken-james-boys-1931",
    title:
      "Siefke Bohlken — 1931 Front-Page Obituary ('Thought James Boys Officers')",
    description:
      "January 5, 1931 Le Mars Globe-Post front-page obituary recounting Siefke's Reepsholt birth, 1868 voyage, Preston Township sod house, 1870 blizzard, and accidentally feeding the Jesse James Gang.",
    artifactType: "obituary",
    blobUrl: blob("press-bohlken-james-boys-1931")?.url,
    blobPathname: blob("press-bohlken-james-boys-1931")?.pathname,
    mimeType: "image/png",
    year: 1931,
    dateText: "January 5, 1931",
    place: "Le Mars, Plymouth County, Iowa",
    repository: "Le Mars Globe-Post (p. 1, col. 8; Advantage Preservation)",
    transcription:
      "THOUGHT JAMES BOYS OFFICERS — Siefke Bohlken Had Many Thrilling Experiences Pioneering … born Jan. 14, 1846, at Rupssholt, Germany … built a small sod house … At the time when the James Bros. were roaming the country as bad men, Mr. Bohlken gave dinner to them, thinking it was the officers who were trying to capture them.",
    sourceUrl:
      "https://lemars.advantage-preservation.com/viewer/?fn=le_mars_globe-post_usa_iowa_lemars_19310105_english_9&e=bohlken",
    personIds: ["gerd-siefken-bohlken", "margaretha-willms-bohlken"],
  },
  {
    id: "art-press-maria-luschen-1926",
    title:
      "Maria Louise (Bohlken) Luschen — 1926 Front-Page Obituary (Le Mars Sentinel)",
    description:
      "Front-page obituary noting Maria fell ill after traveling from Pipestone, MN to Le Mars on January 16, 1926 to celebrate her father Siefke Bohlken's 80th birthday.",
    artifactType: "obituary",
    blobUrl: blob("press-maria-luschen-1926")?.url,
    blobPathname: blob("press-maria-luschen-1926")?.pathname,
    mimeType: "image/png",
    year: 1926,
    dateText: "February 9, 1926",
    place: "Le Mars, Iowa / Pipestone, Minnesota",
    repository: "Le Mars Semi-Weekly Sentinel (p. 1, col. 7)",
    sourceUrl:
      "https://lemars.advantage-preservation.com/viewer/?fn=le_mars_semi-weekly_sentinel_usa_iowa_lemars_19260209_english_1&e=luschen",
    personIds: [
      "maria-louise-bohlken-luschen",
      "gerhard-luschen",
      "gerd-siefken-bohlken",
    ],
  },
  {
    id: "art-press-gerhard-luschen-1938",
    title:
      "Gerhard 'Gert' Luschen — 1938 Front-Page Obituary (Le Mars Sentinel)",
    description:
      "Front-page obituary recounting Gerhard's emigration from Germany at age 17, 39-year marriage to Mary Bohlken, and death near Pipestone, Minnesota.",
    artifactType: "obituary",
    blobUrl: blob("press-gerhard-luschen-1938")?.url,
    blobPathname: blob("press-gerhard-luschen-1938")?.pathname,
    mimeType: "image/png",
    year: 1938,
    dateText: "June 14, 1938",
    place: "Pipestone, Minnesota / Le Mars, Iowa",
    repository: "Le Mars Semi-Weekly Sentinel (p. 1, col. 7)",
    sourceUrl:
      "https://lemars.advantage-preservation.com/viewer/?fn=le_mars_semi-weekly_sentinel_usa_iowa_lemars_19380614_english_1&e=luschen",
    personIds: ["gerhard-luschen", "maria-louise-bohlken-luschen"],
  },
  {
    id: "art-press-slagter-wedding-1922",
    title:
      "Andrew Slagter & Katie Oosterhuis — 1922 Sheldon Sun Wedding Notice",
    description:
      "Contemporary wedding notice documenting their January 24, 1922 marriage at the Christian Reformed Church parsonage and honeymoon trip to Michigan.",
    artifactType: "newspaper",
    blobUrl: blob("press-slagter-wedding-1922")?.url,
    blobPathname: blob("press-slagter-wedding-1922")?.pathname,
    mimeType: "image/png",
    year: 1922,
    dateText: "January 25, 1922",
    place: "Sheldon & Boyden, O'Brien/Sioux County, Iowa",
    repository: "The Sheldon Sun (p. 12, col. 1; Advantage Preservation)",
    sourceUrl:
      "https://sheldonpl.advantage-preservation.com/viewer/?fn=the_sheldon_sun_usa_iowa_sheldon_19220125_english_12&e=slagter",
    personIds: ["andrew-slagter", "katie-oosterhuis-slagter"],
  },
  {
    id: "art-press-jacobus-jasper-1896",
    title:
      "Jacobus Jans Jasper — 1896 Sioux County Herald Sudden-Death Obituary",
    description:
      "Original obituary recounting pioneer farmer J. J. Jasper's sudden passing on December 7, 1896 outside G. L. Van de Steeg's store in Orange City, Iowa.",
    artifactType: "obituary",
    blobUrl: blob("press-jacobus-jasper-1896")?.url,
    blobPathname: blob("press-jacobus-jasper-1896")?.pathname,
    mimeType: "image/png",
    year: 1896,
    dateText: "December 9, 1896",
    place: "Orange City, Sioux County, Iowa",
    repository: "Sioux County Herald (p. 5, col. 3; Advantage Preservation)",
    sourceUrl:
      "https://siouxcounty.advantage-preservation.com/viewer/?fn=sioux_county_herald_usa_iowa_orange_city_18961209_english_5&e=jasper",
    personIds: [
      "fs-jacobus-jans-jasper-ghwh-y2r",
      "fs-riemke-jacobs-elsma-llml-njb",
    ],
  },
  {
    id: "art-press-heathfield-1921",
    title:
      "Charles Heathfield — 1921 Civil War Veteran Death Notice (Hector Mirror)",
    description:
      "Minnesota newspaper wire notice reporting Civil War veteran and Pipestone pioneer Charles Heathfield's passing at age 94.",
    artifactType: "obituary",
    blobUrl: blob("press-heathfield-1921")?.url,
    blobPathname: blob("press-heathfield-1921")?.pathname,
    mimeType: "image/jpeg",
    year: 1921,
    dateText: "September 1, 1921",
    place: "Pipestone, Pipestone County, Minnesota",
    repository: "Hector Mirror / MN Digital Newspaper Hub (p. 2)",
    sourceUrl:
      "https://www.mnhs.org/newspapers/lccn/sn89064731/1921-09-01/ed-1/seq-2",
    personIds: ["charles-heathfield"],
  },

  // sparks / wester / siddle / armstrong (cooper review, texas)
  {
    id: "art-press-lula-wester-1944",
    title:
      "Lula Elizabeth (Armstrong) Wester — 1944 Cooper Review Front-Page Obituary",
    description:
      "Original May 12, 1944 front-page obituary establishing Lula's Shreveport, Louisiana birthplace, move to Texas at age 13, and nine grandsons serving in WWII.",
    artifactType: "obituary",
    blobUrl: blob("press-lula-wester-1944")?.url,
    blobPathname: blob("press-lula-wester-1944")?.pathname,
    mimeType: "image/jpeg",
    year: 1944,
    dateText: "May 12, 1944",
    place: "Cooper, Delta County, Texas",
    repository: "Cooper Review / Portal to Texas History (p. 1, col. 5)",
    transcription:
      "Mrs. Lula Elizabeth Wester Dies Thursday … born October 21, 1867 at Shreveport, La., and came to Texas when she was 13 years old … son Sgt. John E. Wester, stationed somewhere in North Ireland … nine of her grandsons serving in the armed services.",
    sourceUrl: "https://texashistory.unt.edu/ark:/67531/metapth984149/m1/1/",
    personIds: [
      "fs-lula-elizabeth-armstrong-l6m6-47h",
      "fs-robert-corbert-wester-g97v-cj6",
    ],
  },
  {
    id: "art-press-robert-wester-1957",
    title: "Robert Corbert Wester — 1957 Cooper Review Front-Page Obituary",
    description:
      "Original August 23, 1957 front-page obituary naming parents William & Lula E. (Armstrong) Wester, children Billie June Sparks, Betty Ruth Groff, and Robert Doyle Wester, and burial at Oak Lawn Cemetery.",
    artifactType: "obituary",
    blobUrl: blob("press-robert-wester-1957")?.url,
    blobPathname: blob("press-robert-wester-1957")?.pathname,
    mimeType: "image/jpeg",
    year: 1957,
    dateText: "August 23, 1957",
    place: "Cooper & Rockwall, Texas",
    repository: "Cooper Review / Portal to Texas History (p. 1, col. 7)",
    sourceUrl: "https://texashistory.unt.edu/ark:/67531/metapth978803/m1/1/",
    personIds: [
      "fs-robert-corbert-wester-g97v-cj6",
      "billie-june-wester-sparks",
    ],
  },
  {
    id: "art-press-billie-sparks-1959",
    title: "Billie June (Wester) Sparks — 1959 Cooper Review Funeral Notice",
    description:
      "April 23, 1959 notice recording Cooper relatives traveling to Hillcrest Mausoleum in Dallas on April 14, 1959 for the funeral of Mrs. Sherman Sparks.",
    artifactType: "obituary",
    blobUrl: blob("press-billie-sparks-1959")?.url,
    blobPathname: blob("press-billie-sparks-1959")?.pathname,
    mimeType: "image/jpeg",
    year: 1959,
    dateText: "April 23, 1959",
    place: "Dallas & Cooper, Texas",
    repository: "Cooper Review / Portal to Texas History (p. 4, col. 3)",
    sourceUrl: "https://texashistory.unt.edu/ark:/67531/metapth983590/m1/4/",
    personIds: ["billie-june-wester-sparks", "sherman-paul-sparks"],
  },
];

export const PRESS_CLIPPING_SOURCES: SeedSource[] =
  PRESS_CLIPPING_ARTIFACTS.map((a) => ({
    id: a.id.replace(/^art-/, "src-"),
    artifactId: a.id,
    personId: a.personIds[0],
    title: a.title,
    repository: a.repository ?? "Newspaper Archive",
    url: a.sourceUrl,
    verified: true,
  }));
