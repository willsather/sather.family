"use client";

import { FileText } from "lucide-react";
import { Fragment } from "react";

import {
  type BlockNode,
  type InlineNode,
  parseChatBlocks,
} from "@/lib/chat-markdown";
import { formatDisplayName, formatLifespan } from "@/lib/genealogy";
import type { Person } from "@/lib/types";

function resolvePerson(
  personId: string,
  label: string,
  peopleById: Map<string, Person>,
  personIdByName: Map<string, string>,
): Person | undefined {
  const direct = peopleById.get(personId);
  if (direct) return direct;
  const byExactName = personIdByName.get(label.trim().toLowerCase());
  if (byExactName) return peopleById.get(byExactName);
  const stripped = label
    .replace(/\s*\([^)]*\)\s*/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
  const byStripped = personIdByName.get(stripped);
  if (byStripped) return peopleById.get(byStripped);
  return undefined;
}

export function InlinePersonPill({
  personId,
  label,
  person,
  onSelectPerson,
}: {
  personId: string;
  label: string;
  person?: Person;
  onSelectPerson: (personId: string) => void;
}) {
  const targetId = person?.id ?? personId;
  const displayName = person ? formatDisplayName(person) : label;
  const lifespan = person ? formatLifespan(person) : "";

  return (
    <button
      type="button"
      onClick={() => onSelectPerson(targetId)}
      className="mx-0.5 inline-flex items-baseline gap-1.5 rounded-full border border-ink/12 bg-parchment-50 px-2.5 py-0.5 align-baseline not-italic leading-snug transition-colors hover:border-ink/35 hover:bg-white"
    >
      <span className="font-normal font-serif text-[13.5px] text-ink">
        {displayName}
      </span>
      {lifespan && (
        <span className="font-sans text-[11px] text-ink-muted tabular-nums">
          {lifespan}
        </span>
      )}
    </button>
  );
}

export function InlineArtifactPill({
  artifactId,
  label,
  onOpenArtifactById,
}: {
  artifactId: string;
  label: string;
  onOpenArtifactById: (artifactId: string) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onOpenArtifactById(artifactId)}
      className="mx-0.5 inline-flex items-center gap-1 rounded-full border border-ink/12 bg-parchment-50 px-2.5 py-0.5 align-baseline font-medium text-[12px] text-ink not-italic leading-snug transition-colors hover:border-ink/35 hover:bg-white"
    >
      <FileText className="size-3 shrink-0 text-ink-muted" />
      <span>{label}</span>
    </button>
  );
}

function inlineKey(node: InlineNode, pos: number): string {
  switch (node.type) {
    case "text":
      return `t-${node.text.slice(0, 14)}-${pos}`;
    case "person":
      return `p-${node.personId}-${pos}`;
    case "artifact":
      return `a-${node.artifactId}-${pos}`;
    case "link":
      return `l-${node.href}-${pos}`;
    case "code":
      return `c-${node.text.slice(0, 14)}-${pos}`;
    case "bold":
      return `b-${node.children.length}-${pos}`;
    case "italic":
      return `i-${node.children.length}-${pos}`;
  }
}

function blockKey(block: BlockNode, pos: number): string {
  if (block.type === "hr") return `hr-${block.type}-${pos}`;
  if (block.type === "heading")
    return `h-${block.level}-${block.children.length}-${pos}`;
  if (block.type === "p") return `p-${block.children.length}-${pos}`;
  return `${block.type}-${block.items.length}-${pos}`;
}

