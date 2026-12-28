"use client";

import {
  type ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";

import { formatShortPlace, inferCountryCode } from "@/lib/countries";
import { formatDisplayName, getInitials } from "@/lib/genealogy";
import { extractMilitaryProfile } from "@/lib/military";
import type { Person } from "@/lib/types";

import { CountryFlag } from "./country-flag";
import { MilitaryBadge } from "./military-badge";

export interface PersonPillProps {
  /** Person ID to navigate to on click */
  personId?: string;
  /** Person record for name fallback & hover card details */
  person?: Person;
  /** Custom text inside the pill (defaults to person's display name) */
  label?: string;
  /** Optional prefix inside pill, e.g. "Spouse:" / "Sibling:" / "Child:" */
  prefix?: string;
  /** Leading element (e.g. a verification dot) */
  leading?: ReactNode;
  /** Trailing element */
  trailing?: ReactNode;
  /** Visual scale: "md" for inline body / drawers, "sm" for compact cards */
  size?: "sm" | "md";
  /** Stop click event propagation when rendered inside a clickable card */
  stopPropagation?: boolean;
  className?: string;
  onSelectPerson: (personId: string) => void;
}

interface TooltipCoords {
  left: number;
  top: number;
  placement: "top" | "bottom";
}

const TOOLTIP_WIDTH = 280;
const EDGE_MARGIN = 12;

function formatEventDate(
  dateText: string | null | undefined,
  year: number | null | undefined,
  approx: boolean | undefined,
): string | null {
  if (dateText?.trim()) return dateText.trim();
  if (year) return approx ? `c. ${year}` : String(year);
  return null;
}

export function PersonPill({
  personId,
  person,
  label,
  prefix,
  leading,
  trailing,
  size = "md",
  stopPropagation = false,
  className = "",
  onSelectPerson,
}: PersonPillProps) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const showTimerRef = useRef<number | null>(null);
  const [coords, setCoords] = useState<TooltipCoords | null>(null);

  const targetId = person?.id ?? personId ?? "";
  const displayName = label ?? (person ? formatDisplayName(person) : targetId);

  const clearShowTimer = useCallback(() => {
    if (showTimerRef.current !== null) {
      window.clearTimeout(showTimerRef.current);
      showTimerRef.current = null;
    }
  }, []);

  const hideTooltip = useCallback(() => {
    clearShowTimer();
    setCoords(null);
  }, [clearShowTimer]);

  const computeAndShow = useCallback(() => {
    if (!person || !buttonRef.current) return;
    const rect = buttonRef.current.getBoundingClientRect();
    const vw = window.innerWidth;
    const centerX = rect.left + rect.width / 2;
    const left = Math.max(
      EDGE_MARGIN,
      Math.min(vw - TOOLTIP_WIDTH - EDGE_MARGIN, centerX - TOOLTIP_WIDTH / 2),
    );
    const spaceAbove = rect.top;
    const placement: "top" | "bottom" = spaceAbove > 180 ? "top" : "bottom";
    const top = placement === "top" ? rect.top - 8 : rect.bottom + 8;
    setCoords({ left, top, placement });
  }, [person]);

  const scheduleShow = useCallback(() => {
    if (!person) return;
    clearShowTimer();
    showTimerRef.current = window.setTimeout(() => {
      computeAndShow();
    }, 150);
  }, [person, clearShowTimer, computeAndShow]);

  useEffect(() => {
    if (!coords) return;
    const onDismiss = () => setCoords(null);
    window.addEventListener("scroll", onDismiss, true);
    window.addEventListener("resize", onDismiss);
    return () => {
      window.removeEventListener("scroll", onDismiss, true);
      window.removeEventListener("resize", onDismiss);
    };
  }, [coords]);

  useEffect(() => () => clearShowTimer(), [clearShowTimer]);

  const sizeClasses =
    size === "sm"
      ? "gap-1 px-2 py-0.5 text-[11.5px]"
      : "gap-1.5 px-2.5 py-[2px] text-[12.5px]";

  const birthLine = person
    ? formatEventDate(
        person.birthDateText,
        person.birthYear,
        person.birthDateApprox,
      )
    : null;
  const deathLine = person
    ? formatEventDate(
        person.deathDateText,
        person.deathYear,
        person.deathDateApprox,
      )
    : null;
  const shortBirthPlace = person ? formatShortPlace(person.birthPlace) : "";
  const shortDeathPlace = person ? formatShortPlace(person.deathPlace) : "";
  const military = person ? extractMilitaryProfile(person, []) : null;

  const hasVitalDetails = Boolean(
    person &&
      (birthLine ||
        shortBirthPlace ||
        (!person.isLiving && (deathLine || shortDeathPlace))),
  );

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        onMouseEnter={scheduleShow}
        onMouseLeave={hideTooltip}
        onFocus={computeAndShow}
        onBlur={hideTooltip}
        onClick={(e) => {
          if (stopPropagation) e.stopPropagation();
          hideTooltip();
          onSelectPerson(targetId);
        }}
        className={`inline-flex items-baseline rounded-full border border-ink/12 bg-parchment-50 align-baseline text-ink not-italic leading-snug transition-all hover:border-ink/35 hover:bg-white hover:shadow-[0_1px_4px_rgba(31,29,26,0.06)] ${sizeClasses} ${className}`}
      >
        {leading}
        {prefix && (
          <span className="font-sans text-[11px] text-ink-muted">{prefix}</span>
        )}
        <span className="font-normal font-serif">{displayName}</span>
        {trailing}
      </button>

      {coords &&
        person &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            role="tooltip"
            style={{
              left: `${coords.left}px`,
              top: `${coords.top}px`,
              width: `${TOOLTIP_WIDTH}px`,
              transform:
                coords.placement === "top"
                  ? "translateY(-100%)"
                  : "translateY(0)",
            }}
            className="pointer-events-none fixed z-[140] rounded-2xl border border-ink/12 bg-[#FAF8F4]/98 p-3.5 text-left shadow-[0_14px_38px_-10px_rgba(31,29,26,0.24)] backdrop-blur-md"
          >
            {/* header: portrait + name + occupation/service directly under name */}
            <div className="flex items-center gap-2.5">
              <div className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-full border border-ink/10 bg-parchment-200 font-serif text-ink-muted text-sm italic">
                {person.avatarUrl ? (
                  <img
                    src={person.avatarUrl}
                    alt={displayName}
                    className="size-full object-cover"
                  />
                ) : (
                  getInitials(person)
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate font-serif text-[14.5px] text-ink leading-snug">
                  {displayName}
                </div>
                {person.maidenName && person.maidenName !== person.lastName && (
                  <div className="truncate text-[10.5px] text-ink-muted">
                    née {person.maidenName}
                  </div>
                )}
                {(person.occupation || military) && (
                  <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-ink-muted leading-snug">
                    {military && (
                      <MilitaryBadge branch={military.branchCode} size={10} />
                    )}
                    <span className="line-clamp-2">
                      {person.occupation ??
                        [military?.branchLabel, military?.conflict]
                          .filter(Boolean)
                          .join(" · ")}
                    </span>
                  </div>
                )}
                {person.isLiving && !hasVitalDetails && (
                  <div className="mt-0.5 font-sans text-[11px] text-ink-muted">
                    Living
                  </div>
                )}
              </div>
            </div>

            {/* vital facts */}
            {hasVitalDetails && (
              <div className="mt-2.5 space-y-1.5 border-ink/8 border-t pt-2.5 text-[11.5px] leading-snug">
                {(birthLine || shortBirthPlace) && (
                  <div className="flex items-start gap-2">
                    <span className="w-9 shrink-0 font-medium text-[10px] text-ink-subtle uppercase tracking-wide">
                      Born
                    </span>
                    <div className="min-w-0 flex-1 text-ink/90">
                      {birthLine && (
                        <span className="tabular-nums">{birthLine}</span>
                      )}
                      {birthLine && shortBirthPlace && (
                        <span className="mx-1 text-ink-subtle">·</span>
                      )}
                      {shortBirthPlace && (
                        <span className="inline-flex items-center gap-1 align-baseline text-ink-muted">
                          <CountryFlag
                            code={inferCountryCode(
                              person.birthPlace,
                              person.birthCountry,
                            )}
                            size={10}
                          />
                          <span>{shortBirthPlace}</span>
                        </span>
                      )}
                    </div>
                  </div>
                )}

                {!person.isLiving && (deathLine || shortDeathPlace) && (
                  <div className="flex items-start gap-2">
                    <span className="w-9 shrink-0 font-medium text-[10px] text-ink-subtle uppercase tracking-wide">
                      Died
                    </span>
                    <div className="min-w-0 flex-1 text-ink/90">
                      {deathLine && (
                        <span className="tabular-nums">{deathLine}</span>
                      )}
                      {deathLine && shortDeathPlace && (
                        <span className="mx-1 text-ink-subtle">·</span>
                      )}
                      {shortDeathPlace && (
                        <span className="inline-flex items-center gap-1 align-baseline text-ink-muted">
                          <CountryFlag
                            code={inferCountryCode(person.deathPlace)}
                            size={10}
                          />
                          <span>{shortDeathPlace}</span>
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>,
          document.body,
        )}
    </>
  );
}
