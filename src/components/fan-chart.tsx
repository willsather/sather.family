"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import {
  type ArchiveIndex,
  buildFanChartWedges,
  describeArcWedge,
  type FanWedge,
  formatDisplayName,
  formatLifespan,
  getInitials,
  getWedgeFill,
  polarToCartesian,
} from "@/lib/genealogy";
import type { Person } from "@/lib/types";

interface FanChartProps {
  index: ArchiveIndex;
  rootId: string;
  combinedSpouseId?: string | null;
  maxGenerations: number;
  selectedPersonId: string | null;
  zoom: number;
  onZoomChange: (zoom: number) => void;
  onSelectPerson: (personId: string) => void;
  onSwitchRoot?: (personId: string) => void;
}

export function FanChart({
  index,
  rootId,
  combinedSpouseId,
  maxGenerations,
  selectedPersonId,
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
  const [tooltipPos, setTooltipPos] = useState<{ x: number; y: number } | null>(
    null,
  );

  const rootPerson = index.byId.get(rootId);
  const spousePerson = combinedSpouseId
    ? index.byId.get(combinedSpouseId)
    : (index.unionsOf.get(rootId)?.[0]?.spouse ?? null);

  const { wedges, outerMostRadius } = useMemo(
    () => buildFanChartWedges(index, rootId, maxGenerations, combinedSpouseId),
    [index, rootId, maxGenerations, combinedSpouseId],
  );

  // re-center vertically so the root medallion and 9-gen outer rings clear the bottom nav
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const h = el.clientHeight;
    setPan({ x: 0, y: Math.round(h * 0.06) });
  }, []);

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

          {/* ancestry wedges */}
          {wedges.map((w) => {
            const isHovered = hoveredWedge?.key === w.key;
            const isSelected = selectedPersonId === w.person.id;
            const pathD = describeArcWedge(
              w.innerRadius,
              w.outerRadius,
              w.startAngle,
              w.endAngle,
            );
            const fill = getWedgeFill(
              w.quadrant,
              w.generation,
              isHovered,
              isSelected,
            );
            const isProbable = w.person.confidence !== "verified";

            return (
              // biome-ignore lint/a11y/useSemanticElements: svg group cannot be an html button
              <g
                key={w.key}
                role="button"
                tabIndex={0}
                aria-label={`${formatDisplayName(w.person)}, ${formatLifespan(w.person)}`}
                onMouseEnter={() => setHoveredWedge(w)}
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
                className="cursor-pointer outline-none"
              >
                <path
                  d={pathD}
                  fill={fill}
                  stroke={
                    isSelected
                      ? "#1C1B18"
                      : isHovered
                        ? "rgba(28,27,24,0.65)"
                        : "#FAF9F5"
                  }
                  strokeWidth={isSelected ? 2 : isHovered ? 1.5 : 1.25}
                  strokeDasharray={
                    isProbable && !isSelected && !isHovered ? "4 3" : undefined
                  }
                />
                <WedgeLabel wedge={w} zoom={zoom} />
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

      {/* floating dark hover tooltip pill matching reference */}
      {hoveredWedge && tooltipPos && !isPanning && (
        <div
          className="-translate-x-1/2 -translate-y-full pointer-events-none fixed z-30 rounded-full bg-ink px-3.5 py-1.5 text-white text-xs shadow-lg"
          style={{
            left: tooltipPos.x,
            top: Math.max(48, tooltipPos.y - 16),
          }}
        >
          <span className="font-medium">
            {formatDisplayName(hoveredWedge.person)}
          </span>
          <span className="ml-2 text-white/70 tabular-nums">
            {formatLifespan(hoveredWedge.person)}
          </span>
          {hoveredWedge.person.confidence !== "verified" && (
            <span className="ml-2 rounded-full bg-white/15 px-1.5 py-0.5 text-[10px] text-amber-200">
              Confirm
            </span>
          )}
        </div>
      )}
    </div>
  );
}

function WedgeLabel({ wedge, zoom }: { wedge: FanWedge; zoom: number }) {
  const midAngle = (wedge.startAngle + wedge.endAngle) / 2;
  const midRadius = (wedge.innerRadius + wedge.outerRadius) / 2;
  const spanDeg = wedge.endAngle - wedge.startAngle;
  const arcLen = ((spanDeg * Math.PI) / 180) * midRadius;
  const radialLen = wedge.outerRadius - wedge.innerRadius;
  const pos = polarToCartesian(midRadius, midAngle);

  // inner wide wedges render tangentially; deeper narrow wedges render radially
  const useRadial = wedge.generation >= 4 && arcLen < radialLen * 1.15;

  const effectiveArcPx = arcLen * zoom;
  if (effectiveArcPx < 10) return null;

  const fullLabel =
    wedge.generation <= 2
      ? `${wedge.person.firstName} ${wedge.person.lastName}`
      : wedge.person.maidenName &&
          wedge.person.maidenName !== wedge.person.lastName
        ? `${wedge.person.firstName} ${wedge.person.maidenName}`
        : `${wedge.person.firstName} ${wedge.person.lastName}`;

  const shortName =
    wedge.generation === 1
      ? wedge.person.firstName
      : fullLabel.length > 22
        ? `${wedge.person.firstName} ${wedge.person.lastName}`
        : fullLabel;

  const lifespan = formatLifespan(wedge.person);
  const showDates =
    wedge.generation <= 3 ||
    (useRadial ? effectiveArcPx >= 18 : effectiveArcPx >= 48);

  let rotation = midAngle;
  if (useRadial) {
    // point outward along the ray, keeping left-side text right-side up
    rotation = midAngle < 0 ? midAngle + 90 : midAngle - 90;
  } else if (midAngle > 90 || midAngle < -90) {
    rotation = midAngle + 180;
  }

  const nameSize =
    wedge.generation === 1
      ? 15
      : wedge.generation === 2
        ? 13
        : wedge.generation === 3
          ? 11.5
          : wedge.generation === 4
            ? 10.5
            : Math.max(7.5, Math.min(10, arcLen * 0.42));

  const dateSize = Math.max(7, nameSize * 0.74);

  return (
    <g
      transform={`translate(${pos.x.toFixed(2)}, ${pos.y.toFixed(2)}) rotate(${rotation.toFixed(2)})`}
      className="pointer-events-none"
    >
      <text
        x={0}
        y={showDates ? -dateSize * 0.45 : nameSize * 0.32}
        textAnchor="middle"
        fill="#24221E"
        fontSize={nameSize}
        className="font-serif"
      >
        {shortName}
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
          {lifespan}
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
