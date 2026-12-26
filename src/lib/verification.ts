import {
  type ArchiveIndex,
  formatDisplayName,
  getVerificationTier,
  type VerificationTier,
} from "./genealogy";
import type { Artifact, FamilyArchive, Person } from "./types";

export type FactStatus = VerificationTier | "unknown";

export type LinkConfirmAction =
  | { type: "parent_child"; parentId: string; childId: string }
  | { type: "union"; unionId: string };

export interface VerificationFactItem {
  id: string;
  category:
    | "identity"
    | "birth"
    | "death"
    | "parent"
    | "marriage"
    | "child_link"
    | "evidence";
  label: string;
  value: string;
  status: FactStatus;
  reason: string;
  relatedPersonId?: string;
  linkAction?: LinkConfirmAction;
}

export interface PersonVerificationSummary {
  overall: VerificationTier;
  counts: Record<FactStatus, number>;
  items: VerificationFactItem[];
  needsAttention: VerificationFactItem[];
}

export const STATUS_META: Record<
  FactStatus,
  {
    label: string;
    shortLabel: string;
    dotColor: string;
    textClass: string;
    pillClass: string;
    dashed?: boolean;
  }
> = {
  confirmed: {
    label: "Confirmed",
    shortLabel: "Confirmed",
    dotColor: "#4D8059",
    textClass: "text-[#386342]",
    pillClass: "border-[#5E8B67]/30 bg-[#EDF4EE] text-[#2F5538]",
  },
  likely: {
    label: "Likely",
    shortLabel: "Likely",
    dotColor: "#C58F32",
    textClass: "text-[#8A6118]",
    pillClass: "border-[#C99A49]/35 bg-[#FBF4E4] text-[#7D5714]",
  },
  needs_check: {
    label: "Needs check",
    shortLabel: "Needs check",
    dotColor: "#BA5B54",
    textClass: "text-[#943B35]",
    pillClass: "border-[#BA5B54]/35 bg-[#FCEEEB] text-[#8E3630]",
  },
  unknown: {
    label: "Unknown",
    shortLabel: "Unknown",
    dotColor: "#9A948A",
    textClass: "text-ink-subtle",
    pillClass: "border-ink/15 border-dashed bg-parchment-100 text-ink-muted",
    dashed: true,
  },
};

function hasArtifactType(artifacts: Artifact[], types: string[]): boolean {
  return artifacts.some((a) => types.includes(a.artifactType));
}

function linkStatus(conf: string | null | undefined): FactStatus {
  if (conf === "verified") return "confirmed";
  if (conf === "needs_confirmation") return "needs_check";
  return "likely";
}

