import { formatShortPlace } from "./countries";
import { splitEventCitations } from "./military";
import type { Artifact, Person, SourceCitation } from "./types";

const PURE_CITATION_PATTERNS: RegExp[] = [
  /^MOMS\b/i,
  /^Minnesota Official Marriage System\b/i,
  /^Confirmed (?:by|via|as)\b/i,
  /^Verified (?:by|via)\b/i,
  /^Established (?:by|via|\w+\s+\d{4}\s+via)\b/i,
  /^Recorded in\b/i,
  /^Documented in\b/i,
  /^Active duty service documented in\b/i,
  /^Original (?:scan|AlleGroningers)\b/i,
  /^Official Texas DSHS\b/i,
  /^(?:Marriage|Wedding) date\b.*\bconfirmed by\b/i,
  /^(?:Cagli|Torino|Rakitna|Kviteseid|Tinn|Golo)\b.*(?:act|register|folio|entry|MINI|p\.)/i,
  /^Parents of (?:legitimate )?(?:son|daughter|Giuseppe|Ole|Lars|Johannes|Eli|Oline)\b/i,
  /^1900 Lamar County census records\b/i,
  /^Confirmed (?:World War|WW[I12]|veteran)\b/i,
  /https?:\/\/\S+/,
];

/**
 * Separates genuine human narrative context from dry archival reference strings
 * (e.g. "MOMS St. Louis County Marriage Certificate 37000085.") so bare citations
 * render as quiet muted source lines instead of bordered prose boxes.
 */
export function classifyEventNote(rawNote: string | null | undefined): {
  prose: string | null;
  citations: string[];
} {
  if (!rawNote?.trim()) return { prose: null, citations: [] };
  const cleaned = rawNote.trim();

  // Strip raw URLs from displayed citation strings cleanly
  const { prose, citations } = splitEventCitations(cleaned);
  if (!prose) return { prose: null, citations };

  const isPureCitation = PURE_CITATION_PATTERNS.some((rx) => rx.test(prose));
  if (isPureCitation) {
    const cleanCite = prose
      .replace(/:\s*https?:\/\/\S+/g, "")
      .replace(/\s*https?:\/\/\S+/g, "")
      .replace(/\.$/, "")
      .trim();
    return {
      prose: null,
      citations: cleanCite ? [cleanCite, ...citations] : citations,
    };
  }

  return { prose, citations };
}

/**
 * Resolves a clickable official archive URL for a dry citation string when no
 * scanned local Artifact exists yet (e.g. MOMS index-only marriage cert, VA BIRLS,
 * Digitalarkivet, MNHS, Antenati, AlleGroningers, Texas DSHS, Matricula).
 */
