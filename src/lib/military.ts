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
  /\b(enlisted|drafted|served overseas|served in the (?:united states|u\.s\.|union|confederate)|honorable discharge|honorably discharged|regiment|infantry|u\.s\. navy|u\.s\. army|militia|oath of allegiance|pension declaration|spanish-american war service|wwi u\.s\.|wwii)\b/i;

function detectBranch(text: string): MilitaryBranchCode {
  if (
    /\b(u\.s\.\s*navy|navy|naval|seaman|sailor|ottumwa naval)\b/i.test(text)
  ) {
    return "us-navy";
  }
  if (/\b(marine corps|u\.s\.\s*marines?)\b/i.test(text)) {
    return "us-marines";
  }
  if (/\b(air force|army air)\b/i.test(text)) {
    return "us-air-force";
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
    /\b(confederate|csa\s|10th ms|10th mississippi|31st mississippi|31 miss|31 reg't mississippi)\b/i.test(
      text,
    )
  ) {
    return "confederate-army";
  }
  if (
    /\b(revolutionary war|continental line|westmoreland|yohogania|george rogers clark|calvert county maryland militia|nc militia|colonial militia|johnston county colonial militia|frontier ranger)\b/i.test(
      text,
    )
  ) {
    return "continental-militia";
  }
  if (
    /\b(grenadiers en jagers|national soldier|norske|kongelige)\b/i.test(text)
  ) {
    return "european-military";
  }
  if (
    /\b(u\.s\.\s*army|united states army|army|infantry|depot brigade|33rd division|4th.*texas|2nd u\.s\. infantry)\b/i.test(
      text,
    )
  ) {
    return "us-army";
  }
  return "us-military";
}

function detectConflict(text: string): string | null {
  if (/\b(world war ii|wwii)\b/i.test(text)) return "World War II";
  if (/\b(world war i|wwi)\b/i.test(text)) return "World War I";
  if (/\b(spanish-american war)\b/i.test(text)) return "Spanish-American War";
  if (
    /\b(civil war|union army|confederate|54th.*il|49th wisconsin|11th in|2nd u\.s\. volunteer infantry|31st mississippi|10th mississippi|10th ms)\b/i.test(
      text,
    )
  ) {
    return "Civil War";
  }
  if (
    /\b(revolutionary war|continental line|yohogania|george rogers clark|pension s\.?\s*3707|s-32533)\b/i.test(
      text,
    )
  ) {
    return "Revolutionary War";
  }
  if (/\b(colonial militia)\b/i.test(text)) return "Colonial Militia";
  if (/\b(1955[–-]1957|korean|cold war)\b/i.test(text)) return "Cold War Era";
  return null;
}

