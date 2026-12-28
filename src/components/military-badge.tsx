// Geist-inspired 3:2 military branch & era emblems matching CountryFlag proportions.
"use client";

import type { JSX } from "react";

import {
  MILITARY_BRANCH_LABELS,
  type MilitaryBranchCode,
} from "@/lib/military";

interface EmblemDef {
  render: () => JSX.Element;
}

const EMBLEMS: Record<MilitaryBranchCode, EmblemDef> = {
  // U.S. Army — Deep olive-black field with crisp Army gold 5-point star & gold trim
  "us-army": {
    render: () => (
      <g>
        <rect width="24" height="16" fill="#1E2B1E" />
        <rect
          x="1.5"
          y="1.5"
          width="21"
          height="13"
          fill="none"
          stroke="#E5B84B"
          strokeOpacity="0.45"
          strokeWidth="0.7"
        />
        <polygon
          fill="#E5B84B"
          points="12,3.1 13.45,6.85 17.45,7.05 14.3,9.55 15.35,13.4 12,11.2 8.65,13.4 9.7,9.55 6.55,7.05 10.55,6.85"
        />
      </g>
    ),
  },

  // U.S. Navy — Deep midnight navy field with crisp gold naval anchor
  "us-navy": {
    render: () => (
      <g>
        <rect width="24" height="16" fill="#0D2240" />
        <rect
          x="0"
          y="13.2"
          width="24"
          height="1.2"
          fill="#E5B84B"
          fillOpacity="0.75"
        />
        <g
          fill="none"
          stroke="#E5B84B"
          strokeWidth="1.25"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="12" cy="4.2" r="1.25" />
          <line x1="12" y1="5.5" x2="12" y2="11.6" />
          <line x1="9.2" y1="7.1" x2="14.8" y2="7.1" />
          <path d="M8.3 9.7 C8.9 11.7, 10.5 12.1, 12 12.1 C13.5 12.1, 15.1 11.7, 15.7 9.7" />
        </g>
      </g>
    ),
  },

  // U.S. Marine Corps — Scarlet field with gold globe-and-bar emblem
  "us-marines": {
    render: () => (
      <g>
        <rect width="24" height="16" fill="#9E1B32" />
        <rect x="0" y="13.4" width="24" height="1.1" fill="#E5B84B" />
        <circle
          cx="12"
          cy="7.5"
          r="3.6"
          fill="none"
          stroke="#E5B84B"
          strokeWidth="1.2"
        />
        <line
          x1="8.5"
          y1="7.5"
          x2="15.5"
          y2="7.5"
          stroke="#E5B84B"
          strokeWidth="0.9"
        />
        <line
          x1="12"
          y1="3.9"
          x2="12"
          y2="11.1"
          stroke="#E5B84B"
          strokeWidth="0.9"
        />
      </g>
    ),
  },

  // U.S. Air Force — Heritage blue field with crisp silver-white winged star
  "us-air-force": {
    render: () => (
      <g>
        <rect width="24" height="16" fill="#1C3F7A" />
        <polygon fill="#FFFFFF" points="3.2,6.2 9.5,6.2 8.2,8.1 4.4,8.1" />
        <polygon fill="#FFFFFF" points="4.8,8.9 9.5,8.9 8.7,10.5 5.8,10.5" />
        <polygon fill="#FFFFFF" points="20.8,6.2 14.5,6.2 15.8,8.1 19.6,8.1" />
        <polygon
          fill="#FFFFFF"
          points="19.2,8.9 14.5,8.9 15.3,10.5 18.2,10.5"
        />
        <polygon
          fill="#E5B84B"
          points="12,4.3 13,6.9 15.7,7.05 13.6,8.75 14.3,11.4 12,9.85 9.7,11.4 10.4,8.75 8.3,7.05 11,6.9"
        />
      </g>
    ),
  },

  // Revolutionary War / Colonial Militia — Continental Navy & Buff with 6-point colonial star ring
  "continental-militia": {
    render: () => (
      <g>
        <rect width="24" height="16" fill="#192E4C" />
        <rect x="0" y="0" width="4.5" height="16" fill="#D8C299" />
        <rect x="19.5" y="0" width="4.5" height="16" fill="#D8C299" />
        <circle
          cx="12"
          cy="8"
          r="4.7"
          fill="none"
          stroke="#E5C88B"
          strokeDasharray="1.5 1.45"
          strokeWidth="1.25"
        />
        <polygon
          fill="#F4E9D2"
          points="12,5.3 12.75,7.25 14.8,7.35 13.15,8.65 13.7,10.6 12,9.45 10.3,10.6 10.85,8.65 9.2,7.35 11.25,7.25"
        />
      </g>
    ),
  },

  // Civil War Union Army — Union dark blue with gold corps badge & chevron
  "union-army": {
    render: () => (
      <g>
        <rect width="24" height="16" fill="#183153" />
        <rect x="0" y="12.5" width="24" height="1.5" fill="#C99E3D" />
        <path
          d="M7.5 10.2 L12 6.2 L16.5 10.2"
          fill="none"
          stroke="#E5B84B"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="12" cy="4.2" r="1.25" fill="#E5B84B" />
      </g>
    ),
  },

  // Civil War Confederate Army — Archival muted slate-gray with gold/burgundy trim
  "confederate-army": {
    render: () => (
      <g>
        <rect width="24" height="16" fill="#5A616A" />
        <rect x="0" y="12.6" width="24" height="1.4" fill="#8C3B3B" />
        <path
          d="M7.8 9.9 L12 6.2 L16.2 9.9"
          fill="none"
          stroke="#DFC27D"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    ),
  },

  // European Military (Dutch Regiment Grenadiers en Jagers / Norwegian National Soldier)
  "european-military": {
    render: () => (
      <g>
        <rect width="24" height="16" fill="#1C3454" />
        <rect x="0" y="0" width="24" height="2.4" fill="#D97B29" />
        <rect x="0" y="13.6" width="24" height="2.4" fill="#D97B29" />
        <polygon fill="#F2D07A" points="12,4.4 14.8,8 12,11.6 9.2,8" />
      </g>
    ),
  },

  // Generic U.S. Military — Federal blue & gold shield/star
  "us-military": {
    render: () => (
      <g>
        <rect width="24" height="16" fill="#1F3A60" />
        <path
          d="M12 2.8 L16.5 4.4 V8.4 C16.5 11.1 14.5 12.8 12 13.7 C9.5 12.8 7.5 11.1 7.5 8.4 V4.4 Z"
          fill="none"
          stroke="#E5B84B"
          strokeWidth="1.25"
          strokeLinejoin="round"
        />
        <polygon
          fill="#E5B84B"
          points="12,5.6 12.65,7.3 14.4,7.4 13,8.5 13.5,10.2 12,9.2 10.5,10.2 11,8.5 9.6,7.4 11.35,7.3"
        />
      </g>
    ),
  },
};

export function MilitaryBadge({
  branch,
  size = 12,
  className = "",
  title,
}: {
  branch: MilitaryBranchCode;
  size?: number;
  className?: string;
  title?: string;
}) {
  const def = EMBLEMS[branch] ?? EMBLEMS["us-military"];
  const width = Math.round(size * 1.5);
  const label = title ?? MILITARY_BRANCH_LABELS[branch];

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center overflow-hidden rounded-[2px] ring-1 ring-black/10 ring-inset ${className}`}
      style={{ width, height: size }}
      title={label}
      role="img"
      aria-label={label}
    >
      <svg
        viewBox="0 0 24 16"
        width={width}
        height={size}
        className="block size-full"
        aria-hidden="true"
      >
        {def.render()}
      </svg>
    </span>
  );
}
