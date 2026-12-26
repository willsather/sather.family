"use client";

import { ChevronRight } from "lucide-react";
import { useState } from "react";

import {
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
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-medium text-[11px] ${meta.pillClass}`}
    >
      <VerificationDot status={status} size="xs" />
      <span>{label ?? meta.label}</span>
    </span>
  );
}

export function VerificationBreakdown({
  summary,
  defaultOpen,
  onSelectPerson,
  compact = false,
}: {
  summary: PersonVerificationSummary;
  defaultOpen?: boolean;
  onSelectPerson?: (personId: string) => void;
  compact?: boolean;
}) {
  const [open, setOpen] = useState(
    defaultOpen ?? summary.overall !== "confirmed",
  );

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
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-2 text-left"
      >
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <span className="font-medium text-ink text-xs">
            {summary.needsAttention.length === 0
              ? "All facts confirmed"
              : "Verification details"}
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
            open ? "rotate-90 text-ink" : ""
          }`}
        />
      </button>

      {open && (
        <div className="mt-2.5 divide-y divide-ink/8 border-ink/8 border-t">
          {summary.items.map((item) => {
            const meta = STATUS_META[item.status];
            return (
              <div
                key={item.id}
                className="flex items-start justify-between gap-3 py-2 text-xs"
              >
                <div className="flex min-w-0 items-start gap-2">
                  <span className="mt-1">
                    <VerificationDot status={item.status} size="xs" />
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
                      {item.reason}
                    </div>
                  </div>
                </div>
                <span
                  className={`shrink-0 font-medium text-[10px] ${meta.textClass}`}
                >
                  {meta.shortLabel}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
