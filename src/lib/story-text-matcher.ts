import type { ArchiveIndex } from "./genealogy";
import { formatDisplayName } from "./genealogy";
import type { Person } from "./types";

export interface StorySegment {
  type: "text" | "pill";
  text: string;
  person?: Person;
}

/**
 * Fold diacritics & Nordic/Germanic ligatures so "Bøen" matches "Boen",
 * "Sæther" matches "Sather", "Bjørklien" matches "Bjorklien", etc.
 * Preserves character length mapping via token-level normalization? No — note
 * æ->ae changes length, so we normalize BOTH alias and source consistently
 * using 1-to-1 char folding for regex index alignment!
 */
export function foldForMatch(s: string): string {
  return s
    .replace(/[øØ]/g, "o")
    .replace(/[åÅ]/g, "a")
    .replace(/[äÄáàâãÁÀÂÃ]/g, "a")
    .replace(/[éèêëÉÈÊË]/g, "e")
    .replace(/[íìîïÍÌÎÏ]/g, "i")
    .replace(/[óòôõöÓÒÔÕÖ]/g, "o")
    .replace(/[úùûüÚÙÛÜ]/g, "u")
    .replace(/[ýÿÝŸ]/g, "y")
    .replace(/[ñÑ]/g, "n")
    .replace(/[çÇćčĆČ]/g, "c")
    .replace(/[šŠ]/g, "s")
    .replace(/[žŽ]/g, "z")
    .replace(/[łŁ]/g, "l")
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .toLowerCase();
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const FIRST_NAME_VARIANTS: Record<string, string[]> = {
  rosa: ["Rose"],
  rose: ["Rosa"],
  goldie: ["Golda"],
  golda: ["Goldie"],
  randal: ["Randy"],
  robert: ["Bob"],
  joseph: ["Joe"],
  peter: ["Pete"],
  william: ["Bill", "Will"],
  edward: ["Ed"],
  richard: ["Dick"],
  charles: ["Charlie", "Chuck"],
  thomas: ["Tom"],
  james: ["Jim"],
  alipio: ["Al"],
  margaret: ["Maggie"],
  elizabeth: ["Betty", "Lizzie", "Libbie"],
  catherine: ["Katie", "Kate"],
  katherine: ["Katie", "Kate"],
  trientje: ["Katie"],
  anne: ["Anna", "Annie"],
  anna: ["Anne", "Annie"],
  regine: ["Regina"],
  regina: ["Regine"],
  otillia: ["Tilla", "Otilie"],
};

const STOP_SINGLE_WORDS = new Set([
  "may",
  "june",
  "april",
  "march",
  "august",
  "king",
  "duke",
  "earl",
  "mark",
  "mary",
  "john",
  "james",
  "william",
  "thomas",
  "george",
  "henry",
  "frank",
  "jack",
  "gene",
  "anna",
  "anne",
  "hans",
  "ole",
  "lars",
  "anders",
  "peter",
  "paul",
  "will",
  "bill",
  "bob",
  "tom",
  "jim",
  "joe",
  "sam",
  "art",
  "bud",
  "grace",
  "hope",
  "grant",
  "stone",
  "wood",
  "west",
  "north",
  "south",
  "east",
  "young",
  "green",
  "brown",
  "white",
  "black",
  "smith",
  "baker",
  "miller",
  "tune",
  "bean",
  "bell",
  "bond",
  "hill",
  "hall",
  "park",
  "lake",
  "lane",
  "dale",
  "clay",
  "ford",
  "rock",
  "pine",
  "long",
  "little",
  "short",
  "state",
  "county",
  "maria",
  "jane",
  "sarah",
  "elizabeth",
  "margaret",
  "robert",
  "charles",
  "edward",
  "joseph",
  "richard",
  "david",
  "michael",
  "jacob",
  "jan",
  "albert",
  "anton",
  "clara",
  "helen",
]);

function addNickForms(
  add: (s: string) => void,
  prefix: string,
  nick: string,
  suffix: string,
) {
  add(`${prefix} ('${nick}') ${suffix}`);
  add(`${prefix} ("${nick}") ${suffix}`);
  add(`${prefix} (${nick}) ${suffix}`);
  add(`${prefix} '${nick}' ${suffix}`);
  add(`${prefix} "${nick}" ${suffix}`);
}

export function buildAliasesForPerson(
  p: Person,
  allowShortForms: boolean,
  fullVariants = true,
  spouseSurnames: string[] = [],
): string[] {
  const out = new Set<string>();
  const add = (s?: string | null) => {
    const clean = s?.replace(/\s+/g, " ").trim();
    if (clean && clean.length >= 3) {
      out.add(clean);
      if (/[æÆ]/.test(clean)) {
        out.add(clean.replace(/æ/g, "ae").replace(/Æ/g, "Ae"));
        out.add(clean.replace(/æ/g, "a").replace(/Æ/g, "A"));
      }
    }
  };

  const first = p.firstName.trim();
  const mid = p.middleName?.trim() || "";
  const last = p.lastName.trim();
  const maiden = p.maidenName?.trim() || "";
  const nick = p.nickname?.trim() || "";

  if (!fullVariants) {
    // Lean canonical multi-word forms for distant archive-wide people (Tier 4)
    add([first, mid, last].filter(Boolean).join(" "));
    add(`${first} ${last}`);
    if (maiden && foldForMatch(maiden) !== foldForMatch(last)) {
      add(`${first} ${maiden}`);
      add(`${first} (${maiden}) ${last}`);
    }
    if (nick) add(`${nick} ${last}`);
    return Array.from(out);
  }

  const firstVariants = new Set<string>([first]);
  if (allowShortForms) {
    for (const v of FIRST_NAME_VARIANTS[foldForMatch(first)] ?? []) {
      firstVariants.add(v);
    }
  }
  if (nick && !nick.includes(" ")) {
    firstVariants.add(nick);
  }

  // Distinct married surnames from unions (for women stored under their maiden name!)
  const extraMarriedSurnames = spouseSurnames.filter(
    (s) =>
      s &&
      foldForMatch(s) !== foldForMatch(last) &&
      foldForMatch(s) !== foldForMatch(maiden),
  );

  for (const fn of firstVariants) {
    const full = [fn, mid, last].filter(Boolean).join(" ");
    const firstLast = `${fn} ${last}`;
    add(full);
    add(firstLast);
    if (mid) {
      add(`${fn} ${mid}`);
      const midFirst = mid.split(" ")[0];
      if (midFirst && midFirst !== mid && midFirst.length >= 2) {
        add(`${fn} ${midFirst} ${last}`);
        if (allowShortForms) add(`${fn} ${midFirst}`);
      }
    }

    if (maiden && foldForMatch(maiden) !== foldForMatch(last)) {
      add(`${fn} ${maiden}`);
      add(`${fn} ${maiden} ${last}`);
      add(`${fn} (${maiden}) ${last}`);
      add(`${fn} (${maiden})`);
      if (mid) {
        add(`${fn} ${mid} ${maiden}`);
        add(`${fn} ${mid} ${maiden} ${last}`);
        add(`${fn} ${mid} (${maiden}) ${last}`);
        add(`${fn} ${mid} (${maiden})`);
      }
    }

    // Women stored under their maiden name in GEDCOM (e.g. "Kathryn Ann (Pendley) Edwards", "Lena Greenfield Pendley")
    for (const spLast of extraMarriedSurnames) {
      add(`${fn} (${last}) ${spLast}`);
      add(`${fn} ${last} ${spLast}`);
      add(`${fn} (${spLast})`);
      add(`${fn} ${spLast}`);
      if (mid) {
        add(`${fn} ${mid} (${last}) ${spLast}`);
        add(`${fn} ${mid} ${last} ${spLast}`);
        add(`${fn} ${mid} (${spLast})`);
        add(`${fn} ${mid} ${spLast}`);
      }
      if (nick && fn === first) {
        addNickForms(add, fn, nick, `${last} ${spLast}`);
        addNickForms(add, fn, nick, `(${last}) ${spLast}`);
        if (mid) {
          addNickForms(add, `${fn} ${mid}`, nick, `${last} ${spLast}`);
          addNickForms(add, `${fn} ${mid}`, nick, `(${last}) ${spLast}`);
        }
      }
    }
    // Remarried women cited with both married surnames (e.g. "Bessie (Goodwin) Siddle Toon")
    if (extraMarriedSurnames.length >= 2) {
      for (const s1 of extraMarriedSurnames) {
        for (const s2 of extraMarriedSurnames) {
          if (s1 === s2) continue;
          add(`${fn} (${last}) ${s1} ${s2}`);
          if (maiden) add(`${fn} (${maiden}) ${s1} ${s2}`);
        }
      }
    }

    // "First (Last)" or "First Maiden (Last)" when prose puts married surname in parens e.g. "Tone Kragnes (Kassenborg)", "Betty Ruth (Groff)"
    if (last) {
      add(`${fn} (${last})`);
      if (mid) add(`${fn} ${mid} (${last})`);
      if (maiden && foldForMatch(maiden) !== foldForMatch(last)) {
        add(`${fn} ${maiden} (${last})`);
      }
    }

    if (nick && fn === first) {
      addNickForms(add, fn, nick, last);
      if (mid) addNickForms(add, `${fn} ${mid}`, nick, last);
      if (maiden) {
        addNickForms(add, fn, nick, maiden);
        addNickForms(add, fn, nick, `${maiden} ${last}`);
        addNickForms(add, fn, nick, `(${maiden}) ${last}`);
        if (mid) {
          addNickForms(add, `${fn} ${mid}`, nick, maiden);
          addNickForms(add, `${fn} ${mid}`, nick, `${maiden} ${last}`);
          addNickForms(add, `${fn} ${mid}`, nick, `(${maiden}) ${last}`);
        }
      }
    }

    // Honorific variants
    for (const title of [
      "Dr.",
      "Col.",
      "Capt.",
      "Maj.",
      "Rev.",
      "Sgt.",
      "Lt.",
      "Pvt.",
    ]) {
      add(`${title} ${full}`);
      add(`${title} ${firstLast}`);
    }
  }

  add(formatDisplayName(p));

  if (nick?.includes(" ")) {
    add(nick);
    add(`${nick} ${last}`);
    if (maiden) add(`${nick} ${maiden}`);
  }

  // Single-word forms ONLY for immediate family (guarded at match time against partial leaks!)
  if (allowShortForms) {
    if (first.length >= 3) add(first);
    if (nick.length >= 3) add(nick);
    for (const v of FIRST_NAME_VARIANTS[foldForMatch(first)] ?? []) {
      if (v.length >= 3) add(v);
    }
  }

  return Array.from(out);
}

interface TieredPools {
  tier1: Map<string, Person>; // parents, spouses, children
  tier2: Map<string, Person>; // siblings, grandparents, grandchildren, in-laws, co-parents
  tier3: Map<string, Person>; // extended neighborhood (aunts/uncles, nieces/nephews, great-grandparents, etc.)
  tier4: Map<string, Person>; // rest of archive (multi-word only)
}

function collectTieredPools(person: Person, index: ArchiveIndex): TieredPools {
  const tier1 = new Map<string, Person>();
  const tier2 = new Map<string, Person>();
  const tier3 = new Map<string, Person>();
  const tier4 = new Map<string, Person>();

  const put = (target: Map<string, Person>, p?: Person) => {
    if (!p || p.id === person.id) return;
    if (tier1.has(p.id) || tier2.has(p.id) || tier3.has(p.id)) return;
    target.set(p.id, p);
  };

  const parents = index.parentsOf.get(person.id) ?? [];
  const children = index.childrenOf.get(person.id) ?? [];
  const spouses = (index.unionsOf.get(person.id) ?? []).map((u) => u.spouse);

  for (const p of [...parents, ...children, ...spouses]) put(tier1, p);

  // Tier 2: siblings, grandparents, grandchildren, children's spouses, co-parents, spouses' parents & children
  for (const par of parents) {
    for (const sib of index.childrenOf.get(par.id) ?? []) put(tier2, sib);
    for (const gp of index.parentsOf.get(par.id) ?? []) put(tier2, gp);
  }
  for (const child of children) {
    for (const u of index.unionsOf.get(child.id) ?? []) put(tier2, u.spouse);
    for (const coPar of index.parentsOf.get(child.id) ?? []) put(tier2, coPar);
    for (const gc of index.childrenOf.get(child.id) ?? []) put(tier2, gc);
  }
  for (const sp of spouses) {
    for (const spPar of index.parentsOf.get(sp.id) ?? []) put(tier2, spPar);
    for (const spChild of index.childrenOf.get(sp.id) ?? [])
      put(tier2, spChild);
  }

  // Tier 3: extended neighborhood
  for (const par of parents) {
    for (const sib of index.childrenOf.get(par.id) ?? []) {
      for (const u of index.unionsOf.get(sib.id) ?? []) put(tier3, u.spouse);
      for (const neph of index.childrenOf.get(sib.id) ?? []) put(tier3, neph);
    }
    for (const gp of index.parentsOf.get(par.id) ?? []) {
      for (const auntUncle of index.childrenOf.get(gp.id) ?? []) {
        put(tier3, auntUncle);
      }
      for (const ggp of index.parentsOf.get(gp.id) ?? []) put(tier3, ggp);
    }
  }
  for (const child of children) {
    for (const gc of index.childrenOf.get(child.id) ?? []) {
      for (const ggc of index.childrenOf.get(gc.id) ?? []) {
        put(tier3, ggc);
        for (const gggc of index.childrenOf.get(ggc.id) ?? []) put(tier3, gggc);
      }
    }
  }
  for (const sp of spouses) {
    for (const spU of index.unionsOf.get(sp.id) ?? []) put(tier3, spU.spouse);
  }

  // Tier 4: rest of archive
  for (const p of index.byId.values()) {
    if (p.id === person.id) continue;
    if (tier1.has(p.id) || tier2.has(p.id) || tier3.has(p.id)) continue;
    tier4.set(p.id, p);
  }

  return { tier1, tier2, tier3, tier4 };
}

export interface CompiledStoryMatcher {
  regex: RegExp | null;
  aliasToPerson: Map<string, Person>;
  currentFirstFolded: string;
}

export function compileStoryMatcher(
  currentPerson: Person,
  index: ArchiveIndex,
  storyText?: string,
): CompiledStoryMatcher {
  const { tier1, tier2, tier3, tier4 } = collectTieredPools(
    currentPerson,
    index,
  );

  const foldedStory = storyText ? foldForMatch(storyText) : null;
  const finalMap = new Map<string, Person>();
  const blocked = new Set<string>();
  const currentFirstFolded = foldForMatch(currentPerson.firstName);

  // Block currentPerson's own primary names so we never self-link
  blocked.add(currentFirstFolded);
  blocked.add(
    foldForMatch(`${currentPerson.firstName} ${currentPerson.lastName}`),
  );
  if (currentPerson.middleName) {
    blocked.add(
      foldForMatch(
        `${currentPerson.firstName} ${currentPerson.middleName} ${currentPerson.lastName}`,
      ),
    );
  }

  const registerTier = (
    pool: Map<string, Person>,
    allowShortForms: boolean,
    multiWordOnly: boolean,
    fullVariants: boolean,
  ) => {
    const tierMap = new Map<string, Person | "AMBIGUOUS">();
    for (const p of pool.values()) {
      const spouseSurnames = fullVariants
        ? (index.unionsOf.get(p.id) ?? []).map((u) => u.spouse.lastName)
        : [];
      for (const rawAlias of buildAliasesForPerson(
        p,
        allowShortForms,
        fullVariants,
        spouseSurnames,
      )) {
        const key = foldForMatch(rawAlias);
        const isSingle = !key.includes(" ");
        if (multiWordOnly && isSingle) continue;
        if (isSingle && STOP_SINGLE_WORDS.has(key)) continue;
        if (blocked.has(key) || finalMap.has(key)) continue;

        const existing = tierMap.get(key);
        if (!existing) {
          tierMap.set(key, p);
        } else if (existing !== "AMBIGUOUS" && existing.id !== p.id) {
          tierMap.set(key, "AMBIGUOUS");
        }
      }
    }
    for (const [k, v] of tierMap.entries()) {
      if (v === "AMBIGUOUS") {
        blocked.add(k);
      } else {
        finalMap.set(k, v);
      }
    }
  };

  registerTier(tier1, true, false, true);
  registerTier(tier2, false, true, true);
  registerTier(tier3, false, true, true);
  registerTier(tier4, false, true, false);

  // When storyText is provided, keep only aliases that actually occur in the folded story
  // so regex compilation is instantaneous (<1ms) even with 792+ archive members.
  const activeKeys = foldedStory
    ? Array.from(finalMap.keys()).filter((k) => foldedStory.includes(k))
    : Array.from(finalMap.keys());

  if (activeKeys.length === 0) {
    return { regex: null, aliasToPerson: finalMap, currentFirstFolded };
  }

  activeKeys.sort((a, b) => b.length - a.length);
  const pattern = activeKeys.map(escapeRegExp).join("|");
  const regex = new RegExp(
    `(?<![\\p{L}\\p{N}])(?:${pattern})(?![\\p{L}\\p{N}])`,
    "giu",
  );
  return { regex, aliasToPerson: finalMap, currentFirstFolded };
}

/**
 * Checks whether a single-word match like "Joseph" or "Benjamin" is actually
 * the prefix of a longer name right after it in the prose (e.g. "Benjamin Applegate"
 * or "Kirsti Monsdatter Lier").
 * - If the following capitalized words clearly belong to the same person (patronymic,
 *   middle name, maiden/married name), we return the extended end offset so the WHOLE
 *   name becomes a single crisp pill!
 * - If the following capitalized word looks like a DIFFERENT person's surname (e.g.
 *   "Benjamin Applegate"), we return -1 to reject the false-positive partial pill!
 */
const SAFE_FOLLOWING_CAPITALIZED = new Set([
  "in",
  "on",
  "at",
  "of",
  "to",
  "for",
  "from",
  "with",
  "by",
  "and",
  "or",
  "but",
  "who",
  "was",
  "were",
  "is",
  "had",
  "has",
  "died",
  "born",
  "married",
  "settled",
  "emigrated",
  "immigrated",
  "served",
  "moved",
  "lived",
  "farmed",
  "worked",
  "remained",
  "raised",
  "baptized",
  "christened",
  "buried",
  "confirmed",
  "enumerated",
  "january",
  "february",
  "march",
  "april",
  "may",
  "june",
  "july",
  "august",
  "september",
  "october",
  "november",
  "december",
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
  "sunday",
  "world",
  "civil",
  "revolutionary",
  "korean",
  "vietnam",
  "cold",
  "u.s.",
  "us",
  "united",
  "minnesota",
  "texas",
  "iowa",
  "illinois",
  "ohio",
  "tennessee",
  "kentucky",
  "virginia",
  "pennsylvania",
  "maryland",
  "wisconsin",
  "michigan",
  "kansas",
  "missouri",
  "norway",
  "italy",
  "germany",
  "netherlands",
  "slovenia",
  "poland",
  "england",
]);

function personOwnedWords(p: Person): Set<string> {
  const words = new Set<string>();
  for (const field of [
    p.firstName,
    p.middleName,
    p.lastName,
    p.maidenName,
    p.nickname,
  ]) {
    if (!field) continue;
    for (const w of foldForMatch(field).split(/[\s/()-]+/)) {
      if (w.length >= 2) {
        words.add(w);
        if (w.includes("ae")) words.add(w.replace(/ae/g, "a"));
      }
    }
  }
  return words;
}

function isPatronymicToken(w: string): boolean {
  return (
    /(?:sen|son|datter|dotter|dr|dtr|s|es|sz|zs)$/.test(w) && w.length >= 4
  );
}

function resolveSingleWordBoundary(
  originalText: string,
  end: number,
  person: Person,
): { action: "keep" | "extend" | "skip"; newEnd: number } {
  const rest = originalText.slice(end);

  // Possessive "'s" or punctuation / lowercase word immediately following -> safe standalone mention
  if (/^(?:'s|’s|[,.;:!?—–)\]]|\s+[a-z0-9]|$)/.test(rest)) {
    return { action: "keep", newEnd: end };
  }

  const owned = personOwnedWords(person);

  // Try to greedily extend across person-owned tokens, patronymics, or "(Maiden)" / "(Married)" parens
  let cursor = 0;
  let extended = false;
  while (cursor < rest.length) {
    const seg = rest.slice(cursor);

    // Parenthetical name part like " (Maiden)" or " ('Nick')" or " (Wester/Thomas)" — NOT dates like "(1890–1960)"
    const parenMatch = seg.match(
      /^\s+\(([A-Z\p{Lu}'‘"“][A-Za-z\p{L}'‘’"“”/\-\s]{1,36})\)/u,
    );
    if (parenMatch?.[1]) {
      const innerWords = foldForMatch(parenMatch[1])
        .split(/[\s/'"]+/)
        .filter(Boolean);
      const allOwnedOrShort =
        innerWords.length > 0 &&
        innerWords.every(
          (w) =>
            owned.has(w) ||
            isPatronymicToken(w) ||
            w === "nee" ||
            w === "née" ||
            w === "aunt" ||
            w === "uncle",
        );
      if (allOwnedOrShort) {
        cursor += parenMatch[0].length;
        extended = true;
        continue;
      }
      break;
    }

    // Capitalized name word (or Dutch/German particle like "van", "de", "der", "den", "von" followed by capitalized)
    const particleMatch = seg.match(
      /^\s+((?:van|de|der|den|ten|ter|von)\s+[A-Z\p{Lu}][A-Za-z\p{L}'’-]*)/u,
    );
    if (particleMatch?.[1]) {
      const pWords = foldForMatch(particleMatch[1]).split(/\s+/);
      if (pWords.some((w) => owned.has(w))) {
        cursor += particleMatch[0].length;
        extended = true;
        continue;
      }
      return extended
        ? { action: "extend", newEnd: end + cursor }
        : { action: "skip", newEnd: end };
    }

    const capMatch = seg.match(/^\s+([A-Z\p{Lu}][A-Za-z\p{L}'’-]*)/u);
    if (!capMatch?.[1]) break;
    const wFold = foldForMatch(capMatch[1]);
    if (SAFE_FOLLOWING_CAPITALIZED.has(wFold)) break;

    if (owned.has(wFold) || isPatronymicToken(wFold)) {
      cursor += capMatch[0].length;
      extended = true;
      continue;
    }

    // Followed immediately by a capitalized word that does NOT belong to this person!
    // e.g. "[Benjamin] Applegate" or "[Clara] Neirotti" or "[Joseph] Scipioni" -> reject partial leak!
    if (!extended) {
      return { action: "skip", newEnd: end };
    }
    break;
  }

  if (extended) {
    return { action: "extend", newEnd: end + cursor };
  }
  return { action: "keep", newEnd: end };
}

export function segmentStoryText(
  text: string,
  matcher: CompiledStoryMatcher,
  mentionedIds: Set<string>,
): StorySegment[] {
  if (!matcher.regex) return [{ type: "text", text }];

  // Note: foldForMatch is strictly 1-to-1 character length preserving!
  const folded = foldForMatch(text);
  const segments: StorySegment[] = [];
  let lastIdx = 0;
  matcher.regex.lastIndex = 0;
  let match = matcher.regex.exec(folded);

  while (match !== null) {
    const matchedFolded = match[0];
    const start = match.index;
    const person = matcher.aliasToPerson.get(matchedFolded);
    if (!person || mentionedIds.has(person.id)) {
      match = matcher.regex.exec(folded);
      continue;
    }

    let end = start + matchedFolded.length;
    const isSingleWord = !matchedFolded.includes(" ");

    // Guard against matching a relative inside the current person's own namesake son/self,
    // e.g. matching "Peter Panichi" inside "Joseph Peter Panichi Jr." on Joseph's profile!
    const beforeSlice = folded.slice(Math.max(0, start - 24), start);
    const prevWordMatch = beforeSlice.match(/([a-z]+)\s+$/);
    if (
      prevWordMatch?.[1] &&
      prevWordMatch[1] === matcher.currentFirstFolded &&
      matcher.currentFirstFolded !== foldForMatch(person.firstName)
    ) {
      match = matcher.regex.exec(folded);
      continue;
    }

    if (isSingleWord) {
      const check = resolveSingleWordBoundary(text, end, person);
      if (check.action === "skip") {
        match = matcher.regex.exec(folded);
        continue;
      }
      if (check.action === "extend") {
        end = check.newEnd;
      }
    } else {
      // Swallow trailing " Jr." / " Sr." or a Norwegian farm name / patronymic already in person's birthPlace/id
      const suffixMatch = text.slice(end).match(/^\s+(?:Jr\.|Sr\.)/);
      if (suffixMatch) {
        end += suffixMatch[0].length;
      } else {
        const farmMatch = text
          .slice(end)
          .match(/^\s+([A-Z\p{Lu}][A-Za-z\p{L}'’-]{2,})/u);
        if (farmMatch?.[1]) {
          const fw = foldForMatch(farmMatch[1]);
          const fwStem = fw.replace(/æ/g, "a").slice(0, 6);
          const placeFold = foldForMatch(
            `${person.birthPlace ?? ""} ${person.lastName} ${person.id.replace(/-/g, " ")}`,
          ).replace(/æ/g, "a");
          if (
            !SAFE_FOLLOWING_CAPITALIZED.has(fw) &&
            (isPatronymicToken(fw) ||
              new RegExp(`\\b${escapeRegExp(fw)}\\b`).test(placeFold) ||
              (fwStem.length >= 6 && placeFold.includes(fwStem)))
          ) {
            end += farmMatch[0].length;
            // Also check for one more farm word after a patronymic (e.g. "Oline Severine Larsdatter Hustadnæs")
            const farm2 = text
              .slice(end)
              .match(/^\s+([A-Z\p{Lu}][A-Za-z\p{L}'’-]{2,})/u);
            if (farm2?.[1]) {
              const fw2 = foldForMatch(farm2[1]);
              const fw2Stem = fw2.replace(/æ/g, "a").slice(0, 6);
              if (
                !SAFE_FOLLOWING_CAPITALIZED.has(fw2) &&
                (new RegExp(`\\b${escapeRegExp(fw2)}\\b`).test(placeFold) ||
                  (fw2Stem.length >= 6 && placeFold.includes(fw2Stem)))
              ) {
                end += farm2[0].length;
              }
            }
          }
        }
      }
    }

    const label = text.slice(start, end);
    mentionedIds.add(person.id);

    if (start > lastIdx) {
      segments.push({ type: "text", text: text.slice(lastIdx, start) });
    }

    // Consume an optional redundant parenthetical lifespan immediately following a matched name, e.g. " (1833–1921)"
    let nextCursor = end;
    const rest = text.slice(end);
    const redundantYears = rest.match(
      /^\s*\((?:c\.\s*|b\.\s*|d\.\s*)?\d{4}(?:\s*[–—-]\s*(?:c\.\s*)?\d{4})?\)/,
    );
    if (redundantYears) {
      nextCursor += redundantYears[0].length;
    }

    matcher.regex.lastIndex = nextCursor;
    segments.push({ type: "pill", text: label, person });
    lastIdx = nextCursor;
    match = matcher.regex.exec(folded);
  }

  if (lastIdx < text.length) {
    segments.push({ type: "text", text: text.slice(lastIdx) });
  }
  return segments;
}
