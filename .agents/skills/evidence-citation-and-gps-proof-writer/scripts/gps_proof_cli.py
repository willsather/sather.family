#!/usr/bin/env python3
# Copyright 2026 Jacob Cuthbertson (@ItsCuthulhu)
# Licensed under the Apache License, Version 2.0 (see LICENSE and NOTICE).
#
# /// script
# requires-python = ">=3.10"
# dependencies = []
# ///
"""Stdlib-only CLI for Genealogical Proof Standard (GPS) evidence analysis,
Evidence Explained layered citation formatting & auditing, GEDCOM 5.5.1/7.0
forensic sanity & privacy inspection, and GPS research log / proof scaffolding.

Subcommands:
  classify-evidence  Evaluate Source x Information x Evidence (3x3 BCG map) & A/B/C/D ceiling
  format-citation    Generate Evidence Explained layered citations + provenance layer audit
  gedcom-inspect     Parse GEDCOM 5.5.1/7.0 and run biological, graph, privacy & citation audits
  research-log       Generate GPS Research Log entries & 5-element Proof Argument scaffolds
"""

from __future__ import annotations

import argparse
import datetime as dt
import json
import os
import re
import sys
from collections import deque
from typing import Any


# =============================================================================
# Constants & Taxonomies
# =============================================================================
PROOF_TIERS = {
    'A': 'A · Direct account',
    'B': 'B · Probable',
    'C': 'C · Possible',
    'D': 'D · Unresolved',
}

SOURCE_META = {
    'original': {
        'label': 'Original',
        'definition': (
            'Material in its first recorded form (or an unaltered digital/microfilm image '
            'of that first recorded form) created at or near the event by the original clerk, '
            'informant, or agency.'
        ),
        'examples': 'Original register entry, unabstracted civil certificate image, probate packet, original deed book.',
        'risk': 'Low transcription risk, though clerical slips, misheard names, or informant bias can still occur.',
    },
    'derivative': {
        'label': 'Derivative',
        'definition': (
            'Material produced by copying, abstracting, indexing, transcribing, translating, '
            'or compiling information from an original or prior derivative record.'
        ),
        'examples': 'Online database index without image, published parish transcript, typed county abstract, OCR extract.',
        'risk': 'Elevated error risk from misread handwriting, skipped lines, column-shifted OCR, or omitted marginalia.',
    },
    'authored': {
        'label': 'Authored',
        'definition': (
            'A synthesized narrative or analytical work in which an author interprets, '
            'combines, or draws conclusions from multiple underlying sources.'
        ),
        'examples': 'Compiled family history, county mugbook biography, online user tree, published genealogical article.',
        'risk': 'Depends entirely on the author’s research quality and citations; uncited assertions are clues only.',
    },
}

INFO_META = {
    'primary': {
        'label': 'Primary',
        'definition': (
            'Information supplied by an informant who had direct, firsthand, eyewitness '
            'or participant knowledge of the specific fact at the time it occurred.'
        ),
        'examples': 'Attending physician/parent on a birth record; bride/groom on their own marriage license; testator naming living children.',
        'risk': 'Generally high reliability for the witnessed fact, though self-interest (e.g., age on draft/marriage records) can introduce bias.',
    },
    'secondary': {
        'label': 'Secondary',
        'definition': (
            'Information supplied by someone who did NOT witness the event firsthand '
            'and learned of it later by hearsay, family tradition, or estimation.'
        ),
        'examples': 'Adult child reporting deceased parent’s birthplace/parents on a death certificate; census age reported by a neighbor; obituary.',
        'risk': 'Prone to memory drift, swapped generations, and guessed birthplaces; must be corroborated by primary records.',
    },
    'indeterminate': {
        'label': 'Indeterminate',
        'definition': (
            'Information whose informant cannot be identified, making it impossible to '
            'verify whether the supplier had firsthand knowledge.'
        ),
        'examples': 'Unattributed census household entry, undated gravestones, unsourced compiled entries, clerk-only register without informant name.',
        'risk': 'Cannot be weighed as primary without external proof of who supplied the data.',
    },
}

EVIDENCE_META = {
    'direct': {
        'label': 'Direct',
        'definition': (
            'Evidence that explicitly states an answer to the specific research question '
            'on its face without requiring inference from other facts.'
        ),
        'examples': 'Birth certificate naming both parents when the question is "Who were X’s parents?"',
        'risk': 'Direct does NOT automatically mean accurate or primary — an authored tree or secondary death cert can still be wrong!',
    },
    'indirect': {
        'label': 'Indirect',
        'definition': (
            'Evidence that does not state the answer directly, but when combined and '
            'correlated with other evidence supports a logical inference.'
        ),
        'examples': 'Same-household census entry (pre-1850/1880), adjacent land patent, shared probate bondsman, matching burial plot.',
        'risk': 'Requires rigorous correlation across independent records and exclusion of alternative hypotheses (e.g., homonyms).',
    },
    'negative': {
        'label': 'Negative',
        'definition': (
            'An inference drawn from the verified absence of an expected record after '
            'reasonably exhaustive research in surviving, indexed/browsed sources.'
        ),
        'examples': 'Missing adult male from surviving consecutive tax/muster rolls confirming prior death or departure.',
        'risk': 'Valid ONLY when record survival is confirmed and positive controls prove the search method works; otherwise merely Absence of Evidence.',
    },
}

KNOWN_PROVIDERS = {
    'familysearch': 'FamilySearch',
    'ancestry': 'Ancestry',
    'findmypast': 'Findmypast',
    'myheritage': 'MyHeritage',
    'newspapers.com': 'Newspapers.com',
    'fold3': 'Fold3',
    'findagrave': 'Find a Grave',
    'find a grave': 'Find a Grave',
    'billiongraves': 'BillionGraves',
    'genealogybank': 'GenealogyBank',
    'americanancestors': 'American Ancestors',
    'jewishgen': 'JewishGen',
    'openarchieven': 'OpenArchieven',
    'matricula': 'Matricula Online',
    'archive.org': 'Internet Archive',
    'internet archive': 'Internet Archive',
}

USER_TREE_PATTERNS = [
    re.compile(r'ancestry\.[a-z.]+/family-tree', re.I),
    re.compile(r'ancestry\.[a-z.]+/trees', re.I),
    re.compile(r'geni\.com', re.I),
    re.compile(r'myheritage\.[a-z.]+/site-family-tree', re.I),
    re.compile(r'familysearch\.org/tree', re.I),
    re.compile(r'wikitree\.com', re.I),
    re.compile(r'\bancestry family trees?\b', re.I),
    re.compile(r'\bpublic member trees?\b', re.I),
    re.compile(r'\bgeni world family tree\b', re.I),
    re.compile(r'\bmyheritage family trees?\b', re.I),
    re.compile(r'\bfamilysearch family tree\b', re.I),
]

PII_PATTERNS = [
    (re.compile(r'\b\d{3}-\d{2}-\d{4}\b'), 'POSSIBLE_SSN'),
    (re.compile(r'\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b'), 'EMAIL_ADDRESS'),
    (re.compile(r'(?<!\d)(?:\+?1[-.\s]?)?\(?\d{3}\)?[-.\s]\d{3}[-.\s]\d{4}(?!\d)'), 'PHONE_NUMBER'),
    (
        re.compile(
            r'\b\d{1,5}\s+(?:[NSEW]\.?\s+)?[A-Za-z0-9.\'-]+(?:\s+[A-Za-z0-9.\'-]+){0,2}\s+'
            r'(?:St|Street|Ave|Avenue|Rd|Road|Blvd|Boulevard|Ln|Lane|Dr|Drive|Ct|Court|Way|Pl|Place|Pkwy|Parkway)\b\.?',
            re.I,
        ),
        'STREET_ADDRESS',
    ),
]

MONTH_MAP = {
    'JAN': 1, 'JANUARY': 1,
    'FEB': 2, 'FEBRUARY': 2,
    'MAR': 3, 'MARCH': 3,
    'APR': 4, 'APRIL': 4,
    'MAY': 5,
    'JUN': 6, 'JUNE': 6,
    'JUL': 7, 'JULY': 7,
    'AUG': 8, 'AUGUST': 8,
    'SEP': 9, 'SEPT': 9, 'SEPTEMBER': 9,
    'OCT': 10, 'OCTOBER': 10,
    'NOV': 11, 'NOVEMBER': 11,
    'DEC': 12, 'DECEMBER': 12,
}


# =============================================================================
# Output Helper
# =============================================================================
def emit_output(data: dict[str, Any], output_path: str = '') -> None:
    if output_path:
        parent = os.path.dirname(os.path.abspath(output_path))
        if parent:
            os.makedirs(parent, exist_ok=True)
        if output_path.lower().endswith('.md') and isinstance(data.get('rendered_markdown'), str):
            with open(output_path, 'w', encoding='utf-8') as fh:
                fh.write(data['rendered_markdown'])
            print(f'Success! Markdown written to: {output_path}')
        else:
            with open(output_path, 'w', encoding='utf-8') as fh:
                json.dump(data, fh, indent=2, ensure_ascii=False)
            print(f'Success! Data written to: {output_path}')
    else:
        print(json.dumps(data, indent=2, ensure_ascii=False))


