import { formatDisplayName, formatFullName } from "./genealogy";
import type { Artifact, Person } from "./types";

function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/['’"`.,()-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function tokenize(text: string): string[] {
  const norm = normalize(text);
  return norm ? norm.split(" ") : [];
}

/**
 * Returns true if `a` and `b` are within Levenshtein edit distance <= 1
 * (single substitution, insertion, or deletion — catches typos like "pannichi" or "sathr").
 */
function withinOneEdit(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  let j = 0;
  let edits = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      i += 1;
      j += 1;
    } else {
      edits += 1;
      if (edits > 1) return false;
      if (a.length > b.length) {
        i += 1;
      } else if (b.length > a.length) {
        j += 1;
      } else {
        i += 1;
        j += 1;
      }
    }
  }
  if (i < a.length || j < b.length) edits += 1;
  return edits <= 1;
}

function matchWordList(token: string, words: string[]): number {
  let best = 0;
  for (const w of words) {
    if (w === token) return 4;
    if (w.startsWith(token)) {
      best = Math.max(best, 3);
    } else if (token.length >= 3 && w.includes(token)) {
      best = Math.max(best, 2);
    } else if (
      token.length >= 4 &&
      w.length >= 4 &&
      (withinOneEdit(token, w) ||
        (w.length > token.length &&
          withinOneEdit(token, w.slice(0, token.length))))
    ) {
      best = Math.max(best, 1);
    }
  }
  return best;
}

export function searchPeopleArchive(
  people: Person[],
  rawQuery: string,
  limit = 10,
): Person[] {
  const tokens = tokenize(rawQuery);
  if (tokens.length === 0) return people.slice(0, limit);
  const normQuery = tokens.join(" ");

  const scored: Array<{ person: Person; score: number }> = [];

  for (const p of people) {
    const displayName = normalize(formatDisplayName(p));
    const fullName = normalize(formatFullName(p));
    const nameWords = tokenize(
      [
        p.firstName,
        p.middleName ?? "",
        p.lastName,
        p.maidenName ?? "",
        p.nickname ?? "",
      ].join(" "),
    );
    const metaText = normalize(
      [
        p.birthPlace ?? "",
        p.deathPlace ?? "",
        p.occupation ?? "",
        p.birthYear != null ? String(p.birthYear) : "",
        p.deathYear != null ? String(p.deathYear) : "",
      ].join(" "),
    );
    const metaWords = metaText ? metaText.split(" ") : [];
    const bioText = normalize(`${p.story ?? ""} ${p.notes ?? ""}`);

    let score = 0;
    let matchedCount = 0;
    let nameMatches = 0;

    for (const tok of tokens) {
      const nameHit = matchWordList(tok, nameWords);
      if (nameHit > 0) {
        matchedCount += 1;
        nameMatches += 1;
        score +=
          nameHit === 4 ? 32 : nameHit === 3 ? 24 : nameHit === 2 ? 14 : 9;
        continue;
      }

      const metaHit = matchWordList(tok, metaWords);
      if (metaHit > 0) {
        matchedCount += 1;
        score += metaHit >= 3 ? 12 : 7;
        continue;
      }

      if (tok.length >= 2 && bioText.includes(tok)) {
        matchedCount += 1;
        score += 4;
      }
    }

    // Require every query token to match (so "peter pan" matches Peter Panichi, not every Peter)
    if (matchedCount < tokens.length) continue;

    // Strong boost for exact or prefix full/display name matches
    if (displayName === normQuery || fullName === normQuery) {
      score += 100;
    } else if (
      displayName.startsWith(normQuery) ||
      fullName.startsWith(normQuery)
    ) {
      score += 55;
    } else if (nameMatches === tokens.length) {
      score += 35;
    }

    scored.push({ person: p, score });
  }

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return (b.person.birthYear ?? -9999) - (a.person.birthYear ?? -9999);
  });

  return scored.slice(0, limit).map((x) => x.person);
}

export function searchArtifactsArchive(
  artifacts: Artifact[],
  peopleById: Map<string, Person>,
  rawQuery: string,
  limit = 6,
): Artifact[] {
  const tokens = tokenize(rawQuery);
  if (tokens.length === 0) return [];

  const scored: Array<{ artifact: Artifact; score: number }> = [];
  for (const a of artifacts) {
    const titleWords = tokenize(a.title);
    const linkedNames = a.personIds
      .map((id) => peopleById.get(id))
      .filter((p): p is Person => Boolean(p))
      .map((p) =>
        [
          p.firstName,
          p.middleName ?? "",
          p.lastName,
          p.maidenName ?? "",
          p.nickname ?? "",
        ].join(" "),
      )
      .join(" ");
    const linkedWords = tokenize(linkedNames);
    const bodyText = normalize(
      [
        a.description ?? "",
        a.place ?? "",
        a.dateText ?? "",
        a.year != null ? String(a.year) : "",
        a.repository ?? "",
        a.transcription ?? "",
        a.translation ?? "",
        a.analysis ?? "",
      ].join(" "),
    );

    let score = 0;
    let matchedCount = 0;
    for (const tok of tokens) {
      const titleHit = matchWordList(tok, titleWords);
      if (titleHit > 0) {
        matchedCount += 1;
        score += titleHit >= 3 ? 22 : 12;
        continue;
      }
      const linkedHit = matchWordList(tok, linkedWords);
      if (linkedHit > 0) {
        matchedCount += 1;
        score += linkedHit >= 3 ? 16 : 9;
        continue;
      }
      if (tok.length >= 2 && bodyText.includes(tok)) {
        matchedCount += 1;
        score += 5;
      }
    }

    if (matchedCount < tokens.length) continue;
    scored.push({ artifact: a, score });
  }

  scored.sort(
    (a, b) =>
      b.score - a.score ||
      (a.artifact.year ?? 9999) - (b.artifact.year ?? 9999),
  );
  return scored.slice(0, limit).map((x) => x.artifact);
}
