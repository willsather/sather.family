export type InlineNode =
  | { type: "text"; text: string }
  | { type: "bold"; children: InlineNode[] }
  | { type: "italic"; children: InlineNode[] }
  | { type: "code"; text: string }
  | { type: "person"; personId: string; label: string }
  | { type: "artifact"; artifactId: string; label: string }
  | { type: "link"; href: string; label: string };

export type BlockNode =
  | { type: "heading"; level: number; children: InlineNode[] }
  | { type: "hr" }
  | { type: "ul"; items: InlineNode[][] }
  | { type: "ol"; items: InlineNode[][] }
  | { type: "p"; children: InlineNode[] };

function stripSimpleFormatting(s: string): string {
  return s
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .trim();
}

/**
 * Find the matching closing delimiter at the same nesting level, skipping escaped chars.
 */
function findClosing(src: string, start: number, delim: string): number {
  let i = start;
  while (i <= src.length - delim.length) {
    if (src[i] === "\\") {
      i += 2;
      continue;
    }
    if (src.startsWith(delim, i)) {
      return i;
    }
    i += 1;
  }
  return -1;
}

/**
 * Parse a markdown link starting at `[` index. Handles parentheses inside the label
 * like `[Ingeborg (Mahlum) Garden](#person/ingeborg-mahlum-garden)`.
 */