function stripCommanderMentions(text: string): string {
  return text
    .replace(
      /\b(?:under|by|with|in|of|to|alongside)\s+(?:(?:Lt\.|Maj\.|Brig\.)\s*)?(?:Col\.|Colonel|Capt\.|Captain|Lt\.|Lieutenant|Gen\.|General|Maj\.|Major)\s+[A-Z][\w.'-]*(?:\s+[A-Z][\w.'-]*){0,2}(?:'s)?/gi,
      " ",
    )
    .replace(
      /\(\s*(?:(?:Lt\.|Maj\.|Brig\.)\s*)?(?:Col\.|Colonel|Capt\.|Captain|Lt\.|Lieutenant|Gen\.|General)\s+[A-Z][\w.'-]*(?:\s+[A-Z][\w.'-]*){0,2}(?:'s)?[^)]*\)/gi,
      " ",
    )
    .replace(
      /\b(?:Capt\.|Captain|Col\.|Colonel|Lt\.|Lieutenant|Gen\.|General)\s+[A-Z][\w.'-]*(?:\s+[A-Z][\w.'-]*){0,2}'s\s+(?:Co\.|Company|Regt\.|Regiment|Battalion)/gi,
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
    [/\brevolutionary war nurse\b/i, "Patriot Nurse"],
    [/\bfrontier ranger\b/i, "Frontier Ranger"],
    [/\bnational soldier\b/i, "National Soldier"],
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
    /\b(Co\.\s*[A-Z],\s*\d+(?:st|nd|rd|th)\s+(?:Regt\.?\s+|Regiment\s+)?(?:U\.S\.|Illinois|IL|Wisconsin|Indiana|IN|Texas|TX|Mississippi|MS)[\w\s.'-]{0,30}?(?:Infantry|Vols\.?|Volunteers))\b/i,
    /\b(Co\.\s*[A-Z],\s*[\w\s.'-]+?(?:Infantry|Vols\.?|Volunteers|Regiment|Militia))\b/i,
    /\b(Capt\.\s*[\w\s.'-]+?'s\s*(?:Co\.|Company)(?:,\s*[\w\s.'-]+?(?:Militia|Rangers))?)\b/i,
    /\b(\d+(?:st|nd|rd|th)\s+(?:Regt\.?\s+|Regiment\s+)?(?:U\.S\.|Illinois|IL|Wisconsin|Indiana|IN|Texas|TX|Mississippi|MS|Depot|Division)[\w\s.'-]{0,36}?(?:Infantry|Brigade|Division|Volunteers|Vols\.?))\b/i,
    /\b(Calvert County Maryland Militia)\b/i,
    /\b(Johnston County Colonial Militia)\b/i,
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
  // Check explicit parenthetical service range in occupation/events like "(1955–1957)" or "(1898–1899)"
  const rangeMatch = occAndEventsText.match(
    /\(((?:17|18|19)\d{2})\s*[–-]\s*((?:17|18|19)\d{2})\)/,
  );
  if (rangeMatch) {
    const a = Number(rangeMatch[1]);
    const b = Number(rangeMatch[2]);
    if (b >= a && b - a <= 25) return `${a}–${b}`;
  }
  // Ignore later pension declarations (e.g. 1833 RevWar pension) when deriving active service years
  const activeYears = milEvents
    .filter((e) => !/pension/i.test(e.title))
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
 * Deliberately ignores incidental mentions of a spouse's or child's service in biographies.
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

  const ownMilArtifacts = (personArtifacts ?? []).filter(
    (a) =>
      a.artifactType === "military" &&
      a.personIds.length <= 2 &&
      a.personIds[0] === person.id &&
      !/widow|headstone application.*signed by|liberty/i.test(a.title) &&
      person.sex !== "Female",
  );

  const noteService =
    /Regiment Grenadiers en Jagers/i.test(person.notes ?? "") &&
    person.sex === "Male";
  const directSoldierPhrase =
    person.sex === "Male" &&
    /\b(?:CSA,\s*Co\.|served in Co\.|Pvt\.\s+James M\. Wester|Co\.\s*K,\s*10th\s+Mississippi)\b/i.test(
      `${person.story ?? ""} ${person.notes ?? ""}`,
    );

  if (
    !directOccMatch &&
    milEvents.length === 0 &&
    ownMilArtifacts.length === 0 &&
    !noteService &&
    !directSoldierPhrase
  ) {
    return null;
  }

  const occAndEvents = [
    occ,
    ...milEvents.map((e) => `${e.title} ${e.description ?? ""}`),
  ]
    .filter(Boolean)
    .join(" · ");

  const combined = [
    occAndEvents,
    ...ownMilArtifacts.map((a) => `${a.title} ${a.description ?? ""}`),
    noteService ? (person.notes ?? "") : "",
    directSoldierPhrase ? `${person.story ?? ""} ${person.notes ?? ""}` : "",
  ]
    .filter(Boolean)
    .join(" · ");

  const branchCode = detectBranch(combined);
  const branchLabel = MILITARY_BRANCH_LABELS[branchCode];
  const conflict = detectConflict(combined);
  const rank = detectRank(occ, combined);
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
