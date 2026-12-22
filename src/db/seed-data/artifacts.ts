import blobManifest from "../blob-manifest.json";

const blob = (key: keyof typeof blobManifest) => blobManifest[key] ?? null;

export interface SeedArtifact {
  id: string;
  title: string;
  description: string;
  artifactType: string;
  blobUrl?: string | null;
  blobPathname?: string | null;
  mimeType: string;
  year?: number | null;
  dateText?: string | null;
  place?: string | null;
  repository?: string | null;
  transcription?: string | null;
  translation?: string | null;
  analysis?: string | null;
  sourceUrl?: string | null;
  personIds: string[];
}

export interface SeedSource {
  id: string;
  personId?: string | null;
  artifactId?: string | null;
  title: string;
  repository: string;
  citation?: string | null;
  url?: string | null;
  verified?: boolean;
}

export const ARTIFACTS: SeedArtifact[] = [
  // uploaded family & archival photographs (vercel blob)
  {
    id: "art-christian-mathea-portrait",
    title: "Christian & Mathia (Bjørklien) Sather Portrait",
    description:
      "Formal studio portrait of Norwegian immigrant pioneers Christian Johannesen Aastad Sather (1837–1915) and Mathia Bjørklien (1845–1933).",
    artifactType: "photo",
    blobUrl: blob("christian-mathea-sather")?.url,
    blobPathname: blob("christian-mathea-sather")?.pathname,
    mimeType: "image/jpeg",
    year: 1900,
    dateText: "c. 1895–1905",
    place: "Clay County, Minnesota",
    repository: "Sather Family Collection",
    analysis:
      "Foundational family photograph of the first Sather generation to emigrate from the Nordre Sæther farm in Brøttum, Ringsaker, Norway to Keene Township, Clay County, Minnesota.",
    personIds: ["christian-johannesen-aastad-sather", "mathia-bjorklien"],
  },
  {
    id: "art-christian-mathea-family",
    title: "Christian & Mathia Sather Family Gathering",
    description:
      "Historic family group portrait featuring Christian and Mathia Sather alongside their eight American-born children.",
    artifactType: "photo",
    blobUrl: blob("christian-mathea-sather-family")?.url,
    blobPathname: blob("christian-mathea-sather-family")?.pathname,
    mimeType: "image/jpeg",
    year: 1898,
    dateText: "c. 1898",
    place: "Keene Township, Clay County, Minnesota",
    repository: "Sather Family Collection",
    analysis:
      "Captures the full immigrant household prior to the deaths of Julius (1902) and Emma (1903), providing a visual benchmark for the first American-born Sather generation in Clay County.",
    personIds: [
      "christian-johannesen-aastad-sather",
      "mathia-bjorklien",
      "johannes-sather",
      "clara-sather",
      "julius-sather",
      "matthias-sather",
      "anton-sather",
      "ole-sather",
      "emma-sather",
      "anna-sather",
    ],
  },
  {
    id: "art-mathias-otillia-portrait",
    title: "Matthias & Otillia (Berg) Sather Portrait",
    description:
      "Portrait of Matthias ('Math') Sather (1874–1955) and his wife Otillia ('Tilla') Berg Sather (1876–1956).",
    artifactType: "photo",
    blobUrl: blob("mathias-otillia-sather")?.url,
    blobPathname: blob("mathias-otillia-sather")?.pathname,
    mimeType: "image/jpeg",
    year: 1925,
    dateText: "c. 1920s",
    place: "Clay County, Minnesota",
    repository: "Sather Family Collection",
    analysis:
      "Documents Will's 2x great-grandparents who farmed in Keene Township and are buried together at Keene Lutheran Cemetery.",
    personIds: ["matthias-sather", "otillia-sather"],
  },
  {
    id: "art-bernice-sather-portrait",
    title: "Bernice (Garden) Sather Portrait",
    description:
      "Portrait of Bernice (Garden) Sather (1908–2010), educator and matriarch who lived to age 102.",
    artifactType: "photo",
    blobUrl: blob("bernice-sather-portrait")?.url,
    blobPathname: blob("bernice-sather-portrait")?.pathname,
    mimeType: "image/jpeg",
    year: 2008,
    dateText: "c. 2008",
    place: "Moorhead, Minnesota",
    repository: "Wright Funeral Home Archive",
    sourceUrl: "https://www.wrightfuneral.com/obituaries/bernice-sather",
    analysis:
      "Accompanied her March 2010 obituary documenting 102 years of life, her B.A. and M.A. from Moorhead State College, and 94 living descendants across four generations.",
    personIds: ["bernice-sather"],
  },
  {
    id: "art-marilyn-klemetson-portrait",
    title: "Marilyn Orpha (Sather) Klemetson Portrait",
    description:
      "Portrait of Carl & Bernice's eldest daughter Marilyn Klemetson (1933–2012).",
    artifactType: "photo",
    blobUrl: blob("marilyn-klemetson-portrait")?.url,
    blobPathname: blob("marilyn-klemetson-portrait")?.pathname,
    mimeType: "image/jpeg",
    year: 2011,
    dateText: "c. 2011",
    place: "Moorhead, Minnesota",
    repository: "Wright Funeral Home Archive",
    sourceUrl: "https://www.wrightfuneral.com/obituaries/marilyn-o-klemetson",
    personIds: ["marilyn-sather"],
  },
  {
    id: "art-sylvia-burtness-portrait",
    title: "Sylvia C. (Sather) Burtness Portrait",
    description: "Portrait of Sylvia (Sather) Burtness (1937–2013).",
    artifactType: "photo",
    blobUrl: blob("sylvia-burtness-portrait")?.url,
    blobPathname: blob("sylvia-burtness-portrait")?.pathname,
    mimeType: "image/jpeg",
    year: 2012,
    dateText: "c. 2012",
    place: "Moorhead, Minnesota",
    repository: "Wright Funeral Home Archive",
    sourceUrl: "https://www.wrightfuneral.com/obituaries/sylvia-burtness",
    personIds: ["sylvia-sather"],
  },
  {
    id: "art-john-o-juve-gravestone",
    title: "John O. Juve Gravestone — Concordia Cemetery",
    description:
      "Carved stone monument at Concordia Cemetery (Section 2, Lane 20, Lot 9) marking the grave of John O. Juve (1854–1884), first town clerk of Kragnes Township.",
    artifactType: "gravestone",
    blobUrl: blob("john-o-juve-gravestone")?.url,
    blobPathname: blob("john-o-juve-gravestone")?.pathname,
    mimeType: "image/jpeg",
    year: 1884,
    dateText: "1884 (photographed 2009)",
    place: "Concordia Cemetery, Glyndon, Clay County, Minnesota",
    repository: "Find a Grave (#41515285)",
    transcription:
      "JOHN O. JUVE | Born Sept. 17, 1854 | Died Apr. 9, 1884 | Married July 23, 1881 to Anna Karine Kassenborg.",
    analysis:
      "Primary physical monument corroborating exact birth date (Sept 17, 1854), exact death date (Apr 9, 1884), and exact marriage date (July 23, 1881) to Anna Karine Kassenborg.",
    sourceUrl: "https://www.findagrave.com/memorial/41515285/john-o-juve",
    personIds: ["john-o-juve", "anna-karine-juve"],
  },
  {
    id: "art-concordia-cemetery",
    title: "Concordia Lutheran Cemetery — Moland Township",
    description:
      "Resting place of four generations of Will's Juve, Kassenborg, Morken, and Boen pioneer ancestors in Clay County, Minnesota.",
    artifactType: "gravestone",
    blobUrl: blob("concordia-cemetery")?.url,
    blobPathname: blob("concordia-cemetery")?.pathname,
    mimeType: "image/jpeg",
    year: 2021,
    dateText: "Established 1870s",
    place: "6637 80th Ave N, Glyndon, Clay County, Minnesota",
    repository: "Find a Grave (#2304548)",
    analysis:
      "Central ancestral cemetery for the Juve–Morken branch: holds Gordon & Mildred Juve, Alden & Edna Juve, Peder & Gro Boen, John O. Juve, Ole Johnson Juve, Andreas & Tone Kassenborg, Gulbrand Kassenborg, Kari Holte Kragnes, Martin & Emma Morken, and Torgrim & Mina Morken.",
    sourceUrl: "https://www.findagrave.com/cemetery/2304548/concordia-cemetery",
    personIds: [
      "gordon-juve",
      "mildred-juve",
      "alden-oberlin-juve",
      "edna-elenora-juve",
      "peder-olsen-boen",
      "gro-tveten-boen",
      "ole-johnson-juve",
      "andreas-gulbrandson-kassenborg",
      "tone-kragnes",
      "torgrim-olson-morken",
      "mina-augusta-morken",
      "martin-adolf-morken",
      "emma-morken",
    ],
  },
  {
    id: "art-ness-cemetery",
    title: "Ness Lutheran Cemetery — Waukon Township",
    description:
      "Rural Norman County churchyard where Bernice (Garden) Sather was baptized and where her parents and Garden grandparents are buried.",
    artifactType: "gravestone",
    blobUrl: blob("ness-lutheran-cemetery")?.url,
    blobPathname: blob("ness-lutheran-cemetery")?.pathname,
    mimeType: "image/jpeg",
    year: 2010,
    dateText: "Established 1880s",
    place: "Waukon Township, rural Gary, Norman County, Minnesota",
    repository: "Find a Grave (#1203900)",
    analysis:
      "Confirms the close-knit Norwegian Lutheran community around Gary, MN connecting the Garden and Ose families across multiple generations.",
    sourceUrl:
      "https://www.findagrave.com/cemetery/1203900/ness-lutheran-cemetery",
    personIds: [
      "edwin-garden",
      "mary-garden",
      "johannes-larsen-garden",
      "ingeborg-mahlum-garden",
      "bernice-sather",
    ],
  },
  {
    id: "art-sherman-sparks-1950",
    title: "Dr. Sherman Paul Sparks — Atomic Medicine Report (1950)",
    description:
      "Archival Fort Worth Star-Telegram photograph of Dr. Sherman Paul Sparks presenting his report after attending the Atomic Energy Commission school in California.",
    artifactType: "newspaper",
    blobUrl: blob("sherman-sparks-1950")?.url,
    blobPathname: blob("sherman-sparks-1950")?.pathname,
    mimeType: "image/jpeg",
    year: 1950,
    dateText: "April 27, 1950",
    place: "Fort Worth, Texas",
    repository: "UT Arlington Special Collections (AR406-6-2387)",
    transcription:
      "Dr. Sherman P. Sparks of Rockwall, who recently attended an Atomic Energy Commission school in California, reporting on atomic medicine at the Texas Association of Osteopathic Physicians and Surgeons convention in Fort Worth, April 27, 1950.",
    analysis:
      "Remarkable primary press photograph proving Dr. Sherman Sparks was at the cutting edge of early postwar radiation and nuclear medicine just four years after opening his country clinic in Rockwall.",
    sourceUrl:
      "https://mavmatrix.uta.edu/specialcollections_startelegram1950s/2601/",
    personIds: ["sherman-paul-sparks"],
  },
  {
    id: "art-sherman-billie-1952",
    title:
      "Dr. Sherman & Billie June Sparks Setting the 1952 Clinic Cornerstone",
    description:
      "Historic photograph of Dr. Sherman Paul Sparks, his wife Billie June (Wester) Sparks, and builder Johnnie Parigan laying the cornerstone for the rebuilt Sparks Clinic in Rockwall.",
    artifactType: "photo",
    blobUrl: blob("sherman-billie-sparks-1952-cornerstone")?.url,
    blobPathname: blob("sherman-billie-sparks-1952-cornerstone")?.pathname,
    mimeType: "image/jpeg",
    year: 1952,
    dateText: "1952",
    place: "Kaufman & 2nd St, Rockwall, Texas",
    repository: "Blue Ribbon News / Sparks Clinic Archive",
    analysis:
      "After fire destroyed his original clinic above Cunningham Drug Store in 1952, Sherman and Billie built the permanent Sparks Clinic that has now served Rockwall families for 80 years (celebrated July 2026 with grandson Dr. Randal Sparks in attendance).",
    sourceUrl:
      "https://blueribbonnews.com/2021/08/sparks-clinic-celebrates-75-years-serving-rockwall-community/",
    personIds: ["sherman-paul-sparks", "billie-june-wester-sparks"],
  },
  {
    id: "art-sherman-sparks-1986",
    title: "Dr. Sherman Paul Sparks — 'Spirit of Texas' Award Portrait (1986)",
    description:
      "Portrait published in The Sparks Quarterly (Whole No. 136, December 1986) honoring Dr. Sherman Sparks upon receiving WFAA Channel 8's 'Spirit of Texas' Award.",
    artifactType: "photo",
    blobUrl: blob("sherman-sparks-1986")?.url,
    blobPathname: blob("sherman-sparks-1986")?.pathname,
    mimeType: "image/jpeg",
    year: 1986,
    dateText: "April 11, 1986",
    place: "Rockwall, Texas",
    repository: "Sparks Family Association (Quarterly #136, p. 2985)",
    transcription:
      "Dr. Sherman Paul Sparks (b. Jan. 23, 1909), recipient of WFAA-TV's Spirit of Texas Award on April 11, 1986, honoring forty years of medical care in Rockwall County.",
    analysis:
      "Directly links Dr. Sherman Paul Sparks to the Sparks Family Association genealogical database (descendant of Bateman R. Sparks and Richard Sparks), anchoring five earlier generations back to 1720.",
    sourceUrl: "http://www.sparksfamilyassn.org/pages/136-E.html",
    personIds: ["sherman-paul-sparks"],
  },
  {
    id: "art-audrey-koopman-portrait",
    title: "Audrey Kay (Jasper) Koopman Portrait",
    description:
      "Portrait of Allison's paternal grandmother Audrey Kay Koopman (1946–2022), longtime City Administrator of Tracy, Minnesota.",
    artifactType: "photo",
    blobUrl: blob("audrey-koopman-portrait")?.url,
    blobPathname: blob("audrey-koopman-portrait")?.pathname,
    mimeType: "image/jpeg",
    year: 2020,
    dateText: "c. 2020",
    place: "Tracy, Lyon County, Minnesota",
    repository: "Stephens Funeral Service / Marshall Radio",
    sourceUrl:
      "https://stephensfuneralservice.com/obituaries/audrey-k-koopman/389/",
    analysis:
      "Accompanied Audrey's June 2022 obituary, which verified three generations of Allison's paternal Koopman–Jasper line.",
    personIds: ["audrey-kay-koopman"],
  },
  {
    id: "art-michael-leigha-portrait",
    title: "Michael & Leigha (Sparks) Sather",
    description:
      "Family portrait of Michael Gordon Sather and Leigha Ann (Sparks) Sather.",
    artifactType: "photo",
    blobUrl: blob("michael-leigha-sather")?.url,
    blobPathname: blob("michael-leigha-sather")?.pathname,
    mimeType: "image/jpeg",
    year: 2022,
    dateText: "c. 2022",
    place: "Eden Prairie, Minnesota",
    repository: "Sather Family Collection",
    personIds: ["michael-sather", "leigha-sather"],
  },
  {
    id: "art-william-sather-portrait",
    title: "William Michael Sather",
    description: "Portrait of Will Sather.",
    artifactType: "photo",
    blobUrl: blob("william-sather")?.url,
    blobPathname: blob("william-sather")?.pathname,
    mimeType: "image/jpeg",
    year: 2023,
    dateText: "c. 2023",
    place: "Minnesota",
    repository: "Sather Family Collection",
    personIds: ["william-sather"],
  },
  {
    id: "art-benjamin-sather-portrait",
    title: "Benjamin P. Sather",
    description: "Portrait of Ben Sather.",
    artifactType: "photo",
    blobUrl: blob("benjamin-sather")?.url,
    blobPathname: blob("benjamin-sather")?.pathname,
    mimeType: "image/jpeg",
    year: 2022,
    dateText: "c. 2022",
    place: "Minnesota",
    repository: "Sather Family Collection",
    personIds: ["benjamin-sather"],
  },
  {
    id: "art-jonathan-sather-portrait",
    title: "Jonathan A. Sather",
    description: "Portrait of Jon Sather.",
    artifactType: "photo",
    blobUrl: blob("jonathan-sather")?.url,
    blobPathname: blob("jonathan-sather")?.pathname,
    mimeType: "image/jpeg",
    year: 2023,
    dateText: "c. 2023",
    place: "Minnesota",
    repository: "Sather Family Collection",
    personIds: ["jonathan-sather"],
  },

  // transcribed, translated & ai-analyzed historical documents
  {
    id: "doc-ringsaker-marriage-1811",
    title: "Ringsaker Parish Marriage Register (20 March 1811)",
    description:
      "Norwegian state church ministerial record documenting the wedding of Ole Pedersen Sæther and Kirsti Monsdatter Lier at Ringsaker Church.",
    artifactType: "marriage_record",
    mimeType: "text/plain",
    year: 1811,
    dateText: "March 20, 1811",
    place: "Ringsaker prestegjeld, Hedmark, Norway",
    repository:
      "Digitalarkivet — National Archives of Norway (pv00000001962907)",
    transcription:
      "Copulerede 1811, 20 Martii: Ungkarl Ole Pederss. Sætter og Pige Kirsti Monsd. Lier i Ring. Forlovere: Even Knudssen Svartungstad, Jørgen Olssen Herberg.",
    translation:
      "Married 1811, March 20: Bachelor Ole Pedersen of Sæther and unmarried woman Kirsti Monsdatter of Lier in Ringsaker. Sponsors/Witnesses: Even Knudssen of Svartungstad and Jørgen Olssen of Herberg.",
    analysis:
      "Primary ecclesiastical record anchoring the Sather surname directly to farm Nordre Sæther (gnr. 388, bnr. 1) in Brøttum parish, Ringsaker, Hedmark — and confirming Kirsti's maiden farm Lier (indexed in Brøttumsboka p. 56). After Ole's death in 1826, Kirsti married Johannes Monsen Aastad, uniting the Aastad and Sæther names in Will's direct immigrant ancestor Christian.",
    sourceUrl: "https://www.digitalarkivet.no/view/327/pv00000001962907",
    personIds: ["ole-pederson-sather", "kirsti-mondsdatter-lier-sather"],
  },
  {
    id: "doc-bark-rjukan-1869",
    title: "Dal Parish Marriage & Bark Rjukan Emigration Record (1869)",
    description:
      "Telemark church marriage entry and passenger emigration record for Peder Olsen Bøen and Gro Jonsdatter Tveten sailing to America.",
    artifactType: "ship_manifest",
    mimeType: "text/plain",
    year: 1869,
    dateText: "June 7, 1869",
    place: "Dal sokn, Tinn, Telemark, Norway",
    repository:
      "Tinn Parish Registers / Tinn Soga II (pp. 624–626) / Norway Heritage",
    transcription:
      "Ægteviede 7 Juni 1869 i Dal Kirke: Peder Olsen Øvre Bøen (f. 14 Okt 1842) og Gro Jonsdatter Tveten (f. 17 Feb 1848). Udvandret 1869 med Bark 'Rjukan', Passager Nr. 35, med sønnen Ole (9 mdr.).",
    translation:
      "Married June 7, 1869 in Dal Church: Peder Olsen of Upper Bøen (born Oct 14, 1842) and Gro Jonsdatter of Tveten (born Feb 17, 1848). Emigrated 1869 aboard the Bark 'Rjukan', Passenger No. 35, with infant son Ole (9 months).",
    analysis:
      "Connects Edna Elenora (Boen) Juve's SSA SS-5 parent listing ('Peder O. Boen & Gro Tweten') directly to Øvre Bøen farm near Rjukan in Telemark, Norway — naming the exact vessel (Bark Rjukan) that carried Will's 3x great-grandparents across the Atlantic.",
    sourceUrl:
      "https://www.norwayheritage.com/snitz/pop_printer_friendly.asp?TOPIC_ID=3737",
    personIds: ["peder-olsen-boen", "gro-tveten-boen", "edna-elenora-juve"],
  },
  {
    id: "doc-kassenborg-bio-1902",
    title: "1902 Pioneer Biography — Andreas Gulbrandson Kassenborg",
    description:
      "Published biographical sketch from the 1902 Compendium of History and Biography of Northern Minnesota (pp. 542–545).",
    artifactType: "document",
    mimeType: "text/plain",
    year: 1902,
    dateText: "1902",
    place: "Oakport Township & Moorhead, Clay County, Minnesota",
    repository: "Concordia Historical Archive / 1902 Compendium",
    transcription:
      "A. G. Kassenborg, born in Norway December 1, 1836, came to America with his parents in 1850... settled in Yucatan Valley, Houston County, where he erected a fine dressed-limestone residence. In spring 1876 he moved to Section 1, Oakport Township, Clay County ('Kassenborg Point'), cultivating 600 of his 1,000 acres... In 1897 he erected the handsome Kassenborg Block at Main and Fourth in Moorhead.",
    analysis:
      "Verifies the multi-stage Valdres → Rock County, WI → Houston County, MN → Clay County, MN migration path and explains why the historic 1897 Kassenborg Block still stands in downtown Moorhead today. Combined with Kviteseid Ættesoga records, it also proves pedigree collapse: both of Andreas & Tone's daughters Anna Karine (Juve) and Mina Augusta (Morken) are direct ancestors of Will.",
    sourceUrl:
      "http://www.concordianews.org/congregation/history/chartermembers/CM-KassenborgBio.pdf",
    personIds: [
      "andreas-gulbrandson-kassenborg",
      "tone-kragnes",
      "gulbrand-kassenborg",
      "anna-karine-juve",
      "mina-augusta-morken",
    ],
  },
  {
    id: "doc-morken-bio-1902",
    title: "1902 Pioneer Biography — Torgrim Olson Morken",
    description:
      "Biographical record of Morken Township's founding homesteader from the 1902 Compendium (p. 884).",
    artifactType: "document",
    mimeType: "text/plain",
    year: 1902,
    dateText: "1902",
    place: "Morken Township, Clay County, Minnesota",
    repository: "Concordia Historical Archive / 1902 Compendium",
    transcription:
      "Torgrim O. Morken, born in Telemarken, Norway, October 14, 1846, emigrated in 1867... worked in Wisconsin lumber woods, Lake Superior iron mines, and Mississippi steamboats between Winona and La Crosse. In 1875 he became the first settler in Morken Township, which was named in his honor upon organization March 11, 1879. Returned to Norway in 1883 and toured Sweden, Denmark, and Holland.",
    analysis:
      "Confirms why Morken Township in Clay County bears the family name and documents Torgrim's remarkable pre-homestead labor history across the Upper Midwest before marrying Mina Augusta Kassenborg.",
    sourceUrl:
      "https://www.concordianews.org/congregation/history/chartermembers/CM-MorkenBio.pdf",
    personIds: [
      "torgrim-olson-morken",
      "mina-augusta-morken",
      "martin-adolf-morken",
    ],
  },
  {
    id: "doc-koopman-wwi-1918",
    title: "Pipestone County WWI Veterans Service Record — William H. Koopman",
    description:
      "County historical roster documenting Allison's paternal great-grandfather's U.S. Army service in World War I.",
    artifactType: "document",
    mimeType: "text/plain",
    year: 1918,
    dateText: "February 26, 1918",
    place: "Pipestone, Pipestone County, Minnesota",
    repository: "Pipestone County Historical Society",
    transcription:
      "KOOPMAN, WILLIAM HENRY — Born Pipestone, MN, Jan 2, 1893; farm laborer for R. J. Whitehead. Enlisted Feb 26, 1918; Private, Co. K, 131st Infantry, 33rd Division. Trained Camp Dodge, IA and Camp Logan, TX; embarked overseas June 1918.",
    analysis:
      "Primary military record for William Henry Koopman confirming his Pipestone County roots, 33rd Division overseas deployment in WWI, and identifying a slight 1893/1894 DOB variance across WWI, SSA, and MN Death Index records.",
    sourceUrl:
      "https://pipestonecountymuseum.com/wp-content/uploads/2018/06/pipestone-county-ww1-edit.pdf",
    personIds: ["william-henry-koopman", "margaret-luschen-koopman"],
  },
  {
    id: "doc-sherman-patent-1939",
    title: "U.S. Patent #2,157,438 — Device for Counting Bacteria (1939)",
    description:
      "Original United States Patent awarded to Sherman Paul Sparks for an optical photoelectric turbidimeter.",
    artifactType: "document",
    mimeType: "text/plain",
    year: 1939,
    dateText: "May 9, 1939 (filed May 10, 1937)",
    place: "United States Patent Office",
    repository: "USPTO / FreePatentsOnline",
    transcription:
      "United States Patent 2,157,438 — Patented May 9, 1939. DEVICE FOR COUNTING BACTERIA AND THE LIKE. Inventor: Sherman P. Sparks. Application May 10, 1937. An optical photoelectric apparatus for measuring bacterial suspension density via light transmission and turbidimetry.",
    analysis:
      "Demonstrates Dr. Sherman Paul Sparks's inventive engineering mind prior to moving to Rockwall in 1946; this 1939 patent continues to be cited in modern Vanderbilt University and biotech bioreactor patents over 70 years later.",
    sourceUrl: "https://www.freepatentsonline.com/2157438.html",
    personIds: ["sherman-paul-sparks"],
  },
  {
    id: "doc-bateman-pension-1976",
    title:
      "Civil War Pension Abstract (#418,573) & Battlefield Capture Account",
    description:
      "National Archives Union Civil War pension abstract and 1975 family letter published in The Sparks Quarterly (Whole No. 95).",
    artifactType: "document",
    mimeType: "text/plain",
    year: 1976,
    dateText: "September 1976 (events 1862–1865)",
    place: "Cumberland County, Illinois / National Archives",
    repository: "Sparks Family Association (Quarterly #95 & #140)",
    transcription:
      "Bateman R. Sparks (b. April 10, 1841, Vigo County, IN; d. April 29, 1918, Kankakee, IL), Pension Cert. #418,573, Co. A, 54th Regt. Illinois Volunteer Infantry (enlisted June 1, 1862; discharged May 30, 1865, Duvall's Bluff, AR). Letter of Dr. Sherman P. Sparks (Apr 3, 1975): While serving under Gen. Sherman, a Rebel cavalryman charged Bateman as he loaded his musket; Bateman fired the powder without the ball, burning off the rider's shirt, was struck with the flat of the saber and tied up, and was freed hours later when Union troops retook the ground.",
    analysis:
      "Gold-standard multi-generational proof connecting Dr. Sherman Paul Sparks (who personally wrote the 1975 letter and supplied Bateman's photograph) through Ernest Melvin Sparks (b. 1872) to Bateman R. Sparks (1841–1918), Ezra Sparks (c. 1796–1876), Revolutionary War patriot Walter Sparks (c. 1760–1827), and Richard Sparks (c. 1722–1792).",
    sourceUrl: "https://sparksfamilyassn.org/php/view_pages.php?article=095A",
    personIds: [
      "bateman-r-sparks",
      "catherine-habermeir-sparks",
      "ernest-melvin-sparks",
      "sherman-paul-sparks",
      "ezra-sparks",
      "walter-sparks",
      "richard-sparks",
    ],
  },
  {
    id: "doc-century-farm-1991",
    title: "1991 Minnesota Century Farm Recognition — Juve Homestead (1882)",
    description:
      "State recognition published August 22, 1991 honoring Gordon and Mildred Juve for over a century of continuous family stewardship.",
    artifactType: "newspaper",
    mimeType: "text/plain",
    year: 1991,
    dateText: "August 22, 1991",
    place: "Glyndon, Clay County, Minnesota",
    repository: "Post Bulletin / Minnesota State Fair Century Farm Program",
    transcription:
      "1991 Minnesota Century Farms — Clay County: Gordon and Mildred Juve, Glyndon (established 1882).",
    analysis:
      "Documents 109+ years of unbroken family ownership of Ole Johnson Juve's pioneer Buffalo River homestead across Ole (1882), Alden, Gordon & Mildred, and their daughters.",
    sourceUrl: "https://www.postbulletin.com/states-century-farms-recognized",
    personIds: [
      "gordon-juve",
      "mildred-juve",
      "alden-oberlin-juve",
      "ole-johnson-juve",
    ],
  },
  {
    id: "doc-tx-marriage-1995",
    title:
      "Texas Vital Marriage Index (#054317) — Michael Sather & Leigha Sparks",
    description:
      "Official Texas Department of State Health Services marriage record for Will's parents.",
    artifactType: "marriage_record",
    mimeType: "text/plain",
    year: 1995,
    dateText: "April 29, 1995",
    place: "Rockwall County, Texas",
    repository: "Texas Marriage Index (State File #054317)",
    transcription:
      "FILE 054317 | GROOM: SATHER, MICHAEL G (Age 25) | BRIDE: SPARKS, LEIGHA A (Age 23) | DATE: 04/29/1995 | COUNTY: 199 ROCKWALL, TX.",
    analysis:
      "Breakthrough primary record that resolved two key genealogical questions: it established Rockwall County, Texas as Leigha Sparks's hometown (unlocking the entire Dr. Sherman Sparks lineage back to 1720) and identified a 1994 vs. April 29, 1995 date discrepancy to confirm with family.",
    sourceUrl: "https://www.genlookups.com/txmar/1993-1997/mar95-s2.htm",
    personIds: ["michael-sather", "leigha-sather"],
  },
  {
    id: "doc-congressional-record-2002",
    title:
      "U.S. Congressional Record Memorial — Dr. Sherman Paul Sparks (2002)",
    description:
      "Official Extension of Remarks (E569) entered in the U.S. House of Representatives by Rep. Ralph M. Hall honoring Dr. Sherman Sparks.",
    artifactType: "document",
    mimeType: "text/plain",
    year: 2002,
    dateText: "April 18, 2002",
    place: "U.S. House of Representatives, Washington, D.C.",
    repository: "Congress.gov (107th Congress, Vol. 148, E569)",
    transcription:
      "TRIBUTE TO DR. SHERMAN PAUL SPARKS — Hon. Ralph M. Hall of Texas: Mr. Speaker, I rise today to pay tribute to a legendary country doctor and dear friend, Dr. Sherman Paul Sparks of Rockwall, who passed away at age 92... Since arriving in Rockwall in 1946 he delivered more than 3,000 babies, made house calls by horseback, tractor, wagon and Model-T until retiring in 1996, founded the Rockwall High School chemistry program, helped build the Rockwall airport... Survived by four sons: Dr. Robert, Dr. Randy, David, and James, and 14 grandchildren.",
    analysis:
      "Official federal congressional record confirming Dr. Sherman Sparks's four sons (including Dr. Randy Sparks), his 50-year medical legacy in Rockwall, and his civic honors.",
    sourceUrl:
      "https://www.congress.gov/107/crec/2002/04/18/CREC-2002-04-18-extensions.pdf",
    personIds: [
      "sherman-paul-sparks",
      "randal-paul-sparks",
      "robert-dale-sparks",
    ],
  },
  {
    id: "doc-bernice-obit-2010",
    title: "Obituary of Bernice (Garden) Sather (Age 102)",
    description:
      "Full biographical obituary published following Bernice's passing on March 12, 2010 in Moorhead, Minnesota.",
    artifactType: "obituary",
    mimeType: "text/plain",
    year: 2010,
    dateText: "March 17, 2010",
    place: "Moorhead, Clay County, Minnesota",
    repository: "Wright Funeral Home / The Fargo Forum",
    transcription:
      "Bernice Sather, 102, Moorhead, MN, died Friday, March 12, 2010. Born Jan. 23, 1908 near Gary, MN to Edwin and Mary (Ose) Garden... Graduated Mahnomen HS (1925), Moorhead Normal School, and earned B.A. (1956) and M.A. (1965) from Moorhead State College. Married Carl John Sather Nov. 27, 1930 at her parents' farm near Gary... Survived by six children, 22 grandchildren, 48 great-grandchildren, and 18 great-great-grandchildren.",
    analysis:
      "Corroborates exact birth/death/marriage dates for Carl & Bernice, confirms her parents Edwin & Mary (Ose) Garden, and traces their retirement years across Bentonville AR, Tucson AZ, Northfield MN, and Moorhead MN.",
    sourceUrl: "https://www.wrightfuneral.com/obituaries/bernice-sather",
    personIds: [
      "bernice-sather",
      "carl-sather",
      "edwin-garden",
      "mary-garden",
      "allen-sather",
      "carlton-sather",
      "marilyn-sather",
      "erling-sather",
      "sylvia-sather",
      "corrine-sather",
      "ronald-sather",
    ],
  },
  {
    id: "doc-audrey-obit-2022",
    title: "Obituary of Audrey Kay (Jasper) Koopman (2022)",
    description:
      "Biographical obituary verifying Allison's paternal Koopman and Jasper grandparents and great-grandparents.",
    artifactType: "obituary",
    mimeType: "text/plain",
    year: 2022,
    dateText: "June 26, 2022",
    place: "Tracy & Holland, Minnesota",
    repository: "Stephens Funeral Service / Pipestone County Star",
    transcription:
      "Audrey Kay Koopman, 75, of Tracy, died June 24, 2022. Born July 11, 1946 in Tyler, MN to Donald and Jeanette (Slagter) Jasper. Graduated Ruthton HS (1964); married Ronald Koopman April 24, 1965 at Christian Reformed Church in Holland, MN. Served 35 years in Tracy city government including City Administrator (ret. 2011); named Citizen of the Year (2015). Survived by husband Ron, children Bryan (Joleen) Koopman of Sartell and Rachel Hammerback of Monticello, and grandchildren Jason and Ally Koopman of Sartell.",
    analysis:
      "Key cornerstone document for Allison's family tree — directly verifies parents Bryan & Joleen Koopman, brother Jason, grandparents Ron & Audrey Koopman, and great-grandparents Donald & Jeanette (Slagter) Jasper.",
    sourceUrl:
      "https://stephensfuneralservice.com/obituaries/audrey-k-koopman/389/",
    personIds: [
      "audrey-kay-koopman",
      "ronald-gene-koopman",
      "donald-roy-jasper",
      "jeanette-slagter-jasper",
      "bryan-koopman",
      "joleen-koopman",
      "rachel-hammerback",
      "allison-sather",
      "jason-koopman",
    ],
  },
];

