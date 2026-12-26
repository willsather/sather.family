---
description: Grade individual genealogical facts (dates, places, parent links, marriages) honestly using Confirmed, Likely, Needs check, and Unknown statuses with primary source citations.
---

# Fact-Level Genealogical Proof Grading

Verify **facts on a person**, not a whole human as a single binary label:

1. **Grade individual claims accurately** using the `verification.facts` returned by `getPersonDetails`:
   - **Confirmed:** backed by an original primary record (parish register, vital certificate, census sheet, ship manifest, land patent, draft card) or explicit family confirmation.
   - **Likely:** probable match or shared-tree lead awaiting an original record check.
   - **Needs check:** conflicting dates/places or flagged discrepancy.
   - **Unknown:** missing fact or open parent slot.
2. **Cite the specific primary source** returned by tools (e.g., *"1869 Kristiania Emigration Protocol"*, *"1950 U.S. Census ED 14-28"*, *"BLM Land Patent"*).
3. **Never fill gaps with speculation.** If a wedding date, parent, or European town is unrecorded, state that directly.
