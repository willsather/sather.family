#!/usr/bin/env python3
# Copyright 2026 Jacob Cuthbertson (@ItsCuthulhu)
# Licensed under the Apache License, Version 2.0 (see LICENSE and NOTICE).
#
# /// script
# requires-python = ">=3.10"
# dependencies = []
# ///
"""Stdlib-only CLI for UK (England, Wales, Scotland, Channel Islands & Isle of Man) Genealogy.

Live verified HTTP 200 API subcommands:
  uk-gazette       Query The Gazette (London, Edinburgh, Belfast, 1665-present) JSON API
  dnb-search       Query the Dictionary of National Biography (1885-1900 & Supplements) via Wikisource API
  wikidata-uk      Query Wikidata structured UK/Scottish/Welsh biographical & ODNB/TNA identifiers

Deterministic archival & calendrical tools:
  gro-decode       Decode England & Wales GRO Birth/Marriage/Death references + Scotland statutory rules
  uk-date-convert  Convert Pre-1752 Julian/Old Style Lady Day double-dates (incl. Scotland 1600 shift & 1752 skip)
                   and lookup English/British Regnal Years (e.g. '14 Eliz I' -> 1571-1572)
  route-uk         Route research across England, Wales (Welsh patronymics), Scotland, Channel Islands & Isle of Man

Stdlib-only, cross-process file-locked 1 req/s rate limit (/tmp/uk_genealogy_ratelimit.lock), UTF-8 JSON output.
"""

from __future__ import annotations

import argparse
import datetime
import fcntl
import html as html_lib
import json
import os
import re
import sys
import time
from urllib import error as urllib_error
from urllib import parse as urllib_parse
from urllib import request as urllib_request

LOCK_FILE = '/tmp/uk_genealogy_ratelimit.lock'
MIN_INTERVAL = 1.0
USER_AGENT = 'UKGenealogyCLI/1.0 (https://github.com/ItIsCuthNotCup/genealogy-agent-skills; genealogy-research)'


def rate_limited_get(url: str, headers: dict[str, str] | None = None, timeout: int = 25, retries: int = 3) -> str:
    """Perform an HTTP GET with cross-process fcntl 1 req/s rate limiting and exponential backoff."""
    req_headers = {'User-Agent': USER_AGENT}
    if headers:
        req_headers.update(headers)

    for attempt in range(retries):
        with open(LOCK_FILE, 'a+', encoding='utf-8') as lf:
            fcntl.flock(lf, fcntl.LOCK_EX)
            try:
                lf.seek(0)
                raw = lf.read().strip()
                last_ts = float(raw) if raw else 0.0
                now = time.monotonic()
                if last_ts > now:
                    last_ts = 0.0
                wait = MIN_INTERVAL - (now - last_ts)
                if wait > 0:
                    time.sleep(wait)
                lf.seek(0)
                lf.truncate()
                lf.write(f'{time.monotonic():.6f}')
                lf.flush()
            finally:
                fcntl.flock(lf, fcntl.LOCK_UN)

        req = urllib_request.Request(url, headers=req_headers)
        try:
            with urllib_request.urlopen(req, timeout=timeout) as resp:
                return resp.read().decode('utf-8', errors='replace')
        except urllib_error.HTTPError as e:
            if e.code in (429, 500, 502, 503, 504) and attempt < retries - 1:
                time.sleep(2 ** attempt)
                continue
            body = ''
            try:
                body = e.read().decode('utf-8', errors='replace')[:800]
            except OSError:
                body = str(e.reason)
            raise RuntimeError(f'HTTP {e.code} for {url}: {body}') from e
        except urllib_error.URLError as e:
            if attempt == retries - 1:
                raise RuntimeError(f'Connection error for {url}: {e}') from e
            time.sleep(2 ** attempt)
    raise RuntimeError(f'Exhausted retries for {url}')


def rate_limited_get_json(url: str, headers: dict[str, str] | None = None, timeout: int = 25) -> dict:
    hdrs = {'Accept': 'application/json'}
    if headers:
        hdrs.update(headers)
    text = rate_limited_get(url, headers=hdrs, timeout=timeout)
    return json.loads(text)


def strip_html(text: str | None) -> str:
    if not text:
        return ''
    cleaned = re.sub(r'<style[^>]*>.*?</style>', ' ', text, flags=re.S | re.I)
    cleaned = re.sub(r'<script[^>]*>.*?</script>', ' ', cleaned, flags=re.S | re.I)
    cleaned = re.sub(r'<[^>]+>', ' ', cleaned)
    return re.sub(r'\s+', ' ', html_lib.unescape(cleaned)).strip()


# ---------------------------------------------------------------------------
# 1. Live HTTP 200 API: The Gazette (London, Edinburgh, Belfast, 1665-present)
# ---------------------------------------------------------------------------

def cmd_uk_gazette(args: argparse.Namespace) -> dict:
    ed = (args.edition or 'all').strip().lower()
    ed_map = {
        'all': '',
        'london': 'London',
        'edinburgh': 'Edinburgh',
        'belfast': 'Belfast',
    }
    if ed not in ed_map:
        raise ValueError(f'Invalid edition {args.edition!r}; choose all, london, edinburgh, or belfast')

    query_text = args.query.strip()
    if args.deceased_estates and 'deceased' not in query_text.lower() and 'executor' not in query_text.lower():
        query_text = f'{query_text} deceased'
    if args.name_change and 'change of name' not in query_text.lower() and 'deed poll' not in query_text.lower():
        query_text = f'{query_text} surname'

    params: dict[str, str] = {
        'text': query_text,
        'results-page-size': str(min(max(args.limit, 1), 100)),
        'results-page': str(max(args.page, 1)),
    }
    if ed_map[ed]:
        params['edition'] = ed_map[ed]
    if args.start_year:
        params['start-publish-date'] = f'{args.start_year:04d}-01-01'
    if args.end_year:
        params['end-publish-date'] = f'{args.end_year:04d}-12-31'

    url = 'https://www.thegazette.co.uk/all-notices/notice/data.json?' + urllib_parse.urlencode(params)
    raw = rate_limited_get_json(url)
    entries = raw.get('entry') or []
    if isinstance(entries, dict):
        entries = [entries]

    records = []
    for e in entries[: args.limit]:
        links = e.get('link') or []
        if isinstance(links, dict):
            links = [links]
        pdf_url = ''
        for lk in links:
            href = lk.get('@href', '')
            if href.endswith('.pdf'):
                pdf_url = href if href.startswith('http') else f'https://www.thegazette.co.uk{href}'
                break
        records.append({
            'id': e.get('id'),
            'title': e.get('title'),
            'published': e.get('published'),
            'updated': e.get('updated'),
            'pdf_url': pdf_url,
            'snippet': strip_html(e.get('content'))[:600],
        })

    return {
        'source': 'The Gazette (Official London, Edinburgh & Belfast Gazettes, 1665-present)',
        'status': 'VERIFIED_LIVE_HTTP_200',
        'query_url': url,
        'query': query_text,
        'edition': ed,
        'date_filter': {
            'start_year': args.start_year,
            'end_year': args.end_year,
        },
        'total_found': int(raw.get('f:total', len(records))),
        'page': args.page,
        'returned': len(records),
        'records': records,
    }


# ---------------------------------------------------------------------------
# 2. Live HTTP 200 API: Dictionary of National Biography via Wikisource API
# ---------------------------------------------------------------------------

def _fetch_wikisource_dnb_text(page_title: str, max_chars: int = 2400) -> str:
    url = 'https://en.wikisource.org/w/api.php?' + urllib_parse.urlencode({
        'action': 'parse',
        'page': page_title,
        'prop': 'text',
        'format': 'json',
    })
    raw = rate_limited_get_json(url)
    html_body = raw.get('parse', {}).get('text', {}).get('*', '')
    txt = strip_html(html_body)
    # Trim standard Wikisource header navigation chrome if present
    marker = re.search(r'\b(18\d\d|19\d\d)\s+([A-Z][^\s]+\s+){1,4}', txt)
    if marker and marker.start() < 400:
        txt = txt[marker.start():]
    return txt[:max_chars]


