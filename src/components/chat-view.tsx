"use client";

import type { ClientSessionState, SessionStreamEvent } from "eve/client";
import { activeTurn } from "eve/events";
import { type EveMessagePart, useEveAgent } from "eve/react";
import {
  ArrowRight,
  BookOpen,
  FileText,
  GitBranch,
  Loader2,
  MapPin,
  RotateCcw,
  Send,
  Sparkles,
  Square,
  Users,
} from "lucide-react";
import {
  type FormEvent,
  Fragment,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import type { ArchiveIndex, VerificationTier } from "@/lib/genealogy";
import { formatHeritagePercent, type HeritageBreakdown } from "@/lib/heritage";
import type { Artifact, FamilyArchive } from "@/lib/types";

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
  birthYear: number | null;
  deathYear: number | null;
  birthPlace: string | null;
  birthCountry: string | null;
  occupation: string | null;
  avatarUrl: string | null;
  familySide: string;
  verificationTier: VerificationTier;
  verificationLabel: "Confirmed" | "Likely" | "Unresolved";
}

interface ArtifactCardOutput {
  id: string;
  title: string;
  artifactType: string;
  year: number | null;
  dateText: string | null;
  place: string | null;
  repository: string | null;
  blobUrl: string | null;
  sourceUrl: string | null;
  description: string | null;
  linkedPeople: Array<{ id: string; name: string }>;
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

interface PeopleOutput {
  cardType: "people";
  totalMatches: number;
  people: PersonCardOutput[];
}

interface PersonDetailOutput {
  found: true;
  cardType: "person_detail";
  person: PersonCardOutput;
  parents: PersonCardOutput[];
  spouses: Array<{
    person: PersonCardOutput;
    status: string;
    marriageDate: string | null;
    marriagePlace: string | null;
  }>;
  artifacts: ArtifactCardOutput[];
}

interface ArtifactsOutput {
  cardType: "artifacts";
  totalMatches: number;
  artifacts: ArtifactCardOutput[];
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

const STORAGE_KEY = "sather-family-archive-chat-v1";

const STARTER_QUESTIONS: ReadonlyArray<{
  label: string;
  prompt: string;
  tag: string;
}> = [
  {
    tag: "Heritage",
    label: "Will & Allison's combined heritage",
    prompt:
      "What is Will and Allison's combined pedigree heritage breakdown, and which historical regions do their immigrant ancestors come from?",
  },
  {
    tag: "Kinship",
    label: "Will's paths to Richard Sparks",
    prompt:
      "How is Will Sather related to Richard Sparks? Show all family paths.",
  },
  {
    tag: "Ancestors",
    label: "Norwegian immigrants from Hedmark & Telemark",
    prompt:
      "Show me the documented Norwegian immigrant ancestors from Hedmark and Telemark.",
  },
  {
    tag: "Documents",
    label: "Land patents, manifests & draft cards",
    prompt:
      "Find historical documents in the archive like BLM land patents, ship manifests, or draft cards.",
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
  onSelectPerson,
  onSelectArtifact,
}: ChatViewProps) {
  const [saved] = useState<SavedChat>(() => loadSavedChat());
  const [draft, setDraft] = useState("");
  const scrollEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const artifactsById = useMemo(
    () => new Map(archive.artifacts.map((a) => [a.id, a])),
    [archive.artifacts],
  );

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

  const handleOpenArtifact = useCallback(
    (card: ArtifactCardOutput) => {
      const full = artifactsById.get(card.id);
      if (full) {
        onSelectArtifact(full);
      }
    },
    [artifactsById, onSelectArtifact],
  );

  return (
    <div className="flex h-full w-full flex-col bg-parchment-100">
      {/* Scrollable conversation stream */}
      <div className="flex-1 overflow-y-auto overscroll-contain px-4 pt-16 pb-6 sm:px-6 sm:pt-20">
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-5">
          {/* Header strip */}
          <div className="flex items-start justify-between gap-3 border-ink/8 border-b pb-4">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full border border-ink/10 bg-white px-2.5 py-0.5 font-medium text-[10px] text-ink-muted uppercase tracking-wider">
                <Sparkles className="size-3 text-ink-muted" />
                Grounded Archive Assistant
              </div>
              <h1 className="mt-2 font-serif text-2xl text-ink sm:text-3xl">
                Ask the Sather Family Archive
              </h1>
              <p className="mt-1 text-ink-muted text-xs leading-relaxed sm:text-sm">
                Every answer queries {archive.people.length} documented people,{" "}
                {archive.artifacts.length} artifacts, and{" "}
                {archive.sources.length} primary sources—citing verification
                status honestly.
              </p>
            </div>
            {agent.messages.length > 0 && (
              <button
                type="button"
                onClick={handleNewChat}
                className="archival-pill inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 font-medium text-ink-muted text-xs transition-colors hover:bg-white hover:text-ink"
              >
                <RotateCcw className="size-3" />
                <span className="hidden sm:inline">New chat</span>
              </button>
            )}
          </div>

          {/* Empty state with starter question chips */}
          {agent.messages.length === 0 && (
            <div className="space-y-3 py-2">
              <p className="font-medium text-[11px] text-ink-subtle uppercase tracking-wider">
                Try asking
              </p>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {STARTER_QUESTIONS.map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    disabled={isResuming}
                    onClick={() => void submitPrompt(item.prompt)}
                    className="group flex flex-col justify-between gap-2 rounded-2xl border border-ink/10 bg-white p-4 text-left shadow-sm transition-all hover:border-ink/30 hover:bg-parchment-50 disabled:opacity-50"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full bg-parchment-200 px-2 py-0.5 font-medium text-[10px] text-ink-muted">
                        {item.tag}
                      </span>
                      <ArrowRight className="size-3.5 text-ink-subtle transition-transform group-hover:translate-x-0.5 group-hover:text-ink" />
                    </div>
                    <span className="font-serif text-base text-ink leading-snug">
                      {item.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Conversation messages */}
          <div className="space-y-4">
            {agent.messages.map((message) => {
              const isUser = message.role === "user";
              if (isUser) {
                const userText = message.parts
                  .filter((p) => p.type === "text")
                  .map((p) => p.text)
                  .join("\n");
                return (
                  <div key={message.id} className="flex justify-end">
                    <div className="max-w-[85%] rounded-2xl rounded-br-sm border border-ink/10 bg-parchment-200/90 px-4 py-2.5 text-ink text-sm leading-relaxed sm:max-w-[75%]">
                      {userText}
                    </div>
                  </div>
                );
              }

              return (
                <article
                  key={message.id}
                  className="rounded-3xl border border-ink/8 bg-white p-4 shadow-sm sm:p-5"
                >
                  <div className="mb-2 flex items-center gap-2 text-[11px] text-ink-subtle">
                    <span className="font-serif text-ink text-xs italic">
                      Archivist
                    </span>
                    <span>·</span>
                    <span>Grounded in primary records</span>
                  </div>

                  <div className="space-y-3.5">
                    {message.parts.map((part, idx) => (
                      <MessagePartView
                        key={partKey(part, idx)}
                        part={part}
                        onSelectPerson={onSelectPerson}
                        onOpenArtifact={handleOpenArtifact}
                      />
                    ))}
                  </div>
                </article>
              );
            })}

            {/* Streaming indicator */}
            {isBusy && (
              <div className="inline-flex items-center gap-2 rounded-full border border-ink/10 bg-white px-3.5 py-1.5 text-ink-muted text-xs shadow-sm">
                <Loader2 className="size-3.5 animate-spin text-ink" />
                <span>Consulting the family archive…</span>
              </div>
            )}

            {/* Error banner */}
            {agent.error && (
              <div
                role="alert"
                className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-rose-900 text-xs leading-relaxed"
              >
                <strong className="font-semibold">
                  Could not reach the archive assistant:
                </strong>{" "}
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
            placeholder="Ask about an ancestor, heritage %, kinship path, or document…"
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

function partKey(part: EveMessagePart, idx: number): string {
  if (part.type === "tool") return `tool-${part.callId}`;
  if ("id" in part && typeof part.id === "string" && part.id.length > 0) {
    return `${part.type}-${part.id}`;
  }
  return `${part.type}-${idx}`;
}

function MessagePartView({
  part,
  onSelectPerson,
  onOpenArtifact,
}: {
  part: EveMessagePart;
  onSelectPerson: (personId: string) => void;
  onOpenArtifact: (artifact: ArtifactCardOutput) => void;
}) {
  if (part.type === "text") {
    if (!part.text.trim()) return null;
    return <ArchivalMarkdown text={part.text} />;
  }

  if (part.type === "tool") {
    // Hide internal skill loads once completed to keep the transcript crisp
    if (part.kind === "skill") {
      if (part.state === "running" || part.state === "requested") {
        return (
          <div className="inline-flex items-center gap-1.5 rounded-full bg-parchment-100 px-2.5 py-1 text-[11px] text-ink-muted">
            <Loader2 className="size-3 animate-spin" />
            <span>Applying archival guide…</span>
          </div>
        );
      }
      return null;
    }

    if (
      part.state === "streaming" ||
      part.state === "requested" ||
      part.state === "running"
    ) {
      return (
        <div className="inline-flex items-center gap-2 rounded-full border border-ink/10 bg-parchment-100 px-3 py-1 text-ink-muted text-xs">
          <Loader2 className="size-3 animate-spin text-ink" />
          <span>{part.label || part.name}…</span>
        </div>
      );
    }

    if (part.state === "failed") {
      return (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-rose-800 text-xs">
          Tool error ({part.name}):{" "}
          {part.error?.message ?? "Unable to read archive"}
        </div>
      );
    }

    if (
      part.state === "completed" &&
      part.output &&
      typeof part.output === "object"
    ) {
      return (
        <ToolOutputCard
          output={part.output as Record<string, unknown>}
          onSelectPerson={onSelectPerson}
          onOpenArtifact={onOpenArtifact}
        />
      );
    }
  }

  return null;
}

function ToolOutputCard({
  output,
  onSelectPerson,
  onOpenArtifact,
}: {
  output: Record<string, unknown>;
  onSelectPerson: (personId: string) => void;
  onOpenArtifact: (artifact: ArtifactCardOutput) => void;
}) {
  const cardType = output.cardType;

  if (cardType === "people") {
    const data = output as unknown as PeopleOutput;
    if (!Array.isArray(data.people) || data.people.length === 0) return null;
    return (
      <div className="space-y-2">
        <div className="flex items-center justify-between text-[11px] text-ink-subtle">
          <span className="font-medium uppercase tracking-wider">
            Archive People
          </span>
          <span className="tabular-nums">
            Showing {data.people.length} of {data.totalMatches}
          </span>
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {data.people.map((person) => (
            <PersonCardItem
              key={person.id}
              person={person}
              onSelectPerson={onSelectPerson}
            />
          ))}
        </div>
      </div>
    );
  }

  if (cardType === "person_detail") {
    const data = output as unknown as PersonDetailOutput;
    if (!data.person) return null;
    return (
      <div className="space-y-2.5">
        <PersonCardItem
          person={data.person}
          onSelectPerson={onSelectPerson}
          featured
        />
        {data.artifacts && data.artifacts.length > 0 && (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {data.artifacts.slice(0, 4).map((art) => (
              <ArtifactCardItem
                key={art.id}
                artifact={art}
                onOpenArtifact={onOpenArtifact}
              />
            ))}
          </div>
        )}
      </div>
    );
  }

  if (cardType === "artifacts") {
    const data = output as unknown as ArtifactsOutput;
    if (!Array.isArray(data.artifacts) || data.artifacts.length === 0) {
      return null;
    }
    return (
      <div className="space-y-2">
        <div className="flex items-center justify-between text-[11px] text-ink-subtle">
          <span className="font-medium uppercase tracking-wider">
            Historical Artifacts &amp; Documents
          </span>
          <span className="tabular-nums">
            Showing {data.artifacts.length} of {data.totalMatches}
          </span>
        </div>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {data.artifacts.map((art) => (
            <ArtifactCardItem
              key={art.id}
              artifact={art}
              onOpenArtifact={onOpenArtifact}
            />
          ))}
        </div>
      </div>
    );
  }

  if (cardType === "heritage") {
    const data = output as unknown as HeritageOutput;
    if (!data.breakdown) return null;
    return (
      <HeritageCardItem
        breakdown={data.breakdown}
        footnote={data.footnote}
        onSelectPerson={onSelectPerson}
      />
    );
  }

  if (cardType === "kinship") {
    const data = output as unknown as KinshipOutput;
    if (!data.from || !data.target) return null;
    return <KinshipCardItem data={data} onSelectPerson={onSelectPerson} />;
  }

  if (cardType === "summary") {
    const data = output as unknown as SummaryOutput;
    if (!data.totals) return null;
    return (
      <div className="grid grid-cols-2 gap-2 rounded-2xl border border-ink/8 bg-parchment-100/70 p-3 sm:grid-cols-4">
        <MiniStat
          icon={<Users className="size-3.5" />}
          label="People"
          value={String(data.totals.people)}
          sub={`${data.totals.confirmedPeople} confirmed`}
        />
        <MiniStat
          icon={<FileText className="size-3.5" />}
          label="Artifacts"
          value={String(data.totals.artifacts)}
          sub={`${data.totals.artifactsWithMedia} scans/photos`}
        />
        <MiniStat
          icon={<BookOpen className="size-3.5" />}
          label="Sources"
          value={String(data.totals.sources)}
          sub="Primary records"
        />
        <MiniStat
          icon={<MapPin className="size-3.5" />}
          label="Earliest"
          value={data.earliestBirthYear ? `c. ${data.earliestBirthYear}` : "—"}
          sub="Documented birth"
        />
      </div>
    );
  }

  return null;
}

function VerificationBadge({
  tier,
  label,
}: {
  tier: VerificationTier;
  label: string;
}) {
  const styles =
    tier === "confirmed"
      ? "border-emerald-200/80 bg-emerald-50 text-emerald-800"
      : tier === "likely"
        ? "border-amber-200/80 bg-amber-50 text-amber-800"
        : "border-rose-200/80 bg-rose-50 text-rose-800";

  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 font-medium text-[10px] ${styles}`}
    >
      {label}
    </span>
  );
}

function initialsFromName(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0) return "?";
  const a = parts[0]?.[0] ?? "";
  const b = parts[parts.length - 1]?.[0] ?? "";
  return `${a}${b}`.toUpperCase();
}

function PersonCardItem({
  person,
  onSelectPerson,
  featured = false,
}: {
  person: PersonCardOutput;
  onSelectPerson: (personId: string) => void;
  featured?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={() => onSelectPerson(person.id)}
      className={`group flex w-full items-center gap-3 rounded-2xl border border-ink/10 bg-parchment-100/70 p-3 text-left transition-all hover:border-ink/30 hover:bg-parchment-50 ${
        featured ? "bg-parchment-100" : ""
      }`}
    >
      <div className="flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-full border border-ink/10 bg-white font-serif text-ink text-sm">
        {person.avatarUrl ? (
          <img
            src={person.avatarUrl}
            alt={person.name}
            className="size-full object-cover"
          />
        ) : (
          <span>{initialsFromName(person.name)}</span>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <span className="truncate font-serif text-base text-ink group-hover:underline">
            {person.name}
          </span>
          <VerificationBadge
            tier={person.verificationTier}
            label={person.verificationLabel}
          />
        </div>
        <div className="mt-0.5 truncate text-[11px] text-ink-muted tabular-nums">
          {person.lifespan}
        </div>
        {person.birthPlace && (
          <div className="mt-0.5 flex items-center gap-1 truncate text-[11px] text-ink-subtle">
            <MapPin className="size-3 shrink-0" />
            <span className="truncate">{person.birthPlace}</span>
          </div>
        )}
      </div>
    </button>
  );
}

function ArtifactCardItem({
  artifact,
  onOpenArtifact,
}: {
  artifact: ArtifactCardOutput;
  onOpenArtifact: (artifact: ArtifactCardOutput) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onOpenArtifact(artifact)}
      className="group flex w-full items-center gap-3 rounded-2xl border border-ink/10 bg-parchment-100/70 p-2.5 text-left transition-all hover:border-ink/30 hover:bg-parchment-50"
    >
      <div className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-ink/10 bg-[#F7F2E4]">
        {artifact.blobUrl ? (
          <img
            src={artifact.blobUrl}
            alt={artifact.title}
            className="size-full object-cover transition-transform group-hover:scale-105"
          />
        ) : (
          <FileText className="size-5 text-ink-subtle" />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <span className="rounded-full bg-white px-2 py-0.5 font-medium text-[10px] text-ink-muted capitalize">
            {artifact.artifactType}
          </span>
          {artifact.year && (
            <span className="font-mono text-[10px] text-ink-subtle tabular-nums">
              {artifact.year}
            </span>
          )}
        </div>
        <div className="mt-1 line-clamp-2 font-serif text-ink text-sm leading-snug group-hover:underline">
          {artifact.title}
        </div>
        {artifact.place && (
          <div className="mt-0.5 truncate text-[11px] text-ink-subtle">
            {artifact.place}
          </div>
        )}
      </div>
    </button>
  );
}

function HeritageCardItem({
  breakdown,
  footnote,
  onSelectPerson,
}: {
  breakdown: HeritageBreakdown;
  footnote: string;
  onSelectPerson: (personId: string) => void;
}) {
  return (
    <div className="rounded-2xl border border-ink/10 bg-parchment-100/70 p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <div className="font-medium text-[10px] text-ink-subtle uppercase tracking-wider">
            Pedigree Heritage Breakdown
          </div>
          <div className="font-serif text-ink text-lg">
            {breakdown.subjectLabel}
          </div>
        </div>
        <span className="rounded-full bg-white px-2.5 py-0.5 font-mono text-[11px] text-ink-muted tabular-nums">
          Paper trail · 100%
        </span>
      </div>

      {/* Stacked color bar */}
      <div className="mt-3 flex h-3 w-full overflow-hidden rounded-full bg-parchment-200">
        {breakdown.entries.map((entry) => (
          <div
            key={entry.code}
            style={{
              width: `${entry.percentage}%`,
              backgroundColor: entry.color,
            }}
            title={`${entry.label}: ${formatHeritagePercent(entry.percentage)}`}
            className="h-full border-white/60 border-r last:border-r-0"
          />
        ))}
      </div>

      {/* Country rows */}
      <div className="mt-3.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
        {breakdown.entries.map((entry) => (
          <div
            key={entry.code}
            className="rounded-xl border border-ink/8 bg-white p-2.5"
          >
            <div className="flex items-baseline justify-between gap-2">
              <div className="flex items-center gap-2">
                <span
                  className="size-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: entry.color }}
                />
                <span className="font-medium text-ink text-xs">
                  {entry.label}
                </span>
              </div>
              <span className="font-medium font-mono text-ink text-xs tabular-nums">
                {formatHeritagePercent(entry.percentage)}
              </span>
            </div>

            {entry.regions.length > 0 && (
              <div className="mt-1.5 flex flex-wrap gap-1">
                {entry.regions.slice(0, 3).map((r) => (
                  <span
                    key={r.region}
                    className="rounded-full bg-parchment-100 px-2 py-0.5 text-[10px] text-ink-muted"
                  >
                    {r.region} ({formatHeritagePercent(r.percentage)})
                  </span>
                ))}
              </div>
            )}

            {entry.ancestors.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1">
                {entry.ancestors.slice(0, 3).map((anc) => (
                  <button
                    key={anc.id}
                    type="button"
                    onClick={() => onSelectPerson(anc.id)}
                    className="inline-flex items-center gap-1 rounded-full border border-ink/10 bg-parchment-50 px-2 py-0.5 font-serif text-[11px] text-ink transition-colors hover:border-ink/35"
                  >
                    <span>{anc.name}</span>
                    <span className="font-mono text-[10px] text-ink-muted">
                      {formatHeritagePercent(anc.percentage)}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      <p className="mt-3 text-[11px] text-ink-muted leading-relaxed">
        {footnote}
      </p>
    </div>
  );
}

function KinshipCardItem({
  data,
  onSelectPerson,
}: {
  data: KinshipOutput;
  onSelectPerson: (personId: string) => void;
}) {
  return (
    <div className="rounded-2xl border border-ink/10 bg-parchment-100/70 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1.5">
          <GitBranch className="size-3.5 text-ink-muted" />
          <span className="font-serif text-base text-ink">
            {data.from.name} → {data.target.name}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="rounded-full bg-white px-2.5 py-0.5 font-medium text-[11px] text-ink shadow-sm">
            {data.primaryLabel}
          </span>
          {data.hasPedigreeCollapse && (
            <span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 font-medium text-[10px] text-amber-800">
              {data.pathCount} paths
            </span>
          )}
        </div>
      </div>

      <div className="mt-3 space-y-2.5">
        {data.paths.slice(0, 3).map((path, pathIdx) => (
          <div
            key={path.nodes.map((n) => n.id).join("-")}
            className="rounded-xl border border-ink/8 bg-white p-3"
          >
            <div className="mb-1.5 font-medium text-[10px] text-ink-subtle uppercase tracking-wider">
              Path {pathIdx + 1} · {path.label}
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {path.nodes.map((node, nodeIdx) => (
                <Fragment key={`${pathIdx}-${node.id}`}>
                  <button
                    type="button"
                    onClick={() => onSelectPerson(node.id)}
                    className="inline-flex items-center gap-1 rounded-full border border-ink/10 bg-parchment-100 px-2.5 py-1 text-left transition-colors hover:border-ink/35 hover:bg-parchment-50"
                  >
                    <span className="font-serif text-ink text-xs">
                      {node.name}
                    </span>
                    {node.birthYear && (
                      <span className="font-mono text-[10px] text-ink-subtle tabular-nums">
                        {node.birthYear}
                      </span>
                    )}
                  </button>
                  {nodeIdx < path.nodes.length - 1 && (
                    <span className="inline-flex items-center gap-0.5 text-[10px] text-ink-subtle">
                      <ArrowRight className="size-3" />
                      {path.steps[nodeIdx] ? (
                        <span className="hidden sm:inline">
                          {path.steps[nodeIdx]}
                        </span>
                      ) : null}
                    </span>
                  )}
                </Fragment>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function MiniStat({
  icon,
  label,
  value,
  sub,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  sub: string;
}) {
  return (
    <div className="rounded-xl bg-white p-2.5">
      <div className="flex items-center justify-between text-ink-subtle">
        <span className="font-medium text-[10px] uppercase">{label}</span>
        {icon}
      </div>
      <div className="mt-1 font-serif text-ink text-lg tabular-nums">
        {value}
      </div>
      <div className="text-[10px] text-ink-muted">{sub}</div>
    </div>
  );
}

// Lightweight, safe archival markdown renderer for concise assistant responses
function ArchivalMarkdown({ text }: { text: string }) {
  const blocks = text
    .trim()
    .split(/\n{2,}/)
    .filter((b) => b.trim().length > 0);

  return (
    <div className="space-y-2.5 text-pretty text-ink/90 text-sm leading-relaxed">
      {blocks.map((block, bIdx) => {
        const lines = block.split("\n").map((l) => l.trimEnd());
        const isBulletList = lines.every((l) => /^\s*[-*•]\s+/.test(l));
        const isOrderedList = lines.every((l) => /^\s*\d+\.\s+/.test(l));

        if (isBulletList) {
          return (
            <ul
              key={`ul-${bIdx}-${block.slice(0, 16)}`}
              className="list-disc space-y-1 pl-5"
            >
              {lines.map((line, lIdx) => (
                <li key={`li-${lIdx}-${line.slice(0, 12)}`}>
                  <InlineFormatted text={line.replace(/^\s*[-*•]\s+/, "")} />
                </li>
              ))}
            </ul>
          );
        }

        if (isOrderedList) {
          return (
            <ol
              key={`ol-${bIdx}-${block.slice(0, 16)}`}
              className="list-decimal space-y-1 pl-5"
            >
              {lines.map((line, lIdx) => (
                <li key={`oli-${lIdx}-${line.slice(0, 12)}`}>
                  <InlineFormatted text={line.replace(/^\s*\d+\.\s+/, "")} />
                </li>
              ))}
            </ol>
          );
        }

        return (
          <p key={`p-${bIdx}-${block.slice(0, 16)}`}>
            <InlineFormatted text={lines.join(" ")} />
          </p>
        );
      })}
    </div>
  );
}

function InlineFormatted({ text }: { text: string }) {
  // Parse **bold**, *italic*, and `code` tokens cleanly
  const tokens = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g);
  return (
    <>
      {tokens.map((token, idx) => {
        const key = `t-${idx}-${token.slice(0, 10)}`;
        if (token.startsWith("**") && token.endsWith("**")) {
          return (
            <strong key={key} className="font-semibold text-ink">
              {token.slice(2, -2)}
            </strong>
          );
        }
        if (token.startsWith("*") && token.endsWith("*")) {
          return (
            <em key={key} className="italic">
              {token.slice(1, -1)}
            </em>
          );
        }
        if (token.startsWith("`") && token.endsWith("`")) {
          return (
            <code
              key={key}
              className="rounded bg-parchment-200 px-1 py-0.5 font-mono text-[12px] text-ink"
            >
              {token.slice(1, -1)}
            </code>
          );
        }
        return <Fragment key={key}>{token}</Fragment>;
      })}
    </>
  );
}
