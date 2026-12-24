import type { SeedArtifact, SeedSource } from "./artifacts";

export const REVWAR_SPARKS_ARTIFACTS: SeedArtifact[] = [
  {
    id: "art-revwar-pa-tax-1773",
    title:
      "1773 Bedford County Tax List (Rostraver Twp) — Richard Sparks Sr. (p. 38)",
    description:
      "Original 1773 Pennsylvania Archives tax roll (3rd Series, Vol. 22, p. 38) establishing direct ancestor Richard Sparks Sr. on the Forks of the Youghiogheny frontier three years before the Declaration of Independence.",
    artifactType: "document",
    mimeType: "image/jpeg",
    year: 1773,
    dateText: "1773",
    place:
      "Rostraver Township, Bedford County (now Allegheny Co.), Pennsylvania",
    repository:
      "Pennsylvania Archives, 3rd Series, Vol. 22, p. 38 / Archive.org",
    transcription:
      "TRANSCRIPT OF TAXABLES — Rostraver Township (1773): Richard Sparks ...... 4s 0d (listed alongside Thomas Applegate, William Applegate, Van Swearingen, and Samuel Beckett). Note: Internet Archive OCR garbled this line as 'Richard DATES'; verified visually from original page scan.",
    analysis:
      "Unambiguously identifies direct ancestor Richard Sparks Sr. (Gen 10): his son Col. Richard Sparks Jr. was still held captive by the Shawnee until 1774–1775.",
    sourceUrl:
      "https://archive.org/details/pennsylvaniaarch0022will/page/38/mode/1up",
    personIds: ["richard-sparks"],
  },
  {
    id: "art-revwar-pa-rangers-1778-1783",
    title:
      "Rangers on the Frontiers (1778–1783) — Capt. Thomas Moore's Co. (Benj. & Richard Sparks)",
    description:
      "Two independent Revolutionary War rolls of Westmoreland County Frontier Rangers (PA Archives, 3rd Series, Vol. 23, pp. 224 & 322) naming Benjamin Sparks and Richard Sparks alongside Elijah Hart and the Applegate brothers.",
    artifactType: "military",
    mimeType: "image/jpeg",
    year: 1780,
    dateText: "1778–1783",
    place: "Westmoreland County, Pennsylvania",
    repository:
      "Pennsylvania Archives, 3rd Series, Vol. 23, pp. 224 & 322 / Archive.org",
    transcription:
      "RANGERS ON THE FRONTIERS — 1778–1783 (Westmoreland County): Thomas Moore, Capt. | Thomas Mason, Lieut. | Elijah Hart [co-signer of Walter Sparks's May 25, 1778 Oath] | Obediah Robins | Rob't, John & Benj. Applegate | Benj. Sparks | Richard Sparks | Christopher Haydon | James Chambers | Rob't McGill.",
    analysis:
      "Established Frontier Ranger service for Benjamin Sparks and a Richard Sparks of the Forks of the Youghiogheny household. Because both Richard Sparks Sr. and newly freed son Richard Jr. lived on the same farm during 1778–1783, attribution of this roll between Sr. and Jr. is graded Provisional (DAR credits Richard Jr.). Explicitly rejects an unrelated March 1777 Philadelphia PA Navy Board sailor named Richard Sparks.",
    sourceUrl:
      "https://archive.org/details/pennsylvaniaarch0023will/page/224/mode/1up",
    personIds: ["richard-sparks", "col-richard-sparks-jr", "walter-sparks"],
  },
  {
    id: "art-revwar-pa-tax-1783",
    title:
      "1783 Westmoreland County Tax Return — Benjamin, Richard & Walter Sparks (p. 379)",
    description:
      "Original 1783 Rostraver Township tax roll listing Benjamin Sparks (200 ac.), Richard Sparks (170 ac.), and Walter Sparks (150 ac.) on three consecutive lines—on the very same page as Revolutionary War Gen. Arthur St. Clair.",
    artifactType: "document",
    mimeType: "image/jpeg",
    year: 1783,
    dateText: "1783",
    place: "Rostraver Township, Westmoreland County, Pennsylvania",
    repository:
      "Pennsylvania Archives, 3rd Series, Vol. 22, p. 379 / Archive.org",
    transcription:
      "COUNTY OF WESTMORELAND — 1783 (Rostraver Twp): Sparks, Benj'n — 200 acres, 2 horses, 2 cattle, 2 sheep, 4 white inhabitants | Sparks, Richard — 170 acres, 2 horses, 4 cattle, 8 sheep, 4 white inhabitants | Sparks, Walter — 150 acres, 1 horse, 1 cattle, 3 sheep, 4 white inhabitants. (Same page: St. Clair, Gen'l — 240 acres.)",
    analysis:
      "Captures the entire Forks of the Youghiogheny Sparks settlement at the close of the Revolutionary War, right before Walter Sparks migrated down the Ohio River to Jefferson County, Kentucky (1783–1786).",
    sourceUrl:
      "https://archive.org/details/pennsylvaniaarch0022will/page/379/mode/1up",
    personIds: ["richard-sparks", "walter-sparks", "col-richard-sparks-jr"],
  },
  {
    id: "art-revwar-pa-tax-1786",
    title:
      "1786 & 1791 Pennsylvania Tax Lists — Richard & Benjamin Sparks (pp. 481 & 663)",
    description:
      "Original 1786 Rostraver Twp (p. 481) and 1791 Elizabeth Twp, Allegheny County (p. 663) tax returns documenting Richard and Benjamin Sparks through Richard Sr.'s final year—while Walter's absence confirms his Kentucky migration.",
    artifactType: "document",
    mimeType: "image/jpeg",
    year: 1786,
    dateText: "1786 & 1791",
    place: "Rostraver / Elizabeth Township, Allegheny County, Pennsylvania",
    repository:
      "Pennsylvania Archives, 3rd Series, Vol. 22, pp. 481 & 663 / Archive.org",
    transcription:
      "1786 Westmoreland State Tax (p. 481, correcting Sparks Quarterly #140 typo 'p. 431'): Sparks, Benj'n 3s 4d | Sparks, Rich'd 4s 0d (Walter absent). 1791 Allegheny County, Elizabeth Twp (p. 663): Sparks, Richard 9s 1d | Sparks, Benjamin 4s 2d.",
    analysis:
      "Establishes the 1783–1786 window of Walter Sparks's move to Kentucky and traces Richard Sparks Sr. to his final tax list before his estate sale on April 2, 1792 (Allegheny Co. Deed Book C, p. 3).",
    sourceUrl:
      "https://archive.org/details/pennsylvaniaarch0022will/page/481/mode/1up",
    personIds: ["richard-sparks", "walter-sparks"],
  },
  {
    id: "art-revwar-heitman-col-richard-sparks",
    title:
      "Heitman's U.S. Army Register (1903) — Col. Richard Sparks Jr. Service Record (p. 909)",
    description:
      "Official U.S. Army officer register detailing Col. Richard Sparks Jr.'s complete 24-year regular Army career from Captain in the Levies of 1791 through Colonel of the 2nd U.S. Infantry in the War of 1812 (d. July 1, 1815).",
    artifactType: "military",
    mimeType: "image/jpeg",
    year: 1903,
    dateText: "1791–1815 (published 1903)",
    place: "Washington, D.C.",
    repository:
      "Francis B. Heitman, Historical Register and Dictionary of the United States Army, Vol. 1 (1903), p. 909",
    transcription:
      "Sparks, Richard. Pa. Capt in the levies of 1791; capt inf 7 Mar 1792; 3 sublegn 4 Sept 1792; 3 inf 1 Nov 1796; tr to 2 inf 1 Apr 1802; maj 29 July 1806; lt col 9 Dec 1807; col 6 July 1812; hon dischd 15 June 1815; [died 1 July 1815.]",
    analysis:
      "Primary federal military register establishing exact promotion and death dates for collateral uncle Col. Richard Sparks Jr., superseding older secondary summaries that misstated his Major (1800) and Lt. Col. (1806) dates.",
    sourceUrl:
      "https://archive.org/details/historicalregist01heitrich/page/909/mode/1up",
    personIds: ["col-richard-sparks-jr", "richard-sparks"],
  },
  {
    id: "art-revwar-waynes-legion-1792",
    title:
      "Gen. Anthony Wayne's 1792 General Orders — Capt. Richard Sparks, 3rd Sublegion Riflemen",
    description:
      "Published General Orders from Headquarters, Pittsburgh (Sept 4 & Sept 11, 1792) appointing Capt. Richard Sparks to command riflemen in the Third Sublegion of the Legion of the United States—distinctive for yellow cap bindings and yellow plumes.",
    artifactType: "military",
    mimeType: "image/jpeg",
    year: 1792,
    dateText: "September 4 & 11, 1792",
    place: "Pittsburgh, Pennsylvania",
    repository:
      "Francis B. Heitman, Historical Register and Dictionary of the United States Army, Vol. 1 (1903), p. 140",
    transcription:
      "Headquarters, Pittsburg, September 4, 1792 (Anthony Wayne, Major-General): Third Sublegion — captains of riflemen, William Faulkner, Howell Lewis, Richard Sparks, and Uriah Springer. General Orders, Sept. 11, 1792: The Third Sublegion, yellow binding to their caps, yellow plumes and black hair.",
    analysis:
      "Places Capt. Richard Sparks directly in Gen. 'Mad Anthony' Wayne's elite rifle corps raised for the Northwest Indian War culminating at the Battle of Fallen Timbers (1794).",
    sourceUrl:
      "https://archive.org/details/historicalregist01heitrich/page/140/mode/1up",
    personIds: ["col-richard-sparks-jr"],
  },
  {
    id: "art-revwar-ky-randolph-grant-1788",
    title:
      "1788 Virginia Land Grant Signed by Gov. Edmund Randolph — Daniel Sparks (VA 5294.0)",
    description:
      "Original two-page handwritten Virginia Commonwealth patent (Grant Book 11, pp. 367–368, May 23, 1788) signed by Gov. Edmund Randolph—framer of the Virginia Plan and 1st U.S. Attorney General—granting 100 acres on Beargrass Creek to Walter Sparks's brother Daniel.",
    artifactType: "document",
    mimeType: "image/jpeg",
    year: 1788,
    dateText: "May 23, 1788",
    place: "Richmond, Virginia / Jefferson County, Kentucky",
    repository:
      "Kentucky Secretary of State Land Office, Virginia Patent Series VA 5294.0 (Grant Book 11, pp. 367–368)",
    transcription:
      "Edmund Randolph Esquire Governor of the Commonwealth of Virginia … Granted by the said Commonwealth unto Daniel Sparks assignee of James Sullivan Attorney for Daniel Sullivan … one hundred acres by Survey bearing date the 25th day of January 1786 lying and being in the County of Jefferson on the waters of Beargrass and the waters of Asturgus run … affixed at Richmond on the twenty third day of May in the year of our Lord one thousand seven hundred and eighty eight and of the Commonwealth the Twelfth — Edm. Randolph.",
    analysis:
      "Companion patent to Daniel Sparks's Jan 25, 1786 Beargrass Creek survey plat; toggle 'Grant p. 2' to view Gov. Edmund Randolph's original signature at the bottom of page 368.",
    sourceUrl: "https://web.sos.ky.gov/land/vakypatentseries.aspx",
    personIds: ["richard-sparks", "walter-sparks"],
  },
  {
    id: "art-revwar-founders-online-dossier",
    title:
      "Founders Online Dossier (1793–1812) — Col. Richard Sparks in Washington, Hamilton, Jefferson & Madison Papers",
    description:
      "Ten authoritative National Archives Founders Online letters tracing Col. Richard Sparks Jr. across four presidencies—from Wayne's Legionville Rifle Corps (1793) and Alexander Hamilton (1800) to the Aaron Burr conspiracy (1806), Fort Stoddert (1810), and Zebulon Pike's 1812 letter to President Madison.",
    artifactType: "document",
    mimeType: "text/plain",
    year: 1812,
    dateText: "1793–1812",
    place:
      "Philadelphia / Washington, D.C. / Fort Stoddert, Mississippi Territory",
    repository: "National Archives — Founders Online (founders.archives.gov)",
    transcription:
      "1. Henry Knox to George Washington (Apr 8, 1793, Washington/05-12-02-0340): Wayne's Legionville orders naming Capt. Sparks's Rifle Corps.\n2. Alexander Hamilton to C. C. Pinckney (Apr 8, 1800, Hamilton/01-24-02-0322): Capt. Sparks's company in Tennessee (editorial note 5, directly below Capt. Meriwether Lewis).\n3. Henry Dearborn to Thomas Jefferson (Oct 4, 1806 & Feb 24, 1807, Jefferson/99-01-02-4356 & 5152): Promotion of Capt. Richard Sparks to Major, 2nd U.S. Infantry.\n4. Gen. James Wilkinson Deposition (Dec 26, 1806, Madison/02-13-02-0201): Aaron Burr courier Samuel Swartwout traveling down the Mississippi to Natchitoches 'in Company with Captns. Sparks and Hooke.'\n5. Henry Dearborn to Thomas Jefferson (Nov 24, 1807, Jefferson/99-01-02-6841): Promotion of Maj. Sparks to Lieutenant Colonel.\n6. James Wilkinson to Thomas Jefferson (Sep 1, 1808, Jefferson/99-01-02-8615): Red River / Natchitoches border intelligence from 'Colo. Sparks.'\n7. Harry Toulmin & John Graham to James Madison (Jul–Oct 1810, Madison/03-02-02-0562, 0636, 0748, 0765): Lt. Col. Sparks commanding Fort Stoddert during the Spanish West Florida crisis and Mobile–Tennessee route mapping.\n8. Zebulon Montgomery Pike to James Madison (Jul 10, 1812, Madison/03-05-02-0004): Explorer Pike noting Col. Richard Sparks's July 6, 1812 promotion to command the 2nd U.S. Infantry at the outbreak of the War of 1812.",
    analysis:
      "Established National Archives transcriptions connecting collateral uncle Col. Richard Sparks Jr. directly to Washington, Hamilton, Jefferson, Madison, Anthony Wayne, Aaron Burr's conspiracy, and explorer Zebulon Pike. Also clarifies he commanded the ~24-soldier U.S. Army military escort of Jefferson's 1806 Freeman–Custis Red River Expedition.",
    sourceUrl:
      "https://founders.archives.gov/documents/Washington/05-12-02-0340",
    personIds: ["col-richard-sparks-jr", "richard-sparks"],
  },
];