def cmd_dnb_search(args: argparse.Namespace) -> dict:
    if args.page_title:
        text = _fetch_wikisource_dnb_text(args.page_title, max_chars=args.extract_chars)
        return {
            'source': 'Dictionary of National Biography (1885-1900 & Supplements, Wikisource MediaWiki API)',
            'status': 'VERIFIED_LIVE_HTTP_200',
            'page_title': args.page_title,
            'url': 'https://en.wikisource.org/wiki/' + urllib_parse.quote(args.page_title.replace(' ', '_')),
            'extract': text,
        }

    q = args.query.strip()
    parts = q.split()
    queries_to_try = []
    if len(parts) == 2 and ',' not in q:
        inverted = f'{parts[1]}, {parts[0]}'
        queries_to_try.append(f'intitle:"Dictionary of National Biography" intitle:"{inverted}"')
    queries_to_try.append(f'intitle:"Dictionary of National Biography" {q}')

    seen_titles: set[str] = set()
    merged_hits: list[dict] = []
    total_hits = 0
    last_url = ''
    fetch_cap = min(max(args.limit * 2, 10), 30)

    for srsearch in queries_to_try:
        params = {
            'action': 'query',
            'list': 'search',
            'srsearch': srsearch,
            'srlimit': str(fetch_cap),
            'format': 'json',
        }
        url = 'https://en.wikisource.org/w/api.php?' + urllib_parse.urlencode(params)
        last_url = url
        raw = rate_limited_get_json(url)
        total_hits = max(total_hits, int(raw.get('query', {}).get('searchinfo', {}).get('totalhits', 0)))
        for h in raw.get('query', {}).get('search') or []:
            title = h.get('title', '')
            # Skip volume index pages like ".../Vol 7 Brown - Burthogge"
            if re.search(r'/Vol\s+\d+\b', title, re.I):
                continue
            if title and title not in seen_titles:
                seen_titles.add(title)
                merged_hits.append(h)

    records = []
    for idx, h in enumerate(merged_hits[: args.limit]):
        title = h.get('title', '')
        rec = {
            'title': title,
            'pageid': h.get('pageid'),
            'wordcount': h.get('wordcount'),
            'url': 'https://en.wikisource.org/wiki/' + urllib_parse.quote(title.replace(' ', '_')),
            'snippet': strip_html(h.get('snippet', '')),
        }
        if args.fetch_extract and idx == 0 and title:
            rec['extract'] = _fetch_wikisource_dnb_text(title, max_chars=args.extract_chars)
        records.append(rec)

    return {
        'source': 'Dictionary of National Biography (1885-1900 & Supplements, Wikisource MediaWiki API)',
        'status': 'VERIFIED_LIVE_HTTP_200',
        'query_url': last_url,
        'query': q,
        'total_hits': total_hits or len(records),
        'returned': len(records),
        'records': records,
    }


# ---------------------------------------------------------------------------
# 3. Live HTTP 200 API: Wikidata UK/Scottish/Welsh Biographical & ID Resolver
# ---------------------------------------------------------------------------

def _extract_claim_values(claims: dict, prop: str) -> tuple[list[str], list[str]]:
    """Return (string_or_time_values, qid_references) for a Wikidata claim property."""
    vals: list[str] = []
    qids: list[str] = []
    for c in claims.get(prop, []):
        dv = c.get('mainsnak', {}).get('datavalue')
        if not dv:
            continue
        dtype = dv.get('type')
        val = dv.get('value')
        if dtype == 'time' and isinstance(val, dict):
            vals.append(str(val.get('time', '')).lstrip('+').split('T')[0])
        elif dtype == 'wikibase-entityid' and isinstance(val, dict):
            qid = val.get('id')
            if qid:
                qids.append(qid)
        elif dtype == 'string' and isinstance(val, str):
            vals.append(val)
    return vals, qids


def cmd_wikidata_uk(args: argparse.Namespace) -> dict:
    search_url = 'https://www.wikidata.org/w/api.php?' + urllib_parse.urlencode({
        'action': 'wbsearchentities',
        'search': args.query.strip(),
        'language': 'en',
        'type': 'item',
        'limit': str(min(max(args.limit, 1), 15)),
        'format': 'json',
    })
    sdata = rate_limited_get_json(search_url)
    hits = sdata.get('search') or []
    ids = [h['id'] for h in hits if h.get('id')]
    if not ids:
        return {
            'source': 'Wikidata Entity & UK Archival Identifier API',
            'status': 'VERIFIED_LIVE_HTTP_200',
            'query': args.query.strip(),
            'returned': 0,
            'records': [],
        }

    ent_url = 'https://www.wikidata.org/w/api.php?' + urllib_parse.urlencode({
        'action': 'wbgetentities',
        'ids': '|'.join(ids),
        'props': 'labels|descriptions|claims|sitelinks',
        'languages': 'en',
        'format': 'json',
    })
    edata = rate_limited_get_json(ent_url)
    entities = edata.get('entities', {})

    # Collect referenced QIDs (birth/death places, father, mother, spouse, citizenship) to batch-resolve labels
    ref_qids: set[str] = set()
    prop_map = {
        'P19': 'birth_places',
        'P20': 'death_places',
        'P22': 'fathers',
        'P25': 'mothers',
        'P26': 'spouses',
        'P27': 'citizenships',
    }
    for qid in ids:
        claims = entities.get(qid, {}).get('claims', {})
        for prop in prop_map:
            _, qlist = _extract_claim_values(claims, prop)
            ref_qids.update(qlist[:4])

    ref_labels: dict[str, str] = {}
    ref_list = sorted(ref_qids)[:50]
    if ref_list:
        ref_url = 'https://www.wikidata.org/w/api.php?' + urllib_parse.urlencode({
            'action': 'wbgetentities',
            'ids': '|'.join(ref_list),
            'props': 'labels',
            'languages': 'en',
            'format': 'json',
        })
        rdata = rate_limited_get_json(ref_url)
        for rqid, rent in rdata.get('entities', {}).items():
            lbl = rent.get('labels', {}).get('en', {}).get('value')
            if lbl:
                ref_labels[rqid] = lbl

    records = []
    for qid in ids:
        ent = entities.get(qid, {})
        claims = ent.get('claims', {})
        # Keep only human entities (P31 contains Q5) unless no P31 exists
        _, p31_qids = _extract_claim_values(claims, 'P31')
        if p31_qids and 'Q5' not in p31_qids:
            continue

        births, _ = _extract_claim_values(claims, 'P569')
        deaths, _ = _extract_claim_values(claims, 'P570')
        odnb_ids, _ = _extract_claim_values(claims, 'P1415')
        tna_ids, _ = _extract_claim_values(claims, 'P3029')
        parl_ids, _ = _extract_claim_values(claims, 'P1614')
        peerage_ids, _ = _extract_claim_values(claims, 'P4638')

        resolved_refs: dict[str, list[str]] = {}
        for prop, key in prop_map.items():
            _, qlist = _extract_claim_values(claims, prop)
            resolved_refs[key] = [ref_labels.get(q, q) for q in qlist[:4]]

        enwiki = ent.get('sitelinks', {}).get('enwiki', {}).get('title')
        records.append({
            'qid': qid,
            'label': ent.get('labels', {}).get('en', {}).get('value'),
            'description': ent.get('descriptions', {}).get('en', {}).get('value'),
            'wikidata_url': f'https://www.wikidata.org/wiki/{qid}',
            'enwiki_url': ('https://en.wikipedia.org/wiki/' + urllib_parse.quote(enwiki.replace(' ', '_'))) if enwiki else None,
            'birth_dates': births,
            'death_dates': deaths,
            **resolved_refs,
            'external_ids': {
                'oxford_dnb_P1415': odnb_ids,
                'uk_national_archives_P3029': tna_ids,
                'history_of_parliament_P1614': parl_ids,
                'the_peerage_P4638': peerage_ids,
            },
        })

    return {
        'source': 'Wikidata Entity & UK Archival Identifier API',
        'status': 'VERIFIED_LIVE_HTTP_200',
        'query': args.query.strip(),
        'returned': len(records),
        'records': records,
    }