# =============================================================================
# 1. Subcommand: classify-evidence (BCG / Mills 3x3 Matrix)
# =============================================================================
def cmd_classify_evidence(args: argparse.Namespace) -> dict[str, Any]:
    if args.corroborating_count < 0:
        raise ValueError('--corroborating-count must be >= 0')
    if args.conflicts < 0:
        raise ValueError('--conflicts must be >= 0')

    src = args.source
    info = args.info
    ev = args.evidence
    corr = args.corroborating_count
    conflicts = args.conflicts

    blocking_factors: list[str] = []
    if conflicts > 0:
        blocking_factors.append(
            f'{conflicts} unresolved conflict(s) detected: GPS Element 4 strictly prohibits assigning a resolved proof tier until conflicts are analyzed and resolved.'
        )
    if src in ('derivative', 'authored'):
        blocking_factors.append(
            f'Source is {SOURCE_META[src]["label"]}: Tier A (Direct account) is blocked unless the underlying Original record is directly examined.'
        )
    if info != 'primary':
        blocking_factors.append(
            f'Information is {INFO_META[info]["label"]}: informant lacked verified firsthand knowledge of this specific fact, blocking Tier A.'
        )
    if ev == 'negative':
        blocking_factors.append(
            'Evidence is Negative: absence of a record cannot standalone establish Tier A without positive-control verification and multi-record correlation.'
        )
    if ev == 'indirect':
        blocking_factors.append(
            'Evidence is Indirect: requires correlation of multiple independent records in a formal Proof Argument (cannot stand as a single Tier A direct account).'
        )
    if corr == 0:
        blocking_factors.append(
            'Zero independent corroborating items logged: GPS Element 1 & 3 require corroboration across independent sources before assigning Tier A.'
        )

    # Compute Proof-Tier Ceiling
    if conflicts > 0:
        ceiling = PROOF_TIERS['D']
        ceiling_code = 'D'
        can_reach_a = False
    elif src == 'authored':
        can_reach_a = False
        if info == 'primary' and ev == 'direct' and corr >= 1:
            ceiling = PROOF_TIERS['B']
            ceiling_code = 'B'
        else:
            ceiling = PROOF_TIERS['C']
            ceiling_code = 'C'
    elif src == 'derivative':
        can_reach_a = False
        if info == 'primary' and ev in ('direct', 'indirect') and corr >= 1:
            ceiling = PROOF_TIERS['B']
            ceiling_code = 'B'
        else:
            ceiling = PROOF_TIERS['C']
            ceiling_code = 'C'
    else:  # original
        if info == 'primary' and ev == 'direct':
            if corr >= 1:
                ceiling = PROOF_TIERS['A']
                ceiling_code = 'A'
                can_reach_a = True
            else:
                ceiling = PROOF_TIERS['B']
                ceiling_code = 'B'
                can_reach_a = False
        elif info == 'primary' and ev == 'indirect':
            can_reach_a = False
            ceiling = PROOF_TIERS['B'] if corr >= 1 else PROOF_TIERS['C']
            ceiling_code = 'B' if corr >= 1 else 'C'
        elif info == 'secondary':
            can_reach_a = False
            if ev == 'direct' and corr >= 1:
                ceiling = PROOF_TIERS['B']
                ceiling_code = 'B'
            else:
                ceiling = PROOF_TIERS['C']
                ceiling_code = 'C'
        elif info == 'indeterminate':
            can_reach_a = False
            ceiling = PROOF_TIERS['C']
            ceiling_code = 'C'
        else:
            can_reach_a = False
            ceiling = PROOF_TIERS['C']
            ceiling_code = 'C'

        if ev == 'negative':
            can_reach_a = False
            if corr >= 1 and info == 'primary':
                ceiling = PROOF_TIERS['B']
                ceiling_code = 'B'
            else:
                ceiling = PROOF_TIERS['C']
                ceiling_code = 'C'

    # Tailored Next Steps
    next_steps: list[str] = []
    if src == 'derivative':
        next_steps.append(
            'Locate and inspect the Original record image or physical register (check DGS/film number, volume/page, or courthouse/archives box) to eliminate transcription/OCR errors.'
        )
    elif src == 'authored':
        next_steps.append(
            'Deconstruct the authored work’s bibliography and footnotes; retrieve every underlying original record independently and discard uncited claims.'
        )

    if info == 'secondary':
        next_steps.append(
            'Seek a contemporary Original + Primary record whose informant witnessed the event firsthand (e.g., birth/baptism register, marriage license application, or contemporary census for parent-child facts rather than a later death certificate).'
        )
    elif info == 'indeterminate':
        next_steps.append(
            'Identify the informant or record-creation process (e.g., check cover pages, instructions to enumerators, or sexton/clerk ledgers) or corroborate with a known primary informant.'
        )

    if ev == 'indirect':
        next_steps.append(
            'Build an Evidence Correlation Matrix combining at least 2–3 independent Original/Primary indirect items (FAN club, probate, land, tax, census) and draft a formal Proof Argument.'
        )
    elif ev == 'negative':
        next_steps.append(
            'Execute Positive-Control Zero Verification: test the exact search/browse method on a known resident in the same collection/jurisdiction to prove absence is true Negative Evidence rather than an Unverified Zero.'
        )

    if corr == 0:
        next_steps.append(
            'Obtain at least 1–2 independent corroborating records created by different informants for different administrative purposes (e.g., civil vital + church register + probate/census).'
        )
    if conflicts > 0:
        next_steps.append(
            'Inventory every conflict in writing, weigh informant proximity and record creation purpose, test for homonyms or calendar/clerical errors, and document explicit Conflict Resolution (GPS Element 4).'
        )
    if not next_steps:
        next_steps.append(
            'Record meets Tier A criteria: write a complete Evidence Explained layered citation and concise Proof Statement or Proof Summary.'
        )

    combo_label = f'{SOURCE_META[src]["label"]} Source + {INFO_META[info]["label"]} Information + {EVIDENCE_META[ev]["label"]} Evidence'
    return {
        'classification': combo_label,
        'context': args.context,
        'inputs': {
            'source': src,
            'information': info,
            'evidence': ev,
            'corroborating_count': corr,
            'unresolved_conflicts': conflicts,
        },
        'axes': {
            'source': SOURCE_META[src],
            'information': INFO_META[info],
            'evidence': EVIDENCE_META[ev],
        },
        'axis_independence_explanation': (
            'Each axis of the BCG / Elizabeth Shown Mills 3x3 Evidence Analysis Process Map evaluates an '
            'orthogonal property: (1) SOURCE measures physical/form provenance (Original vs. Derivative vs. Authored) '
            'of the artifact itself; (2) INFORMATION measures the informant’s firsthand vs. secondhand knowledge for a '
            'SPECIFIC fact within that artifact (meaning a single Original death certificate yields Primary information '
            'for date/place of death from the attending physician/family present, yet Secondary information for the '
            'deceased’s parents’ names and birthplaces reported decades later by an adult child); and (3) EVIDENCE '
            'measures how that fact answers a specific research question (Direct vs. Indirect vs. Negative). Because '
            'these three axes vary independently, an Original source can still deliver Secondary or Wrong information, '
            'and Direct evidence is not automatically Primary or True.'
        ),
        'proof_tier_ceiling': ceiling,
        'proof_tier_code': ceiling_code,
        'can_reach_tier_A': can_reach_a,
        'blocking_factors': blocking_factors,
        'gps_next_steps': next_steps,
    }


# =============================================================================
# 2. Subcommand: format-citation (Evidence Explained Layered Citations)
# =============================================================================
def _clean_parts(parts: list[str], sep: str = ', ') -> str:
    return sep.join(p.strip() for p in parts if p and p.strip())


def _default_accessed(accessed: str) -> tuple[str, bool]:
    if accessed and accessed.strip():
        return accessed.strip(), True
    now = dt.datetime.now(dt.timezone.utc)
    return f'{now.day} {now.strftime("%B %Y")}', False


def _detect_provider(provider: str, url: str) -> str:
    if provider and provider.strip():
        return provider.strip()
    u = (url or '').lower()
    for key, label in KNOWN_PROVIDERS.items():
        if key in u:
            return label
    return ''