function tryParseLink(
  src: string,
  start: number,
): { node: InlineNode; nextIndex: number } | null {
  if (src[start] !== "[") return null;
  // Find matching `]`
  let depth = 0;
  let closeBracket = -1;
  for (let i = start; i < src.length; i++) {
    if (src[i] === "\\") {
      i += 1;
      continue;
    }
    if (src[i] === "[") depth += 1;
    else if (src[i] === "]") {
      depth -= 1;
      if (depth === 0) {
        closeBracket = i;
        break;
      }
    }
  }
  if (closeBracket === -1 || src[closeBracket + 1] !== "(") return null;

  // Find matching `)`
  let pDepth = 0;
  let closeParen = -1;
  for (let i = closeBracket + 1; i < src.length; i++) {
    if (src[i] === "\\") {
      i += 1;
      continue;
    }
    if (src[i] === "(") pDepth += 1;
    else if (src[i] === ")") {
      pDepth -= 1;
      if (pDepth === 0) {
        closeParen = i;
        break;
      }
    }
  }
  if (closeParen === -1) return null;

  const rawLabel = src.slice(start + 1, closeBracket);
  const label = stripSimpleFormatting(rawLabel);
  const href = src.slice(closeBracket + 2, closeParen).trim();
  const nextIndex = closeParen + 1;

  if (href.startsWith("#person/") || href.startsWith("person:")) {
    const personId = href.replace(/^(#person\/|person:)/, "").trim();
    return {
      node: { type: "person", personId, label },
      nextIndex,
    };
  }
  if (href.startsWith("#artifact/") || href.startsWith("artifact:")) {
    const artifactId = href.replace(/^(#artifact\/|artifact:)/, "").trim();
    return {
      node: { type: "artifact", artifactId, label },
      nextIndex,
    };
  }

  return {
    node: { type: "link", href, label },
    nextIndex,
  };
}

/**
 * Recursive inline Markdown parser that cleanly handles links inside bold/italic,
 * parentheses inside names, and nested formatting without ever leaking raw `[...](#person/...)`.
 */
export function parseChatInline(src: string, depth = 0): InlineNode[] {
  if (!src) return [];
  if (depth > 8) return [{ type: "text", text: src }];

  const nodes: InlineNode[] = [];
  let buf = "";
  let i = 0;

  const flush = () => {
    if (buf.length > 0) {
      nodes.push({ type: "text", text: buf });
      buf = "";
    }
  };

  while (i < src.length) {
    const ch = src[i];

    // Escaped char
    if (ch === "\\" && i + 1 < src.length) {
      buf += src[i + 1];
      i += 2;
      continue;
    }

    // Inline code `...`
    if (ch === "`") {
      const end = findClosing(src, i + 1, "`");
      if (end !== -1) {
        flush();
        nodes.push({ type: "code", text: src.slice(i + 1, end) });
        i = end + 1;
        continue;
      }
    }

    // Markdown link [label](href)
    if (ch === "[") {
      const parsed = tryParseLink(src, i);
      if (parsed) {
        flush();
        nodes.push(parsed.node);
        i = parsed.nextIndex;
        continue;
      }
    }

    // Bold **...**
    if (ch === "*" && src[i + 1] === "*") {
      const end = findClosing(src, i + 2, "**");
      if (end !== -1 && end > i + 2) {
        flush();
        const inner = src.slice(i + 2, end);
        const children = parseChatInline(inner, depth + 1);
        // If the bold span wraps ONLY a single person/artifact pill, unwrap it cleanly
        if (
          children.length === 1 &&
          (children[0]?.type === "person" || children[0]?.type === "artifact")
        ) {
          nodes.push(children[0]);
        } else {
          nodes.push({ type: "bold", children });
        }
        i = end + 2;
        continue;
      }
    }

    // Italic *...* (must not be a lone `* ` bullet or `**`)
    if (ch === "*" && src[i + 1] !== "*" && src[i + 1] !== " ") {
      const end = findClosing(src, i + 1, "*");
      if (end !== -1 && end > i + 1) {
        flush();
        const inner = src.slice(i + 1, end);
        nodes.push({
          type: "italic",
          children: parseChatInline(inner, depth + 1),
        });
        i = end + 1;
        continue;
      }
    }

    buf += ch;
    i += 1;
  }

  flush();
  return trimRedundantLifespans(nodes);
}

/**
 * When a Person Pill is immediately followed by a redundant lifespan like ` (1837–1915)`
 * or ` (Born 1949)`, trim the parenthetical dates because the pill already renders them cleanly.
 */
function trimRedundantLifespans(nodes: InlineNode[]): InlineNode[] {
  const out: InlineNode[] = [];
  for (let i = 0; i < nodes.length; i++) {
    const curr = nodes[i];
    if (!curr) continue;
    const prev = out[out.length - 1];
    if (prev?.type === "person" && curr.type === "text") {
      const trimmed = curr.text.replace(
        /^\s*\((?:(?:b\.|born|c\.|ca\.|d\.)\s*)?\d{4}(?:\s*[–—-]\s*(?:\d{4}|\?|present|living))?\)/i,
        "",
      );
      if (trimmed.length > 0) {
        out.push({ type: "text", text: trimmed });
      }
      continue;
    }
    if (curr.type === "bold") {
      out.push({
        type: "bold",
        children: trimRedundantLifespans(curr.children),
      });
    } else if (curr.type === "italic") {
      out.push({
        type: "italic",
        children: trimRedundantLifespans(curr.children),
      });
    } else {
      out.push(curr);
    }
  }
  return out;
}

export function parseChatBlocks(raw: string): BlockNode[] {
  const lines = raw.replace(/\r\n/g, "\n").split("\n");
  const blocks: BlockNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i]?.trim() ?? "";
    if (!line) {
      i += 1;
      continue;
    }

    // Heading (#, ##, ###, ####)
    const headingMatch = line.match(/^(#{1,4})\s+(.+)$/);
    if (headingMatch) {
      blocks.push({
        type: "heading",
        level: headingMatch[1].length,
        children: parseChatInline(headingMatch[2].trim()),
      });
      i += 1;
      continue;
    }

    // Horizontal rule
    if (/^[-*_]{3,}$/.test(line)) {
      blocks.push({ type: "hr" });
      i += 1;
      continue;
    }

    // Unordered list
    if (/^[-*•]\s+/.test(line)) {
      const items: InlineNode[][] = [];
      while (i < lines.length) {
        const curr = lines[i]?.trim() ?? "";
        if (/^[-*•]\s+/.test(curr)) {
          items.push(parseChatInline(curr.replace(/^[-*•]\s+/, "")));
          i += 1;
        } else if (
          curr &&
          !/^(#{1,4}\s|\d+[.)]\s|[-*_]{3,}$)/.test(curr) &&
          items.length > 0
        ) {
          const prevText = lines[i - 1]?.trim() ?? "";
          if (prevText) {
            // Re-parse combined wrapped bullet line cleanly
            const prevIdx = items.length - 1;
            const prevNodes = items[prevIdx] ?? [];
            items[prevIdx] = [
              ...prevNodes,
              { type: "text", text: " " },
              ...parseChatInline(curr),
            ];
          }
          i += 1;
        } else {
          break;
        }
      }
      blocks.push({ type: "ul", items });
      continue;
    }

    // Ordered list
    if (/^\d+[.)]\s+/.test(line)) {
      const items: InlineNode[][] = [];
      while (i < lines.length) {
        const curr = lines[i]?.trim() ?? "";
        if (/^\d+[.)]\s+/.test(curr)) {
          items.push(parseChatInline(curr.replace(/^\d+[.)]\s+/, "")));
          i += 1;
        } else if (
          curr &&
          !/^(#{1,4}\s|[-*•]\s|[-*_]{3,}$)/.test(curr) &&
          items.length > 0
        ) {
          const prevIdx = items.length - 1;
          const prevNodes = items[prevIdx] ?? [];
          items[prevIdx] = [
            ...prevNodes,
            { type: "text", text: " " },
            ...parseChatInline(curr),
          ];
          i += 1;
        } else {
          break;
        }
      }
      blocks.push({ type: "ol", items });
      continue;
    }

    // Paragraph
    const para: string[] = [];
    while (i < lines.length) {
      const curr = lines[i]?.trim() ?? "";
      if (!curr || /^(#{1,4}\s|[-*•]\s|\d+[.)]\s|[-*_]{3,}$)/.test(curr)) {
        break;
      }
      para.push(curr);
      i += 1;
    }
    if (para.length > 0) {
      blocks.push({ type: "p", children: parseChatInline(para.join(" ")) });
    }
  }

  return blocks;
}
