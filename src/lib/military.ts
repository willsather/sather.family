import type { Artifact, LifeEvent, Person } from "./types";

export type MilitaryBranchCode =
  | "us-army"
  | "us-navy"
  | "us-marines"
  | "us-air-force"
  | "continental-militia"
  | "union-army"
  | "confederate-army"
  | "european-military"
  | "us-military";

export interface MilitaryProfile {
  branchCode: MilitaryBranchCode;
  branchLabel: string;
  conflict: string | null;
  rank: string | null;
  unit: string | null;
  years: string | null;
}

export const MILITARY_BRANCH_LABELS: Record<MilitaryBranchCode, string> = {
  "us-army": "U.S. Army",
  "us-navy": "U.S. Navy",
  "us-marines": "U.S. Marine Corps",
  "us-air-force": "U.S. Air Force",
  "continental-militia": "Revolutionary War Militia",
  "union-army": "Union Army",
  "confederate-army": "Confederate Army",
  "european-military": "European Military",
  "us-military": "U.S. Military",
};

const DIRECT_SERVICE_OCC_RX =
  /\b(veteran|soldier|patriot|militia|u\.s\.\s*(?:army|navy|marine|air force|military)|infantry|cavalry|artillery|ranger|colonel|captain|major|sergeant|corporal|private|seaman|sailor|national soldier|revolutionary war nurse)\b|\b(?:sgt|col|capt|maj|lt|cpl|pvt)\./i;

const DIRECT_MIL_EVENT_RX =
  /\b(enlisted|drafted|served overseas|served in the (?:united states|u\.s\.|union|confederate)|honorable discharge|honorably discharged|regiment|infantry|u\.s\. navy|u\.s\. army|u\.s\. air force|scott air force base|scott afb|militia|oath of allegiance|pension declaration|spanish-american war service|wwi u\.s\.|wwii|black hawk war|war of 1812|civic guard|stationed in germany)\b/i;

const DRAFT_CARD_RX = /\b(draft registration|draft card|selective service)\b/i;

function detectBranch(text: string): MilitaryBranchCode {
  if (
    /\b(u\.s\.\s*air force|air force|scott afb|scott air force base|army air)\b/i.test(
      text,
    )
  ) {
    return "us-air-force";
  }
  if (
    /\b(u\.s\.\s*navy|navy|naval|seaman|sailor|ottumwa naval)\b/i.test(text)
  ) {
    return "us-navy";
  }
  if (/\b(marine corps|u\.s\.\s*marines?)\b/i.test(text)) {
    return "us-marines";
  }
  // Check Union BEFORE Confederate so Union soldiers captured by Confederates (e.g. Bateman Sparks) classify as Union!
  if (
    /\b(union civil war|union army|54th.*illinois|54th il|49th wisconsin|11th in|2nd u\.s\. volunteer infantry)\b/i.test(
      text,
    )
  ) {
    return "union-army";
  }
  if (
    /\b(confederate|csa\b|10th ms|10th mississippi|31st mississippi|31 miss|31 reg't mississippi|3rd.*tennessee infantry|bigby greys|6th tn inf|6th tennessee infantry)\b/i.test(
      text,
    )
  ) {
    return "confederate-army";
  }
  if (
    /\b(revolutionary war|continental line|westmoreland|yohogania|george rogers clark|calvert county maryland militia|nc militia|colonial militia|johnston county colonial militia|frontier ranger|militia colonel)\b/i.test(
      text,
    )
  ) {
    return "continental-militia";
  }
  if (
    /\b(grenadiers en jagers|grenadiers and jagers|frisian civic guard|schutterij|national soldier|norske|kongelige)\b/i.test(
      text,
    )
  ) {
    return "european-military";
  }
  if (
    /\b(u\.s\.\s*army|united states army|army|infantry|depot brigade|33rd division|4th.*texas|2nd u\.s\. infantry|mounted ranger|war of 1812)\b/i.test(
      text,
    )
  ) {
    return "us-army";
  }
  return "us-military";
}

