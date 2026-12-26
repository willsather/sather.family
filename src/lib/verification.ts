import {
  type ArchiveIndex,
  formatDisplayName,
  getParentChildConfidence,
  getVerificationTier,
  type VerificationTier,
} from "./genealogy";
import type {
  Artifact,
  FamilyArchive,
  PersistedFactStatus,
  Person,
  PersonFactKey,
} from "./types";

export type FactStatus = VerificationTier | "unknown";

export type FactConfirmAction =
  | {
      type: "person_fact";
      personId: string;
      factKey: PersonFactKey;
      status?: PersistedFactStatus;
    }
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
  confirmAction?: FactConfirmAction;
}

export interface PersonVerificationSummary {
  overall: VerificationTier;
  confirmedFacts: number;
  totalFacts: number;
  progressLabel: string;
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

export interface FactSpectrumColor {
  fill: string;
  hoverFill: string;
  stroke: string;
  ratio: number;
  label: string;
}

type RgbTuple = readonly [number, number, number];

export const FACT_SPECTRUM_STOPS: ReadonlyArray<{
  stop: number;
  hex: string;
  rgb: RgbTuple;
}> = [
  { stop: 0.0, hex: "#C4625B", rgb: [196, 98, 91] },
  { stop: 0.25, hex: "#D48660", rgb: [212, 134, 96] },
  { stop: 0.5, hex: "#D8B464", rgb: [216, 180, 100] },
  { stop: 0.75, hex: "#9DB072", rgb: [157, 176, 114] },
  { stop: 1.0, hex: "#6F9F78", rgb: [111, 159, 120] },
];

const INK_RGB: RgbTuple = [28, 27, 24];

function toHex(rgb: RgbTuple): string {
  const clampByte = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return `#${rgb
    .map((v) => clampByte(v).toString(16).padStart(2, "0"))
    .join("")}`;
}

function lerpRgb(a: RgbTuple, b: RgbTuple, t: number): RgbTuple {
  return [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t,
  ];
}

function interpolateSpectrumRgb(ratio: number): RgbTuple {
  const clamped = Math.max(0, Math.min(1, ratio));
  for (let i = 0; i < FACT_SPECTRUM_STOPS.length - 1; i++) {
    const low = FACT_SPECTRUM_STOPS[i];
    const high = FACT_SPECTRUM_STOPS[i + 1];
    if (clamped <= high.stop) {
      const span = high.stop - low.stop;
      const t = span > 0 ? (clamped - low.stop) / span : 0;
      return lerpRgb(low.rgb, high.rgb, t);
    }
  }
  return FACT_SPECTRUM_STOPS[FACT_SPECTRUM_STOPS.length - 1].rgb;
}

/**
 * Computes a continuous archival green-to-red spectrum color for a person's
 * fact-verification ratio. Any person with `needs_check` items is pulled toward
 * the warm coral/red end (capped at 0.35) so disputed records stand out clearly.
 */
export function getFactSpectrumColor(
  summary: PersonVerificationSummary,
): FactSpectrumColor {
  const rawRatio =
    summary.totalFacts > 0
      ? Math.max(0, Math.min(1, summary.confirmedFacts / summary.totalFacts))
      : 0;
  const effectiveRatio =
    summary.counts.needs_check > 0 ? Math.min(rawRatio, 0.35) : rawRatio;

  const baseRgb = interpolateSpectrumRgb(effectiveRatio);
  const hoverRgb = lerpRgb(baseRgb, INK_RGB, 0.14);
  const strokeRgb = lerpRgb(baseRgb, INK_RGB, 0.26);

  return {
    fill: toHex(baseRgb),
    hoverFill: toHex(hoverRgb),
    stroke: toHex(strokeRgb),
    ratio: effectiveRatio,
    label: summary.progressLabel,
  };
}

function hasArtifactType(artifacts: Artifact[], types: string[]): boolean {
  return artifacts.some((a) => types.includes(a.artifactType));
}

function linkStatus(conf: string | null | undefined): FactStatus {
  if (conf === "verified") return "confirmed";
  if (conf === "needs_confirmation") return "needs_check";
  return "likely";
}

export function computePersonVerification(
  archive: Pick<FamilyArchive, "artifacts" | "sources"> | null | undefined,
  index: ArchiveIndex,
  person: Person,
): PersonVerificationSummary {
  const notes = person.notes ?? "";
  const lowerNotes = notes.toLowerCase();
  const baseTier = getVerificationTier(person);
  const overrides = person.factVerifications ?? {};
  const familyConfirmed = notes.includes("[Family confirmed]");
  const familyDisputed = notes.includes("[Family disputed]");

  const linkedArtifacts = (archive?.artifacts ?? []).filter((a) =>
    a.personIds.includes(person.id),
  );
  const linkedArtifactIds = new Set(linkedArtifacts.map((a) => a.id));
  const linkedSources = (archive?.sources ?? []).filter(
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
  let nameStatus: FactStatus = baseTier;
  let nameReason =
    baseTier === "confirmed"
      ? familyConfirmed
        ? "Confirmed by family"
        : verifiedSources.length > 0
          ? "Consistent across primary records"
          : "Verified in archive"
      : baseTier === "needs_check"
        ? "Flagged for name or identity check"
        : "From shared tree — confirm full name & spelling";

  if (overrides.name) {
    nameStatus = overrides.name;
    nameReason =
      overrides.name === "confirmed"
        ? "Confirmed by family"
        : overrides.name === "needs_check"
          ? "Flagged for name check"
          : "Marked likely";
  } else if (familyDisputed) {
    nameStatus = "needs_check";
    nameReason = "Flagged in Quick Family Check";
  } else if (!familyConfirmed && (nameFlagged || hasNameGap)) {
    nameStatus = baseTier === "needs_check" ? "needs_check" : "likely";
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
    confirmAction:
      nameStatus !== "confirmed"
        ? { type: "person_fact", personId: person.id, factKey: "name" }
        : undefined,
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
  if (overrides.birth) {
    birthStatus = overrides.birth;
    birthReason =
      overrides.birth === "confirmed"
        ? "Birth details confirmed"
        : overrides.birth === "needs_check"
          ? "Birth details flagged for check"
          : "Marked likely";
  } else if (!hasBirthDate && !hasBirthPlace) {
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
    baseTier === "confirmed" ||
    familyConfirmed ||
    birthConfirmedInNotes ||
    hasArtifactType(linkedArtifacts, ["birth_record"])
  ) {
    birthStatus = "confirmed";
    birthReason = hasArtifactType(linkedArtifacts, ["birth_record"])
      ? "Verified by birth/baptism record"
      : birthConfirmedInNotes || familyConfirmed
        ? "Confirmed by family"
        : hasBirthEvidence
          ? "Supported by primary records"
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
    confirmAction:
      birthStatus !== "confirmed" && (hasBirthDate || hasBirthPlace)
        ? { type: "person_fact", personId: person.id, factKey: "birth" }
        : undefined,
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
    if (overrides.death) {
      deathStatus = overrides.death;
      deathReason =
        overrides.death === "confirmed"
          ? "Death details confirmed"
          : overrides.death === "needs_check"
            ? "Death details flagged for check"
            : "Marked likely";
    } else if (!hasDeathDate && !hasDeathPlace) {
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
    } else if (
      baseTier === "confirmed" ||
      familyConfirmed ||
      hasDeathEvidence
    ) {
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
      confirmAction:
        deathStatus !== "confirmed" && (hasDeathDate || hasDeathPlace)
          ? { type: "person_fact", personId: person.id, factKey: "death" }
          : undefined,
    });
  }

  // 4. Parents (Father & Mother individually)
  const parents = index.parentsOf.get(person.id) ?? [];
  const father = parents.find((p) => p.sex === "Male") ?? null;
  const mother =
    parents.find((p) => p.sex === "Female" && p.id !== father?.id) ?? null;

  if (father) {
    const conf = getParentChildConfidence(index, father.id, person.id);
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
      confirmAction:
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
    const conf = getParentChildConfidence(index, mother.id, person.id);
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
      confirmAction:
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
    const unionTier = linkStatus(union.confidence);
    if (union.status === "unmarried") {
      items.push({
        id: `union-${union.id}`,
        category: "marriage",
        label: "Co-parents",
        value: `${formatDisplayName(spouse)} · Never married`,
        status: unionTier,
        reason:
          unionTier === "confirmed"
            ? "Unmarried co-parents confirmed"
            : "Confirm co-parent relationship",
        relatedPersonId: spouse.id,
        confirmAction:
          unionTier !== "confirmed"
            ? { type: "union", unionId: union.id }
            : undefined,
      });
      continue;
    }
    const hasMarriageDate = Boolean(union.startDateText || union.startYear);
    const hasMarriagePlace = Boolean(union.startPlace);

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
    } else if (
      weddingFlagged &&
      !familyConfirmed &&
      unionTier !== "confirmed"
    ) {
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
      confirmAction:
        unionTier !== "confirmed"
          ? { type: "union", unionId: union.id }
          : undefined,
    });
  }

