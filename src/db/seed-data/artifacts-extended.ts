import blobManifest from "../blob-manifest.json";
import type { SeedArtifact, SeedSource } from "./artifacts";

const blob = (key: keyof typeof blobManifest) => blobManifest[key] ?? null;

export const EXTENDED_ARTIFACTS: SeedArtifact[] = [
  // norwegian ancestral churches
  {
    id: "art-brottum-kirke",
    title: "Brøttum Church (Brøttum kirke, built 1790)",
    description:
      "Cruciform timber church serving Nordre Sæther (gnr. 388, bnr. 1), Lier, and Bjørklien in Brøttum parish along Lake Mjøsa.",
    artifactType: "photo",
    blobUrl: blob("brottum-kirke-historic")?.url,
    blobPathname: blob("brottum-kirke-historic")?.pathname,
    mimeType: "image/jpeg",
    year: 1790,
    dateText: "Built 1790",
    place: "Brøttum, Ringsaker, Hedmark, Norway",
    repository: "Wikimedia Commons / Nasjonalbiblioteket",
    analysis:
      "Home parish church of Christian Johannesen Aastad Sather, Mathia Bjørklien, Kirsti Monsdatter Lier, and Ole Pedersen Sæther — where Pernille (1822) and Peder (1825) were baptized.",
    sourceUrl: "https://commons.wikimedia.org/wiki/Category:Br%C3%B8ttum_kirke",
    personIds: [
      "christian-johannesen-aastad-sather",
      "mathia-bjorklien",
      "johannes-monsen-aastad",
      "kirsti-mondsdatter-lier-sather",
      "ole-pederson-sather",
    ],
  },
  {
    id: "art-ringsaker-kirke",
    title: "Ringsaker Medieval Stone Church (c. 1150)",
    description:
      "Historic medieval stone mother church of Ringsaker parish where Ole Pedersen Sæther and Kirsti Monsdatter Lier married on March 20, 1811.",
    artifactType: "photo",
    blobUrl: blob("ringsaker-kirke")?.url,
    blobPathname: blob("ringsaker-kirke")?.pathname,
    mimeType: "image/jpeg",
    year: 1811,
    dateText: "Built c. 1150",
    place: "Ringsaker, Hedmark, Norway",
    repository: "Wikimedia Commons (Public Domain)",
    analysis:
      "Direct architectural anchor for both the Sather (Nordre Sæther / Aastad / Lier) and Bergseng (Mathea Hansdatter Sletvold) branches in Ringsaker prestegjeld.",
    sourceUrl: "https://commons.wikimedia.org/wiki/Category:Ringsaker_kirke",
    personIds: [
      "ole-pederson-sather",
      "kirsti-mondsdatter-lier-sather",
      "johannes-monsen-aastad",
      "mons-engebrethsen-aastad",
      "simons-s-bergseng",
      "mathea-hansdatter",
    ],
  },
  {
    id: "art-gamlekyrkja-vradal",
    title: "Old Octagonal Vrådal Church (Gamlekyrkja, pre-1886)",
    description:
      "Rare archival photograph of the pre-1886 octagonal timber church in Vrådal, Kviteseid, Telemark.",
    artifactType: "photo",
    blobUrl: blob("gamlekyrkja-vradal")?.url,
    blobPathname: blob("gamlekyrkja-vradal")?.pathname,
    mimeType: "image/jpeg",
    year: 1850,
    dateText: "Pre-1886 (F. Holst)",
    place: "Vrådal, Kviteseid, Telemark, Norway",
    repository: "Wikimedia Commons (Public Domain)",
    analysis:
      "The exact timber sanctuary where Ole Johnson Juve married Gunhild Kragnes (Jan 15, 1850), Jon Olavsson Vraa married Jorunn Gjermundsdotter (1810), and Tone Kragnes was baptized (1834).",
    sourceUrl: "https://commons.wikimedia.org/wiki/Category:Vr%C3%A5dal_kirke",
    personIds: [
      "ole-johnson-juve",
      "gunhild-olavsdatter-kragnes-juve",
      "olav-aamundsson-kragnes",
      "kari-mikkelsdotter-holte",
      "tone-kragnes",
      "jon-olavsson-vraa",
      "jorunn-gjermundsdotter-vraa",
    ],
  },
  {
    id: "art-dal-kirke-1864",
    title: "Dal Church (Dal kirke, Tinn, Telemark) — c. 1864–1873",
    description:
      "19th-century landscape photograph by Henry Rosling showing Dal Church in Vestfjorddalen during the exact decade Peder Olsen Bøen and Gro Tveten married there.",
    artifactType: "photo",
    blobUrl: blob("dal-kirke-1864")?.url,
    blobPathname: blob("dal-kirke-1864")?.pathname,
    mimeType: "image/jpeg",
    year: 1869,
    dateText: "c. 1864–1873",
    place: "Dal sokn, Tinn, Telemark, Norway",
    repository: "Wikimedia Commons (Public Domain)",
    analysis:
      "Captures the exact mountain valley church where Peder Olsen Øvre Bøen and Gro Jonsdatter Tveten married on June 7, 1869 shortly before sailing for America on the Bark Rjukan.",
    sourceUrl: "https://commons.wikimedia.org/wiki/Category:Dal_kirke",
    personIds: ["peder-olsen-boen", "gro-tveten-boen", "edna-elenora-juve"],
  },
  {
    id: "art-moland-kirke-fyresdal",
    title: "Moland Church & Rectory, Fyresdal (1829 Watercolor)",
    description:
      "Historic watercolor by Simon Olaus Wolff of Moland Church in Fyresdal, Telemark — Torgrim Olson Morken's home parish and namesake of Moland Township, MN.",
    artifactType: "photo",
    blobUrl: blob("moland-kirke-fyresdal")?.url,
    blobPathname: blob("moland-kirke-fyresdal")?.pathname,
    mimeType: "image/jpeg",
    year: 1829,
    dateText: "1829",
    place: "Moland, Fyresdal, Telemark, Norway",
    repository: "Wikimedia Commons (Public Domain)",
    sourceUrl: "https://commons.wikimedia.org/wiki/Category:Moland_kirke",
    personIds: ["torgrim-olson-morken", "martin-adolf-morken"],
  },

  // concordia confirmation classes, original churchbook scans & landmarks
  {
    id: "art-concordia-confirm-1898",
    title: "1898 Concordia First Confirmation Class (Alden Juve, age 15)",
    description:
      "Earliest known photograph of Alden Oberlin Juve (seated front-left) alongside Annie Boen (Edna's older sister) in Concordia's inaugural confirmation class.",
    artifactType: "photo",
    blobUrl: blob("concordia-confirm-1898")?.url,
    blobPathname: blob("concordia-confirm-1898")?.pathname,
    mimeType: "image/jpeg",
    year: 1898,
    dateText: "April 3, 1898",
    place: "Concordia Lutheran Church, Clay County, Minnesota",
    repository: "Concordia Lutheran Church Archive",
    transcription:
      "Seated on floor (left): Alden Juve. Standing (3rd from left): Annie Boen. Pastor Bogstad's First Confirmation Class of 1898.",
    analysis:
      "Extraordinary double-branch artifact capturing teenage Alden Juve in the same church class as Edna Boen's sister Annie years before Alden & Edna married.",
    sourceUrl:
      "https://www.concordianews.org/congregation/history/confirmation/1898a.htm",
    personIds: [
      "alden-oberlin-juve",
      "john-o-juve",
      "anna-karine-juve",
      "peder-olsen-boen",
      "gro-tveten-boen",
    ],
  },
  {
    id: "art-concordia-confirm-1898-book",
    title: "Original 1898 Concordia Churchbook Register (Alden Juve Entry #20)",
    description:
      "Handwritten ministerial ledger confirming Alden Oberlin Juve's exact birth date (Oct 29, 1882) and parents John & Karine Juve.",
    artifactType: "document",
    blobUrl: blob("concordia-confirm-1898-book")?.url,
    blobPathname: blob("concordia-confirm-1898-book")?.pathname,
    mimeType: "image/jpeg",
    year: 1898,
    dateText: "April 3, 1898",
    place: "Concordia Lutheran Church, Clay County, Minnesota",
    repository: "Concordia Lutheran Church Archive",
    transcription:
      "#20: Alden Oberlin Juve | Born: 29 Oct 1882 | Parents: John & Karine Juve | Knowledge: very good.\n#3: Anna Isabel Boen | Born: 2 Aug 1882 | Parents: Peder O & Gro Boen | Knowledge: good.",
    analysis:
      "Primary handwritten churchbook scan that definitively corrected Alden's birth date from Nov 1882 to October 29, 1882.",
    sourceUrl:
      "https://www.concordianews.org/congregation/history/confirmation/1898a.htm",
    personIds: ["alden-oberlin-juve", "john-o-juve", "anna-karine-juve"],
  },
  {
    id: "art-concordia-confirm-1899",
    title: "1899 Concordia Confirmation Class (Martin Adolph Morken)",
    description:
      "Confirmation class portrait with Pastor H. B. Kildahl including 14-year-old Martin Adolph Morken (baptized May 24, 1885).",
    artifactType: "photo",
    blobUrl: blob("concordia-confirm-1899")?.url,
    blobPathname: blob("concordia-confirm-1899")?.pathname,
    mimeType: "image/jpeg",
    year: 1899,
    dateText: "October 29, 1899",
    place: "Concordia Lutheran Church, Clay County, Minnesota",
    repository: "Concordia Lutheran Church Archive",
    transcription:
      "Confirmand #5: Martin Adolph Morken, age 14, baptized 24 May 1885, parents T. O. & Mina Augusta Morken, Knowledge: very good.",
    sourceUrl:
      "https://www.concordianews.org/congregation/history/confirmation/1899.htm",
    personIds: [
      "martin-adolf-morken",
      "torgrim-olson-morken",
      "mina-augusta-morken",
    ],
  },
  {
    id: "art-concordia-confirm-1904",
    title: "1904 Concordia Confirmation Class (Edna Elenora Boen, age 15)",
    description:
      "Rare teenage portrait of Edna Elenora Boen (standing 4th from left) in Pastor Bondahl's August 1904 confirmation class.",
    artifactType: "photo",
    blobUrl: blob("concordia-confirm-1904")?.url,
    blobPathname: blob("concordia-confirm-1904")?.pathname,
    mimeType: "image/jpeg",
    year: 1904,
    dateText: "August 21, 1904",
    place: "Concordia Lutheran Church, Clay County, Minnesota",
    repository: "Concordia Lutheran Church Archive",
    transcription:
      "Standing (4th from left): Edna Boen. Churchbook #12: Edna Elenora Boen, 15 yrs old, parents Peder O & Gro Boen, Birthplace: Moorhead MN, Knowledge: good.",
    sourceUrl:
      "https://www.concordianews.org/congregation/history/confirmation/1904.htm",
    personIds: ["edna-elenora-juve", "peder-olsen-boen", "gro-tveten-boen"],
  },
  {
    id: "art-concordia-confirm-1904-book",
    title: "1904 Concordia Churchbook Scan (Edna Elenora Boen Entry #12)",
    description:
      "Original handwritten parish confirmation page recording Edna Elenora Boen's birthplace and parents Peder O. & Gro Boen.",
    artifactType: "document",
    blobUrl: blob("concordia-confirm-1904-book")?.url,
    blobPathname: blob("concordia-confirm-1904-book")?.pathname,
    mimeType: "image/jpeg",
    year: 1904,
    dateText: "August 21, 1904",
    place: "Concordia Lutheran Church, Clay County, Minnesota",
    repository: "Concordia Lutheran Church Archive",
    sourceUrl:
      "https://www.concordianews.org/congregation/history/confirmation/1904.htm",
    personIds: ["edna-elenora-juve", "peder-olsen-boen", "gro-tveten-boen"],
  },
  {
    id: "art-old-concordia-church-1884",
    title: "Old Concordia Lutheran Church Sanctuary (Built 1884)",
    description:
      "Original $3,100 prairie church built by charter members Ole Johnson Juve, Andreas G. Kassenborg, and Torgrim O. Morken.",
    artifactType: "photo",
    blobUrl: blob("old-concordia-church-1884")?.url,
    blobPathname: blob("old-concordia-church-1884")?.pathname,
    mimeType: "image/jpeg",
    year: 1884,
    dateText: "Built 1884",
    place: "Moland Township, Clay County, Minnesota",
    repository: "Concordia Historical Archive",
    sourceUrl: "https://www.concordianews.org/images/cc/photos/cc11.htm",
    personIds: [
      "ole-johnson-juve",
      "andreas-gulbrandson-kassenborg",
      "torgrim-olson-morken",
      "alden-oberlin-juve",
      "edna-elenora-juve",
      "gordon-juve",
      "mildred-juve",
    ],
  },
  {
    id: "art-kassenborg-block-1923",
    title: "Kassenborg Block (Built 1898) — 1923 Downtown Moorhead Survey",
    description:
      "1923 O. E. Flaten archival photograph of the red-brick commercial block built by Andreas G. Kassenborg at Main Ave & 4th St, Moorhead.",
    artifactType: "photo",
    blobUrl: blob("kassenborg-block-1923")?.url,
    blobPathname: blob("kassenborg-block-1923")?.pathname,
    mimeType: "image/jpeg",
    year: 1923,
    dateText: "1923 (built 1897–1898)",
    place: "315 Main Ave, Moorhead, Minnesota",
    repository: "Historical & Cultural Society of Clay County",
    analysis:
      "Topped with a zinc parapet reading 'Kassenborg Block 1898', this building remained in Kassenborg family ownership until the 1950s and is the sole 19th-century downtown Moorhead block to survive 1970s Urban Renewal.",
    sourceUrl:
      "https://www.thefmextra.com/2025-development-report-a-stellar-year/",
    personIds: [
      "andreas-gulbrandson-kassenborg",
      "tone-kragnes",
      "anna-karine-juve",
      "mina-augusta-morken",
    ],
  },
  {
    id: "art-concordia-college-trustee-1895",
    title: "1895–1896 Concordia College Catalog — Founding Board of Trustees",
    description:
      "Original printed catalog page listing A. G. Kassenborg (and brother-in-law A. O. Kragnes) on Concordia College's founding Board of Trustees.",
    artifactType: "document",
    blobUrl: blob("concordia-college-trustee-1895")?.url,
    blobPathname: blob("concordia-college-trustee-1895")?.pathname,
    mimeType: "image/jpeg",
    year: 1895,
    dateText: "1895–1896",
    place: "Moorhead, Clay County, Minnesota",
    repository: "Concordia College Archives / Digital Horizons",
    transcription:
      "ARTICLE IX: The names and places of residence of the first board of trustees are as follows: ... 5. A. G. Kassenborg, Kragnes, Minn. ... 10. A. O. Kragnes, Kragnes, Minn.",
    analysis:
      "Primary institutional record proving Andreas Gulbrandson Kassenborg helped found Concordia College in Moorhead (established 1891).",
    sourceUrl:
      "https://digitalhorizonsonline.org/digital/collection/p16921coll17/id/254/",
    personIds: ["andreas-gulbrandson-kassenborg", "tone-kragnes"],
  },
  {
    id: "art-stone-church-houston",
    title: "Historic Stone Church (1866), Houston County, MN",
    description:
      "1972 Minnesota Historical Society photograph of the limestone 'mother church' of Concordia Lutheran, where Olav Kragnes, Astri Kassenborg, and Gunhild Juve rest.",
    artifactType: "photo",
    blobUrl: blob("stone-church-houston-1972")?.url,
    blobPathname: blob("stone-church-houston-1972")?.pathname,
    mimeType: "image/jpeg",
    year: 1972,
    dateText: "Built 1866 (photo 1972)",
    place: "Houston / Sheldon Township, Houston County, Minnesota",
    repository: "Minnesota Historical Society / LakesNWoods",
    analysis:
      "Built of local limestone with the township line running up the center aisle; three of Will's pioneer couples (Juve, Kragnes, Kassenborg) are buried one spouse here and one spouse at Concordia in Clay County.",
    sourceUrl:
      "https://www.concordianews.org/congregation/history/stonechurch.htm",
    personIds: [
      "olav-aamundsson-kragnes",
      "kari-mikkelsdotter-holte",
      "gunhild-olavsdatter-kragnes-juve",
      "ole-johnson-juve",
      "astri-andersdatter-kassenborg",
      "gulbrand-kassenborg",
    ],
  },
  {
    id: "art-keene-lutheran-cemetery",
    title: "Keene Lutheran Cemetery, Keene Township, MN",
    description:
      "Rural Clay County pioneer cemetery holding Christian & Mathia Sather, Matthias & Otillia Sather, and their children.",
    artifactType: "gravestone",
    blobUrl: blob("keene-lutheran-cemetery")?.url,
    blobPathname: blob("keene-lutheran-cemetery")?.pathname,
    mimeType: "image/jpeg",
    year: 2011,
    dateText: "Established 1886",
    place: "Keene Township, rural Ulen, Clay County, Minnesota",
    repository: "Find a Grave (#1528021)",
    sourceUrl:
      "https://www.findagrave.com/cemetery/1528021/keene-lutheran-cemetery",
    personIds: [
      "christian-johannesen-aastad-sather",
      "mathia-bjorklien",
      "matthias-sather",
      "otillia-sather",
      "alma-sather",
      "mabel-sather",
    ],
  },

  // verified headstones — sather, garden & juve
  {
    id: "art-carl-sather-gravestone",
    title: "Carl John Sather Gravestone — Moorhead Memorial Gardens",
    description: "Headstone of Carl John Sather (Dec 13, 1900 – Sep 13, 1994).",
    artifactType: "gravestone",
    blobUrl: blob("carl-sather-gravestone")?.url,
    blobPathname: blob("carl-sather-gravestone")?.pathname,
    mimeType: "image/jpeg",
    year: 1994,
    dateText: "1900 – 1994",
    place: "Moorhead Memorial Gardens, Moorhead, Minnesota",
    repository: "Find a Grave (#145458313)",
    sourceUrl: "https://www.findagrave.com/memorial/145458313/carl_john-sather",
    personIds: ["carl-sather", "bernice-sather"],
  },
  {
    id: "art-bernice-sather-gravestone",
    title: "Bernice (Garden) Sather Gravestone — Moorhead Memorial Gardens",
    description: "Headstone of Bernice Sather (Jan 23, 1908 – Mar 12, 2010).",
    artifactType: "gravestone",
    blobUrl: blob("bernice-sather-gravestone")?.url,
    blobPathname: blob("bernice-sather-gravestone")?.pathname,
    mimeType: "image/jpeg",
    year: 2010,
    dateText: "1908 – 2010",
    place: "Moorhead Memorial Gardens, Moorhead, Minnesota",
    repository: "Find a Grave (#114416420)",
    sourceUrl: "https://www.findagrave.com/memorial/114416420/bernice-sather",
    personIds: ["bernice-sather", "carl-sather"],
  },
  {
    id: "art-christian-sather-gravestone",
    title: "Christian Johannesen Sather Gravestone — Keene Cemetery",
    description:
      "Headstone of immigrant pioneer Christian Sather (1837–1915) at Keene Lutheran Cemetery.",
    artifactType: "gravestone",
    blobUrl: blob("christian-sather-gravestone")?.url,
    blobPathname: blob("christian-sather-gravestone")?.pathname,
    mimeType: "image/jpeg",
    year: 1915,
    dateText: "1837 – 1915",
    place: "Keene Lutheran Cemetery, Ulen, Minnesota",
    repository: "Find a Grave (#78632588)",
    sourceUrl:
      "https://www.findagrave.com/memorial/78632588/christian_johannesen-sather",
    personIds: ["christian-johannesen-aastad-sather", "mathia-bjorklien"],
  },
  {
    id: "art-edwin-garden-gravestone",
    title: "Edwin J. & Mary (Ose) Garden Gravestone — Ness Cemetery",
    description:
      "Headstone verifying Edwin J. Garden (1885–1956) and Mary Ose Garden (1887–1961) at Ness Lutheran Cemetery.",
    artifactType: "gravestone",
    blobUrl: blob("edwin-garden-gravestone")?.url,
    blobPathname: blob("edwin-garden-gravestone")?.pathname,
    mimeType: "image/jpeg",
    year: 1956,
    dateText: "1885 – 1956",
    place: "Ness Lutheran Cemetery, Gary, Norman County, Minnesota",
    repository: "Find a Grave (#59331945)",
    analysis:
      "Physical gravestone confirming Edwin died in 1956 (resolving the transposed '1965' typo in earlier family notes).",
    sourceUrl: "https://www.findagrave.com/memorial/59331945/edwin-garden",
    personIds: ["edwin-garden", "mary-garden"],
  },
  {
    id: "art-johannes-garden-gravestone",
    title: "Johannes Larson & Ingeborg Garden Gravestone — Ness Cemetery",
    description:
      "Headstone of Norwegian pioneers Johannes L. Garden (1838–1926) and Ingeborg Mahlum Garden (1851–1926).",
    artifactType: "gravestone",
    blobUrl: blob("johannes-garden-gravestone")?.url,
    blobPathname: blob("johannes-garden-gravestone")?.pathname,
    mimeType: "image/jpeg",
    year: 1926,
    dateText: "1838 – 1926",
    place: "Ness Lutheran Cemetery, Gary, Norman County, Minnesota",
    repository: "Find a Grave (#59331821)",
    sourceUrl:
      "https://www.findagrave.com/memorial/59331821/johanes_larson-garden",
    personIds: ["johannes-larsen-garden", "ingeborg-mahlum-garden"],
  },
  {
    id: "art-gordon-juve-gravestone",
    title: "Gordon Kenneth & Mildred (Morken) Juve Gravestone — Concordia",
    description:
      "Joint monument of Century Farm operators Gordon (1914–1992) and Mildred (1919–2002) Juve.",
    artifactType: "gravestone",
    blobUrl: blob("gordon-juve-gravestone")?.url,
    blobPathname: blob("gordon-juve-gravestone")?.pathname,
    mimeType: "image/jpeg",
    year: 1992,
    dateText: "1914 – 2002",
    place: "Concordia Cemetery, Glyndon, Clay County, Minnesota",
    repository: "Find a Grave (#40918054)",
    sourceUrl:
      "https://www.findagrave.com/memorial/40918054/gordon_kenneth-juve",
    personIds: ["gordon-juve", "mildred-juve"],
  },
  {
    id: "art-alden-juve-gravestone",
    title: "Alden Oberlin & Edna (Boen) Juve Gravestone — Concordia",
    description:
      "Monument of Alden (1882–1956) and Edna Elenora Boen Juve (1889–1981) at Concordia Cemetery.",
    artifactType: "gravestone",
    blobUrl: blob("alden-juve-gravestone")?.url,
    blobPathname: blob("alden-juve-gravestone")?.pathname,
    mimeType: "image/jpeg",
    year: 1956,
    dateText: "1882 – 1981",
    place: "Concordia Cemetery, Glyndon, Clay County, Minnesota",
    repository: "Find a Grave (#41003447)",
    sourceUrl:
      "https://www.findagrave.com/memorial/41003447/alden_oberlin-juve",
    personIds: ["alden-oberlin-juve", "edna-elenora-juve"],
  },
  {
    id: "art-andreas-kassenborg-gravestone",
    title: "Andreas G. & Tone (Kragnes) Kassenborg Monument — Concordia",
    description:
      "Monument of Kassenborg Block builder Andreas G. Kassenborg (1836–1913) and Tone Kragnes (1834–1921).",
    artifactType: "gravestone",
    blobUrl: blob("andreas-kassenborg-gravestone")?.url,
    blobPathname: blob("andreas-kassenborg-gravestone")?.pathname,
    mimeType: "image/jpeg",
    year: 1913,
    dateText: "1836 – 1913",
    place: "Concordia Cemetery, Glyndon, Clay County, Minnesota",
    repository: "Find a Grave (#58265687)",
    sourceUrl:
      "https://www.findagrave.com/memorial/58265687/andreas_gulbrandson-kassenborg",
    personIds: ["andreas-gulbrandson-kassenborg", "tone-kragnes"],
  },
  {
    id: "art-torgrim-morken-gravestone",
    title: "Torgrim Olson & Mina (Kassenborg) Morken Monument — Concordia",
    description:
      "Headstone of Morken Township founder Torgrim O. Morken (1846–1908) and Mina Augusta Kassenborg (1860–1937).",
    artifactType: "gravestone",
    blobUrl: blob("torgrim-morken-gravestone")?.url,
    blobPathname: blob("torgrim-morken-gravestone")?.pathname,
    mimeType: "image/jpeg",
    year: 1908,
    dateText: "1846 – 1908",
    place: "Concordia Cemetery, Glyndon, Clay County, Minnesota",
    repository: "Find a Grave (#54285362)",
    sourceUrl:
      "https://www.findagrave.com/memorial/54285362/torgrim_olson-morken",
    personIds: ["torgrim-olson-morken", "mina-augusta-morken"],
  },
  {
    id: "art-peder-boen-gravestone",
    title: "Peder Olsen & Gro (Tveten) Boen Gravestone — Concordia",
    description:
      "Headstone of Bark Rjukan immigrants Peder Olsen Boen (1842–1930) and Gro Tveten Boen (1848–1922).",
    artifactType: "gravestone",
    blobUrl: blob("peder-boen-gravestone")?.url,
    blobPathname: blob("peder-boen-gravestone")?.pathname,
    mimeType: "image/jpeg",
    year: 1930,
    dateText: "1842 – 1930",
    place: "Concordia Cemetery, Glyndon, Clay County, Minnesota",
    repository: "Find a Grave (#51749217)",
    sourceUrl: "https://www.findagrave.com/memorial/51749217/peder_olson-boen",
    personIds: ["peder-olsen-boen", "gro-tveten-boen"],
  },
  {
    id: "art-gunhild-juve-gravestone",
    title: "Gunhild Olavsdatter (Kragnes) Juve Gravestone — Stone Church",
    description:
      "Monument at Stone Church Cemetery in Houston County marking Gunhild Juve (1828–1922).",
    artifactType: "gravestone",
    blobUrl: blob("gunhild-juve-gravestone")?.url,
    blobPathname: blob("gunhild-juve-gravestone")?.pathname,
    mimeType: "image/jpeg",
    year: 1922,
    dateText: "1828 – 1922",
    place: "Stone Church Cemetery, Houston County, Minnesota",
    repository: "Find a Grave (#153959835)",
    sourceUrl:
      "https://www.findagrave.com/memorial/153959835/gunhild_olavsdatter-juve",
    personIds: ["gunhild-olavsdatter-kragnes-juve", "ole-johnson-juve"],
  },

  // sparks archival 1950 nara census sheets, 19th-c portraits & ky settlement map
  {
    id: "art-sparks-1950-census-rockwall",
    title:
      "1950 U.S. Federal Census — Dr. Sherman & Billie June Sparks (Rockwall, TX)",
    description:
      "Original handwritten National Archives census sheet (ED 199-2, Sheet 6, Lines 18–22) enumerated April 3, 1950 on Washington St., Rockwall, TX.",
    artifactType: "census",
    blobUrl: blob("sparks-1950-census-rockwall")?.url,
    blobPathname: blob("sparks-1950-census-rockwall")?.pathname,
    mimeType: "image/jpeg",
    year: 1950,
    dateText: "April 3, 1950",
    place: "Washington St., Rockwall, Rockwall County, Texas",
    repository: "National Archives (NARA 1950 Census, Schedule #6030783)",
    transcription:
      "Line 18 (Sample Line): Sparks, Sherman P. | Head | M | 41 | Mar | Illinois | 84 hrs | Physician – Surgeon | C-5 (5+ yrs college) | 52 wks | $2,341.\nLine 19: Billie J. | Wife | F | 23 | Mar | Texas | Keeping house.\nLine 20: James E. | Son | M | 17 | Illinois.\nLine 21: Randall P. | Son | M | 2 | Texas.\nLine 22: Robert D. | Son | M | 1 | Texas.",
    analysis:
      "Gold-standard primary census scan establishing Billie June Wester's birth year (c. 1926–1927) and Texas birthplace, documenting Dr. Sherman's 84-hour country doctor workweek, and capturing 2-year-old Dr. Randal Paul Sparks.",
    sourceUrl: "https://1950census.archives.gov/",
    personIds: [
      "sherman-paul-sparks",
      "billie-june-wester-sparks",
      "randal-paul-sparks",
      "robert-dale-sparks",
    ],
  },
  {
    id: "art-sparks-1950-census-urbana",
    title: "1950 U.S. Federal Census — Nancy J. Sparks (Urbana, IL)",
    description:
      "Original handwritten National Archives census sheet (ED 10-61, Sheet 17, Line 25) enumerated April 10, 1950 at 205 E. Illinois St., Urbana, IL.",
    artifactType: "census",
    blobUrl: blob("sparks-1950-census-urbana")?.url,
    blobPathname: blob("sparks-1950-census-urbana")?.pathname,
    mimeType: "image/jpeg",
    year: 1950,
    dateText: "April 10, 1950",
    place: "205 E. Illinois St., Urbana, Champaign County, Illinois",
    repository: "National Archives (NARA 1950 Census, Schedule #1185273)",
    transcription:
      "Line 25: Sparks, Nancy J. | Head | W | F | 74 | Widowed | Illinois | Keeping house & Self-employed Masseur (6 hrs/wk).",
    analysis:
      "Identifies Dr. Sherman Paul Sparks's mother Nancy J. (Peters) Sparks (b. c. 1875–76, IL) at the family's long-time Urbana address and proves Ernest Melvin Sparks passed away between 1930 and April 10, 1950.",
    sourceUrl: "https://1950census.archives.gov/",
    personIds: [
      "nancy-j-sparks",
      "ernest-melvin-sparks",
      "sherman-paul-sparks",
    ],
  },
  {
    id: "art-bateman-sparks-portrait",
    title: "Bateman R. Sparks (1841–1918) — Civil War Veteran Portrait",
    description:
      "19th-century portrait of Union Civil War veteran Bateman R. Sparks (Co. A, 54th IL Infantry), preserved by his grandson Dr. Sherman Sparks and published on the cover of The Sparks Quarterly #95.",
    artifactType: "photo",
    blobUrl: blob("bateman-sparks-portrait")?.url,
    blobPathname: blob("bateman-sparks-portrait")?.pathname,
    mimeType: "image/jpeg",
    year: 1890,
    dateText: "c. 1880s–1890s",
    place: "Cumberland County, Illinois",
    repository: "Sparks Family Association (Quarterly #95 Cover)",
    analysis:
      "Direct family heirloom portrait submitted by Dr. Sherman P. Sparks in 1975 alongside Bateman's Civil War capture account.",
    sourceUrl:
      "https://sparksfamilyassn.org/php/view_pages.php?article=095Cover",
    personIds: ["bateman-r-sparks", "sherman-paul-sparks"],
  },
  {
    id: "art-catherine-habermeir-portrait",
    title: "Catherine E. (Habermeir) Sparks Portrait",
    description:
      "Archival portrait of Catherine E. Habermeir (b. c. 1846, Vigo Co., IN), 1st wife of Bateman R. Sparks and mother of Ernest Melvin Sparks.",
    artifactType: "photo",
    blobUrl: blob("catherine-habermeir-portrait")?.url,
    blobPathname: blob("catherine-habermeir-portrait")?.pathname,
    mimeType: "image/jpeg",
    year: 1875,
    dateText: "c. 1870s",
    place: "Vigo County, Indiana",
    repository: "Sparks Family Association (Quarterly #140, p. 3152)",
    sourceUrl: "https://sparksfamilyassn.org/php/view_pages.php?article=140A",
    personIds: [
      "catherine-habermeir-sparks",
      "john-habermeyer",
      "adaline-habermeyer",
    ],
  },
  {
    id: "art-ernest-sparks-brothers",
    title: "Ernest Melvin Sparks with Brothers George A. & John E. Sparks",
    description:
      "Historic studio portrait of the three surviving sons of Bateman R. Sparks and Catherine E. Habermeir, supplied by Dr. Sherman Paul Sparks.",
    artifactType: "photo",
    blobUrl: blob("ernest-sparks-brothers-portrait")?.url,
    blobPathname: blob("ernest-sparks-brothers-portrait")?.pathname,
    mimeType: "image/jpeg",
    year: 1900,
    dateText: "c. 1895–1905",
    place: "Illinois / Indiana",
    repository: "Sparks Family Association (Quarterly #140, p. 3153)",
    sourceUrl: "https://sparksfamilyassn.org/php/view_pages.php?article=140A",
    personIds: [
      "ernest-melvin-sparks",
      "bateman-r-sparks",
      "catherine-habermeir-sparks",
    ],
  },
  {
    id: "art-hannah-sparks-christy",
    title: "Hannah Griffey (Sparks) Christy (1829–1909) & Henry Christy",
    description:
      "Cover portrait from Bateman Sparks's family album showing his older sister Hannah (Sparks) Christy and her husband Henry.",
    artifactType: "photo",
    blobUrl: blob("hannah-sparks-christy-portrait")?.url,
    blobPathname: blob("hannah-sparks-christy-portrait")?.pathname,
    mimeType: "image/jpeg",
    year: 1885,
    dateText: "c. 1880s",
    place: "Vigo County, Indiana",
    repository: "Sparks Family Association (Quarterly #140 Cover)",
    sourceUrl:
      "https://sparksfamilyassn.org/php/view_pages.php?article=140Cover",
    personIds: [
      "hannah-sparks-christy",
      "ezra-sparks",
      "catherine-griffey-sparks",
    ],
  },
  {
    id: "art-isaac-sparks-family",
    title: "Isaac H. Sparks (1844–1917, 54th IL Infantry) & Family",
    description:
      "Portrait of Bateman's younger brother and Civil War comrade Isaac H. Sparks with wife Nancy Jane Scott and daughter Cora.",
    artifactType: "photo",
    blobUrl: blob("isaac-sparks-family-portrait")?.url,
    blobPathname: blob("isaac-sparks-family-portrait")?.pathname,
    mimeType: "image/jpeg",
    year: 1880,
    dateText: "c. 1870s–1880s",
    place: "Illinois",
    repository: "Sparks Family Association (Quarterly #140, p. 3155)",
    sourceUrl: "https://sparksfamilyassn.org/php/view_pages.php?article=140A",
    personIds: ["isaac-h-sparks", "bateman-r-sparks", "ezra-sparks"],
  },
  {
    id: "art-walter-sparks-ky-map",
    title:
      "Map of Walter Sparks's Kentucky Frontier Settlement (Broad Run / Floyds Fork)",
    description:
      "Historical land-tract map showing Walter Sparks's Jefferson County, Kentucky settlement along Broad Run and Back Run of Floyds Fork (1785–1835).",
    artifactType: "document",
    blobUrl: blob("walter-sparks-ky-map")?.url,
    blobPathname: blob("walter-sparks-ky-map")?.pathname,
    mimeType: "image/jpeg",
    year: 1790,
    dateText: "1785 – 1835",
    place: "Jefferson County, Kentucky",
    repository: "Sparks Family Association (Quarterly #140, p. 3134)",
    analysis:
      "Visualizes the exact Kentucky frontier creeks where Revolutionary War patriot Walter Sparks settled and where Ezra Sparks purchased 75 acres (Deed Book W, p. 266) in 1824.",
    sourceUrl: "https://sparksfamilyassn.org/php/view_pages.php?article=140A",
    personIds: [
      "walter-sparks",
      "phoebe-sparks",
      "ezra-sparks",
      "catherine-griffey-sparks",
      "samuel-griffey",
      "hannah-ketchum-griffey",
    ],
  },
  {
    id: "art-col-richard-sparks-jr",
    title: "Col. Richard Sparks, Jr. ('Shantunte', c. 1757–1815) Portrait",
    description:
      "Historic portrait of Walter Sparks's brother — raised among the Shawnee after childhood capture, commander of Jefferson's 1806 Red River Expedition, and Colonel of the 2nd U.S. Infantry.",
    artifactType: "photo",
    blobUrl: blob("col-richard-sparks-jr-portrait")?.url,
    blobPathname: blob("col-richard-sparks-jr-portrait")?.pathname,
    mimeType: "image/jpeg",
    year: 1812,
    dateText: "c. 1812",
    place: "United States",
    repository: "Sparks Family Association (Quarterly #87 Cover)",
    sourceUrl:
      "https://sparksfamilyassn.org/php/view_pages.php?article=087Cover",
    personIds: ["col-richard-sparks-jr", "richard-sparks", "walter-sparks"],
  },

  // koopman, heathfield, luschen, bohlken, visser, panichi & rutar portraits & gravestones
  {
    id: "art-bohlken-couple-portrait",
    title: "Gerd Siefken ('Siefke') & Margaretha (Willms) Bohlken Portrait",
    description:
      "Historic couple portrait of Allison's Ostfriesland German 3x great-grandparents who sailed on the S.S. Hermann (1868) and homesteaded Preston Township, Plymouth County, Iowa.",
    artifactType: "photo",
    blobUrl: blob("siefke-margaretha-bohlken-portrait")?.url,
    blobPathname: blob("siefke-margaretha-bohlken-portrait")?.pathname,
    mimeType: "image/jpeg",
    year: 1895,
    dateText: "c. 1890s",
    place: "Plymouth County, Iowa",
    repository: "IAGenWeb Plymouth County Archive",
    analysis:
      "Preserves the faces of the Ostfriesland immigrant pioneers behind Allison's Luschen–Bohlken lineage — who built a sod house on the Iowa prairie, raised 13 children, and famously hosted the James Gang by mistake.",
    sourceUrl:
      "https://www.iagenweb.org/plymouth/Photos/BohlkenSiefkeMargarettogether.html",
    personIds: [
      "gerd-siefken-bohlken",
      "margaretha-willms-bohlken",
      "maria-louise-bohlken-luschen",
    ],
  },
  {
    id: "art-william-koopman-gravestone",
    title: "William Henry Koopman Gravestone — Old Woodlawn Cemetery",
    description:
      "Headstone of WWI 33rd Division veteran William Henry Koopman (1894–1960) in Pipestone, MN.",
    artifactType: "gravestone",
    blobUrl: blob("william-koopman-gravestone")?.url,
    blobPathname: blob("william-koopman-gravestone")?.pathname,
    mimeType: "image/jpeg",
    year: 1960,
    dateText: "1894 – 1960",
    place: "Old Woodlawn Cemetery, Pipestone, Minnesota",
    repository: "Find a Grave (#47504599)",
    sourceUrl:
      "https://www.findagrave.com/memorial/47504599/william-henry-koopman",
    personIds: ["william-henry-koopman", "margaret-luschen-koopman"],
  },
  {
    id: "art-margaret-koopman-gravestone",
    title: "Margaret Grace (Luschen) Koopman Gravestone — Old Woodlawn",
    description:
      "Headstone of Margaret Grace/Volga Luschen Koopman (1899–1983) in Pipestone, MN.",
    artifactType: "gravestone",
    blobUrl: blob("margaret-koopman-gravestone")?.url,
    blobPathname: blob("margaret-koopman-gravestone")?.pathname,
    mimeType: "image/jpeg",
    year: 1983,
    dateText: "1899 – 1983",
    place: "Old Woodlawn Cemetery, Pipestone, Minnesota",
    repository: "Find a Grave (#47504596)",
    sourceUrl:
      "https://www.findagrave.com/memorial/47504596/margaret-grace-koopman",
    personIds: ["margaret-luschen-koopman", "william-henry-koopman"],
  },
  {
    id: "art-henry-koopman-gravestone",
    title: "Henry Deadrick & Mary Emma (Heathfield) Koopman Gravestone",
    description:
      "Monument at Old Woodlawn Cemetery (Blk B, Lot 176) marking William Henry Koopman's parents.",
    artifactType: "gravestone",
    blobUrl: blob("henry-koopman-gravestone")?.url,
    blobPathname: blob("henry-koopman-gravestone")?.pathname,
    mimeType: "image/jpeg",
    year: 1908,
    dateText: "1863 – 1908",
    place: "Old Woodlawn Cemetery, Pipestone, Minnesota",
    repository: "Find a Grave (#47504594)",
    sourceUrl:
      "https://www.findagrave.com/memorial/47504594/henry-deadrick-koopman",
    personIds: ["henry-deadrick-koopman", "mary-emma-heathfield-koopman"],
  },
  {
    id: "art-charles-heathfield-gravestone",
    title: "Charles Heathfield (1828–1921, Gettysburg Veteran) Gravestone",
    description:
      "Headstone at Old Woodlawn Cemetery marking English immigrant and Union Civil War veteran Charles Heathfield.",
    artifactType: "gravestone",
    blobUrl: blob("charles-heathfield-gravestone")?.url,
    blobPathname: blob("charles-heathfield-gravestone")?.pathname,
    mimeType: "image/jpeg",
    year: 1921,
    dateText: "1828 – 1921",
    place: "Old Woodlawn Cemetery, Pipestone, Minnesota",
    repository: "Find a Grave (#47504155)",
    sourceUrl:
      "https://www.findagrave.com/memorial/47504155/charles-heathfield",
    personIds: ["charles-heathfield", "jane-giles-heathfield"],
  },
  {
    id: "art-jane-heathfield-gravestone",
    title: "Jane (Giles) Heathfield (1833–1930) Gravestone",
    description:
      "Headstone of Jane Giles Heathfield (aged 96) beside Charles at Old Woodlawn Cemetery.",
    artifactType: "gravestone",
    blobUrl: blob("jane-heathfield-gravestone")?.url,
    blobPathname: blob("jane-heathfield-gravestone")?.pathname,
    mimeType: "image/jpeg",
    year: 1930,
    dateText: "1833 – 1930",
    place: "Old Woodlawn Cemetery, Pipestone, Minnesota",
    repository: "Find a Grave (#47504158)",
    sourceUrl: "https://www.findagrave.com/memorial/47504158/jane-heathfield",
    personIds: ["jane-giles-heathfield", "charles-heathfield"],
  },
  {
    id: "art-gerhard-luschen-gravestone",
    title: "Gerhard ('Gert') Luschen (1874–1938) Gravestone — Le Mars, IA",
    description:
      "Headstone of Ostfriesland immigrant Gerhard Luschen at Le Mars Memorial Cemetery.",
    artifactType: "gravestone",
    blobUrl: blob("gerhard-luschen-gravestone")?.url,
    blobPathname: blob("gerhard-luschen-gravestone")?.pathname,
    mimeType: "image/jpeg",
    year: 1938,
    dateText: "1874 – 1938",
    place: "Le Mars Memorial Cemetery, Plymouth County, Iowa",
    repository: "Find a Grave (#70201206)",
    sourceUrl: "https://www.findagrave.com/memorial/70201206",
    personIds: ["gerhard-luschen", "maria-louise-bohlken-luschen"],
  },
  {
    id: "art-mary-luschen-gravestone",
    title: "Maria Louise ('Mary') Bohlken Luschen (1878–1926) Gravestone",
    description:
      "Headstone of Mary Louise (Bohlken) Luschen at Le Mars Memorial Cemetery.",
    artifactType: "gravestone",
    blobUrl: blob("mary-luschen-gravestone")?.url,
    blobPathname: blob("mary-luschen-gravestone")?.pathname,
    mimeType: "image/jpeg",
    year: 1926,
    dateText: "1878 – 1926",
    place: "Le Mars Memorial Cemetery, Plymouth County, Iowa",
    repository: "Find a Grave (#70201139)",
    sourceUrl: "https://www.findagrave.com/memorial/70201139",
    personIds: ["maria-louise-bohlken-luschen", "gerhard-luschen"],
  },
  {
    id: "art-isaac-visser-gravestone",
    title: "Isaac ('Izaäk') Visser (1868–1937) Gravestone — Doon, IA",
    description:
      "Headstone of Barendrecht, Netherlands immigrant Isaac Visser at Hillside Cemetery, Doon, Lyon County, Iowa.",
    artifactType: "gravestone",
    blobUrl: blob("isaac-visser-gravestone")?.url,
    blobPathname: blob("isaac-visser-gravestone")?.pathname,
    mimeType: "image/jpeg",
    year: 1937,
    dateText: "1868 – 1937",
    place: "Hillside Cemetery, Doon, Lyon County, Iowa",
    repository: "Find a Grave (#76696104)",
    sourceUrl: "https://www.findagrave.com/memorial/76696104/isaac-visser",
    personIds: [
      "isaac-visser",
      "bastiana-lems-visser",
      "henrietta-visser-jasper",
    ],
  },
  {
    id: "art-bastiana-visser-gravestone",
    title: "Bastiana (Lems) Visser (1870–1919) Gravestone — Doon, IA",
    description:
      "Headstone of Bastiana Lems Visser at Hillside Cemetery, Doon, Iowa.",
    artifactType: "gravestone",
    blobUrl: blob("bastiana-visser-gravestone")?.url,
    blobPathname: blob("bastiana-visser-gravestone")?.pathname,
    mimeType: "image/jpeg",
    year: 1919,
    dateText: "1870 – 1919",
    place: "Hillside Cemetery, Doon, Lyon County, Iowa",
    repository: "Find a Grave (#76696121)",
    sourceUrl: "https://www.findagrave.com/memorial/76696121/bastiana-visser",
    personIds: [
      "bastiana-lems-visser",
      "isaac-visser",
      "pleun-lems",
      "maria-de-jong-lems",
    ],
  },
  {
    id: "art-peter-panichi-portrait",
    title: "Peter Vincent Panichi (1927–2021) Portrait",
    description:
      "Portrait of WWII Navy veteran (Battle of Okinawa) Peter Vincent Panichi, older brother of Roseann (Panichi) Rutar.",
    artifactType: "photo",
    blobUrl: blob("peter-panichi-portrait")?.url,
    blobPathname: blob("peter-panichi-portrait")?.pathname,
    mimeType: "image/jpeg",
    year: 2021,
    dateText: "1927 – 2021",
    place: "Hibbing, St. Louis County, Minnesota",
    repository: "Dougherty Funeral Home of Hibbing",
    sourceUrl: "https://www.doughertyofhibbing.com/obituaries/peter-panichi",
    personIds: [
      "peter-vincent-panichi",
      "alipio-panichi",
      "rose-panichi",
      "roseann-panichi-rutar",
    ],
  },
  {
    id: "art-margaret-rutar-portrait",
    title: "Margaret A. (Rutar) Hermann (1929–2021) Portrait",
    description:
      "Portrait of Walter Ferdinand Rutar's older sister Margaret, whose 2021 obituary helped definitively verify Anthony & Wanda (Deleski) Rutar.",
    artifactType: "photo",
    blobUrl: blob("margaret-rutar-hermann-portrait")?.url,
    blobPathname: blob("margaret-rutar-hermann-portrait")?.pathname,
    mimeType: "image/jpeg",
    year: 2021,
    dateText: "1929 – 2021",
    place: "Hibbing, St. Louis County, Minnesota",
    repository: "Dougherty Funeral Home of Hibbing",
    sourceUrl: "https://www.doughertyofhibbing.com/obituaries/margaret-hermann",
    personIds: [
      "margaret-rutar-hermann",
      "anthony-rutar",
      "wanda-deleski-rutar",
      "walter-ferdinand-rutar",
    ],
  },
  {
    id: "art-steve-jasper-portrait",
    title: "Steven Len ('Steve') Jasper (1956–2026) Portrait",
    description:
      "Portrait of Audrey (Jasper) Koopman's youngest brother Steve Jasper, Holland City Engineer & volunteer firefighter.",
    artifactType: "photo",
    blobUrl: blob("steve-jasper-portrait")?.url,
    blobPathname: blob("steve-jasper-portrait")?.pathname,
    mimeType: "image/jpeg",
    year: 2026,
    dateText: "1956 – 2026",
    place: "Holland, Pipestone County, Minnesota",
    repository: "Hartquist Funeral Home",
    sourceUrl:
      "https://cdn.tukioswebsites.com/af2e52de-f32d-4e99-b3f4-b93f376a5225/original",
    personIds: [
      "steve-len-jasper",
      "donald-roy-jasper",
      "jeanette-slagter-jasper",
    ],
  },

  // additional pre-parsed, translated & ai-analyzed primary documents
  {
    id: "doc-1801-census-aastad",
    title: "1801 Norwegian National Census — Farm 0029 Aastad, Ringsaker",
    description:
      "First nominative national census of Norway capturing 4-year-old Johannes Monsen on his parents' Ringsaker farm.",
    artifactType: "census",
    mimeType: "text/plain",
    year: 1801,
    dateText: "February 1, 1801",
    place: "Farm 0029 Aastad, Ringsaker, Hedmark, Norway",
    repository:
      "Digitalarkivet — National Archives of Norway (bf01058234000764)",
    transcription:
      "Bosted land: 0029 Aastad (Ringsager, Veldre og Brottum). H.nr 01: 001 Mons Engebrethsen, 39, Huusbonde, Bonde og gaardbruger; 002 Anbiør Erichsdatter, 45, Hans kone; 003 Engebreth Monsen, 15; 004 Elsebeth Monsdatter, 11; 005 Erich Monsen, 9; 006 Johannes Monsen, 4.",
    translation:
      "Rural Farm 0029 Aastad, Ringsaker Parish. Household 01: Mons Engebrethsen (39, freeholder farmer, 1st marriage); wife Anbiør Erichsdatter (45); children Engebreth (15), Elsebeth (11), Erich (9), and Johannes Monsen (4).",
    analysis:
      "Extends the direct Sather/Aastad paternal line back into the mid-1700s in Ringsaker, identifying Mons Engebrethsen (b. c. 1762) and Anbiør Erichsdatter (b. c. 1756).",
    sourceUrl:
      "https://www.digitalarkivet.no/census/rural-residence/bf01058234000764",
    personIds: [
      "johannes-monsen-aastad",
      "mons-engebrethsen-aastad",
      "anbior-erichsdatter-aastad",
      "christian-johannesen-aastad-sather",
    ],
  },
  {
    id: "doc-1850-census-vigo-habermeyer",
    title:
      "1850 U.S. Federal Census — Lost Creek Twp, Vigo County, IN (pp. 162b–163a)",
    description:
      "Adjacent federal census pages showing German immigrants John & Adaline Habermeyer with 4-year-old Catharine right next door to Ezra Sparks and 10-year-old Bateman.",
    artifactType: "census",
    mimeType: "text/plain",
    year: 1850,
    dateText: "1850",
    place: "Lost Creek Township, Vigo County, Indiana",
    repository: "U.S. Census Bureau / USGenWeb",
    transcription:
      "p. 162b, Dwelling 24, Family 25: John Habermeyer, 46, M, Farmer, $500, Germany | Adaline, 28, F, Germany | Catharine, 4, F, Indiana | George, 2, M, Indiana.\np. 163a: Ezra Sparks & Catharin Sparks household including Batman [Bateman], 10, M, Indiana.",
    analysis:
      "Breakthrough neighbor proof establishing Catherine E. Habermeir's birth year (c. 1846, IN) and her German immigrant parents John & Adaline Habermeyer just one farm away from her future husband Bateman Sparks.",
    sourceUrl:
      "https://www.us-census.org/pub/usgenweb/census/in/vigo/1850/pg0162b.txt",
    personIds: [
      "catherine-habermeir-sparks",
      "john-habermeyer",
      "adaline-habermeyer",
      "bateman-r-sparks",
      "ezra-sparks",
      "catherine-griffey-sparks",
    ],
  },
  {
    id: "doc-1889-charles-heathfield-bio",
    title:
      "1889 Biographical Sketch — Charles Heathfield (Southwestern Minnesota)",
    description:
      "Published pioneer biography from the Illustrated Album of Biography of Southwestern Minnesota (1889, Part 104).",
    artifactType: "document",
    mimeType: "text/plain",
    year: 1889,
    dateText: "1889",
    place: "Fountain Prairie Township, Pipestone County, Minnesota",
    repository:
      "Illustrated Album of Biography of Southwestern Minnesota (1889)",
    transcription:
      "CHARLES HEATHFIELD resides on a fine farm on section 34, Fountain Prairie township, Pipestone county... Born in East Kent, England, January 5, 1828; parents John H. and Amy (Burbridge) Heathfield... Enlisted July 1861 in the 3rd New York Volunteer Infantry and re-enlisted in the 49th Wisconsin Infantry (discharged Sept 9, 1865)... Fought at Bull Run, South Mountain, Gettysburg, and Chickamauga... Married November 18, 1851 to Miss Jane Giles, native of East Kent, England; nine living children including Mary Emma.",
    analysis:
      "Cornerstone narrative linking Allison's Koopman line directly to East Kent, England (1798) and documenting Civil War combat at Gettysburg and Bull Run.",
    sourceUrl:
      "https://ldsgenealogy.com/MN/books/Illustrated-album-of-biography-of-Southwestern-Minnesota-containing-biographical-sketches-of-hundreds-of-prominent-old-settlers-History-of-Minnesota-embracing-an-account-of-early-exploration-part-104.htm",
    personIds: [
      "charles-heathfield",
      "jane-giles-heathfield",
      "john-h-heathfield",
      "amy-burbridge-heathfield",
      "mary-emma-heathfield-koopman",
    ],
  },
  {
    id: "doc-1900-buffalo-river-quilt",
    title: "1900 Buffalo River Pigeforening Autograph Quilt (Sather Block)",
    description:
      "Museum textile preserved by the Clay County Historical Society bearing the embroidered names of three Sather siblings.",
    artifactType: "document",
    mimeType: "text/plain",
    year: 1900,
    dateText: "November 3, 1900",
    place: "Buffalo River / Hitterdal, Clay County, Minnesota",
    repository: "Clay County Historical Society (Artifact #70.5)",
    transcription:
      "TOP BORDER: 'Denne quilt er syet af Buffalo River Menigheds Pigeforening. Og solgt den tredie November Nitten Hundrede Hos Olaus Jahr Clay Co. Minnesota.'\nROW 7, BLOCK 7: Ole C. Sather, Mabel Narverud, N. W. Kranz, Emma Sather, I. A. Skari, Miss Anna Mikkelson, Anna Sather, Sofia Mikkelson.",
    translation:
      "This quilt was sewn by the Buffalo River Congregation Young Women's Society, and sold the third of November 1900 at Olaus Jahr's home, Clay Co., Minnesota.",
    analysis:
      "Physical community heirloom linking three children of Christian & Mathia Sather together in Row 7, Block 7 — recorded less than three years before Emma's early death at age 21.",
    sourceUrl:
      "https://www.hcscconline.org/uploads/1/1/4/2/114274013/nov-dec02.pdf",
    personIds: [
      "ole-sather",
      "emma-sather",
      "anna-sather",
      "christian-johannesen-aastad-sather",
      "mathia-bjorklien",
    ],
  },
  {
    id: "doc-1926-mary-luschen-obit",
    title:
      "1926 & 1938 Le Mars Sentinel Obituaries — Gerhard & Mary (Bohlken) Luschen",
    description:
      "Contemporary Iowa newspaper obituaries linking Margaret (Luschen) Koopman directly to Gerhard Luschen and Siefke & Margaretha Bohlken.",
    artifactType: "obituary",
    mimeType: "text/plain",
    year: 1926,
    dateText: "Feb 9, 1926 & Jun 14, 1938",
    place: "Le Mars, Plymouth County, Iowa",
    repository: "Le Mars Semi-Weekly Sentinel / IAGenWeb",
    transcription:
      "1926: Mrs. Garrett (Gerhard) Luschen, of Pipestone Minn., died Saturday, February 6... born in Preston township August 14, 1878, daughter of Mr. and Mrs. Siefke Bohlken, pioneer settlers... Children: Mrs. Will Koopman, Henry, Clifford, Walter and Aileen.\n1938: Gert Luschen, 64, born in Germany, came to America at age 17... married to Mary Bohlken 39 years ago.",
    analysis:
      "Definitively links Allison's paternal great-grandmother Margaret Koopman ('Mrs. Will Koopman') to Gerhard Luschen and the Ostfriesland pioneer Bohlken family in Plymouth County, Iowa.",
    sourceUrl:
      "http://iagenweb.org/boards/plymouth/obituaries/index.cgi?read=390721",
    personIds: [
      "gerhard-luschen",
      "maria-louise-bohlken-luschen",
      "margaret-luschen-koopman",
      "gerd-siefken-bohlken",
      "margaretha-willms-bohlken",
    ],
  },
  {
    id: "doc-1950-census-rutar-hibbing",
    title:
      "1950 U.S. Federal Census & Pontem Cemetery Proof — Anthony & Wanda Rutar",
    description:
      "Triangulated primary proof linking Walter Ferdinand Rutar to parents Anthony & Wanda (Deleski) Rutar in Hibbing, MN.",
    artifactType: "census",
    mimeType: "text/plain",
    year: 1950,
    dateText: "April 1, 1950",
    place: "2225 1st Ave West, Hibbing, St. Louis County, Minnesota",
    repository: "1950 U.S. Census / City of Hibbing Maple Hill Pontem Registry",
    transcription:
      "1950 Census (2225 1st Ave West, Hibbing): Parents Tony & Wanda Rutar; children Josephine F. Jacobson, Anthony R. Rutar, Walter F. Rutar, Delores S. Rutar, Edward Rutar, Margaret A. Mayo, Florence Rutar.\nMaple Hill Pontem Registry: Anthony Rutar (d. 05/02/1963), Wanda Rutar (d. 12/19/1984), Walter Rutar (d. 05/13/2011); Alipio Panichi (d. 06/24/1966), Rose Panichi (d. 02/15/2003).",
    analysis:
      "Resolves Allison's last open great-grandparent pair to 8/8 verified by cross-linking the 1950 Hibbing household with sister Margaret (Rutar) Mayo Hermann's 2021 obituary and sister Delores's SSA SS-5 form.",
    sourceUrl: "https://hibbing.stlouis.mn.pontemsoftware.com/cmquery.php",
    personIds: [
      "walter-ferdinand-rutar",
      "anthony-rutar",
      "wanda-deleski-rutar",
      "margaret-rutar-hermann",
      "alipio-panichi",
      "rose-panichi",
    ],
  },
  {
    id: "doc-2026-harold-jasper-obit",
    title: "Obituary of Harold James Jasper (1932–2026) & MN Death Index Proof",
    description:
      "Primary obituary and state death index linking Donald Roy Jasper to parents James & Henrietta (Visser) Jasper and Barendrecht grandparents Isaac Visser & Bastiana Lems.",
    artifactType: "obituary",
    mimeType: "text/plain",
    year: 2026,
    dateText: "January 2026",
    place: "Edgerton, Pipestone County, Minnesota",
    repository: "Edgerton Burial Association / Minnesota Death Index",
    transcription:
      "Harold James Jasper, born Feb 23, 1932 to James and Henrietta (Visser) Jasper on their family farm west of Edgerton, MN... preceded in death by parents James and Henrietta; and siblings Don, Esther, Bernard, Bernice, and LeRoy.\nMN Death Index: JASPER, HENRIETTA, b. 21 Apr 1894 (mother: LEMS), d. 19 Apr 1968, Pipestone County, MN.",
    analysis:
      "Connects Donald Roy Jasper through James & Henrietta (Visser) Jasper straight back to Barendrecht, Zuid-Holland, Netherlands (Isaac Visser, Bastiana Lems, Pleun Lems, and Maria De Jong).",
    sourceUrl:
      "https://www.edgertonburialassociation.com/obituary/Harold-Jasper",
    personIds: [
      "donald-roy-jasper",
      "james-jasper",
      "henrietta-visser-jasper",
      "isaac-visser",
      "bastiana-lems-visser",
    ],
  },
];