export function ArchivalMarkdown({
  text,
  peopleById,
  personIdByName,
  onSelectPerson,
  onOpenArtifactById,
}: {
  text: string;
  peopleById: Map<string, Person>;
  personIdByName: Map<string, string>;
  onSelectPerson: (personId: string) => void;
  onOpenArtifactById: (artifactId: string) => void;
}) {
  const blocks: BlockNode[] = parseChatBlocks(text);

  return (
    <div className="space-y-3.5 text-ink/90 text-sm leading-relaxed">
      {blocks.map((block, bIdx) => {
        const key = blockKey(block, bIdx);
        if (block.type === "hr") {
          return (
            <hr key={key} className="my-4 border-0 border-ink/10 border-t" />
          );
        }

        if (block.type === "heading") {
          return (
            <h3
              key={key}
              className="pt-2 font-serif text-base text-ink tracking-tight sm:text-lg"
            >
              <RenderInlineNodes
                nodes={block.children}
                peopleById={peopleById}
                personIdByName={personIdByName}
                onSelectPerson={onSelectPerson}
                onOpenArtifactById={onOpenArtifactById}
              />
            </h3>
          );
        }

        if (block.type === "ul") {
          return (
            <ul key={key} className="space-y-2.5 pl-4">
              {block.items.map((nodes, lIdx) => (
                <li
                  key={`${key}-li-${nodes.length}-${lIdx}`}
                  className="list-disc leading-7 marker:text-ink-subtle"
                >
                  <RenderInlineNodes
                    nodes={nodes}
                    peopleById={peopleById}
                    personIdByName={personIdByName}
                    onSelectPerson={onSelectPerson}
                    onOpenArtifactById={onOpenArtifactById}
                  />
                </li>
              ))}
            </ul>
          );
        }

        if (block.type === "ol") {
          return (
            <ol key={key} className="space-y-3 border-ink/8 border-l pl-4">
              {block.items.map((nodes, lIdx) => (
                <li
                  key={`${key}-oli-${nodes.length}-${lIdx}`}
                  className="leading-7"
                >
                  <RenderInlineNodes
                    nodes={nodes}
                    peopleById={peopleById}
                    personIdByName={personIdByName}
                    onSelectPerson={onSelectPerson}
                    onOpenArtifactById={onOpenArtifactById}
                  />
                </li>
              ))}
            </ol>
          );
        }

        return (
          <p key={key} className="leading-7">
            <RenderInlineNodes
              nodes={block.children}
              peopleById={peopleById}
              personIdByName={personIdByName}
              onSelectPerson={onSelectPerson}
              onOpenArtifactById={onOpenArtifactById}
            />
          </p>
        );
      })}
    </div>
  );
}

function RenderInlineNodes({
  nodes,
  peopleById,
  personIdByName,
  onSelectPerson,
  onOpenArtifactById,
}: {
  nodes: InlineNode[];
  peopleById: Map<string, Person>;
  personIdByName: Map<string, string>;
  onSelectPerson: (personId: string) => void;
  onOpenArtifactById: (artifactId: string) => void;
}) {
  return (
    <>
      {nodes.map((node, idx) => {
        const key = inlineKey(node, idx);
        if (node.type === "text") {
          return <Fragment key={key}>{node.text}</Fragment>;
        }

        if (node.type === "person") {
          const person = resolvePerson(
            node.personId,
            node.label,
            peopleById,
            personIdByName,
          );
          return (
            <InlinePersonPill
              key={key}
              personId={node.personId}
              label={node.label}
              person={person}
              onSelectPerson={onSelectPerson}
            />
          );
        }

        if (node.type === "artifact") {
          return (
            <InlineArtifactPill
              key={key}
              artifactId={node.artifactId}
              label={node.label}
              onOpenArtifactById={onOpenArtifactById}
            />
          );
        }

        if (node.type === "link") {
          return (
            <a
              key={key}
              href={node.href}
              target="_blank"
              rel="noreferrer"
              className="underline decoration-ink/30 underline-offset-2 hover:decoration-ink"
            >
              {node.label}
            </a>
          );
        }

        if (node.type === "code") {
          return (
            <code
              key={key}
              className="rounded bg-parchment-200 px-1 py-0.5 font-mono text-[12px] text-ink"
            >
              {node.text}
            </code>
          );
        }

        if (node.type === "bold") {
          if (node.children.length === 1 && node.children[0]?.type === "text") {
            const inner = node.children[0].text;
            const matchedId = personIdByName.get(inner.trim().toLowerCase());
            if (matchedId) {
              return (
                <InlinePersonPill
                  key={key}
                  personId={matchedId}
                  label={inner}
                  person={peopleById.get(matchedId)}
                  onSelectPerson={onSelectPerson}
                />
              );
            }
          }
          return (
            <strong key={key} className="font-semibold text-ink">
              <RenderInlineNodes
                nodes={node.children}
                peopleById={peopleById}
                personIdByName={personIdByName}
                onSelectPerson={onSelectPerson}
                onOpenArtifactById={onOpenArtifactById}
              />
            </strong>
          );
        }

        return (
          <em key={key} className="italic">
            <RenderInlineNodes
              nodes={node.children}
              peopleById={peopleById}
              personIdByName={personIdByName}
              onSelectPerson={onSelectPerson}
              onOpenArtifactById={onOpenArtifactById}
            />
          </em>
        );
      })}
    </>
  );
}
