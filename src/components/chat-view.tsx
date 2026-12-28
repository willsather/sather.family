"use client";

import type { ClientSessionState, SessionStreamEvent } from "eve/client";
import { activeTurn } from "eve/events";
import { type EveMessagePart, useEveAgent } from "eve/react";
import {
  ArrowRight,
  BarChart3,
  ChevronRight,
  FileText,
  GitBranch,
  Loader2,
  PieChart,
  RotateCcw,
  Search,
  Send,
  Square,
  User,
} from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  type FormEvent,
  Fragment,
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { formatShortPlace } from "@/lib/countries";
import {
  type ArchiveIndex,
  formatDisplayName,
  formatFullName,
  type VerificationTier,
} from "@/lib/genealogy";
import type { HeritageBreakdown } from "@/lib/heritage";
import type { Artifact, FamilyArchive, Person } from "@/lib/types";

import { ArchivalMarkdown, InlinePersonPill } from "./chat/chat-markdown";
import { HeritageTable } from "./heritage-table";

interface ChatViewProps {
  archive: FamilyArchive;
  index: ArchiveIndex;
  onSelectPerson: (personId: string) => void;
  onSelectArtifact: (artifact: Artifact) => void;
}

interface PersonCardOutput {
  id: string;
  name: string;
  fullName: string;
  lifespan: string;
  birthPlace: string | null;
  avatarUrl: string | null;
  verificationTier: VerificationTier;
  verificationLabel: "Confirmed" | "Likely" | "Unresolved";
}

interface ArtifactCardOutput {
  id: string;
  title: string;
  artifactType: string;
  year: number | null;
  place: string | null;
  blobUrl: string | null;
}

interface KinshipOutput {
  found: true;
  cardType: "kinship";
  from: PersonCardOutput;
  target: PersonCardOutput;
  primaryLabel: string;
  pathCount: number;
  hasPedigreeCollapse: boolean;
  paths: Array<{
    label: string;
    steps: string[];
    nodes: PersonCardOutput[];
  }>;
}

interface HeritageOutput {
  found: true;
  cardType: "heritage";
  breakdown: HeritageBreakdown;
  footnote: string;
}

interface SummaryOutput {
  cardType: "summary";
  totals: {
    people: number;
    confirmedPeople: number;
    likelyPeople: number;
    unresolvedPeople: number;
    artifacts: number;
    artifactsWithMedia: number;
    sources: number;
    lifeEvents: number;
  };
  earliestBirthYear: number | null;
}

type SavedChat = {
  events?: readonly SessionStreamEvent[];
  session?: ClientSessionState;
};

const STORAGE_KEY = "sather-family-archive-chat-v2";

const STARTER_QUESTIONS: ReadonlyArray<{
  label: string;
  prompt: string;
}> = [
  {
    label: "Who immigrated to the USA on Will's dad's side?",
    prompt: "Who immigrated to the USA on Will's dad's side?",
  },
  {
    label: "What is Will's heritage breakdown?",
    prompt: "What is Will Sather's heritage breakdown?",
  },
  {
    label: "How is Will related to Richard Sparks?",
    prompt: "How is Will Sather related to Richard Sparks?",
  },
  {
    label: "Find original land patents and ship manifests",
    prompt:
      "What original BLM land patents and ship manifests are in the archive?",
  },
];

function loadSavedChat(): SavedChat {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as SavedChat;
  } catch {
    return {};
  }
}