def cmd_format_citation(args: argparse.Namespace) -> dict[str, Any]:
    rec_type = args.type
    jurisdiction = (args.jurisdiction or '').strip()
    collection = (args.collection or '').strip()
    person = (args.person or '').strip()
    event_date = (args.event_date or '').strip()
    item_ref = (args.item_ref or '').strip()
    repository = (args.repository or '').strip()
    url = (args.url or '').strip()
    provider = _detect_provider(args.provider or '', url)
    accessed_str, accessed_explicit = _default_accessed(args.accessed or '')
    author = (args.author or '').strip()
    title = (args.title or '').strip()
    publication = (args.publication or '').strip()
    layer_kind = args.source_layer_kind

    if layer_kind == 'auto':
        if provider or url:
            if rec_type == 'online-db':
                layer_kind = 'index'
            else:
                layer_kind = 'image'
        else:
            layer_kind = 'original-physical'

    # Layer 1: Original Record Layer
    l1_parts: list[str] = []
    if rec_type == 'census':
        l1_parts = [collection or 'Census population schedule', jurisdiction, item_ref, person]
        if event_date:
            l1_parts.append(f'enumerated {event_date}')
    elif rec_type == 'vital-cert':
        person_date = f'{person} ({event_date})'.strip() if (person and event_date) else (f'({event_date})' if event_date else person)
        l1_parts = [jurisdiction, collection or 'Vital Records', item_ref, person_date]
    elif rec_type == 'parish':
        l1_parts = [jurisdiction, collection or 'Parish Register', item_ref, person]
        if event_date:
            l1_parts.append(event_date)
    elif rec_type == 'probate':
        l1_parts = [jurisdiction, collection or 'Probate Records', item_ref, person]
        if event_date:
            l1_parts.append(event_date)
    elif rec_type == 'newspaper':
        paper = f'*{title}*' if title else (f'*{collection}*' if collection else '*[Newspaper Title]*')
        loc = f'({jurisdiction})' if jurisdiction else ''
        art = f'"{person} notice/obituary,"' if person else ''
        l1_parts = [p for p in [art, f'{paper} {loc}'.strip(), event_date, item_ref] if p]
    elif rec_type == 'manifest':
        l1_parts = [jurisdiction, collection or 'Passenger Arrival Manifests', item_ref, person]
        if event_date:
            l1_parts.append(f'arrived {event_date}')
    elif rec_type == 'military':
        l1_parts = [jurisdiction, collection or 'Military Service & Pension Records', item_ref, person]
        if event_date:
            l1_parts.append(event_date)
    elif rec_type == 'grave':
        cem = title or collection or '[Cemetery Name]'
        l1_parts = [cem, jurisdiction, item_ref, f'{person} memorial/marker' if person else '']
        if event_date:
            l1_parts.append(event_date)
    elif rec_type == 'book':
        bk_title = f'*{title or collection or "[Book Title]"}*'
        pub_block = f'({publication})' if publication else ''
        l1_parts = [p for p in [author, f'{bk_title} {pub_block}'.strip(), item_ref, person] if p]
    else:  # online-db
        db_name = f'"{collection or title or "[Database Title]"}"'
        entry = f'entry for {person}' if person else ''
        if event_date and entry:
            entry += f' ({event_date})'
        elif event_date:
            entry = event_date
        l1_parts = [db_name, jurisdiction, entry, item_ref]

    layer1_str = _clean_parts(l1_parts)

    # Layer 2 & 3: Derivative/Image + Provider + Repository provenance
    online_layer = ''
    if provider or url:
        prov_label = f'*{provider}*' if provider else '*[Online Provider]*'
        if layer_kind == 'image':
            kind_prefix = 'digital image, '
        elif layer_kind == 'index':
            kind_prefix = 'database/index, '
        else:
            kind_prefix = ''
        if url:
            online_layer = f'{kind_prefix}{prov_label} ({url} : accessed {accessed_str})'
        else:
            online_layer = f'{kind_prefix}{prov_label} (accessed {accessed_str})'

    repo_layer = ''
    if repository:
        if online_layer:
            repo_layer = f'citing {repository}'
        else:
            repo_layer = repository

    if rec_type == 'online-db' and online_layer:
        note_sections = [layer1_str, online_layer, repo_layer]
    else:
        note_sections = [layer1_str, online_layer, repo_layer] if (online_layer and repo_layer) else [layer1_str, repo_layer or online_layer]

    first_ref_note = _clean_parts(note_sections, '; ') + '.'

    # Subsequent Short Note
    short_parts: list[str] = []
    if rec_type == 'book':
        short_title = title or collection or '[Short Title]'
        short_parts = [author.split(',')[0] if author else '', f'*{short_title}*', item_ref or person]
    elif rec_type == 'newspaper':
        short_parts = [f'*{title or collection or "[Newspaper]"}*', event_date, item_ref, person]
    else:
        short_parts = [
            collection or rec_type.replace('-', ' ').title(),
            jurisdiction,
            item_ref,
            person,
            f'({event_date})' if event_date and not item_ref else '',
        ]
    subsequent_short_note = _clean_parts(short_parts) + '.'

    # Source List Entry (alphabetized by Jurisdiction or Author/Title)
    if rec_type == 'book':
        sl_parts = [author or '[Author Unknown]', f'*{title or collection or "[Book Title]"}*', publication, repository or (f'*{provider}* ({url})' if provider or url else '')]
    elif rec_type == 'newspaper':
        sl_parts = [f'*{title or collection or "[Newspaper]"}*', jurisdiction, repository or (f'*{provider}* ({url})' if provider or url else '')]
    elif rec_type == 'online-db':
        sl_parts = [f'*{provider or "[Provider]"}*', f'"{collection or title or "[Database]"}"', url, repository]
    else:
        sl_parts = [
            jurisdiction or '[Jurisdiction Unknown]',
            collection or rec_type.replace('-', ' ').title(),
            repository or '[Original Repository Not Specified]',
            f'Digital images/index via *{provider}* ({url})' if (provider or url) else '',
        ]
    source_list_entry = _clean_parts(sl_parts, '. ') + '.'

    # Citation Layer Audit
    audit_flags: list[dict[str, str]] = []
    missing_elements: list[str] = []
    remediation_steps: list[str] = []

    combined_prov = f'{provider} {url} {collection}'.lower()
    is_user_tree = any(pat.search(combined_prov) for pat in USER_TREE_PATTERNS)
    if is_user_tree:
        audit_flags.append({
            'code': 'USER_TREE_CLUE_ONLY',
            'severity': 'ERROR',
            'detail': 'Citation points to a collaborative/user-submitted family tree. Under GPS, user trees are CLUES ONLY and cannot serve as documentary proof.',
        })
        remediation_steps.append('Extract the underlying original records cited (or implied) by the user tree and cite those original records directly.')

    has_online = bool(provider or url)
    archival_types = {'census', 'vital-cert', 'parish', 'probate', 'manifest', 'military', 'online-db'}
    if has_online and rec_type in archival_types and not repository:
        audit_flags.append({
            'code': 'MISSING_ORIGINAL_REPOSITORY',
            'severity': 'WARNING',
            'detail': (
                f'Online provider ({provider or url}) cited WITHOUT naming the original holding repository '
                '(e.g., NARA microfilm pub, state archives, county courthouse, or diocesan archive).'
            ),
        })
        missing_elements.append('original_repository')
        remediation_steps.append('Add --repository with the original custodian and microfilm/DGS/series identifier so the Source Layer is complete.')

    if not item_ref and rec_type not in ('book',):
        audit_flags.append({
            'code': 'MISSING_ITEM_REFERENCE',
            'severity': 'WARNING',
            'detail': 'Missing specific item locator (--item-ref: ED/sheet, certificate no., volume/page, folio, or file no.). Without an exact locator, another researcher cannot verify the entry.',
        })
        missing_elements.append('item_ref')
        remediation_steps.append('Supply --item-ref (page, sheet, ED, certificate number, or docket/packet ID).')

    if not jurisdiction and rec_type in ('census', 'vital-cert', 'parish', 'probate', 'manifest', 'grave'):
        audit_flags.append({
            'code': 'MISSING_JURISDICTION',
            'severity': 'WARNING',
            'detail': 'Missing --jurisdiction (county/state/country or parish) needed for geographical disambiguation.',
        })
        missing_elements.append('jurisdiction')

    if not collection and rec_type in ('census', 'vital-cert', 'parish', 'probate', 'manifest', 'military', 'online-db'):
        audit_flags.append({
            'code': 'MISSING_COLLECTION',
            'severity': 'WARNING',
            'detail': 'Missing --collection (exact record series or database title).',
        })
        missing_elements.append('collection')

    if layer_kind == 'index' or (rec_type == 'grave' and 'find a grave' in combined_prov and not item_ref):
        audit_flags.append({
            'code': 'DERIVATIVE_INDEX_ONLY',
            'severity': 'WARNING',
            'detail': 'Citation reflects a derivative index/database transcription rather than a direct reading of the original record image.',
        })
        remediation_steps.append('View and cite the original digital image (or order the original record) before treating facts as Tier A.')

    if url and not url.lower().startswith(('http://', 'https://')):
        audit_flags.append({
            'code': 'NON_HTTP_URL',
            'severity': 'WARNING',
            'detail': 'URL should use http:// or https://.',
        })

    if has_online and not accessed_explicit:
        audit_flags.append({
            'code': 'ACCESSED_DATE_AUTO_FILLED',
            'severity': 'INFO',
            'detail': f'--accessed was omitted; defaulted to today’s UTC date ({accessed_str}).',
        })

    # Score completeness (0-100)
    score = 100
    for f in audit_flags:
        if f['severity'] == 'ERROR':
            score -= 45
        elif f['severity'] == 'WARNING':
            score -= 20
        elif f['severity'] == 'INFO':
            score -= 2
    score = max(0, score)

    if any(f['severity'] == 'ERROR' for f in audit_flags) or (
        has_online and not repository and not item_ref and rec_type in archival_types
    ):
        audit_status = 'FAIL_INCOMPLETE_PROVENANCE_OR_USER_TREE'
    elif any(f['severity'] == 'WARNING' for f in audit_flags):
        audit_status = 'WARN_MISSING_LAYER_ELEMENTS'
    else:
        audit_status = 'PASS_LAYERED'

    return {
        'record_type': rec_type,
        'detected_layer_kind': layer_kind,
        'first_reference_note': first_ref_note,
        'subsequent_short_note': subsequent_short_note,
        'source_list_entry': source_list_entry,
        'layers': {
            'layer_1_original_record': layer1_str,
            'layer_2_3_access_provider': online_layer or None,
            'original_repository_custodian': repository or None,
        },
        'citation_layer_audit': {
            'status': audit_status,
            'layer_completeness_score': score,
            'flags': audit_flags,
            'missing_elements': missing_elements,
            'remediation_steps': remediation_steps,
        },
    }


