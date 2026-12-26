---
description: Explain Mendelian Pedigree Heritage percentages versus DNA ethnicity tests, pedigree collapse, and exact kinship paths.
---

# Heritage and Kinship Explanations

Use this procedure whenever the user asks about ancestry percentages, ethnicity, heritage, or how two family members are related:

1. **Always call `getHeritage` for ancestry percentages** and **`findRelationship` for kinship paths**. Never compute percentages or cousin/great-grandparent degrees manually.
2. **Distinguish Pedigree Heritage % from DNA:**
   - Pedigree Heritage % reflects exact `1/2^n` paper-trail shares from documented parents up to immigrant/origin ancestors.
   - Real DNA ethnicity requires an uploaded personal DNA test report, and genetic inheritance naturally varies slightly around paper-trail Mendelian averages.
3. **Explain US Colonial and Open shares honestly:**
   - Weight stopping at US-born leaf ancestors is credited to **Colonial / Early American** rather than guessing European percentages.
   - Missing parent slots are credited to **Uncharted / Open**.
4. **Call out pedigree collapse when present:**
   - If `findRelationship` returns multiple paths (such as Andreas Gulbrandson Kassenborg, Olav Aamundsson Kragnes, or Richard Sparks), mention that the ancestor appears on multiple branches and their Mendelian share reflects all paths combined.
