"use client";

const BRANCH_STYLES: Record<
  string,
  { label: string; dot: string; className: string }
> = {
  sather: {
    label: "Sather",
    dot: "#8F7C64",
    className: "border-[#8F7C64]/25 bg-[#F5EFE4] text-[#5B4A34]",
  },
  juve: {
    label: "Juve",
    dot: "#5E7B64",
    className: "border-[#5E7B64]/25 bg-[#ECF3ED] text-[#33523A]",
  },
  sparks: {
    label: "Sparks",
    dot: "#5B748A",
    className: "border-[#5B748A]/25 bg-[#EBF1F6] text-[#31485C]",
  },
  koopman: {
    label: "Koopman",
    dot: "#9A626A",
    className: "border-[#9A626A]/25 bg-[#F7ECEE] text-[#69363E]",
  },
  rutar: {
    label: "Rutar",
    dot: "#7F5973",
    className: "border-[#7F5973]/25 bg-[#F4ECF2] text-[#55334B]",
  },
  shared: {
    label: "Shared",
    dot: "#1B1A18",
    className: "border-ink/15 bg-parchment-200/80 text-ink",
  },
};

export function BranchBadge({
  side,
  suffix,
}: {
  side: string;
  suffix?: string;
}) {
  const key = side.trim().toLowerCase().split("-")[0] ?? "shared";
  const meta = BRANCH_STYLES[key] ?? {
    label: side.charAt(0).toUpperCase() + side.slice(1),
    dot: "#6B6760",
    className: "border-ink/12 bg-parchment-100 text-ink-muted",
  };

  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2 py-0.5 font-medium text-[10.5px] leading-tight ${meta.className}`}
    >
      <span
        aria-hidden="true"
        style={{ backgroundColor: meta.dot }}
        className="size-1.5 shrink-0 rounded-full"
      />
      <span>
        {meta.label}
        {suffix ? ` ${suffix}` : ""}
      </span>
    </span>
  );
}