# ---------------------------------------------------------------------------
# 4. Deterministic: England & Wales GRO Decoder + Scotland Statutory Rules
# ---------------------------------------------------------------------------

QUARTER_MAP = {
    '1': ('Q1', 'Mar', 'January–March'),
    'q1': ('Q1', 'Mar', 'January–March'),
    'mar': ('Q1', 'Mar', 'January–March'),
    'march': ('Q1', 'Mar', 'January–March'),
    '2': ('Q2', 'Jun', 'April–June'),
    'q2': ('Q2', 'Jun', 'April–June'),
    'jun': ('Q2', 'Jun', 'April–June'),
    'june': ('Q2', 'Jun', 'April–June'),
    '3': ('Q3', 'Sep', 'July–September'),
    'q3': ('Q3', 'Sep', 'July–September'),
    'sep': ('Q3', 'Sep', 'July–September'),
    'sept': ('Q3', 'Sep', 'July–September'),
    'september': ('Q3', 'Sep', 'July–September'),
    '4': ('Q4', 'Dec', 'October–December'),
    'q4': ('Q4', 'Dec', 'October–December'),
    'dec': ('Q4', 'Dec', 'October–December'),
    'december': ('Q4', 'Dec', 'October–December'),
}

ROMAN_NUMERAL_RE = re.compile(r'^[IVXLCDM]+$', re.I)
ARABIC_VOL_RE = re.compile(r'^\d+[a-z]?$', re.I)


def cmd_gro_decode(args: argparse.Namespace) -> dict:
    jurisdiction = args.jurisdiction.lower()
    event = args.event.lower()
    year = args.year
    vol = (args.volume or '').strip()
    page = (args.page or '').strip()
    district = (args.district or '').strip()

    if jurisdiction == 'scotland':
        rules = [
            'Statutory civil registration in Scotland (NRS / ScotlandsPeople) began on 1 January 1855 — 18 years after England & Wales.',
            'Scotland records are indexed by calendar year and Registration District (RD) number + entry number, NOT England & Wales GRO quarters/volumes.',
        ]
        if year < 1855:
            status = 'PRE_STATUTORY_SCOTLAND'
            guidance = 'Route to Church of Scotland Old Parish Registers (OPRs, 1553–1854 on ScotlandsPeople), Kirk Session minutes, or irregular border/dissident registers.'
        elif year == 1855:
            status = 'SCOTLAND_1855_GOLDEN_YEAR'
            guidance = (
                '1855 is the famous "Golden Year" in Scottish civil registration! Extra genealogical columns recorded ONLY in 1855 '
                '(dropped in 1856): Births show parents\' ages, birthplaces, year & place of marriage, and count of previous living/dead children; '
                'Marriages show birthplaces, ages, residences, parents\' names/occupations, and previous marriages/issue; '
                'Deaths show birthplace, years in parish, parents\' names, spouse & all children\'s names/ages, and burial place.'
            )
        else:
            status = 'SCOTLAND_STATUTORY_1856_PLUS'
            guidance = (
                'Scottish statutory entries give far richer kinship detail than English certificates: Deaths (1855+) include both parents\' names '
                'and mother\'s maiden surname; Births (1855 & 1861+) include date and place of parents\' marriage; Marriages include both sets of parents (incl. mothers\' maiden names).'
            )
        return {
            'jurisdiction': 'Scotland (National Records of Scotland / ScotlandsPeople)',
            'event': event,
            'year': year,
            'district': district or None,
            'status': status,
            'rules': rules,
            'guidance': guidance,
            'scotlandspeople_url': 'https://www.scotlandspeople.gov.uk/',
        }

    # England & Wales GRO
    q_raw = (args.quarter or '').strip().lower()
    q_norm, q_abbrev, q_months = QUARTER_MAP.get(q_raw, ('', '', ''))
    if q_raw and not q_norm:
        raise ValueError(f'Unrecognized GRO quarter {args.quarter!r}; use Q1/Mar, Q2/Jun, Q3/Sep, or Q4/Dec')

    pre_gro = year < 1837 or (year == 1837 and q_norm in ('Q1', 'Q2'))
    if pre_gro:
        return {
            'jurisdiction': 'England & Wales (GRO)',
            'event': event,
            'year': year,
            'quarter': q_norm or None,
            'status': 'PRE_CIVIL_REGISTRATION',
            'rule': 'England & Wales civil registration started 1 July 1837 (Q3 / Sep 1837 was the first quarter).',
            'guidance': 'Route to Anglican Parish Registers (1538+), Bishop\'s Transcripts (1598+), or TNA Non-Conformist/Quaker/Catholic registers (RG 4, RG 5, RG 6, RG 8).',
        }

    event_window_notes = {
        'Q1': f'Registered Jan–Mar {year}. Because births had up to 42 days to register (and deaths 5 days), an infant born in late Nov–Dec {year - 1} often appears in Q1 {year}!',
        'Q2': f'Registered Apr–Jun {year}. Birth event may have occurred mid-Feb – late Jun {year}.',
        'Q3': f'Registered Jul–Sep {year}. Birth event may have occurred mid-May – late Sep {year}.',
        'Q4': f'Registered Oct–Dec {year}. Birth event may have occurred mid-Aug – late Dec {year}.',
    }

    milestones = []
    if 1837 <= year <= 1851:
        milestones.append('1837–1851 Roman-numeral volumes (I–XXVII): GRO Registration Districts used Roman numerals prior to the 1 Jan 1852 renumbering.')
        if vol and ARABIC_VOL_RE.match(vol):
            milestones.append(f'WARNING: Volume {vol!r} looks Arabic, but 1837–1851 GRO indexes used Roman numerals (I–XXVII). Verify volume format.')
    elif 1852 <= year <= 1946:
        milestones.append('1852–1946 Arabic+letter volumes (1a–11b): On 1 January 1852, GRO renumbered all Registration Districts from Roman numerals to Arabic+letter codes.')
        if vol and ROMAN_NUMERAL_RE.match(vol):
            milestones.append(f'WARNING: Volume {vol!r} looks Roman, but 1852+ GRO indexes used Arabic+letter volumes (e.g., 8b, 10a).')
    elif year >= 1947:
        milestones.append('Post-1946 volume system (later reorganized in 1974; quarterly indexing replaced by annual/monthly in 1984).')

    if event == 'birth':
        if year > 1911 or (year == 1911 and q_norm in ('Q3', 'Q4')):
            milestones.append('Q3 1911+ Birth Index rule: Mother\'s maiden surname is printed directly in the GRO Birth Index.')
        else:
            milestones.append('Pre-Q3 1911 Birth Index: Mother\'s maiden surname is NOT printed in the FreeBMD/legacy quarterly index (though gro.gov.uk\'s modernized online birth index extracts mother\'s maiden name back to 1837!).')
    elif event == 'marriage':
        if year >= 1912:
            milestones.append('Q1 1912+ Marriage Index rule: Spouse surname is printed directly in the GRO Marriage Index (part of the 1911–1912 index reform).')
        else:
            milestones.append('Pre-1912 Marriage Index: Spouse surname is NOT printed; cross-match the exact year + quarter + district + volume + page to identify candidate spouses (usually 2 couples = 4 entries per page, or 1–2 on single-entry pages).')
    elif event == 'death':
        if year >= 1866:
            milestones.append('1866+ Death Index rule: Age at death (in years; months/weeks for infants in later formats) is printed in the GRO Death Index.')
        else:
            milestones.append('Pre-1866 Death Index (1837–1865): Age at death is NOT printed in legacy quarterly indexes (though gro.gov.uk\'s modernized online death index shows age at death back to 1837!).')
        if year >= 1969:
            milestones.append('1969+ Death Index rule: Exact date of birth is included in the GRO Death Index.')

    # £3 Digital Image availability on gro.gov.uk
    if event == 'birth' and 1837 <= year <= 1924:
        digital_image = 'AVAILABLE_3_GBP_DIGITAL_IMAGE: Eligible for instant £3 digital image download on gro.gov.uk (1837–1924 births, subject to rolling 100-year privacy rule).'
    elif event == 'death' and 1837 <= year <= 1957:
        digital_image = 'AVAILABLE_3_GBP_DIGITAL_IMAGE: Eligible for instant £3 digital image download on gro.gov.uk (1837–1957 deaths).'
    elif event == 'marriage':
        digital_image = 'PAPER_CERTIFICATE_ONLY: GRO does NOT currently offer £3 digital images for marriages; order paper certificate (£12.50) via gro.gov.uk or local register office.'
    else:
        digital_image = 'PDF_OR_PAPER_CERTIFICATE: Outside current £3 digital image window (check gro.gov.uk for £8 PDF or £12.50 paper certificate availability).'

    return {
        'jurisdiction': 'England & Wales (General Register Office)',
        'status': 'VALID_GRO_REFERENCE',
        'event': event,
        'year': year,
        'quarter': q_norm or None,
        'quarter_abbrev': q_abbrev or None,
        'registration_months': q_months or None,
        'district': district or None,
        'volume': vol or None,
        'page': page or None,
        'event_window_note': event_window_notes.get(q_norm, 'Specify --quarter (Q1/Q2/Q3/Q4) for 42-day registration lag guidance.'),
        'gro_digital_image_status': digital_image,
        'historical_rules': milestones,
        'ordering_urls': {
            'gro_official': 'https://www.gro.gov.uk/gro/content/certificates/',
            'freebmd_index': 'https://www.freebmd.org.uk/cgi/search.pl',
        },
    }


