"use client";

import { Fragment, useMemo } from "react";

import type { ArchiveIndex } from "@/lib/genealogy";
import { formatDisplayName } from "@/lib/genealogy";
import {
  compileStoryMatcher,
  segmentStoryText,
} from "@/lib/story-text-matcher";
import type { Person } from "@/lib/types";

import { PersonPill } from "./person-pill";

interface StoryTextProps {
  story: string;
  currentPerson: Person;
  index: ArchiveIndex;
  onSelectPerson: (personId: string) => void;
  className?: string;
  paragraphClassName?: string;
}

export function StoryText({
  story,
  currentPerson,
  index,
  onSelectPerson,
  className = "space-y-3",
  paragraphClassName = "text-pretty text-ink/90 text-sm leading-relaxed",
}: StoryTextProps) {
  const matcher = useMemo(
    () => compileStoryMatcher(currentPerson, index, story),
    [currentPerson, index, story],
  );

  const paragraphs = useMemo(
    () =>
      story
        .split(/\n\s*\n/)
        .map((p) => p.trim())
        .filter(Boolean),
    [story],
  );

  const mentionedIds = new Set<string>();

  return (
    <div className={className}>
      {paragraphs.map((para, pIdx) => {
        // Support explicit [[personId|Label]] or [[personId]] tokens first, then auto-match names in plain segments
        const tokenRe = /\[\[([a-z0-9-]+)(?:\|([^\]]+))?\]\]/gi;
        const parts: React.ReactNode[] = [];
        let last = 0;
        let m = tokenRe.exec(para);

        const pushAutoMatched = (chunk: string, keyPrefix: string) => {
          const segs = segmentStoryText(chunk, matcher, mentionedIds);
          let offset = 0;
          for (const seg of segs) {
            const segKey = `${keyPrefix}-${offset}`;
            offset += seg.text.length;
            if (seg.type === "pill" && seg.person) {
              parts.push(
                <PersonPill
                  key={`${segKey}-p-${seg.person.id}`}
                  personId={seg.person.id}
                  label={seg.text}
                  person={seg.person}
                  onSelectPerson={onSelectPerson}
                />,
              );
            } else {
              parts.push(<Fragment key={`${segKey}-t`}>{seg.text}</Fragment>);
            }
          }
        };

        while (m !== null) {
          if (m.index > last) {
            pushAutoMatched(para.slice(last, m.index), `p${pIdx}-pre-${last}`);
          }
          const pid = m[1];
          const target = index.byId.get(pid);
          if (target) {
            mentionedIds.add(target.id);
            parts.push(
              <PersonPill
                key={`p${pIdx}-tok-${m.index}-${pid}`}
                personId={target.id}
                label={m[2] ?? formatDisplayName(target)}
                person={target}
                onSelectPerson={onSelectPerson}
              />,
            );
          } else {
            parts.push(m[2] ?? m[0]);
          }
          last = m.index + m[0].length;
          m = tokenRe.exec(para);
        }
        if (last < para.length) {
          pushAutoMatched(para.slice(last), `p${pIdx}-tail-${last}`);
        }

        return (
          <p
            key={`para-${pIdx}-${para.slice(0, 16)}`}
            className={paragraphClassName}
          >
            {parts}
          </p>
        );
      })}
    </div>
  );
}