# =============================================================================
# 3. Subcommand: gedcom-inspect (GEDCOM 5.5.1 / 7.0 Parser & Forensic Auditor)
# =============================================================================
DEMO_GEDCOM = """0 HEAD
1 SOUR SyntheticDemoGenerator
2 VERS 1.0
2 NAME SYNTHETIC DEMO GEDCOM - NOT REAL PEOPLE
1 GEDC
2 VERS 5.5.1
2 FORM LINEAGE-LINKED
1 CHAR UTF-8
1 NOTE SYNTHETIC DEMO DATA: Contains planted anomalies (biological impossibility, unsourced ancestor, user-tree-only source, living-privacy PII leak, and floating disconnected subtree).
0 @S1@ SOUR
1 TITL Pennsylvania Death Certificates, 1906-1975
1 AUTH Pennsylvania Department of Health
1 PUBL Harrisburg, PA: Pennsylvania Historical and Museum Commission
0 @S2@ SOUR
1 TITL Ancestry Family Trees (Public Member Tree #999999)
1 WWW https://www.ancestry.com/family-tree/person/tree/999999/person/1
0 @I1@ INDI
1 NAME Arthur /Demo-Ancestry/
1 SEX M
1 BIRT
2 DATE 14 MAR 1870
2 PLAC Pittsburgh, Allegheny, Pennsylvania, USA
1 DEAT
2 DATE 10 JAN 1910
2 PLAC Pittsburgh, Allegheny, Pennsylvania, USA
1 SOUR @S1@
1 FAMS @F1@
0 @I2@ INDI
1 NAME Clara /Demo-Unsourced/
1 SEX F
1 BIRT
2 DATE 22 JUN 1874
2 PLAC Allegheny, Pennsylvania, USA
1 DEAT
2 DATE 05 NOV 1940
1 FAMS @F1@
0 @I3@ INDI
1 NAME Edward /Demo-Posthumous/
1 SEX M
1 BIRT
2 DATE 15 MAY 1913
2 PLAC Pittsburgh, Allegheny, Pennsylvania, USA
1 NOTE Born 3 years and 4 months after father Arthur's death (planted biological impossibility).
1 DEAT
2 DATE 01 FEB 1999
1 SOUR @S2@
1 FAMC @F1@
1 FAMS @F2@
0 @I4@ INDI
1 NAME Margaret /Demo-Spouse/
1 SEX F
1 BIRT
2 DATE ABT 1955
1 DEAT
2 DATE 12 AUG 2010
1 SOUR @S1@
1 FAMS @F2@
0 @I5@ INDI
1 NAME Jordan /Demo-Living/
1 SEX M
1 BIRT
2 DATE 09 SEP 1988
2 PLAC Columbus, Franklin, Ohio, USA
1 NOTE Lives at 123 Maple Street, email jordan.demo@example.invalid, dummy SSN 000-00-0000
1 SOUR @S1@
1 FAMC @F2@
0 @I90@ INDI
1 NAME Floating /Islander/
1 SEX M
1 BIRT
2 DATE BET 1840 AND 1845
1 DEAT
2 DATE BEF 1910
1 SOUR @S1@
1 FAMS @F90@
0 @I91@ INDI
1 NAME Detached /Relative/
1 SEX F
1 BIRT
2 DATE 12 FEB 1868
1 DEAT
2 DATE 1920
1 SOUR @S1@
1 FAMC @F90@
0 @F1@ FAM
1 HUSB @I1@
1 WIFE @I2@
1 MARR
2 DATE 12 FEB 1898
1 CHIL @I3@
0 @F2@ FAM
1 HUSB @I3@
1 WIFE @I4@
1 MARR
2 DATE 1985
1 CHIL @I5@
0 @F90@ FAM
1 HUSB @I90@
1 CHIL @I91@
0 TRLR
"""


class GedcomNode:
    __slots__ = ('level', 'xref', 'tag', 'value', 'children', 'line_no')

    def __init__(self, level: int, xref: str, tag: str, value: str, line_no: int) -> None:
        self.level = level
        self.xref = xref
        self.tag = tag
        self.value = value
        self.children: list[GedcomNode] = []
        self.line_no = line_no

    def full_text(self) -> str:
        """Assemble value plus any CONC/CONT child lines."""
        parts = [self.value]
        for ch in self.children:
            if ch.tag == 'CONC':
                parts.append(ch.value)
            elif ch.tag == 'CONT':
                parts.append('\n' + ch.value)
        return ''.join(parts).strip()

    def first_child(self, tag: str) -> GedcomNode | None:
        for ch in self.children:
            if ch.tag == tag:
                return ch
        return None

    def all_children(self, tag: str) -> list[GedcomNode]:
        return [ch for ch in self.children if ch.tag == tag]


GED_LINE_RE = re.compile(r'^\s*(\d+)\s+(?:(@[^@]+@)\s+)?([A-Za-z0-9_]+)(?: (.*))?$')


def parse_gedcom_records(text: str) -> tuple[list[GedcomNode], list[str]]:
    """Parse GEDCOM 5.5.1 / 7.0 text into hierarchical level-0 records."""
    text = text.lstrip('\ufeff')
    roots: list[GedcomNode] = []
    stack: list[GedcomNode] = []
    parse_warnings: list[str] = []

    for idx, raw_line in enumerate(text.splitlines(), start=1):
        line = raw_line.rstrip('\r\n')
        if not line.strip():
            continue
        m = GED_LINE_RE.match(line)
        if not m:
            parse_warnings.append(f'Line {idx}: unrecognized GEDCOM syntax ignored: {line[:80]}')
            continue
        level = int(m.group(1))
        xref = (m.group(2) or '').strip()
        tag = m.group(3).upper()
        value = m.group(4) if m.group(4) is not None else ''
        node = GedcomNode(level, xref, tag, value, idx)

        if level == 0:
            roots.append(node)
            stack = [node]
        else:
            while stack and stack[-1].level >= level:
                stack.pop()
            if not stack:
                parse_warnings.append(f'Line {idx}: orphan level {level} tag {tag} without parent; attached to root list.')
                roots.append(node)
                stack = [node]
            else:
                stack[-1].children.append(node)
                stack.append(node)

    return roots, parse_warnings


def _parse_single_date_token(raw: str) -> dict[str, Any] | None:
    s = raw.strip()
    if not s:
        return None
    # Strip calendar escape if present
    s = re.sub(r'@#D[^@]+@\s*', '', s, flags=re.I).strip()

    # Check ISO YYYY-MM-DD
    m_iso = re.match(r'^(\d{4})-(\d{1,2})-(\d{1,2})$', s)
    if m_iso:
        y, mo, d = int(m_iso.group(1)), int(m_iso.group(2)), int(m_iso.group(3))
        return {'year': y, 'month': mo, 'day': d}

    # Normalize dual slash year like 1743/4 or 1743/44 or 1743/1744 -> New Style year
    def _slash_repl(match: re.Match[str]) -> str:
        y1_s, y2_s = match.group(1), match.group(2)
        y1 = int(y1_s)
        if len(y2_s) == 4:
            return str(int(y2_s))
        prefix = y1_s[: max(0, 4 - len(y2_s))]
        cand = int(prefix + y2_s)
        if cand < y1:
            cand += 10 ** len(y2_s)
        return str(cand)

    s_norm = re.sub(r'\b(\d{4})/(\d{1,4})\b', _slash_repl, s)

    # DD MON YYYY
    m_dmy = re.match(r'^(\d{1,2})\s+([A-Za-z]+)\s+(\d{3,4})\b', s_norm)
    if m_dmy:
        d = int(m_dmy.group(1))
        mo = MONTH_MAP.get(m_dmy.group(2).upper())
        y = int(m_dmy.group(3))
        if mo:
            return {'year': y, 'month': mo, 'day': d}

    # MON YYYY
    m_my = re.match(r'^([A-Za-z]+)\s+(\d{3,4})\b', s_norm)
    if m_my:
        mo = MONTH_MAP.get(m_my.group(1).upper())
        y = int(m_my.group(2))
        if mo:
            return {'year': y, 'month': mo, 'day': None}

    # MON DD, YYYY
    m_mdy = re.match(r'^([A-Za-z]+)\s+(\d{1,2}),?\s+(\d{3,4})\b', s_norm)
    if m_mdy:
        mo = MONTH_MAP.get(m_mdy.group(1).upper())
        d = int(m_mdy.group(2))
        y = int(m_mdy.group(3))
        if mo:
            return {'year': y, 'month': mo, 'day': d}

    # Year only
    m_y = re.search(r'\b(\d{3,4})\b', s_norm)
    if m_y:
        return {'year': int(m_y.group(1)), 'month': None, 'day': None}

    return None


