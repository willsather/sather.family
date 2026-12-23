import blobManifest from "../blob-manifest.json";
import type { SeedArtifact, SeedSource } from "./artifacts";

const BLOBS = blobManifest as Record<string, { url: string; pathname: string }>;
const blob = (key: string) => BLOBS[key];
const blmUrl = (docId: string) =>
  `https://glorecords.blm.gov/s/advanced-search#/searchresults?documentid=${docId}`;

export const BLM_PATENT_ARTIFACTS: SeedArtifact[] = [
  {
    id: "art-blm-christian-sather-1889",
    title:
      "Christian Sather — 1889 Homestead Patent (Signed by President Benjamin Harrison)",
    description:
      "Original signed U.S. General Land Office Homestead Certificate #3732 granting Christian Sather 160 acres in Section 10, Keene Township, Clay County, Minnesota.",
    artifactType: "document",
    blobUrl: blob("blm-christian-sather-1889")?.url,
    blobPathname: blob("blm-christian-sather-1889")?.pathname,
    mimeType: "image/png",
    year: 1889,
    dateText: "June 10, 1889",
    place: "Keene Township, Clay County, Minnesota",
    repository:
      "BLM General Land Office (Accession MN0470__.010, Crookston Land Office)",
    transcription:
      "Homestead Certificate No. 3732, Application 11106 — Christian Sather: S½SE¼ & S½SW¼ of Section 10, T141N R45W, 5th P.M., 160 acres. Signed by President Benjamin Harrison (by M. McKean, Sec'y), June 10, 1889.",
    analysis:
      "Paired with his March 12, 1895 Timber-Culture patent (TC 0211-248, President Grover Cleveland) for the adjoining 160 acres, completing the entire 320-acre south half of Section 10 in Keene Township.",
    sourceUrl: blmUrl("1386977382532796154"),
    personIds: ["christian-johannesen-aastad-sather", "mathia-bjorklien"],
  },
  {
    id: "art-blm-christian-sather-1895",
    title:
      "Christian Sather — 1895 Timber-Culture Patent (Signed by President Grover Cleveland)",
    description:
      "Original signed Timber-Culture Certificate #202 granting Christian Sather the adjoining 160 acres in Section 10, Keene Township, Clay County, Minnesota.",
    artifactType: "document",
    blobUrl: blob("blm-christian-sather-1895")?.url,
    blobPathname: blob("blm-christian-sather-1895")?.pathname,
    mimeType: "image/png",
    year: 1895,
    dateText: "March 12, 1895",
    place: "Keene Township, Clay County, Minnesota",
    repository:
      "BLM General Land Office (Accession TC 0211-248, Crookston Land Office)",
    transcription:
      "Timber-Culture Certificate No. 202, Application 2372 — Christian Sather: N½SE¼ & N½SW¼ of Section 10, T141N R45W, 160 acres. Signed by President Grover Cleveland, March 12, 1895.",
    sourceUrl: blmUrl("12156201367745008080"),
    personIds: ["christian-johannesen-aastad-sather", "mathia-bjorklien"],
  },
  {
    id: "art-blm-peder-boen-1888",
    title:
      "Peder O. Bøen — 1888 Homestead Patent (Signed by President Grover Cleveland)",
    description:
      "Original signed U.S. Homestead Certificate #3388 granting Peder Olsen Bøen 160 acres in Section 20, Morken Township, Clay County, Minnesota.",
    artifactType: "document",
    blobUrl: blob("blm-peder-boen-1888")?.url,
    blobPathname: blob("blm-peder-boen-1888")?.pathname,
    mimeType: "image/png",
    year: 1888,
    dateText: "April 12, 1888",
    place: "Morken Township, Clay County, Minnesota",
    repository:
      "BLM General Land Office (Accession MN0460__.249, Crookston Land Office)",
    transcription:
      "Homestead Certificate No. 3388, Application 6229 — Peder O. Boen: NW¼ of Section 20, T141N R47W, 5th P.M., 160 acres. Signed by President Grover Cleveland, April 12, 1888.",
    sourceUrl: blmUrl("745659180705733448"),
    personIds: ["peder-olsen-boen", "gro-tveten-boen"],
  },
  {
    id: "art-blm-peder-boen-1894",
    title:
      "Peder Olson Bøen — 1894 Timber-Culture Patent (President Grover Cleveland)",
    description:
      "Original signed Timber-Culture Certificate #181 granting Peder Olsen Bøen a second 160-acre tract in Section 18, Morken Township, Clay County.",
    artifactType: "document",
    blobUrl: blob("blm-peder-boen-1894")?.url,
    blobPathname: blob("blm-peder-boen-1894")?.pathname,
    mimeType: "image/png",
    year: 1894,
    dateText: "May 4, 1894",
    place: "Morken Township, Clay County, Minnesota",
    repository:
      "BLM General Land Office (Accession TC 0205-097, Crookston Land Office)",
    transcription:
      "Timber-Culture Certificate No. 181, Application 1882 — Peder Olson Boen: SE¼ of Section 18, T141N R47W, 160 acres. Signed by President Grover Cleveland, May 4, 1894.",
    sourceUrl: blmUrl("3601022375586639555"),
    personIds: ["peder-olsen-boen", "gro-tveten-boen"],
  },
  {
    id: "art-blm-ole-juve-1885",
    title:
      "Ole J. Juve — 1885 Cash-Entry Land Patent (President Grover Cleveland)",
    description:
      "Original signed federal land patent granting Ole Johnson Juve 160 acres in Section 30, Morken Township—immediately adjacent to Torgrim Olson Morken.",
    artifactType: "document",
    blobUrl: blob("blm-ole-juve-1885")?.url,
    blobPathname: blob("blm-ole-juve-1885")?.pathname,
    mimeType: "image/png",
    year: 1885,
    dateText: "June 3, 1885",
    place: "Morken Township, Clay County, Minnesota",
    repository:
      "BLM General Land Office (Accession MN0340__.500, Crookston Land Office)",
    transcription:
      "Certificate No. 4103 — Ole J. Juve of Clay County, Minnesota: SE¼ of Section 30, T141N R47W, 160 acres. Signed by President Grover Cleveland, June 3, 1885.",
    sourceUrl: blmUrl("9987589514995309966"),
    personIds: ["ole-johnson-juve", "gunhild-olavsdatter-kragnes-juve"],
  },
  {
    id: "art-blm-torgrim-morken-1879-1884",
    title:
      "Torgrim O. Morken — 1879 & 1884 Morken Township Patents (Presidents Hayes & Arthur)",
    description:
      "Original cash-entry (1879, President Rutherford B. Hayes) and homestead (1884, President Chester A. Arthur) patents establishing Torgrim's full SW¼ of Section 30 in the township named in his honor.",
    artifactType: "document",
    blobUrl: blob("blm-torgrim-morken-1884")?.url,
    blobPathname: blob("blm-torgrim-morken-1884")?.pathname,
    mimeType: "image/png",
    year: 1884,
    dateText: "December 30, 1879 & August 15, 1884",
    place: "Morken Township, Clay County, Minnesota",
    repository:
      "BLM General Land Office (Accessions MN0300__.290 & MN0420__.486)",
    transcription:
      "1879 Cert. 667 (Hayes): E½SW¼ Sec 30, T141N R47W, 80 ac. (written 'Forgrin O. Morken'). 1884 Homestead Cert. 1575 (Arthur): Lots 3 & 4 Sec 30, T141N R47W, 79.39 ac.",
    sourceUrl: blmUrl("5038279976315919341"),
    personIds: ["torgrim-olson-morken", "mina-augusta-morken"],
  },
  {
    id: "art-blm-siefke-bohlken-1878",
    title:
      "Siefke Bohlken — 1878 Homestead Patent (Signed by President Rutherford B. Hayes)",
    description:
      "Original signed Homestead Certificate #4620 granting Siefke Bohlken 80 acres in Section 22, Preston Township, Plymouth County, Iowa.",
    artifactType: "document",
    blobUrl: blob("blm-siefke-bohlken-1878")?.url,
    blobPathname: blob("blm-siefke-bohlken-1878")?.pathname,
    mimeType: "image/png",
    year: 1878,
    dateText: "September 25, 1878",
    place: "Preston Township, Plymouth County, Iowa",
    repository:
      "BLM General Land Office (Accession IA2890__.132, Sioux City / Des Moines Office)",
    transcription:
      "Homestead Certificate No. 4620, Application 5603 — Siefke Bohlken: E½SW¼ of Section 22, T93N R47W, 80 acres. Signed by President Rutherford B. Hayes, September 25, 1878.",
    analysis:
      "Corrects family lore claiming a 160-acre federal homestead: within the Iowa railroad land-grant belt, federal homesteads were capped at 80 acres (additional acreage would have been bought privately).",
    sourceUrl: blmUrl("9730649833357797253"),
    personIds: ["gerd-siefken-bohlken", "margaretha-willms-bohlken"],
  },
  {
    id: "art-blm-charles-heathfield-1888",
    title:
      "Charles Heathfield — 1888 Pipestone Homestead Patent (President Grover Cleveland)",
    description:
      "Original signed Homestead Certificate #5659 granting Charles Heathfield 160 acres in Section 34, Fountain Prairie Township, Pipestone County, Minnesota.",
    artifactType: "document",
    blobUrl: blob("blm-charles-heathfield-1888")?.url,
    blobPathname: blob("blm-charles-heathfield-1888")?.pathname,
    mimeType: "image/png",
    year: 1888,
    dateText: "May 14, 1888",
    place: "Fountain Prairie Township, Pipestone County, Minnesota",
    repository:
      "BLM General Land Office (Accession MN1400__.257, Tracy Land Office)",
    transcription:
      "Homestead Certificate No. 5659, Application 10201 — Charles Heathfield: SE¼ of Section 34, T108N R45W, 5th P.M., 160 acres. Signed by President Grover Cleveland, May 14, 1888.",
    sourceUrl: blmUrl("5446832905692092253"),
    personIds: ["charles-heathfield"],
  },
  {
    id: "art-blm-joshua-siddall-1840",
    title:
      "Joshua Hudson Siddall Sr. — 1840 Mississippi Land Patents (President Martin Van Buren)",
    description:
      "Three contiguous Chickasaw Treaties patents (474.71 acres total in Tippah County, MS) signed by President Martin Van Buren—proving Joshua Sr.'s full middle name 'Hudson'.",
    artifactType: "document",
    blobUrl: blob("blm-joshua-siddall-1840")?.url,
    blobPathname: blob("blm-joshua-siddall-1840")?.pathname,
    mimeType: "image/png",
    year: 1840,
    dateText: "October 6, 1840",
    place: "Tippah County, Mississippi",
    repository:
      "BLM General Land Office (Accessions MS2900__.011–.013, Pontotoc Land Office)",
    transcription:
      "Certificate No. 8026 — Joshua Hudson Siddall of Tippah County, Mississippi: SE¼ Sec 2 (158.06 ac.), NW¼ Sec 1 (158.59 ac.), and SW¼ Sec 2 (158.06 ac.), T4S R3E — 474.71 acres total. Signed by President Martin Van Buren, October 6, 1840.",
    analysis:
      "Establishes Joshua Siddall Sr.'s middle name 'Hudson' (passed down to grandson Joshua Hudson Siddall) and complements wife Nancy Siddall's July 10, 1846 patent (159.80 acres, signed by President James K. Polk).",
    sourceUrl: blmUrl("10692733229048779505"),
    personIds: ["joshua-siddall-sr", "nancy-siddall"],
  },
  {
    id: "art-blm-nancy-siddall-1846",
    title:
      "Nancy Siddall — 1846 Mississippi Land Patent (Signed by President James K. Polk)",
    description:
      "Original signed Chickasaw Treaties patent granting Nancy Siddall 159.80 acres in Section 16, Tippah County, Mississippi.",
    artifactType: "document",
    blobUrl: blob("blm-nancy-siddall-1846")?.url,
    blobPathname: blob("blm-nancy-siddall-1846")?.pathname,
    mimeType: "image/png",
    year: 1846,
    dateText: "July 10, 1846",
    place: "Tippah County, Mississippi",
    repository:
      "BLM General Land Office (Accession MS3120__.355, Pontotoc Land Office)",
    transcription:
      "Certificate No. 19602 — Nancy Siddall of Tippah County, Mississippi: NW¼ Sec 16, T3S R4E, 159.80 acres. Signed by President James K. Polk, July 10, 1846.",
    sourceUrl: blmUrl("2305898017662055200"),
    personIds: ["nancy-siddall", "joshua-siddall-sr"],
  },
  {
    id: "art-blm-ezra-sparks-1835",
    title:
      "Ezra Sparks — 1835 Indiana Land Patents (Signed by President Andrew Jackson)",
    description:
      "Two contiguous Vigo County cash-entry patents (122.32 acres straddling Riley & Pierson Townships) signed by President Andrew Jackson, immediately touching brothers Richard & Walter Sparks Jr.",
    artifactType: "document",
    blobUrl: blob("blm-ezra-sparks-1835")?.url,
    blobPathname: blob("blm-ezra-sparks-1835")?.pathname,
    mimeType: "image/png",
    year: 1835,
    dateText: "October 28, 1835",
    place: "Riley & Pierson Townships, Vigo County, Indiana",
    repository:
      "BLM General Land Office (Accessions IN0130__.475 & IN0130__.490, Vincennes Land Office)",
    transcription:
      "Certificates 6524 & 6539 — Ezra Sparks of Vigo County, Indiana: E½NW¼ Sec 3, T10N R9W (82.32 ac.) and NE¼SW¼ Sec 34, T11N R9W (40 ac.). Signed by President Andrew Jackson (by A. J. Donelson, Sec'y), October 28, 1835.",
    sourceUrl: blmUrl("3193799515502738433"),
    personIds: ["ezra-sparks", "bateman-r-sparks"],
  },
  {
    id: "art-blm-edward-edwards-1825",
    title:
      "David & Edward Edwards — 1825 Ohio Land Patent (Signed by President John Quincy Adams)",
    description:
      "Original Northwest Territory cash-entry patent granting 162.23 acres in the Marietta Land District, Washington County, Ohio.",
    artifactType: "document",
    blobUrl: blob("blm-edward-edwards-1825")?.url,
    blobPathname: blob("blm-edward-edwards-1825")?.pathname,
    mimeType: "image/png",
    year: 1825,
    dateText: "May 25, 1825",
    place: "Washington County, Ohio",
    repository:
      "BLM General Land Office (Accession OH 0062-487, Marietta Land Office)",
    transcription:
      "Certificate No. 246 — David & Edward Edwards of Washington County, Ohio (tenants in common): SW¼ Sec 4, T3N R6W, 162.23 acres. Signed by President John Quincy Adams, May 25, 1825.",
    sourceUrl: blmUrl("7741164037918560231"),
    personIds: ["fs-edward-edwards-m8ms-z23"],
  },
  {
    id: "art-blm-simon-simonson-1875",
    title:
      "Simon Simonson — 1875 Northfield Homestead Patent (President Ulysses S. Grant, provisional)",
    description:
      "Homestead Certificate #2699 for 80 acres in Northfield Township, Jackson County, Wisconsin—strong provisional match to Simon S. Bergseng (patronymic Simen Simensen).",
    artifactType: "document",
    blobUrl: blob("blm-simon-simonson-1875")?.url,
    blobPathname: blob("blm-simon-simonson-1875")?.pathname,
    mimeType: "image/png",
    year: 1875,
    dateText: "April 1, 1875",
    place: "Northfield Township, Jackson County, Wisconsin",
    repository:
      "BLM General Land Office (Accession WI1060__.194, La Crosse Land Office)",
    transcription:
      "Homestead Certificate No. 2699 — Simon Simonson: W½NW¼ Sec 36, T23N R6W, 80 acres. Signed by President Ulysses S. Grant, April 1, 1875.",
    analysis:
      "Provisional match to Simon S. Bergseng (exact township in Jackson County; foster brother Niels S. Bergseng patented 160 acres nearby in 1896, WI0380__.229). Confirm via Jackson County deed/plat.",
    sourceUrl: blmUrl("6565789391544621564"),
    personIds: ["simons-s-bergseng"],
  },
  {
    id: "art-mil-bateman-sparks-1901-roster",
    title:
      "Bateman R. & Isaac Sparks — 1901 Illinois Adjutant General Civil War Roster (p. 660)",
    description:
      "Original state military roster proving Bateman R. Sparks and younger brother Isaac served in Company A, 54th Illinois Volunteer Infantry (resolving the Sherman misattribution).",
    artifactType: "military_record",
    blobUrl: blob("mil-bateman-sparks-1901-roster")?.url,
    blobPathname: blob("mil-bateman-sparks-1901-roster")?.pathname,
    mimeType: "image/jpeg",
    year: 1901,
    dateText: "Enlisted June 1, 1862 – Mustered out June 1, 1865",
    place: "Mattoon, Illinois / Department of Arkansas",
    repository:
      "Report of the Adjutant General of the State of Illinois, Vol. 3 (1901), p. 660 (Internet Archive)",
    transcription:
      "Co. A, 54th Illinois Infantry (Recruits): Sparkes, Bateman R. | Mattoon | Enlisted & Mustered June 1, 1862 | Mustered out June 1, 1865, at expiration of service. (4 lines above: Sparkes, Isaac | Dement | Mar. 4, 1865 – Oct. 15, 1865.)",
    analysis:
      "Established Civil War service. The 54th Illinois served in Vicksburg and Gen. Frederick Steele's Department of Arkansas (fighting Gen. Shelby's Confederate cavalry at Ashley's Station, Aug 24, 1864)—never under Gen. Sherman's Atlanta/March to the Sea command.",
    sourceUrl:
      "https://archive.org/details/reportofadjutantv3illi/page/660/mode/1up",
    personIds: ["bateman-r-sparks", "isaac-h-sparks"],
  },
  {
    id: "art-mil-walter-sparks-1782-militia",
    title:
      "Walter Sparks — August 6, 1782 Revolutionary War Militia Return (PA Archives p. 344)",
    description:
      "Original Pennsylvania Archives militia return drafting Walter Sparks in 1st Class, Capt. Joseph Beckett's Company, Westmoreland County Militia.",
    artifactType: "military_record",
    blobUrl: blob("mil-walter-sparks-1782-militia")?.url,
    blobPathname: blob("mil-walter-sparks-1782-militia")?.pathname,
    mimeType: "image/jpeg",
    year: 1782,
    dateText: "August 6, 1782",
    place: "Westmoreland County, Pennsylvania",
    repository:
      "Pennsylvania Archives, 6th Series, Vol. 2 (1906), p. 344 (Internet Archive)",
    transcription:
      "A RETURN OF THE CLASSES DRAFTED AND ORDERED TO RANDIVOUSE THE 8TH AUGUST 1782 OUT OF JOSEPH BECKETTS COMPINEY. (c.) ... 1 Class: ... Walter Sparks. ... Given under my hand this 6th August 1782. JOSEPH BECKETT. Capt. To Col. Edwd. Cook.",
    sourceUrl:
      "https://archive.org/details/pennsylvaniaarch0002thom/page/344/mode/1up",
    personIds: ["walter-sparks", "richard-sparks"],
  },
  {
    id: "art-land-daniel-sparks-1786-plat",
    title:
      "Daniel Sparks (Walter's brother) — 1786 Kentucky/Virginia Handwritten Survey Plat",
    description:
      "Original January 25, 1786 metes-and-bounds survey drawing for 100 acres on Beargrass Run in Jefferson County, Virginia [Kentucky], Treasury Warrant #11317.",
    artifactType: "document",
    blobUrl: blob("land-daniel-sparks-1786-plat")?.url,
    blobPathname: blob("land-daniel-sparks-1786-plat")?.pathname,
    mimeType: "image/jpeg",
    year: 1786,
    dateText: "January 25, 1786",
    place: "Beargrass Run, Jefferson County, Kentucky (then Virginia)",
    repository:
      "Kentucky Secretary of State Land Office, Virginia Patent Series VA 5294.0",
    analysis:
      "Collateral frontier land survey illustrating the exact Jefferson County, Kentucky neighborhood where Walter Sparks purchased his 96½-acre Broad Run / Floyds Fork tract by private deed in 1794.",
    sourceUrl: "https://web.sos.ky.gov/land/vakypatentseries.aspx",
    personIds: ["walter-sparks", "richard-sparks"],
  },
];

export const BLM_PATENT_SOURCES: SeedSource[] = BLM_PATENT_ARTIFACTS.map(
  (a) => ({
    id: a.id.replace(/^art-/, "src-"),
    artifactId: a.id,
    personId: a.personIds[0],
    title: a.title,
    repository: a.repository ?? "Archive",
    url: a.sourceUrl,
    verified: a.id !== "art-blm-simon-simonson-1875",
  }),
);