export const EXTENDED_SOURCES: SeedSource[] = [
  {
    id: "src-1801-census-aastad",
    personId: "johannes-monsen-aastad",
    artifactId: "doc-1801-census-aastad",
    title: "1801 Norwegian National Census — Farm 0029 Aastad, Ringsaker",
    repository: "Digitalarkivet (National Archives of Norway)",
    citation:
      "AV/RA-EA-4070/J/Jd/L0011, bf01058234000764 — Mons Engebrethsen, Anbiør Erichsdatter & son Johannes (age 4)",
    url: "https://www.digitalarkivet.no/census/rural-residence/bf01058234000764",
  },
  {
    id: "src-1869-tinn-outmigration",
    personId: "peder-olsen-boen",
    title:
      "1869 Tinn Parish Out-Migration Register (Peder Olsen Bøen & Gro Jonsdatter)",
    repository: "Digitalarkivet (Norway)",
    citation:
      "Ministerialbok for Tinn prestegjeld 1857–1878, p. 371, Entries 4–6 (Apr 12, 1869 -> America)",
    url: "https://www.digitalarkivet.no/view/289/hu00000000165528",
  },
  {
    id: "src-concordia-college-1895",
    personId: "andreas-gulbrandson-kassenborg",
    artifactId: "art-concordia-college-trustee-1895",
    title: "1895–1896 Concordia College Catalog — First Board of Trustees",
    repository: "Concordia College Archives / Digital Horizons",
    citation: "Article IX, p. 38: A. G. Kassenborg & A. O. Kragnes",
    url: "https://digitalhorizonsonline.org/digital/collection/p16921coll17/id/254/",
  },
  {
    id: "src-1950-census-rockwall-sparks",
    personId: "sherman-paul-sparks",
    artifactId: "art-sparks-1950-census-rockwall",
    title: "1950 U.S. Federal Census — Rockwall, TX (ED 199-2, Sheet 6)",
    repository: "National Archives and Records Administration (NARA)",
    citation:
      "Schedule #6030783, Washington St., Apr 3, 1950 — Sherman P. (41), Billie J. (23, TX), James E. (17), Randall P. (2), Robert D. (1)",
    url: "https://1950census.archives.gov/",
  },
  {
    id: "src-1950-census-urbana-sparks",
    personId: "nancy-j-sparks",
    artifactId: "art-sparks-1950-census-urbana",
    title: "1950 U.S. Federal Census — Urbana, IL (ED 10-61, Sheet 17)",
    repository: "National Archives and Records Administration (NARA)",
    citation:
      "Schedule #1185273, 205 E. Illinois St., Apr 10, 1950 — Nancy J. Sparks (74, widowed, IL)",
    url: "https://1950census.archives.gov/",
  },
  {
    id: "src-1850-census-vigo-habermeyer",
    personId: "catherine-habermeir-sparks",
    artifactId: "doc-1850-census-vigo-habermeyer",
    title: "1850 U.S. Federal Census — Lost Creek Twp, Vigo County, IN",
    repository: "U.S. Census Bureau / USGenWeb",
    citation:
      "pp. 162b–163a: John (46) & Adaline (28) Habermeyer with Catharine (4), adjacent to Ezra & Batman Sparks",
    url: "https://www.us-census.org/pub/usgenweb/census/in/vigo/1850/pg0162b.txt",
  },
  {
    id: "src-sparks-quarterly-163b",
    personId: "elizabeth-sparks-ketchum",
    title:
      "The Sparks Quarterly #163B (Sep 1993) — Elizabeth 'Betsey' Sparks & Hannah Griffey",
    repository: "Sparks Family Association",
    citation:
      "Documents Samuel Ketchum, Moses Kuykendall, and Jefferson Co., KY deed naming Hannah Griffy as Betsey's daughter",
    url: "https://sparksfamilyassn.org/php/view_pages.php?article=163B",
  },
  {
    id: "src-cumberland-1853-church",
    personId: "ezra-sparks",
    title:
      "Cumberland County Illinois, 1843–1993 — Mt. Zion Baptist (1853) & Toledo UB (1907)",
    repository: "Internet Archive / Cumberland County Historical Society",
    citation:
      "Ezra Sparks Secretary (Aug 1853); B. R. Sparks founding trustee (1907)",
    url: "https://dn790006.ca.archive.org/0/items/cumberland1843county1993lindrich/cumberland1843county1993lindrich.pdf",
  },
  {
    id: "src-pipestone-marriage-1889",
    personId: "henry-deadrick-koopman",
    title: "Pipestone County Marriage Index — Book A, Page 263 (Dec 11, 1889)",
    repository: "Minnesota Official Marriage System / Genealogy Trails",
    citation:
      "Henry Koopmann & Mary J. Heathfield, Fountain Prairie Twp, Pipestone County, MN",
    url: "https://genealogytrails.com/minn/pipestone/marriages_records.html",
  },
  {
    id: "src-1889-heathfield-bio",
    personId: "charles-heathfield",
    artifactId: "doc-1889-charles-heathfield-bio",
    title:
      "Illustrated Album of Biography of Southwestern Minnesota (1889, Part 104)",
    repository: "LDSGenealogy / Minnesota Historical Archive",
    citation:
      "Charles Heathfield (b. Jan 5, 1828, East Kent, England), parents John H. & Amy Burbridge, Civil War 3rd NY & 49th WI Inf., wife Jane Giles",
    url: "https://ldsgenealogy.com/MN/books/Illustrated-album-of-biography-of-Southwestern-Minnesota-containing-biographical-sketches-of-hundreds-of-prominent-old-settlers-History-of-Minnesota-embracing-an-account-of-early-exploration-part-104.htm",
  },
  {
    id: "src-kent-parish-heathfield",
    personId: "john-h-heathfield",
    title:
      "Bethersden & Smarden, Kent Parish Registers — John Heathfield (Heffel)",
    repository: "WikiTree / FamilySearch (NNN8-LVW & NN69-NLZ)",
    citation:
      "Chr. Oct 28, 1798 Bethersden (parents Thomas & Amelia); m. Amy Burbridge Jun 27, 1820 Smarden",
    url: "https://www.wikitree.com/wiki/Heathfield-58",
  },
  {
    id: "src-bohlken-plymouth-ia",
    personId: "gerd-siefken-bohlken",
    artifactId: "art-bohlken-couple-portrait",
    title:
      "Siefke & Margaretha (Willms) Bohlken Family Archive & 1931 Obituary",
    repository: "IAGenWeb Plymouth County",
    citation:
      "S.S. Hermann arrival Nov 16, 1868; Jones Co. marriage Mar 2, 1872; Preston Twp homestead",
    url: "https://www.iagenweb.org/plymouth/Photos/BohlkenSiefkeMargarettogether.html",
  },
  {
    id: "src-luschen-obits-lemars",
    personId: "gerhard-luschen",
    artifactId: "doc-1926-mary-luschen-obit",
    title: "Le Mars Semi-Weekly Sentinel Obituaries (1926 & 1938)",
    repository: "IAGenWeb Plymouth County",
    citation:
      "Mary Louise (Bohlken) Luschen (Feb 9, 1926) & Gerhard 'Gert' Luschen (Jun 14, 1938)",
    url: "http://iagenweb.org/boards/plymouth/obituaries/index.cgi?read=390721",
  },
  {
    id: "src-harold-jasper-2026",
    personId: "james-jasper",
    artifactId: "doc-2026-harold-jasper-obit",
    title:
      "Harold James Jasper Obituary (Jan 2026) & Henrietta Jasper MN Death Index",
    repository: "Edgerton Burial Association / MN Death Index",
    citation:
      "Parents James & Henrietta (Visser) Jasper; Henrietta's mother's maiden name Lems",
    url: "https://www.edgertonburialassociation.com/obituary/Harold-Jasper",
  },
  {
    id: "src-visser-doon-fg",
    personId: "isaac-visser",
    artifactId: "art-isaac-visser-gravestone",
    title: "Find a Grave #76696104 & #76696121 — Isaac Visser & Bastiana Lems",
    repository: "Find a Grave (Hillside Cemetery, Doon, IA)",
    citation:
      "Barendrecht, Zuid-Holland origins; parents Hendrik Visser / Hendrika van Vuren & Pleun Lems / Maria De Jong",
    url: "https://www.findagrave.com/memorial/76696104/isaac-visser",
  },
  {
    id: "src-hibbing-pontem-cemetery",
    personId: "alipio-panichi",
    artifactId: "doc-1950-census-rutar-hibbing",
    title:
      "City of Hibbing Maple Hill Cemetery Pontem Registry & 1950 U.S. Census",
    repository: "City of Hibbing / U.S. Census Bureau",
    citation:
      "Official burial dates for Alipio (1966) & Rose (2003) Panichi and Anthony (1963), Wanda (1984) & Walter (2011) Rutar",
    url: "https://hibbing.stlouis.mn.pontemsoftware.com/cmquery.php",
  },
];
