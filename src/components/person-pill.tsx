"use client";

import { Briefcase } from "lucide-react";
import {
  type ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";

import {
  formatDisplayName,
  formatLifespan,
  getInitials,
} from "@/lib/genealogy";
import type { Person } from "@/lib/types";

import { BranchBadge } from "./branch-badge";
import { CountryFlag, inferCountryCode } from "./country-flag";

export interface PersonPillProps {
  personId: string;
  label?: string;
  person?: Person;
  prefix?: string;
  leading?: ReactNode;
  trailing?: ReactNode;
  size?: "sm" | "md";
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
const VIEWPORT_MARGIN = 12;

export function PersonPill({
  personId,
  label,
  person,
  prefix,
  leading,
  trailing,
  size = "md",
  stopPropagation = false,
  className = "",
  onSelectPerson,
}: PersonPillProps) {
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const timerRef = useRef<number | null>(null);
  const [coords, setCoords] = useState<TooltipCoords | null>(null);

  const targetId = person?.id ?? personId;
  const displayName = person ? formatDisplayName(person) : (label ?? personId);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const hideTooltip = useCallback(() => {
    clearTimer();
    setCoords(null);
  }, [clearTimer]);

  const computeAndShow = useCallback(() => {
    if (!person || !buttonRef.current) return;
    const rect = buttonRef.current.getBoundingClientRect();
    const vw = window.innerWidth;
    const centerX = rect.left + rect.width / 2;
    const left = Math.max(
      VIEWPORT_MARGIN,
      Math.min(
        centerX - TOOLTIP_WIDTH / 2,
        vw - TOOLTIP_WIDTH - VIEWPORT_MARGIN,
      ),
    );
    const preferTop = rect.top > 195;
    setCoords({
      left,
      top: preferTop ? rect.top - 8 : rect.bottom + 8,
      placement: preferTop ? "top" : "bottom",
    });
  }, [person]);

  const scheduleShow = useCallback(() => {
    if (!person) return;
    clearTimer();
    timerRef.current = window.setTimeout(() => {
      computeAndShow();
    }, 110);
  }, [person, clearTimer, computeAndShow]);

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

  useEffect(() => () => clearTimer(), [clearTimer]);

  const sizeClasses =
    size === "sm"
      ? "gap-1 px-2 py-0.5 text-[11.5px]"
      : "mx-0.5 gap-1.5 px-2.5 py-0.5 text-[13px]";

  const lifespan = person ? formatLifespan(person) : "";
  const birthLine = person
    ? (person.birthDateText ??
      (person.birthYear ? String(person.birthYear) : ""))
    : "";
  const deathLine = person
    ? (person.deathDateText ??
      (person.deathYear ? String(person.deathYear) : ""))
    : "";
  const hasVitalDetails = Boolean(
    person &&
      (birthLine ||
        person.birthPlace ||
        deathLine ||
        person.deathPlace ||
        person.occupation),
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
            {/* header: portrait + name + branch/lifespan */}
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
                <div className="mt-1 flex flex-wrap items-center gap-1.5">
                  <BranchBadge side={person.familySide} />
                  {lifespan && (
                    <span className="font-sans text-[11px] text-ink-muted tabular-nums">
                      {lifespan}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* vital facts */}
            {hasVitalDetails && (
              <div className="mt-2.5 space-y-1.5 border-ink/8 border-t pt-2.5 text-[11.5px] leading-snug">
                {(birthLine || person.birthPlace) && (
                  <div className="flex items-start gap-2">
                    <span className="w-9 shrink-0 font-medium text-[10px] text-ink-subtle uppercase tracking-wide">
                      Born
                    </span>
                    <div className="min-w-0 flex-1 text-ink/90">
                      {birthLine && (
                        <span className="tabular-nums">{birthLine}</span>
                      )}
                      {birthLine && person.birthPlace && (
                        <span className="mx-1 text-ink-subtle">·</span>
                      )}
                      {person.birthPlace && (
                        <span className="inline-flex items-center gap-1 align-baseline text-ink-muted">
                          <CountryFlag
                            code={inferCountryCode(
                              person.birthPlace,
                              person.birthCountry,
                            )}
                            size={10}
                          />
                          <span>{person.birthPlace}</span>
                        </span>
                      )}
                    </div>
                  </div>
                )}

                {!person.isLiving && (deathLine || person.deathPlace) && (
                  <div className="flex items-start gap-2">
                    <span className="w-9 shrink-0 font-medium text-[10px] text-ink-subtle uppercase tracking-wide">
                      Died
                    </span>
                    <div className="min-w-0 flex-1 text-ink/90">
                      {deathLine && (
                        <span className="tabular-nums">{deathLine}</span>
                      )}
                      {deathLine && person.deathPlace && (
                        <span className="mx-1 text-ink-subtle">·</span>
                      )}
                      {person.deathPlace && (
                        <span className="inline-flex items-center gap-1 align-baseline text-ink-muted">
                          <CountryFlag
                            code={inferCountryCode(
                              person.deathPlace,
                              person.deathCountry,
                            )}
                            size={10}
                          />
                          <span>{person.deathPlace}</span>
                        </span>
                      )}
                    </div>
                  </div>
                )}

                {person.occupation && (
                  <div className="flex items-center gap-1.5 pt-0.5 text-[11px] text-ink-muted">
                    <Briefcase className="size-3 shrink-0 text-ink-subtle" />
                    <span className="truncate">{person.occupation}</span>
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