export function ChatView({
  archive,
  index,
  onSelectPerson,
  onSelectArtifact,
}: ChatViewProps) {
  const [saved] = useState<SavedChat>(() => loadSavedChat());
  const [draft, setDraft] = useState("");
  const scrollEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const searchParams = useSearchParams();
  const router = useRouter();
  const handledQueryRef = useRef<string | null>(null);

  const artifactsById = useMemo(
    () => new Map(archive.artifacts.map((a) => [a.id, a])),
    [archive.artifacts],
  );

  // Build exact-name lookup for inline auto-linking of bold person names
  const personIdByName = useMemo(() => {
    const map = new Map<string, string>();
    const collisions = new Set<string>();
    const register = (key: string, id: string) => {
      const norm = key.trim().toLowerCase();
      if (!norm) return;
      const existing = map.get(norm);
      if (existing && existing !== id) {
        collisions.add(norm);
      } else {
        map.set(norm, id);
      }
    };
    for (const p of archive.people) {
      register(formatDisplayName(p), p.id);
      register(formatFullName(p), p.id);
      if (p.maidenName) {
        register(`${p.firstName} ${p.maidenName}`, p.id);
      }
    }
    for (const c of collisions) map.delete(c);
    return map;
  }, [archive.people]);

  const agent = useEveAgent({
    initialEvents: saved.events ?? [],
    initialSession: saved.session,
    resume: saved.session !== undefined,
  });

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      if (agent.events.length === 0 && !agent.session) {
        window.sessionStorage.removeItem(STORAGE_KEY);
      } else {
        window.sessionStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({
            events: agent.events.slice(-250),
            session: agent.session,
          }),
        );
      }
    } catch {
      // ignore sessionStorage quota errors
    }
  }, [agent.events, agent.session]);

  const isResuming = agent.status === "resuming";
  const isBusy = agent.status === "busy";
  const hasActiveTurn = activeTurn(agent.view) !== undefined;
  const messageCount = agent.messages.length;
  const eventCount = agent.events.length;

  useEffect(() => {
    if (messageCount === 0 && eventCount === 0 && !isBusy) return;
    scrollEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messageCount, eventCount, isBusy]);

  const submitPrompt = useCallback(
    async (text: string) => {
      const cleaned = text.trim();
      if (!cleaned || isResuming) return;
      setDraft("");
      try {
        await agent.send(cleaned);
      } catch {
        // agent.error surfaces the error cleanly
      }
    },
    [agent, isResuming],
  );

  const initialQueryParam = searchParams.get("q");
  useEffect(() => {
    const q = initialQueryParam?.trim();
    if (!q || isResuming || handledQueryRef.current === q) return;
    handledQueryRef.current = q;
    router.replace("/ask", { scroll: false });
    void submitPrompt(q);
  }, [initialQueryParam, isResuming, router, submitPrompt]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void submitPrompt(draft);
  };

  const handleNewChat = () => {
    agent.newSession();
    if (typeof window !== "undefined") {
      window.sessionStorage.removeItem(STORAGE_KEY);
    }
    inputRef.current?.focus();
  };

  const handleOpenArtifactById = useCallback(
    (artifactId: string) => {
      const full = artifactsById.get(artifactId);
      if (full) onSelectArtifact(full);
    },
    [artifactsById, onSelectArtifact],
  );

  return (
    <div className="flex h-full w-full flex-col bg-parchment-100">
      {/* Scrollable conversation stream */}
      <div className="flex-1 overflow-y-auto overscroll-contain px-4 pt-16 pb-6 sm:px-6 sm:pt-20">
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
          {/* Clean header (no clutter subtitle) */}
          <div className="flex items-end justify-between gap-3 border-ink/8 border-b pb-4">
            <h1 className="font-serif text-2xl text-ink sm:text-3xl">Ask</h1>
            {agent.messages.length > 0 && (
              <button
                type="button"
                onClick={handleNewChat}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-ink/10 bg-white px-3 py-1.5 font-medium text-ink-muted text-xs transition-colors hover:border-ink/25 hover:text-ink"
              >
                <RotateCcw className="size-3" />
                <span className="hidden sm:inline">New chat</span>
              </button>
            )}
          </div>

          {/* Starter questions */}
          {agent.messages.length === 0 && (
            <div className="divide-y divide-ink/8 border-ink/8 border-b">
              {STARTER_QUESTIONS.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  disabled={isResuming}
                  onClick={() => void submitPrompt(item.prompt)}
                  className="group flex w-full items-center justify-between gap-3 py-3.5 text-left transition-colors hover:text-ink disabled:opacity-50"
                >
                  <span className="font-serif text-base text-ink/90 group-hover:text-ink">
                    {item.label}
                  </span>
                  <ArrowRight className="size-4 shrink-0 text-ink-subtle transition-transform group-hover:translate-x-0.5 group-hover:text-ink" />
                </button>
              ))}
            </div>
          )}

          {/* Conversation messages */}
          <div className="space-y-6">
            {agent.messages.map((message, idx) => {
              const isUser = message.role === "user";
              if (isUser) {
                const userText = message.parts
                  .filter((p) => p.type === "text")
                  .map((p) => p.text)
                  .join("\n");
                return (
                  <div key={message.id} className="flex justify-end">
                    <div className="max-w-[85%] rounded-2xl bg-parchment-200/90 px-4 py-2.5 text-ink text-sm leading-relaxed sm:max-w-[75%]">
                      {userText}
                    </div>
                  </div>
                );
              }

              const isLastMessage = idx === agent.messages.length - 1;
              return (
                <AssistantTurnView
                  key={message.id}
                  parts={message.parts}
                  isStreaming={isBusy && isLastMessage}
                  peopleById={index.byId}
                  personIdByName={personIdByName}
                  onSelectPerson={onSelectPerson}
                  onOpenArtifactById={handleOpenArtifactById}
                />
              );
            })}

            {isBusy &&
              agent.messages[agent.messages.length - 1]?.role === "user" && (
                <div className="inline-flex items-center gap-2 text-ink-muted text-xs">
                  <Loader2 className="size-3.5 animate-spin text-ink-muted" />
                  <span>Searching archive…</span>
                </div>
              )}

            {agent.error && (
              <div
                role="alert"
                className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-rose-900 text-xs leading-relaxed"
              >
                <strong className="font-semibold">Error:</strong>{" "}
                {agent.error.message}
              </div>
            )}

            <div ref={scrollEndRef} />
          </div>
        </div>
      </div>

      {/* Sticky composer dock cleared cleanly above bottom nav pill */}
      <div className="shrink-0 bg-gradient-to-t from-parchment-100 via-parchment-100/95 to-transparent px-3 pt-2 pb-[68px] sm:px-6 sm:pb-[74px]">
        <form
          onSubmit={handleSubmit}
          className="archival-pill mx-auto flex w-full max-w-3xl items-center gap-2 rounded-full p-1.5 pl-4"
        >
          <input
            ref={inputRef}
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            disabled={isResuming}
            placeholder="Ask about an ancestor, heritage %, kinship, or document…"
            aria-label="Ask the family archive"
            className="min-w-0 flex-1 bg-transparent text-ink text-sm outline-none placeholder:text-ink-subtle"
          />
          {hasActiveTurn ? (
            <button
              type="button"
              onClick={() => void agent.cancel()}
              aria-label="Stop response"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-ink px-3.5 py-2 font-medium text-white text-xs transition-opacity hover:opacity-90"
            >
              <Square className="size-3 fill-current" />
              <span>Stop</span>
            </button>
          ) : (
            <button
              type="submit"
              disabled={isResuming || draft.trim().length === 0}
              aria-label="Send message"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-ink px-3.5 py-2 font-medium text-white text-xs transition-opacity hover:opacity-90 disabled:opacity-40"
            >
              <Send className="size-3.5" />
              <span className="hidden sm:inline">Ask</span>
            </button>
          )}
        </form>
      </div>
    </div>
  );
}