  // 6. Unverified child links
  const children = index.childrenOf.get(person.id) ?? [];
  for (const child of children) {
    const conf = getParentChildConfidence(index, person.id, child.id);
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
        confirmAction: {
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

  // Honest fact-derived rollup (core facts = all items except the Records count itself)
  const coreFacts = items.filter((i) => i.category !== "evidence");
  const confirmedFacts = coreFacts.filter(
    (i) => i.status === "confirmed",
  ).length;
  const totalFacts = coreFacts.length;

  const overall: VerificationTier =
    counts.needs_check > 0 || baseTier === "needs_check"
      ? "needs_check"
      : confirmedFacts === totalFacts && totalFacts > 0
        ? "confirmed"
        : baseTier === "confirmed" && counts.likely === 0
          ? "confirmed"
          : "likely";

  const progressLabel =
    counts.needs_check > 0
      ? `Needs check · ${confirmedFacts}/${totalFacts} facts`
      : confirmedFacts === totalFacts && totalFacts > 0
        ? `${confirmedFacts}/${totalFacts} facts confirmed`
        : `${confirmedFacts}/${totalFacts} facts confirmed`;

  const needsAttention = items.filter((i) => i.status !== "confirmed");

  return {
    overall,
    confirmedFacts,
    totalFacts,
    progressLabel,
    counts,
    items,
    needsAttention,
  };
}

/**
 * Shared client helper to confirm an individual fact (either a person fact or a relationship link).
 */
export async function submitFactConfirmation(
  action: FactConfirmAction,
): Promise<{ ok: boolean; error?: string }> {
  try {
    if (action.type === "person_fact") {
      const res = await fetch(`/api/people/${action.personId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          factVerifications: {
            [action.factKey]: action.status ?? "confirmed",
          },
        }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        return { ok: false, error: data.error ?? "Unable to save fact status" };
      }
      return { ok: true };
    }

    const res = await fetch("/api/relations", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...action, confidence: "verified" }),
    });
    if (!res.ok) {
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      return { ok: false, error: data.error ?? "Unable to save relationship" };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: "Network error saving confirmation" };
  }
}