# ---------------------------------------------------------------------------
# 5. Deterministic: Pre-1752 Julian / Old Style Double-Dating & Regnal Years
# ---------------------------------------------------------------------------

MONTH_NAMES = {
    'jan': 1, 'january': 1, 'feb': 2, 'february': 2, 'mar': 3, 'march': 3,
    'apr': 4, 'april': 4, 'may': 5, 'jun': 6, 'june': 6,
    'jul': 7, 'july': 7, 'aug': 8, 'august': 8, 'sep': 9, 'sept': 9, 'september': 9,
    'oct': 10, 'october': 10, 'nov': 11, 'november': 11, 'dec': 12, 'december': 12,
}

# (canonical_abbr, aliases, monarch_name, start_date_tuple, end_date_tuple, note)
# Dates are historical/New-Style-year-adjusted calendar dates (Julian prior to 1752-09-14)
REGNAL_MONARCHS = [
    ('Wm I', ['wm i', 'william i', 'william 1', 'will i', 'william the conqueror'], 'William I', (1066, 10, 14), (1087, 9, 9), 'Reigned from coronation/Battle of Hastings; traditional accession 25 Dec 1066 also used in some charters (14 Oct/25 Dec).'),
    ('Wm II', ['wm ii', 'william ii', 'william 2', 'will ii', 'william rufus'], 'William II', (1087, 9, 26), (1100, 8, 2), ''),
    ('Hen I', ['hen i', 'henry i', 'henry 1'], 'Henry I', (1100, 8, 5), (1135, 12, 1), ''),
    ('Steph', ['steph', 'stephen'], 'Stephen', (1135, 12, 26), (1154, 10, 25), ''),
    ('Hen II', ['hen ii', 'henry ii', 'henry 2'], 'Henry II', (1154, 12, 19), (1189, 7, 6), ''),
    ('Rich I', ['rich i', 'ric i', 'richard i', 'richard 1'], 'Richard I', (1189, 9, 3), (1199, 4, 6), ''),
    ('John', ['john', 'joh'], 'John', (1199, 5, 27), (1216, 10, 19), 'Note: King John\'s regnal years began on Ascension Day (movable feast) rather than fixed 27 May!'),
    ('Hen III', ['hen iii', 'henry iii', 'henry 3'], 'Henry III', (1216, 10, 28), (1272, 11, 16), ''),
    ('Edw I', ['edw i', 'edward i', 'edward 1'], 'Edward I', (1272, 11, 20), (1307, 7, 7), ''),
    ('Edw II', ['edw ii', 'edward ii', 'edward 2'], 'Edward II', (1307, 7, 8), (1327, 1, 20), ''),
    ('Edw III', ['edw iii', 'edward iii', 'edward 3'], 'Edward III', (1327, 1, 25), (1377, 6, 21), ''),
    ('Rich II', ['rich ii', 'ric ii', 'richard ii', 'richard 2'], 'Richard II', (1377, 6, 22), (1399, 9, 29), ''),
    ('Hen IV', ['hen iv', 'henry iv', 'henry 4'], 'Henry IV', (1399, 9, 30), (1413, 3, 20), ''),
    ('Hen V', ['hen v', 'henry v', 'henry 5'], 'Henry V', (1413, 3, 21), (1422, 8, 31), ''),
    ('Hen VI', ['hen vi', 'henry vi', 'henry 6'], 'Henry VI', (1422, 9, 1), (1461, 3, 4), 'First reign 1422–1461 (briefly restored Oct 1470–Apr 1471 as year 49).'),
    ('Edw IV', ['edw iv', 'edward iv', 'edward 4'], 'Edward IV', (1461, 3, 4), (1483, 4, 9), ''),
    ('Edw V', ['edw v', 'edward v', 'edward 5'], 'Edward V', (1483, 4, 9), (1483, 6, 25), ''),
    ('Rich III', ['rich iii', 'ric iii', 'richard iii', 'richard 3'], 'Richard III', (1483, 6, 26), (1485, 8, 22), ''),
    ('Hen VII', ['hen vii', 'henry vii', 'henry 7'], 'Henry VII', (1485, 8, 22), (1509, 4, 21), ''),
    ('Hen VIII', ['hen viii', 'henry viii', 'henry 8'], 'Henry VIII', (1509, 4, 22), (1547, 1, 28), ''),
    ('Edw VI', ['edw vi', 'edward vi', 'edward 6'], 'Edward VI', (1547, 1, 28), (1553, 7, 6), ''),
    ('Mary', ['mary', 'mary i', 'mar'], 'Mary I', (1553, 7, 19), (1558, 11, 17), 'Year 1 ran 19 Jul 1553 (proclaimed) to 5 Jul 1554 (anniversary of Edward VI\'s death); married Philip 25 Jul 1554 (Ph & M).'),
    ('Ph & M', ['ph & m', 'philip and mary', 'philip & mary', 'p & m'], 'Philip & Mary', (1554, 7, 25), (1558, 11, 17), 'Dual regnal years: 1 & 2 Ph & M (25 Jul 1554–5 Jul 1555), 2 & 3 (6 Jul 1555–5 Jul 1556), 3 & 4 (6 Jul 1556–5 Jul 1557), 4 & 5 (6 Jul 1557–5 Jul 1558), 5 & 6 (6 Jul–17 Nov 1558).'),
    ('Eliz I', ['eliz i', 'eliz', 'elizabeth i', 'elizabeth 1'], 'Elizabeth I', (1558, 11, 17), (1603, 3, 24), ''),
    ('Jas I', ['jas i', 'jac i', 'james i', 'james 1'], 'James I (VI of Scotland)', (1603, 3, 24), (1625, 3, 27), 'In Scotland, James VI acceded 24 Jul 1567; in England/Wales/Ireland, James I acceded 24 Mar 1602/3 (24 Mar 1603 NS).'),
    ('Chas I', ['chas i', 'cha i', 'car i', 'charles i', 'charles 1'], 'Charles I', (1625, 3, 27), (1649, 1, 30), ''),
    ('Chas II', ['chas ii', 'cha ii', 'car ii', 'charles ii', 'charles 2'], 'Charles II', (1649, 1, 30), (1685, 2, 6), 'Upon the 1660 Restoration, Charles II backdated his reign to 30 Jan 1649 (1648/9 OS), so 29 May 1660 was 12 Chas II (skipping Commonwealth 1649–1660 in regnal numbering).'),
    ('Jas II', ['jas ii', 'jac ii', 'james ii', 'james 2'], 'James II (VII of Scotland)', (1685, 2, 6), (1688, 12, 11), ''),
    ('Wm & Mary', ['wm & mary', 'wm & m', 'w & m', 'william & mary', 'william and mary'], 'William & Mary', (1689, 2, 13), (1694, 12, 27), 'Joint reign 13 Feb 1689 – 27 Dec 1694 (years 1–6 Wm & Mary); after Mary II died 28 Dec 1694, William III continued counting from 13 Feb.'),
    ('Wm III', ['wm iii', 'will iii', 'william iii', 'william 3'], 'William III', (1689, 2, 13), (1702, 3, 8), 'Counted from 13 Feb 1689 (sole ruler from 28 Dec 1694 in year 6 through year 14 ending 8 Mar 1702).'),
    ('Anne', ['anne', 'ann'], 'Anne', (1702, 3, 8), (1714, 8, 1), ''),
    ('Geo I', ['geo i', 'geo 1', 'george i', 'george 1'], 'George I', (1714, 8, 1), (1727, 6, 11), ''),
    ('Geo II', ['geo ii', 'geo 2', 'george ii', 'george 2'], 'George II', (1727, 6, 11), (1760, 10, 25), 'Calendar (New Style) Act 1750 enacted during 24 Geo II; 2 Sep 1752 was followed by 14 Sep 1752 (26 Geo II).'),
    ('Geo III', ['geo iii', 'geo 3', 'george iii', 'george 3'], 'George III', (1760, 10, 25), (1820, 1, 29), ''),
    ('Geo IV', ['geo iv', 'geo 4', 'george iv', 'george 4'], 'George IV', (1820, 1, 29), (1830, 6, 26), ''),
    ('Wm IV', ['wm iv', 'will iv', 'william iv', 'william 4'], 'William IV', (1830, 6, 26), (1837, 6, 20), ''),
    ('Vict', ['vict', 'vic', 'victoria'], 'Victoria', (1837, 6, 20), (1901, 1, 22), ''),
    ('Edw VII', ['edw vii', 'edward vii', 'edward 7'], 'Edward VII', (1901, 1, 22), (1910, 5, 6), ''),
    ('Geo V', ['geo v', 'geo 5', 'george v', 'george 5'], 'George V', (1910, 5, 6), (1936, 1, 20), ''),
    ('Edw VIII', ['edw viii', 'edward viii', 'edward 8'], 'Edward VIII', (1936, 1, 20), (1936, 12, 11), ''),
    ('Geo VI', ['geo vi', 'geo 6', 'george vi', 'george 6'], 'George VI', (1936, 12, 11), (1952, 2, 6), ''),
    ('Eliz II', ['eliz ii', 'elizabeth ii', 'elizabeth 2'], 'Elizabeth II', (1952, 2, 6), (2022, 9, 8), ''),
    ('Chas III', ['chas iii', 'cha iii', 'charles iii', 'charles 3'], 'Charles III', (2022, 9, 8), (2099, 12, 31), ''),
]