type ToolPart = Extract<EveMessagePart, { type: "tool" }>;

function describeToolCall(
  part: ToolPart,
  peopleById: Map<string, Person>,
): { icon: ReactNode; label: string; detail: string | null } {
  const input =
    part.input && typeof part.input === "object"
      ? (part.input as Record<string, unknown>)
      : {};
  const output =
    part.output && typeof part.output === "object"
      ? (part.output as Record<string, unknown>)
      : null;

  switch (part.name) {
    case "getPersonDetails": {
      const outPerson = output?.person as { name?: string } | undefined;
      const inId =
        typeof input.personId === "string"
          ? input.personId
          : typeof input.id === "string"
            ? input.id
            : null;
      const resolved = inId ? peopleById.get(inId) : null;
      const target =
        outPerson?.name ??
        (resolved ? formatDisplayName(resolved) : null) ??
        (typeof input.query === "string" ? input.query : null) ??
        (typeof input.name === "string" ? input.name : null) ??
        inId;
      return {
        icon: <User className="size-3 shrink-0 text-ink-muted" />,
        label: target ? `Profile · ${target}` : "Checked profile",
        detail: null,
      };
    }
    case "searchPeople": {
      const filters: string[] = [];
      if (typeof input.query === "string" && input.query)
        filters.push(`"${input.query}"`);
      if (typeof input.familySide === "string" && input.familySide)
        filters.push(input.familySide);
      if (typeof input.country === "string" && input.country)
        filters.push(input.country);
      if (typeof input.place === "string" && input.place)
        filters.push(input.place);
      const total =
        typeof output?.totalMatches === "number"
          ? `${output.totalMatches} ${output.totalMatches === 1 ? "match" : "matches"}`
          : null;
      return {
        icon: <Search className="size-3 shrink-0 text-ink-muted" />,
        label:
          filters.length > 0
            ? `People search · ${filters.join(", ")}`
            : "Searched people",
        detail: total,
      };
    }
    case "searchArtifacts": {
      const filters: string[] = [];
      if (typeof input.query === "string" && input.query)
        filters.push(`"${input.query}"`);
      if (typeof input.artifactType === "string" && input.artifactType)
        filters.push(input.artifactType.replace(/_/g, " "));
      const total =
        typeof output?.totalMatches === "number"
          ? `${output.totalMatches} found`
          : null;
      return {
        icon: <FileText className="size-3 shrink-0 text-ink-muted" />,
        label:
          filters.length > 0
            ? `Documents · ${filters.join(", ")}`
            : "Searched documents",
        detail: total,
      };
    }
    case "getHeritage": {
      const bd = output?.breakdown as { subjectLabel?: string } | undefined;
      const target =
        bd?.subjectLabel ??
        (typeof input.person === "string" ? input.person : null) ??
        (typeof input.personId === "string" ? input.personId : null);
      return {
        icon: <PieChart className="size-3 shrink-0 text-ink-muted" />,
        label: target ? `Heritage · ${target}` : "Calculated heritage",
        detail: null,
      };
    }
    case "findRelationship": {
      const from = (output?.from as { name?: string } | undefined)?.name;
      const target = (output?.target as { name?: string } | undefined)?.name;
      const primary =
        typeof output?.primaryLabel === "string" ? output.primaryLabel : null;
      return {
        icon: <GitBranch className="size-3 shrink-0 text-ink-muted" />,
        label:
          from && target
            ? `Relationship · ${from} → ${target}`
            : "Traced relationship",
        detail: primary,
      };
    }
    case "getArchiveSummary":
      return {
        icon: <BarChart3 className="size-3 shrink-0 text-ink-muted" />,
        label: "Archive summary",
        detail: null,
      };
    default:
      return {
        icon: <Search className="size-3 shrink-0 text-ink-muted" />,
        label: part.label || part.name || "Archive lookup",
        detail: null,
      };
  }
}