def parse_gedcom_date(raw: str) -> dict[str, Any] | None:
    if not raw or not raw.strip():
        return None
    s = raw.strip()
    calendar = 'GREGORIAN'
    cal_m = re.search(r'@#D([^@]+)@', s, flags=re.I)
    if cal_m:
        calendar = cal_m.group(1).strip().upper()
    s_clean = re.sub(r'@#D[^@]+@\s*', '', s, flags=re.I).strip()

    # Handle BET ... AND ... / FROM ... TO ...
    m_bet = re.match(r'^(?:BET|FROM)\s+(.+?)\s+(?:AND|TO)\s+(.+)$', s_clean, flags=re.I)
    if m_bet:
        d1 = _parse_single_date_token(m_bet.group(1))
        d2 = _parse_single_date_token(m_bet.group(2))
        if d1 and d2:
            return {
                'raw': raw,
                'modifier': 'RANGE',
                'calendar': calendar,
                'year': d1['year'],
                'month': d1['month'],
                'day': d1['day'],
                'year_min': min(d1['year'], d2['year']),
                'year_max': max(d1['year'], d2['year']),
                'end': d2,
            }

    modifier = 'EXACT'
    m_mod = re.match(r'^(ABT|EST|CAL|BEF|AFT|INT)\s+(.+)$', s_clean, flags=re.I)
    if m_mod:
        modifier = m_mod.group(1).upper()
        s_clean = re.sub(r'\([^)]*\)$', '', m_mod.group(2)).strip()

    tok = _parse_single_date_token(s_clean)
    if not tok:
        return None
    return {
        'raw': raw,
        'modifier': modifier,
        'calendar': calendar,
        'year': tok['year'],
        'month': tok['month'],
        'day': tok['day'],
        'year_min': tok['year'],
        'year_max': tok['year'],
        'end': None,
    }


def _to_date_obj(parsed: dict[str, Any] | None) -> dt.date | None:
    if not parsed or not parsed.get('year') or not parsed.get('month') or not parsed.get('day'):
        return None
    y, m, d = parsed['year'], parsed['month'], parsed['day']
    if y < 1 or y > 9999:
        return None
    try:
        return dt.date(y, m, d)
    except ValueError:
        # Fallback for Julian leap-day dates like 1700-02-29 / 1800-02-29
        if m == 2 and d == 29:
            return dt.date(y, 2, 28)
        return None


def _compare_dates(d_earlier: dict[str, Any] | None, d_later: dict[str, Any] | None) -> str | None:
    """Return 'BEFORE', 'AFTER', 'EQUAL', or None (ambiguous/insufficient precision).
    Specifically checks if d_earlier is strictly AFTER d_later (chronological inversion).
    """
    if not d_earlier or not d_later:
        return None
    # Skip strict comparison for open-ended BEF/AFT if uncertain, except clear inversions
    if d_earlier.get('modifier') == 'BEF' or d_later.get('modifier') == 'AFT':
        pass
    o1 = _to_date_obj(d_earlier)
    o2 = _to_date_obj(d_later)
    if o1 and o2:
        if o1 < o2:
            return 'BEFORE'
        if o1 > o2:
            return 'AFTER'
        return 'EQUAL'
    y1_min, y1_max = d_earlier['year_min'], d_earlier['year_max']
    y2_min, y2_max = d_later['year_min'], d_later['year_max']
    if y1_max < y2_min:
        return 'BEFORE'
    if y1_min > y2_max:
        return 'AFTER'
    if y1_min == y2_min and d_earlier.get('month') and d_later.get('month'):
        if d_earlier['month'] < d_later['month']:
            return 'BEFORE'
        if d_earlier['month'] > d_later['month']:
            return 'AFTER'
    return None


def _months_between(d_start: dict[str, Any] | None, d_end: dict[str, Any] | None) -> float | None:
    if not d_start or not d_end:
        return None
    o1 = _to_date_obj(d_start)
    o2 = _to_date_obj(d_end)
    if o1 and o2:
        return (o2 - o1).days / 30.4375
    if d_start.get('month') and d_end.get('month'):
        return float((d_end['year'] - d_start['year']) * 12 + (d_end['month'] - d_start['month']))
    return None


def _extract_event(node: GedcomNode, tag: str) -> dict[str, Any] | None:
    ev = node.first_child(tag)
    if not ev:
        return None
    dnode = ev.first_child('DATE')
    pnode = ev.first_child('PLAC')
    sours = [s.full_text() for s in ev.all_children('SOUR')]
    return {
        'present': True,
        'value': ev.value.strip(),
        'date_raw': dnode.full_text() if dnode else '',
        'date': parse_gedcom_date(dnode.full_text()) if dnode else None,
        'place': pnode.full_text() if pnode else '',
        'sources': sours,
    }


def _collect_all_sours(node: GedcomNode) -> list[str]:
    sours: list[str] = []
    if node.tag == 'SOUR':
        val = node.full_text()
        if val:
            sours.append(val)
    for ch in node.children:
        sours.extend(_collect_all_sours(ch))
    return sours


def _collect_text_blobs(node: GedcomNode, note_map: dict[str, str]) -> list[tuple[str, str]]:
    blobs: list[tuple[str, str]] = []
    if node.tag in ('NOTE', 'ADDR', 'EMAIL', 'PHON', 'RESI', 'WWW', 'SSN', 'IDNO'):
        txt = node.full_text()
        if txt.startswith('@') and txt.endswith('@') and txt in note_map:
            blobs.append((node.tag, note_map[txt]))
        elif txt:
            blobs.append((node.tag, txt))
    for ch in node.children:
        blobs.extend(_collect_text_blobs(ch, note_map))
    return blobs