def _julian_to_jdn(y: int, m: int, d: int) -> int:
    a = (14 - m) // 12
    y_adj = y + 4800 - a
    m_adj = m + 12 * a - 3
    return d + (153 * m_adj + 2) // 5 + 365 * y_adj + y_adj // 4 - 32083


def _jdn_to_gregorian(jdn: int) -> datetime.date:
    return datetime.date.fromordinal(jdn - 1721425)


def _lookup_regnal_year(regnal_str: str) -> dict:
    s = re.sub(r'\s+', ' ', regnal_str.strip()).replace('.', '')
    # Handle "1 & 2 Ph & M" or "14 Eliz I" or "3 Chas II"
    m = re.match(r'^(\d+)(?:\s*&\s*\d+)?\s+(.+)$', s, re.I)
    if not m:
        raise ValueError(f'Could not parse regnal year {regnal_str!r}; example: "14 Eliz I", "3 Chas II", "22 Vict"')
    reg_num = int(m.group(1))
    monarch_q = m.group(2).strip().lower()

    matched = None
    for row in REGNAL_MONARCHS:
        abbr, aliases, *_ = row
        if monarch_q == abbr.lower() or monarch_q in aliases:
            matched = row
            break
    if not matched:
        raise ValueError(f'Unknown monarch {m.group(2)!r}; examples: Eliz I, Jas I, Chas I, Chas II, Wm & Mary, Anne, Geo III, Vict')

    abbr, _, full_name, (sy, sm, sd), (ey, em, ed), note = matched
    max_years = ey - sy + 1
    if reg_num < 1 or reg_num > max_years:
        raise ValueError(f'Regnal year {reg_num} out of range for {full_name} ({sy}–{ey}, max ~{max_years})')

    y1 = sy + reg_num - 1
    start_str = f'{y1:04d}-{sm:02d}-{sd:02d}'
    y2 = y1 + 1
    # End is day before next anniversary or end of reign
    try:
        next_anniv = datetime.date(y2, sm, sd) - datetime.timedelta(days=1)
    except ValueError:
        # Feb 29 edge case
        next_anniv = datetime.date(y2, sm, sd - 1)
    reign_end = datetime.date(ey, em, ed)
    actual_end = min(next_anniv, reign_end)
    end_str = actual_end.isoformat()

    # Double-date note if pre-1752 Lady Day spans Jan 1 - Mar 24
    os_note = ''
    if actual_end.year < 1752 and (actual_end.month < 3 or (actual_end.month == 3 and actual_end.day <= 24)):
        os_note = f'Old Style (Lady Day) legal years in England/Wales for Jan 1–Mar 24 within this span read one year lower (e.g. Feb {actual_end.year - 1}/{str(actual_end.year)[-2:]}).'

    return {
        'mode': 'regnal_year_lookup',
        'input': regnal_str,
        'monarch': full_name,
        'canonical_abbreviation': abbr,
        'regnal_year': reg_num,
        'reign_span': f'{sy:04d}-{sm:02d}-{sd:02d} to {ey:04d}-{em:02d}-{ed:02d}',
        'regnal_year_start': start_str,
        'regnal_year_end': end_str,
        'historical_year_span': f'{y1}–{actual_end.year}' if y1 != actual_end.year else str(y1),
        'old_style_note': os_note or None,
        'monarch_note': note or None,
    }


def _parse_uk_date(date_str: str) -> tuple[int, int | None, int, int]:
    """Parse '14 Feb 1684/5', '1684-02-14', '14/02/1684/5', etc. -> (year_a, year_b_or_None, month, day)."""
    s = date_str.strip()
    # Pattern 1: YYYY-MM-DD or YYYY/YY-MM-DD
    m = re.match(r'^(\d{4})(?:/(\d{1,4}))?-(\d{1,2})-(\d{1,2})$', s)
    if m:
        ya = int(m.group(1))
        yb = _resolve_double_year(ya, m.group(2)) if m.group(2) else None
        return ya, yb, int(m.group(3)), int(m.group(4))

    # Pattern 2: DD Mon YYYY(/YY)
    m = re.match(r'^(\d{1,2})\s+([A-Za-z]+)\.?\s+(\d{4})(?:/(\d{1,4}))?$', s)
    if m:
        day = int(m.group(1))
        mon_k = m.group(2).lower()
        if mon_k not in MONTH_NAMES:
            raise ValueError(f'Unknown month {m.group(2)!r}')
        ya = int(m.group(3))
        yb = _resolve_double_year(ya, m.group(4)) if m.group(4) else None
        return ya, yb, MONTH_NAMES[mon_k], day

    # Pattern 3: DD/MM/YYYY(/YY)
    m = re.match(r'^(\d{1,2})/(\d{1,2})/(\d{4})(?:/(\d{1,4}))?$', s)
    if m:
        day, mon, ya = int(m.group(1)), int(m.group(2)), int(m.group(3))
        yb = _resolve_double_year(ya, m.group(4)) if m.group(4) else None
        return ya, yb, mon, day

    raise ValueError(f'Unsupported date format {date_str!r}; use "14 Feb 1684/5", "14 Feb 1684", or "1684-02-14".')