function detectConflict(text: string): string | null {
  if (/\b(korean war)\b/i.test(text)) return "Korean War";
  if (/\b(vietnam)\b/i.test(text)) return "Vietnam Era";
  if (/\b(world war ii|wwii|battle of okinawa)\b/i.test(text)) {
    return "World War II";
  }
  if (/\b(world war i|wwi)\b/i.test(text)) return "World War I";
  if (/\b(spanish-american war)\b/i.test(text)) return "Spanish-American War";
  if (
    /\b(civil war|union army|confederate|csa\b|54th.*il|49th wisconsin|11th in|2nd u\.s\. volunteer infantry|31st mississippi|10th mississippi|10th ms|3rd.*tennessee infantry|6th tn inf|chickamauga)\b/i.test(
      text,
    )
  ) {
    return "Civil War";
  }
  if (/\b(black hawk war)\b/i.test(text)) return "Black Hawk War";
  if (
    /\b(revolutionary war|continental line|yohogania|george rogers clark|pension s\.?\s*3707|s-32533)\b/i.test(
      text,
    )
  ) {
    return "Revolutionary War";
  }
  if (/\b(war of 1812)\b/i.test(text)) return "War of 1812";
  if (/\b(colonial militia|militia colonel by 1723)\b/i.test(text)) {
    return "Colonial Militia";
  }
  if (
    /\b(belgian revolution|1830)\b/i.test(text) &&
    /civic guard|schutterij/i.test(text)
  ) {
    return "1830s Civic Guard";
  }
  if (
    /\b(1955[–-]1957|1957[–-]1958|cold war|stationed in germany|scott afb|scott air force base)\b/i.test(
      text,
    )
  ) {
    return "Cold War Era";
  }
  return null;
}

function stripCommanderMentions(text: string): string {
  return text
    .replace(
      /\b(?:under|by|with|in|of|to|alongside|replacing|for)\s+(?:(?:Lt\.|Maj\.|Brig\.)\s*)?(?:Col\.|Colonel|Capt\.|Captain|Lt\.|Lieutenant|Gen\.|General|Maj\.|Major)\s+[A-Z][\w.'-]*(?:\s+[A-Z][\w.'-]*){0,3}(?:'s)?/gi,
      " ",
    )
    .replace(
      /\(\s*(?:(?:Lt\.|Maj\.|Brig\.)\s*)?(?:Col\.|Colonel|Capt\.|Captain|Lt\.|Lieutenant|Gen\.|General)\s+[A-Z][\w.'-]*(?:\s+[A-Z][\w.'-]*){0,3}(?:'s)?[^)]*\)/gi,
      " ",
    )
    .replace(
      /\b(?:Capt\.|Captain|Col\.|Colonel|Lt\.|Lieutenant|Gen\.|General)\s+[A-Z][\w.'-]*(?:\s+[A-Z][\w.'-]*){0,3}'s\s+(?:Co\.|Company|Regt\.|Regiment|Battalion)/gi,
      " ",
    );
}

function detectRank(occ: string, fallbackText: string): string | null {
  const checks: Array<[RegExp, string]> = [
    [/\bcolonel\b|\bcol\./i, "Colonel"],
    [/\bmajor\b|\bmaj\./i, "Major"],
    [/\bcaptain\b|\bcapt\./i, "Captain"],
    [/\blieutenant\b|\blt\./i, "Lieutenant"],
    [/\bsergeant\b|\bsgt\./i, "Sergeant"],
    [/\bcorporal\b|\bcpl\./i, "Corporal"],
    [/\bprivate\b|\bpvt\./i, "Private"],
    [/\b(1st class|first class)\b/i, "1st Class Militiaman"],
    [/\bmounted ranger\b/i, "Mounted Ranger"],
    [/\brevolutionary war nurse\b/i, "Patriot Nurse"],
    [/\bfrontier ranger\b/i, "Frontier Ranger"],
    [/\bnational soldier\b/i, "National Soldier"],
    [
      /\bmedical officer|scott air force base hospital\b/i,
      "Medical Intern / Officer",
    ],
  ];
  const cleanedOcc = stripCommanderMentions(occ);
  for (const [rx, label] of checks) {
    if (rx.test(cleanedOcc)) return label;
  }
  const cleanedFallback = stripCommanderMentions(fallbackText);
  for (const [rx, label] of checks) {
    if (rx.test(cleanedFallback)) return label;
  }
  return null;
}

