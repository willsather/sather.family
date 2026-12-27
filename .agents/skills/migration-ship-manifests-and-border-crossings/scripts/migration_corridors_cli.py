#!/usr/bin/env python3
# Copyright 2026 Jacob Cuthbertson (@ItsCuthulhu)
# Licensed under the Apache License, Version 2.0 (see LICENSE and NOTICE).
#
# /// script
# requires-python = ">=3.10"
# dependencies = []
# ///
"""Stdlib-only CLI for Migration Ship Manifests, INS Stamps & Border-Crossing Forensics.

Live verified HTTP 200 API subcommands:
  nara-passengers   Search US National Archives Catalog (/proxy/v3/records/search)
                    for passenger arrival lists (RG 36, RG 85), St. Albans & US-Mexico
                    border crossings, ship lists, and naturalization indexes/files.
  ia-shipping       Search Internet Archive (/advancedsearch.php) scoped to passenger
                    arrival registers, steamship histories, Lloyd's Register,
                    emigration pamphlets, and port lists.
  wikidata-ships    Look up historical ocean liners & emigrant ships via the Wikidata
                    MediaWiki API (wbsearchentities + wbgetentities) for launch/service
                    dates, steamship operator/line, port of registry, fate, and URLs.

Deterministic archival forensic subcommands:
  manifest-columns  Return exact US/North American statutory manifest columns active
                    in a given year (1820-1957+) plus port-specific gaps & fire traps.
  decode-ins-stamp  Decode INS manifest margin annotations, detention/BSI codes, and
                    naturalization District-File verification numbers (e.g. 3-44210).
  corridor-router   Generate step-by-step archival routing for major migration corridors
                    including UK indirect transmigration, St. Albans, and border detours.

Stdlib-only, cross-process fcntl 1 req/s rate limit (/tmp/migration_corridors_ratelimit.lock),
UTF-8 JSON output via --output (or stdout if omitted).
"""

from __future__ import annotations

import argparse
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