def _resolve_double_year(ya: int, suffix: str) -> int:
    if len(suffix) == 4:
        return int(suffix)
    if len(suffix) == 2:
        century = (ya // 100) * 100
        cand = century + int(suffix)
        return cand if cand >= ya else cand + 100
    if len(suffix) == 1:
        decade = (ya // 10) * 10
        cand = decade + int(suffix)
        return cand if cand >= ya else cand + 10
    raise ValueError(f'Invalid double-year suffix /{suffix}')


def cmd_uk_date_convert(args: argparse.Namespace) -> dict:
    if args.regnal:
        return _lookup_regnal_year(args.regnal)
    if not args.date:
        raise ValueError('Provide --date (e.g. "14 Feb 1684/5") or --regnal (e.g. "14 Eliz I")')

    jurisdiction = args.jurisdiction.lower()
    ya, yb, month, day = _parse_uk_date(args.date)
    if not (1 <= month <= 12) or not (1 <= day <= 31):
        raise ValueError(f'Invalid month/day in {args.date!r}')

    is_lady_day_window = (month in (1, 2)) or (month == 3 and day <= 24)
    scottish_jan1 = jurisdiction == 'scotland'

    warnings: list[str] = []
    if yb is not None:
        if yb != ya + 1:
            warnings.append(f'Double-date {ya}/{yb} is unusual (expected {ya}/{ya + 1}).')
        if not is_lady_day_window:
            warnings.append('Double-dating (/year) normally applies ONLY between 1 January and 24 March!')
        old_style_year = ya
        historical_year = yb
    else:
        if ya < 1752 and is_lady_day_window:
            if scottish_jan1 and ya >= 1600:
                old_style_year = ya
                historical_year = ya
                warnings.append(
                    'SCOTLAND 1600 RULE: Scotland moved New Year\'s Day to 1 January in 1600 (Act of Privy Council, Dec 1599). '
                    f'Thus {day:02d}/{month:02d}/{ya} in a Scottish parish register is already historical year {ya} (NOT {ya + 1}), '
                    'unlike England/Wales!'
                )
            else:
                old_style_year = ya
                historical_year = ya + 1
                warnings.append(
                    f'LADY DAY TRAP (England/Wales/Ireland pre-1752, Scotland pre-1600): New Year\'s Day was 25 March! '
                    f'If {args.date!r} came from a contemporary Old Style register, the historical (Jan-1) year is {ya + 1} (written {ya}/{str(ya + 1)[-2:]}).'
                )
        else:
            old_style_year = ya
            historical_year = ya

    # Check 1751 English short year & 1752 11-day Gregorian skip
    if not scottish_jan1 and ya == 1751 and is_lady_day_window and yb is None:
        warnings.append(
            '1751 SHORT-YEAR ANOMALY: In England & Wales, 24 March 1750/1 was followed by 25 March 1751, and 31 Dec 1751 was followed by 1 Jan 1752 — '
            'there was NO "Jan 1 – Mar 24, 1751" in the legal calendar (only 1750/1)!'
        )

    if historical_year == 1752 and month == 9 and 3 <= day <= 13:
        return {
            'mode': 'calendar_conversion',
            'input_date': args.date,
            'jurisdiction': jurisdiction,
            'status': 'SKIPPED_1752_GREGORIAN_TRANSITION',
            'error_note': (
                'INVALID BRITISH DATE: Under the Calendar (New Style) Act 1750, Wednesday 2 September 1752 was followed immediately '
                'by Thursday 14 September 1752 across England, Wales, Scotland, and Ireland. Dates 3–13 September 1752 did not exist!'
            ),
        }

    # Julian -> Gregorian calculation for dates before 14 Sep 1752
    pre_gregorian = (
        historical_year < 1752
        or (historical_year == 1752 and (month < 9 or (month == 9 and day <= 2)))
    )
    if pre_gregorian:
        jdn = _julian_to_jdn(historical_year, month, day)
        greg_date = _jdn_to_gregorian(jdn)
        day_shift = (greg_date - datetime.date(historical_year, month, day)).days
        calendar_note = (
            f'Julian (Old Style) date; Gregorian (New Style) equivalent is {greg_date.isoformat()} '
            f'(+{day_shift} days).'
        )
        greg_iso = greg_date.isoformat()
        julian_iso = f'{historical_year:04d}-{month:02d}-{day:02d}'
    else:
        calendar_note = 'Gregorian (New Style) date (Britain & Ireland adopted Gregorian calendar on 14 September 1752).'
        greg_iso = f'{historical_year:04d}-{month:02d}-{day:02d}'
        julian_iso = None

    return {
        'mode': 'calendar_conversion',
        'input_date': args.date,
        'jurisdiction': jurisdiction,
        'old_style_legal_year': old_style_year,
        'historical_jan1_year': historical_year,
        'double_dated_notation': f'{old_style_year}/{str(historical_year)[-2:]}' if old_style_year != historical_year else None,
        'julian_historical_iso': julian_iso,
        'gregorian_new_style_iso': greg_iso,
        'calendar_note': calendar_note,
        'warnings': warnings,
    }


# ---------------------------------------------------------------------------
# 6. Deterministic: UK, Wales, Scotland & Crown Dependencies Archival Router
# ---------------------------------------------------------------------------

def cmd_route_uk(args: argparse.Namespace) -> dict:
    jur = args.jurisdiction.lower()
    y_from = args.year_from
    y_to = args.year_to
    rec_type = args.record_type.lower()
    surname = (args.surname or '').strip()
    county = (args.county or '').strip()

    routes: list[dict] = []
    traps: list[str] = []

    def in_span(a: int, b: int) -> bool:
        return not (y_to < a or y_from > b)

    # 1. Civil Registration & Parish / Non-Conformist
    if rec_type in ('all', 'vital', 'parish', 'nonconformist'):
        if jur in ('england', 'wales', 'uk'):
            if in_span(1837, 2026):
                routes.append({
                    'jurisdiction': 'England & Wales',
                    'record_class': 'GRO Civil Registration (Births, Marriages, Deaths)',
                    'coverage': '1 July 1837 – present',
                    'primary_repos': ['gro.gov.uk (£3 digital images: Births 1837–1924, Deaths 1837–1957)', 'FreeBMD (freebmd.org.uk)'],
                    'notes': 'Q3 1911 added mother\'s maiden name to Birth Index; Q1 1912 added spouse surname to Marriage Index; 1866 added age at death; 1852 district renumbering.',
                })
            if in_span(1538, 1900):
                routes.append({
                    'jurisdiction': 'England & Wales',
                    'record_class': 'Anglican Parish Registers & Bishop\'s Transcripts (BTs)',
                    'coverage': '1538+ (Hardwicke\'s Marriage Act 1754; Rose\'s Act printed forms 1813)',
                    'primary_repos': ['County Record Offices', 'FreeREG (freereg.org.uk)', 'FamilySearch / Ancestry / Findmypast'],
                    'notes': 'Always check Bishop\'s Transcripts when original parish registers have gaps or illegible entries; check Pre-1752 Lady Day double-dating!',
                })
            if in_span(1640, 1857):
                routes.append({
                    'jurisdiction': 'England & Wales',
                    'record_class': 'Non-Conformist, Quaker & Roman Catholic Registers (TNA RG 4 / RG 5 / RG 6 / RG 8)',
                    'coverage': 'c. 1640–1837 (and 1837–1857 RG 8)',
                    'primary_repos': ['The National Archives (Kew) RG 4, RG 5, RG 6 (Quakers), RG 8', 'BMDRegisters / FamilySearch'],
                    'notes': 'Baptists, Independents, Presbyterians, Methodists, and Quakers surrendered ~7,000+ registers to the Crown in 1840/1857; missing from Anglican parish books!',
                })

        if jur in ('wales', 'uk'):
            traps.append(
                'WELSH PATRONYMICS FIREWALL (ap / ferch / ab): Fixed hereditary surnames in rural Wales did NOT stabilize until the late 1700s–1830s! '
                'A grandfather named Evan ap Rhys could have a son John Evans or John Price (ap Rhys -> Price), and a grandson David Jones. '
                'Use patronymic chains, parish/farm names, and National Library of Wales (NLW) pre-1858 probates instead of surname-only searches.'
            )
            routes.append({
                'jurisdiction': 'Wales',
                'record_class': 'National Library of Wales (NLW) — Probate, Bishop\'s Transcripts, Tithe Maps & Welsh Newspapers Online',
                'coverage': '1540s–1919',
                'primary_repos': ['library.wales (Welsh Probate Indexes pre-1858)', 'newspapers.library.wales (free 1804–1919 Welsh newspapers)', 'Great Sessions 1542–1830'],
                'notes': 'Pre-1858 Welsh diocesan wills (Bangor, St Asaph, St Davids, Llandaff, Brecon, Hawarden) are centralized and indexed free at NLW.',
            })

        if jur in ('scotland', 'uk'):
            if in_span(1855, 2026):
                routes.append({
                    'jurisdiction': 'Scotland',
                    'record_class': 'Statutory Civil Registration (NRS / ScotlandsPeople)',
                    'coverage': '1 January 1855 – present (includes "1855 Golden Year" extra columns!)',
                    'primary_repos': ['scotlandspeople.gov.uk (pay-per-view credits for images, free index search)'],
                    'notes': '1855 Golden Year records parents\' ages/birthplaces/marriage + children count; 1855/1861+ Births give parents\' marriage date & place; 1855+ Deaths give mother\'s maiden surname.',
                })
            if in_span(1553, 1854):
                routes.append({
                    'jurisdiction': 'Scotland',
                    'record_class': 'Church of Scotland Old Parish Registers (OPRs), Kirk Session Minutes & Irregular Border Marriages',
                    'coverage': '1553–1854',
                    'primary_repos': ['scotlandspeople.gov.uk (OPRs & Kirk Session minutes)', 'Gretna Green / Coldstream / Lamberton irregular marriage registers'],
                    'notes': 'Scottish OPRs often omit burials/deaths and sometimes omit mothers\' names; check Kirk Session minutes (discipline, bastardy, poor relief) and non-Established Secession/Free Church registers.',
                })

        if jur in ('channel-islands', 'uk'):
            routes.append({
                'jurisdiction': 'Channel Islands (Jersey, Guernsey, Alderney, Sark)',
                'record_class': 'Separate Bailiwick Civil & Norman-French Parish Registers',
                'coverage': 'Parish 1540s+; Civil: Guernsey 1840+, Jersey 1842+',
                'primary_repos': ['Jersey Archive (jerseyheritage.org)', 'Guernsey Greffe & Priaulx Library (priaulxlibrary.co.uk)'],
                'notes': 'NOT part of England & Wales GRO! Records are often in French; married women are frequently indexed under their maiden surname.',
            })

        if jur in ('isle-of-man', 'uk'):
            routes.append({
                'jurisdiction': 'Isle of Man',
                'record_class': 'Manx Civil Registration & Parish Registers',
                'coverage': 'Parish 1598+; Civil: Marriages 1849 (dissident)/1884, Births & Deaths 1878+',
                'primary_repos': ['Manx National Heritage / iMuseum (imuseum.im)', 'Manx Museum Library, Douglas'],
                'notes': 'NOT part of England & Wales GRO! Watch for Manx Gaelic Q/K/C surname prefixes (Quayle, Quirk, Kewley, Kelly = Mac + vowel/C).',
            })

    # 2. Censuses & 1939 Register
    if rec_type in ('all', 'census'):
        if in_span(1841, 1921):
            routes.append({
                'jurisdiction': jur.upper(),
                'record_class': 'UK Decennial Censuses (1841–1921)',
                'coverage': '1841, 1851, 1861, 1871, 1881, 1891, 1901, 1911, 1921 (1931 England/Wales destroyed in WWII 1942 fire; 1931 Scotland survived for 2031 release; 1941 none taken)',
                'primary_repos': ['The National Archives (1841–1921 E&W, Channel Islands, Isle of Man)', 'ScotlandsPeople (1841–1921 Scotland)', 'FreeCEN (freecen.org.uk)'],
                'notes': '1841 CENSUS TRAP: Ages 15+ were rounded DOWN to the nearest multiple of 5 (e.g., 29 -> 25), relationships to head were NOT stated, and birthplace only shows Y/N for same county or S/I/F!',
            })
            traps.append('1841 CENSUS AGE ROUNDING: Ages 15 and over in the 1841 Census were rounded DOWN to the nearest 5 (e.g., 34 recorded as 30). Never reject a match on a 4-year 1841 age gap!')
        if in_span(1939, 1945):
            if jur in ('england', 'wales', 'uk'):
                routes.append({
                    'jurisdiction': 'England & Wales',
                    'record_class': '1939 National Registration Register (29 September 1939)',
                    'coverage': 'Taken 29 Sep 1939 (closed <100 yrs unless death proved)',
                    'primary_repos': ['The National Archives RG 101 (via Findmypast / Ancestry)'],
                    'notes': 'Gives exact dates of birth! Later NHS surname changes (e.g., women\'s marriage surnames up to 1991) were annotated directly on the schedule.',
                })
            if jur in ('scotland', 'channel-islands', 'isle-of-man', 'uk'):
                routes.append({
                    'jurisdiction': 'Scotland / Channel Islands / Isle of Man (1939–1945)',
                    'record_class': 'Separate 1939/Occupation Registration Rules',
                    'coverage': '1939–1945',
                    'primary_repos': ['NRS Scotland (restricted access; not in RG 101)', 'Jersey Archive & Guernsey Island Archives (1940–1945 German Occupation Registration Cards w/ photos!)'],
                    'notes': 'England & Wales RG 101 does NOT cover Scotland, Isle of Man, or Channel Islands. Channel Islands German Occupation ID cards (1940–45) survive with photographs!',
                })

    # 3. Probate, Wills & Land
    if rec_type in ('all', 'probate', 'land'):
        if jur in ('england', 'wales', 'uk'):
            if in_span(1858, 2026):
                routes.append({
                    'jurisdiction': 'England & Wales',
                    'record_class': 'Principal Probate Registry Calendar (1858–present)',
                    'coverage': '12 January 1858 – present',
                    'primary_repos': ['probatesearch.service.gov.uk (free index + low-cost/digital ordering)', 'The Gazette (london/edinburgh/belfast statutory creditor notices)'],
                    'notes': 'Calendars give exact death date, last address, estate value, and executor/administrator names.',
                })
            if in_span(1384, 1858):
                routes.append({
                    'jurisdiction': 'England & Wales',
                    'record_class': 'Pre-1858 Ecclesiastical Probate (PCC PROB 11, PCY York, Consistory & Archdeaconry Courts)',
                    'coverage': '1384 – 11 January 1858',
                    'primary_repos': ['The National Archives PROB 11 (PCC)', 'Borthwick Institute York (PCY)', 'County Record Offices & NLW (local diocesan courts)'],
                    'notes': 'Note: TNA Discovery API (discovery.nationalarchives.gov.uk/API/search/v1/records) returned HTTP 503 during verification; search TNA Discovery web UI or local diocesan indexes directly.',
                })
        if jur in ('scotland', 'uk'):
            routes.append({
                'jurisdiction': 'Scotland',
                'record_class': 'Commissariot Testaments (1513–1823, CC), Sheriff Court Wills (1824+, SC) & Register of Sasines (1617+)',
                'coverage': '1513–present',
                'primary_repos': ['scotlandspeople.gov.uk (Wills & Testaments)', 'National Records of Scotland (Register of Sasines for heritable land transfers)'],
                'notes': 'Testament Testamentar = deceased left a will; Testament Dative = intestate inventory/executors. Sasines (1617+) record property transfers and marriage contracts involving land!',
            })

    # 4. Poor Law, Parish Chest & Military
    if rec_type in ('all', 'poor-law'):
        routes.append({
            'jurisdiction': jur.upper(),
            'record_class': 'Parish Chest & Poor Law Records (Settlement Examinations, Removal Orders, Bastardy Bonds, Apprenticeship Indentures, Workhouse PLU)',
            'coverage': '1662–1930 (Old Poor Law 1601–1834; New Poor Law Unions 1834–1930; Scottish Parochial Boards 1845+)',
            'primary_repos': ['County Record Offices (Parish Chests)', 'The National Archives MH 12 (Poor Law Union correspondence)', 'National Archives of Scotland / local archives (Scottish Poor Law Applications)'],
            'notes': '1662–1834 Settlement Examinations often contain gold-mine verbatim life histories naming birthplace, former masters, marriage date/place, and children\'s ages!',
        })

    if rec_type in ('all', 'military'):
        routes.append({
            'jurisdiction': 'United Kingdom & Empire',
            'record_class': 'Military, Naval & Merchant Marine Records (WO, ADM, BT)',
            'coverage': '1760s–1920s+',
            'primary_repos': [
                'TNA WO 97 (Chelsea Pensioner Discharge Papers 1760–1913 — gives exact parish of birth & physical description)',
                'TNA WO 363 / WO 364 (WWI Service & Pension Records; ~60% burned in 1940 Blitz)',
                'TNA WO 372 (WWI Medal Index Cards)',
                'TNA ADM 188 / ADM 139 (Royal Navy Continuous Service)',
                'The Gazette (officer commissions, promotions, gallantry awards — query via uk-gazette!)',
            ],
            'notes': 'Before 1883, check Militia & Yeomanry rolls alongside Regular Army WO 97; check CWGC (cwgc.org) via browser (WAF blocks automated CLI HTTP requests).',
        })

    return {
        'jurisdiction': jur,
        'year_span': {'from': y_from, 'to': y_to},
        'record_type': rec_type,
        'surname': surname or None,
        'county': county or None,
        'critical_traps': traps,
        'routes': routes,
        'recommended_live_cli_calls': [
            f'uv run scripts/uk_genealogy_cli.py uk-gazette --query "{surname or "SURNAME"}" --limit 20 --output /tmp/gazette.json',
            f'uv run scripts/uk_genealogy_cli.py dnb-search --query "{surname or "SURNAME"}" --limit 10 --output /tmp/dnb.json',
            f'uv run scripts/uk_genealogy_cli.py wikidata-uk --query "{surname or "PERSON NAME"}" --limit 5 --output /tmp/wikidata.json',
        ],
    }


def write_output(data: dict, path: str) -> None:
    out_abs = os.path.abspath(path)
    os.makedirs(os.path.dirname(out_abs), exist_ok=True)
    with open(out_abs, 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
        f.write('\n')
    print(f'Wrote {path}')


def main() -> None:
    parser = argparse.ArgumentParser(
        description='UK Genealogy CLI (England, Wales, Scotland, Channel Islands & Isle of Man)'
    )
    sub = parser.add_subparsers(dest='command', required=True)

    # uk-gazette
    p_gaz = sub.add_parser('uk-gazette', help='Query The Gazette (London, Edinburgh, Belfast, 1665-present) JSON API')
    p_gaz.add_argument('--query', required=True, help='Search query (surname, full name, company, town)')
    p_gaz.add_argument('--edition', default='all', choices=['all', 'london', 'edinburgh', 'belfast'], help='Gazette edition')
    p_gaz.add_argument('--start-year', type=int, default=None, help='Optional start year (YYYY)')
    p_gaz.add_argument('--end-year', type=int, default=None, help='Optional end year (YYYY)')
    p_gaz.add_argument('--page', type=int, default=1, help='Page number (default 1)')
    p_gaz.add_argument('--deceased-estates', action='store_true', help='Bias query toward deceased estate/creditor notices')
    p_gaz.add_argument('--name-change', action='store_true', help='Bias query toward statutory surname change notices')
    p_gaz.add_argument('--limit', type=int, default=20, help='Maximum records to return (1-100)')
    p_gaz.add_argument('--output', required=True, help='Output UTF-8 JSON file path')

    # dnb-search
    p_dnb = sub.add_parser('dnb-search', help='Search Dictionary of National Biography (1885-1900) via Wikisource API')
    p_dnb.add_argument('--query', default='', help='Search query (e.g. "Robert Burns" or "Cuthbertson")')
    p_dnb.add_argument('--page-title', default='', help='Exact Wikisource DNB page title to fetch extract directly')
    p_dnb.add_argument('--fetch-extract', action='store_true', help='Fetch full plain-text opening extract of top search hit')
    p_dnb.add_argument('--extract-chars', type=int, default=2400, help='Max characters for extract (default 2400)')
    p_dnb.add_argument('--limit', type=int, default=10, help='Maximum search hits (1-25)')
    p_dnb.add_argument('--output', required=True, help='Output UTF-8 JSON file path')

    # wikidata-uk
    p_wd = sub.add_parser('wikidata-uk', help='Query Wikidata structured UK biographical & ODNB/TNA/Parliament IDs')
    p_wd.add_argument('--query', required=True, help='Person name (e.g. "Robert Burns", "Mary Anning")')
    p_wd.add_argument('--limit', type=int, default=5, help='Maximum candidate entities (1-15)')
    p_wd.add_argument('--output', required=True, help='Output UTF-8 JSON file path')

    # gro-decode
    p_gro = sub.add_parser('gro-decode', help='Decode England & Wales GRO index references & Scotland statutory rules')
    p_gro.add_argument('--event', required=True, choices=['birth', 'marriage', 'death'], help='Vital event type')
    p_gro.add_argument('--year', type=int, required=True, help='Registration year (YYYY)')
    p_gro.add_argument('--quarter', default='', help='Quarter (Q1/Mar, Q2/Jun, Q3/Sep, Q4/Dec) for England & Wales')
    p_gro.add_argument('--volume', default='', help='GRO volume (e.g. XXI or 8b)')
    p_gro.add_argument('--page', default='', help='GRO page number')
    p_gro.add_argument('--district', default='', help='Registration district name')
    p_gro.add_argument('--jurisdiction', default='england-wales', choices=['england-wales', 'scotland'], help='Jurisdiction')
    p_gro.add_argument('--output', required=True, help='Output UTF-8 JSON file path')

    # uk-date-convert
    p_dt = sub.add_parser('uk-date-convert', help='Convert pre-1752 Lady Day double-dates & lookup English/British Regnal Years')
    p_dt.add_argument('--date', default='', help='Date string, e.g. "14 Feb 1684/5", "14 Feb 1684", "1752-09-02"')
    p_dt.add_argument('--jurisdiction', default='england-wales', choices=['england-wales', 'scotland', 'ireland'], help='Affects Jan 1 New Year transition (Scotland 1600 vs England/Wales/Ireland 1752)')
    p_dt.add_argument('--regnal', default='', help='Regnal year to decode, e.g. "14 Eliz I", "12 Chas II", "22 Vict"')
    p_dt.add_argument('--output', required=True, help='Output UTF-8 JSON file path')

    # route-uk
    p_rt = sub.add_parser('route-uk', help='Route UK, Wales, Scotland, Channel Islands & Isle of Man archival searches')
    p_rt.add_argument('--jurisdiction', default='uk', choices=['uk', 'england', 'wales', 'scotland', 'channel-islands', 'isle-of-man'], help='Target jurisdiction')
    p_rt.add_argument('--year-from', type=int, default=1700, help='Start year')
    p_rt.add_argument('--year-to', type=int, default=1950, help='End year')
    p_rt.add_argument('--record-type', default='all', choices=['all', 'vital', 'census', 'probate', 'parish', 'poor-law', 'nonconformist', 'military', 'land'], help='Record category')
    p_rt.add_argument('--surname', default='', help='Optional surname')
    p_rt.add_argument('--county', default='', help='Optional county / island / parish')
    p_rt.add_argument('--output', required=True, help='Output UTF-8 JSON file path')

    args = parser.parse_args()
    try:
        if args.command == 'uk-gazette':
            data = cmd_uk_gazette(args)
        elif args.command == 'dnb-search':
            if not args.query.strip() and not args.page_title.strip():
                raise ValueError('Provide --query or --page-title for dnb-search')
            data = cmd_dnb_search(args)
        elif args.command == 'wikidata-uk':
            data = cmd_wikidata_uk(args)
        elif args.command == 'gro-decode':
            data = cmd_gro_decode(args)
        elif args.command == 'uk-date-convert':
            data = cmd_uk_date_convert(args)
        elif args.command == 'route-uk':
            data = cmd_route_uk(args)
        else:
            raise ValueError(f'Unknown command {args.command}')
        write_output(data, args.output)
    except Exception as e:
        print(f'Error: {e}', file=sys.stderr)
        sys.exit(1)


if __name__ == '__main__':
    main()