function AssistantTurnView({
  parts,
  isStreaming,
  peopleById,
  personIdByName,
  onSelectPerson,
  onOpenArtifactById,
}: {
  parts: readonly EveMessagePart[];
  isStreaming: boolean;
  peopleById: Map<string, Person>;
  personIdByName: Map<string, string>;
  onSelectPerson: (personId: string) => void;
  onOpenArtifactById: (artifactId: string) => void;
}) {
  const [traceOpen, setTraceOpen] = useState(false);
  const [docsOpen, setDocsOpen] = useState(false);

  let lastToolIdx = -1;
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i];
    if (part?.type === "tool" && part.kind !== "skill") {
      lastToolIdx = i;
    }
  }

  const toolCalls: ToolPart[] = [];
  const runningTools: ToolPart[] = [];
  const heritageResults: HeritageOutput[] = [];
  const kinshipResults: KinshipOutput[] = [];
  const summaryResults: SummaryOutput[] = [];
  const referencedArtifacts = new Map<string, ArtifactCardOutput>();

  for (const part of parts) {
    if (part.type !== "tool" || part.kind === "skill") continue;
    toolCalls.push(part);
    if (
      part.state === "running" ||
      part.state === "requested" ||
      part.state === "streaming"
    ) {
      runningTools.push(part);
    }
    if (
      part.state === "completed" &&
      part.output &&
      typeof part.output === "object"
    ) {
      const out = part.output as Record<string, unknown>;
      if (out.cardType === "heritage" && out.found === true) {
        heritageResults.push(out as unknown as HeritageOutput);
      } else if (out.cardType === "kinship" && out.found === true) {
        kinshipResults.push(out as unknown as KinshipOutput);
      } else if (out.cardType === "summary") {
        summaryResults.push(out as unknown as SummaryOutput);
      } else if (out.cardType === "artifacts" && Array.isArray(out.artifacts)) {
        for (const a of out.artifacts as ArtifactCardOutput[]) {
          if (a?.id) referencedArtifacts.set(a.id, a);
        }
      }
    }
  }

  const finalTextParts = parts
    .filter(
      (p, i) =>
        p.type === "text" && p.text.trim().length > 0 && i > lastToolIdx,
    )
    .map((p) => (p.type === "text" ? p.text : ""));
  const finalText = finalTextParts.join("\n\n").trim();

  const docsList = Array.from(referencedArtifacts.values());
  const failedTools = toolCalls.filter((t) => t.state === "failed");
  const activeTool = runningTools[runningTools.length - 1];
  const activeToolDesc = activeTool
    ? describeToolCall(activeTool, peopleById)
    : null;

  return (
    <div className="space-y-4">
      {/* Compact descriptive tool activity row with dedicated icons */}
      {(toolCalls.length > 0 || isStreaming) && (
        <div>
          {activeToolDesc || (isStreaming && !finalText) ? (
            <div className="inline-flex items-center gap-2 text-ink-muted text-xs">
              <Loader2 className="size-3 animate-spin" />
              {activeToolDesc?.icon}
              <span>{activeToolDesc?.label ?? "Searching archive"}…</span>
            </div>
          ) : (
            toolCalls.length > 0 && (
              <div>
                <button
                  type="button"
                  onClick={() => setTraceOpen((v) => !v)}
                  className="inline-flex items-center gap-1.5 text-ink-subtle text-xs transition-colors hover:text-ink"
                >
                  <ChevronRight
                    className={`size-3 transition-transform ${traceOpen ? "rotate-90" : ""}`}
                  />
                  <span>
                    Checked {toolCalls.length}{" "}
                    {toolCalls.length === 1 ? "source" : "sources"}
                  </span>
                </button>
                {traceOpen && (
                  <ul className="mt-2 space-y-1.5 border-ink/10 border-l pl-3 text-xs">
                    {toolCalls.map((t) => {
                      const desc = describeToolCall(t, peopleById);
                      return (
                        <li
                          key={t.callId}
                          className="flex items-center gap-2 text-ink/80"
                        >
                          {desc.icon}
                          <span className="truncate">{desc.label}</span>
                          {desc.detail && (
                            <span className="shrink-0 font-mono text-[10px] text-ink-subtle">
                              {desc.detail}
                            </span>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            )
          )}
        </div>
      )}

      {/* Failed tools warning */}
      {failedTools.map((t) => {
        const desc = describeToolCall(t, peopleById);
        return (
          <div
            key={t.callId}
            className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-rose-800 text-xs"
          >
            Unable to run {desc.label}: {t.error?.message ?? "archive error"}
          </div>
        );
      })}

      {/* Full-width bespoke expandable Heritage Table */}
      {heritageResults.map((h) => (
        <div
          key={`heritage-${h.breakdown.subjectLabel}`}
          className="w-full border-ink/10 border-y py-4"
        >
          <div className="mb-3 flex items-baseline justify-between gap-2">
            <h3 className="font-serif text-ink text-lg">
              {h.breakdown.subjectLabel}
            </h3>
            <span className="text-[11px] text-ink-subtle">
              Click a row to expand
            </span>
          </div>
          <HeritageTable
            breakdown={h.breakdown}
            onSelectPerson={onSelectPerson}
            compact
          />
        </div>
      ))}

      {/* Full-width bespoke expandable Kinship Path */}
      {kinshipResults.map((k) => (
        <KinshipAccordion
          key={`kinship-${k.from.id}-${k.target.id}`}
          data={k}
          peopleById={peopleById}
          onSelectPerson={onSelectPerson}
        />
      ))}

      {/* Full-width concise Archive Summary strip */}
      {summaryResults.map((s, idx) => (
        <div
          key={`summary-${idx}-${s.totals.people}`}
          className="grid w-full grid-cols-2 gap-4 border-ink/10 border-y py-3.5 sm:grid-cols-4"
        >
          <div>
            <div className="text-[11px] text-ink-muted">People</div>
            <div className="mt-0.5 font-serif text-ink text-xl tabular-nums">
              {s.totals.people}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-ink-muted">Confirmed</div>
            <div className="mt-0.5 font-serif text-ink text-xl tabular-nums">
              {s.totals.confirmedPeople}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-ink-muted">Documents</div>
            <div className="mt-0.5 font-serif text-ink text-xl tabular-nums">
              {s.totals.artifacts}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-ink-muted">Sources</div>
            <div className="mt-0.5 font-serif text-ink text-xl tabular-nums">
              {s.totals.sources}
            </div>
          </div>
        </div>
      ))}

      {/* Rich formatted answer with inline clickable Person Pills & Document Pills */}
      {finalText && (
        <ArchivalMarkdown
          text={finalText}
          peopleById={peopleById}
          personIdByName={personIdByName}
          onSelectPerson={onSelectPerson}
          onOpenArtifactById={onOpenArtifactById}
        />
      )}

      {/* Full-width expandable documents accordion */}
      {docsList.length > 0 && finalText && (
        <div className="w-full border-ink/8 border-t pt-2.5">
          <button
            type="button"
            onClick={() => setDocsOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 font-medium text-ink-muted text-xs transition-colors hover:text-ink"
          >
            <ChevronRight
              className={`size-3.5 transition-transform ${docsOpen ? "rotate-90" : ""}`}
            />
            <FileText className="size-3.5" />
            <span>Referenced documents ({docsList.length})</span>
          </button>
          {docsOpen && (
            <div className="mt-2.5 divide-y divide-ink/8 border-ink/8 border-t">
              {docsList.map((art) => (
                <button
                  key={art.id}
                  type="button"
                  onClick={() => onOpenArtifactById(art.id)}
                  className="flex w-full items-center gap-3 py-2.5 text-left transition-colors hover:bg-parchment-200/40"
                >
                  <div className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-parchment-200 text-ink-muted">
                    {art.blobUrl ? (
                      <img
                        src={art.blobUrl}
                        alt={art.title}
                        loading="lazy"
                        decoding="async"
                        className="size-full object-cover"
                      />
                    ) : (
                      <FileText className="size-4" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-serif text-ink text-sm">
                      {art.title}
                    </div>
                    <div className="truncate text-[11px] text-ink-muted">
                      {[art.year, formatShortPlace(art.place)]
                        .filter(Boolean)
                        .join(" · ")}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function KinshipAccordion({
  data,
  peopleById,
  onSelectPerson,
}: {
  data: KinshipOutput;
  peopleById: Map<string, Person>;
  onSelectPerson: (personId: string) => void;
}) {
  const [showAllPaths, setShowAllPaths] = useState(false);
  const visiblePaths = showAllPaths ? data.paths : data.paths.slice(0, 1);

  return (
    <div className="w-full border-ink/10 border-y py-3.5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div className="flex items-center gap-2">
          <GitBranch className="size-4 text-ink-muted" />
          <span className="font-serif text-base text-ink">
            {data.primaryLabel}
          </span>
          {data.hasPedigreeCollapse && (
            <span className="text-ink-muted text-xs">
              · {data.pathCount} paths
            </span>
          )}
        </div>
        {data.paths.length > 1 && (
          <button
            type="button"
            onClick={() => setShowAllPaths((v) => !v)}
            className="inline-flex items-center gap-1 font-medium text-ink-muted text-xs hover:text-ink"
          >
            <ChevronRight
              className={`size-3 transition-transform ${showAllPaths ? "rotate-90" : ""}`}
            />
            {showAllPaths
              ? "Hide alternate paths"
              : `Show all ${data.paths.length} paths`}
          </button>
        )}
      </div>

      <div className="mt-2.5 space-y-2">
        {visiblePaths.map((p, idx) => (
          <div
            key={`${p.label}-${idx}`}
            className="flex flex-wrap items-center gap-x-1 gap-y-1.5 text-xs"
          >
            {data.paths.length > 1 && (
              <span className="mr-1 font-mono text-[10px] text-ink-subtle">
                #{idx + 1}
              </span>
            )}
            {p.nodes.map((node, nodeIdx) => (
              <Fragment key={`${idx}-${node.id}-${nodeIdx}`}>
                <InlinePersonPill
                  personId={node.id}
                  label={node.name}
                  person={peopleById.get(node.id)}
                  onSelectPerson={onSelectPerson}
                />
                {nodeIdx < p.nodes.length - 1 && (
                  <span className="text-ink-subtle">→</span>
                )}
              </Fragment>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