export const SOURCES: SeedSource[] = [
  {
    id: "src-ringsaker-1811",
    personId: "ole-pederson-sather",
    artifactId: "doc-ringsaker-marriage-1811",
    title:
      "Marriage of Ole Pedersen Sætter & Kirsti Monsdatter Lier (20 Mar 1811)",
    repository: "Digitalarkivet (Norway)",
    citation: "Ringsaker prestegjeld Ministerialbok, record pv00000001962907",
    url: "https://www.digitalarkivet.no/view/327/pv00000001962907",
  },
  {
    id: "src-brottum-emigrants",
    personId: "christian-johannesen-aastad-sather",
    title: "Emigrants from Northern Ringsaker (388.1 Nordre Sæther)",
    repository: "Brøttum Historielag",
    citation:
      "Utvandrede fra Nordre Ringsaker: Christian Aastad Sæther (1837) & Alis J. Aastad Sæther (1830)",
    url: "https://www.brottumhistorielag.no/assets/files/utvandrede-fra-nordre-ringsaker.pdf",
  },
  {
    id: "src-keene-cemetery",
    personId: "matthias-sather",
    title: "Keene Lutheran Cemetery Transcription",
    repository: "MNGenWeb — Clay County",
    citation:
      "Keene Township, Clay County, MN gravestone records for Christian, Mathia, Matthias, Otillia, Alma, Mabel, John, Julius, Ole Sather",
    url: "https://www.clay.mngenweb.net/cemeterykeene.htm",
  },
  {
    id: "src-1940-keene",
    personId: "carl-sather",
    title: "1940 U.S. Federal Census — Keene Township, Clay County, MN",
    repository: "U.S. Census Bureau / LDSGenealogy",
    citation:
      "Lists Carl & Bernice Sather household and Matt & Tillie Sather household in Keene Township",
    url: "https://ldsgenealogy.com/MN/1940-Census-Keene-MN.htm",
  },
  {
    id: "src-bernice-obit",
    personId: "bernice-sather",
    artifactId: "doc-bernice-obit-2010",
    title: "Bernice Sather Obituary (March 2010)",
    repository: "Wright Funeral Home",
    citation: "Published March 17, 2010 in The Fargo Forum; Moorhead, MN",
    url: "https://www.wrightfuneral.com/obituaries/bernice-sather",
  },
  {
    id: "src-edwin-garden-death",
    personId: "edwin-garden",
    title: "Minnesota Death Index & Norman County Index Obituary (Dec 1956)",
    repository: "Minnesota Historical Society / Norman County Index",
    citation:
      "Edwin J. Garden (Mar 1, 1885 – Dec 11, 1956), buried Ness Lutheran Cemetery",
    url: "https://sortedbyname.com/letter_g/garden/index_11.html",
  },
  {
    id: "src-johannes-garden",
    personId: "johannes-larsen-garden",
    title:
      "Johannes Larsen Garden & Ingeborg Christiansdatter Mahlum Family Group",
    repository: "Rindal Webtrees / Norman County Marriage Index",
    citation:
      "Marriage Cert #01-018 (Nov 13, 1882); Early Settlers of Norman County (1918)",
    url: "https://thomas.rindal.name/webtrees/tree/rindal.GED/family/X4834/Johannes-Larsen-Garden-Ingeborg-Christiansdatter",
  },
  {
    id: "src-concordia-cemetery-j",
    personId: "gordon-juve",
    artifactId: "art-concordia-cemetery",
    title: "Concordia Cemetery Register of Graves (J–K)",
    repository: "Concordia Lutheran Church Archive",
    citation:
      "Moland Township, Clay County, MN — lot records for Gordon, Mildred, Alden, Edna, John O., Ole Juve & Andreas/Tone Kassenborg",
    url: "http://www.concordianews.org/cemetery/index/names3.htm",
  },
  {
    id: "src-century-farm",
    personId: "gordon-juve",
    artifactId: "doc-century-farm-1991",
    title: "1991 Minnesota Century Farms Recognized",
    repository: "Post Bulletin",
    citation:
      "Published August 22, 1991 — Gordon and Mildred Juve, Glyndon (1882)",
    url: "https://www.postbulletin.com/states-century-farms-recognized",
  },
  {
    id: "src-alden-confirmation",
    personId: "alden-oberlin-juve",
    title: "Concordia First Confirmation Class of 1898",
    repository: "Concordia Lutheran Church Archive",
    citation: "Alden Oberlin Juve, born Oct 29, 1882, confirmed April 3, 1898",
    url: "http://www.concordianews.org/congregation/history/confirmation/1898a.htm",
  },
  {
    id: "src-boen-rjukan",
    personId: "peder-olsen-boen",
    artifactId: "doc-bark-rjukan-1869",
    title:
      "Peder Olsen Bøen & Gro Jonsdatter Tveten — Tinn Parish & Bark Rjukan (1869)",
    repository: "Norway Heritage / Tinn Soga II",
    citation:
      "Tinn Soga II pp. 624–626; Bark Rjukan passenger #35; Edna Juve SSA SS-5",
    url: "https://www.norwayheritage.com/snitz/pop_printer_friendly.asp?TOPIC_ID=3737",
  },
  {
    id: "src-kviteseid-juve",
    personId: "ole-johnson-juve",
    title: "Kviteseid Ættesoga — Juve & Kråkenes Families",
    repository: "Kviteseid Bygdesoge",
    citation:
      "Family records F2104 (Jon Olavsson Vraa), I502 (Gunhild Kråkenes), I504 (Tone Kråkenes)",
    url: "https://www.soge.kviteseid.no/individual.php?ged=Kviteseid.GED&pid=I502",
  },
  {
    id: "src-kassenborg-bio",
    personId: "andreas-gulbrandson-kassenborg",
    artifactId: "doc-kassenborg-bio-1902",
    title:
      "Biography of A. G. Kassenborg (1902 Compendium) & Kassenborg Block History",
    repository: "Clay County Historical Society / Concordia Archive",
    citation:
      "Compendium of Northern Minnesota (1902), pp. 542–545; HCSC Newsletter Nov/Dec 2003",
    url: "http://www.concordianews.org/congregation/history/chartermembers/CM-KassenborgBio.pdf",
  },
  {
    id: "src-morken-bio",
    personId: "torgrim-olson-morken",
    artifactId: "doc-morken-bio-1902",
    title: "Biography of Torgrim O. Morken (1902 Compendium)",
    repository: "Concordia Historical Archive",
    citation:
      "Compendium of Northern Minnesota (1902), p. 884 — Founder & namesake of Morken Township",
    url: "https://www.concordianews.org/congregation/history/chartermembers/CM-MorkenBio.pdf",
  },
  {
    id: "src-bergseng-wi",
    personId: "mathea-hansdatter",
    title: "Wisconsin Births & Deaths — Simon Bergseng & Mathea Hansdatter",
    repository: "Ole Larson's Folks / FamilySearch",
    citation:
      "FamilySearch XR1P-JBM & XLNC-VXT — Ringsaker origins & Northfield, Jackson County, WI births",
    url: "https://olelarsonsfolks.net/tng/getperson.php?personID=I8288&tree=Tree1",
  },
  {
    id: "src-tx-marriage-1995",
    personId: "leigha-sather",
    artifactId: "doc-tx-marriage-1995",
    title: "Texas Marriages Index 1995 — Michael G. Sather & Leigha A. Sparks",
    repository: "Texas Dept. of State Health Services / GenLookups",
    citation: "State File #054317, April 29, 1995, Rockwall County, Texas",
    url: "https://www.genlookups.com/txmar/1993-1997/mar95-s2.htm",
  },
  {
    id: "src-randy-sparks-npi",
    personId: "randal-paul-sparks",
    title:
      "CMS NPPES NPI Registry (#1831201144) & Sparks Clinic 80th Anniversary",
    repository: "Centers for Medicare & Medicaid Services / Blue Ribbon News",
    citation:
      "Dr. Randal Paul Sparks, D.O. — Kirksville (1973), TX/AL/MN medical licenses; July 2026 feature",
    url: "https://blueribbonnews.com/2026/07/sparks-clinic-celebrates-80-years-of-caring-for-rockwall-families/",
  },
  {
    id: "src-sherman-congress",
    personId: "sherman-paul-sparks",
    artifactId: "doc-congressional-record-2002",
    title:
      "Congressional Record Tribute to Dr. Sherman Paul Sparks (Apr 18, 2002)",
    repository: "U.S. Congress (107th Congress, E569)",
    citation:
      "Hon. Ralph M. Hall of Texas, House Extensions of Remarks, April 18, 2002",
    url: "https://www.congress.gov/107/crec/2002/04/18/CREC-2002-04-18-extensions.pdf",
  },
  {
    id: "src-sherman-patent",
    personId: "sherman-paul-sparks",
    artifactId: "doc-sherman-patent-1939",
    title:
      "U.S. Patent #2,157,438 — Device for Counting Bacteria (May 9, 1939)",
    repository: "U.S. Patent and Trademark Office",
    citation: "Sherman P. Sparks, filed May 10, 1937, granted May 9, 1939",
    url: "https://www.freepatentsonline.com/2157438.html",
  },
  {
    id: "src-bob-sparks-obit",
    personId: "billie-june-wester-sparks",
    title: "Obituary of Dr. Robert Dale Sparks, D.O. (Feb 2022)",
    repository: "IOOF Garland Lodge 304 / Echovita",
    citation:
      "Confirms parents Sherman P. Sparks, D.O. and Billie June Wester Sparks, and brother Dr. Randy (Linda) Sparks",
    url: "https://iooftxgarland304.weebly.com/in-loving-memory.html",
  },
  {
    id: "src-sparks-quarterly-95",
    personId: "bateman-r-sparks",
    artifactId: "doc-bateman-pension-1976",
    title:
      "The Sparks Quarterly, Whole No. 95 (Sep 1976) — Bateman R. Sparks Pension File",
    repository: "Sparks Family Association",
    citation:
      "National Archives Pension Cert. #418,573 & April 3, 1975 letter from Dr. Sherman P. Sparks",
    url: "https://sparksfamilyassn.org/php/view_pages.php?article=095A",
  },
  {
    id: "src-sparks-quarterly-140",
    personId: "walter-sparks",
    title:
      "The Sparks Quarterly, Whole No. 140 (Dec 1987) — Walter Sparks & Descendants",
    repository: "Sparks Family Association",
    citation:
      "Revolutionary War Oath (May 25, 1778), Westmoreland Co. militia (1782), Jefferson Co., KY deeds",
    url: "https://sparksfamilyassn.org/php/view_pages.php?article=140A",
  },
  {
    id: "src-sparks-quarterly-186",
    personId: "richard-sparks",
    title:
      "The Sparks Quarterly, Whole No. 186 (1999) — Richard Sparks of NJ & PA",
    repository: "Sparks Family Association",
    citation:
      "Cranbury, NJ (1758) & Allegheny County, PA (1773–1792), pp. 5149–5173",
    url: "http://www.sparksfamilyassn.org/pages/186-C.html",
  },
  {
    id: "src-audrey-koopman-obit",
    personId: "audrey-kay-koopman",
    artifactId: "doc-audrey-obit-2022",
    title: "Audrey Kay (Jasper) Koopman Obituary (June 2022)",
    repository: "Stephens Funeral Service / Pipestone County Star",
    citation:
      "Verifies Ronald, Bryan, Joleen, Jason, Ally Koopman and Donald & Jeanette (Slagter) Jasper",
    url: "https://stephensfuneralservice.com/obituaries/audrey-k-koopman/389/",
  },
  {
    id: "src-don-koopman-obit",
    personId: "william-henry-koopman",
    title:
      "Donald 'Chico' Dean Koopman Obituary (Jan 2019) & Pipestone WWI Database",
    repository: "Pipestone County Star / Pipestone County Museum",
    citation:
      "Confirms William Henry Koopman & Margaret V. Luschen and their 11 children",
    url: "https://www.pipestonestar.com/articles/don-koopman/",
  },
  {
    id: "src-steve-jasper-2026",
    personId: "donald-roy-jasper",
    title: "Steve Len Jasper Funeral Program (Dec 8, 2026)",
    repository: "Tukios / Hartquist Funeral Home",
    citation:
      "Confirms parents Donald Roy Jasper & Jeanette Lucille (Slagter) Jasper; Bryan Koopman casket bearer",
    url: "https://cdn.tukioswebsites.com/af2e52de-f32d-4e99-b3f4-b93f376a5225/original",
  },
  {
    id: "src-walter-rutar-va",
    personId: "walter-ferdinand-rutar",
    title:
      "SSDI & U.S. VA BIRLS Military Death Record — Walter Ferdinand Rutar",
    repository:
      "Social Security Administration / U.S. Dept. of Veterans Affairs",
    citation:
      "Born Nov 4, 1934; U.S. Army Sep 16, 1955 – Aug 27, 1957; Died May 13, 2011",
    url: "https://sortedbyname.com/letter_r/rutar/index_3.html",
  },
  {
    id: "src-peter-panichi-obit",
    personId: "alipio-panichi",
    title: "Peter Vincent Panichi Obituary (Oct 21, 2021)",
    repository: "Dougherty Funeral Home (Hibbing, MN)",
    citation:
      "Confirms parents Alipio & Rose Panichi (The Monarch Bar, Hibbing) and sister Roseann Rutar",
    url: "https://www.doughertyofhibbing.com/obituaries/peter-panichi",
  },
  {
    id: "src-sartell-2018",
    personId: "allison-sather",
    title: "Sartell Senior High School Class of 2018 & UMN Dean's List",
    repository: "Sartell-St. Stephen Newsleader",
    citation:
      "Lists Allison Koopman (parents Bryan & Joleen), May 25, 2018 & Aug 5, 2022",
    url: "https://thenewsleaders.com/august-5-sartell-people/",
  },
];
