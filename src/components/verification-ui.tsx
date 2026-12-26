"use client";

import { Check, ChevronRight } from "lucide-react";
import { useState } from "react";

import {
  type FactConfirmAction,
  type FactStatus,
  type PersonVerificationSummary,
  STATUS_META,
} from "@/lib/verification";

export function VerificationDot({
  status,
  size = "sm",
  title,
}: {
  status: FactStatus;
  size?: "xs" | "sm";
  title?: string;
}) {
  const meta = STATUS_META[status];
  const dim = size === "xs" ? "size-2" : "size-2.5";

  if (meta.dashed) {
    return (
      <span
        aria-hidden="true"
        title={title ?? meta.label}
        className={`inline-block shrink-0 rounded-full border border-ink/40 border-dashed bg-transparent ${dim}`}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      title={title ?? meta.label}
      style={{ backgroundColor: meta.dotColor }}
      className={`inline-block shrink-0 rounded-full ${dim}`}
    />
  );
}

export function VerificationBadge({
  status,
  label,
}: {
  status: FactStatus;
  label?: string;
}) {
  const meta = STATUS_META[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-medium text-[11px] tabular-nums ${meta.pillClass}`}
    >
      <VerificationDot status={status} size="xs" />
      <span>{label ?? meta.label}</span>
    </span>
  );
}

/**
 * Honest fact-based rollup badge ("5/6 facts confirmed") instead of stamping a whole human "Verified".
 */
export function FactProgressBadge({
  summary,
}: {
  summary: PersonVerificationSummary;
}) {
  return (
    <VerificationBadge status={summary.overall} label={summary.progressLabel} />
  );
}

export function VerificationBreakdown({
  summary,
  defaultOpen,
  onSelectPerson,
  onConfirmFact,
  compact = false,
  alwaysExpanded = false,
}: {
  summary: PersonVerificationSummary;
  defaultOpen?: boolean;
  onSelectPerson?: (personId: string) => void;
  onConfirmFact?: (action: FactConfirmAction) => Promise<void>;
  compact?: boolean;
  alwaysExpanded?: boolean;
}) {
  const [open, setOpen] = useState(
    alwaysExpanded || (defaultOpen ?? summary.overall !== "confirmed"),
  );
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmedIds, setConfirmedIds] = useState<Record<string, boolean>>({});

  const effectiveOpen = alwaysExpanded || open;

  const countParts: Array<{ status: FactStatus; count: number; text: string }> =
    (
      [
        ["confirmed", "confirmed"],
        ["likely", "likely"],
        ["needs_check", "needs check"],
        ["unknown", "unknown"],
      ] as const
    )
      .map(([status, word]) => ({
        status,
        count: summary.counts[status],
        text: `${summary.counts[status]} ${word}`,
      }))
      .filter((x) => x.count > 0);

  return (
    <div className={compact ? "w-full" : "border-ink/8 border-b pb-4"}>
      {alwaysExpanded ? (
        <div className="space-y-1">
          <div className="font-medium text-ink text-xs">
            {summary.needsAttention.length === 0
              ? "All facts confirmed"
              : "Fact verification"}
          </div>
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] text-ink-muted tabular-nums">
            {countParts.map((part) => (
              <span
                key={part.status}
                className="inline-flex items-center gap-1"
              >
                <VerificationDot status={part.status} size="xs" />
                <span>{part.text}</span>
              </span>
            ))}
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="flex w-full items-center justify-between gap-2 text-left"
        >
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span className="font-medium text-ink text-xs">
              {summary.needsAttention.length === 0
                ? "All facts confirmed"
                : "Fact verification"}
            </span>
            <span className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] text-ink-muted tabular-nums">
              {countParts.map((part) => (
                <span
                  key={part.status}
                  className="inline-flex items-center gap-1"
                >
                  <VerificationDot status={part.status} size="xs" />
                  <span>{part.text}</span>
                </span>
              ))}
            </span>
          </div>
          <ChevronRight
            className={`size-3.5 shrink-0 text-ink-subtle transition-transform duration-150 ${
              effectiveOpen ? "rotate-90 text-ink" : ""
            }`}
          />
        </button>
      )}

      {effectiveOpen && (
        <div className="mt-2.5 divide-y divide-ink/8 border-ink/8 border-t">
          {summary.items.map((item) => {
            const localConfirmed = Boolean(confirmedIds[item.id]);
            const status = localConfirmed ? "confirmed" : item.status;
            const meta = STATUS_META[status];
            const canConfirm =
              Boolean(item.confirmAction && onConfirmFact) && !localConfirmed;

            return (
              <div
                key={item.id}
                className="flex items-start justify-between gap-2.5 py-2.5 text-xs"
              >
                <div className="flex min-w-0 items-start gap-2">
                  <span className="mt-1">
                    <VerificationDot status={status} size="xs" />
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-baseline gap-x-1.5">
                      <span className="font-medium text-ink">{item.label}</span>
                      {item.relatedPersonId && onSelectPerson ? (
                        <button
                          type="button"
                          onClick={() =>
                            onSelectPerson(item.relatedPersonId as string)
                          }
                          className="truncate text-ink/85 underline decoration-ink/25 underline-offset-2 hover:text-ink hover:decoration-ink"
                        >
                          {item.value}
                        </button>
                      ) : (
                        <span className="truncate text-ink/80">
                          {item.value}
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 text-[11px] text-ink-muted leading-snug">
                      {localConfirmed ? "Confirmed by family" : item.reason}
                    </div>
                  </div>
                </div>

                {canConfirm ? (
                  <button
                    type="button"
                    disabled={busyId === item.id}
                    onClick={async () => {
                      if (!item.confirmAction || !onConfirmFact) return;
                      setBusyId(item.id);
                      try {
                        await onConfirmFact(item.confirmAction);
                        setConfirmedIds((prev) => ({
                          ...prev,
                          [item.id]: true,
                        }));
                      } finally {
                        setBusyId(null);
                      }
                    }}
                    className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#5E8B67]/35 bg-[#EDF4EE] px-2 py-0.5 font-medium text-[#2F5538] text-[10px] transition-colors hover:bg-[#DFEDE1] disabled:opacity-50"
                  >
                    <Check className="size-2.5" />
                    <span>{busyId === item.id ? "Saving…" : "Confirm"}</span>
                  </button>
                ) : (
                  <span
                    className={`shrink-0 font-medium text-[10px] ${meta.textClass}`}
                  >
                    {meta.shortLabel}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