export function resolveCitationUrl(
  citation: string,
  personSources: SourceCitation[],
): string | null {
  // 1. Check for a specific Digitalarkivet record ID like pv00000001962907 / pd... / pk...
  const daMatch = citation.match(/\b(p[vdkf]\d{12,})\b/i);
  if (daMatch?.[1]) {
    const id = daMatch[1];
    const kind = id.startsWith("pv")
      ? "327"
      : id.startsWith("pd")
        ? "255"
        : id.startsWith("pk")
          ? "279"
          : "255";
    return `https://www.digitalarkivet.no/view/${kind}/${id}`;
  }

  // 2. Match against the person's own verified SourceRecords with URLs (e.g. Antenati / OpenArchieven / GenLookups)
  const lower = citation.toLowerCase();
  for (const src of personSources) {
    if (!src.url) continue;
    const srcHay =
      `${src.title} ${src.repository ?? ""} ${src.citation ?? ""}`.toLowerCase();
    // Match by certificate/act/file number token (5+ digits or #digits)
    const numMatch = citation.match(/\b(?:#?\d{5,}|act\s+\d+|file\s+#?\d+)\b/i);
    if (numMatch && srcHay.includes(numMatch[0].toLowerCase())) {
      return src.url;
    }
    if (
      (lower.includes("cagli") &&
        srcHay.includes("cagli") &&
        lower.includes("act")) ||
      (lower.includes("grijpskerk") && srcHay.includes("grijpskerk")) ||
      (lower.includes("stedum") && srcHay.includes("stedum")) ||
      (lower.includes("pipestone") && srcHay.includes("pipestone")) ||
      (lower.includes("texas dshs") && srcHay.includes("texas"))
    ) {
      return src.url;
    }
  }

  // 3. Official public archive portals for index-only citations
  if (/\b(?:MOMS|Minnesota Official Marriage System)\b/i.test(citation)) {
    return "https://moms.mn.gov/Search";
  }
  if (/\b(?:VA\s+BIRLS|BIRLS)\b/i.test(citation)) {
    return "https://www.birls.org/#search";
  }
  if (/\bMNHS\b/i.test(citation)) {
    return "https://www.mnhs.org/people";
  }
  if (/\b(?:AlleGroningers|gra:[0-9a-f]+|OpenArchieven)\b/i.test(citation)) {
    return "https://www.openarchieven.nl/";
  }
  if (/\b(?:Antenati|Cagli civil|Torino Civil)\b/i.test(citation)) {
    return "https://antenati.cultura.gov.it/";
  }
  if (/\b(?:Texas DSHS)\b/i.test(citation)) {
    return "https://www.dshs.texas.gov/vital-statistics";
  }
  if (/\b(?:Rakitna parish|Golo parish|Matricula)\b/i.test(citation)) {
    return "https://data.matricula-online.eu/";
  }
  if (/\bDigitalarkivet\b/i.test(citation)) {
    return "https://www.digitalarkivet.no/en/";
  }
  if (/\bNARA\b/i.test(citation)) {
    return "https://aad.archives.gov/aad/";
  }
  return null;
}

/**
 * Strips redundant trailing "in City, State" from an event title when the
 * event's concise place metadata already shows that exact city/state below.
 */
export function cleanEventTitle(
  title: string,
  place: string | null | undefined,
): string {
  if (!place) return title;
  const shortPlace = formatShortPlace(place);
  if (!shortPlace) return title;

  // Match trailing "in <shortPlace>" or "in <City>"
  const cityOnly = shortPlace.split(",")[0]?.trim() ?? "";
  for (const needle of [shortPlace, cityOnly]) {
    if (needle.length < 4) continue;
    const escaped = needle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const rx = new RegExp(`\\s+(?:in|at)\\s+${escaped}$`, "i");
    if (rx.test(title)) {
      const stripped = title.replace(rx, "").trim();
      if (stripped.length >= 6) return stripped;
    }
  }
  return title;
}

const TITLE_STOPWORDS = new Set([
  "the",
  "and",
  "for",
  "from",
  "with",
  "into",
  "that",
  "this",
  "near",
  "born",
  "died",
  "married",
  "served",
  "service",
  "county",
  "township",
  "minnesota",
  "texas",
  "iowa",
  "illinois",
  "ohio",
  "tennessee",
  "norway",
  "italy",
  "united",
  "states",
  "american",
  "family",
  "record",
  "certificate",
  "official",
  "federal",
  "portrait",
  "photo",
  "photograph",
]);

function significantTokens(text: string): Set<string> {
  const out = new Set<string>();
  for (const w of text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .split(" ")) {
    if (w.length >= 4 && !TITLE_STOPWORDS.has(w)) {
      out.add(w);
    }
  }
  return out;
}

export interface EventMatchContext {
  id: string;
  eventType?: string | null;
  year: number | null;
  title: string;
  spouseId?: string | null;
}

function artifactBelongsPrimarilyTo(
  artifact: Artifact,
  person: Person,
): boolean {
  if (artifact.personIds.length <= 2) return true;
  const hay = artifact.title.toLowerCase();
  const fn = person.firstName.toLowerCase();
  const nick = person.nickname?.toLowerCase();
  if (fn.length >= 3 && hay.includes(fn)) return true;
  if (nick && nick.length >= 3 && hay.includes(nick)) return true;
  return false;
}

function yearClose(
  a: number | null | undefined,
  b: number | null | undefined,
  tolerance: number,
): boolean {
  if (a == null || b == null) return false;
  return Math.abs(a - b) <= tolerance;
}

/**
 * Matches up to `maxResults` relevant archival Artifacts (preferring real
 * scanned images with `blobUrl`) to a specific Life Event on a person's profile.
 */
export function matchArtifactsForEvent(
  event: EventMatchContext,
  person: Person,
  personArtifacts: Artifact[],
  usedArtifactIds: Set<string>,
  maxResults = 2,
): Artifact[] {
  const kind =
    event.id === "synthetic-birth"
      ? "birth"
      : event.id === "synthetic-death"
        ? "death"
        : event.id.startsWith("union-") || event.eventType === "marriage"
          ? "marriage"
          : (event.eventType ?? "other");

  // Never attach parent's own artifacts to "Birth of Child" or "Adopted Child" synthetic rows
  if (event.id.startsWith("child-birth-")) return [];

  const evTokens = significantTokens(event.title);
  const scored: Array<{ artifact: Artifact; score: number }> = [];

  for (const a of personArtifacts) {
    if (usedArtifactIds.has(a.id)) continue;
    // Prefer artifacts that actually have a preview image or a focused primary record
    const titleLower = a.title.toLowerCase();
    // Skip broad multi-generation ancestral charts / lineage notes on individual life events
    if (
      /\b(ancestral chart|lineage note|date questionnaire|memory book|family dates)\b/i.test(
        titleLower,
      )
    ) {
      continue;
    }

    let score = 0;

    if (kind === "birth") {
      const isBirthType = a.artifactType === "birth_record";
      const isBirthTitle =
        /\b(birth|baptis|christen|dåp|nati|baby photo|only baby)\b/i.test(
          titleLower,
        );
      if (
        (isBirthType || isBirthTitle) &&
        artifactBelongsPrimarilyTo(a, person)
      ) {
        if (
          !a.year ||
          !person.birthYear ||
          yearClose(a.year, person.birthYear, 2) ||
          /delayed birth|birth certificate|birth index/i.test(titleLower)
        ) {
          score = isBirthType
            ? 90
            : /birth certificate/i.test(titleLower)
              ? 85
              : 65;
        }
      }
    } else if (kind === "marriage") {
      const isMarriageType = a.artifactType === "marriage_record";
      const isMarriageTitle =
        /\b(marriage|wedding|vows|bridal|certificate of marriage|matrimoni|vielse)\b/i.test(
          titleLower,
        );
      if (isMarriageType || isMarriageTitle) {
        const matchesSpouse =
          !event.spouseId || a.personIds.includes(event.spouseId);
        const matchesYear =
          !event.year || !a.year || yearClose(a.year, event.year, 2);
        if (matchesSpouse && matchesYear) {
          score = isMarriageType ? 95 : 75;
        }
      }
    } else if (kind === "death") {
      const isDeathType =
        a.artifactType === "death_record" ||
        a.artifactType === "obituary" ||
        a.artifactType === "gravestone";
      const isDeathTitle =
        /\b(death certificate|death record|obituary|gravestone|headstone|tombstone|memorial certificate|burial|cemetery)\b/i.test(
          titleLower,
        );
      if (
        (isDeathType || isDeathTitle) &&
        artifactBelongsPrimarilyTo(a, person)
      ) {
        if (
          !a.year ||
          !person.deathYear ||
          yearClose(a.year, person.deathYear, 2) ||
          a.artifactType === "gravestone"
        ) {
          score =
            a.artifactType === "death_record"
              ? 95
              : a.artifactType === "obituary"
                ? 85
                : a.artifactType === "gravestone"
                  ? 75
                  : 70;
        }
      }
    } else if (kind === "military") {
      if (/\bmemorial certificate\b/i.test(titleLower)) continue;
      const isMilType =
        a.artifactType === "military" || a.artifactType === "military_record";
      const isMilTitle =
        /\b(oath|militia|enlist|discharge|separation|draft|pension|army|navy|air force|marine|liberty card|truman|gi bill|infantry|wwi|wwii|civil war|revolutionary war|uniform)\b/i.test(
          titleLower,
        );
      if ((isMilType || isMilTitle) && artifactBelongsPrimarilyTo(a, person)) {
        // Check token overlap + year match so multi-event veterans (like Dora 1945 vs 1948 vs 1953) match cleanly!
        const aTokens = significantTokens(a.title);
        let overlap = 0;
        for (const t of evTokens) {
          if (aTokens.has(t)) overlap += 1;
        }
        const exactYear = yearClose(a.year, event.year, 0);
        const closeYear = yearClose(a.year, event.year, 2);
        if (exactYear) {
          score = 80 + overlap * 12 + (isMilType ? 10 : 0);
        } else if (closeYear && overlap >= 1) {
          score = 65 + overlap * 10;
        } else if (overlap >= 2) {
          score = 55 + overlap * 10;
        } else if (
          isMilType &&
          (!event.year || !a.year || yearClose(a.year, event.year, 3))
        ) {
          score = 50;
        }
      }
    } else if (kind === "immigration" || kind === "migration") {
      const isShipType = a.artifactType === "ship_manifest";
      const isShipTitle =
        /\b(manifest|passenger|s\.s\.|steamer|bark|emigra|immigra|ellis island|declaration of intention|naturalization|fire|relocation)\b/i.test(
          titleLower,
        );
      if (isShipType || isShipTitle) {
        if (!event.year || !a.year || yearClose(a.year, event.year, 2)) {
          score = isShipType ? 95 : 75;
        }
      }
    } else if (kind === "census") {
      if (
        a.artifactType === "census" &&
        event.year != null &&
        a.year === event.year
      ) {
        score = 95;
      }
    } else {
      // milestone, education, confirmation, residence, occupation
      const aTokens = significantTokens(a.title);
      let overlap = 0;
      for (const t of evTokens) {
        if (aTokens.has(t)) overlap += 1;
      }
      const exactYear = yearClose(a.year, event.year, 0);
      const closeYear = yearClose(a.year, event.year, 1);
      if (exactYear && overlap >= 1) {
        score = 75 + overlap * 12;
      } else if (closeYear && overlap >= 2) {
        score = 68 + overlap * 10;
      } else if (overlap >= 2) {
        score = 58 + overlap * 8;
      }
    }

    if (score > 0) {
      // Strongly prefer visual scanned artifacts over text-only placeholders
      if (a.blobUrl) score += 20;
      scored.push({ artifact: a, score });
    }
  }

  scored.sort((a, b) => b.score - a.score);
  const picked = scored.slice(0, maxResults).map((x) => x.artifact);
  for (const p of picked) usedArtifactIds.add(p.id);
  return picked;
}