function detectUnit(text: string): string | null {
  const patterns: RegExp[] = [
    /\b(Company\s+[A-Z],\s*\d+(?:st|nd|rd|th)\s+(?:Regt\.?\s+|Regiment\s+)?(?:\([^)]+\)\s+)?(?:U\.S\.|Illinois|IL|Wisconsin|Indiana|IN|Texas|TX|Tennessee|TN|Mississippi|MS)[\w\s.'-]{0,36}?(?:Infantry|Vols\.?|Volunteers|Division))\b/i,
    /\b(Co\.\s*[A-Z],\s*\d+(?:st|nd|rd|th)\s+(?:Regt\.?\s+|Regiment\s+)?(?:U\.S\.|Illinois|IL|Wisconsin|Indiana|IN|Texas|TX|Tennessee|TN|Mississippi|MS)[\w\s.'-]{0,30}?(?:Infantry|Inf\.|Vols\.?|Volunteers))\b/i,
    /\b(Co\.\s*[A-Z],\s*[\w\s.'-]+?(?:Infantry|Vols\.?|Volunteers|Regiment|Militia))\b/i,
    /\b(Capt\.\s*[\w\s.'-]+?'s\s*(?:Co\.|Company)(?:,\s*[\w\s.'-]+?(?:Militia|Rangers))?)\b/i,
    /\b(\d+(?:st|nd|rd|th)\s+(?:Regt\.?\s+|Regiment\s+)?(?:U\.S\.|Illinois|IL|Wisconsin|Indiana|IN|Texas|TX|Tennessee|TN|Mississippi|MS|Depot|Division)[\w\s.'-]{0,36}?(?:Infantry|Brigade|Division|Volunteers|Vols\.?))\b/i,
    /\b(2nd Division(?: of the)? Frisian Civic Guard)\b/i,
    /\b(Scott Air Force Base Hospital)\b/i,
    /\b(Calvert County Maryland Militia)\b/i,
    /\b(Johnston County Colonial Militia)\b/i,
    /\b(Maryland Colonial Militia)\b/i,
    /\b(Westmoreland County Militia)\b/i,
    /\b(NC Militia|North Carolina Militia)\b/i,
    /\b(Continental Line)\b/i,
    /\b(Regiment Grenadiers en Jagers)\b/i,
    /\b(2nd U\.S\. Infantry)\b/i,
    /\b(Ottumwa Naval Pre-Flight)\b/i,
  ];
  for (const rx of patterns) {
    const m = text.match(rx);
    if (m?.[1]) {
      return m[1]
        .replace(/\bInf\.$/, "Infantry")
        .replace(/\bTN\b/, "Tennessee")
        .replace(/\s+/g, " ")
        .replace(/[.,;]+$/, "")
        .trim();
    }
  }
  return null;
}

function detectServiceYears(
  occAndEventsText: string,
  milEvents: LifeEvent[],
): string | null {
  // Check explicit dateText range on military events first (e.g. "1973–1974", "1832–1833", "1812–1815")
  for (const ev of milEvents) {
    if (ev.eventType !== "military") continue;
    const m = (ev.dateText ?? "").match(
      /\b((?:17|18|19|20)\d{2})\s*[–-]\s*((?:17|18|19|20)\d{2})\b/,
    );
    if (m) return `${m[1]}–${m[2]}`;
  }
  // Check explicit parenthetical service range in occupation or military events like "(1957–1958)"
  const parenYearRange = occAndEventsText.match(
    /\((?:[A-Z][a-z]{2,8}\.?\s+)?((?:17|18|19|20)\d{2})\s*[–-]\s*(?:[A-Z][a-z]{2,8}\.?\s+)?((?:17|18|19|20)\d{2})\)/,
  );
  if (parenYearRange) {
    const a = Number(parenYearRange[1]);
    const b = Number(parenYearRange[2]);
    if (b >= a && b - a <= 25) return `${a}–${b}`;
  }
  const activeYears = milEvents
    .filter((e) => e.eventType === "military" && !/pension/i.test(e.title))
    .map((e) => e.year)
    .filter((y): y is number => typeof y === "number")
    .sort((a, b) => a - b);
  if (
    activeYears.length >= 2 &&
    activeYears[activeYears.length - 1] - activeYears[0] <= 20
  ) {
    return activeYears[0] === activeYears[activeYears.length - 1]
      ? String(activeYears[0])
      : `${activeYears[0]}–${activeYears[activeYears.length - 1]}`;
  }
  if (activeYears.length === 1) return String(activeYears[0]);
  return null;
}

/**
 * Extracts a structured MilitaryProfile strictly for documented servicemembers/veterans.
 * Deliberately excludes Selective Service draft-registration-only cards and incidental
 * mentions of a spouse's, parent's, or child's service in biographies.
 */
export function extractMilitaryProfile(
  person: Person,
  personEvents: LifeEvent[],
  personArtifacts?: Artifact[],
): MilitaryProfile | null {
  const occ = person.occupation ?? "";
  const milEvents = personEvents.filter(
    (e) =>
      e.eventType === "military" ||
      DIRECT_MIL_EVENT_RX.test(`${e.title} ${e.description ?? ""}`),
  );
  const directOccMatch = DIRECT_SERVICE_OCC_RX.test(occ);

  // Only count actual military service/discharge/muster/pension records — NEVER draft cards alone!
  const ownMilArtifacts = (personArtifacts ?? []).filter(
    (a) =>
      a.artifactType === "military" &&
      !DRAFT_CARD_RX.test(`${a.title} ${a.description ?? ""}`) &&
      a.personIds.length <= 2 &&
      a.personIds[0] === person.id &&
      !/widow|headstone application.*signed by|liberty/i.test(a.title) &&
      person.sex !== "Female",
  );

  // Direct unambiguous service statements in story/notes (strictly excluding relatives' mentions)
  const storyNotes = `${person.story ?? ""} ${person.notes ?? ""}`;
  const directStoryMatch =
    person.sex === "Male" &&
    /\b(?:CSA,\s*Co\.|CSA\s+Co\.|Fighting in Company\s+[A-Z]|served in Co\.|Pvt\.\s+James M\. Wester|Co\.\s*K,\s*10th\s+Mississippi|Regiment Grenadiers en Jagers|Frisian Civic Guard|Mounted Ranger during the Black Hawk War|War of 1812 Captain|militia colonel by 1723|Stationed in Germany with the U\.S\. military|Scott Air Force Base Hospital)\b/i.test(
      storyNotes,
    );

  if (
    !directOccMatch &&
    milEvents.length === 0 &&
    ownMilArtifacts.length === 0 &&
    !directStoryMatch
  ) {
    return null;
  }

  // Pull only service-relevant sentences from story so we get accurate units/conflicts/years
  // (e.g. Carlton 1957–1958, Erling Korean War 1952–1954, William Koopman Co. K 131st Inf.)
  // without pulling in unrelated relatives' conflicts!
  const storySentences = (person.story ?? "")
    .split(/(?<=[.!?])\s+/)
    .filter(
      (s) =>
        /\b(served|enlisted|enlisting|entering the u\.s\.|inducted|drafted|fighting in|volunteered|stationed|honored as a|internship at scott|war of 1812|militia colonel|battle of okinawa|civic guard|grenadiers|national soldier|regular u\.s\. army)\b/i.test(
          s,
        ) &&
        !/\b(married|son of|daughter of|father of|mother of|brother of|sister of|grandson of|granddaughter of|watched .* serve)\b/i.test(
          s,
        ),
    );

  const occAndEvents = [
    occ,
    ...milEvents.map((e) => `${e.title} ${e.description ?? ""}`),
  ]
    .filter(Boolean)
    .join(" · ");

  const combined = [
    occAndEvents,
    ...storySentences,
    ...ownMilArtifacts.map((a) => `${a.title} ${a.description ?? ""}`),
    directStoryMatch ? `${person.story ?? ""} ${person.notes ?? ""}` : "",
  ]
    .filter(Boolean)
    .join(" · ");

  const branchCode = detectBranch(combined);
  const branchLabel = MILITARY_BRANCH_LABELS[branchCode];
  const conflict = detectConflict(occAndEvents) ?? detectConflict(combined);
  const rank = detectRank(occ, occAndEvents || combined);
  const unit = detectUnit(combined);
  const years = detectServiceYears(occAndEvents, milEvents);

  return {
    branchCode,
    branchLabel,
    conflict,
    rank,
    unit,
    years,
  };
}

/**
 * Classifies a single timeline event's military branch for inline Geist-style icon display.
 */
export function inferEventMilitaryBranch(
  title: string,
  description?: string | null,
  fallback?: MilitaryBranchCode,
): MilitaryBranchCode {
  const text = `${title} ${description ?? ""}`;
  const detected = detectBranch(text);
  if (detected === "us-military" && fallback) return fallback;
  return detected;
}

/**
 * Separates inline archival citations like "(PA Archives 6th Ser., Vol. II, p. 344)"
 * from event description prose so timeline cards stay calm and scannable.
 */
export function splitEventCitations(description: string): {
  prose: string;
  citations: string[];
} {
  const citations: string[] = [];
  const citRx =
    /\s*\(([^)]*(?:PA Archives|NARA|RG \d+|M\d+|Roll \d+|Vol\.|p\.\s*\d+|pp\.\s*\d+|Act #|Cert\.|Ctf\.|Pension|S\.\s*\d+|S-\d+|pd\d+|pg\d+|pv\d+|gra:|frl:|nha:|rad:|srt:)[^)]*)\)/gi;
  const prose = description
    .replace(citRx, (_m, inner: string) => {
      citations.push(inner.trim());
      return "";
    })
    .replace(/\s+([.,;:])/g, "$1")
    .replace(/\s{2,}/g, " ")
    .trim();
  return { prose, citations };
}