def cmd_gedcom_inspect(args: argparse.Namespace) -> dict[str, Any]:
    if not args.demo and not args.file:
        raise ValueError('Must specify either --file <path.ged> or --demo')
    if args.demo and args.file:
        raise ValueError('Specify either --file or --demo, not both')

    if args.demo:
        raw_text = DEMO_GEDCOM
        source_label = 'SYNTHETIC_DEMO_GEDCOM'
    else:
        with open(args.file, 'r', encoding='utf-8-sig', errors='replace') as fh:
            raw_text = fh.read()
        source_label = args.file

    roots, parse_warnings = parse_gedcom_records(raw_text)
    current_year = args.current_year

    gedc_version = 'Unknown'
    note_map: dict[str, str] = {}
    sour_map: dict[str, dict[str, Any]] = {}
    indi_nodes: dict[str, GedcomNode] = {}
    fam_nodes: dict[str, GedcomNode] = {}

    for rec in roots:
        if rec.tag == 'HEAD':
            gedc = rec.first_child('GEDC')
            if gedc and gedc.first_child('VERS'):
                gedc_version = gedc.first_child('VERS').full_text()
        elif rec.tag == 'NOTE' and rec.xref:
            note_map[rec.xref] = rec.full_text()
        elif rec.tag == 'SOUR' and rec.xref:
            titl = rec.first_child('TITL')
            auth = rec.first_child('AUTH')
            publ = rec.first_child('PUBL')
            www = rec.first_child('WWW') or rec.first_child('URL')
            blob_parts = [
                titl.full_text() if titl else '',
                auth.full_text() if auth else '',
                publ.full_text() if publ else '',
                www.full_text() if www else '',
                rec.value,
            ]
            combined = ' | '.join(p for p in blob_parts if p)
            sour_map[rec.xref] = {
                'xref': rec.xref,
                'title': titl.full_text() if titl else rec.value,
                'combined_text': combined,
                'is_user_tree': any(pat.search(combined) for pat in USER_TREE_PATTERNS),
            }
        elif rec.tag == 'INDI' and rec.xref:
            indi_nodes[rec.xref] = rec
        elif rec.tag == 'FAM' and rec.xref:
            fam_nodes[rec.xref] = rec

    # Parse individuals
    individuals: dict[str, dict[str, Any]] = {}
    for xref, node in indi_nodes.items():
        name_node = node.first_child('NAME')
        name_str = name_node.full_text().replace('/', '') if name_node else 'Unknown'
        name_str = re.sub(r'\s+', ' ', name_str).strip() or 'Unknown'
        sex_node = node.first_child('SEX')
        sex = sex_node.full_text().upper() if sex_node else 'U'

        birt = _extract_event(node, 'BIRT')
        chr_ev = _extract_event(node, 'CHR') or _extract_event(node, 'BAPM')
        deat = _extract_event(node, 'DEAT')
        buri = _extract_event(node, 'BURI') or _extract_event(node, 'CREM')

        sours = _collect_all_sours(node)
        famc = [c.full_text() for c in node.all_children('FAMC')]
        fams = [c.full_text() for c in node.all_children('FAMS')]
        text_blobs = _collect_text_blobs(node, note_map)

        individuals[xref] = {
            'xref': xref,
            'name': name_str,
            'sex': sex,
            'birt': birt,
            'chr': chr_ev,
            'deat': deat,
            'buri': buri,
            'sours': sours,
            'famc': famc,
            'fams': fams,
            'text_blobs': text_blobs,
        }

    # Parse families
    families: dict[str, dict[str, Any]] = {}
    for xref, node in fam_nodes.items():
        husb_n = node.first_child('HUSB')
        wife_n = node.first_child('WIFE')
        chil_ns = node.all_children('CHIL')
        marr = _extract_event(node, 'MARR')
        div = _extract_event(node, 'DIV')
        families[xref] = {
            'xref': xref,
            'husb': husb_n.full_text() if husb_n else '',
            'wife': wife_n.full_text() if wife_n else '',
            'chil': [c.full_text() for c in chil_ns],
            'marr': marr,
            'div': div,
            'sours': _collect_all_sours(node),
            'text_blobs': _collect_text_blobs(node, note_map),
        }

    # 1. Connected Components (Graph Topology / Floating Subtrees)
    adj: dict[str, set[str]] = {xref: set() for xref in individuals}
    for fx, fam in families.items():
        members = [m for m in ([fam['husb'], fam['wife']] + fam['chil']) if m in individuals]
        for i in range(len(members)):
            for j in range(i + 1, len(members)):
                adj[members[i]].add(members[j])
                adj[members[j]].add(members[i])
    # Also bridge via FAMC / FAMS if FAM record omitted back-links
    fam_members_by_id: dict[str, set[str]] = {}
    for xref, ind in individuals.items():
        for fx in ind['famc'] + ind['fams']:
            fam_members_by_id.setdefault(fx, set()).add(xref)
    for members_set in fam_members_by_id.values():
        mlist = list(members_set)
        for i in range(len(mlist)):
            for j in range(i + 1, len(mlist)):
                adj[mlist[i]].add(mlist[j])
                adj[mlist[j]].add(mlist[i])

    visited: set[str] = set()
    components: list[list[str]] = []
    for xref in individuals:
        if xref in visited:
            continue
        comp: list[str] = []
        q = deque([xref])
        visited.add(xref)
        while q:
            cur = q.popleft()
            comp.append(cur)
            for nxt in adj[cur]:
                if nxt not in visited:
                    visited.add(nxt)
                    q.append(nxt)
        components.append(sorted(comp))
    components.sort(key=len, reverse=True)

    floating_subtrees: list[dict[str, Any]] = []
    if len(components) > 1:
        for idx, comp in enumerate(components[1:], start=2):
            floating_subtrees.append({
                'component_index': idx,
                'size': len(comp),
                'individuals': [
                    {'xref': x, 'name': individuals[x]['name']}
                    for x in comp[:15]
                ],
                'detail': f'Disconnected floating subtree ({len(comp)} individual(s)) not linked to main pedigree component.',
            })

    # 2. Biological & Chronological Sanity Audit
    bio_anomalies: list[dict[str, Any]] = []
    for xref, ind in individuals.items():
        b_ev = ind['birt']
        d_ev = ind['deat']
        b_date = b_ev['date'] if b_ev else None
        d_date = d_ev['date'] if d_ev else None

        if b_date and d_date:
            cmp_bd = _compare_dates(d_date, b_date)
            if cmp_bd == 'BEFORE':
                bio_anomalies.append({
                    'severity': 'ERROR',
                    'type': 'DEATH_BEFORE_BIRTH',
                    'xref': xref,
                    'name': ind['name'],
                    'detail': f'Death ({d_ev["date_raw"]}) precedes birth ({b_ev["date_raw"]}).',
                })
            else:
                age = d_date['year'] - b_date['year']
                if age > 115:
                    bio_anomalies.append({
                        'severity': 'ERROR',
                        'type': 'LIFESPAN_OVER_115',
                        'xref': xref,
                        'name': ind['name'],
                        'detail': f'Implied lifespan {age} years ({b_ev["date_raw"]} – {d_ev["date_raw"]}) exceeds 115 years.',
                    })

    # Family-based parent/child & marriage checks
    for fx, fam in families.items():
        m_ev = fam['marr']
        m_date = m_ev['date'] if m_ev else None
        husb = individuals.get(fam['husb'])
        wife = individuals.get(fam['wife'])

        for role, sp in (('HUSB', husb), ('WIFE', wife)):
            if not sp or not m_date:
                continue
            sp_b = sp['birt']['date'] if sp['birt'] else None
            sp_d = sp['deat']['date'] if sp['deat'] else None
            if sp_d and _compare_dates(sp_d, m_date) == 'BEFORE':
                bio_anomalies.append({
                    'severity': 'ERROR',
                    'type': 'DEATH_BEFORE_MARRIAGE',
                    'xref': sp['xref'],
                    'family_xref': fx,
                    'name': sp['name'],
                    'detail': f'{role} died ({sp["deat"]["date_raw"]}) before marriage ({m_ev["date_raw"]}).',
                })
            if sp_b:
                m_age = m_date['year'] - sp_b['year']
                if m_date.get('month') and sp_b.get('month'):
                    if m_date['month'] < sp_b['month'] or (
                        m_date['month'] == sp_b['month']
                        and m_date.get('day')
                        and sp_b.get('day')
                        and m_date['day'] < sp_b['day']
                    ):
                        m_age -= 1
                if m_age < 12:
                    bio_anomalies.append({
                        'severity': 'ERROR',
                        'type': 'MARRIAGE_UNDER_12',
                        'xref': sp['xref'],
                        'family_xref': fx,
                        'name': sp['name'],
                        'detail': f'{role} age ~{m_age} at marriage ({m_ev["date_raw"]}) is under 12.',
                    })

        for cx in fam['chil']:
            child = individuals.get(cx)
            if not child or not child['birt'] or not child['birt']['date']:
                continue
            cb_raw = child['birt']['date_raw']
            cb_date = child['birt']['date']

            for role_label, parent in (('Father', husb), ('Mother', wife)):
                if not parent:
                    continue
                pb_date = parent['birt']['date'] if parent['birt'] else None
                pd_date = parent['deat']['date'] if parent['deat'] else None

                if pb_date:
                    if _compare_dates(cb_date, pb_date) == 'BEFORE':
                        bio_anomalies.append({
                            'severity': 'ERROR',
                            'type': 'CHILD_BORN_BEFORE_PARENT',
                            'xref': cx,
                            'parent_xref': parent['xref'],
                            'name': child['name'],
                            'detail': f'Child ({cb_raw}) born before {role_label} {parent["name"]} ({parent["birt"]["date_raw"]}).',
                        })
                    else:
                        p_age = cb_date['year'] - pb_date['year']
                        if cb_date.get('month') and pb_date.get('month'):
                            if cb_date['month'] < pb_date['month'] or (
                                cb_date['month'] == pb_date['month']
                                and cb_date.get('day')
                                and pb_date.get('day')
                                and cb_date['day'] < pb_date['day']
                            ):
                                p_age -= 1
                        if role_label == 'Mother':
                            if p_age < 13:
                                bio_anomalies.append({
                                    'severity': 'ERROR',
                                    'type': 'MOTHER_UNDER_13',
                                    'xref': parent['xref'],
                                    'child_xref': cx,
                                    'name': parent['name'],
                                    'detail': f'Mother age ~{p_age} at child {child["name"]} birth ({cb_raw}) is < 13.',
                                })
                            elif p_age > 52:
                                bio_anomalies.append({
                                    'severity': 'WARNING',
                                    'type': 'MOTHER_OVER_52',
                                    'xref': parent['xref'],
                                    'child_xref': cx,
                                    'name': parent['name'],
                                    'detail': f'Mother age ~{p_age} at child {child["name"]} birth ({cb_raw}) exceeds 52.',
                                })
                        else:  # Father
                            if p_age < 13:
                                bio_anomalies.append({
                                    'severity': 'ERROR',
                                    'type': 'FATHER_UNDER_13',
                                    'xref': parent['xref'],
                                    'child_xref': cx,
                                    'name': parent['name'],
                                    'detail': f'Father age ~{p_age} at child {child["name"]} birth ({cb_raw}) is < 13.',
                                })
                            elif p_age > 85:
                                bio_anomalies.append({
                                    'severity': 'WARNING',
                                    'type': 'FATHER_OVER_85',
                                    'xref': parent['xref'],
                                    'child_xref': cx,
                                    'name': parent['name'],
                                    'detail': f'Father age ~{p_age} at child {child["name"]} birth ({cb_raw}) exceeds 85.',
                                })

                if pd_date:
                    if role_label == 'Mother':
                        if _compare_dates(cb_date, pd_date) == 'AFTER':
                            bio_anomalies.append({
                                'severity': 'ERROR',
                                'type': 'BIRTH_AFTER_MOTHER_DEATH',
                                'xref': cx,
                                'parent_xref': parent['xref'],
                                'name': child['name'],
                                'detail': f'Child {child["name"]} born ({cb_raw}) after Mother {parent["name"]} death ({parent["deat"]["date_raw"]}).',
                            })
                    else:
                        mo_diff = _months_between(pd_date, cb_date)
                        if mo_diff is not None and mo_diff > 10.0:
                            bio_anomalies.append({
                                'severity': 'ERROR',
                                'type': 'BIRTH_GT_10MO_AFTER_FATHER_DEATH',
                                'xref': cx,
                                'parent_xref': parent['xref'],
                                'name': child['name'],
                                'detail': f'Child {child["name"]} born ({cb_raw}) ~{mo_diff:.1f} months after Father {parent["name"]} death ({parent["deat"]["date_raw"]}).',
                            })
                        elif mo_diff is None and cb_date['year_min'] > pd_date['year_max'] + 1:
                            bio_anomalies.append({
                                'severity': 'ERROR',
                                'type': 'BIRTH_GT_10MO_AFTER_FATHER_DEATH',
                                'xref': cx,
                                'parent_xref': parent['xref'],
                                'name': child['name'],
                                'detail': f'Child {child["name"]} born ({cb_raw}) >1 year after Father {parent["name"]} death ({parent["deat"]["date_raw"]}).',
                            })

    # 3. Living-Privacy Leak Audit
    living_privacy_risks: list[dict[str, Any]] = []
    pii_pattern_hits: list[dict[str, Any]] = []
    cutoff_year = current_year - 110

    for xref, ind in individuals.items():
        has_death = bool(ind['deat'] or ind['buri'])
        b_ev = ind['birt'] or ind['chr']
        b_year = b_ev['date']['year'] if (b_ev and b_ev.get('date')) else None

        # Scan text blobs for SSN/email/phone/street PII
        found_pii: list[dict[str, str]] = []
        for tag, txt in ind['text_blobs']:
            if tag in ('ADDR', 'EMAIL', 'PHON', 'SSN', 'IDNO'):
                found_pii.append({'tag': tag, 'pattern': f'GEDCOM_{tag}_TAG', 'snippet': txt[:80]})
            for pat, ptype in PII_PATTERNS:
                if pat.search(txt):
                    found_pii.append({'tag': tag, 'pattern': ptype, 'snippet': txt[:80]})
        if found_pii:
            pii_pattern_hits.append({
                'xref': xref,
                'name': ind['name'],
                'findings': found_pii,
            })

        if not has_death and b_year is not None and b_year >= cutoff_year:
            exposed = []
            if ind['birt'] and (ind['birt']['date_raw'] or ind['birt']['place']):
                exposed.append('BIRT')
            if ind['chr'] and (ind['chr']['date_raw'] or ind['chr']['place']):
                exposed.append('CHR/BAPM')
            if found_pii:
                exposed.extend(sorted({f['pattern'] for f in found_pii}))
            living_privacy_risks.append({
                'xref': xref,
                'name': ind['name'],
                'birth_year': b_year,
                'privacy_cutoff_year': cutoff_year,
                'exposed_fields': exposed,
                'detail': (
                    f'Born {b_year} (>= {cutoff_year}) with no DEAT/BURI event: treat as LIVING and strip '
                    'birth dates/places, residences, notes, and PII before publishing or exporting.'
                ),
            })

    # 4. Citation Quality Audit
    unsourced_individuals: list[dict[str, Any]] = []
    user_tree_only_individuals: list[dict[str, Any]] = []

    for xref, ind in individuals.items():
        sours = ind['sours']
        if not sours:
            unsourced_individuals.append({'xref': xref, 'name': ind['name']})
            continue

        all_user_tree = True
        resolved_labels: list[str] = []
        for s in sours:
            if s in sour_map:
                resolved_labels.append(sour_map[s]['title'] or s)
                if not sour_map[s]['is_user_tree']:
                    all_user_tree = False
            else:
                resolved_labels.append(s)
                if not any(pat.search(s) for pat in USER_TREE_PATTERNS):
                    all_user_tree = False
        if all_user_tree:
            user_tree_only_individuals.append({
                'xref': xref,
                'name': ind['name'],
                'sources': resolved_labels,
                'detail': 'Individual is cited SOLELY to unsourced user/collaborative tree(s); cannot verify under GPS.',
            })

    total_indi = len(individuals)
    unsourced_count = len(unsourced_individuals)
    pct_unsourced = round((unsourced_count / total_indi) * 100.0, 2) if total_indi else 0.0

    status = 'PASS_CLEAN'
    if bio_anomalies or living_privacy_risks or pii_pattern_hits:
        status = 'FAIL_CRITICAL_ISSUES_FOUND'
    elif unsourced_individuals or user_tree_only_individuals or len(components) > 1:
        status = 'WARN_GPS_QUALITY_GAPS'

    out: dict[str, Any] = {
        'source': source_label,
        'gedcom_version': gedc_version,
        'audit_status': status,
        'summary': {
            'total_individuals': total_indi,
            'total_families': len(families),
            'total_source_records': len(sour_map),
            'unsourced_individuals_count': unsourced_count,
            'percent_unsourced_individuals': pct_unsourced,
            'user_tree_only_individuals_count': len(user_tree_only_individuals),
            'connected_components_count': len(components),
            'floating_subtrees_count': len(floating_subtrees),
            'biological_chronological_anomalies_count': len(bio_anomalies),
            'living_privacy_risks_count': len(living_privacy_risks),
            'pii_pattern_hits_count': len(pii_pattern_hits),
        },
        'connected_components': [
            {
                'component_index': idx + 1,
                'size': len(comp),
                'sample_individuals': [
                    {'xref': x, 'name': individuals[x]['name']}
                    for x in comp[:5]
                ],
            }
            for idx, comp in enumerate(components)
        ],
        'floating_subtrees': floating_subtrees,
        'biological_chronological_anomalies': bio_anomalies,
        'living_privacy_audit': {
            'current_year': current_year,
            'living_cutoff_year': cutoff_year,
            'living_privacy_risks': living_privacy_risks,
            'suspicious_pii_patterns': pii_pattern_hits,
        },
        'citation_quality_audit': {
            'unsourced_individuals': unsourced_individuals,
            'user_tree_only_individuals': user_tree_only_individuals,
        },
        'parse_warnings': parse_warnings,
    }
    if args.demo:
        out['demo_notice'] = (
            'SYNTHETIC DEMO DATA — intentionally constructed with planted GPS, biological, '
            'living-privacy, citation-quality, and floating-subtree anomalies for verification.'
        )
    return out


