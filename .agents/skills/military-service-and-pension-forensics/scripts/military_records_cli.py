#!/usr/bin/env python3
# Copyright 2026 Jacob Cuthbertson (@ItsCuthulhu)
# Licensed under the Apache License, Version 2.0 (see LICENSE and NOTICE).
#
# /// script
# requires-python = ">=3.10"
# dependencies = []
# ///
"""Stdlib-only CLI for Military Service, Pension & Fire-Reconstruction Forensics.

Live verified HTTP 200 API subcommands:
  nara-search          Search US National Archives Catalog (/proxy/v3/records/search)
                       for Revolutionary War/War of 1812/Civil War/USCT pensions (RG 15),
                       service records (RG 94), WWII enlistment/casualties, MIA/POW files.
  uk-gazette-military  Search Official London, Edinburgh & Belfast Gazettes (1665-present)
                       for military commissions, promotions, casualties, and gallantry awards.
  ia-military          Search Internet Archive 40M+ digitized military rosters, regimental
                       histories, state adjutant-general reports, and inside-book OCR.
  wikidata-military    Resolve military personnel, ranks (P410), branches (P241), conflicts
                       (P607), awards (P166), family links, and TNA/ODNB/FindAGrave IDs.

Deterministic archival forensic subcommands:
  draft-eligibility        Compute every exact conscription, draft registration, and
                           war-pension window by birth year/date, country, and sex across
                           US, UK, Italy, France, Germany, Canada, and Australia.
  fire-reconstruction-plan Generate exact primary-source workaround stacks for the
                           1973 St. Louis NPRC Fire and 1940 UK Blitz Arnside Street Fire.

Stdlib-only, cross-process file-locked 1 req/s rate limit (/tmp/military_records_ratelimit.lock),
UTF-8 JSON output via --output.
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

LOCK_FILE = '/tmp/military_records_ratelimit.lock'
MIN_INTERVAL = 1.0
USER_AGENT = (
    'MilitaryServiceForensicsCLI/1.0 '
    '(https://github.com/ItIsCuthNotCup/genealogy-agent-skills; genealogy-research)'
)


def rate_limited_get(
    url: str,
    headers: dict[str, str] | None = None,
    timeout: int = 25,
    retries: int = 3,
) -> tuple[str, dict[str, str]]:
    """Perform HTTP GET with cross-process fcntl 1 req/s rate limit and exponential backoff."""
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
                resp_headers = {k.lower(): v for k, v in resp.headers.items()}
                body = resp.read().decode('utf-8', errors='replace')
                return body, resp_headers
        except urllib_error.HTTPError as e:
            if e.code in (429, 500, 502, 503, 504) and attempt < retries - 1:
                time.sleep(2 ** attempt)
                continue
            err_body = ''
            try:
                err_body = e.read().decode('utf-8', errors='replace')[:800]
            except OSError:
                err_body = str(e.reason)
            raise RuntimeError(f'HTTP {e.code} for {url}: {err_body}') from e
        except urllib_error.URLError as e:
            if attempt == retries - 1:
                raise RuntimeError(f'Connection error for {url}: {e}') from e
            time.sleep(2 ** attempt)
    raise RuntimeError(f'Exhausted retries for {url}')


def rate_limited_get_json(
    url: str,
    headers: dict[str, str] | None = None,
    timeout: int = 25,
) -> dict:
    """Fetch JSON over HTTP GET, verifying the response is actual JSON rather than an HTML shell."""
    hdrs = {'Accept': 'application/json'}
    if headers:
        hdrs.update(headers)
    text, resp_headers = rate_limited_get(url, headers=hdrs, timeout=timeout)
    ctype = resp_headers.get('content-type', '').lower()
    stripped = text.lstrip()
    if 'html' in ctype or stripped.startswith('<!doctype') or stripped.startswith('<html'):
        raise RuntimeError(
            f'Endpoint returned HTML instead of JSON (content-type={ctype!r}) for {url}'
        )
    return json.loads(text)


def strip_html(text: str | None) -> str:
    if not text:
        return ''
    cleaned = re.sub(r'<style[^>]*>.*?</style>', ' ', str(text), flags=re.S | re.I)
    cleaned = re.sub(r'<script[^>]*>.*?</script>', ' ', cleaned, flags=re.S | re.I)
    cleaned = re.sub(r'<[^>]+>', ' ', cleaned)
    return re.sub(r'\s+', ' ', html_lib.unescape(cleaned)).strip()


# ---------------------------------------------------------------------------
# 1. Live HTTP 200 API: US National Archives Catalog (/proxy/v3/records/search)
# ---------------------------------------------------------------------------

NARA_COMMON_RGS = {
    '15': 'Records of the Department of Veterans Affairs (Rev War, War of 1812, Mexican War, Civil War/USCT Pensions)',
    '24': 'Records of the Bureau of Naval Personnel',
    '94': "Records of the Adjutant General's Office (1780s-1917; Civil War CMSRs)",
    '127': 'Records of the U.S. Marine Corps',
    '163': 'Records of the Selective Service System (WWI/WWII Draft)',
    '389': 'Records of the Office of the Provost Marshal General (WWII POWs/Enemy Aliens)',
    '407': "Records of the Adjutant General's Office, 1917- (WWII Morning Reports, Casualty/Unit Records)",
}


def cmd_nara_search(args: argparse.Namespace) -> dict:
    """Query the live NARA Catalog /proxy/v3/records/search JSON endpoint."""
    params: dict[str, str] = {
        'limit': str(min(max(args.limit, 1), 100)),
        'page': str(max(args.page, 1)),
    }
    if args.naid:
        params['naId_is'] = str(args.naid).strip()
    elif args.query:
        params['q'] = args.query.strip()
    else:
        raise ValueError('Provide either --query or --naid for nara-search')

    if args.record_group:
        params['recordGroupNumber'] = str(args.record_group).strip()
    if args.online_only:
        params['availableOnline'] = 'true'
    if args.level:
        params['levelOfDescription'] = args.level.strip()

    url = 'https://catalog.archives.gov/proxy/v3/records/search?' + urllib_parse.urlencode(params)
    raw = rate_limited_get_json(url, timeout=30)

    hits_box = raw.get('body', {}).get('hits', {})
    total_obj = hits_box.get('total') or {}
    total_val = total_obj.get('value') if isinstance(total_obj, dict) else int(total_obj or 0)

    records = []
    for hit in (hits_box.get('hits') or [])[: args.limit]:
        rec = (hit.get('_source') or {}).get('record') or {}
        naid = rec.get('naId')
        ancestors = [
            {
                'naId': a.get('naId'),
                'title': a.get('title'),
                'level': a.get('levelOfDescription'),
            }
            for a in (rec.get('ancestors') or [])
        ]
        dig_objs = rec.get('digitalObjects') or []
        sample_objects = [
            {
                'objectId': obj.get('objectId'),
                'filename': obj.get('objectFilename'),
                'type': obj.get('objectType'),
                'designator': obj.get('objectDesignator'),
                'description': obj.get('objectDescription'),
                'url': obj.get('objectUrl'),
            }
            for obj in dig_objs[:5]
        ]
        microforms = [
            {
                'publication': m.get('microformPublicationId'),
                'title': m.get('note'),
            }
            for m in (rec.get('microformPublications') or [])
        ]
        records.append({
            'naId': naid,
            'catalog_url': f'https://catalog.archives.gov/id/{naid}' if naid else None,
            'title': rec.get('title'),
            'level_of_description': rec.get('levelOfDescription'),
            'scope_note': strip_html(rec.get('scopeAndContentNote'))[:600],
            'ancestors': ancestors,
            'microform_publications': microforms,
            'digital_objects_count': len(dig_objs),
            'sample_digital_objects': sample_objects,
        })

    return {
        'source': 'US National Archives Catalog (/proxy/v3/records/search)',
        'status': 'VERIFIED_LIVE_HTTP_200',
        'query_url': url,
        'query': args.query,
        'naid': args.naid,
        'record_group_filter': args.record_group,
        'record_group_note': NARA_COMMON_RGS.get(str(args.record_group or '').strip()),
        'total_found': total_val,
        'page': args.page,
        'returned': len(records),
        'records': records,
    }


# ---------------------------------------------------------------------------
# 2. Live HTTP 200 API: Official UK Gazettes (London, Edinburgh & Belfast)
# ---------------------------------------------------------------------------

def cmd_uk_gazette_military(args: argparse.Namespace) -> dict:
    """Query The Gazette JSON API for UK military commissions, honours, and casualties."""
    ed = (args.edition or 'all').strip().lower()
    ed_map = {
        'all': '',
        'london': 'London',
        'edinburgh': 'Edinburgh',
        'belfast': 'Belfast',
    }
    if ed not in ed_map:
        raise ValueError(f'Invalid edition {args.edition!r}; choose all, london, edinburgh, or belfast')

    params: dict[str, str] = {
        'text': args.query.strip(),
        'results-page-size': str(min(max(args.limit, 1), 100)),
        'results-page': str(max(args.page, 1)),
    }
    if ed_map[ed]:
        params['edition'] = ed_map[ed]
    if args.start_year:
        params['start-publish-date'] = f'{args.start_year:04d}-01-01'
    if args.end_year:
        params['end-publish-date'] = f'{args.end_year:04d}-12-31'
    if args.categorycode:
        params['categorycode'] = args.categorycode.strip()

    endpoint = (
        'https://www.thegazette.co.uk/awards-and-accreditation/notice/data.json'
        if args.awards_only
        else 'https://www.thegazette.co.uk/all-notices/notice/data.json'
    )
    url = f'{endpoint}?{urllib_parse.urlencode(params)}'
    raw = rate_limited_get_json(url, timeout=25)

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
        cat = e.get('category')
        cat_term = cat.get('@term') if isinstance(cat, dict) else None
        records.append({
            'id': e.get('id'),
            'title': e.get('title'),
            'published': e.get('published'),
            'category': cat_term,
            'notice_code': e.get('f:notice-code'),
            'pdf_url': pdf_url,
            'snippet': strip_html(e.get('content'))[:650],
        })

    return {
        'source': 'The Gazette (Official London, Edinburgh & Belfast Gazettes, 1665-present)',
        'status': 'VERIFIED_LIVE_HTTP_200',
        'endpoint': 'awards-and-accreditation' if args.awards_only else 'all-notices',
        'query_url': url,
        'query': args.query.strip(),
        'edition': ed,
        'date_filter': {'start_year': args.start_year, 'end_year': args.end_year},
        'category_filter': args.categorycode or None,
        'historical_note': (
            'Historical 18th-mid-20th century digitized Gazette pages often carry category=null; '
            'omit --categorycode when searching WWI/WWII/Boer War commissions and casualties.'
        ),
        'total_found': int(raw.get('f:total', len(records))),
        'page': args.page,
        'returned': len(records),
        'records': records,
    }


# ---------------------------------------------------------------------------
# 3. Live HTTP 200 API: Internet Archive Military Rosters & Inside-Book OCR
# ---------------------------------------------------------------------------

def _ia_catalog_search(query: str, raw_mode: bool, limit: int) -> dict:
    expr = (
        query
        if raw_mode
        else f'({query}) AND (military OR regiment OR roster OR pension OR adjutant OR veterans) AND mediatype:texts'
    )
    params_list = [
        ('q', expr),
        ('fl[]', 'identifier'),
        ('fl[]', 'title'),
        ('fl[]', 'creator'),
        ('fl[]', 'year'),
        ('fl[]', 'subject'),
        ('rows', str(min(max(limit, 1), 100))),
        ('output', 'json'),
    ]
    url = 'https://archive.org/advancedsearch.php?' + urllib_parse.urlencode(params_list)
    raw = rate_limited_get_json(url, timeout=25)
    resp = raw.get('response', {})
    items = []
    for d in (resp.get('docs') or [])[:limit]:
        ident = d.get('identifier')
        items.append({
            'identifier': ident,
            'title': d.get('title'),
            'creator': d.get('creator'),
            'year': d.get('year'),
            'subject': d.get('subject'),
            'url': f'https://archive.org/details/{ident}' if ident else None,
        })
    return {
        'source': 'Internet Archive Advanced Search Catalog (Military Texts & Rosters)',
        'status': 'VERIFIED_LIVE_HTTP_200',
        'mode': 'catalog',
        'query_url': url,
        'query': expr,
        'total_found': resp.get('numFound', len(items)),
        'returned': len(items),
        'records': items,
    }


def cmd_ia_military(args: argparse.Namespace) -> dict:
    """Search Internet Archive military rosters, regimental histories, and inside-book OCR."""
    q = args.query.strip()
    mode = (args.mode or 'fts').strip().lower()

    if mode == 'fts':
        mil_terms = ('regiment', 'roster', 'pension', 'adjutant', 'infantry', 'cavalry', 'artillery', 'war')
        if args.raw or any(t in q.lower() for t in mil_terms):
            user_query = q
        else:
            user_query = f'{q} regiment'
        params = {
            'service_backend': 'fts',
            'hits_per_page': str(min(max(args.limit, 5), 50)),
            'user_query': user_query,
        }
        url = 'https://archive.org/services/search/beta/page_production/?' + urllib_parse.urlencode(params)
        try:
            raw = rate_limited_get_json(url, timeout=30)
            hits_box = raw.get('response', {}).get('body', {}).get('hits', {})
            items = []
            for h in (hits_box.get('hits') or [])[: args.limit]:
                fields = h.get('fields') or {}
                ident = fields.get('identifier') or h.get('id', '')
                items.append({
                    'identifier': ident,
                    'title': fields.get('title'),
                    'creator': fields.get('creator'),
                    'date': fields.get('date') or fields.get('year'),
                    'url': f'https://archive.org/details/{ident}' if ident else None,
                    'ocr_snippets': [strip_html(s) for s in (h.get('highlight') or {}).get('text', [])[:3]],
                })
            return {
                'source': 'Internet Archive Full-Text Inside-Book OCR (Military Rosters & Histories)',
                'status': 'VERIFIED_LIVE_HTTP_200',
                'mode': 'fts',
                'query_url': url,
                'query': user_query,
                'total_found': hits_box.get('total', len(items)),
                'returned': len(items),
                'records': items,
            }
        except RuntimeError as fts_err:
            res = _ia_catalog_search(q, args.raw, args.limit)
            res['fallback_from_fts'] = str(fts_err)[:240]
            return res

    if mode == 'catalog':
        return _ia_catalog_search(q, args.raw, args.limit)

    raise ValueError(f'Invalid mode {args.mode!r}; choose fts or catalog')


# ---------------------------------------------------------------------------
# 4. Live HTTP 200 API: Wikidata Military Personnel & Conflict Resolver
# ---------------------------------------------------------------------------

def _extract_wd_claims(claims: dict, prop: str) -> tuple[list[str], list[str]]:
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


def cmd_wikidata_military(args: argparse.Namespace) -> dict:
    """Resolve military personnel, service branches, ranks, conflicts, and archival IDs via Wikidata."""
    if args.sparql:
        url = 'https://query.wikidata.org/sparql?' + urllib_parse.urlencode({
            'format': 'json',
            'query': args.sparql.strip(),
        })
        raw = rate_limited_get_json(
            url,
            headers={'Accept': 'application/sparql-results+json'},
            timeout=30,
        )
        rows = [
            {k: v.get('value') for k, v in b.items()}
            for b in (raw.get('results', {}).get('bindings') or [])[: args.limit]
        ]
        return {
            'source': 'Wikidata SPARQL Knowledge Graph (Military Personnel & Conflicts)',
            'status': 'VERIFIED_LIVE_HTTP_200',
            'mode': 'sparql',
            'sparql': args.sparql.strip(),
            'returned': len(rows),
            'records': rows,
        }

    if not args.query:
        raise ValueError('Provide either --query or --sparql for wikidata-military')

    search_url = 'https://www.wikidata.org/w/api.php?' + urllib_parse.urlencode({
        'action': 'wbsearchentities',
        'search': args.query.strip(),
        'language': 'en',
        'type': 'item',
        'limit': str(min(max(args.limit, 1), 15)),
        'format': 'json',
    })
    sdata = rate_limited_get_json(search_url)
    ids = [h['id'] for h in (sdata.get('search') or []) if h.get('id')]
    if not ids:
        return {
            'source': 'Wikidata Military Personnel & Archival Identifier API',
            'status': 'VERIFIED_LIVE_HTTP_200',
            'mode': 'entity-search',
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

    prop_map = {
        'P19': 'birth_places',
        'P20': 'death_places',
        'P22': 'fathers',
        'P25': 'mothers',
        'P26': 'spouses',
        'P27': 'citizenships',
        'P241': 'military_branches',
        'P410': 'military_ranks',
        'P607': 'conflicts',
        'P166': 'awards_received',
    }
    ref_qids: set[str] = set()
    for qid in ids:
        claims = entities.get(qid, {}).get('claims', {})
        for prop in prop_map:
            _, qlist = _extract_wd_claims(claims, prop)
            ref_qids.update(qlist[:6])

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
        _, p31_qids = _extract_wd_claims(claims, 'P31')
        if p31_qids and 'Q5' not in p31_qids:
            continue

        births, _ = _extract_wd_claims(claims, 'P569')
        deaths, _ = _extract_wd_claims(claims, 'P570')
        odnb_ids, _ = _extract_wd_claims(claims, 'P1415')
        tna_ids, _ = _extract_wd_claims(claims, 'P3029')
        cwgc_ids, _ = _extract_wd_claims(claims, 'P1908')
        fag_ids, _ = _extract_wd_claims(claims, 'P535')

        resolved = {}
        for prop, key in prop_map.items():
            _, qlist = _extract_wd_claims(claims, prop)
            resolved[key] = [ref_labels.get(q, q) for q in qlist[:6]]

        enwiki = ent.get('sitelinks', {}).get('enwiki', {}).get('title')
        records.append({
            'qid': qid,
            'label': ent.get('labels', {}).get('en', {}).get('value'),
            'description': ent.get('descriptions', {}).get('en', {}).get('value'),
            'wikidata_url': f'https://www.wikidata.org/wiki/{qid}',
            'enwiki_url': (
                'https://en.wikipedia.org/wiki/' + urllib_parse.quote(enwiki.replace(' ', '_'))
            ) if enwiki else None,
            'birth_dates': births,
            'death_dates': deaths,
            **resolved,
            'external_ids': {
                'oxford_dnb_P1415': odnb_ids,
                'uk_national_archives_P3029': tna_ids,
                'cwgc_P1908': cwgc_ids,
                'find_a_grave_P535': fag_ids,
            },
        })

    return {
        'source': 'Wikidata Military Personnel & Archival Identifier API',
        'status': 'VERIFIED_LIVE_HTTP_200',
        'mode': 'entity-search',
        'query': args.query.strip(),
        'returned': len(records),
        'records': records,
    }


# ---------------------------------------------------------------------------
# 5. Deterministic: Draft Eligibility, Conscription & War-Pension Windows
# ---------------------------------------------------------------------------

def _parse_birth_input(birth_year: int | None, birth_date_str: str | None) -> tuple[int, datetime.date | None]:
    if birth_date_str:
        bdate = datetime.date.fromisoformat(birth_date_str.strip())
        if birth_year is not None and birth_year != bdate.year:
            raise ValueError(f'--birth-year {birth_year} disagrees with --birth-date {birth_date_str}')
        return bdate.year, bdate
    if birth_year is None:
        raise ValueError('Provide --birth-year (and optionally --birth-date YYYY-MM-DD)')
    if birth_year < 1700 or birth_year > 2010:
        raise ValueError(f'Unreasonable --birth-year {birth_year}; expected 1700..2010')
    return birth_year, None


def _date_in_range(
    birth_year: int,
    bdate: datetime.date | None,
    start_date: datetime.date,
    end_date: datetime.date,
) -> tuple[bool, str]:
    """Return (matches, precision_note) accounting for exact birth date vs year-only."""
    if bdate is not None:
        ok = start_date <= bdate <= end_date
        return ok, 'exact_date_match' if ok else 'outside_exact_date_window'
    ok = start_date.year <= birth_year <= end_date.year
    if not ok:
        return False, 'outside_birth_year_range'
    if birth_year == start_date.year or birth_year == end_date.year:
        return True, f'boundary_year_check_required ({start_date.isoformat()} to {end_date.isoformat()})'
    return True, 'within_birth_year_range'


def _evaluate_us(birth_year: int, bdate: datetime.date | None, sex: str) -> list[dict]:
    hits: list[dict] = []
    if sex == 'F':
        # Female military/pension windows in US
        if 1730 <= birth_year <= 1865:
            hits.append({
                'conflict_or_program': 'US Revolutionary War, War of 1812 & Civil War Widow Pensions',
                'eligible': True,
                'window': 'Widow Pension Acts (1836/1838/1848/1853 Rev War; 1871/1878 War of 1812; 1862/1890 Civil War)',
                'record_series': ['NARA RG 15 (M804 Rev War, M313 War of 1812, T288 Civil War Index)', '1890 Veterans Schedule M123 (widows!)'],
                'forensic_notes': 'Widow pension files are often RICHER than soldier files: contain marriage proof, family Bible pages, maiden surname, and death dates.',
            })
        if 1885 <= birth_year <= 1928:
            hits.append({
                'conflict_or_program': 'US Women Military Corps (WWI Yeoman(F)/Hello Girls; WWII WAC/WAVES/SPARS/Women Marines/ANC)',
                'eligible': True,
                'window': 'WWI (1917-1918) or WWII (1942-1945) voluntary service',
                'record_series': ['NARA RG 24 (Navy WAVES)', 'NARA WWII WAC Enlistment (AAD)', 'VA BIRLS / State Bonus Files'],
                'forensic_notes': 'Women were not subject to US Selective Service drafts, but WWII WAC/WAVES/ANC files hold maiden names, next-of-kin, and civilian occupations.',
            })
        return hits

    windows = [
        (
            'American Revolutionary War (1775-1783)',
            datetime.date(1725, 1, 1),
            datetime.date(1767, 12, 31),
            ['NARA RG 15 M804 / M805 (Revolutionary War Pension & Bounty-Land Warrant Files)', 'NARA RG 93 Compiled Service Records', '1840 Census of Pensioners'],
            'Pension Acts of 1818, 1820, 1832 (survivors) and 1836/1838/1848/1853 (widows); search nara-search with record-group=15.',
        ),
        (
            'War of 1812 (1812-1815)',
            datetime.date(1767, 1, 1),
            datetime.date(1799, 12, 31),
            ['NARA RG 94 Compiled Military Service Records', 'NARA RG 15 M313 Index to War of 1812 Pension Files', 'Bounty-Land Warrant Acts (1850, 1855)'],
            'Men ~16-45; Pension Acts of 1871 and 1878. Bounty-land files often include widow maiden names and post-war migration counties.',
        ),
        (
            'Mexican-American War (1846-1848)',
            datetime.date(1801, 1, 1),
            datetime.date(1832, 12, 31),
            ['NARA RG 94 M316/M616 Index to Compiled Service Records', 'NARA RG 15 Old War & 1887 Mexican War Pension Files'],
            'Volunteers & Regulars (~16-45); 1887 Pension Act covered survivors and widows.',
        ),
        (
            'US Civil War Draft (1863-1865) & Service (1861-1865)',
            datetime.date(1816, 1, 1),
            datetime.date(1848, 12, 31),
            [
                'Enrollment Act of 3 Mar 1863 (men ages 20-45 = born ~1818-1845)',
                'NARA RG 94 CMSR + RG 15 Union Pensions (T288 Index) / USCT Files',
                '1890 Veterans & Widows Census Schedule (M123)',
                '1910 Census Col. 30 (UA/UN/CA/CN) & 1930 Census Col. 30-31 (Civ)',
                'State Archives Confederate Pension Files (Confederates got NO federal pensions!)',
            ],
            'CRITICAL 1890 M123 SURVIVAL RULE: 1890 Veterans Schedule survives ONLY for Kentucky (partial) through Wyoming + DC; AL-KS were destroyed in the 1921 fire.',
        ),
        (
            'Spanish-American War (1898) & Philippine-American War (1899-1902)',
            datetime.date(1853, 1, 1),
            datetime.date(1884, 12, 31),
            ['NARA RG 94 CMSR (Spanish-American War)', 'NARA RG 15 General Index to Pension Files (T288)', '1930 US Census Col. 30-31 (Sp)'],
            'Volunteer regiments (1898) and US Volunteers (1899-1902); pension files continued into the 1930s-1950s.',
        ),
        (
            'WWI Draft — 1st Registration (5 Jun 1917, ages 21-31)',
            datetime.date(1886, 6, 6),
            datetime.date(1896, 6, 5),
            ['NARA M1509 WWI Selective Service System Draft Registration Cards (RG 163)'],
            'Mandatory for ALL male residents age 21-31 (including non-citizen aliens!). Shows exact DOB, birthplace/citizenship, employer, and own signature.',
        ),
        (
            'WWI Draft — 2nd Registration (5 Jun & 24 Aug 1918, newly turned 21)',
            datetime.date(1896, 6, 6),
            datetime.date(1897, 8, 24),
            ['NARA M1509 WWI Selective Service System Draft Registration Cards (RG 163)'],
            'Covered men turning 21 after 5 Jun 1917 (5 Jun 1918 call + 24 Aug 1918 supplement).',
        ),
        (
            'WWI Draft — 3rd Registration (12 Sep 1918, ages 18-45)',
            datetime.date(1872, 9, 13),
            datetime.date(1900, 9, 12),
            ['NARA M1509 WWI Selective Service System Draft Registration Cards (RG 163)'],
            'Expanded draft pool to men age 18-45 (born Sep 1872 - Sep 1900). Names nearest relative (often wife or mother abroad!).',
        ),
        (
            'WWII Draft — 1st & 2nd Registrations (16 Oct 1940 & 1 Jul 1941, ages 21-36)',
            datetime.date(1904, 10, 17),
            datetime.date(1920, 7, 1),
            ['NARA RG 147 WWII Selective Service Registration Cards', 'NARA WWII Army Enlistment Records (AAD, 1938-1946)'],
            '1st Registration (16 Oct 1940, ages 21-35) + 2nd Registration (1 Jul 1941, newly 21).',
        ),
        (
            'WWII Draft — 3rd Registration (16 Feb 1942, ages 20-44)',
            datetime.date(1897, 2, 17),
            datetime.date(1921, 12, 31),
            ['NARA RG 147 WWII Selective Service Registration Cards', 'NARA WWII Army Enlistment Records (AAD, 1938-1946)'],
            'Captured men ages 20-44 not registered in 1940-1941 (especially men born 1897-1904).',
        ),
        (
            'WWII Draft — 4th "Old Man\'s" Registration (27 Apr 1942, ages 45-64)',
            datetime.date(1877, 4, 28),
            datetime.date(1897, 2, 16),
            ['NARA RG 147 Fourth Registration Cards (Apr 27, 1942)'],
            'CRITICAL TRAP: FamilySearch Pennsylvania WWII Draft collection 2603579 EXCLUDES the 4th "Old Man\'s" Registration (born Apr 28, 1877 - Feb 16, 1897)! Check Ancestry/Fold3/NARA St. Louis directly. Cards list exact overseas birthplace, physical marks, employer, and contact.',
        ),
        (
            'WWII Draft — 5th & 6th Registrations (30 Jun & Dec 1942-1946, ages 18-20)',
            datetime.date(1922, 1, 1),
            datetime.date(1928, 12, 31),
            ['NARA RG 147 Fifth/Sixth Registration Cards', 'NARA WWII Army Enlistment (AAD)', 'VA BIRLS / State WWII Bonus Files'],
            '5th Registration (30 Jun 1942) + 6th Registration (Dec 1942 onward as youths turned 18).',
        ),
        (
            'Korean War (1950-1953)',
            datetime.date(1924, 1, 1),
            datetime.date(1935, 12, 31),
            ['1948-1953 Selective Service Registration', 'VA BIRLS Death File', 'State Korean War Bonus Files', 'County DD-214 Books'],
            'Draft ages 18-26 (plus WWII Reserve recalls). Army/Air Force files 1912-1960/1947-1964 were in the 1973 NPRC fire — run fire-reconstruction-plan.',
        ),
        (
            'Vietnam War Era & Selective Service Lottery (1964-1973)',
            datetime.date(1944, 1, 1),
            datetime.date(1952, 12, 31),
            ['Selective Service Classification/Lottery Ledgers (1969-1972)', 'NARA Vietnam Casualty Files (DCAS)', 'VA BIRLS / DD-214 (privacy-restricted if living)'],
            'PRIVACY FIREWALL: Most Vietnam-era veterans are living; NPRC requires next-of-kin authorization or 62-year archival rule (from separation date).',
        ),
    ]

    for title, sdate, edate, series, note in windows:
        ok, prec = _date_in_range(birth_year, bdate, sdate, edate)
        if ok:
            hits.append({
                'conflict_or_program': title,
                'eligible': True,
                'precision': prec,
                'birth_cohort': f'{sdate.isoformat()} to {edate.isoformat()}',
                'record_series': series,
                'forensic_notes': note,
            })
    return hits


def _evaluate_uk(birth_year: int, bdate: datetime.date | None, sex: str) -> list[dict]:
    hits: list[dict] = []
    if sex == 'F':
        if 1885 <= birth_year <= 1901:
            hits.append({
                'conflict_or_program': 'UK WWI Women\'s Auxiliary Corps (WAAC / QMAAC, WRNS, WRAF, VAD)',
                'eligible': True,
                'record_series': ['TNA WO 398 (WAAC)', 'ADM 318 (WRNS)', 'AIR 80 (WRAF)', 'British Red Cross VAD Cards'],
                'forensic_notes': 'Voluntary service; WO 398 & Red Cross VAD index cards survived intact!',
            })
        if 1911 <= birth_year <= 1925:
            hits.append({
                'conflict_or_program': 'UK WWII Women Conscription (National Service No. 2 Act, Dec 1941, ages 20-30)',
                'eligible': True,
                'record_series': ['ATS / WAAF / WRNS / Land Army (MOD / TNA transfer)', '1939 Register RG 101'],
                'forensic_notes': 'Unmarried women (and childless widows) aged 20-30 were called up from Dec 1941 for ATS/WAAF/WRNS or war industry.',
            })
        return hits

    windows = [
        (
            'UK Regular Army Chelsea Pensions (1760-1913) & Crimean War (1853-1856)',
            datetime.date(1740, 1, 1),
            datetime.date(1895, 12, 31),
            ['TNA WO 97 Royal Hospital Chelsea Soldiers\' Service Documents (1760-1913)', 'TNA ADM 188 / ADM 139 Royal Navy Continuous Service (1853+)'],
            'WO 97 & ADM 188 SURVIVED INTACT (pre-1914 discharges were NOT in the 1940 Arnside Street fire!).',
        ),
        (
            'Second Boer War (1899-1902)',
            datetime.date(1855, 1, 1),
            datetime.date(1884, 12, 31),
            ['TNA WO 97 (discharged 1900-1913)', 'TNA WO 128 Imperial Yeomanry', 'TNA WO 100 Queen\'s South Africa Medal Rolls', 'London Gazette'],
            'All survived intact; WO 97 gives parish of birth, age, trade, physical description, and next-of-kin.',
        ),
        (
            'UK WWI Service & Military Service Acts 1916/1918 (1914-1918, ages 18-41 / extended to 51)',
            datetime.date(1867, 1, 1),
            datetime.date(1902, 12, 31),
            [
                'TNA WO 363 ("Burnt Documents" — ~60% destroyed in Sep 1940 Blitz, ~40% survived charred)',
                'TNA WO 364 ("Unburnt Documents" — pension/disability files, survived intact)',
                'TNA WO 372 (Medal Index Cards — ~5.4M cards, survived 100% intact)',
                'TNA ADM 188 (Royal Navy 1853-1928 — survived intact!) & AIR 79 (RAF 1918)',
                'Absent Voters Lists (1918-1921) & Silver War Badge Rolls (WO 329)',
            ],
            '60% of Army OR files burned in the Sep 1940 Blitz (Arnside Street fire); ALWAYS check WO 372, WO 364, Absent Voters Lists, ADM 188, and fire-reconstruction-plan!',
        ),
        (
            'UK WWII National Service (Armed Forces) Act 1939 (ages 18-41, extended to 51)',
            datetime.date(1888, 1, 1),
            datetime.date(1927, 12, 31),
            ['UK MOD / TNA WO 420+ Service Personnel Files (transferring to Kew)', '1939 Register RG 101 (Home Guard/ARP/military notes)', 'CWGC (fatalities)', 'London Gazette'],
            'Check 1939 Register (RG 101) for exact DOB and civilian/military occupation; living/recent files require death proof or 115-year rule.',
        ),
    ]
    for title, sdate, edate, series, note in windows:
        ok, prec = _date_in_range(birth_year, bdate, sdate, edate)
        if ok:
            hits.append({
                'conflict_or_program': title,
                'eligible': True,
                'precision': prec,
                'birth_cohort': f'{sdate.isoformat()} to {edate.isoformat()}',
                'record_series': series,
                'forensic_notes': note,
            })
    return hits


def _evaluate_italy(birth_year: int, bdate: datetime.date | None, sex: str) -> list[dict]:
    if sex == 'F':
        return [{
            'conflict_or_program': 'Italy Conscription Exclusion Note (Use Brothers!)',
            'eligible': False,
            'record_series': ['Liste di Leva / Ruoli Matricolari of her ITALY-BORN BROTHERS'],
            'forensic_notes': 'Italian conscription applied exclusively to males. However, locating any Italy-born brother in Liste di Leva (birth_year + 18-20) immediately recovers both parents\' full names including the mother\'s maiden surname!',
        }]
    if birth_year < 1840 or birth_year > 1986:
        return []
    classe = birth_year
    leva_early = birth_year + 18
    leva_std = birth_year + 20
    conflicts = []
    if 1840 <= birth_year <= 1852:
        conflicts.append('Risorgimento / Early Kingdom of Italy')
    if 1874 <= birth_year <= 1900:
        conflicts.append('WWI (1915-1918 — Classi 1874-1900; incl. Ragazzi del \'99)')
    if 1900 <= birth_year <= 1927:
        conflicts.append('WWII (1940-1945 — Classi 1900-1927)')
    return [{
        'conflict_or_program': f'Italy Leva Militare — Classe {classe} (called up {leva_early}-{leva_std})',
        'eligible': True,
        'precision': 'exact_classe_formula',
        'classe_di_leva': classe,
        'expected_callup_years': f'{leva_early}–{leva_std} (typically age 18-20)',
        'conflicts_in_window': conflicts or ['Peacetime mandatory conscription'],
        'record_series': [
            f'Liste di Leva — Classe {classe} (Archivio di Stato of birth province)',
            f'Ruoli Matricolari / Fogli Matricolari — Classe {classe} (opened ~70-75 yrs after birth)',
        ],
        'forensic_notes': (
            'Even if the ancestor emigrated BEFORE age 18-20, he STILL appears in the Liste di Leva '
            '(often annotated "renitente" / draft-evader or "emigrato"), recording exact birth date, '
            'comune, father\'s name, and mother\'s maiden surname (paternità/maternità).'
        ),
    }]


def _evaluate_france(birth_year: int, bdate: datetime.date | None, sex: str) -> list[dict]:
    if sex == 'F':
        return [{
            'conflict_or_program': 'France Conscription Exclusion Note (Use Brothers & Mentions Marginales)',
            'eligible': False,
            'record_series': ['Registres Matricules (1 R) of French-born brothers', 'Acte de naissance + Mentions Marginales'],
            'forensic_notes': 'French Registres Matricules (1 R) cover males only; trace brothers\' classes (birth_year + 20) to track family moves from age 20 to 46.',
        }]
    if birth_year < 1770 or birth_year > 1978:
        return []
    classe = birth_year + 20
    conflicts = []
    if 1772 <= birth_year <= 1796:
        conflicts.append('French Revolutionary & Napoleonic Wars (Conscription / Grande Armée)')
    if 1840 <= birth_year <= 1851:
        conflicts.append('Franco-Prussian War (1870-1871)')
    if 1867 <= birth_year <= 1899:
        conflicts.append('WWI (1914-1918 — Classes 1887-1919; accelerated call-ups for 1894-1899)')
    if 1890 <= birth_year <= 1925:
        conflicts.append('WWII (1939-1945 — Classes 1910-1945)')
    return [{
        'conflict_or_program': f'France Conscription — Classe {classe} (birth_year + 20)',
        'eligible': True,
        'precision': 'exact_classe_formula',
        'classe_militarie': classe,
        'tracking_span': f'{classe}–{birth_year + 46} (age 20 to 46)',
        'conflicts_in_window': conflicts or ['Peacetime conscription / reserve duty'],
        'record_series': [
            f'Registres Matricules Militaires (Series 1 R / R, Classe {classe} in Archives Départementales; Grand Mémorial 1867-1940)',
            'Mémoire des Hommes (Mort pour la France WWI/WWII files)',
            'SHD Vincennes (Officers) & SHD-BAVCC Caen (WWII POW/Deportee files)',
        ],
        'forensic_notes': (
            f'A single fiche matricule (Classe {classe}) lists parents\' names, literacy, height, '
            'eye/hair color, WWI/WWII regiments, AND every residential address change from age 20 to 46!'
        ),
    }]


def _evaluate_germany(birth_year: int, bdate: datetime.date | None, sex: str) -> list[dict]:
    if sex == 'F':
        return [{
            'conflict_or_program': 'Germany WWII Reichsarbeitsdienst (RADwJ) / Wehrmachthelferinnen',
            'eligible': 1910 <= birth_year <= 1927,
            'record_series': ['Bundesarchiv Abt. PA (formerly WASt, Berlin)', 'Arolsen Archives (forced labor / DP records)'],
            'forensic_notes': 'Women born ~1915-1927 were subject to compulsory Reichsarbeitsdienst (RADwJ) and Kriegshilfsdienst from 1939-1945.',
        }]
    hits: list[dict] = []
    if 1869 <= birth_year <= 1900:
        hits.append({
            'conflict_or_program': 'German Empire / WWI Conscription & Service (1914-1918, ages 18-45)',
            'eligible': True,
            'birth_cohort': '1869-1900',
            'record_series': [
                'WWI Verlustlisten (1914-1919 — ALL states incl. Prussia, ~8.5M entries, CompGen)',
                'Bavarian (BayHStA Kriegsarchiv), Württemberg (HStA Stuttgart), Saxon (HStA Dresden) & Baden Rolls (SURVIVED!)',
                'Bundesarchiv-Militärarchiv Freiburg (Kaiserliche Marine — SURVIVED!)',
            ],
            'forensic_notes': 'FIREWALL: Prussian Army personnel files burned in Potsdam (Apr 1945), EXCEPT Bavarian/Württemberg/Saxon/Baden rolls, Imperial Navy files, and the complete nationwide Verlustlisten!',
        })
    if 1884 <= birth_year <= 1929:
        hits.append({
            'conflict_or_program': 'Germany WWII Wehrmacht / Waffen-SS / Late-War Volkssturm (1939-1945)',
            'eligible': True,
            'birth_cohort': '1894-1928 (regular) / 1884-1929 (1944-45 Volkssturm ages 16-60)',
            'record_series': [
                'Bundesarchiv Abt. PA (formerly WASt / Deutsche Dienststelle, Berlin)',
                'Volksbund Deutsche Kriegsgräberfürsorge (burial index)',
                'DRK Suchdienst (POW & missing files) & Arolsen Archives',
            ],
            'forensic_notes': 'WASt holds surviving Erkennungsmarken (dog-tag) lists, Stammrollen, and POW records; requires next-of-kin or 10+ yrs post-death / 110+ yrs post-birth.',
        })
    return hits


def _evaluate_canada(birth_year: int, bdate: datetime.date | None, sex: str) -> list[dict]:
    hits: list[dict] = []
    if 1860 <= birth_year <= 1884 and sex != 'F':
        hits.append({
            'conflict_or_program': 'Canada — South African (Boer) War (1899-1902)',
            'eligible': True,
            'record_series': ['Library and Archives Canada RG 9 / RG 38 (Service Files & Land Grants)'],
            'forensic_notes': 'Free digitized indexes/files at Library and Archives Canada (LAC).',
        })
    if 1870 <= birth_year <= 1901:
        hits.append({
            'conflict_or_program': 'Canada WWI — Canadian Expeditionary Force (CEF, 1914-1918) & Military Service Act 1917',
            'eligible': True,
            'record_series': ['Library and Archives Canada RG 150 (620,000+ CEF Personnel Files — 100% SURVIVED & DIGITIZED!)'],
            'forensic_notes': 'CROWN JEWEL: Unlike UK WO 363, ALL ~620k CEF dossiers survived intact! Many US-born men and recent British/Irish immigrants enlisted in Canada in 1914-1917.',
        })
    if 1895 <= birth_year <= 1927:
        hits.append({
            'conflict_or_program': 'Canada WWII Armed Forces (1939-1945; NRMA 1940)',
            'eligible': True,
            'record_series': ['LAC RG 24 WWII Fatalities (~44k open online)', 'LAC ATIP WWII Service Files (open 20 yrs post-death or 110 yrs post-birth)'],
            'forensic_notes': 'Includes CWAC/WRCNS/RCAF Women\'s Division for women born ~1900-1926.',
        })
    return hits


def _evaluate_australia(birth_year: int, bdate: datetime.date | None, sex: str) -> list[dict]:
    hits: list[dict] = []
    if 1860 <= birth_year <= 1884 and sex != 'F':
        hits.append({
            'conflict_or_program': 'Australia — Boer War (1899-1902)',
            'eligible': True,
            'record_series': ['National Archives of Australia (NAA) & Australian War Memorial Nominal Rolls'],
            'forensic_notes': 'Check colonial contingents (pre-1901) and Commonwealth Horse (1901-1902).',
        })
    if 1870 <= birth_year <= 1900:
        hits.append({
            'conflict_or_program': 'Australia WWI — 1st Australian Imperial Force (AIF, 1914-1918, All-Volunteer)',
            'eligible': True,
            'record_series': ['National Archives of Australia Series B2455 (~376,000+ Dossiers — 100% SURVIVED & DIGITIZED FREE!)'],
            'forensic_notes': 'CROWN JEWEL: Every WWI AIF dossier (soldiers & nurses) survived intact and is digitized free page-by-page on NAA RecordSearch!',
        })
    if 1895 <= birth_year <= 1927:
        hits.append({
            'conflict_or_program': 'Australia WWII — 2nd AIF / RAAF / RAN / CMF (1939-1945)',
            'eligible': True,
            'record_series': ['NAA Series B883 (2nd AIF), B884 (CMF), A9300/A9301 (RAAF), A6769 (RAN)', 'DVA WWII Nominal Roll'],
            'forensic_notes': 'Includes AWAS / WAAAF / WRANS for women; NAA digitizes open WWII dossiers upon request or existing scan.',
        })
    return hits


COUNTRY_EVALUATORS = {
    'us': _evaluate_us,
    'uk': _evaluate_uk,
    'italy': _evaluate_italy,
    'france': _evaluate_france,
    'germany': _evaluate_germany,
    'canada': _evaluate_canada,
    'australia': _evaluate_australia,
}


def cmd_draft_eligibility(args: argparse.Namespace) -> dict:
    """Compute exact conscription, draft registration, and war-pension windows."""
    birth_year, bdate = _parse_birth_input(args.birth_year, args.birth_date)
    country = args.country.strip().lower()
    sex = (args.sex or 'M').strip().upper()
    if sex not in ('M', 'F', 'ALL'):
        raise ValueError(f'Invalid --sex {args.sex!r}; choose M, F, or all')

    targets = list(COUNTRY_EVALUATORS.keys()) if country == 'all' else [country]
    for t in targets:
        if t not in COUNTRY_EVALUATORS:
            raise ValueError(f'Unsupported --country {t!r}; choose from {", ".join(COUNTRY_EVALUATORS)} or all')

    results = {}
    for c in targets:
        if sex == 'ALL':
            results[c] = {
                'male': COUNTRY_EVALUATORS[c](birth_year, bdate, 'M'),
                'female': COUNTRY_EVALUATORS[c](birth_year, bdate, 'F'),
            }
        else:
            results[c] = COUNTRY_EVALUATORS[c](birth_year, bdate, sex)

    return {
        'tool': 'draft-eligibility',
        'status': 'DETERMINISTIC_COMPUTED',
        'birth_year': birth_year,
        'birth_date': bdate.isoformat() if bdate else None,
        'country': country,
        'sex': sex,
        'eligibility_windows': results,
    }


# ---------------------------------------------------------------------------
# 6. Deterministic: 1973 NPRC Fire & 1940 UK Blitz Fire Reconstruction Plans
# ---------------------------------------------------------------------------

US_STATE_BONUS_NOTES = {
    'PA': 'Pennsylvania State Archives (Harrisburg): WWI & WWII Veteran Compensation (Bonus) Applications — digitized/indexed on Ancestry & State Archives; records exact serial number, unit, overseas dates, and next-of-kin.',
    'NY': 'New York State Archives (Albany): WWI & WWII Service Medals/Bonus applications + Abstracts of National Guard & NY State Guard service cards.',
    'OH': 'Ohio History Connection / State Library: WWI & WWII Adjusted Compensation (Bonus) records and county soldier discharge indexes.',
    'IA': 'State Historical Society of Iowa: WWI & WWII Service Compensation Board Bonus Applications (often digitized on FamilySearch).',
    'MN': 'Minnesota Historical Society: WWI & WWII Veterans Bonus Applications + Gold Star / Military Census records.',
    'MA': 'Massachusetts Archives / Military Division: WWI, WWII & Korean War Bonus & State Service Cards (often microfilmed/indexed).',
    'IL': 'Illinois State Archives: WWI & WWII Bonus Rolls + Honor Roll of Veterans Buried in Illinois.',
    'MI': 'Archives of Michigan: WWI & WWII State Bonus Records.',
    'WA': 'Washington State Archives: WWI, WWII & Korean War Veterans Bonus Files.',
}


def _build_1973_nprc_plan(branch: str, era: str, state: str, surname: str) -> dict:
    b = (branch or 'unknown').lower()
    st = (state or '').strip().upper()
    sn = (surname or '').strip()

    navy_marine_cg = b in ('navy', 'marines', 'marine-corps', 'coast-guard', 'usn', 'usmc', 'uscg')
    if navy_marine_cg:
        survival_assessment = (
            'GOOD NEWS — LIKELY SURVIVED: The 12 July 1973 NPRC fire destroyed ~80% of US Army (1912-1960) '
            'and ~75% of US Air Force (1947-1964) OMPFs, but US Navy, Marine Corps, and Coast Guard files '
            'were housed separately and MOSTLY SURVIVED! Still pair any NPRC SF-180 request with VA BIRLS/XC-Files '
            'and Navy muster rolls.'
        )
    else:
        af_note = ''
        if sn and b in ('air-force', 'usaf', 'army-air-forces', 'unknown'):
            first_ch = sn[0].upper()
            if 'H' <= first_ch <= 'Z':
                af_note = f' Air Force surname {sn!r} (H-Z) falls directly in the heaviest 1947-1964 USAF fire-loss zone.'
        survival_assessment = (
            'HIGH LOSS RISK (RECONSTRUCT VIA 10-SOURCE STACK): The 12 July 1973 St. Louis NPRC fire destroyed '
            '~80% of US Army personnel files discharged 1 Nov 1912 - 1 Jan 1960 and ~75% of US Air Force files '
            'discharged 25 Sep 1947 - 1 Jan 1964 (especially surnames Hubbard-Z).' + af_note +
            ' File SF-180 anyway (~20% survived or were partially reconstructed), AND immediately execute this 10-source stack:'
        )

    stack = [
        {
            'step': 1,
            'source': 'VA BIRLS & VA Claim Files (XC-Files / C-Files)',
            'fire_status': 'SURVIVED 100% (housed at VA Regional Offices, NOT NPRC)',
            'yield': 'DD-214 copies, service dates, medical/disability claims, GI Bill/VA loan files, spouse & dependent names.',
            'action': 'Request VA Claim File via FOIA (NARA St. Louis holds older deceased XC-Files; VA Regional Office/Records Management Center holds active/recent C-Files).',
        },
        {
            'step': 2,
            'source': 'County Recorder / County Clerk Discharge Books (DD-214 / WD AGO 53-55)',
            'fire_status': 'SURVIVED LOCALLY (county courthouses)',
            'yield': 'Exact verbatim discharge certificate: serial number, MOS, unit, battles/campaigns, wounds, decorations, entry/separation dates.',
            'action': 'Search or request from the County Recorder/Clerk in every county where the veteran lived in 1919-1925 or 1945-1960.',
        },
        {
            'step': 3,
            'source': 'State WWI / WWII / Korean War Bonus Applications & Adjutant General Rosters',
            'fire_status': 'SURVIVED (State Archives)',
            'yield': 'Verified service dates, unit, overseas service dates, residence, and next-of-kin.',
            'action': US_STATE_BONUS_NOTES.get(
                st,
                'Check the veteran\'s home-state Archives for WWI/WWII/Korea Veterans Bonus Applications and Adjutant General rosters (PA, NY, OH, IA, MN, MA, IL, MI, WA, OR, ND, SD, CT, NJ, NH, VT, RI, LA, MT).',
            ),
        },
        {
            'step': 4,
            'source': 'NARA St. Louis Morning Reports (1912-1959) & Organizational Unit Rosters',
            'fire_status': 'SURVIVED ON MICROFILM (separate vault)',
            'yield': 'Day-by-day company/squadron movements, transfers, promotions, AWOLs, wounds, and hospital admissions.',
            'action': 'Once you know the exact regiment/company/squadron from steps 1-3 or 7-10, request Morning Reports from NARA St. Louis (1912-1946 are increasingly digitized in NARA Catalog via nara-search).',
        },
        {
            'step': 5,
            'source': 'Final Pay Vouchers (1940-1945 Auxiliary B-Files)',
            'fire_status': 'SURVIVED (~10M+ records)',
            'yield': 'Rank, serial number, pay grade, enlistment/separation dates, and discharge bonus calculations.',
            'action': 'Mention "Final Pay Vouchers (B-Files)" when submitting NARA/NPRC reconstruction requests for 1940-1945 Army/AAF veterans.',
        },
        {
            'step': 6,
            'source': 'VA Headstone Applications (M1916, 1925-1985) & National Cemetery Interment Control Cards',
            'fire_status': 'SURVIVED',
            'yield': 'Enlistment & discharge dates, rank, regiment/unit, war, death date, and exact cemetery.',
            'action': 'Query Ancestry/FamilySearch M1916 or NARA Catalog (nara-search) + VA Nationwide Gravesite Locator.',
        },
        {
            'step': 7,
            'source': 'NARA WWII Army Enlistment Records (AAD, 1938-1946, ~9M punchcards)',
            'fire_status': 'SURVIVED (electronic punchcard dataset)',
            'yield': 'Army Serial Number (ASN), birth year, residence state/county, education, civilian occupation, marital status, enlistment date.',
            'action': 'Search NARA Access to Archival Databases (AAD) or nara-search; note AAD excludes officers, Navy/Marines/CG, and some damaged cards.',
        },
        {
            'step': 8,
            'source': 'Selective Service Draft Cards (WWI 1917-18 M1509 & WWII 1940-46 RG 147)',
            'fire_status': 'SURVIVED 100% (Selective Service System)',
            'yield': 'Exact DOB, birthplace, physical description, employer, nearest relative, and veteran\'s own signature.',
            'action': 'Run draft-eligibility to identify exact registration wave(s); pull card images on FamilySearch/Ancestry/NARA.',
        },
        {
            'step': 9,
            'source': 'WWII Surgeon General Hospital Admission Cards (1942-1945) & Social Security / Census Records',
            'fire_status': 'SURVIVED (SGO punchcards + SSA/Census)',
            'yield': 'SGO cards track exact injuries/illnesses by Army Serial Number; SSA SS-5/NUMIDENT & 1930/1950 censuses bracket service.',
            'action': 'Cross-check 1944-1945 Hospital Admission Cards (via ASN) and 1930/1950 Census veteran questions.',
        },
        {
            'step': 10,
            'source': 'Local Newspapers, Hometown Honor Rolls, Unit Histories & VFW/Legion Posts',
            'fire_status': 'SURVIVED LOCALLY (newspapers & Internet Archive)',
            'yield': 'Induction notices, training camps, overseas letters, casualty/award clippings, and regimental rosters.',
            'action': 'Run ia-military for digitized unit/regimental rosters and check hometown newspapers around induction (1917-18 / 1941-45) and death.',
        },
    ]

    return {
        'disaster': '1973 St. Louis NPRC Fire (12 July 1973)',
        'branch': branch or 'unknown',
        'era': era or 'unknown',
        'state_hint': st or None,
        'survival_assessment': survival_assessment,
        'reconstruction_stack': stack,
    }


def _build_1940_uk_blitz_plan(branch: str) -> dict:
    b = (branch or 'unknown').lower()
    intact_branch = b in ('navy', 'royal-navy', 'rn', 'raf', 'air-force', 'marines', 'royal-marines', 'officer', 'officers', 'canada', 'cef', 'australia', 'aif')
    if intact_branch:
        survival_assessment = (
            'LIKELY SURVIVED INTACT: The September 1940 Luftwaffe bombing of Arnside Street (Walworth, London) '
            'struck WWI British Army Other Ranks service files (WO 363). Royal Navy (ADM 188), Royal Marines (ADM 159), '
            'Army Officers (WO 339/374), RAF (AIR 76/79), Canadian CEF (RG 150), and Australian AIF (B2455) were stored '
            'elsewhere and SURVIVED INTACT.'
        )
    else:
        survival_assessment = (
            '60% DESTROYED ("BURNT DOCUMENTS"): The September 1940 Blitz destroyed ~60% of WWI British Army '
            'Other Ranks service records (WO 363; ~40% survived charred). Check WO 363 first just in case, then '
            'execute this 8-source reconstruction stack (every one of which SURVIVED INTACT):'
        )

    stack = [
        {
            'step': 1,
            'source': 'WWI Medal Index Cards (TNA WO 372, 1914-1920)',
            'fire_status': 'SURVIVED 100% INTACT (~5.4M cards)',
            'yield': 'Regiment(s), regimental/service number(s), corps, medals (1914/1914-15 Star, BWM, Victory), first theatre entry date, SWB cross-reference.',
            'action': 'Search WO 372 (TNA Discovery / Ancestry / Findmypast); inspect BOTH front and back of the card for address or Silver War Badge codes.',
        },
        {
            'step': 2,
            'source': 'Silver War Badge (SWB) Rolls (TNA WO 329)',
            'fire_status': 'SURVIVED INTACT',
            'yield': 'Exact enlistment date, exact discharge date, overseas indicator, and discharge reason (King\'s Regulations para 392 xvi wounds/sickness).',
            'action': 'Look for "SWB List" or "Para 392(xvi)" on WO 372 and pull the corresponding WO 329 roll entry.',
        },
        {
            'step': 3,
            'source': 'Unburnt Pension Files & Ledgers (TNA WO 364 & Ministry of Pensions PIN 26 / WFA Ledgers)',
            'fire_status': 'SURVIVED INTACT (stored outside Arnside Street)',
            'yield': 'Full medical board reports, home address, wife\'s marriage date, children\'s exact birthdates, and widow claims.',
            'action': 'Search WO 364 (Ancestry/Findmypast) and Western Front Association / IWM Pension Ledger Cards.',
        },
        {
            'step': 4,
            'source': 'Absent Voters Lists (1918-1921)',
            'fire_status': 'SURVIVED LOCALLY (County Record Offices / British Library / Ancestry)',
            'yield': 'Home street address + exact rank + regimental number + exact battalion/unit for serving soldiers in 1918-1921!',
            'action': 'Critical bridge when WO 372 only lists a regiment without a battalion number — check the soldier\'s 1918-1921 home constituency Electoral Register.',
        },
        {
            'step': 5,
            'source': 'Commonwealth War Graves Commission (CWGC) & Soldiers Died in the Great War (SDGW)',
            'fire_status': 'SURVIVED 100% INTACT (fatal casualties)',
            'yield': 'Battalion, date & theatre of death, birthplace/enlistment town, burial/memorial, and family inscription.',
            'action': 'Query cwgc.org in a standard browser (Azure WAF blocks automated CLI scraping).',
        },
        {
            'step': 6,
            'source': 'The Gazette (London, Edinburgh & Belfast Gazettes)',
            'fire_status': 'SURVIVED 100% INTACT (online JSON API)',
            'yield': 'Officer commissions, promotions, transfers, MC/MM/DCM/DSO/VC citations, and Mentions in Despatches.',
            'action': 'Run uk-gazette-military with --start-year 1914 --end-year 1920 (omit --categorycode for historical OCR pages!).',
        },
        {
            'step': 7,
            'source': 'Regimental War Diaries (TNA WO 95) & Local Newspapers (BNA)',
            'fire_status': 'SURVIVED INTACT',
            'yield': 'Day-by-day battalion movements, battles, casualties, plus hometown newspaper photos/letters/POW lists.',
            'action': 'Use battalion from Steps 1/4/5 to pull WO 95 War Diaries and search regional papers around casualty/medal dates.',
        },
        {
            'step': 8,
            'source': 'Verify Non-WO-363 Branches (ADM 188 Navy / AIR 79 RAF / BT 350 Merchant / CEF RG 150 / AIF B2455)',
            'fire_status': 'SURVIVED 100% INTACT',
            'yield': 'Complete intact service dossiers if he served in RN, RND, RAF, Merchant Navy, Canada, or Australia.',
            'action': 'Always rule out Dominion or Naval/Air branches when no Army WO 363 file appears.',
        },
    ]

    return {
        'disaster': '1940 UK Blitz Arnside Street Fire (September 1940, Walworth, London)',
        'branch': branch or 'unknown',
        'survival_assessment': survival_assessment,
        'reconstruction_stack': stack,
    }


def cmd_fire_reconstruction_plan(args: argparse.Namespace) -> dict:
    """Generate deterministic workaround plans for the 1973 NPRC Fire and 1940 UK Blitz Fire."""
    raw_d = args.disaster.strip().lower()
    alias = {
        '1973-nprc': '1973-nprc',
        '1973': '1973-nprc',
        'nprc': '1973-nprc',
        'st-louis': '1973-nprc',
        '1940-uk-blitz': '1940-uk-blitz',
        '1940': '1940-uk-blitz',
        'uk-blitz': '1940-uk-blitz',
        'arnside': '1940-uk-blitz',
        'all': 'all',
    }
    key = alias.get(raw_d)
    if not key:
        raise ValueError(f'Invalid --disaster {args.disaster!r}; choose 1973-nprc, 1940-uk-blitz, or all')

    plans = {}
    if key in ('1973-nprc', 'all'):
        plans['1973-nprc'] = _build_1973_nprc_plan(args.branch, args.era, args.state, args.surname)
    if key in ('1940-uk-blitz', 'all'):
        plans['1940-uk-blitz'] = _build_1940_uk_blitz_plan(args.branch)

    return {
        'tool': 'fire-reconstruction-plan',
        'status': 'DETERMINISTIC_COMPUTED',
        'disaster': key,
        'plans': plans,
    }


# ---------------------------------------------------------------------------
# Output & CLI Entrypoint
# ---------------------------------------------------------------------------

def write_output(data: dict, output_path: str) -> None:
    parent = os.path.dirname(os.path.abspath(output_path))
    if parent:
        os.makedirs(parent, exist_ok=True)
    with open(output_path, 'w', encoding='utf-8') as f:
        json.dump(data, f, indent=2, ensure_ascii=False)
    print(f'Success! Data written to: {output_path}')


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        description='Military Service, Pension & Fire-Reconstruction Forensics CLI'
    )
    sub = parser.add_subparsers(dest='command', required=True)

    # 1. nara-search
    p_nara = sub.add_parser(
        'nara-search',
        help='Search US National Archives Catalog (/proxy/v3/records/search) for pensions, CMSRs & military files',
    )
    p_nara.add_argument('--query', default='', help='Search query (e.g., "Cuthbertson pension", "World War II enlistment")')
    p_nara.add_argument('--naid', default='', help='Specific NARA Identifier (naId) to look up')
    p_nara.add_argument('--record-group', default='', help='Optional NARA Record Group number (e.g., 15, 24, 94, 127, 389, 407)')
    p_nara.add_argument('--level', default='', help='Optional levelOfDescription (recordGroup, series, fileUnit, item)')
    p_nara.add_argument('--online-only', action='store_true', help='Restrict to records with digitized files online')
    p_nara.add_argument('--limit', type=int, default=10, help='Maximum records to return (1-100)')
    p_nara.add_argument('--page', type=int, default=1, help='1-based result page')
    p_nara.add_argument('--output', required=True, help='Output UTF-8 JSON file path')

    # 2. uk-gazette-military
    p_gz = sub.add_parser(
        'uk-gazette-military',
        help='Search Official London, Edinburgh & Belfast Gazettes (1665-present) for military notices & awards',
    )
    p_gz.add_argument('--query', required=True, help='Search text (e.g., "Cuthbertson regiment", "Cuthbertson Military Cross")')
    p_gz.add_argument('--edition', default='all', choices=['all', 'london', 'edinburgh', 'belfast'], help='Gazette edition')
    p_gz.add_argument('--start-year', type=int, default=None, help='Optional start publish year (YYYY)')
    p_gz.add_argument('--end-year', type=int, default=None, help='Optional end publish year (YYYY)')
    p_gz.add_argument('--awards-only', action='store_true', help='Query /awards-and-accreditation/notice/data.json')
    p_gz.add_argument('--categorycode', default='', help='Optional Gazette categorycode (omit for historical WWI/WWII OCR pages)')
    p_gz.add_argument('--limit', type=int, default=10, help='Maximum notices to return (1-100)')
    p_gz.add_argument('--page', type=int, default=1, help='1-based result page')
    p_gz.add_argument('--output', required=True, help='Output UTF-8 JSON file path')

    # 3. ia-military
    p_ia = sub.add_parser(
        'ia-military',
        help='Search Internet Archive digitized military rosters, regimental histories & inside-book OCR',
    )
    p_ia.add_argument('--query', required=True, help='Search text (surname, regiment, unit, or roster title)')
    p_ia.add_argument('--mode', default='fts', choices=['fts', 'catalog'], help='fts (inside-book OCR) or catalog (metadata)')
    p_ia.add_argument('--raw', action='store_true', help='Send --query verbatim without adding military roster keywords')
    p_ia.add_argument('--limit', type=int, default=10, help='Maximum results to return')
    p_ia.add_argument('--output', required=True, help='Output UTF-8 JSON file path')

    # 4. wikidata-military
    p_wd = sub.add_parser(
        'wikidata-military',
        help='Resolve military personnel, ranks, branches, conflicts, awards & TNA/ODNB/CWGC IDs via Wikidata',
    )
    p_wd.add_argument('--query', default='', help='Person name to search (e.g., "Douglas Haig")')
    p_wd.add_argument('--sparql', default='', help='Optional custom read-only SPARQL query (overrides --query)')
    p_wd.add_argument('--limit', type=int, default=5, help='Maximum records to return')
    p_wd.add_argument('--output', required=True, help='Output UTF-8 JSON file path')

    # 5. draft-eligibility
    p_de = sub.add_parser(
        'draft-eligibility',
        help='Compute exact conscription, draft registration, and war-pension windows by birth year & country',
    )
    p_de.add_argument('--birth-year', type=int, default=None, help='Birth year (YYYY)')
    p_de.add_argument('--birth-date', default='', help='Optional exact birth date (YYYY-MM-DD) for boundary accuracy')
    p_de.add_argument(
        '--country',
        required=True,
        choices=['us', 'uk', 'italy', 'france', 'germany', 'canada', 'australia', 'all'],
        help='Country jurisdiction or all',
    )
    p_de.add_argument('--sex', default='M', choices=['M', 'F', 'all'], help='Biological/legal sex for historical conscription rules')
    p_de.add_argument('--output', required=True, help='Output UTF-8 JSON file path')

    # 6. fire-reconstruction-plan
    p_fr = sub.add_parser(
        'fire-reconstruction-plan',
        help='Generate exact primary-source workaround plans for the 1973 NPRC Fire and 1940 UK Blitz Fire',
    )
    p_fr.add_argument(
        '--disaster',
        required=True,
        help='1973-nprc, 1940-uk-blitz, or all (aliases: nprc, st-louis, uk-blitz, arnside)',
    )
    p_fr.add_argument('--branch', default='unknown', help='Service branch (army, air-force, navy, marines, coast-guard, raf, officer, unknown)')
    p_fr.add_argument('--era', default='unknown', help='Service era (wwi, wwii, korea, vietnam, unknown)')
    p_fr.add_argument('--state', default='', help='Optional 2-letter US state code for state bonus archive guidance (e.g., PA, NY, OH)')
    p_fr.add_argument('--surname', default='', help='Optional surname (flags USAF 1947-1964 Hubbard-Z heavy fire-loss range)')
    p_fr.add_argument('--output', required=True, help='Output UTF-8 JSON file path')

    return parser


def main() -> None:
    parser = build_parser()
    args = parser.parse_args()
    handlers = {
        'nara-search': cmd_nara_search,
        'uk-gazette-military': cmd_uk_gazette_military,
        'ia-military': cmd_ia_military,
        'wikidata-military': cmd_wikidata_military,
        'draft-eligibility': cmd_draft_eligibility,
        'fire-reconstruction-plan': cmd_fire_reconstruction_plan,
    }
    try:
        data = handlers[args.command](args)
        write_output(data, args.output)
    except Exception as exc:
        print(f'Error: {exc}', file=sys.stderr)
        sys.exit(1)


if __name__ == '__main__':
    main()