export const REVWAR_SPARKS_SOURCES: SeedSource[] = [
  {
    id: "src-revwar-pa-1773",
    artifactId: "art-revwar-pa-tax-1773",
    title:
      "Pennsylvania Archives, 3rd Series, Vol. 22, p. 38 (1773 Rostraver Tax)",
    repository: "Pennsylvania State Archives / Internet Archive",
    citation: "Bedford County, Rostraver Township 1773: Richard Sparks, 4s 0d.",
    url: "https://archive.org/details/pennsylvaniaarch0022will/page/38/mode/1up",
    verified: true,
  },
  {
    id: "src-revwar-pa-rangers",
    artifactId: "art-revwar-pa-rangers-1778-1783",
    title:
      "Pennsylvania Archives, 3rd Series, Vol. 23, pp. 224 & 322 (Rangers on the Frontiers)",
    repository: "Pennsylvania State Archives / Internet Archive",
    citation:
      "Westmoreland County Rangers 1778–1783, Capt. Thomas Moore's Company: Benj. Sparks & Richard Sparks.",
    url: "https://archive.org/details/pennsylvaniaarch0023will/page/224/mode/1up",
    verified: true,
  },
  {
    id: "src-revwar-pa-1783",
    artifactId: "art-revwar-pa-tax-1783",
    title:
      "Pennsylvania Archives, 3rd Series, Vol. 22, p. 379 (1783 Rostraver Tax)",
    repository: "Pennsylvania State Archives / Internet Archive",
    citation:
      "Westmoreland County, Rostraver Twp 1783: Benjamin (200 ac.), Richard (170 ac.), Walter Sparks (150 ac.).",
    url: "https://archive.org/details/pennsylvaniaarch0022will/page/379/mode/1up",
    verified: true,
  },
  {
    id: "src-revwar-pa-1786-1791",
    artifactId: "art-revwar-pa-tax-1786",
    title:
      "Pennsylvania Archives, 3rd Series, Vol. 22, pp. 481 & 663 (1786 & 1791 Tax Lists)",
    repository: "Pennsylvania State Archives / Internet Archive",
    citation:
      "1786 Rostraver Twp (p. 481) & 1791 Elizabeth Twp, Allegheny Co. (p. 663): Richard & Benjamin Sparks.",
    url: "https://archive.org/details/pennsylvaniaarch0022will/page/481/mode/1up",
    verified: true,
  },
  {
    id: "src-revwar-heitman-909",
    artifactId: "art-revwar-heitman-col-richard-sparks",
    title:
      "Heitman, Historical Register and Dictionary of the U.S. Army (1903), Vol. 1, p. 909",
    repository: "Government Printing Office / Internet Archive",
    citation:
      "Sparks, Richard (Pa.): Capt. Levies 1791, Capt. Inf. 1792, Maj. 1806, Lt. Col. 1807, Col. 2nd Inf. 1812, d. July 1, 1815.",
    url: "https://archive.org/details/historicalregist01heitrich/page/909/mode/1up",
    verified: true,
  },
  {
    id: "src-revwar-heitman-140",
    artifactId: "art-revwar-waynes-legion-1792",
    title:
      "Heitman, Historical Register and Dictionary of the U.S. Army (1903), Vol. 1, p. 140",
    repository: "Government Printing Office / Internet Archive",
    citation:
      "Gen. Anthony Wayne General Orders, Pittsburg, Sept 4 & 11, 1792: Capt. Richard Sparks, 3rd Sublegion Riflemen.",
    url: "https://archive.org/details/historicalregist01heitrich/page/140/mode/1up",
    verified: true,
  },
  {
    id: "src-revwar-ky-randolph",
    artifactId: "art-revwar-ky-randolph-grant-1788",
    title:
      "Virginia Land Grant VA 5294.0 — Daniel Sparks (Gov. Edmund Randolph)",
    repository: "Kentucky Secretary of State Land Office",
    citation:
      "Grant Book 11, pp. 367–368, May 23, 1788, 100 acres Beargrass Creek, Jefferson County, VA/KY.",
    url: "https://web.sos.ky.gov/land/vakypatentseries.aspx",
    verified: true,
  },
  {
    id: "src-revwar-founders",
    artifactId: "art-revwar-founders-online-dossier",
    title:
      "National Archives Founders Online — Col. Richard Sparks Letters (1793–1812)",
    repository: "National Archives and Records Administration",
    citation:
      "Washington (05-12-02-0340), Hamilton (01-24-02-0322), Jefferson (99-01-02-4356/5152/6841/8615), Madison (02-13-02-0201; 03-02-02-0562/0636/0748/0765; 03-05-02-0004).",
    url: "https://founders.archives.gov/documents/Washington/05-12-02-0340",
    verified: true,
  },
];