# =============================================================================
# 4. Subcommand: research-log (Entry & 5-Element GPS Proof Argument Scaffold)
# =============================================================================
def cmd_research_log(args: argparse.Namespace) -> dict[str, Any]:
    log_date = (args.date or '').strip() or dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%d')
    target = args.target.strip()
    question = args.question.strip()
    repository = (args.repository or '').strip()
    collection = (args.collection or '').strip()
    query = (args.query or '').strip()
    result = args.result
    pos_ctrl = (args.positive_control or '').strip()
    notes = (args.notes or '').strip()

    warnings: list[str] = []
    if result == 'negative':
        if not pos_ctrl:
            zero_status = 'UNVERIFIED_ZERO'
            can_cite_neg = False
            warnings.append(
                'UNVERIFIED_ZERO: Negative search logged WITHOUT --positive-control. '
                'Per GPS positive-control protocol, this represents Absence of Evidence, NOT Negative Evidence. '
                'Run the exact query syntax against a known indexed individual in this same collection/jurisdiction.'
            )
        else:
            zero_status = 'VERIFIED_NEGATIVE_CANDIDATE'
            can_cite_neg = True
    elif result == 'found':
        zero_status = 'HIT_RECORDED'
        can_cite_neg = False
    else:  # blocked
        zero_status = 'ACCESS_BLOCKED'
        can_cite_neg = False
        warnings.append(
            'ACCESS_BLOCKED: Record/collection could not be inspected directly. Record exact film/DGS/box '
            'reference and route to an alternative archive, library affiliate, or FOIA/vital request without bypassing locks.'
        )

    if args.mode == 'entry':
        md_lines = [
            f'### GPS Research Log Entry — {target}',
            f'- **Date:** {log_date}',
            f'- **Research Question:** {question}',
            f'- **Repository:** {repository or "[Not specified]"}',
            f'- **Collection / Record Series:** {collection or "[Not specified]"}',
            f'- **Exact Query / Browse Parameters:** `{query or "[Not specified]"}`',
            f'- **Result:** `{result.upper()}` (`{zero_status}`)',
            f'- **Positive Control:** {pos_ctrl or ("MISSING — UNVERIFIED_ZERO!" if result == "negative" else "N/A")}',
        ]
        if notes:
            md_lines.append(f'- **Notes:** {notes}')
        if warnings:
            md_lines.append('')
            for w in warnings:
                md_lines.append(f'> **WARNING:** {w}')
        md_lines.extend([
            '',
            '| Date | Target | Repository | Collection | Query | Result | Zero Status | Positive Control |',
            '| --- | --- | --- | --- | --- | --- | --- | --- |',
            f'| {log_date} | {target} | {repository or "—"} | {collection or "—"} | `{query or "—"}` | {result} | `{zero_status}` | {pos_ctrl or ("NONE (UNVERIFIED_ZERO)" if result == "negative" else "—")} |',
        ])
        rendered_md = '\n'.join(md_lines) + '\n'
    else:
        banner = ''
        if zero_status == 'UNVERIFIED_ZERO':
            banner = (
                '> **[!WARNING] UNVERIFIED_ZERO DETECTED**\n'
                '> A negative search result was logged without a `--positive-control`. '
                'Do NOT cite this search as Negative Evidence until positive-control verification passes; '
                'maximum proof grade remains capped at `C · Possible` or `D · Unresolved`.\n\n'
            )
        rendered_md = (
            f'# GPS Proof Argument Scaffold: {target}\n\n'
            f'**Research Question:** {question}  \n'
            f'**Draft Date:** {log_date}  \n'
            f'**Assigned GPS Probability Grade:** `D · Unresolved` *(update to A / B / C only after completing Elements 1–5)*\n\n'
            f'{banner}'
            '---\n\n'
            '## Element 1 — Reasonably Exhaustive Research\n'
            '*Cover every relevant jurisdiction, time window, and record class (civil, ecclesiastical, census, probate, land, tax, military, newspapers, FAN club).*\n\n'
            '| Date | Repository | Collection | Exact Query / Image Range | Result | Zero Status | Positive Control |\n'
            '| --- | --- | --- | --- | --- | --- | --- |\n'
            f'| {log_date} | {repository or "[Repository]"} | {collection or "[Collection]"} | `{query or "[Exact search/browse]"}` | {result} | `{zero_status}` | {pos_ctrl or ("MISSING — UNVERIFIED_ZERO" if result == "negative" else "N/A")} |\n\n'
            '- **Surviving Record Gaps / Boundary Shifts Checked:** `[Note any courthouse fires, civil-registration start dates, or boundary changes]`\n\n'
            '## Element 2 — Complete and Accurate Source Citations\n'
            '*Use layered Evidence Explained First Reference Notes naming Original Record -> Image/Derivative Layer -> Online Provider + URL + Accessed Date.*\n\n'
            '1. `[Insert First Reference Note #1 — Original Source]`\n'
            '2. `[Insert First Reference Note #2 — Independent Corroborating Source]`\n\n'
            '## Element 3 — Analysis and Correlation of Collected Information\n'
            '*Evaluate each source independently on the 3x3 BCG matrix (Source × Information × Evidence) before correlating timelines and FAN-club links.*\n\n'
            '| Fact / Claim | Citation # | Source Type (Orig/Deriv/Auth) | Information (Prim/Sec/Indet) | Evidence (Dir/Indir/Neg) | Notes & FAN-Club Links |\n'
            '| --- | --- | --- | --- | --- | --- |\n'
            '| `[Fact 1]` | `[1]` | `[Original]` | `[Primary]` | `[Direct]` | `[Informant & date proximity]` |\n'
            '| `[Fact 2]` | `[2]` | `[Original]` | `[Secondary]` | `[Indirect]` | `[Corroborates / extends]` |\n\n'
            '## Element 4 — Resolution of Conflicting Evidence\n'
            '*Any unresolved conflict caps the conclusion at `D · Unresolved`. Explain every discrepancy in dates, spellings, ages, or relationships.*\n\n'
            '| Conflict Item | Source A Claim | Source B Claim | Reliability Weighting & Resolution Rationale |\n'
            '| --- | --- | --- | --- |\n'
            '| `[e.g., Birth year 1852 vs 1854]` | `[Census]` | `[Baptism]` | `[Baptism recorded contemporaneously by parents/clergy outweighs later census age rounding]` |\n\n'
            '## Element 5 — Soundly Reasoned, Coherently Written Conclusion\n'
            '*Choose format: **Proof Statement** (simple, direct, unconflicted Original+Primary evidence), **Proof Summary** (multiple direct/indirect items summarized cleanly), or **Proof Argument** (complex indirect correlation or conflict resolution).*\n\n'
            '- **Proof Format Selected:** `[Proof Statement | Proof Summary | Proof Argument]`\n'
            '- **Conclusion:** `[Write clear genealogical conclusion tying Elements 1–4 directly to the Research Question]`\n'
            '- **Final GPS Probability Grade:** `[A · Direct account | B · Probable | C · Possible | D · Unresolved]`\n'
        )

    return {
        'mode': args.mode,
        'date': log_date,
        'target': target,
        'question': question,
        'search_record': {
            'repository': repository,
            'collection': collection,
            'query': query,
            'result': result,
            'positive_control': pos_ctrl or None,
            'notes': notes or None,
        },
        'zero_verification_status': zero_status,
        'can_cite_as_negative_evidence': can_cite_neg,
        'warnings': warnings,
        'gps_elements_addressed': (
            ['Element 1: Reasonably Exhaustive Research', 'Element 2: Complete & Accurate Citations']
            if args.mode == 'entry'
            else [
                'Element 1: Reasonably Exhaustive Research',
                'Element 2: Complete & Accurate Citations',
                'Element 3: Analysis & Correlation',
                'Element 4: Resolution of Conflicting Evidence',
                'Element 5: Soundly Reasoned Written Conclusion',
            ]
        ),
        'rendered_markdown': rendered_md,
    }


