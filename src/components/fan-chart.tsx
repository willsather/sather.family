"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import {
  type ArchiveIndex,
  buildFanChartWedges,
  describeArcWedge,
  type EmptyFanSlot,
  type FanWedge,
  formatDisplayName,
  formatLifespan,
  getInitials,
  getWedgeFill,
  polarToCartesian,
} from "@/lib/genealogy";
import type { FamilyArchive, Person } from "@/lib/types";
import {
  computePersonVerification,
  type FactSpectrumColor,
  getFactSpectrumColor,
  type PersonVerificationSummary,
} from "@/lib/verification";

interface FanChartProps {
  archive?: FamilyArchive;
  index: ArchiveIndex;
  rootId: string;
  combinedSpouseId?: string | null;
  maxGenerations: number;
  colorMode: "lineage" | "confidence" | "verification";
  selectedPersonId: string | null;
  highlightedPersonId?: string | null;
  zoom: number;
  onZoomChange: (zoom: number) => void;
  onSelectPerson: (personId: string) => void;
}

export function FanChart({
  archive,
  index,
  rootId,
  combinedSpouseId,
  maxGenerations,
  colorMode,
  selectedPersonId,
  highlightedPersonId,
  zoom,
  onZoomChange,
  onSelectPerson,
}: FanChartProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [pan, setPan] = useState({ x: 0, y: 80 });
  const [isPanning, setIsPanning] = useState(false);
  const dragStartRef = useRef<{
    x: number;
    y: number;
    panX: number;
    panY: number;
    moved: boolean;
  } | null>(null);

  const [hoveredWedge, setHoveredWedge] = useState<FanWedge | null>(null);
  const [hoveredEmpty, setHoveredEmpty] = useState<EmptyFanSlot | null>(null);
  const [spotlightUnknown, setSpotlightUnknown] = useState(false);
  const [tooltipPos, setTooltipPos] = useState<{ x: number; y: number } | null>(
    null,
  );

  const isVerificationMode =
    colorMode === "confidence" || colorMode === "verification";

  // Reset unknown-slot spotlight when leaving verification mode
  useEffect(() => {
    if (!isVerificationMode) setSpotlightUnknown(false);
  }, [isVerificationMode]);

  const rootPerson = index.byId.get(rootId);
  const spousePerson = combinedSpouseId
    ? index.byId.get(combinedSpouseId)
    : (index.unionsOf.get(rootId)?.[0]?.spouse ?? null);

  const { wedges, emptySlots, outerMostRadius } = useMemo(
    () => buildFanChartWedges(index, rootId, maxGenerations, combinedSpouseId),
    [index, rootId, maxGenerations, combinedSpouseId],
  );

  const verificationByPersonId = useMemo(() => {
    const map = new Map<string, PersonVerificationSummary>();
    if (!isVerificationMode) return map;
    for (const w of wedges) {
      if (!map.has(w.person.id)) {
        map.set(
          w.person.id,
          computePersonVerification(archive, index, w.person),
        );
      }
    }
    return map;
  }, [archive, index, wedges, isVerificationMode]);

  const spectrumByPersonId = useMemo(() => {
    const map = new Map<string, FactSpectrumColor>();
    for (const [id, summary] of verificationByPersonId) {
      map.set(id, getFactSpectrumColor(summary));
    }
    return map;
  }, [verificationByPersonId]);

  // re-center vertically so the root medallion and 9-gen outer rings clear the bottom nav
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const h = el.clientHeight;
    setPan({ x: 0, y: Math.round(h * 0.06) });
  }, []);

  // smoothly center & zoom onto a highlighted ancestor when "Show in tree" is triggered
  useEffect(() => {
    if (!highlightedPersonId) return;
    if (
      highlightedPersonId === rootId ||
      highlightedPersonId === combinedSpouseId
    ) {
      onZoomChange(0.85);
      setPan({ x: 0, y: 40 });
      return;
    }
    const targetWedge = wedges.find((w) => w.person.id === highlightedPersonId);
    if (!targetWedge) return;
    const midAngle = (targetWedge.startAngle + targetWedge.endAngle) / 2;
    const midRadius = (targetWedge.innerRadius + targetWedge.outerRadius) / 2;
    const pos = polarToCartesian(midRadius, midAngle);
    const targetZoom =
      targetWedge.generation >= 6
        ? 1.15
        : targetWedge.generation >= 4
          ? 0.92
          : 0.78;
    onZoomChange(targetZoom);
    // SVG origin sits at (50%, 62%); shift pan so pos lands near viewport center
    const el = containerRef.current;
    const offsetY = el ? -Math.round(el.clientHeight * 0.08) : -40;
    setPan({
      x: Math.round(-pos.x * targetZoom),
      y: Math.round(-pos.y * targetZoom + offsetY),
    });
  }, [highlightedPersonId, wedges, rootId, combinedSpouseId, onZoomChange]);

  const handleWheel = useCallback(
    (e: React.WheelEvent<HTMLDivElement>) => {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.1 : 0.91;
      const next = Math.min(2.6, Math.max(0.28, zoom * factor));
      onZoomChange(Number(next.toFixed(2)));
    },
    [zoom, onZoomChange],
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    setIsPanning(true);
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      panX: pan.x,
      panY: pan.y,
      moved: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (rect) {
      setTooltipPos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
    }
    if (!dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    if (Math.hypot(dx, dy) > 4) {
      dragStartRef.current.moved = true;
    }
    setPan({
      x: dragStartRef.current.panX + dx,
      y: dragStartRef.current.panY + dy,
    });
  };

  const handlePointerUp = () => {
    setIsPanning(false);
    // keep moved flag readable during click event on same tick
    setTimeout(() => {
      dragStartRef.current = null;
    }, 0);
  };

  const handleWedgeClick = (personId: string) => {
    if (dragStartRef.current?.moved) return;
    onSelectPerson(personId);
  };

  const svgExtent = outerMostRadius + 120;

  return (
    <div
      ref={containerRef}
      onWheel={handleWheel}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerLeave={() => {
        handlePointerUp();
        setHoveredWedge(null);
        setHoveredEmpty(null);
      }}
      className={`relative h-full w-full select-none overflow-hidden bg-parchment-100 ${
        isPanning ? "cursor-grabbing" : "cursor-grab"
      }`}
    >
      <div
        className="flex h-full w-full items-center justify-center"
        style={{
          transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
          transformOrigin: "center center",
        }}
      >
        <svg
          width={svgExtent * 2}
          height={svgExtent * 1.38}
          viewBox={`${-svgExtent} ${-svgExtent} ${svgExtent * 2} ${svgExtent * 1.38}`}
          className="overflow-visible"
          role="img"
          aria-label="Interactive family ancestry fan chart"
        >
          {/* subtle generation guide rings */}
          {Array.from({ length: Math.min(maxGenerations, 8) }, (_, idx) => {
            const g = idx + 1;
            const r = 112 + g * 104;
            return (
              <circle
                key={`guide-${g}`}
                cx={0}
                cy={0}
                r={r}
                fill="none"
                stroke="rgba(28,27,24,0.035)"
                strokeDasharray="3 6"
              />
            );
          })}

          {/* per-wedge clip paths so labels can never bleed across borders */}
          <defs>
            {wedges.map((w) => (
              <clipPath key={`clip-${w.key}`} id={`wedge-clip-${w.key}`}>
                <path
                  d={describeArcWedge(
                    w.innerRadius,
                    w.outerRadius,
                    w.startAngle,
                    w.endAngle,
                  )}
                />
              </clipPath>
            ))}
          </defs>

          {/* unknown / missing immediate parent slots (shown in Verification mode) */}
          {isVerificationMode &&
            emptySlots.map((slot) => {
              const isHovered = hoveredEmpty?.key === slot.key;
              const pathD = describeArcWedge(
                slot.innerRadius,
                slot.outerRadius,
                slot.startAngle,
                slot.endAngle,
              );
              const midAngle = (slot.startAngle + slot.endAngle) / 2;
              const midRadius = (slot.innerRadius + slot.outerRadius) / 2;
              const spanRad =
                ((slot.endAngle - slot.startAngle) * Math.PI) / 180;
              const showQ = spanRad * midRadius * zoom >= 11;
              const pos = polarToCartesian(midRadius, midAngle);

              return (
                // biome-ignore lint/a11y/useSemanticElements: svg group cannot be an html button
                <g
                  key={slot.key}
                  role="button"
                  tabIndex={0}
                  aria-label={`Unknown ${slot.role} of ${slot.childName} (Generation ${slot.generation})`}
                  onMouseEnter={() => {
                    setHoveredWedge(null);
                    setHoveredEmpty(slot);
                  }}
                  onMouseLeave={() => setHoveredEmpty(null)}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleWedgeClick(slot.childId);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      onSelectPerson(slot.childId);
                    }
                  }}
                  className="cursor-pointer outline-none transition-opacity"
                >
                  <path
                    d={pathD}
                    fill={isHovered ? "#EAE3D5" : "#F4F0E8"}
                    stroke={
                      isHovered
                        ? "rgba(28,27,24,0.6)"
                        : spotlightUnknown
                          ? "rgba(28,27,24,0.65)"
                          : "rgba(128,120,108,0.5)"
                    }
                    strokeWidth={isHovered || spotlightUnknown ? 1.5 : 1}
                    strokeDasharray="4 3"
                  />
                  {showQ && (
                    <text
                      x={pos.x}
                      y={pos.y}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fill="rgba(110,104,94,0.7)"
                      fontSize={Math.max(8, Math.min(13, 16 - slot.generation))}
                      className="pointer-events-none font-serif"
                    >
                      ?
                    </text>
                  )}
                </g>
              );
            })}

          {/* ancestry wedges */}
          {wedges.map((w) => {
            const isHovered = hoveredWedge?.key === w.key;
            const isSelected = selectedPersonId === w.person.id;
            const isHighlighted = highlightedPersonId === w.person.id;
            const isSpotlightDimmed =
              Boolean(highlightedPersonId) &&
              !isHighlighted &&
              !isHovered &&
              wedges.some((x) => x.person.id === highlightedPersonId);
            const isDimmed =
              (isVerificationMode && spotlightUnknown) || isSpotlightDimmed;
            const pathD = describeArcWedge(
              w.innerRadius,
              w.outerRadius,
              w.startAngle,
              w.endAngle,
            );
            const spectrum = isVerificationMode
              ? spectrumByPersonId.get(w.person.id)
              : undefined;
            const fill =
              isVerificationMode && spectrum
                ? isSelected || isHighlighted || isHovered
                  ? spectrum.hoverFill
                  : spectrum.fill
                : getWedgeFill(
                    w.quadrant,
                    w.generation,
                    isHovered,
                    isSelected || isHighlighted,
                  );
            const stroke =
              isSelected || isHighlighted
                ? "#1C1B18"
                : isHovered
                  ? "rgba(28,27,24,0.72)"
                  : isVerificationMode && spectrum
                    ? spectrum.stroke
                    : "#FAF9F5";
            const isProbable = w.verificationTier !== "confirmed";

            return (
              // biome-ignore lint/a11y/useSemanticElements: svg group cannot be an html button
              <g
                key={w.key}
                role="button"
                tabIndex={0}
                aria-label={`${formatDisplayName(w.person)}, ${formatLifespan(w.person)}${
                  spectrum ? `, ${spectrum.label}` : ""
                }`}
                style={{
                  opacity: isDimmed ? (isSpotlightDimmed ? 0.34 : 0.22) : 1,
                }}
                onMouseEnter={() => {
                  setHoveredEmpty(null);
                  setHoveredWedge(w);
                }}
                onMouseLeave={() => setHoveredWedge(null)}
                onClick={(e) => {
                  e.stopPropagation();
                  handleWedgeClick(w.person.id);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onSelectPerson(w.person.id);
                  }
                }}
                className="cursor-pointer outline-none transition-opacity"
              >
                <path
                  d={pathD}
                  fill={fill}
                  stroke={stroke}
                  strokeWidth={
                    isHighlighted
                      ? 3.2
                      : isSelected
                        ? 2
                        : isHovered
                          ? 1.5
                          : 1.15
                  }
                  strokeDasharray={
                    !isVerificationMode &&
                    isProbable &&
                    !isSelected &&
                    !isHighlighted &&
                    !isHovered
                      ? "4 3"
                      : undefined
                  }
                />
                <g clipPath={`url(#wedge-clip-${w.key})`}>
                  <WedgeLabel wedge={w} zoom={zoom} />
                </g>
              </g>
            );
          })}

          {/* center root medallion */}
          {rootPerson && (
            <RootMedallion
              person={rootPerson}
              combinedSpouse={combinedSpouseId ? (spousePerson ?? null) : null}
              isSelected={selectedPersonId === rootPerson.id}
              onSelect={handleWedgeClick}
            />
          )}
        </svg>
      </div>

      {/* Continuous Fact-Verification Spectrum Legend (Verification Mode) */}
      {isVerificationMode && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="-translate-x-1/2 fixed top-16 left-1/2 z-20 max-w-[calc(100vw-1.5rem)] md:top-4"
        >
          <div className="archival-pill no-scrollbar flex items-center gap-2.5 overflow-x-auto rounded-full px-3.5 py-1.5 text-[11px] tabular-nums">
            <div className="flex shrink-0 items-center gap-2">
              <span className="font-medium text-ink-muted">Unverified</span>
              <span
                aria-hidden="true"
                className="h-2 w-20 rounded-full ring-1 ring-ink/10 ring-inset"
                style={{
                  background:
                    "linear-gradient(90deg, #C4625B 0%, #D48660 25%, #D8B464 50%, #9DB072 75%, #6F9F78 100%)",
                }}
              />
              <span className="font-medium text-ink">Verified</span>
            </div>
            <span
              aria-hidden="true"
              className="h-3.5 w-px shrink-0 bg-ink/12"
            />
            <button
              type="button"
              aria-pressed={spotlightUnknown}
              onClick={() => setSpotlightUnknown((prev) => !prev)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2 py-0.5 font-medium transition-colors ${
                spotlightUnknown
                  ? "bg-ink text-parchment-100"
                  : "text-ink-muted hover:bg-parchment-200/70 hover:text-ink"
              }`}
              title="Toggle spotlight on unknown parent gaps"
            >
              <span className="size-2.5 shrink-0 rounded-full border border-ink/50 border-dashed bg-[#F4F0E8]" />
              <span>Unknown</span>
              <span
                className={
                  spotlightUnknown ? "text-white/75" : "text-ink-subtle"
                }
              >
                {emptySlots.length}
              </span>
            </button>
          </div>
        </div>
      )}

      {/* floating dark hover tooltip pill */}
      {(hoveredWedge || hoveredEmpty) && tooltipPos && !isPanning && (
        <div
          className="-translate-x-1/2 -translate-y-full pointer-events-none fixed z-30 flex items-center whitespace-nowrap rounded-full bg-ink px-3.5 py-1.5 text-white text-xs shadow-lg"
          style={{
            left: tooltipPos.x,
            top: Math.max(48, tooltipPos.y - 16),
          }}
        >
          {hoveredWedge
            ? (() => {
                const hoveredSpectrum = isVerificationMode
                  ? spectrumByPersonId.get(hoveredWedge.person.id)
                  : undefined;
                return (
                  <>
                    <span className="font-medium">
                      {formatDisplayName(hoveredWedge.person)}
                    </span>
                    <span className="ml-2 text-white/70 tabular-nums">
                      {formatLifespan(hoveredWedge.person)}
                    </span>
                    {hoveredSpectrum ? (
                      <span className="ml-2 inline-flex items-center gap-1.5 rounded-full bg-white/12 px-2 py-0.5 text-[10px] text-white/95 tabular-nums">
                        <span
                          className="size-2 shrink-0 rounded-full"
                          style={{ backgroundColor: hoveredSpectrum.fill }}
                        />
                        <span>{hoveredSpectrum.label}</span>
                      </span>
                    ) : hoveredWedge.verificationTier === "confirmed" ? (
                      <span className="ml-2 rounded-full bg-emerald-400/20 px-1.5 py-0.5 text-[10px] text-emerald-200">
                        Confirmed
                      </span>
                    ) : hoveredWedge.verificationTier === "likely" ? (
                      <span className="ml-2 rounded-full bg-amber-300/20 px-1.5 py-0.5 text-[10px] text-amber-200">
                        Likely
                      </span>
                    ) : (
                      <span className="ml-2 rounded-full bg-rose-400/25 px-1.5 py-0.5 text-[10px] text-rose-200">
                        Needs check
                      </span>
                    )}
                  </>
                );
              })()
            : hoveredEmpty && (
                <>
                  <span className="font-medium">
                    Unknown {hoveredEmpty.role} of {hoveredEmpty.childName}
                  </span>
                  <span className="ml-2 text-white/70">
                    Gen {hoveredEmpty.generation} gap · click to inspect
                  </span>
                </>
              )}
        </div>
      )}
    </div>
  );
}

// conservative glyph width ratio for geist serif / sans so labels stay comfortably inside wedge padding
const SERIF_CHAR_RATIO = 0.6;
const SANS_CHAR_RATIO = 0.56;

function fitText(
  text: string,
  maxWidth: number,
  fontSize: number,
  charRatio: number,
): string {
  const maxChars = Math.max(2, Math.floor(maxWidth / (fontSize * charRatio)));
  if (text.length <= maxChars) return text;
  if (maxChars <= 3) return `${text.slice(0, maxChars)}`;
  return `${text.slice(0, maxChars - 1).trimEnd()}…`;
}

function WedgeLabel({ wedge, zoom }: { wedge: FanWedge; zoom: number }) {
  const midAngle = (wedge.startAngle + wedge.endAngle) / 2;
  const midRadius = (wedge.innerRadius + wedge.outerRadius) / 2;
  const spanDeg = wedge.endAngle - wedge.startAngle;
  const spanRad = (spanDeg * Math.PI) / 180;
  const arcLen = spanRad * midRadius;
  const radialLen = wedge.outerRadius - wedge.innerRadius;
  const pos = polarToCartesian(midRadius, midAngle);

  // inner wide wedges render tangentially; deeper narrow wedges render radially
  const useRadial = wedge.generation >= 4 && arcLen < radialLen * 1.15;

  const effectiveArcPx = arcLen * zoom;
  if (effectiveArcPx < 9) return null;

  const rawSurname =
    wedge.generation > 2 &&
    wedge.person.maidenName &&
    wedge.person.maidenName !== wedge.person.lastName
      ? wedge.person.maidenName
      : wedge.person.lastName;
  const displaySurname = rawSurname === "(unknown)" ? "" : rawSurname;
  const firstName = wedge.person.firstName;
  const fullName =
    wedge.generation === 1 || !displaySurname
      ? firstName
      : `${firstName} ${displaySurname}`;

  const rawLifespan = formatLifespan(wedge.person);
  const lifespan = rawLifespan === "Dates unknown" ? "" : rawLifespan;

  let rotation = midAngle;
  if (useRadial) {
    // point outward along the ray, keeping left-side text right-side up
    rotation = midAngle < 0 ? midAngle + 90 : midAngle - 90;
  }

  if (!useRadial) {
    // tangential wedge (gen 1–3): compute safe chord width at inner text baseline with generous side padding
    const safeRadius = wedge.innerRadius + radialLen * 0.36;
    const maxChord = Math.max(28, 2 * safeRadius * Math.sin(spanRad / 2) - 14);
    const baseSize =
      wedge.generation === 1 ? 15 : wedge.generation === 2 ? 12.5 : 11;

    const singleLineWidth = fullName.length * baseSize * SERIF_CHAR_RATIO;
    const canWrapTwoLines =
      wedge.generation >= 2 &&
      displaySurname !== "(unknown)" &&
      firstName !== fullName &&
      singleLineWidth > maxChord;

    let lines: string[] = [fullName];
    let nameSize = baseSize;

    if (canWrapTwoLines) {
      const longestWord = Math.max(firstName.length, displaySurname.length);
      nameSize = Math.max(
        8.5,
        Math.min(baseSize, maxChord / (longestWord * SERIF_CHAR_RATIO)),
      );
      lines = [
        fitText(firstName, maxChord, nameSize, SERIF_CHAR_RATIO),
        fitText(displaySurname, maxChord, nameSize, SERIF_CHAR_RATIO),
      ];
    } else {
      nameSize = Math.max(
        8.5,
        Math.min(baseSize, maxChord / (fullName.length * SERIF_CHAR_RATIO)),
      );
      lines = [fitText(fullName, maxChord, nameSize, SERIF_CHAR_RATIO)];
    }

    const baseDateSize = Math.max(7, nameSize * 0.76);
    const dateSize = lifespan
      ? Math.max(
          6.5,
          Math.min(
            baseDateSize,
            maxChord / (lifespan.length * SANS_CHAR_RATIO),
          ),
        )
      : baseDateSize;
    const showDates =
      Boolean(lifespan) && (wedge.generation <= 3 || effectiveArcPx >= 48);
    const lineHeight = nameSize * 1.18;

    return (
      <g
        transform={`translate(${pos.x.toFixed(2)}, ${pos.y.toFixed(2)}) rotate(${rotation.toFixed(2)})`}
        className="pointer-events-none"
      >
        {lines.length === 2 ? (
          <>
            <text
              x={0}
              y={showDates ? -lineHeight * 0.65 : -lineHeight * 0.15}
              textAnchor="middle"
              fill="#24221E"
              fontSize={nameSize}
              className="font-serif"
            >
              {lines[0]}
            </text>
            <text
              x={0}
              y={showDates ? lineHeight * 0.35 : lineHeight * 0.85}
              textAnchor="middle"
              fill="#24221E"
              fontSize={nameSize}
              className="font-serif"
            >
              {lines[1]}
            </text>
            {showDates && (
              <text
                x={0}
                y={lineHeight * 0.35 + dateSize * 1.45}
                textAnchor="middle"
                fill="#5B574F"
                fontSize={dateSize}
                className="font-sans tabular-nums"
              >
                {fitText(lifespan, maxChord, dateSize, SANS_CHAR_RATIO)}
              </text>
            )}
          </>
        ) : (
          <>
            <text
              x={0}
              y={showDates ? -dateSize * 0.45 : nameSize * 0.32}
              textAnchor="middle"
              fill="#24221E"
              fontSize={nameSize}
              className="font-serif"
            >
              {lines[0]}
            </text>
            {showDates && (
              <text
                x={0}
                y={dateSize * 1.15}
                textAnchor="middle"
                fill="#5B574F"
                fontSize={dateSize}
                className="font-sans tabular-nums"
              >
                {fitText(lifespan, maxChord, dateSize, SANS_CHAR_RATIO)}
              </text>
            )}
          </>
        )}
      </g>
    );
  }

  // radial wedge (gen 4+): constrain both length along the ray and thickness across the inner arc
  const maxRayLen = Math.max(24, radialLen - 16);
  const innerChord = 2 * (wedge.innerRadius + 10) * Math.sin(spanRad / 2) - 4;
  if (innerChord < 7) return null;

  const maxNameByBand = Math.min(10.5, innerChord * 0.56);
  const maxNameByLen =
    maxRayLen / (Math.max(fullName.length, 6) * SERIF_CHAR_RATIO);
  const nameSize = Math.max(7, Math.min(maxNameByBand, maxNameByLen));
  const dateSize = Math.max(6, Math.min(nameSize * 0.76, innerChord * 0.34));
  const showDates =
    Boolean(lifespan) &&
    effectiveArcPx >= 18 &&
    innerChord >= nameSize + dateSize + 5;

  const fittedName = fitText(fullName, maxRayLen, nameSize, SERIF_CHAR_RATIO);
  const fittedDate = showDates
    ? fitText(lifespan, maxRayLen, dateSize, SANS_CHAR_RATIO)
    : "";

  return (
    <g
      transform={`translate(${pos.x.toFixed(2)}, ${pos.y.toFixed(2)}) rotate(${rotation.toFixed(2)})`}
      className="pointer-events-none"
    >
      <text
        x={0}
        y={showDates ? -dateSize * 0.42 : nameSize * 0.34}
        textAnchor="middle"
        fill="#24221E"
        fontSize={nameSize}
        className="font-serif"
      >
        {fittedName}
      </text>
      {showDates && (
        <text
          x={0}
          y={dateSize * 1.12}
          textAnchor="middle"
          fill="#5B574F"
          fontSize={dateSize}
          className="font-sans tabular-nums"
        >
          {fittedDate}
        </text>
      )}
    </g>
  );
}

function RootMedallion({
  person,
  combinedSpouse,
  isSelected,
  onSelect,
}: {
  person: Person;
  combinedSpouse: Person | null;
  isSelected: boolean;
  onSelect: (id: string) => void;
}) {
  if (combinedSpouse) {
    return (
      <g>
        <circle
          cx={0}
          cy={0}
          r={102}
          fill="#FAF9F5"
          stroke="rgba(28,27,24,0.08)"
          strokeWidth={1.25}
        />
        {/* biome-ignore lint/a11y/useSemanticElements: svg group cannot be an html button */}
        <g
          role="button"
          tabIndex={0}
          aria-label={formatDisplayName(person)}
          onClick={(e) => {
            e.stopPropagation();
            onSelect(person.id);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              onSelect(person.id);
            }
          }}
          className="cursor-pointer outline-none"
        >
          <AvatarCircle person={person} cx={-30} cy={-10} r={26} />
          <text
            x={-30}
            y={32}
            textAnchor="middle"
            fill="#1C1B18"
            fontSize={11}
            className="font-serif"
          >
            {person.firstName}
          </text>
        </g>
        {/* biome-ignore lint/a11y/useSemanticElements: svg group cannot be an html button */}
        <g
          role="button"
          tabIndex={0}
          aria-label={formatDisplayName(combinedSpouse)}
          onClick={(e) => {
            e.stopPropagation();
            onSelect(combinedSpouse.id);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              onSelect(combinedSpouse.id);
            }
          }}
          className="cursor-pointer outline-none"
        >
          <AvatarCircle person={combinedSpouse} cx={30} cy={-10} r={26} />
          <text
            x={30}
            y={32}
            textAnchor="middle"
            fill="#1C1B18"
            fontSize={11}
            className="font-serif"
          >
            {combinedSpouse.firstName}
          </text>
        </g>
        <text
          x={0}
          y={52}
          textAnchor="middle"
          fill="#6B675E"
          fontSize={9.5}
          className="font-sans"
        >
          Sather Family
        </text>
      </g>
    );
  }

  return (
    // biome-ignore lint/a11y/useSemanticElements: svg group cannot be an html button
    <g
      role="button"
      tabIndex={0}
      aria-label={formatDisplayName(person)}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(person.id);
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect(person.id);
        }
      }}
      className="cursor-pointer outline-none"
    >
      <circle
        cx={0}
        cy={0}
        r={98}
        fill="#FAF9F5"
        stroke={isSelected ? "#1C1B18" : "rgba(28,27,24,0.08)"}
        strokeWidth={isSelected ? 2 : 1.25}
      />
      <AvatarCircle person={person} cx={0} cy={-16} r={34} />
      <text
        x={0}
        y={36}
        textAnchor="middle"
        fill="#1C1B18"
        fontSize={13.5}
        className="font-serif"
      >
        {formatDisplayName(person)}
      </text>
      <text
        x={0}
        y={52}
        textAnchor="middle"
        fill="#7E796F"
        fontSize={10}
        className="font-sans"
      >
        {person.id === "william-sather"
          ? "You"
          : person.id === "allison-sather"
            ? "Wife"
            : formatLifespan(person)}
      </text>
    </g>
  );
}

function AvatarCircle({
  person,
  cx,
  cy,
  r,
}: {
  person: Person;
  cx: number;
  cy: number;
  r: number;
}) {
  const clipId = `clip-root-${person.id}`;
  return (
    <g>
      <defs>
        <clipPath id={clipId}>
          <circle cx={cx} cy={cy} r={r} />
        </clipPath>
      </defs>
      <circle
        cx={cx}
        cy={cy}
        r={r}
        fill="#EAE5DA"
        stroke="#FFFFFF"
        strokeWidth={2.5}
      />
      {person.avatarUrl ? (
        <image
          href={person.avatarUrl}
          x={cx - r}
          y={cy - r}
          width={r * 2}
          height={r * 2}
          preserveAspectRatio="xMidYMid slice"
          clipPath={`url(#${clipId})`}
        />
      ) : (
        <text
          x={cx}
          y={cy + r * 0.34}
          textAnchor="middle"
          fill="#6B675E"
          fontSize={r * 0.72}
          className="font-serif italic"
        >
          {getInitials(person)}
        </text>
      )}
    </g>
  );
}