LOCK_FILE = '/tmp/migration_corridors_ratelimit.lock'
MIN_INTERVAL = 1.0
USER_AGENT = (
    'MigrationManifestsForensicsCLI/1.0 '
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
    """Fetch JSON over HTTP GET, verifying the response is actual JSON rather than HTML."""
    hdrs = {'Accept': 'application/json'}
    if headers:
        hdrs.update(headers)
    text, resp_headers = rate_limited_get(url, headers=hdrs, timeout=timeout)
    ctype = resp_headers.get('content-type', '').lower()
    stripped = text.lstrip()
    if (
        not stripped
        or 'html' in ctype
        or stripped.startswith('<!doctype')
        or stripped.startswith('<html')
    ):
        raise RuntimeError(
            f'Endpoint returned non-JSON/HTML response (content-type={ctype!r}) for {url}'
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

NARA_MIGRATION_RGS = {
    '36': 'Records of the U.S. Customs Service (1820-1891 Customs Passenger Lists, Slave Manifests, Crew Lists)',
    '85': 'Records of the Immigration and Naturalization Service (1891+ Passenger Lists, St. Albans & US-Mexico Border Crossings, Chinese Exclusion Files, Naturalization Indexes/Files)',
}

NARA_SCOPE_KEYWORDS = (
    'passenger', 'manifest', 'border', 'crossing', 'albans', 'ship', 'vessel',
    'arrival', 'naturalization', 'immigration', 'customs', 'crew', 'emigrant',
    'deportation', 'chinese', 'visa', 'steamer', 'port',
)


def _format_nara_date(obj: dict | None) -> str | None:
    if not isinstance(obj, dict):
        return None
    if obj.get('logicalDate'):
        return str(obj['logicalDate'])
    if obj.get('year'):
        return str(obj['year'])
    return None


def _extract_nara_dates(rec: dict, ancestors: list[dict]) -> dict:
    start = _format_nara_date(rec.get('inclusiveStartDate'))
    end = _format_nara_date(rec.get('inclusiveEndDate'))
    source_level = rec.get('levelOfDescription') if (start or end) else None

    if not (start or end):
        for anc in sorted(ancestors, key=lambda a: a.get('distance', 99)):
            a_start = _format_nara_date(anc.get('inclusiveStartDate'))
            a_end = _format_nara_date(anc.get('inclusiveEndDate'))
            if a_start or a_end:
                start, end = a_start, a_end
                source_level = anc.get('levelOfDescription')
                break

    return {
        'inclusive_start': start,
        'inclusive_end': end,
        'date_source_level': source_level,
    }


def cmd_nara_passengers(args: argparse.Namespace) -> dict:
    """Query the live NARA Catalog /proxy/v3/records/search endpoint for migration records."""
    raw_q = (args.query or '').strip()
    if not raw_q and not args.naid:
        raise ValueError('Provide --query (or --naid) for nara-passengers')

    rg = (args.rg or 'all').strip().lower()
    if rg not in ('36', '85', 'all'):
        raise ValueError(f'Invalid --rg {args.rg!r}; choose 36, 85, or all')

    params: dict[str, str] = {
        'limit': str(min(max(args.limit, 1), 100)),
        'page': str(max(args.page, 1)),
    }

    scoped_query = raw_q
    if args.naid:
        params['naId_is'] = str(args.naid).strip()
    else:
        # NARA v3 fails on raw boolean OR syntax inside q; keep clean space-separated terms.
        clean_q = re.sub(r'\s+', ' ', raw_q)
        lower_q = clean_q.lower()
        if not args.raw and not any(k in lower_q for k in NARA_SCOPE_KEYWORDS):
            scoped_query = f'{clean_q} passenger'
        params['q'] = scoped_query

    if rg in ('36', '85'):
        params['recordGroupNumber'] = rg
    if args.online_only:
        params['availableOnline'] = 'true'

    url = 'https://catalog.archives.gov/proxy/v3/records/search?' + urllib_parse.urlencode(params)
    raw = rate_limited_get_json(url, timeout=30)

    hits_box = raw.get('body', {}).get('hits', {})
    total_obj = hits_box.get('total') or {}
    total_val = total_obj.get('value') if isinstance(total_obj, dict) else int(total_obj or 0)

    records = []
    for hit in (hits_box.get('hits') or [])[: args.limit]:
        rec = (hit.get('_source') or {}).get('record') or {}
        naid = rec.get('naId')
        raw_ancestors = rec.get('ancestors') or []
        rg_info = None
        series_info = None
        for a in raw_ancestors:
            if a.get('levelOfDescription') == 'recordGroup' or a.get('recordGroupNumber') is not None:
                rg_info = {
                    'record_group_number': a.get('recordGroupNumber'),
                    'title': a.get('title'),
                    'naId': a.get('naId'),
                }
            elif a.get('levelOfDescription') == 'series':
                series_info = {
                    'naId': a.get('naId'),
                    'title': a.get('title'),
                    'inclusive_start': _format_nara_date(a.get('inclusiveStartDate')),
                    'inclusive_end': _format_nara_date(a.get('inclusiveEndDate')),
                }

        dig_objs = rec.get('digitalObjects') or []
        sample_objects = [
            {
                'objectId': obj.get('objectId'),
                'filename': obj.get('objectFilename'),
                'type': obj.get('objectType'),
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
            'record_group': rg_info,
            'series': series_info,
            'dates': _extract_nara_dates(rec, raw_ancestors),
            'microform_publications': microforms,
            'scope_note': strip_html(rec.get('scopeAndContentNote'))[:500],
            'digital_objects_count': len(dig_objs),
            'sample_digital_objects': sample_objects,
        })

    return {
        'source': 'US National Archives Catalog (/proxy/v3/records/search)',
        'status': 'VERIFIED_LIVE_HTTP_200',
        'query_url': url,
        'user_query': raw_q,
        'effective_query': scoped_query if not args.naid else None,
        'naid': args.naid or None,
        'rg_filter': rg,
        'rg_note': NARA_MIGRATION_RGS.get(rg, 'All Record Groups (incl. RG 36, RG 85, RG 21 District Courts, RG 59 State Dept)'),
        'total_found': total_val,
        'page': args.page,
        'returned': len(records),
        'records': records,
    }


# ---------------------------------------------------------------------------
# 2. Live HTTP 200 API: Internet Archive Shipping & Passenger Registers
# ---------------------------------------------------------------------------

def cmd_ia_shipping(args: argparse.Namespace) -> dict:
    """Query Internet Archive (/advancedsearch.php) for shipping, Lloyd's Register, and passenger lists."""
    q = args.query.strip()
    if not q:
        raise ValueError('--query cannot be empty for ia-shipping')

    limit = min(max(args.limit, 1), 100)
    page = max(args.page, 1)

    if args.raw:
        expr = q
    else:
        expr = (
            f'({q}) AND (passenger OR manifest OR steamship OR "Lloyd\'s Register" '
            f'OR emigration OR shipping OR "port of" OR liner OR steerage OR "customs list") '
            f'AND mediatype:texts'
        )

    params_list = [
        ('q', expr),
        ('fl[]', 'identifier'),
        ('fl[]', 'title'),
        ('fl[]', 'creator'),
        ('fl[]', 'year'),
        ('fl[]', 'subject'),
        ('fl[]', 'description'),
        ('rows', str(limit)),
        ('page', str(page)),
        ('output', 'json'),
    ]
    url = 'https://archive.org/advancedsearch.php?' + urllib_parse.urlencode(params_list)
    raw = rate_limited_get_json(url, timeout=25)
    resp = raw.get('response', {})

    records = []
    for doc in (resp.get('docs') or [])[:limit]:
        ident = doc.get('identifier')
        desc = doc.get('description')
        if isinstance(desc, list):
            desc = ' '.join(str(x) for x in desc)
        records.append({
            'identifier': ident,
            'title': doc.get('title'),
            'creator': doc.get('creator'),
            'year': doc.get('year'),
            'subject': doc.get('subject'),
            'description': strip_html(desc)[:450] if desc else None,
            'details_url': f'https://archive.org/details/{ident}' if ident else None,
            'ocr_txt_url': f'https://archive.org/download/{ident}/{ident}_djvu.txt' if ident else None,
        })

    return {
        'source': 'Internet Archive Advanced Search (/advancedsearch.php — Shipping & Passenger Texts)',
        'status': 'VERIFIED_LIVE_HTTP_200',
        'query_url': url,
        'user_query': q,
        'effective_query': expr,
        'total_found': resp.get('numFound', len(records)),
        'page': page,
        'returned': len(records),
        'records': records,
    }


# ---------------------------------------------------------------------------
# 3. Live HTTP 200 API: Wikidata MediaWiki API (Historical Ocean Liners)
# ---------------------------------------------------------------------------

SHIP_TYPE_QIDS = {
    'Q11446',     # ship
    'Q12859788',  # steamship
    'Q852190',    # ocean liner
    'Q2055880',   # passenger ship
    'Q39804',     # cruise ship
    'Q161705',    # merchant ship
    'Q106259',    # clipper / sailing ship
    'Q220420',    # troopship
    'Q1184840',   # mail steamer
    'Q25653',     # ferry
    'Q177597',    # hospital ship
    'Q15726839',  # paddle steamer
}

SHIP_DESC_TERMS = (
    'ship', 'liner', 'steamship', 'steamer', 'vessel', 'packet', 'bark',
    'barque', 'brig', 'schooner', 'troopship', 'merchant', 'cruiser', 'ferry',
)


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
        elif dtype == 'quantity' and isinstance(val, dict):
            amt = str(val.get('amount', '')).lstrip('+')
            unit = val.get('unit', '')
            unit_qid = unit.rsplit('/', 1)[-1] if '/' in unit else ''
            vals.append(f'{amt} ({unit_qid})' if unit_qid else amt)
    return vals, qids


def _extract_wd_events(claims: dict) -> list[dict]:
    events: list[dict] = []
    for c in claims.get('P793', []):
        dv = c.get('mainsnak', {}).get('datavalue')
        if not dv or dv.get('type') != 'wikibase-entityid':
            continue
        ev_qid = dv.get('value', {}).get('id')
        if not ev_qid:
            continue
        quals = c.get('qualifiers', {})
        dates: list[str] = []
        for pdate in ('P585', 'P580', 'P582'):
            for qitem in quals.get(pdate, []):
                qdv = qitem.get('datavalue')
                if qdv and qdv.get('type') == 'time':
                    dates.append(str(qdv.get('value', {}).get('time', '')).lstrip('+').split('T')[0])
        events.append({'event_qid': ev_qid, 'dates': dates})
    return events


def _is_likely_ship(ent: dict, claims: dict) -> bool:
    _, p31_qids = _extract_wd_claims(claims, 'P31')
    if any(q in SHIP_TYPE_QIDS for q in p31_qids):
        return True
    if any(p in claims for p in ('P617', 'P532')):
        return True
    desc = (ent.get('descriptions', {}).get('en', {}).get('value') or '').lower()
    return any(t in desc for t in SHIP_DESC_TERMS)


def cmd_wikidata_ships(args: argparse.Namespace) -> dict:
    """Resolve historical ocean liners & emigrant vessels via Wikidata MediaWiki API."""
    q = args.query.strip()
    if not q:
        raise ValueError('--query cannot be empty for wikidata-ships')

    limit = min(max(args.limit, 1), 15)
    search_limit = min(max(limit * 3, 6), 20)

    search_url = 'https://www.wikidata.org/w/api.php?' + urllib_parse.urlencode({
        'action': 'wbsearchentities',
        'search': q,
        'language': 'en',
        'type': 'item',
        'limit': str(search_limit),
        'format': 'json',
    })
    sdata = rate_limited_get_json(search_url)
    ids = [h['id'] for h in (sdata.get('search') or []) if h.get('id')]
    if not ids:
        return {
            'source': 'Wikidata MediaWiki API (wbsearchentities + wbgetentities)',
            'status': 'VERIFIED_LIVE_HTTP_200',
            'query': q,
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

    ship_ids = [qid for qid in ids if _is_likely_ship(entities.get(qid, {}), entities.get(qid, {}).get('claims', {}))]
    selected_ids = (ship_ids or ids)[:limit]

    prop_qid_map = {
        'P31': 'vessel_types',
        'P137': 'operators',
        'P127': 'owners',
        'P532': 'ports_of_registry',
        'P176': 'builders',
        'P1071': 'built_at',
        'P17': 'countries',
    }
    ref_qids: set[str] = set()
    parsed_events: dict[str, list[dict]] = {}
    for qid in selected_ids:
        claims = entities.get(qid, {}).get('claims', {})
        for prop in prop_qid_map:
            _, qlist = _extract_wd_claims(claims, prop)
            ref_qids.update(qlist[:6])
        evs = _extract_wd_events(claims)
        parsed_events[qid] = evs
        for ev in evs:
            ref_qids.add(ev['event_qid'])

    ref_labels: dict[str, str] = {}
    ref_list = sorted(ref_qids)
    for i in range(0, len(ref_list), 50):
        chunk = ref_list[i:i + 50]
        ref_url = 'https://www.wikidata.org/w/api.php?' + urllib_parse.urlencode({
            'action': 'wbgetentities',
            'ids': '|'.join(chunk),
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
    for qid in selected_ids:
        ent = entities.get(qid, {})
        claims = ent.get('claims', {})

        resolved_qids = {}
        for prop, key in prop_qid_map.items():
            _, qlist = _extract_wd_claims(claims, prop)
            resolved_qids[key] = [ref_labels.get(x, x) for x in qlist[:6]]

        inception, _ = _extract_wd_claims(claims, 'P571')
        service_entry, _ = _extract_wd_claims(claims, 'P729')
        service_retirement, _ = _extract_wd_claims(claims, 'P730')
        dissolved, _ = _extract_wd_claims(claims, 'P576')
        yard_num, _ = _extract_wd_claims(claims, 'P617')
        commons_cat, _ = _extract_wd_claims(claims, 'P373')

        events = [
            {
                'event': ref_labels.get(ev['event_qid'], ev['event_qid']),
                'dates': ev['dates'],
            }
            for ev in parsed_events.get(qid, [])
        ]

        fate_hints = [
            ev for ev in events
            if any(w in ev['event'].lower() for w in ('wreck', 'sink', 'scrap', 'decommission', 'lost', 'collision', 'fire', 'break'))
        ]

        enwiki = ent.get('sitelinks', {}).get('enwiki', {}).get('title')
        records.append({
            'qid': qid,
            'label': ent.get('labels', {}).get('en', {}).get('value'),
            'description': ent.get('descriptions', {}).get('en', {}).get('value'),
            'wikidata_url': f'https://www.wikidata.org/wiki/{qid}',
            'enwiki_url': (
                'https://en.wikipedia.org/wiki/' + urllib_parse.quote(enwiki.replace(' ', '_'))
            ) if enwiki else None,
            'commons_category': commons_cat[0] if commons_cat else None,
            **resolved_qids,
            'yard_number': yard_num[0] if yard_num else None,
            'dates': {
                'inception': inception,
                'service_entry': service_entry,
                'service_retirement': service_retirement,
                'dissolved_or_demolished': dissolved,
            },
            'significant_events': events,
            'fate_summary': fate_hints or (['See significant_events / description'] if events else []),
        })

    return {
        'source': 'Wikidata MediaWiki API (wbsearchentities + wbgetentities; WDQS SPARQL avoided)',
        'status': 'VERIFIED_LIVE_HTTP_200',
        'query': q,
        'filtered_to_vessels': bool(ship_ids),
        'returned': len(records),
        'records': records,
    }


# ---------------------------------------------------------------------------
# 4. Deterministic Tool: Statutory Manifest Columns & Port Gaps (manifest-columns)
# ---------------------------------------------------------------------------

PORT_PROFILES = {
    'new-york': {
        'port_name': 'New York, NY (Castle Garden / Barge Office / Ellis Island)',
        'federal_coverage': '1820-1897 Customs (M237); 1897-1957 INS (T715); 1906-1942 Book Indexes (T612)',
        'facilities': [
            '1820-1855: Manhattan piers / Castle Garden precursors (Customs M237)',
            'Aug 1855 - Apr 1890: Castle Garden (NY State Emigrant Landing Depot)',
            'Apr 1890 - 31 Dec 1891: The Barge Office (federal control transition)',
            '1 Jan 1892 - 14 Jun 1897: Ellis Island (first wooden station)',
            '15 Jun 1897 - 16 Dec 1900: The Barge Office (temporary station after Ellis Island fire)',
            '17 Dec 1900 - Nov 1954: Ellis Island (rebuilt brick station)',
        ],
        'critical_traps': [
            '1897 ELLIS ISLAND FIRE MYTH: The 15 June 1897 fire destroyed NY State Castle Garden/Barge Office administrative files (1855-1890) and Ellis Island 1892-1897 station correspondence, NOT the federal US Customs Passenger Lists (M237, 1820-1897) or post-1897 INS lists (T715)!',
            'Ellis Island database (~65M records at statueofliberty.org) covers Port of New York ONLY (1820-1957) and requires free site login.',
            'Original paper manifests for NY were microfilmed and pulped; missing pages or unreadable edges cannot be re-scanned from originals — compare Ancestry, FamilySearch, and Hamburg/Bremen departure lists.',
        ],
    },
    'boston': {
        'port_name': 'Boston, MA',
        'federal_coverage': '1820-1891 Customs (M277); 1891-1943 INS (T843); 1943-1954 (T938 / index M265/T790)',
        'facilities': [
            '1820-1891: US Customs Lists (M277) + Massachusetts State Lists (1848-1891, often richer for Irish famine arrivals)',
            '1891-1943: INS Lists (T843) — major Cunard, Allan, White Star & Dominion Line port',
        ],
        'critical_traps': [
            'Mass State Passenger Lists (1848-1891, NARA M277 companion) sometimes survive for voyages missing from federal abstracts.',
            'Many Irish, Maritime Canadian, Scandinavian, and Italian immigrants bound for New England/Midwest landed in Boston rather than NY.',
        ],
    },
    'philadelphia': {
        'port_name': 'Philadelphia, PA',
        'federal_coverage': '1800-1882 Customs (M425); 1883-1948 INS (T840); 1948-1957+ (RG 85)',
        'facilities': [
            '1727-1808: Colonial Pennsylvania German/Foreign Passenger Oaths (Strassburger & Hinke)',
            '1800-1882: Customs Lists (M425)',
            '1883-1948: INS Passenger Lists (T840) — Red Star Line (Antwerp) & American Line (Liverpool)',
        ],
        'critical_traps': [
            'Philadelphia was a major Red Star Line terminus from Antwerp for Poles, Russians, Italians, and Belgian/German emigrants.',
        ],
    },
    'baltimore': {
        'port_name': 'Baltimore, MD (Locust Point)',
        'federal_coverage': '1820-1891 Customs (M255); 1891-1957 INS (T844)',
        'facilities': [
            '1820-1891: Customs Lists (M255)',
            '1891-1957: INS Lists (T844) — North German Lloyd (NDL) partner hub with B&O Railroad to the Midwest',
        ],
        'critical_traps': [
            'Baltimore was the #2 US entry port for Bremen North German Lloyd steamers (Germans, Bohemians, Poles, Lithuanians, Russian Jews) heading straight to Chicago, Ohio, Wisconsin, and Texas via B&O immigrant trains.',
            'City of Baltimore also kept parallel 1833-1866 City Passenger Lists (M575/Baltimore City Archives).',
        ],
    },
    'new-orleans': {
        'port_name': 'New Orleans, LA',
        'federal_coverage': '1820-1902 Customs (M259); 1903-1945 INS (T905); 1945-1952 (RG 85)',
        'facilities': [
            '1820-1902: Customs Lists (M259) — Mississippi River gateway for French/Alsatians & Germans',
            '1903-1945: INS Lists (T905) — major Sicilian/Southern Italian & Gulf/Central American port',
        ],
        'critical_traps': [
            'Midwest Germans (1830s-1860s) and Sicilians/Italians (1880s-1920s) heavily used New Orleans to reach St. Louis, Illinois, Louisiana, and Texas.',
            'Beware quarterly Customs abstract copies (M272) vs. original ships manifests (M259) which preserve fuller remarks.',
        ],
    },
    'galveston': {
        'port_name': 'Galveston, TX',
        'federal_coverage': '1846-1871 Customs (M575); 1896-1951 INS (M1359) [GAP 1871-1895!]',
        'facilities': [
            '1846-1871: Early Customs & Adelsverein German/Czech arrival records',
            '1896-1951: INS Lists (M1359) — incl. Galveston Movement (1907-1914 Jewish Territorial Organization)',
        ],
        'critical_traps': [
            'CRITICAL 1871-1895 FEDERAL GAP: Federal Galveston passenger manifests for Dec 1871 - Dec 1895 are largely missing/lost!',
            'Reconstruct 1871-1895 Galveston arrivals via Galveston Daily News marine intelligence, Bremen/Hamburg departure lists, and Texas naturalization declarations.',
        ],
    },
    'san-francisco': {
        'port_name': 'San Francisco, CA (Angel Island 1910-1940)',
        'federal_coverage': '1893-1957 INS (M1410); 1910-1940 Angel Island; 1882-1955 Chinese Exclusion Case Files (RG 85)',
        'facilities': [
            '1893-1957: INS Arrival Lists (M1410)',
            'Jan 1910 - Nov 1940: Angel Island Immigration Station (interrogation & detention hub)',
            '1882-1955: RG 85 Chinese Exclusion Act Case Files (San Francisco & Honolulu)',
        ],
        'critical_traps': [
            'CRITICAL 1906 EARTHQUAKE & FIRE LOSS: Pre-1893 San Francisco passenger manifests were destroyed in the April 1906 fire (and earlier 1851 fire)!',
            'Reconstruct 1849-1892 San Francisco arrivals via Daily Alta California / SF Call shipping columns, Louis J. Rasmussen reference series, and Honolulu/Victoria BC transit lists.',
        ],
    },
    'quebec': {
        'port_name': 'Quebec City, QC (and Montreal)',
        'federal_coverage': '1865-1935 LAC RG 76 Passenger Lists (St. Lawrence season Apr-Nov)',
        'facilities': [
            '1865-1935: Library and Archives Canada (LAC) Passenger Lists (RG 76)',
            '1832-1937: Grosse Île Quarantine Station (hospitals, deaths, orphans — BAnQ/LAC)',
        ],
        'critical_traps': [
            'CRITICAL PRE-1865 GAP: Regular surviving Canadian arrival lists begin in 1865; pre-1865 Quebec arrivals generally do NOT survive in central passenger lists.',
            'Up to half of Quebec/Montreal arrivals continued straight by rail to the US Midwest/New England — ALWAYS cross-check US St. Albans Border Crossings (M1464/M1461, 1895-1954)!',
        ],
    },
    'halifax': {
        'port_name': 'Halifax, NS (Pier 21 from 1928)',
        'federal_coverage': '1881-1935 LAC RG 76 Passenger Lists (year-round ice-free winter port)',
        'facilities': [
            '1881-1928: Deepwater Terminal / Pier 2 arrivals',
            '1928-1971: Pier 21 Immigration Shed (Canada\'s "Ellis Island")',
        ],
        'critical_traps': [
            'When the St. Lawrence froze (Nov-Apr), ships bound for Quebec/Montreal diverted to Halifax or Saint John NB — check Halifax for winter sailings!',
            'Like Quebec, many Halifax passengers were US-bound transmigrants captured in St. Albans Border Crossings (M1464/M1461).',
        ],
    },
    'st-albans': {
        'port_name': 'St. Albans District Canadian Border Crossings (ALL US-Canada Ports)',
        'federal_coverage': '1895-1954 INS (M1464 Soundex 1895-1924; M1461 Manifests 1895-1954; M1463/M1465)',
        'facilities': [
            'Covers ALL US-Canada rail, ferry, and road ports from Maine to Washington State (incl. Buffalo/Niagara, Detroit, Port Huron, Sault Ste. Marie, Noyes MN, Portal ND, Eastport ID, Vanceboro ME)',
            'Includes Canadian Atlantic pre-inspection manifests created at Quebec, Montreal, Halifax, and Saint John for US-bound passengers',
        ],
        'critical_traps': [
            'NAME TRAP: "St. Albans" is an administrative INS district name (District 1 / HQ in St. Albans, VT) — a Detroit, Buffalo, or Seattle rail crossing is STILL filed inside the St. Albans records!',
            'Border crossing manifests (especially Form 548 / 1906+) frequently state the exact original ocean ship, Canadian port, and date of landing in Canada!',
        ],
    },
    'el-paso': {
        'port_name': 'US-Mexico Border Crossings (El Paso, Laredo, Brownsville, Eagle Pass, Nogales)',
        'federal_coverage': '1895-1964 INS (El Paso M1757, Laredo M1772, Brownsville M1502, Nogales M1769)',
        'facilities': [
            '1903-1957: Statistical Manifests & Non-Statistical Border Crossing Cards (Form 548 / Form 121 / I-190)',
            '1942-1964: Bracero Program agricultural labor manifests & contracts',
        ],
        'critical_traps': [
            'HIDDEN NON-MEXICAN MIGRANTS: Syrians, Lebanese, Palestinians, Armenians, Chinese, Eastern European Jews, and Germans who landed at Veracruz, Tampico, or Havana frequently crossed overland at El Paso or Laredo!',
            'Local day-commuters often received Form 121 / Non-Statistical Crossing Cards separate from long-form immigration manifests — check both card indexes and book manifests.',
        ],
    },
}


def _statutory_era_for_year(year: int) -> dict:
    if year < 1820:
        return {
            'era': 'Pre-1820 Colonial & Early Federal Era (Before Steerage Act of 1819)',
            'statutory_basis': 'No uniform US federal passenger arrival mandate until 1 Jan 1820',
            'columns_present': [
                'Fragmentary port/colonial lists only (e.g., 1727-1808 Philadelphia foreign passenger oaths, 1800-1819 NY/Philadelphia/New Orleans customs fragments, ship indentures)',
            ],
            'missing_genealogy_fields': [
                'No standardized federal columns; town of origin rarely recorded outside German ship oaths or indenture contracts',
            ],
            'breakthrough_significance': (
                'Do not expect a standardized US federal ship manifest before 1820; reconstruct via colonial naturalizations, '
                'Pennsylvania German oaths (Strassburger & Hinke), indenture registers, and UK/German parish/port departure records.'
            ),
        }

    if 1820 <= year <= 1892:
        return {
            'era': '1820-1892 Customs Passenger Lists (Steerage Act of 1819, eff. 1 Jan 1820)',
            'statutory_basis': 'Act of 2 March 1819 (required shipmasters to file quarterly/voyage Customs lists)',
            'columns_present': [
                'Full name of passenger',
                'Age (years / months for infants)',
                'Sex',
                'Occupation',
                'Country to which they belong (allegiance / nationality)',
                'Country of which they intend to become inhabitants',
                'Died on the voyage (if applicable)',
            ],
            'missing_genealogy_fields': [
                'NO exact town/village of birth or last residence (exception: occasional clerk annotations on 1840s-1880s Bremen/Galveston/New Orleans lists)',
                'NO name/address of relative left behind in home country',
                'NO US destination street address or receiving relative',
                'NO physical description or literacy field',
            ],
            'breakthrough_significance': (
                'MINIMAL COLUMNS ERA: Match by family group/companions, age, occupation, and port/date. '
                'Use Hamburg (1850+) or Bremen (if surviving) departure lists, church records, or later return trips to recover the exact home village.'
            ),
        }

    if 1893 <= year <= 1896:
        return {
            'era': '1893-1896 Federal Immigration Lists (Immigration Act of 3 March 1893)',
            'statutory_basis': 'Act of 3 March 1893 (federal Bureau of Immigration enforcement)',
            'columns_present': [
                'Name, Age, Sex, Marital status, Occupation, Nationality, Last residence (early transition)',
                'Able to read / write (literacy)',
                'Final destination (State and City/Town)',
                'Whether having a ticket to final destination',
                'By whom passage was paid (self, relative, etc.)',
                'Whether in possession of money ($30+ threshold)',
                'Whether ever in the US before (and when/where!)',
                'Whether going to join a relative (NAME, RELATIONSHIP, and STREET ADDRESS!)',
                'Ever in prison/almshouse, polygamist, anarchist, contract laborer, physical/mental health',
            ],
            'missing_genealogy_fields': [
                'NO "Race or People" column yet (added 1903)',
                'NO exact town/city of birth yet (added 1906)',
                'NO Column 11 relative/friend in home country yet (added 1907)',
            ],
            'breakthrough_significance': (
                'FIRST MAJOR GENEALOGICAL EXPANSION: Added who paid passage, prior US visits, and the US receiving relative\'s name, relationship, and address.'
            ),
        }

    if 1897 <= year <= 1902:
        return {
            'era': '1897-1902 Last Residence Expansion',
            'statutory_basis': '1893 Act + INS manifest form revisions (1897)',
            'columns_present': [
                'All 1893 Immigration Act fields (marital status, occupation, literacy, destination, passage payer, money, prior US visits, US receiving relative)',
                'Last Permanent Residence (province/city/town — far richer than bare country!)',
            ],
            'missing_genealogy_fields': [
                'NO "Race or People" column yet (added 1903)',
                'NO exact birthplace town/city column yet (added 1906)',
                'NO Column 11 relative in home country yet (added 1907)',
            ],
            'breakthrough_significance': (
                'Added explicit Last Residence column alongside nationality — often the first clue to a specific town or shtetl before 1906/1907.'
            ),
        }

    if 1903 <= year <= 1905:
        return {
            'era': '1903-1905 Race/People Era (Immigration Act of 3 March 1903)',
            'statutory_basis': 'Act of 3 March 1903',
            'columns_present': [
                'All 1897 fields (including Last Residence & US receiving relative/address)',
                'NEW: "Race or People" column (e.g., Polish, Hebrew, Ruthenian, Slovak, Croatian, Lithuanian, German, North vs. South Italian)',
            ],
            'missing_genealogy_fields': [
                'NO exact city/town of birth yet (added 1906)',
                'NO Column 11 nearest relative/friend in home country yet (added 1907)',
            ],
            'breakthrough_significance': (
                'VITAL FOR MULTI-ETHNIC EMPIRES: Separates Poles, Ukrainians/Ruthenians, Jews, Slovaks, Croatians, and Germans who all carried identical "Austria", "Russia", or "Hungary" citizenship.'
            ),
        }

    if year == 1906:
        return {
            'era': '1906 Naturalization Act Transition (Act of 29 June 1906)',
            'statutory_basis': 'Naturalization Act of 29 June 1906 (effective late 1906; Certificate of Arrival requirement)',
            'columns_present': [
                'All 1903 fields (including Race/People, Last Residence, US receiving relative)',
                'NEW: Exact City/Town and Country of Birth',
                'NEW: Personal Physical Description (height, complexion, hair color, eye color, identifying marks)',
            ],
            'missing_genealogy_fields': [
                'Column 11 (nearest relative/friend in home country) enters standard 2-page forms in mid-1907',
            ],
            'breakthrough_significance': (
                'CRITICAL NATURALIZATION MILESTONE: Added exact birthplace town and physical description specifically so federal courts could issue Certificates of Arrival for post-27 Sep 1906 naturalizations.'
            ),
        }

    if 1907 <= year <= 1916:
        return {
            'era': '1907-1916 Golden 2-Page Manifest Era (Immigration Act of 20 February 1907)',
            'statutory_basis': 'Immigration Act of 20 February 1907 (30-column, 2-page spread)',
            'columns_present': [
                'PAGE 1: Name, Age, Sex, Marital status, Occupation, Literacy, Nationality, Race/People, Last permanent residence (country + city/town)',
                'PAGE 1 (COLUMN 11 — GOLDMINE!): Name and complete address of nearest relative or friend in country whence alien came!',
                'PAGE 1: Final destination (State + City/Town)',
                'PAGE 2: Ticket/passage payer, money on hand, prior US residence (dates/place), Name/relationship/address of US relative or friend joining, prison/polygamy/anarchist/health questions',
                'PAGE 2: Physical description (height, complexion, hair, eyes, marks) AND Exact Place of Birth (Country + City/Town)',
            ],
            'missing_genealogy_fields': [
                'Literacy language specification added in 1917; consular visa numbers added in 1924',
            ],
            'breakthrough_significance': (
                'SINGLE RICHEST GENEALOGICAL GOLDMINE IN US MIGRATION: A 2-page spread! ALWAYS inspect BOTH Page 1 and Page 2 (match by exact line number 1-30). Column 11 routinely names a father, mother, or spouse with exact village street/house address!'
            ),
        }

    if 1917 <= year <= 1923:
        return {
            'era': '1917-1923 Literacy & Language Era (Immigration Act of 5 February 1917)',
            'statutory_basis': 'Immigration Act of 5 February 1917 (35+ column 2-page spread)',
            'columns_present': [
                'All 1907 2-page fields (incl. Column 11 home-country relative, US receiving relative, physical description, exact birth town)',
                'NEW: Language in which alien is able to read/write (literacy test — reveals true mother tongue/minority dialect!)',
                'Asiatic Barred Zone & WWI/post-WWI quota/head-tax annotations',
            ],
            'missing_genealogy_fields': [
                'Consular Immigration Visa number/place/date added 1 July 1924',
            ],
            'breakthrough_significance': (
                'Preserves full 2-page 1907 richness PLUS explicit reading language (distinguishing Yiddish, Polish, Ukrainian, German, Hungarian, or Ladino speakers).'
            ),
        }

    # 1924+
    return {
        'era': '1924-1957+ Consular Visa & Quota Era (Immigration Act of 1924, eff. 1 July 1924)',
        'statutory_basis': 'Immigration Act of 1924 (Johnson-Reed Act) & 1940s-1950s INS revisions',
        'columns_present': [
            'All 1917 2-page fields (incl. Column 11 home relative, literacy language, US destination/relative, physical description, exact birthplace)',
            'NEW: Immigration Visa Number, Exact Place of Issue (US Consulate!), and Date of Visa Issue (under 1924 Act)',
            'Non-Immigrant / Quota classification (e.g., Sec. 3(2) visitor vs. Sec. 4(a) preference relative)',
            'Post-1940/1944 arrivals often add Alien Registration Number (A-Number) or airline/airport flight sheets',
        ],
        'missing_genealogy_fields': [
            'Post-1944/1950s airline & short-form manifests reduce narrative columns compared to 1907-1940 ship sheets; Visa/A-Files hold the full biography',
        ],
        'breakthrough_significance': (
            'DIRECT KEY TO USCIS VISA FILES (1 Jul 1924 - 31 Mar 1944): Copy the exact Immigration Visa Number, Consulate, and Issue Date from the manifest to request the full Visa File (birth certificate translations, police certs, photos, medical & sponsor affidavits) via USCIS Genealogy!'
        ),
    }


def cmd_manifest_columns(args: argparse.Namespace) -> dict:
    """Return statutory US/North American manifest columns and port-specific gaps for a year/port."""
    year = int(args.year)
    if year < 1600 or year > 2026:
        raise ValueError(f'Unrealistic arrival year {year}; provide a historical year between 1600 and 2026')

    era_info = _statutory_era_for_year(year)
    port_key = (args.port or '').strip().lower()
    port_info = None
    if port_key:
        if port_key not in PORT_PROFILES:
            raise ValueError(
                f'Unknown --port {args.port!r}; choose from: {", ".join(sorted(PORT_PROFILES))}'
            )
        port_info = PORT_PROFILES[port_key]

    return {
        'year': year,
        'two_page_manifest_era': year >= 1907,
        'statutory_manifest_format': era_info,
        'port_profile': port_info,
        'research_checklist': [
            'Always read BOTH pages of post-1907 manifests (match exact line number 1-30 across Sheet 1 and Sheet 2).',
            'Flip to the end of the vessel\'s manifest for "Record of Detained Aliens" and "Board of Special Inquiry" pages.',
            'Inspect later different-ink margin stamps (e.g., 2-145892, C/A, 505, 404) — they point straight to Naturalization C-Files or Registry Files.',
        ],
    }


# ---------------------------------------------------------------------------
# 5. Deterministic Tool: INS Manifest Stamp & Annotation Decoder
# ---------------------------------------------------------------------------

INS_DISTRICTS = {
    '1': {'city': 'Boston, MA', 'jurisdiction': 'New England (MA, ME, NH, VT; RI/CT early periods)'},
    '2': {'city': 'New York, NY', 'jurisdiction': 'Southern & Eastern NY, NYC (Northern NJ until Newark District 21 split)'},
    '3': {'city': 'Philadelphia, PA', 'jurisdiction': 'Eastern PA, DE, Southern NJ'},
    '4': {'city': 'Baltimore, MD', 'jurisdiction': 'MD, DC (and VA/WV early periods)'},
    '5': {'city': 'Norfolk / Richmond, VA', 'jurisdiction': 'VA, NC'},
    '6': {'city': 'Savannah / Atlanta, GA', 'jurisdiction': 'Southeast (GA, SC, FL, AL, TN)'},
    '7': {'city': 'Buffalo, NY', 'jurisdiction': 'Western & Northern NY'},
    '8': {'city': 'Detroit, MI', 'jurisdiction': 'MI (and northern OH/IN boundary shifts)'},
    '9': {'city': 'Cincinnati, OH', 'jurisdiction': 'Southern OH, KY, IN'},
    '10': {'city': 'Cleveland, OH / Pittsburgh, PA', 'jurisdiction': 'Northern OH / Western PA (historical district numbering shifted; check both Cleveland & Pittsburgh federal courts)'},
    '11': {'city': 'Chicago, IL', 'jurisdiction': 'Northern IL, WI, IA, northern IN'},
    '12': {'city': 'St. Louis, MO', 'jurisdiction': 'Eastern MO, Southern IL, AR'},
    '13': {'city': 'San Francisco, CA', 'jurisdiction': 'Northern CA, NV, HI (early Pacific)'},
    '14': {'city': 'San Antonio / El Paso, TX', 'jurisdiction': 'TX, NM'},
    '15': {'city': 'Kansas City, MO', 'jurisdiction': 'Western MO, KS, OK (CO/NE early periods)'},
    '16': {'city': 'Los Angeles, CA', 'jurisdiction': 'Southern CA, AZ'},
    '17': {'city': 'New Orleans, LA', 'jurisdiction': 'LA, MS, Gulf Coast'},
    '18': {'city': 'Seattle, WA', 'jurisdiction': 'WA, AK, ID, MT (and OR early periods)'},
    '19': {'city': 'Omaha / Denver', 'jurisdiction': 'NE, CO, WY, UT (later Denver/Omaha splits)'},
    '20': {'city': 'St. Paul / Duluth, MN', 'jurisdiction': 'MN, ND, SD, Upper MI'},
    '21': {'city': 'Newark, NJ', 'jurisdiction': 'Northern NJ (created when split from NY District 2)'},
    '22': {'city': 'Portland, OR', 'jurisdiction': 'OR, parts of ID'},
    '23': {'city': 'Hartford, CT', 'jurisdiction': 'CT, RI'},
}

INS_CODES = {
    'C/A': {
        'meaning': 'Certificate of Arrival Issued (Naturalization Verification)',
        'era': 'Post-27 Sep 1906',
        'action': (
            'Indicates INS clerks located this arrival to issue a Certificate of Arrival for a Petition for Naturalization. '
            'Search federal and county court Petitions for Naturalization ~1 to 12 months AFTER the handwritten stamp date, '
            'and request the USCIS C-File via Form G-1041 / G-1041A.'
        ),
    },
    '505': {
        'meaning': 'INS Form 505 — Application/Verification for Certificate of Arrival',
        'era': '1920s-1950s',
        'action': (
            'Form 505 was the standard verification slip linking a naturalization petition back to the ship manifest. '
            'Look for a companion District-File number (e.g., 2-145892) and date; pull the corresponding Petition for Naturalization and USCIS C-File.'
        ),
    },
    '404': {
        'meaning': 'Registry Act of 2 March 1929 / Form 404 Verification (No Original Manifest Found or Pre-1921 Registry)',
        'era': '1929-1944+ (for arrivals prior to 3 Jun 1921, later extended)',
        'action': (
            'GOLDMINE POINTER: Under the Registry Act of 1929, immigrants who arrived before 3 June 1921 without a verifiable manifest '
            '(or under a different spelling) could create a lawful Record of Registry (Form 659 / 404). '
            'Order the **USCIS Registry File (1929-1944)** — it often contains photographs, signed affidavits, marriage/birth proofs, and the true alias story!'
        ),
    },
    'LPC': {
        'meaning': 'Likely to Become a Public Charge',
        'era': '1891-1950s',
        'action': (
            'The most common detention reason at Ellis Island and other US ports (especially for single women, elderly parents, or travelers with <$25). '
            'FLIP TO THE END OF THE SHIP MANIFEST for the "Record of Detained Aliens" and "Board of Special Inquiry" pages — usually shows the relative who posted bond or picked them up!'
        ),
    },
    'BSI': {
        'meaning': 'Board of Special Inquiry Hearing',
        'era': '1893-1950s',
        'action': (
            'MANDATORY NEXT STEP: Flip forward to the "Record of Aliens Held for Special Inquiry" pages at the end of that ship\'s manifest! '
            'BSI pages record exact hearing testimony, witnesses/sponsors, home/US addresses, and Admit vs. Exclude disposition.'
        ),
    },
    'SI': {
        'meaning': 'Held for Special Inquiry (Board of Special Inquiry)',
        'era': '1893-1950s',
        'action': (
            'Identical to BSI: inspect the "Record of Aliens Held for Special Inquiry" pages at the back of the vessel\'s manifest '
            'and check NARA RG 85 appeal/exclusion files if excluded.'
        ),
    },
    'X': {
        'meaning': 'Detained at Arrival (Temporary Hold)',
        'era': '1892-1950s',
        'action': (
            'Check the "Record of Detained Aliens" sheets at the end of the ship\'s manifest. '
            'Captures exact name/relationship/address of the person who claimed the detainee, meals billed, and release date/time.'
        ),
    },
    'D': {
        'meaning': 'Detained or Deported (Context-Dependent: Detained Sheet vs. Warrant/Deportation)',
        'era': '1892-1950s',
        'action': (
            'Check both "Record of Detained Aliens" at the end of the manifest AND whether a "W" / "Deported" stamp appears '
            '(if deported, check NARA RG 85 Deportation/Warrant files).'
        ),
    },
    'HOSP': {
        'meaning': 'Hospitalized at Port Immigration Hospital',
        'era': '1892-1950s',
        'action': (
            'Passenger was sent to the port hospital (e.g., Ellis Island Contagious Disease or General Hospital) for conditions such as trachoma, favus, or measles. '
            'Check Detention/Hospital discharge sheets at the end of the manifest — admission date may be weeks after ship arrival!'
        ),
    },
    'TRACHOMA': {
        'meaning': 'Medical Exclusion / Hospital Hold for Trachoma (Eye Infection)',
        'era': '1897-1930s',
        'action': (
            'Check Detention/BSI/Hospital pages at the end of the manifest. Trachoma frequently caused deportation unless cured in hospital or appealed; '
            'search for a second voyage months later or an overland Canadian/Mexican detour if excluded.'
        ),
    },
    'USC': {
        'meaning': 'United States Citizen (Native-Born or Previously Naturalized)',
        'era': '1890s-1950s',
        'action': (
            'Passenger claimed US citizenship upon arrival (often returning from a visit home). '
            'Search **US Passport Applications (1795-1925, NARA M1490/M1372)** and look for naturalization court/date notes written in the occupation or remarks column!'
        ),
    },
    'US CIT': {
        'meaning': 'United States Citizen (Returning Citizen)',
        'era': '1890s-1950s',
        'action': (
            'Search US Passport Applications (NARA M1490/M1372) and check prior arrival + naturalization records; '
            'note that married women/minors before 22 Sep 1922 could hold derivative citizenship via husband/father.'
        ),
    },
    'NON-IMM': {
        'meaning': 'Non-Immigrant / Temporary Visitor (Often Sec. 3(2) under 1924 Act)',
        'era': '1924-1957',
        'action': (
            'Admitted temporarily (visitor, business, transit, diplomat) rather than as a quota immigrant. '
            'Explains why no Consular Immigration Visa File or naturalization exists for that specific crossing — look for a later permanent-entry voyage.'
        ),
    },
    'SEC. 3(2)': {
        'meaning': 'Temporary Visitor for Business or Pleasure (Section 3(2), Immigration Act of 1924)',
        'era': '1924-1952',
        'action': (
            'Admitted temporarily under Sec. 3(2) (no permanent quota visa number issued). If the person later stayed permanently, search for a status adjustment, Registry File, or second entry.'
        ),
    },
    'W': {
        'meaning': 'Warrant / Warrant of Arrest or Deportation',
        'era': '1900s-1950s',
        'action': (
            'Indicates deportation proceedings or warrant verification; check BSI pages and NARA RG 85 Deportation/Warrant case files.'
        ),
    },
    'NOB': {
        'meaning': 'Not On Board (Crossed-Out Line — Did Not Sail)',
        'era': '1890s-1950s',
        'action': (
            'Line was typed overseas when the ticket was booked, but the passenger missed or cancelled the sailing. '
            'Look on the next 1-3 sailings of the same steamship line (1-4 weeks later) for the true arrival!'
        ),
    },
    'NOT SHIPPED': {
        'meaning': 'Ticket Unused / Passenger Did Not Sail on This Vessel',
        'era': '1890s-1950s',
        'action': 'Search subsequent sailings of the same steamship line within the next 1-6 weeks.',
    },
    'DID NOT SAIL': {
        'meaning': 'Passenger Did Not Board This Voyage',
        'era': '1890s-1950s',
        'action': 'Do NOT use this ship date as the arrival date; search subsequent sailings.',
    },
}


def _decode_single_code(token: str) -> dict:
    raw = token.strip()
    upper = raw.upper()

    # Check exact or normalized match in INS_CODES
    norm = re.sub(r'\s+', ' ', upper)
    if norm in INS_CODES:
        return {
            'input': raw,
            'match_type': 'STANDARD_INS_ANNOTATION',
            **INS_CODES[norm],
        }

    # Naturalization District prefix e.g. "3-44210", "2-145892", "11X-9932", "2-145892 5/12/38"
    m_dist = re.match(
        r'^(\d{1,2})\s*([A-Z]{0,2})\s*[-–/]\s*([A-Z0-9]+)(?:\s+(.*))?$',
        norm,
    )
    if m_dist:
        dist_num = str(int(m_dist.group(1)))
        sub_flag = m_dist.group(2)
        file_num = m_dist.group(3)
        trailing = (m_dist.group(4) or '').strip()
        dist_info = INS_DISTRICTS.get(dist_num)
        if dist_info:
            sub_note = ''
            if sub_flag == 'X':
                sub_note = (
                    ' The "X" suffix often marks a special verification / Registry Act / non-standard '
                    'Certificate of Arrival or derivative-status lookup.'
                )
            elif sub_flag:
                sub_note = f' Sub-prefix {sub_flag!r} denotes an administrative sub-office or form series.'

            return {
                'input': raw,
                'match_type': 'NATURALIZATION_DISTRICT_VERIFICATION',
                'district_number': int(dist_num),
                'sub_prefix': sub_flag or None,
                'control_or_file_number': file_num,
                'trailing_annotation': trailing or None,
                'district_office': dist_info['city'],
                'district_jurisdiction': dist_info['jurisdiction'],
                'meaning': (
                    f'INS Naturalization District {dist_num} ({dist_info["city"]}) Certificate of Arrival / '
                    f'Form 505 verification stamp (control #{file_num}).{sub_note}'
                ),
                'action': (
                    f'Search federal and county court Petitions for Naturalization in District {dist_num} '
                    f'({dist_info["jurisdiction"]}) around the stamp date (typically 1-12 months after verification), '
                    f'and use this District/File annotation when ordering the USCIS C-File (Form G-1041 / G-1041A).'
                ),
            }

    # Check "2nd page / line X" or "Page X Line Y"
    m_pg = re.search(r'(?:2ND\s*PAGE|PAGE\s*(\d+))?.*?\bLINE\s*(\d+)', norm)
    if m_pg or '2ND PAGE' in norm:
        return {
            'input': raw,
            'match_type': 'MANIFEST_CROSS_REFERENCE',
            'meaning': 'Cross-reference to another manifest page, Sheet 2, or Detention/SI page line number.',
            'action': 'Navigate to the referenced page/line on the same vessel manifest (matching Sheet 1 <-> Sheet 2 or Detention sheets).',
        }

    # Partial keyword matches (e.g. "C/A 4-12-36", "BSI LPC", "3(2)")
    matched_sub = []
    for k, v in INS_CODES.items():
        if re.search(rf'(?:^|\W){re.escape(k)}(?:$|\W)', norm):
            matched_sub.append({'code': k, **v})
    if matched_sub:
        return {
            'input': raw,
            'match_type': 'COMPOSITE_INS_ANNOTATION',
            'matched_tokens': matched_sub,
        }

    return {
        'input': raw,
        'match_type': 'UNRECOGNIZED_ANNOTATION',
        'meaning': 'Exact pattern not in built-in INS stamp table.',
        'action': (
            'Check whether the stamp is a date (MM/DD/YY verification date), clerk initials, '
            'or vessel/line cross-reference; inspect the top/bottom header and Detention/BSI pages of the same manifest.'
        ),
    }


def cmd_decode_ins_stamp(args: argparse.Namespace) -> dict:
    """Decode one or more INS manifest margin stamps, district prefixes, or detention marks."""
    raw_code = args.code.strip()
    if not raw_code:
        raise ValueError('--code cannot be empty for decode-ins-stamp')

    tokens = [t.strip() for t in raw_code.split(',') if t.strip()]
    decoded = [_decode_single_code(tok) for tok in tokens]
    return {
        'input': raw_code,
        'decoded_count': len(decoded),
        'decoded': decoded,
        'manifest_rule_of_thumb': (
            'Stamps written later in a different ink/hand almost always reflect a naturalization Certificate of Arrival '
            'or Registry check (1906-1956), whereas red/blue/pencil arrival-day marks (X, LPC, BSI, NOB) were made at the pier.'
        ),
    }


# ---------------------------------------------------------------------------
# 6. Deterministic Tool: Migration Corridor Archival Router (corridor-router)
# ---------------------------------------------------------------------------

CORRIDORS = {
    'europe-to-us': {
        'title': 'Continental Europe -> US Atlantic & Gulf Ports (1820-1957)',
        'summary': 'Direct ocean liner & sailing packet crossings from Continental/Mediterranean ports to NY, Boston, Philadelphia, Baltimore, New Orleans, and Galveston.',
        'primary_departure_archives': [
            'Hamburg Passenger Lists (1850-1934, Staatsarchiv Hamburg / Ancestry col. 1068) — CRITICAL 1915-1919 WWI GAP; includes both Direct and Indirect (transmigrant) lists.',
            'Bremen / Bremerhaven (WARNING: Mostly destroyed! Complete runs survive ONLY for 1907-1908, 1913-1914, and 1920-1939 via NYPL/Maus; do not hunt missing years!).',
            'Antwerp, Belgium (Red Star Line / Antwerp Police Foreigner Dossiers 1840-1930 at FelixArchief & FamilySearch).',
            'Rotterdam, Netherlands (Holland-America Line passenger lists at Stadsarchief Rotterdam / FamilySearch).',
            'Naples, Palermo, Genoa & Trieste (Italian/Austro-Hungarian ports — note pre-1900 Italian departure lists are fragmentary; pair with municipal Passaporti & Liste di Leva).',
            'Le Havre & Cherbourg, France (Compagnie Générale Transatlantique / French Line).',
        ],
        'us_arrival_archives': [
            'New York (M237 1820-1897, T715 1897-1957) — Ellis Island Foundation DB covers NY ONLY (login required).',
            'Baltimore (M255/T844, major North German Lloyd Bremen hub), Philadelphia (M425/T840, Red Star/American Line), Boston (M277/T843), New Orleans (M259/T905), Galveston (M575/M1359 — 1871-1895 gap!).',
            'USCIS Genealogy Program: C-Files (1906-1956), Visa Files (1924-1944), Registry Files (1929-1944), A-Files (1944-1951).',
        ],
        'hidden_traps': [
            '1897 Ellis Island fire did NOT destroy federal 1820-1897 (M237) or post-1897 (T715) manifests.',
            'Ellis Island clerks did NOT invent/Americanize names — manifests were typed/written at European ticket offices & embarkation ports.',
        ],
    },
    'uk-indirect-transmigration': {
        'title': 'UK Indirect Transmigration Route (Continental Europe -> UK East Coast -> Rail -> Liverpool/Glasgow/Southampton -> North America)',
        'summary': (
            'Explains why millions of Poles, Lithuanians, Eastern European Jews, Swedes, Norwegians, Finns, Czechs, and Germans '
            'show "Liverpool", "Glasgow", or "Southampton" as their port of departure!'
        ),
        'how_the_route_worked': [
            '1. Emigrant boarded a feeder steamer at Hamburg, Bremen, Libau (Liepāja), Gothenburg, Malmö, Christiania (Oslo), Copenhagen, Rotterdam, or Antwerp.',
            '2. Crossed the North Sea to Hull, Grimsby, West Hartlepool, Leith (Edinburgh), or London.',
            '3. Took an emigrant train across Great Britain (e.g., Hull -> Liverpool via North Eastern / Lancashire & Yorkshire Railway) managed by shipping agents.',
            '4. Boarded a Cunard, White Star, Allan, Dominion, or American Line liner at Liverpool, Glasgow, or Southampton bound for New York, Boston, Philadelphia, Quebec, or Halifax.',
        ],
        'archival_search_stack': [
            'Hamburg Indirect Passenger Lists ("Indirekte Listen", 1854-1910): explicitly capture passengers sailing from Hamburg via Hull/Grimsby/Liverpool!',
            'UK Outward Passenger Lists (TNA BT 27, 1890-1960, on Findmypast/Ancestry — DOCUMENTED paywall): covers departures from Liverpool/Glasgow/Southampton, EXCEPT note some short-stay transmigrants prior to 1906 or on specific feeder tickets were excluded or under-recorded.',
            'Scandinavian Police Emigration Protocols (Gothenburg/Malmö/Stockholm, Oslo/Trondheim/Bergen, Copenhagen): list the feeder ship AND final North American destination!',
            'US/Canadian Arrival Manifests: show Liverpool/Glasgow as port of embarkation, while "Race or People", "Last Residence", and "Place of Birth" reveal the true Continental origin.',
        ],
        'hidden_traps': [
            'NEVER assume an ancestor who sailed from Liverpool or Glasgow was English or Scottish — check Race/People and Last Residence!',
            'Liverpool/UK BT 27 lists BEFORE 1890 did not survive at The National Archives.',
        ],
    },
    'st-albans-canadian': {
        'title': 'St. Albans District Canadian Border Crossings (1895-1954)',
        'summary': (
            'Captures immigrants (and Canadians) entering the US via Quebec, Halifax, Saint John, Montreal, Buffalo/Niagara, Detroit, '
            'Port Huron, Minnesota, North Dakota, Montana, and Washington State.'
        ),
        'how_the_route_worked': [
            'Steamship lines (Allan, Donaldson, Canadian Pacific, White Star Dominion) sold cheaper combination ship+rail tickets via Quebec City (summer) or Halifax/Saint John (winter) straight to Chicago, Detroit, Minneapolis, Boston, or New York.',
            'US INS officers pre-inspected US-bound passengers at Canadian Atlantic ports OR inspected them at US-Canada border rail stations.',
        ],
        'archival_search_stack': [
            'NARA M1464: Soundex Index to Canadian Border Entries through the St. Albans, VT District (1895-1924) — search Soundex even if entry was at Detroit or Buffalo!',
            'NARA M1461: Manifests of Passengers Arriving in the St. Albans, VT District through Canadian Pacific and Atlantic Ports (1895-1954).',
            'NARA M1463 / M1465 & Detroit/Buffalo/Seattle separate border crossing series (post-1906/1924 cards).',
            'Library and Archives Canada (LAC RG 76, 1865-1935 — DOCUMENTED WAF portal): pull the matching Quebec/Halifax/Saint John ocean manifest!',
        ],
        'hidden_traps': [
            'NAME TRAP: "St. Albans" is the INS administrative district, NOT just Vermont — Detroit, Niagara Falls, Noyes MN, and Eastport ID crossings appear here!',
            'Many St. Albans border cards (1906+) explicitly record the original ocean ship name and Canadian landing date, solving missing Atlantic arrivals.',
        ],
    },
    'us-mexico-border': {
        'title': 'US-Mexico Border Crossings & Maritime Veracruz/Havana Detours (1895-1964)',
        'summary': (
            'Covers Mexican labor/family migration AND European, Middle Eastern, Jewish, and Chinese immigrants entering North America via Mexico or Cuba.'
        ),
        'archival_search_stack': [
            'NARA RG 85 El Paso (M1757 / A3447), Laredo (M1772 / A3379), Brownsville (M1502), Eagle Pass (M1755), and Nogales (M1769) manifests (1895-1964).',
            'Statistical vs. Non-Statistical Crossing Cards (Form 548 / Form 121 / I-190, 1903-1957).',
            'Bracero Program (1942-1964) agricultural contracting & identification records.',
            'Mexican National Archive (AGN) / Veracruz & Tampico port passenger arrivals + Cuban Havana arrivals for 1920s quota-waiting emigrants.',
        ],
        'hidden_traps': [
            'HIDDEN GLOBAL MIGRANTS: After the 1921/1924 US Quota Acts, thousands of Syrians, Lebanese, Armenians, Eastern European Jews, Spaniards, and Chinese landed at Veracruz, Tampico, or Havana and crossed overland at El Paso/Laredo!',
            'Verify whether a cross-border ancestor holds a statistical long-form manifest (with Column 11 home relative) or a shorter local border-crossing card.',
        ],
    },
    'pacific-angel-island': {
        'title': 'Pacific & Angel Island Migration Corridor (1849-1957)',
        'summary': 'Covers trans-Pacific arrivals at San Francisco (Angel Island 1910-1940), Honolulu, Seattle, and Victoria/Vancouver BC, plus Chinese Exclusion Case Files.',
        'archival_search_stack': [
            'San Francisco INS Passenger Lists (NARA M1410, 1893-1957) & Angel Island Detention/BSI records (1910-1940).',
            'NARA RG 85 Chinese Exclusion Act Case Files (1882-1943, San Francisco/Honolulu/Seattle/NY): interrogation transcripts, family diagrams, village maps, and photos (including "Paper Son" confession adjustments 1956-1965).',
            'Honolulu (M1438/M1380), Seattle (M1383), and LAC Victoria/Vancouver BC Chinese Head Tax & Passenger Lists (1885-1923).',
            '1849-1892 San Francisco Fire Reconstruction: Daily Alta California / SF Call marine intelligence, Louis Rasmussen books, and Hawaiian Kingdom / Victoria BC port logs.',
        ],
        'hidden_traps': [
            'Pre-1893 San Francisco manifests burned in the 1906 earthquake & fire — do not expect federal manifests there before 1893.',
            'US-born/resident Chinese returning from China often have rich RG 85 "Return Certificate" files containing 20-50 pages of family testimony!',
        ],
    },
    'south-america-atlantic': {
        'title': 'South America & Caribbean Stepping-Stone Corridors (1850-1960)',
        'summary': 'Covers European/Middle Eastern migration to Argentina, Brazil, Uruguay, and Cuba — including "step-migration" northward after 1924.',
        'archival_search_stack': [
            'Buenos Aires, Argentina: CEMLA (Centro de Estudios Migratorios Latinoamericanos, 1882-1960 — DOCUMENTED CAPTCHA portal) + AGN passenger lists + Hotel de Inmigrantes.',
            'Brazil: Arquivo Nacional (Rio de Janeiro) & Hospedaria de Imigrantes (São Paulo — Museu da Imigração) + Cartórios civil records.',
            'Havana, Cuba & Montevideo, Uruguay: Port lists and post-1921 Jewish/European relief society (HIAS/JDC) transit rosters.',
        ],
        'hidden_traps': [
            'US QUOTA ACT STEP-MIGRATION: When the 1921/1924 US quotas slammed shut, families sailed to Buenos Aires, Santos, Montevideo, or Havana, then sent a sibling or migrated to the US years later (appearing as "Last Residence: Cuba/Argentina" on US manifests!).',
            'CEMLA uses a live CAPTCHA; query interactively in a browser rather than automating.',
        ],
    },
    'chain-migration': {
        'title': 'Chain Migration, Multi-Voyage & FAN-Club Manifest Forensics',
        'summary': 'Extracts maximum genealogical proof by chaining repeat voyages, traveling companions, and "Going to join..." relatives.',
        'forensic_protocol': [
            '1. ALWAYS CHECK FOR A 2ND OR 3RD VOYAGE: An immigrant who first arrived in 1888 (minimal Customs list, NO village!) and visited home in 1909 re-entered on a 2-page 1907-format manifest with exact birthplace, physical description, naturalization citation, or US Citizen status!',
            '2. MINE COLUMN 11 + "GOING TO JOIN": Plot the home-country contact (Col. 11) and the US receiving relative/address onto a FAN-club table; neighbors on lines immediately above and below often came from the exact same village!',
            '3. FOLLOW PRE-PAID TICKETS & BOARD OF SPECIAL INQUIRY: When a manifest says "Passage paid by brother-in-law [Name]" or "BSI / LPC", check the Detention/BSI sheets at the back of the ship\'s manifest for full street addresses and affidavits.',
            '4. CHAIN SIBLINGS & COLLATERAL PAESANI: If your ancestor arrived before 1897 with no town listed, trace every brother, sister, cousin, or boardinghouse neighbor who arrived 1907-1924 — their Column 11 will give the exact village!',
        ],
        'hidden_traps': [
            'Do not stop after finding one manifest! Many laborers made 2-5 transatlantic trips ("birds of passage") between 1895 and 1924.',
        ],
    },
}


def cmd_corridor_router(args: argparse.Namespace) -> dict:
    """Return step-by-step archival routing for a specific migration corridor."""
    key = args.corridor.strip().lower()
    if key not in CORRIDORS:
        raise ValueError(
            f'Unknown --corridor {args.corridor!r}; choose from: {", ".join(sorted(CORRIDORS))}'
        )
    return {
        'corridor': key,
        **CORRIDORS[key],
        'documented_blocked_portals_reminder': {
            'ancestry': 'DOCUMENTED paywall / subscription required',
            'familysearch': 'DOCUMENTED login required for full index & film images',
            'statue_of_liberty_ellis_island': 'DOCUMENTED login required for search; covers Port of NY 1820-1957 ONLY',
            'castlegarden_org': 'DOCUMENTED legacy HTML portal (coverage 1820-1913 NY)',
            'cemla': 'DOCUMENTED CAPTCHA-gated portal (Argentina 1882-1960)',
            'findmypast_bt27': 'DOCUMENTED paywall (UK Outward Lists BT 27, 1890-1960)',
        },
    }


# ---------------------------------------------------------------------------
# Output & CLI Entrypoint
# ---------------------------------------------------------------------------

def write_output(data: dict, output_path: str) -> None:
    if not output_path:
        print(json.dumps(data, indent=2, ensure_ascii=False))
        return
    parent = os.path.dirname(os.path.abspath(output_path))
    if parent:
        os.makedirs(parent, exist_ok=True)
    with open(output_path, 'w', encoding='utf-8') as f:
        json.dump(data, f, indent=2, ensure_ascii=False)
    print(f'Success! Data written to: {output_path}')


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        description='Migration Ship Manifests, INS Stamps & Border-Crossing Forensics CLI'
    )
    sub = parser.add_subparsers(dest='command', required=True)

    # 1. nara-passengers
    p_nara = sub.add_parser(
        'nara-passengers',
        help='Search US National Archives Catalog (/proxy/v3/records/search) for passenger manifests & border crossings',
    )
    p_nara.add_argument('--query', default='', help='Search query (e.g., "St. Albans", "Liverpool passenger", "Cuthbertson")')
    p_nara.add_argument('--naid', default='', help='Optional specific NARA Identifier (naId)')
    p_nara.add_argument('--rg', default='all', choices=['36', '85', 'all'], help='NARA Record Group filter: 36 (Customs), 85 (INS), or all')
    p_nara.add_argument('--online-only', action='store_true', help='Restrict to records with digitized files online')
    p_nara.add_argument('--raw', action='store_true', help='Send --query verbatim without appending passenger scope keyword')
    p_nara.add_argument('--limit', type=int, default=10, help='Maximum records to return (1-100)')
    p_nara.add_argument('--page', type=int, default=1, help='1-based result page')
    p_nara.add_argument('--output', default='', help='Optional output UTF-8 JSON file path (prints to stdout if omitted)')

    # 2. ia-shipping
    p_ia = sub.add_parser(
        'ia-shipping',
        help="Search Internet Archive (/advancedsearch.php) for passenger registers, Lloyd's Register & steamship histories",
    )
    p_ia.add_argument('--query', required=True, help='Search terms (ship name, port, surname, or shipping line)')
    p_ia.add_argument('--raw', action='store_true', help='Send --query verbatim without shipping/passenger filter terms')
    p_ia.add_argument('--limit', type=int, default=10, help='Maximum records to return (1-100)')
    p_ia.add_argument('--page', type=int, default=1, help='1-based result page')
    p_ia.add_argument('--output', default='', help='Optional output UTF-8 JSON file path')

    # 3. wikidata-ships
    p_wd = sub.add_parser(
        'wikidata-ships',
        help='Look up historical ocean liners & emigrant ships via Wikidata MediaWiki API (wbsearchentities + wbgetentities)',
    )
    p_wd.add_argument('--query', required=True, help='Ship name (e.g., "SS Saint Paul", "RMS Carpathia", "RMS Lusitania")')
    p_wd.add_argument('--limit', type=int, default=5, help='Maximum vessels to return (1-15)')
    p_wd.add_argument('--output', default='', help='Optional output UTF-8 JSON file path')

    # 4. manifest-columns
    p_mc = sub.add_parser(
        'manifest-columns',
        help='Return exact US/North American statutory manifest format for a given year and optional port',
    )
    p_mc.add_argument('--year', type=int, required=True, help='Arrival year (YYYY)')
    p_mc.add_argument(
        '--port',
        default='',
        choices=['', *sorted(PORT_PROFILES.keys())],
        help='Optional port of entry / crossing district',
    )
    p_mc.add_argument('--output', default='', help='Optional output UTF-8 JSON file path')

    # 5. decode-ins-stamp
    p_ins = sub.add_parser(
        'decode-ins-stamp',
        help='Decode INS manifest margin annotations, detention/BSI marks & naturalization District-File numbers',
    )
    p_ins.add_argument('--code', required=True, help='Stamp/mark or comma-separated list (e.g. "3-44210", "C/A", "BSI", "404,LPC")')
    p_ins.add_argument('--output', default='', help='Optional output UTF-8 JSON file path')

    # 6. corridor-router
    p_cr = sub.add_parser(
        'corridor-router',
        help='Generate step-by-step archival routing for global migration corridors and hidden detours',
    )
    p_cr.add_argument(
        '--corridor',
        required=True,
        choices=sorted(CORRIDORS.keys()),
        help='Migration corridor identifier',
    )
    p_cr.add_argument('--output', default='', help='Optional output UTF-8 JSON file path')

    return parser


def main() -> None:
    parser = build_parser()
    args = parser.parse_args()
    handlers = {
        'nara-passengers': cmd_nara_passengers,
        'ia-shipping': cmd_ia_shipping,
        'wikidata-ships': cmd_wikidata_ships,
        'manifest-columns': cmd_manifest_columns,
        'decode-ins-stamp': cmd_decode_ins_stamp,
        'corridor-router': cmd_corridor_router,
    }
    try:
        data = handlers[args.command](args)
        write_output(data, args.output)
    except Exception as exc:
        print(f'Error: {exc}', file=sys.stderr)
        sys.exit(1)


if __name__ == '__main__':
    main()