# =============================================================================
# CLI Parser
# =============================================================================
def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        description='Evidence Citation, GEDCOM Forensic Sanity & GPS Proof Writer CLI'
    )
    sub = parser.add_subparsers(dest='command', required=True)

    # 1. classify-evidence
    p_ce = sub.add_parser(
        'classify-evidence',
        help='Classify evidence on the BCG / Mills 3x3 matrix and compute A/B/C/D proof-tier ceiling',
    )
    p_ce.add_argument('--source', required=True, choices=['original', 'derivative', 'authored'])
    p_ce.add_argument('--info', required=True, choices=['primary', 'secondary', 'indeterminate'])
    p_ce.add_argument('--evidence', required=True, choices=['direct', 'indirect', 'negative'])
    p_ce.add_argument('--corroborating-count', type=int, default=0, help='Independent corroborating evidence count (default 0)')
    p_ce.add_argument('--conflicts', type=int, default=0, help='Unresolved conflicting evidence count (default 0)')
    p_ce.add_argument('--context', default='', help='Optional short description of the record/fact being evaluated')
    p_ce.add_argument('--output', default='', help='Optional UTF-8 JSON output file path (prints JSON to stdout if omitted)')

    # 2. format-citation
    p_fc = sub.add_parser(
        'format-citation',
        help='Format Evidence Explained layered citations and audit provenance layers',
    )
    p_fc.add_argument(
        '--type',
        required=True,
        choices=['census', 'vital-cert', 'parish', 'probate', 'newspaper', 'manifest', 'military', 'grave', 'book', 'online-db'],
    )
    p_fc.add_argument('--jurisdiction', default='', help='County, state, country, or parish')
    p_fc.add_argument('--collection', default='', help='Record series or database title')
    p_fc.add_argument('--person', default='', help='Subject/ancestor name')
    p_fc.add_argument('--event-date', default='', help='Date of event or enumeration')
    p_fc.add_argument('--item-ref', default='', help='Exact locator: ED/sheet, cert no., vol/page, folio, line')
    p_fc.add_argument('--repository', default='', help='Original holding archive, courthouse, or NARA pub')
    p_fc.add_argument('--provider', default='', help='Online platform (e.g., FamilySearch, Ancestry)')
    p_fc.add_argument('--url', default='', help='Direct URL to record or image')
    p_fc.add_argument('--accessed', default='', help='Access date (defaults to today UTC if omitted)')
    p_fc.add_argument('--author', default='', help='Optional author/compiler (for books/articles)')
    p_fc.add_argument('--title', default='', help='Optional book/newspaper/cemetery title')
    p_fc.add_argument('--publication', default='', help='Optional publication info (Place: Publisher, Year)')
    p_fc.add_argument('--source-layer-kind', default='auto', choices=['auto', 'image', 'index', 'original-physical'])
    p_fc.add_argument('--output', default='', help='Optional UTF-8 JSON output file path')

    # 3. gedcom-inspect
    p_gi = sub.add_parser(
        'gedcom-inspect',
        help='Parse GEDCOM 5.5.1/7.0 and run biological, topological, living-privacy, and citation audits',
    )
    p_gi.add_argument('--file', default='', help='Path to GEDCOM (.ged) file')
    p_gi.add_argument('--demo', action='store_true', help='Run built-in synthetic demo GEDCOM with planted flaws')
    p_gi.add_argument('--current-year', type=int, default=2026, help='Reference current year for 110-yr privacy check (default 2026)')
    p_gi.add_argument('--output', default='', help='Optional UTF-8 JSON output file path')

    # 4. research-log
    p_rl = sub.add_parser(
        'research-log',
        help='Generate GPS Research Log entries and 5-element Proof Argument scaffolds',
    )
    p_rl.add_argument('--mode', required=True, choices=['entry', 'proof-scaffold'])
    p_rl.add_argument('--target', required=True, help='Target ancestor or family unit')
    p_rl.add_argument('--question', required=True, help='Focused genealogical research question')
    p_rl.add_argument('--repository', default='', help='Repository searched')
    p_rl.add_argument('--collection', default='', help='Collection or record group searched')
    p_rl.add_argument('--query', default='', help='Exact query terms or register range browsed')
    p_rl.add_argument('--result', default='found', choices=['found', 'negative', 'blocked'])
    p_rl.add_argument('--positive-control', default='', help='Known indexed relative tested to validate a negative search')
    p_rl.add_argument('--notes', default='', help='Optional observations or follow-up actions')
    p_rl.add_argument('--date', default='', help='Optional ISO date YYYY-MM-DD (defaults to today UTC)')
    p_rl.add_argument('--output', default='', help='Optional output file path (.json or .md)')

    return parser


def main() -> None:
    parser = build_parser()
    args = parser.parse_args()
    try:
        if args.command == 'classify-evidence':
            data = cmd_classify_evidence(args)
        elif args.command == 'format-citation':
            data = cmd_format_citation(args)
        elif args.command == 'gedcom-inspect':
            data = cmd_gedcom_inspect(args)
        elif args.command == 'research-log':
            data = cmd_research_log(args)
        else:
            sys.exit(1)
        emit_output(data, args.output)
    except Exception as exc:
        print(f'Error: {exc}', file=sys.stderr)
        sys.exit(1)


if __name__ == '__main__':
    main()