export function computePersonVerification(
  archive: FamilyArchive,
  index: ArchiveIndex,
  person: Person,
): PersonVerificationSummary {
  const notes = person.notes ?? "";
  const lowerNotes = notes.toLowerCase();
  const overall = getVerificationTier(person);
  const familyConfirmed = notes.includes("[Family confirmed]");
  const familyDisputed = notes.includes("[Family disputed]");

  const linkedArtifacts = archive.artifacts.filter((a) =>
    a.personIds.includes(person.id),
  );
  const linkedArtifactIds = new Set(linkedArtifacts.map((a) => a.id));
  const linkedSources = archive.sources.filter(
    (s) =>
      s.personId === person.id ||
      (s.artifactId != null && linkedArtifactIds.has(s.artifactId)),
  );
  const verifiedSources = linkedSources.filter((s) => s.verified);
  const originalScans = linkedArtifacts.filter((a) => Boolean(a.blobUrl));

  const items: VerificationFactItem[] = [];

  // 1. Name & Identity
  const nameFlagged =
    /middle\s*name|initial|maiden|spelling|surname|alias|identity|conflated|conflict/.test(
      lowerNotes,
    );
  const hasNameGap = Boolean(
    person.middleName && /^[A-Z]\.?$/.test(person.middleName.trim()),
  );
  let nameStatus: FactStatus = overall;
  let nameReason =
    overall === "confirmed"
      ? familyConfirmed
        ? "Confirmed by family"
        : verifiedSources.length > 0
          ? "Consistent across primary records"
          : "Verified in archive"
      : overall === "needs_check"
        ? "Flagged for name or identity check"
        : "From shared tree — confirm full name & spelling";

  if (familyDisputed) {
    nameStatus = "needs_check";
    nameReason = "Flagged in Quick Family Check";
  } else if (!familyConfirmed && (nameFlagged || hasNameGap)) {
    nameStatus = overall === "needs_check" ? "needs_check" : "likely";
    nameReason = hasNameGap
      ? `Middle initial "${person.middleName}" — confirm full middle name`
      : "Check name/maiden-name note";
  }

  const nameParts = [
    person.firstName,
    person.middleName,
    person.lastName,
    person.maidenName && person.maidenName !== person.lastName
      ? `(née ${person.maidenName})`
      : null,
  ]
    .filter(Boolean)
    .join(" ");

  items.push({
    id: "identity",
    category: "identity",
    label: "Name",
    value: nameParts,
    status: nameStatus,
    reason: nameReason,
  });

  // 2. Birth date & place
  const hasBirthDate = Boolean(person.birthDateText || person.birthYear);
  const hasBirthPlace = Boolean(person.birthPlace);
  const birthConfirmedInNotes =
    /(?:dob|birth\s*date|birthday)[^.\n]*confirmed\s+by\s+family/.test(
      lowerNotes,
    );
  const birthConflict =
    !birthConfirmedInNotes &&
    /(?:conflict|discrep|verify|confirm|unclear|vs\.?)[^.\n]*(?:birth|dob|birthday)|(?:birth\s*(?:date|year|place)|dob)[^.\n]*(?:conflict|discrep|verify|unclear|vs\.?|missing)|age\s+\d+\s+vs/.test(
      lowerNotes,
    );
  const hasBirthEvidence = hasArtifactType(linkedArtifacts, [
    "birth_record",
    "census",
    "military_record",
    "military",
    "ship_manifest",
    "obituary",
    "gravestone",
    "death_record",
  ]);

  let birthStatus: FactStatus;
  let birthReason: string;
  if (!hasBirthDate && !hasBirthPlace) {
    birthStatus = "unknown";
    birthReason = "Birth date & place not recorded";
  } else if (birthConflict && !familyConfirmed) {
    birthStatus = "needs_check";
    birthReason = "Conflicting birth info noted — check original";
  } else if (!hasBirthDate || !hasBirthPlace) {
    birthStatus = "likely";
    birthReason = !hasBirthDate ? "Birth date missing" : "Birth place missing";
  } else if (person.birthDateApprox && !familyConfirmed) {
    birthStatus = "likely";
    birthReason = "Approximate birth date";
  } else if (
    overall === "confirmed" ||
    familyConfirmed ||
    hasArtifactType(linkedArtifacts, ["birth_record"])
  ) {
    birthStatus = "confirmed";
    birthReason = hasArtifactType(linkedArtifacts, ["birth_record"])
      ? "Verified by birth/baptism record"
      : hasBirthEvidence
        ? "Supported by primary records"
        : familyConfirmed
          ? "Confirmed by family"
          : "Verified in archive";
  } else {
    birthStatus = "likely";
    birthReason = hasBirthEvidence
      ? "Listed in attached record — confirm exact details"
      : "From shared tree — verify against birth record or census";
  }

  items.push({
    id: "birth",
    category: "birth",
    label: "Birth",
    value:
      [
        person.birthDateText ??
          (person.birthYear ? String(person.birthYear) : null),
        person.birthPlace,
      ]
        .filter(Boolean)
        .join(" · ") || "Not recorded",
    status: birthStatus,
    reason: birthReason,
  });

  // 3. Death & Burial (deceased only)
  if (!person.isLiving) {
    const hasDeathDate = Boolean(person.deathDateText || person.deathYear);
    const hasDeathPlace = Boolean(person.deathPlace || person.burialPlace);
    const deathConflict =
      /death\s*(date|year|place)|gravestone|burial.*conflict|died.*vs/.test(
        lowerNotes,
      );
    const hasDeathEvidence = hasArtifactType(linkedArtifacts, [
      "death_record",
      "obituary",
      "gravestone",
    ]);

    let deathStatus: FactStatus;
    let deathReason: string;
    if (!hasDeathDate && !hasDeathPlace) {
      deathStatus = "unknown";
      deathReason = "Death date & place not recorded";
    } else if (deathConflict && !familyConfirmed) {
      deathStatus = "needs_check";
      deathReason = "Death date/place discrepancy noted";
    } else if (!hasDeathDate) {
      deathStatus = "likely";
      deathReason = "Exact death date missing";
    } else if (person.deathDateApprox && !familyConfirmed) {
      deathStatus = "likely";
      deathReason = "Approximate death date";
    } else if (overall === "confirmed" || familyConfirmed || hasDeathEvidence) {
      deathStatus = "confirmed";
      deathReason = hasDeathEvidence
        ? "Supported by death/obituary/gravestone record"
        : familyConfirmed
          ? "Confirmed by family"
          : "Verified in archive";
    } else {
      deathStatus = "likely";
      deathReason = "From shared tree — check death certificate or obituary";
    }

    items.push({
      id: "death",
      category: "death",
      label: "Death",
      value:
        [
          person.deathDateText ??
            (person.deathYear ? String(person.deathYear) : null),
          person.deathPlace ?? person.burialPlace,
        ]
          .filter(Boolean)
          .join(" · ") || "Not recorded",
      status: deathStatus,
      reason: deathReason,
    });
  }

  // 4. Parents (Father & Mother individually)
  const parents = index.parentsOf.get(person.id) ?? [];
  const father = parents.find((p) => p.sex === "Male") ?? null;
  const mother =
    parents.find((p) => p.sex === "Female" && p.id !== father?.id) ?? null;

  if (father) {
    const conf = index.parentChildConfidence.get(`${father.id}:${person.id}`);
    const st = linkStatus(conf);
    items.push({
      id: `parent-${father.id}`,
      category: "parent",
      label: "Father",
      value: formatDisplayName(father),
      status: st,
      reason:
        st === "confirmed"
          ? "Parent link verified"
          : st === "needs_check"
            ? "Parent link flagged for review"
            : "Parent link probable — verify with birth/census record",
      relatedPersonId: father.id,
      linkAction:
        st !== "confirmed"
          ? { type: "parent_child", parentId: father.id, childId: person.id }
          : undefined,
    });
  } else {
    items.push({
      id: "parent-father-unknown",
      category: "parent",
      label: "Father",
      value: "Unknown",
      status: "unknown",
      reason: "Father not yet documented",
    });
  }

  if (mother) {
    const conf = index.parentChildConfidence.get(`${mother.id}:${person.id}`);
    const st = linkStatus(conf);
    items.push({
      id: `parent-${mother.id}`,
      category: "parent",
      label: "Mother",
      value: formatDisplayName(mother),
      status: st,
      reason:
        st === "confirmed"
          ? "Parent link verified"
          : st === "needs_check"
            ? "Parent link flagged for review"
            : "Parent link probable — verify with birth/census record",
      relatedPersonId: mother.id,
      linkAction:
        st !== "confirmed"
          ? { type: "parent_child", parentId: mother.id, childId: person.id }
          : undefined,
    });
  } else {
    items.push({
      id: "parent-mother-unknown",
      category: "parent",
      label: "Mother",
      value: "Unknown",
      status: "unknown",
      reason: "Mother not yet documented",
    });
  }

  // 5. Marriages / Unions
  const unions = index.unionsOf.get(person.id) ?? [];
  const weddingFlagged = /wedding|marriage\s*(date|place|cert)/.test(
    lowerNotes,
  );
  for (const { union, spouse } of unions) {
    const hasMarriageDate = Boolean(union.startDateText || union.startYear);
    const hasMarriagePlace = Boolean(union.startPlace);
    const unionTier = linkStatus(union.confidence);

    let st: FactStatus = unionTier;
    let reason = "Marriage verified";
    if (unionTier === "needs_check") {
      st = "needs_check";
      reason = "Marriage details flagged for check";
    } else if (!hasMarriageDate && !hasMarriagePlace) {
      st = "likely";
      reason = "Wedding date & place missing";
    } else if (!hasMarriageDate) {
      st = "likely";
      reason = "Exact wedding date missing";
    } else if (weddingFlagged && !familyConfirmed) {
      st = "likely";
      reason = "Confirm exact wedding date & place";
    } else if (unionTier === "likely") {
      st = "likely";
      reason = "Provisional marriage — check marriage certificate";
    }

    const detail = [
      formatDisplayName(spouse),
      union.startDateText ?? (union.startYear ? String(union.startYear) : null),
      union.startPlace,
    ]
      .filter(Boolean)
      .join(" · ");

    items.push({
      id: `union-${union.id}`,
      category: "marriage",
      label: "Marriage",
      value: detail,
      status: st,
      reason,
      relatedPersonId: spouse.id,
      linkAction:
        unionTier !== "confirmed"
          ? { type: "union", unionId: union.id }
          : undefined,
    });
  }

  // 6. Unverified child links (only surface children whose parent-child link is NOT confirmed yet)
  const children = index.childrenOf.get(person.id) ?? [];
  for (const child of children) {
    const conf = index.parentChildConfidence.get(`${person.id}:${child.id}`);
    const st = linkStatus(conf);
    if (st !== "confirmed") {
      items.push({
        id: `child-link-${child.id}`,
        category: "child_link",
        label: `Link to ${child.firstName}`,
        value: formatDisplayName(child),
        status: st,
        reason:
          st === "needs_check"
            ? "Parent-child link needs check"
            : "Parent-child link probable — verify with census/vital record",
        relatedPersonId: child.id,
        linkAction: {
          type: "parent_child",
          parentId: person.id,
          childId: child.id,
        },
      });
    }
  }

  // 7. Primary evidence attached
  const evidenceCount = linkedArtifacts.length + verifiedSources.length;
  items.push({
    id: "evidence",
    category: "evidence",
    label: "Records",
    value:
      linkedArtifacts.length > 0
        ? `${linkedArtifacts.length} ${linkedArtifacts.length === 1 ? "document" : "documents"}${
            originalScans.length > 0
              ? ` (${originalScans.length} ${originalScans.length === 1 ? "scan" : "scans"})`
              : ""
          }`
        : verifiedSources.length > 0
          ? `${verifiedSources.length} cited ${verifiedSources.length === 1 ? "source" : "sources"}`
          : "No primary documents yet",
    status:
      originalScans.length > 0 || verifiedSources.length > 0
        ? "confirmed"
        : evidenceCount > 0
          ? "likely"
          : "unknown",
    reason:
      originalScans.length > 0
        ? "Original archival scans attached"
        : verifiedSources.length > 0
          ? "Primary source citations linked"
          : "No scans or primary citations attached yet",
  });

  const counts: Record<FactStatus, number> = {
    confirmed: 0,
    likely: 0,
    needs_check: 0,
    unknown: 0,
  };
  for (const item of items) counts[item.status] += 1;

  const needsAttention = items.filter((i) => i.status !== "confirmed");

  return { overall, counts, items, needsAttention };
}
