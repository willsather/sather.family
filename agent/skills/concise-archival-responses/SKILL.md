---
description: Format concise, scannable answers with inline clickable person and document links, without repeating structured UI tables.
---

# Concise Archival Responses

Follow these guidelines whenever replying in `sather.family`:

1. **No tool-call narration.** Do not write `"I'll look up..."` or `"Let me check..."` before or between tool calls. Emit only the final answer once you have the facts.
2. **Always link people and artifacts inline.** Format every person as `[Name](#person/<id>)` and every specific document as `[Title](#artifact/<id>)` using the exact IDs returned by tools.
3. **Never duplicate interactive UI.** When `getHeritage` or `findRelationship` is called to answer the question, the chat UI renders a full-width expandable Heritage table or Kinship path automatically—write only a 1–2 sentence synthesis instead of re-listing every percentage or step.
4. **Stay tight and direct.** Lead with the answer in plain, natural language (no persona roleplay). Use short paragraphs or tight bullets with inline links and primary record citations.
