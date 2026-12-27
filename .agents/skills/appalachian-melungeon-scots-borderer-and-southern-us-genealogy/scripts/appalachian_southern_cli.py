#!/usr/bin/env python3
# Copyright 2026 Jacob Cuthbertson (@ItsCuthulhu)
# Licensed under the Apache License, Version 2.0 (see LICENSE and NOTICE).
#
# /// script
# requires-python = ">=3.10"
# dependencies = []
# ///
"""Stdlib-only CLI for Appalachian, Melungeon, Scots-Irish Borderer & Southern US Genealogy.

Verified Live HTTP 200 Subcommands:
  nara-appalachia-south       US NARA Catalog v3 (/proxy/v3/records/search) with
                              WAF-safe keywords for Guion Miller Eastern Cherokee
                              Applications (M1104), Southern Claims Commission
                              (1871-1880), Rev War/1812/Civil War pensions & Freedmen
  ia-southern-appalachia      Internet Archive (archive.org/advancedsearch.php) for
                              Chalkley's Chronicles, Draper Manuscripts calendars,
                              VA/NC Colonial Records, KY Land Grants & county histories
  sanborn-southern            Library of Congress Sanborn Fire Insurance Maps JSON API
                              (loc.gov/collections/sanborn-maps/?fo=json) for
                              Appalachian coal-camp, textile-mill & county-seat maps
  wikidata-appalachia-counties Wikidata MediaWiki API (wbsearchentities + wbgetentities,
                              NOT SPARQL) resolving counties, parent counties &
                              communities with P625 coordinates

Deterministic Forensic & Routing Subcommands:
  burned-county-recovery      67-county Southern Burned-County database (VA, NC, SC, GA,
                              AL, MS, TN, KY, WV) with loss years, surviving records,
                              parent/daughter splits & 10-layer substitute stacks
  melungeon-firewall          Evidence-first analyzer for Tri-Racial Isolate (Melungeon,
                              Lumbee, Brass Ankles, Redbones, Carmel, Chestnut Ridge)
                              & "Cherokee Princess" claims across 38+ colonial surname
                              clusters, with primary-record checklists & myth firewalls
  route-corridor              Router for 7 Southern/Appalachian migration & archival
                              corridors with honest VERIFIED / DOCUMENTED status tags

100% Python 3.10+ stdlib-only (dependencies = []), cross-process fcntl 1 req/s
rate limiting (/tmp/appalachian_southern_ratelimit.lock), explicit User-Agent.
"""

from __future__ import annotations

import argparse
import datetime as dt
import fcntl
import html as html_lib
import json
import os
import re
import sys
import time
import unicodedata
from typing import Any
from urllib import error as urllib_error
from urllib import parse as urllib_parse
from urllib import request as urllib_request

LOCK_FILE = '/tmp/appalachian_southern_ratelimit.lock'
MIN_INTERVAL = 1.0
CURRENT_YEAR = dt.date.today().year
USER_AGENT = (
    'AppalachianSouthernGenealogyCLI/1.0 '
    '(+https://github.com/ItIsCuthNotCup/genealogy-agent-skills; genealogy-research)'
)


class RateLimitError(Exception):
    """Raised when an upstream API returns HTTP 429 after retries."""


def polite_rate_limit() -> None:
    """Enforce cross-process 1 req/s rate limiting via fcntl file lock."""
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


def rate_limited_get_bytes(
    url: str,
    headers: dict[str, str] | None = None,
    timeout: int = 30,
    retries: int = 3,
) -> tuple[bytes, dict[str, str]]:
    """Perform HTTP GET guarded by cross-process 1 req/s fcntl lock & retries."""
    req_headers = {
        'User-Agent': USER_AGENT,
        'Accept': 'application/json, text/plain;q=0.9, */*;q=0.8',
    }
    if headers:
        req_headers.update(headers)

    for attempt in range(retries):
        polite_rate_limit()
        req = urllib_request.Request(url, headers=req_headers)
        try:
            with urllib_request.urlopen(req, timeout=timeout) as resp:
                resp_headers = {k.lower(): v for k, v in resp.headers.items()}
                return resp.read(), resp_headers
        except urllib_error.HTTPError as exc:
            if exc.code in (429, 500, 502, 503, 504) and attempt < retries - 1:
                time.sleep(2 ** (attempt + 1))
                continue
            body = ''
            try:
                body = exc.read().decode('utf-8', errors='replace')[:800]
            except OSError:
                body = str(exc.reason)
            if exc.code == 429:
                raise RateLimitError(f'HTTP 429 from {url}: {body}') from exc
            raise RuntimeError(f'HTTP {exc.code} from {url}: {body}') from exc
        except (urllib_error.URLError, TimeoutError, OSError) as exc:
            if attempt == retries - 1:
                raise RuntimeError(f'Connection error for {url}: {exc}') from exc
            time.sleep(2 ** (attempt + 1))
    raise RuntimeError(f'Exhausted retries for {url}')


def rate_limited_get_json(
    url: str,
    headers: dict[str, str] | None = None,
    timeout: int = 30,
) -> Any:
    """Fetch JSON over HTTP GET, rejecting HTML SPA/WAF fallback responses."""
    hdrs = {'Accept': 'application/json'}
    if headers:
        hdrs.update(headers)
    raw_bytes, resp_headers = rate_limited_get_bytes(url, headers=hdrs, timeout=timeout)
    text = raw_bytes.decode('utf-8', errors='replace')
    ctype = resp_headers.get('content-type', '').lower()
    stripped = text.lstrip().lower()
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


def strip_accents(text: str) -> str:
    nfkd = unicodedata.normalize('NFKD', text)
    return ''.join(ch for ch in nfkd if not unicodedata.combining(ch))


def write_output(payload: dict[str, Any], output_path: str | None) -> None:
    text = json.dumps(payload, ensure_ascii=False, indent=2) + '\n'
    if output_path:
        abs_path = os.path.abspath(output_path)
        parent = os.path.dirname(abs_path)
        if parent:
            os.makedirs(parent, exist_ok=True)
        with open(abs_path, 'w', encoding='utf-8') as fh:
            fh.write(text)
        print(f'Wrote {output_path}')
    else:
        print(text, end='')


# =============================================================================
# 1. Live API: NARA Catalog v3 (nara-appalachia-south)
# =============================================================================

NARA_SOUTH_RGS: dict[str, str] = {
    '15': 'Records of the Department of Veterans Affairs (Rev War, War of 1812, Civil War Pensions)',
    '29': 'Records of the Bureau of the Census (1790-1950 Population, Agriculture, Mortality & Slave Schedules)',
    '56': 'General Records of the Department of the Treasury (Southern Claims Commission M87/M1407/M1658)',
    '75': 'Records of the Bureau of Indian Affairs (Guion Miller Eastern Cherokee M1104, Baker Roll, Dawes)',
    '94': 'Records of the Adjutant General Office (Compiled Military Service Records)',
    '105': 'Records of the Bureau of Refugees, Freedmen, and Abandoned Lands (Freedmen Bureau)',
    '109': 'War Department Collection of Confederate Records (CMSR, Amnesty Papers M1003)',
    '217': 'Records of the Accounting Officers of the Department of the Treasury (Southern Claims Commission Allowed)',
    '233': 'Records of the U.S. House of Representatives (Southern Claims Commission Disallowed & Barred)',
}

NARA_SOUTH_SCOPES: dict[str, dict[str, Any]] = {
    'all': {
        'label': 'All NARA Southern, Appalachian, Cherokee & Burned-County Federal Records',
        'suffix': 'Southern',
        'markers': (
            'guion miller', 'cherokee', 'eastern cherokee', 'southern claims',
            'freedmen', 'virginia', 'west virginia', 'north carolina', 'south carolina',
            'georgia', 'tennessee', 'kentucky', 'alabama', 'mississippi', 'arkansas',
            'appalachia', 'pension', 'amnesty', 'm1104', 'm1003',
        ),
        'recommended_rgs': ['75', '217', '233', '56', '15', '105', '109', '94'],
    },
    'guion-miller-cherokee': {
        'label': 'Guion Miller Eastern Cherokee Applications (1906-1909, RG 75, Microfilm M1104)',
        'suffix': 'Eastern Cherokee Guion Miller',
        'markers': ('guion miller', 'eastern cherokee', 'cherokee', 'm1104', 'baker'),
        'recommended_rgs': ['75'],
    },
    'southern-claims-commission': {
        'label': 'Southern Claims Commission (1871-1880, Union Loyalists in Confederate States, RG 217/233/56)',
        'suffix': 'Southern Claims Commission',
        'markers': ('southern claims', 'commissioners of claims', 'loyalist', 'barrd', 'disallowed'),
        'recommended_rgs': ['217', '233', '56'],
    },
    'rev-1812-civil-pensions': {
        'label': 'Revolutionary War, War of 1812 & Civil War Pensions & Amnesty Papers (RG 15, RG 94, RG 109)',
        'suffix': 'pension',
        'markers': ('pension', 'revolutionary', '1812', 'civil war', 'amnesty', 'confederate'),
        'recommended_rgs': ['15', '94', '109'],
    },
    'freedmen-appalachia-south': {
        'label': 'Freedmen Bureau & Southern Reconstruction Field Offices (RG 105)',
        'suffix': 'Freedmen Bureau',
        'markers': ('freedmen', 'refugees', 'abandoned lands', 'labor contract'),
        'recommended_rgs': ['105', '29'],
    },
}

_NARA_CLEAN_RE = re.compile(r'[^A-Za-z0-9\s\-\.\']+')


def _clean_nara_query(text: str) -> str:
    """Keep NARA query keywords clean & WAF-safe (strip Boolean operators/quotes/parens)."""
    cleaned = _NARA_CLEAN_RE.sub(' ', strip_accents(text))
    cleaned = re.sub(r'\b(AND|OR|NOT)\b', ' ', cleaned)
    return re.sub(r'\s+', ' ', cleaned).strip()


def cmd_nara_appalachia_south(args: argparse.Namespace) -> dict[str, Any]:
    """Query live NARA Catalog /proxy/v3/records/search with clean WAF-safe keywords."""
    scope = (args.scope or 'all').strip().lower()
    if scope not in NARA_SOUTH_SCOPES:
        raise ValueError(f'Unknown --scope {args.scope!r}')
    scope_info = NARA_SOUTH_SCOPES[scope]

    raw_q = (args.query or '').strip()
    naid = (args.naid or '').strip()
    if not raw_q and not naid:
        raise ValueError('Provide either --query or --naid for nara-appalachia-south')

    effective_q = None
    params: dict[str, str] = {
        'limit': str(min(max(args.limit, 1), 50)),
        'page': str(max(args.page, 1)),
    }
    if naid:
        params['naId_is'] = naid
    else:
        clean_q = _clean_nara_query(raw_q)
        if not clean_q:
            raise ValueError('Query contained no searchable ASCII keywords after sanitization.')
        low = clean_q.lower()
        markers = scope_info['markers']
        if args.raw or any(m in low for m in markers):
            effective_q = clean_q
        else:
            effective_q = f"{clean_q} {scope_info['suffix']}".strip()
        params['q'] = effective_q

    if args.record_group:
        params['recordGroupNumber'] = str(args.record_group).strip()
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
        rec_naid = rec.get('naId')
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
            'naId': rec_naid,
            'catalog_url': f'https://catalog.archives.gov/id/{rec_naid}' if rec_naid else None,
            'title': rec.get('title'),
            'level_of_description': rec.get('levelOfDescription'),
            'scope_note': strip_html(rec.get('scopeAndContentNote'))[:600],
            'ancestors': ancestors,
            'microform_publications': microforms,
            'digital_objects_count': len(dig_objs),
            'sample_digital_objects': sample_objects,
        })

    return {
        'archive': 'US National Archives Catalog (/proxy/v3/records/search — Appalachian & Southern US)',
        'status': 'VERIFIED_HTTP_200',
        'query_url': url,
        'scope': scope,
        'scope_label': scope_info['label'],
        'recommended_record_groups': scope_info['recommended_rgs'],
        'record_group_filter': args.record_group or None,
        'record_group_note': NARA_SOUTH_RGS.get(str(args.record_group or '').strip()),
        'effective_query': effective_q,
        'naid': naid or None,
        'total_found': total_val,
        'page': args.page,
        'returned': len(records),
        'records': records,
        'research_note': (
            'NARA Catalog v3 strips Boolean punctuation for WAF safety. Use Guion Miller M1104 '
            'applications (RG 75) to recover 3-generation sworn Appalachian/Southern pedigrees (note: ~90%+ '
            'of Eastern Cherokee claims by non-Cherokee families were rejected, yet the depositions preserve '
            'invaluable parents/grandparents/siblings!), and Southern Claims Commission files (RG 217/233) '
            'to replace burned Southern county deeds with witness-backed property & neighbor testimonies.'
        ),
    }


# =============================================================================
# 2. Live API: Internet Archive (ia-southern-appalachia)
# =============================================================================

IA_SOUTH_SCOPES: dict[str, dict[str, str]] = {
    'all': {
        'label': 'All Appalachian, Scots-Irish & Southern Primary Compendia & County Histories',
        'clause': (
            '("Scotch-Irish" OR Chalkley OR "Draper" OR "Virginia Magazine" OR '
            '"Colonial Records of North Carolina" OR "Kentucky Land Grants" OR '
            '"Annals of Southwest Virginia" OR "Tennessee" OR "Appalachian" OR '
            '"Melungeon" OR "South Carolina" OR "Georgia" OR "West Virginia")'
        ),
    },
    'chalkley-scots-irish': {
        'label': "Chalkley's Chronicles of the Scotch-Irish Settlement in Virginia & Augusta Co. Abstracts",
        'clause': (
            '("Chronicles of the Scotch-Irish" OR "Scotch-Irish Settlement in Virginia" '
            'OR ("Augusta County" AND Virginia) OR "Annals of Southwest Virginia" '
            'OR ("Lewis Preston Summers" AND Virginia))'
        ),
    },
    'draper-frontier': {
        'label': 'Draper Manuscripts Calendars, Frontier Wars & Trans-Appalachian Pioneers',
        'clause': (
            '("Draper" OR "Draper Manuscripts" OR "King\'s Mountain" OR "Tennessee and King" '
            'OR "Preston" OR "Boone" OR "Border Warfare" OR "Withers")'
        ),
    },
    'colonial-state-series': {
        'label': 'Virginia Magazine of History, NC Colonial/State Records, KY Land Grants & Hening Statutes',
        'clause': (
            '("Virginia Magazine of History" OR "Colonial Records of North Carolina" '
            'OR "State Records of North Carolina" OR "Kentucky Land Grants" OR "Jillson" '
            'OR "Hening" OR "William and Mary")'
        ),
    },
    'southern-county-histories': {
        'label': 'Southern & Appalachian County Histories, Church Minutes & Memorial Volumes',
        'clause': (
            '("history of" AND (Virginia OR "West Virginia" OR "North Carolina" OR '
            '"South Carolina" OR Georgia OR Tennessee OR Kentucky OR Alabama OR Mississippi))'
        ),
    },
}


def cmd_ia_southern_appalachia(args: argparse.Namespace) -> dict[str, Any]:
    """Query Internet Archive advancedsearch.php for Appalachian/Southern primary compendia."""
    scope = (args.scope or 'all').strip().lower()
    if scope not in IA_SOUTH_SCOPES:
        raise ValueError(f'Unknown --scope {args.scope!r}')

    raw_q = (args.query or '').strip()
    scope_clause = IA_SOUTH_SCOPES[scope]['clause']
    if not raw_q and scope == 'all':
        raise ValueError('Provide --query or choose a specific --scope for ia-southern-appalachia')

    parts = ['mediatype:texts']
    if raw_q:
        parts.append(f'({raw_q})')
    if not args.raw and scope_clause:
        parts.append(scope_clause)

    if args.year_min or args.year_max:
        ymin = (args.year_min or '1600').strip().zfill(4)
        ymax = (args.year_max or str(CURRENT_YEAR)).strip().zfill(4)
        parts.append(f'date:[{ymin}-01-01 TO {ymax}-12-31]')

    full_q = ' AND '.join(parts)
    rows = min(max(args.limit, 1), 100)
    params = {
        'q': full_q,
        'fl[]': ['identifier', 'title', 'date', 'creator', 'language', 'subject', 'downloads'],
        'rows': str(rows),
        'page': str(max(args.page, 1)),
        'output': 'json',
    }
    url = 'https://archive.org/advancedsearch.php?' + urllib_parse.urlencode(params, doseq=True)
    raw = rate_limited_get_json(url, timeout=30)
    resp = raw.get('response') or {}

    docs = []
    for d in (resp.get('docs') or [])[:rows]:
        ident = d.get('identifier', '')
        docs.append({
            'identifier': ident,
            'title': d.get('title'),
            'date': d.get('date'),
            'creator': d.get('creator'),
            'language': d.get('language'),
            'subject': d.get('subject'),
            'downloads': d.get('downloads'),
            'url': f'https://archive.org/details/{ident}' if ident else '',
            'djvu_txt_url': f'https://archive.org/stream/{ident}/{ident}_djvu.txt' if ident else None,
        })

    return {
        'archive': 'Internet Archive — Appalachian, Scots-Irish & Southern Primary Works',
        'status': 'VERIFIED_HTTP_200',
        'query_url': url,
        'scope': scope,
        'scope_label': IA_SOUTH_SCOPES[scope]['label'],
        'effective_query': full_q,
        'num_found': resp.get('numFound', len(docs)),
        'page': args.page,
        'returned': len(docs),
        'results': docs,
        'research_note': (
            'Always verify printed county-history claims against original county court orders, '
            'land grants, and probate packets. Chalkley Abstracts (Augusta Co. VA) and Jillson '
            'Kentucky Land Grants index massive frontier migrations across the Shenandoah and Cumberland gaps.'
        ),
    }


# =============================================================================
# 3. Live API: Library of Congress Sanborn Maps (sanborn-southern)
# =============================================================================


def cmd_sanborn_southern(args: argparse.Namespace) -> dict[str, Any]:
    """Query Library of Congress Sanborn Fire Insurance Maps JSON API for Southern/Appalachian towns."""
    parts = [p.strip() for p in (args.city, args.state, args.query) if p and p.strip()]
    if args.year:
        parts.append(str(args.year))
    if not parts:
        raise ValueError('Provide at least one of --city, --state, --year, or --query for sanborn-southern')

    q = ' '.join(parts)
    limit = min(max(args.limit, 1), 50)
    params = {
        'fo': 'json',
        'q': q,
        'c': str(limit),
    }
    url = 'https://www.loc.gov/collections/sanborn-maps/?' + urllib_parse.urlencode(params)
    raw = rate_limited_get_json(url, timeout=35)
    if not isinstance(raw, dict):
        raise RuntimeError('Unexpected non-object JSON from Library of Congress Sanborn API')

    results = []
    for item in (raw.get('results') or [])[:limit]:
        imgs = item.get('image_url') or []
        resources = item.get('resources') or []
        sheet_count = 0
        for res in resources:
            if isinstance(res, dict):
                sheet_count += int(res.get('files', 0) or 0)
        desc = item.get('description') or ''
        if isinstance(desc, list):
            desc = ' '.join(str(x) for x in desc)
        results.append({
            'id': item.get('id'),
            'title': item.get('title'),
            'date': item.get('date'),
            'location_city': item.get('location_city') or [],
            'location_county': item.get('location_county') or [],
            'location_state': item.get('location_state') or [],
            'shelf_id': item.get('shelf_id'),
            'url': item.get('url'),
            'preview_image_url': imgs[0] if imgs else '',
            'sheet_count_estimate': sheet_count or len(resources),
            'description': str(desc)[:320],
        })

    pagination = raw.get('pagination') or {}
    return {
        'archive': 'Library of Congress — Sanborn Fire Insurance Maps (1867–1970, Coal Camps, Mill Villages & County Seats)',
        'status': 'VERIFIED_HTTP_200',
        'query_url': url,
        'query': q,
        'total_found': pagination.get('total', len(results)),
        'returned': len(results),
        'results': results,
        'archaeology_guidance': [
            'Sheet 1 of each multi-sheet Sanborn volume is the Key/Index Map showing street names, mill villages, coal tipples, and sheet numbers.',
            'In Appalachian coal camps (Bluefield, Welch, Harlan, Middlesboro, Hazard) and Piedmont textile towns (Gastonia, Spartanburg, Danville, Roanoke), Sanborn sheets map segregated company housing, commissaries, churches, and street renumberings.',
            'Pair 1880s–1930s Sanborn sheets with 1900–1940 US Census ED street/camp enumerations and WWII Draft Cards to pinpoint exact dwellings.',
        ],
    }


# =============================================================================
# 4. Live API: Wikidata MediaWiki API (wikidata-appalachia-counties)
# =============================================================================

APPALACHIA_PLACE_NOTES: dict[str, dict[str, str]] = {
    'hancock county, tennessee': {
        'modern_name': 'Hancock County, Tennessee (Sneedville / Newman\'s Ridge)',
        'parent_counties': 'Formed 1844 from Hawkins County (1786) and Claiborne County (1801)',
        'note': '1930 courthouse fire destroyed most 1844-1930 county records; trace pre-1844 Melungeon & frontier families in surviving Hawkins & Claiborne records plus Vardy Community & TSLA land grants.',
    },
    'hancock county': {
        'modern_name': 'Hancock County, Tennessee (Sneedville / Newman\'s Ridge)',
        'parent_counties': 'Formed 1844 from Hawkins County (1786) and Claiborne County (1801)',
        'note': '1930 courthouse fire destroyed most 1844-1930 county records; trace pre-1844 Melungeon & frontier families in surviving Hawkins & Claiborne records plus Vardy Community & TSLA land grants.',
    },
    'augusta county, virginia': {
        'modern_name': 'Augusta County, Virginia (Staunton)',
        'parent_counties': 'Formed 1738 (organized 1745) from Orange County; massive mother county of SW Virginia, WV, KY, OH, IN & TN',
        'note': 'Courthouse records SURVIVED intact from 1745! Essential Great Wagon Road gateway indexed by Lyman Chalkley\'s 3-volume Chronicles.',
    },
    'augusta county': {
        'modern_name': 'Augusta County, Virginia (Staunton)',
        'parent_counties': 'Formed 1738 (organized 1745) from Orange County; massive mother county of SW Virginia, WV, KY, OH, IN & TN',
        'note': 'Courthouse records SURVIVED intact from 1745! Essential Great Wagon Road gateway indexed by Lyman Chalkley\'s 3-volume Chronicles.',
    },
    'fincastle county': {
        'modern_name': 'Extinct Virginia County (1772-1776) — divided into Kentucky, Montgomery, and Washington Counties',
        'parent_counties': 'Formed 1772 from Botetourt County; abolished Dec 1776',
        'note': 'CRITICAL JURISDICTION: Pre-1777 Southwest Virginia and Kentucky settlers appear in Fincastle County court minutes & surveys (housed at Montgomery County VA in Christiansburg!).',
    },
    'robeson county': {
        'modern_name': 'Robeson County, North Carolina (Lumberton / Pembroke)',
        'parent_counties': 'Formed 1787 from Bladen County (burned 1765, 1800, 1893)',
        'note': 'Homeland of the Lumbee Tribe of North Carolina. Robeson County records survived largely intact from 1787; pre-1787 families appear in Bladen NC Land Grants & colonial court/tax fragments.',
    },
    'harlan county': {
        'modern_name': 'Harlan County, Kentucky',
        'parent_counties': 'Formed 1819 from Knox County (1799) and Floyd County (1799)',
        'note': 'Eastern Kentucky coal-camp & mountain corridor; check KDLA 1820+ tax lists, KY Land Office grants, and 1852-1862 / 1911+ KY vital records.',
    },
    'bluefield': {
        'modern_name': 'Bluefield, Mercer County, West Virginia (and Bluefield, Tazewell County, Virginia)',
        'parent_counties': 'Mercer WV formed 1837 from Giles VA & Tazewell VA; Norfolk & Western Pocahontas Coalfield hub (1883+)',
        'note': 'Check both WV Culture Vital Research Records Project (free 1853-1970s images!) and Tazewell County VA records across the state line.',
    },
    'edgefield': {
        'modern_name': 'Edgefield County, South Carolina (Old Edgefield District)',
        'parent_counties': 'Formed 1785 within Ninety Six District',
        'note': 'CRITICAL SURVIVOR: Edgefield County probate, equity, and deeds SURVIVED the Civil War intact back to 1785, serving as a vital bridge into burned neighboring SC/GA counties!',
    },
    'mcdowell county': {
        'modern_name': 'McDowell County, West Virginia (Welch)',
        'parent_counties': 'Formed 1858 from Tazewell County, Virginia',
        'note': 'Major Pocahontas Coalfield destination drawing Appalachian, African American Great Migration, and Southern/Eastern European miners (1888-1940); check WV Culture free vitals & Sanborn maps.',
    },
    'ashevile': {
        'modern_name': 'Asheville, Buncombe County, North Carolina',
        'parent_counties': 'Buncombe formed 1791 from Burke and Rutherford Counties',
        'note': 'Gateway for Western North Carolina / Blue Ridge lines; Buncombe deeds survive from 1792 despite 1830/1835/1865 fires affecting court/marriage books.',
    },
    'asheville': {
        'modern_name': 'Asheville, Buncombe County, North Carolina',
        'parent_counties': 'Buncombe formed 1791 from Burke and Rutherford Counties',
        'note': 'Gateway for Western North Carolina / Blue Ridge lines; Buncombe deeds survive from 1792 despite 1830/1835/1865 fires affecting court/marriage books.',
    },
}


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


def cmd_wikidata_appalachia_counties(args: argparse.Namespace) -> dict[str, Any]:
    """Resolve Appalachian & Southern counties, extinct mother counties & communities via Wikidata MediaWiki API."""
    query = args.query.strip()
    if not query:
        raise ValueError('--query cannot be empty.')

    search_url = 'https://www.wikidata.org/w/api.php?' + urllib_parse.urlencode({
        'action': 'wbsearchentities',
        'search': query,
        'language': args.language,
        'type': 'item',
        'limit': str(min(max(args.limit, 1), 15)),
        'format': 'json',
    })
    sdata = rate_limited_get_json(search_url)
    ids = [h['id'] for h in (sdata.get('search') or []) if h.get('id')]

    norm_key = strip_accents(query).lower()
    hist_note = APPALACHIA_PLACE_NOTES.get(query.lower()) or APPALACHIA_PLACE_NOTES.get(norm_key)

    if not ids:
        return {
            'archive': 'Wikidata MediaWiki API (wbsearchentities + wbgetentities)',
            'status': 'VERIFIED_HTTP_200',
            'query': query,
            'search_url': search_url,
            'historical_crosswalk_note': hist_note,
            'returned': 0,
            'places': [],
        }

    ent_url = 'https://www.wikidata.org/w/api.php?' + urllib_parse.urlencode({
        'action': 'wbgetentities',
        'ids': '|'.join(ids),
        'props': 'labels|descriptions|aliases|claims|sitelinks',
        'languages': 'en|es|fr|de',
        'format': 'json',
    })
    edata = rate_limited_get_json(ent_url)
    entities = edata.get('entities', {})

    ref_qids: set[str] = set()
    for qid in ids:
        claims = entities.get(qid, {}).get('claims', {})
        for prop in ('P17', 'P131', 'P1365', 'P1366', 'P31'):
            _, qlist = _extract_wd_claims(claims, prop)
            ref_qids.update(qlist[:5])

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

    places = []
    for qid in ids:
        ent = entities.get(qid, {})
        claims = ent.get('claims', {})

        coords = None
        for c in claims.get('P625', []):
            dv = c.get('mainsnak', {}).get('datavalue', {}).get('value')
            if isinstance(dv, dict) and 'latitude' in dv and 'longitude' in dv:
                coords = {
                    'latitude': dv['latitude'],
                    'longitude': dv['longitude'],
                }
                break

        labels = {
            lang: obj.get('value')
            for lang, obj in (ent.get('labels') or {}).items()
            if obj.get('value')
        }
        aliases = {
            lang: [a.get('value') for a in alist if a.get('value')]
            for lang, alist in (ent.get('aliases') or {}).items()
            if alist
        }

        _, p17_q = _extract_wd_claims(claims, 'P17')
        _, p131_q = _extract_wd_claims(claims, 'P131')
        _, p1365_q = _extract_wd_claims(claims, 'P1365')
        _, p1366_q = _extract_wd_claims(claims, 'P1366')
        _, p31_q = _extract_wd_claims(claims, 'P31')
        inception, _ = _extract_wd_claims(claims, 'P571')
        dissolved, _ = _extract_wd_claims(claims, 'P576')
        geonames, _ = _extract_wd_claims(claims, 'P1566')
        fips_county, _ = _extract_wd_claims(claims, 'P882')
        gnis_id, _ = _extract_wd_claims(claims, 'P590')

        enwiki = ent.get('sitelinks', {}).get('enwiki', {}).get('title')
        places.append({
            'qid': qid,
            'label_en': labels.get('en'),
            'description': (ent.get('descriptions') or {}).get('en', {}).get('value'),
            'labels': labels,
            'aliases': aliases,
            'coordinates_P625': coords,
            'instance_of': [ref_labels.get(q, q) for q in p31_q[:4]],
            'located_in': [ref_labels.get(q, q) for q in p131_q[:5]],
            'country': [ref_labels.get(q, q) for q in p17_q[:4]],
            'replaces_parent': [ref_labels.get(q, q) for q in p1365_q[:5]],
            'replaced_by_successor': [ref_labels.get(q, q) for q in p1366_q[:5]],
            'inception_P571': inception[:2],
            'dissolved_P576': dissolved[:2],
            'fips_county_P882': fips_county[:2],
            'gnis_P590': gnis_id[:2],
            'geonames_P1566': geonames[:2],
            'enwiki_url': (
                f"https://en.wikipedia.org/wiki/{urllib_parse.quote(enwiki.replace(' ', '_'))}"
                if enwiki else None
            ),
            'wikidata_url': f'https://www.wikidata.org/wiki/{qid}',
        })

    return {
        'archive': 'Wikidata MediaWiki API (wbsearchentities + wbgetentities — Appalachian & Southern Counties)',
        'status': 'VERIFIED_HTTP_200',
        'query': query,
        'search_url': search_url,
        'historical_crosswalk_note': hist_note,
        'returned': len(places),
        'places': places,
    }


# =============================================================================
# 5. Deterministic Database: 67 Southern Burned Counties (burned-county-recovery)
# =============================================================================

STATE_SUBSTITUTE_STACKS: dict[str, dict[str, Any]] = {
    'VA': {
        'state_name': 'Virginia',
        'status': 'DOCUMENTED',
        'crown_jewel_substitutes': [
            'Library of Virginia (LVA) Personal Property Tax Lists (1782–1863+, state auditor copies survived almost EVERY county fire!)',
            'LVA Land Tax Lists (1782+, tracking exact acreage, transfers, and estate divisions year by year)',
            'LVA Chancery Records Index (statewide equity suits — often naming 3 generations of heirs from burned counties!)',
            'LVA Legislative Petitions (1776–1865) & Virginia Land Office Patents/Grants (1623–1992)',
            '1704 Virginia Quit Rent Rolls & Colonial Parish Vestry/Register Books (Bruton, St. Peter, St. Paul, Bristol, Overwharton)',
            'FamilySearch Full-Text Search (2B+ unindexed Virginia deeds, wills, order books, and chancery bundles)',
        ],
    },
    'NC': {
        'state_name': 'North Carolina',
        'status': 'DOCUMENTED',
        'crown_jewel_substitutes': [
            'NC State Archives / NC Land Grant Images (Mars/NCLandGrants.com: Secretary of State Patents & Entry Taker Books)',
            'NC Secretary of State Wills & Inventories (pre-1760 colonial core) & Treasurer/Comptroller Rev War Pay Vouchers',
            'District Superior Court Records (Edenton, Halifax, Hillsborough, Salisbury, Morgan, Fayetteville, Wilmington, New Bern)',
            'Surviving County Tax Lists in NC Archives & Legislative Petitions',
            '1790–1870 Federal Censuses + 1865–1868 Cohabitation Records + Freedmen Bureau',
            'FamilySearch Full-Text Search for neighboring parent/daughter NC county deed books & estate folders',
        ],
    },
    'SC': {
        'state_name': 'South Carolina',
        'status': 'DOCUMENTED',
        'crown_jewel_substitutes': [
            'SC Department of Archives and History (SCDAH) Online Records Index: State Plats, Land Grants & Colonial Memorials (1695–1860s)',
            'SCDAH Audited Accounts of Revolutionary War Claims (Stub Indents) & Legislative Petitions',
            'SC Equity Court Bills/Rolls (frequently survived even when county conveyances burned in 1865!)',
            'Charleston District Pre-1785/1800 Probate & Mesne Conveyances (centralized colonial capital records!)',
            'Surviving Edgefield (1785+), Abbeville/Ninety Six (probate), Newberry (1785+), Barnwell & Pendleton/Anderson neighbor records',
            'WARNING: South Carolina required NO statewide marriage licenses until 1 July 1911 — reconstruct marriages via Equity, Deeds, Church & Newspapers.',
        ],
    },
    'GA': {
        'state_name': 'Georgia',
        'status': 'DOCUMENTED',
        'crown_jewel_substitutes': [
            'Georgia Virtual Vault & Georgia Archives: Headright & Bounty Plats (1783–1909) & 1805–1832 Georgia Land Lottery Grants (6 lotteries!)',
            'Georgia State Tax Digests at GA Archives (state copies survived for many burned counties like Burke, Washington & Wilkinson!)',
            'Georgia Confederate Pension Applications (Virtual Vault — detailed service, widow marriage & county residence proofs)',
            '1820–1870 Federal Censuses & 1827/1832 Cherokee/Gold Lottery Lucky Drawer Lists',
            'Georgia Historic Newspapers (GALILEO Digital Library of Georgia) for sheriff sales, citations & estate notices',
        ],
    },
    'AL': {
        'state_name': 'Alabama',
        'status': 'DOCUMENTED',
        'crown_jewel_substitutes': [
            'Federal Public Land State: BLM GLO Patent Records & Alabama Secretary of State Tract Books (survive in Washington/Montgomery regardless of county fire!)',
            'Alabama Department of Archives and History (ADAH) Confederate Pension Applications & Reconstruction Voter Registrations (1867)',
            'Alabama Territorial/State Censuses (1820, 1850, 1855, 1866) & 1830–1870 Federal Censuses',
            'Alabama Supreme Court Case Files & Chancery Minutes (ADAH)',
            'Southern Claims Commission (RG 217/233) & Creek/Cherokee Indian Depredation / Reservation Claims (RG 75)',
        ],
    },
    'MS': {
        'state_name': 'Mississippi',
        'status': 'DOCUMENTED',
        'crown_jewel_substitutes': [
            'Federal Public Land State: BLM GLO Land Patents & Mississippi Secretary of State Original Tract Books',
            'Mississippi Territorial & State Censuses (1805, 1810, 1816, 1820, 1822, 1823, 1824, 1825, 1830, 1833, 1837, 1841, 1845, 1853, 1866!)',
            'Mississippi Superior Court of Chancery (Jackson, 1821–1857 — state-level equity suits from burned counties!)',
            'MDAH Confederate Pension Applications & 1867 Reconstruction Voter Lists',
            'Spanish West Florida / Natchez District Land Claims & British West Florida Records (pre-1798)',
        ],
    },
    'TN': {
        'state_name': 'Tennessee',
        'status': 'DOCUMENTED',
        'crown_jewel_substitutes': [
            'Tennessee State Library and Archives (TSLA) North Carolina & Tennessee Land Grants (1778–1900s)',
            'TSLA Early Tennessee Tax Lists & Legislative Petitions (1796–1860s)',
            'Tennessee Supreme Court Historical Records (Middle, East & West TN — massive appellate transcripts from burned counties!)',
            'TSLA Confederate & Widow Pension Applications + 1915–1922 Civil War Veterans Questionnaires',
            'Parent NC/TN county records (e.g., Washington 1777, Hawkins 1786, Sumner 1786, Davidson 1783) & FamilySearch Full-Text Search',
        ],
    },
    'KY': {
        'state_name': 'Kentucky',
        'status': 'DOCUMENTED',
        'crown_jewel_substitutes': [
            'KDLA & FamilySearch Annual Kentucky County Tax Lists (1787–1875+ — state auditor copies survive for virtually EVERY burned KY county!)',
            'Kentucky Secretary of State Land Office (sos.ky.gov): Virginia Grants, Old Kentucky Grants, Tellico, South of Green River, County Court Orders',
            'Kentucky Vital Statistics (1852–1862, 1874–1878, 1911+ state birth/marriage/death copies)',
            'Court of Appeals / Supreme Court Deeds & Suits (Frankfort) + Draper Manuscripts for frontier KY',
            'Parent Virginia/Kentucky counties (Fincastle, Kentucky Co. VA, Lincoln, Fayette, Jefferson, Bourbon, Madison, Mason, Mercer)',
        ],
    },
    'WV': {
        'state_name': 'West Virginia',
        'status': 'DOCUMENTED',
        'crown_jewel_substitutes': [
            'West Virginia Culture Vital Research Records Project (archive.wvculture.org/vrr — FREE digitized birth, marriage & death images 1853–1970s!)',
            'Sims Index to Land Grants in West Virginia (VA grants 1779–1863 & WV grants 1863+)',
            'Pre-1863 Library of Virginia Personal Property & Land Tax Lists (1782–1863) & LVA Chancery Causes',
            'Hardesty\'s Historical & Geographical Encyclopedias (1883–1884 county sketches & family biographies)',
            'Parent Virginia/WV counties (Augusta, Botetourt, Greenbrier, Kanawha, Monongalia, Hampshire, Tazewell)',
        ],
    },
}

BURNED_COUNTIES: dict[str, dict[str, Any]] = {
    # --- VIRGINIA (14) ---
    'dinwiddie_va': {
        'county': 'Dinwiddie County', 'state': 'VA', 'formed': 1752,
        'parent_counties': ['Prince George (1702)'],
        'daughter_counties': ['Petersburg Independent City (1784/1850)'],
        'loss_years': [1865],
        'what_burned': 'Deeds, wills, and early court records 1752–1865 largely destroyed during Civil War Evacuation/Appomattox campaign.',
        'what_survived': ['Court Order Books 1789–1791 & 1833–1865', 'Marriage Register 1850–1865', '1782–1863 LVA Personal Property & Land Tax Lists', 'Petersburg City Hustings Court records (1784+ intact!)', 'Bath Parish / Bristol Parish records'],
    },
    'hanover_va': {
        'county': 'Hanover County', 'state': 'VA', 'formed': 1720,
        'parent_counties': ['New Kent (1654)'],
        'daughter_counties': ['Louisa (1742)'],
        'loss_years': [1865],
        'what_burned': 'Almost all county deeds, wills, and court orders sent to Richmond for safekeeping burned in the April 1865 Evacuation Fire.',
        'what_survived': ['Deed/Will Books 1733–1735 (Small Book) & 1783–1792 (Larger Book)', 'St. Paul\'s Parish Vestry Book (1706–1786)', '1782+ LVA Tax Lists', 'Hanover Chancery Suits & Legislative Petitions', 'Louisa County (1742+ intact!) for western branches'],
    },
    'new_kent_va': {
        'county': 'New Kent County', 'state': 'VA', 'formed': 1654,
        'parent_counties': ['York (1634)'],
        'daughter_counties': ['King and Queen (1691)', 'Hanover (1720)'],
        'loss_years': [1787, 1865],
        'what_burned': '1787 county fire plus 1865 Richmond Evacuation Fire destroyed practically all county deed, will, and court books.',
        'what_survived': ['St. Peter\'s Parish Register (1684–1786) & Vestry Book', 'Blisland Parish Vestry Book (1721–1786)', '1704 Quit Rent Roll', '1782+ LVA Personal Property & Land Tax Lists', 'VA Land Patents'],
    },
    'king_and_queen_va': {
        'county': 'King and Queen County', 'state': 'VA', 'formed': 1691,
        'parent_counties': ['New Kent (1654)'],
        'daughter_counties': ['King William (1702)', 'Spotsylvania (1721)', 'Caroline (1728)'],
        'loss_years': [1828, 1864],
        'what_burned': '1828 courthouse fire and March 1864 Civil War raid destroyed pre-1864 county deeds, wills, and order books.',
        'what_survived': ['Stratton Major Parish Vestry Book (1729–1783)', '1704 Quit Rent Roll', '1782+ LVA Tax Lists', 'Beverley Fleet Colonial Abstracts (extracted from private family papers & patents)', 'LVA Chancery Suits'],
    },
    'king_william_va': {
        'county': 'King William County', 'state': 'VA', 'formed': 1702,
        'parent_counties': ['King and Queen (1691)'],
        'daughter_counties': ['Caroline (1728)'],
        'loss_years': [1885],
        'what_burned': '1885 courthouse fire severely damaged 1702–1885 deed/will books, leaving heavy charring & edge loss.',
        'what_survived': ['17 partially charred Record Books (1702–1885) preserved at LVA!', '1704 Quit Rent Roll', '1782+ LVA Tax Lists', 'Pamunkey/Mattaponi Indian reservation & Virginia legislative records'],
    },
    'caroline_va': {
        'county': 'Caroline County', 'state': 'VA', 'formed': 1728,
        'parent_counties': ['Essex', 'King and Queen', 'King William'],
        'daughter_counties': [],
        'loss_years': [1836, 1864],
        'what_burned': 'Pre-1836/1864 Deeds and Wills largely destroyed (some sent to Richmond burned 1865).',
        'what_survived': ['County Court Order Books 1732–1865 SURVIVED mostly intact! (Names juries, road crews, estate admins, tithables & bindings)', 'Marriage Bonds 1787–1853', '1782+ LVA Tax Lists', 'LVA Chancery Causes'],
    },
    'buckingham_va': {
        'county': 'Buckingham County', 'state': 'VA', 'formed': 1761,
        'parent_counties': ['Albemarle (1744)'],
        'daughter_counties': ['Appomattox (1845)'],
        'loss_years': [1869],
        'what_burned': '1869 courthouse fire destroyed all deeds, wills, order books, and marriage records from 1761–1869.',
        'what_survived': ['Surveyor\'s Plat Book (1762–1858) SURVIVED!', '1764, 1773–1774 Tithable Lists & 1782+ LVA Tax Lists', 'LVA Legislative Petitions & Chancery (including neighboring Albemarle/Cumberland/Prince Edward suits)', 'Albemarle County (1744+ intact!)'],
    },
    'appomattox_va': {
        'county': 'Appomattox County', 'state': 'VA', 'formed': 1845,
        'parent_counties': ['Buckingham', 'Campbell', 'Charlotte', 'Prince Edward'],
        'daughter_counties': [],
        'loss_years': [1892],
        'what_burned': '1892 courthouse fire destroyed almost all 1845–1892 county deeds, wills, and marriages.',
        'what_survived': ['1845+ LVA Personal Property & Land Tax Lists', '1853–1896 state birth/death register copies at LVA', 'Pre-1845 records in intact Campbell (1782+), Charlotte (1765+) & Prince Edward (1754+) parent counties'],
    },
    'prince_george_va': {
        'county': 'Prince George County', 'state': 'VA', 'formed': 1702,
        'parent_counties': ['Charles City (1634)'],
        'daughter_counties': ['Brunswick (1720)', 'Amelia (1735)', 'Dinwiddie (1752)'],
        'loss_years': [1865],
        'what_burned': 'Civil War siege of Petersburg/Richmond caused massive loss of pre-1865 deeds, wills, and court books.',
        'what_survived': ['1713–1728 & 1787–1792 Court/Deed/Will volumes', 'Bristol Parish Register & Vestry Book (1720–1789)', '1704 Quit Rent Roll & 1782+ LVA Tax Lists'],
    },
    'stafford_va': {
        'county': 'Stafford County', 'state': 'VA', 'formed': 1664,
        'parent_counties': ['Westmoreland (1653)'],
        'daughter_counties': ['Prince William (1731)', 'Fairfax (1742)', 'Fauquier (1759)'],
        'loss_years': [1862],
        'what_burned': '1862–1864 Civil War military occupation dispersed or destroyed numerous pre-1862 deed, will, and order books.',
        'what_survived': ['Surviving volumes (1664–1668, 1689–1693, 1699–1709, 1721–1765 scattered)', 'Overwharton Parish Register (1720–1760) & St. Paul\'s Parish Register (1715–1798)', '1782+ LVA Tax Lists & Prince William/Fauquier/King George neighbors'],
    },
    'james_city_va': {
        'county': 'James City County', 'state': 'VA', 'formed': 1634,
        'parent_counties': ['Original Shire'],
        'daughter_counties': ['Surry (1652)', 'New Kent (1654)'],
        'loss_years': [1865],
        'what_burned': 'Records moved to Richmond burned completely in the April 1865 Evacuation Fire.',
        'what_survived': ['1782+ LVA Personal Property & Land Tax Lists', 'Bruton & Middleton Parish Registers (1662–1797)', 'Williamsburg City Hustings Court fragments & Virginia Land Patents (1623+)'],
    },
    'nansemond_va': {
        'county': 'Nansemond County (Suffolk)', 'state': 'VA', 'formed': 1637,
        'parent_counties': ['New Norfolk (1636)'],
        'daughter_counties': ['Isle of Wight border transfers'],
        'loss_years': [1734, 1779, 1866],
        'what_burned': 'Three courthouse fires (1734, 1779 British raid, and 1866) destroyed almost all pre-1866 deeds, wills, and marriages.',
        'what_survived': ['Upper Parish Vestry Book (1743–1793)', 'Chuckatuck Quaker Monthly Meeting Records (1684–1756)', '1704 Quit Rent Roll, 1782+ LVA Tax Lists & Virginia Land Patents'],
    },
    'buchanan_va': {
        'county': 'Buchanan County', 'state': 'VA', 'formed': 1858,
        'parent_counties': ['Russell (1786)', 'Tazewell (1800)'],
        'daughter_counties': ['Dickenson (1880)'],
        'loss_years': [1885],
        'what_burned': '1885 courthouse fire at Grundy destroyed 1858–1885 deeds, wills, and marriage records.',
        'what_survived': ['1858–1885 LVA Tax Lists & state birth/death copies (1858–1885!)', 'Intact pre-1858 parent records in Russell (1786+) & Tazewell (1800+)', 'Re-recorded deed books post-1885'],
    },
    'gloucester_va': {
        'county': 'Gloucester County', 'state': 'VA', 'formed': 1651,
        'parent_counties': ['York (1634)'],
        'daughter_counties': ['Mathews (1791)'],
        'loss_years': [1820, 1865],
        'what_burned': '1820 fire and 1865 Richmond Evacuation Fire destroyed pre-1865 county deeds, wills, and court books.',
        'what_survived': ['Abingdon, Kingston & Petsworth Parish Registers/Vestry Books (1677–1791)', '1704 Quit Rent Roll & 1782+ LVA Tax Lists', 'VA Land Patents & Mason/Polly Cary surviving chancery papers'],
    },

    # --- NORTH CAROLINA (8) ---
    'bladen_nc': {
        'county': 'Bladen County', 'state': 'NC', 'formed': 1734,
        'parent_counties': ['New Hanover (1729)'],
        'daughter_counties': ['Anson (1750)', 'Orange (1752)', 'Cumberland (1754)', 'Brunswick (1764)', 'Robeson (1787)', 'Columbus (1808)'],
        'loss_years': [1765, 1800, 1893],
        'what_burned': 'Three courthouse fires destroyed wills, estates, and many court minutes.',
        'what_survived': ['Re-recorded/surviving Deed Books (back to 1734/1738 in parts!)', 'NC State Land Grants', '1763 & 1784 Tax Lists', 'Robeson County (1787+ intact!) for Lumbee/Scots lines'],
    },
    'greene_nc': {
        'county': 'Greene County (formerly Dobbs / Glasgow)', 'state': 'NC', 'formed': 1799,
        'parent_counties': ['Dobbs (1758–1791)', 'Glasgow (1791–1799)', 'Johnston (1746)'],
        'daughter_counties': [],
        'loss_years': [1876],
        'what_burned': '1876 courthouse fire destroyed almost all pre-1876 deeds, wills, and marriages (plus 1791/earlier Dobbs records).',
        'what_survived': ['1769 & 1780 Dobbs County Tax Lists', 'NC State Land Grants (Greene & Dobbs)', 'Johnston (1746+) & Wayne (1779+) parent/neighbor records', 'New Bern District Superior Court files'],
    },
    'hertford_nc': {
        'county': 'Hertford County', 'state': 'NC', 'formed': 1759,
        'parent_counties': ['Bertie', 'Chowan', 'Northampton'],
        'daughter_counties': ['Gates (1779)'],
        'loss_years': [1830, 1862],
        'what_burned': '1830 fire and 1862 Federal occupation fire at Winton destroyed county deeds, wills, and court minutes.',
        'what_survived': ['1779–1784 Tax Lists in NC State Archives', 'Edenton District Superior Court files', 'Pre-1759 intact Bertie (1722+), Chowan (1696+) & Northampton (1741+) parent deeds/wills', 'NC Land Grants & Meherrin/free-POC research files'],
    },
    'lenoir_nc': {
        'county': 'Lenoir County (Kinston)', 'state': 'NC', 'formed': 1791,
        'parent_counties': ['Dobbs (1758)'],
        'daughter_counties': [],
        'loss_years': [1878, 1880],
        'what_burned': '1878 and 1880 courthouse fires destroyed pre-1878 deeds, wills, and estate packets.',
        'what_survived': ['1769 & 1780 Dobbs Tax Lists', 'NC Land Grants', 'Craven (1712+) & Wayne (1779+) neighbor deeds', 'New Bern District Superior Court records'],
    },
    'montgomery_nc': {
        'county': 'Montgomery County', 'state': 'NC', 'formed': 1779,
        'parent_counties': ['Anson (1750)'],
        'daughter_counties': ['Stanly (1841)'],
        'loss_years': [1835, 1843],
        'what_burned': '1835 and 1843 fires destroyed pre-1843 deeds, wills, and court minutes.',
        'what_survived': ['1779 & 1782 Tax Lists', 'NC State Land Grants', 'Anson County (1750+ intact!) & Randolph/Moore neighbor records', 'Fayetteville/Salisbury District Superior Court files'],
    },
    'buncombe_nc': {
        'county': 'Buncombe County (Asheville)', 'state': 'NC', 'formed': 1791,
        'parent_counties': ['Burke (1777)', 'Rutherford (1779)'],
        'daughter_counties': ['Haywood (1808)', 'Yancey (1833)', 'Henderson (1838)', 'Madison (1851)', 'Transylvania (1861)'],
        'loss_years': [1830, 1835, 1865],
        'what_burned': 'Courthouse fires damaged early court minutes, wills, and marriage bonds prior to 1835/1865.',
        'what_survived': ['Deed Books SURVIVED intact from 1792!', 'NC State Land Grants (massive western NC grants!)', 'Rutherford (1779+) & Burke (partial/land) parent records'],
    },
    'clay_nc': {
        'county': 'Clay County', 'state': 'NC', 'formed': 1861,
        'parent_counties': ['Cherokee (1839)'],
        'daughter_counties': [],
        'loss_years': [1870],
        'what_burned': '1870 courthouse fire destroyed 1861–1870 county records.',
        'what_survived': ['Cherokee County NC (1839+) & Macon County NC (1828+) parent records', 'Cherokee Land Entry/Survey Books (1838+)', 'NC Land Grants'],
    },
    'moore_nc': {
        'county': 'Moore County', 'state': 'NC', 'formed': 1784,
        'parent_counties': ['Cumberland (1754)'],
        'daughter_counties': ['Lee (1907)', 'Hoke (1911)'],
        'loss_years': [1889],
        'what_burned': '1889 courthouse fire destroyed most 1784–1889 deeds, wills, and court minutes.',
        'what_survived': ['Selected Estate/Court fragments & Re-recorded Deeds', 'NC State Land Grants (1784+)', 'Cumberland County (1754+ intact!) & Chatham/Randolph neighbor records'],
    },

    # --- SOUTH CAROLINA (7) ---
    'colleton_sc': {
        'county': 'Colleton County (Walterboro)', 'state': 'SC', 'formed': 1800,
        'parent_counties': ['Charleston District (1769)'],
        'daughter_counties': ['Dorchester (1897)'],
        'loss_years': [1865],
        'what_burned': '1865 Sherman\'s March destroyed all pre-1865 Colleton District deeds, wills, and court records.',
        'what_survived': ['SCDAH State Plats, Land Grants & Colonial Memorials', 'Charleston District pre-1800 Probate & Mesne Conveyances', 'St. Bartholomew\'s Parish & Bethel/Jacksonboro church records', 'Surviving Equity Suits & Legislative Petitions'],
    },
    'beaufort_sc': {
        'county': 'Beaufort County', 'state': 'SC', 'formed': 1769,
        'parent_counties': ['Granville County (colonial)'],
        'daughter_counties': ['Hampton (1878)', 'Jasper (1912)'],
        'loss_years': [1865],
        'what_burned': 'Civil War evacuation/loss destroyed pre-1865 Beaufort District deeds and probate books.',
        'what_survived': ['Charleston District pre-1785 Probate/Deeds', 'SCDAH Land Grants & Memorials', 'St. Helena\'s Parish & Prince William Parish records', 'Penn Center / Freedmen Bureau & US Direct Tax Commission (1863 Beaufort Port Royal!)'],
    },
    'orangeburg_sc': {
        'county': 'Orangeburg County', 'state': 'SC', 'formed': 1769,
        'parent_counties': ['Berkeley / Orangeburgh Township'],
        'daughter_counties': ['Lexington (1804)', 'Barnwell (1798)', 'Calhoun (1908)'],
        'loss_years': [1865],
        'what_burned': '1865 Sherman\'s March destroyed pre-1865 Orangeburg deeds and probate books.',
        'what_survived': ['Orangeburg Equity Court Records (SURVIVED at SCDAH!)', 'Giessendanner Register (1737–1761 Orangeburgh births/marriages/deaths)', 'SCDAH State Land Grants & Plats', 'Barnwell District (1798+ intact!)'],
    },
    'lexington_sc': {
        'county': 'Lexington County', 'state': 'SC', 'formed': 1804,
        'parent_counties': ['Orangeburg District (1769)'],
        'daughter_counties': [],
        'loss_years': [1865],
        'what_burned': '1865 Sherman\'s March destroyed pre-1865 Lexington deeds and probate records.',
        'what_survived': ['SCDAH State Land Grants, Plats & Legislative Petitions', 'Newberry (1785+ intact!) & Richland Probate (1787+ intact!) neighbor suits', 'Lexington Equity fragments & Dutch Fork church registers'],
    },
    'chesterfield_sc': {
        'county': 'Chesterfield County', 'state': 'SC', 'formed': 1785,
        'parent_counties': ['Cheraws District (1769)'],
        'daughter_counties': [],
        'loss_years': [1865],
        'what_burned': '1865 Sherman\'s March destroyed pre-1865 Chesterfield deeds and probate books.',
        'what_survived': ['Chesterfield Equity Rolls (partial survival at SCDAH)', 'SCDAH Land Grants & Memorials', 'Marlboro (1785+), Darlington (1806+) & Anson NC (1750+) neighbor cross-border deeds'],
    },
    'richland_sc': {
        'county': 'Richland County (Columbia)', 'state': 'SC', 'formed': 1785,
        'parent_counties': ['Camden District (1769)'],
        'daughter_counties': [],
        'loss_years': [1865],
        'what_burned': 'February 1865 Burning of Columbia destroyed pre-1865 county Conveyances/Deeds.',
        'what_survived': ['Richland County PROBATE / Wills & Estates SURVIVED back to 1787!', 'Richland Equity Records SURVIVED!', 'SCDAH State Land Grants, Plats & Columbia newspapers'],
    },
    'clarendon_sc': {
        'county': 'Clarendon County', 'state': 'SC', 'formed': 1855,
        'parent_counties': ['Sumter District (1800)'],
        'daughter_counties': [],
        'loss_years': [1865],
        'what_burned': '1865 Potter\'s Raid destroyed 1855–1865 Clarendon courthouse records.',
        'what_survived': ['Pre-1855 records in intact Sumter District (1800+)', 'SCDAH Land Grants & St. Mark\'s Parish records'],
    },

    # --- GEORGIA (6) ---
    'burke_ga': {
        'county': 'Burke County (Waynesboro)', 'state': 'GA', 'formed': 1777,
        'parent_counties': ['St. George Parish (1758)'],
        'daughter_counties': ['Screven (1793)', 'Jefferson (1796)', 'Jenkins (1905)'],
        'loss_years': [1825, 1843, 1856, 1870],
        'what_burned': 'Four courthouse fires destroyed virtually all antebellum deeds, wills, and marriages.',
        'what_survived': ['GA Archives surviving State Tax Digests (1798–1864 partial)', 'GA Headright & Bounty Plats + 1805–1832 Land Lottery lists', 'St. George Parish colonial grants & Richmond/Screven/Jefferson neighbor records'],
    },
    'washington_ga': {
        'county': 'Washington County (Sandersville)', 'state': 'GA', 'formed': 1784,
        'parent_counties': ['Creek Cession (1783)'],
        'daughter_counties': ['Greene (1786)', 'Hancock (1793)', 'Montgomery (1793)', 'Laurens (1807)', 'Baldwin (1803)', 'Johnson (1858)'],
        'loss_years': [1855, 1864],
        'what_burned': '1855 fire and 1864 Sherman\'s March destroyed county deeds, wills, and marriages.',
        'what_survived': ['GA Headright & Bounty Land Grants (1784+)', 'Surviving State Tax Digests (1825, 1835–1864) at GA Archives', 'Greene (1786+ intact!) & Hancock (1793+ intact!) daughter counties'],
    },
    'wilkinson_ga': {
        'county': 'Wilkinson County (Irwinton)', 'state': 'GA', 'formed': 1803,
        'parent_counties': ['Creek Cession (1802)'],
        'daughter_counties': ['Laurens (1807)', 'Pulaski (1808)', 'Telfair (1807)', 'Twiggs (1809)'],
        'loss_years': [1829, 1854, 1864],
        'what_burned': 'Three fires (1829, 1854, 1864) destroyed pre-1864 deeds, wills, and marriages.',
        'what_survived': ['1805 & 1807 Georgia Land Lottery Grants (100% online via GA Virtual Vault!)', 'Surviving State Tax Digests at GA Archives', 'Victor Davidson History of Wilkinson County (compiled from family Bibles & state records)'],
    },
    'twiggs_ga': {
        'county': 'Twiggs County (Jeffersonville)', 'state': 'GA', 'formed': 1809,
        'parent_counties': ['Wilkinson (1803)'],
        'daughter_counties': ['Bibb (1822)'],
        'loss_years': [1901],
        'what_burned': '1901 courthouse fire caused nearly total loss of 1809–1901 county deeds, wills, and marriages.',
        'what_survived': ['1807 Wilkinson Lottery Grants & 1818+ GA State Tax Digests at GA Archives', 'Surviving Ordinary\'s Minutes fragments', 'Bibb (1822+), Houston (1821+) & Jones (1807+ intact!) neighbor records'],
    },
    'cobb_ga': {
        'county': 'Cobb County (Marietta)', 'state': 'GA', 'formed': 1832,
        'parent_counties': ['Cherokee County (original 1831)'],
        'daughter_counties': [],
        'loss_years': [1864],
        'what_burned': '1864 Atlanta Campaign / Sherman\'s March destroyed pre-1864 Cobb County deeds, wills, and marriages.',
        'what_survived': ['1832 Georgia Cherokee Land & Gold Lottery Grants!', 'Cherokee County (1832+) & Cass/Bartow neighbor records', 'GA Confederate Pensions & 1848–1864 Tax Digests at GA Archives'],
    },
    'dekalb_ga': {
        'county': 'DeKalb County (Decatur)', 'state': 'GA', 'formed': 1822,
        'parent_counties': ['Fayette', 'Gwinnett', 'Henry'],
        'daughter_counties': ['Campbell (1828)', 'Fulton (1853)'],
        'loss_years': [1842, 1916],
        'what_burned': '1842 courthouse fire destroyed 1822–1842 deeds, wills, and court minutes; 1916 fire hit select files.',
        'what_survived': ['1821 Land Lottery Grants (Henry/Fayette/Gwinnett) & 1842–1916 records intact', 'GA State Tax Digests & Fayette/Henry/Gwinnett parent records'],
    },

    # --- ALABAMA (7) ---
    'conecuh_al': {
        'county': 'Conecuh County (Evergreen)', 'state': 'AL', 'formed': 1818,
        'parent_counties': ['Monroe (1815)'],
        'daughter_counties': ['Butler (1819)', 'Covington (1821)', 'Escambia (1868)'],
        'loss_years': [1866, 1868, 1875, 1882, 1895],
        'what_burned': 'Multiple courthouse fires destroyed almost all pre-1895 deeds, wills, and marriages.',
        'what_survived': ['BLM GLO Federal Land Patents & AL State Tract Books', '1820, 1850, 1855, 1866 Alabama State Censuses', 'ADAH Confederate Pensions & Monroe County (1815+) parent records'],
    },
    'dale_al': {
        'county': 'Dale County (Ozark)', 'state': 'AL', 'formed': 1824,
        'parent_counties': ['Covington', 'Henry'],
        'daughter_counties': ['Coffee (1841)', 'Geneva (1868)', 'Houston (1903)'],
        'loss_years': [1869, 1884],
        'what_burned': '1869 and 1884 courthouse fires destroyed pre-1884 deeds, wills, and marriages.',
        'what_survived': ['BLM GLO Patents & AL Tract Books', '1850, 1855, 1866 State Censuses & 1867 Voter Registrations', 'Henry County (1819+ intact!) parent records & ADAH Confederate Pensions'],
    },
    'franklin_al': {
        'county': 'Franklin County (Russellville)', 'state': 'AL', 'formed': 1818,
        'parent_counties': ['Chickasaw & Cherokee Cessions'],
        'daughter_counties': ['Colbert (1867)'],
        'loss_years': [1890],
        'what_burned': '1890 courthouse fire destroyed almost all 1818–1890 deeds, wills, and marriages.',
        'what_survived': ['BLM GLO Federal Land Patents', '1820, 1855, 1866 State Censuses & 1867 Voter Registrations', 'Colbert County (1867+) & Lauderdale/Lawrence neighbor records', 'Southern Claims Commission (M87/M1407 — North AL had heavy Unionist claims!)'],
    },
    'marion_al': {
        'county': 'Marion County (Hamilton)', 'state': 'AL', 'formed': 1818,
        'parent_counties': ['Tuscaloosa / Chickasaw Cession'],
        'daughter_counties': ['Fayette (1824)', 'Walker (1823)', 'Lamar (1867)'],
        'loss_years': [1887],
        'what_burned': '1887 courthouse fire destroyed almost all pre-1887 county deeds, wills, and marriages.',
        'what_survived': ['BLM GLO Land Patents & Tract Books', '1850–1880 Federal Censuses & 1855/1866 AL State Censuses', 'ADAH Confederate Pensions & Fayette/Lamar neighbor records'],
    },
    'randolph_al': {
        'county': 'Randolph County (Wedowee)', 'state': 'AL', 'formed': 1832,
        'parent_counties': ['Creek Cession (1832)'],
        'daughter_counties': ['Cleburne (1866)', 'Clay (1866)'],
        'loss_years': [1896],
        'what_burned': '1896 courthouse fire destroyed pre-1896 deeds, wills, and marriages.',
        'what_survived': ['BLM GLO Land Patents & Creek Allotment Rolls (Parsons-Abbott 1832)', '1850–1880 Federal Censuses & 1855/1866 State Censuses', 'ADAH Confederate Pensions & Chambers/Tallapoosa neighbor records'],
    },
    'walker_al': {
        'county': 'Walker County (Jasper)', 'state': 'AL', 'formed': 1823,
        'parent_counties': ['Marion', 'Tuscaloosa'],
        'daughter_counties': ['Winston (1850)', 'Cullman (1877)'],
        'loss_years': [1877, 1885],
        'what_burned': '1877 and 1885 courthouse fires destroyed pre-1885 deeds, wills, and marriages.',
        'what_survived': ['BLM GLO Patents & Tract Books', 'Tuscaloosa (1818+ intact!) parent records', 'ADAH Confederate Pensions & Southern Claims Commission (North AL Unionists!)'],
    },
    'winston_al': {
        'county': 'Winston County (Double Springs — "Free State of Winston")', 'state': 'AL', 'formed': 1850,
        'parent_counties': ['Walker (1823)'],
        'daughter_counties': [],
        'loss_years': [1891],
        'what_burned': '1891 courthouse fire destroyed 1850–1891 county deeds, wills, and marriages.',
        'what_survived': ['BLM GLO Federal Land Patents', 'Southern Claims Commission (massive Unionist claims!) & 1st Alabama Cavalry (US) pensions', '1855/1866 State Censuses & Cullman/Lawrence neighbor records'],
    },

    # --- MISSISSIPPI (6) ---
    'pike_ms': {
        'county': 'Pike County (Magnolia / Holmesville)', 'state': 'MS', 'formed': 1815,
        'parent_counties': ['Marion (1811)'],
        'daughter_counties': ['Lincoln (1870)', 'Walthall (1910)'],
        'loss_years': [1882],
        'what_burned': '1882 courthouse fire at Magnolia destroyed almost all 1815–1882 county deeds, wills, and marriages.',
        'what_survived': ['BLM GLO Land Patents & MS Tract Books', '1816, 1820, 1837, 1841, 1853, 1866 MS State Censuses', 'MS Superior Court of Chancery (Jackson) & Marion/Amite (1809+ intact!) parent records'],
    },
    'newton_ms': {
        'county': 'Newton County (Decatur)', 'state': 'MS', 'formed': 1836,
        'parent_counties': ['Neshoba (1833)', 'Choctaw Cession (1830)'],
        'daughter_counties': [],
        'loss_years': [1876],
        'what_burned': '1876 courthouse fire destroyed 1836–1876 deeds, wills, and marriages.',
        'what_survived': ['BLM GLO Land Patents & Choctaw Dancing Rabbit Creek Cession rolls (RG 75)', '1837, 1841, 1845, 1853, 1866 MS State Censuses', 'MS Superior Court of Chancery & Lauderdale/Clarke neighbor records'],
    },
    'simpson_ms': {
        'county': 'Simpson County (Westville / Mendenhall)', 'state': 'MS', 'formed': 1824,
        'parent_counties': ['Copiah (1823)'],
        'daughter_counties': [],
        'loss_years': [1840, 1872],
        'what_burned': '1840 and 1872 courthouse fires destroyed pre-1872 county deeds, wills, and marriages.',
        'what_survived': ['BLM GLO Land Patents', '1837, 1841, 1845, 1853, 1866 MS State Censuses', 'Copiah County (1823+ intact!) & Rankin/Covington neighbor records'],
    },
    'smith_ms': {
        'county': 'Smith County (Raleigh)', 'state': 'MS', 'formed': 1833,
        'parent_counties': ['Choctaw Cession (1830)'],
        'daughter_counties': [],
        'loss_years': [1892],
        'what_burned': '1892 courthouse fire destroyed 1833–1892 county deeds, wills, and marriages.',
        'what_survived': ['BLM GLO Land Patents', '1837, 1841, 1853, 1866 MS State Censuses', 'MS Superior Court of Chancery (Jackson) & Covington/Jasper neighbor records'],
    },
    'tippah_ms': {
        'county': 'Tippah County (Ripley)', 'state': 'MS', 'formed': 1836,
        'parent_counties': ['Chickasaw Cession (1832)'],
        'daughter_counties': ['Benton (1870)', 'Union (1870)'],
        'loss_years': [1863, 1864],
        'what_burned': 'Civil War battles/raids damaged early probate and court minutes.',
        'what_survived': ['Deed Books SURVIVED back to 1836 (or early)!', 'BLM GLO Chickasaw Land Sales', '1837–1866 MS State Censuses & Marshall/Hardeman TN neighbor records'],
    },
    'jones_ms': {
        'county': 'Jones County (Ellisville / Laurel)', 'state': 'MS', 'formed': 1826,
        'parent_counties': ['Covington', 'Wayne'],
        'daughter_counties': [],
        'loss_years': [1882],
        'what_burned': '1882 courthouse fire damaged early records (additional 1864 Civil War loss claimed locally).',
        'what_survived': ['BLM GLO Land Patents', '1837–1866 MS State Censuses', 'Southern Claims Commission & Civil War Unionist/Knight Company records at MDAH/NARA'],
    },

    # --- TENNESSEE (7) ---
    'hancock_tn': {
        'county': 'Hancock County (Sneedville — Newman\'s Ridge Melungeon Heartland)', 'state': 'TN', 'formed': 1844,
        'parent_counties': ['Hawkins (1786)', 'Claiborne (1801)'],
        'daughter_counties': [],
        'loss_years': [1930],
        'what_burned': '1930 courthouse fire destroyed almost all 1844–1930 county deeds, wills, court minutes, and marriage records.',
        'what_survived': ['Intact pre-1844 parent records in Hawkins (1786+) & Claiborne (1801+)!', 'TSLA North Carolina & Tennessee Land Grants', 'Vardy Community Presbyterian Church & school records', '1850–1930 Federal Censuses & Guion Miller Eastern Cherokee Applications (M1104)'],
    },
    'jackson_tn': {
        'county': 'Jackson County (Gainesboro)', 'state': 'TN', 'formed': 1801,
        'parent_counties': ['Smith (1799)'],
        'daughter_counties': ['Overton (1806)', 'Clay (1870)', 'Macon (1842)', 'Putnam (1842)'],
        'loss_years': [1872],
        'what_burned': '1872 courthouse fire destroyed almost all 1801–1872 deeds, wills, and marriages.',
        'what_survived': ['TSLA Land Grants & 1802–1837 Tax Lists / Legislative Petitions', 'Tennessee Supreme Court (Middle TN) appellate records', 'Smith (1799+), Overton & White neighbor records'],
    },
    'henderson_tn': {
        'county': 'Henderson County (Lexington)', 'state': 'TN', 'formed': 1821,
        'parent_counties': ['Chickasaw Purchase (1818)'],
        'daughter_counties': ['Decatur (1845)', 'Chester (1879)'],
        'loss_years': [1863, 1895],
        'what_burned': '1863 Civil War fire and 1895 courthouse fire destroyed nearly all 1821–1895 deeds, wills, and marriages.',
        'what_survived': ['TSLA Western District Land Grants', 'West Tennessee Supreme Court (Jackson) appellate records', '1830–1880 Federal Censuses & TSLA Confederate Pensions / Veterans Questionnaires'],
    },
    'hickman_tn': {
        'county': 'Hickman County (Centerville)', 'state': 'TN', 'formed': 1807,
        'parent_counties': ['Dickson (1803)'],
        'daughter_counties': ['Perry (1819)', 'Wayne (1817)', 'Lewis (1843)'],
        'loss_years': [1865],
        'what_burned': '1865 Civil War loss destroyed pre-1865 deeds, wills, and marriage records.',
        'what_survived': ['TSLA Land Grants & 1836–1838 Tax Lists', 'Dickson (1803+ intact!) & Maury (1807+ intact!) neighbor records', 'Middle TN Supreme Court records & Spence\'s History of Hickman County'],
    },
    'decatur_tn': {
        'county': 'Decatur County (Decaturville)', 'state': 'TN', 'formed': 1845,
        'parent_counties': ['Perry (1819)'],
        'daughter_counties': [],
        'loss_years': [1869, 1927],
        'what_burned': '1869 and 1927 courthouse fires destroyed pre-1869 and many 1869–1927 probate/court files.',
        'what_survived': ['Surviving Deed Books (1846–1927 partially preserved)', 'Perry County (1819+) parent records', 'TSLA Land Grants & 1850–1920 Federal Censuses'],
    },
    'fentress_tn': {
        'county': 'Fentress County (Jamestown)', 'state': 'TN', 'formed': 1823,
        'parent_counties': ['Morgan', 'Overton', 'White'],
        'daughter_counties': ['Pickett (1879)'],
        'loss_years': [1905],
        'what_burned': '1905 courthouse fire destroyed most 1823–1905 deeds, wills, and marriages.',
        'what_survived': ['TSLA Land Grants & Overton/White/Wayne KY neighbor records', 'Middle TN Supreme Court cases', '1830–1900 Federal Censuses & Civil War Union/Confederate pension files'],
    },
    'polk_tn': {
        'county': 'Polk County (Benton)', 'state': 'TN', 'formed': 1839,
        'parent_counties': ['Bradley (1836)', 'McMinn (1819)'],
        'daughter_counties': [],
        'loss_years': [1894],
        'what_burned': '1894 courthouse fire destroyed pre-1894 deeds, wills, and marriages.',
        'what_survived': ['Ocoee District Land Grants (1838+) at TSLA', 'McMinn County (1819+ intact!) & Bradley/Cherokee NC neighbor records', 'Guion Miller Eastern Cherokee Applications (M1104 — heavy Ocoee/Hiwassee overlap!)'],
    },

    # --- KENTUCKY (7) ---
    'breathitt_ky': {
        'county': 'Breathitt County (Jackson)', 'state': 'KY', 'formed': 1839,
        'parent_counties': ['Clay (1807)', 'Estill (1808)', 'Perry (1820)'],
        'daughter_counties': ['Wolfe (1860)', 'Lee (1870)'],
        'loss_years': [1873],
        'what_burned': '1873 courthouse fire destroyed 1839–1873 deeds, wills, and marriages.',
        'what_survived': ['KDLA Annual Tax Lists (1839–1873) SURVIVED!', '1852–1862 & 1874–1878 KY Vital Statistics', 'Clay (1807+), Estill (1808+) & Perry (1820+) parent records', 'KY Land Office Grants'],
    },
    'montgomery_ky': {
        'county': 'Montgomery County (Mount Sterling)', 'state': 'KY', 'formed': 1796,
        'parent_counties': ['Clark (1792)'],
        'daughter_counties': ['Bath (1811)', 'Estill (1808)', 'Morgan (1822)', 'Powell (1852)', 'Menifee (1869)'],
        'loss_years': [1863],
        'what_burned': 'December 1863 Civil War burning destroyed pre-1863 court orders, wills, and marriage records.',
        'what_survived': ['Selected Deed Books survived/re-recorded!', 'KDLA Annual Tax Lists (1797–1863) SURVIVED!', '1852–1862 KY Vital Statistics & Clark County (1792+ intact!) parent records'],
    },
    'rockcastle_ky': {
        'county': 'Rockcastle County (Mount Vernon)', 'state': 'KY', 'formed': 1810,
        'parent_counties': ['Lincoln', 'Madison', 'Pulaski', 'Knox'],
        'daughter_counties': ['Jackson (1858)'],
        'loss_years': [1873],
        'what_burned': '1873 courthouse fire destroyed 1810–1873 county deeds, wills, and marriages.',
        'what_survived': ['KDLA Annual Tax Lists (1811–1873) SURVIVED!', '1852–1862 KY Vital Statistics', 'Intact parent records in Lincoln (1780+), Madison (1785+), Pulaski (1798+) & Knox (1799+)'],
    },
    'hart_ky': {
        'county': 'Hart County (Munfordville)', 'state': 'KY', 'formed': 1819,
        'parent_counties': ['Hardin (1792)', 'Barren (1798)'],
        'daughter_counties': [],
        'loss_years': [1928],
        'what_burned': '1928 courthouse fire destroyed almost all 1819–1928 deeds, wills, and marriages.',
        'what_survived': ['KDLA Annual Tax Lists (1819–1875+) SURVIVED!', '1852–1862, 1874–1878 & 1911+ KY Vital Statistics (statewide B/D certificates from 1911!)', 'Hardin (1792+ intact!) & Barren (1798+ intact!) parent records'],
    },
    'wolfe_ky': {
        'county': 'Wolfe County (Campton)', 'state': 'KY', 'formed': 1860,
        'parent_counties': ['Breathitt', 'Morgan', 'Owsley', 'Powell'],
        'daughter_counties': ['Lee (1870)'],
        'loss_years': [1882, 1912],
        'what_burned': '1882 and 1912 courthouse fires destroyed 1860–1912 deeds, wills, and marriages.',
        'what_survived': ['KDLA Annual Tax Lists (1860–1880+) SURVIVED!', '1860–1862, 1874–1878 & 1911+ KY Vital Statistics', 'Morgan County (1822+ intact!) & Powell County records'],
    },
    'rowan_ky': {
        'county': 'Rowan County (Morehead)', 'state': 'KY', 'formed': 1856,
        'parent_counties': ['Fleming (1798)', 'Morgan (1822)'],
        'daughter_counties': [],
        'loss_years': [1864, 1882],
        'what_burned': '1864 Civil War fire and 1882 fire destroyed early county deeds, wills, and marriages.',
        'what_survived': ['KDLA Annual Tax Lists (1856–1880+) SURVIVED!', '1856–1862 & 1874–1878 KY Vital Statistics', 'Fleming (1798+ intact!) & Morgan (1822+ intact!) parent records'],
    },
    'taylor_ky': {
        'county': 'Taylor County (Campbellsville)', 'state': 'KY', 'formed': 1848,
        'parent_counties': ['Green (1792)'],
        'daughter_counties': [],
        'loss_years': [1864],
        'what_burned': '1864 Civil War raid damaged early court records and marriage papers.',
        'what_survived': ['KDLA Annual Tax Lists (1848+) SURVIVED!', 'Green County (1792+ intact!) parent records', '1852–1862 KY Vital Statistics & KY Land Grants'],
    },

    # --- WEST VIRGINIA (5) ---
    'logan_wv': {
        'county': 'Logan County', 'state': 'WV', 'formed': 1824,
        'parent_counties': ['Giles VA', 'Cabell VA', 'Kanawha VA', 'Tazewell VA'],
        'daughter_counties': ['Boone (1847)', 'Wyoming (1850)', 'Mingo (1895)'],
        'loss_years': [1865, 1872],
        'what_burned': 'Civil War / 1872 fires destroyed pre-1872 county deeds, wills, and marriages.',
        'what_survived': ['WV Culture Vital Research Records Project (FREE online 1853+ state birth/marriage/death copies!)', 'LVA Virginia Tax Lists (1824–1863)', 'Sims Index to Land Grants & Kanawha/Cabell/Tazewell parent records'],
    },
    'lincoln_wv': {
        'county': 'Lincoln County (Hamlin)', 'state': 'WV', 'formed': 1867,
        'parent_counties': ['Boone', 'Cabell', 'Kanawha', 'Putnam'],
        'daughter_counties': [],
        'loss_years': [1909],
        'what_burned': '1909 courthouse fire destroyed 1867–1909 county deeds, wills, and marriages.',
        'what_survived': ['WV Culture Vital Research Records Project (FREE 1867+ state vital copies!)', '1870–1900 Federal Censuses', 'Intact Kanawha (1789+), Cabell (1809+) & Putnam (1848+) parent counties'],
    },
    'boone_wv': {
        'county': 'Boone County (Madison)', 'state': 'WV', 'formed': 1847,
        'parent_counties': ['Kanawha', 'Cabell', 'Logan'],
        'daughter_counties': ['Lincoln (1867)'],
        'loss_years': [1865],
        'what_burned': '1865 Civil War fire destroyed 1847–1865 deeds, wills, and marriage records.',
        'what_survived': ['WV Culture Vital Research Records Project (FREE 1853+ state vital copies!)', 'LVA Virginia Tax Lists (1847–1863)', 'Kanawha (1789+ intact!) & Cabell (1809+ intact!) parent records'],
    },
    'webster_wv': {
        'county': 'Webster County (Webster Springs)', 'state': 'WV', 'formed': 1860,
        'parent_counties': ['Braxton', 'Nicholas', 'Randolph'],
        'daughter_counties': [],
        'loss_years': [1888],
        'what_burned': '1888 courthouse fire destroyed 1860–1888 county deeds, wills, and marriages.',
        'what_survived': ['WV Culture Vital Research Records Project (FREE 1860+ state vital copies!)', 'Randolph (1787+ intact!) & Braxton (1836+) parent records', 'Sims Index to Land Grants'],
    },
    'hampshire_wv': {
        'county': 'Hampshire County (Romney — oldest WV county)', 'state': 'WV', 'formed': 1754,
        'parent_counties': ['Frederick VA', 'Augusta VA'],
        'daughter_counties': ['Hardy (1786)', 'Mineral (1866)'],
        'loss_years': [1861],
        'what_burned': '1861–1865 Civil War raids in Romney caused loss of selected court order books and marriage bonds (though most deeds/wills were hidden and survived!).',
        'what_survived': ['Deeds & Wills SURVIVED back to 1757!', '1782–1863 LVA Tax Lists', 'WV Culture Vital Research Records (1853+) & Sims Index to Land Grants'],
    },
}


def cmd_burned_county_recovery(args: argparse.Namespace) -> dict[str, Any]:
    """Query the 67-county Southern Burned-County database and 10-layer recovery stack."""
    if args.list_all:
        summary = [
            {
                'key': k,
                'county': v['county'],
                'state': v['state'],
                'formed': v['formed'],
                'loss_years': v['loss_years'],
            }
            for k, v in BURNED_COUNTIES.items()
            if not args.state or v['state'] == args.state.strip().upper()
        ]
        return {
            'database': 'Southern Burned-County Survival Database (67 Major Counties across 9 States)',
            'status': 'DOCUMENTED',
            'state_filter': args.state.strip().upper() if args.state else None,
            'count': len(summary),
            'counties': summary,
        }

    county_q = strip_accents((args.county or '').strip().lower())
    state_q = (args.state or '').strip().upper()
    if not county_q and not state_q:
        raise ValueError('Provide --county (and optionally --state) or --list-all.')

    matches = []
    norm_q = re.sub(r'\bcounty\b', '', county_q).strip()
    for key, info in BURNED_COUNTIES.items():
        if state_q and info['state'] != state_q:
            continue
        c_low = info['county'].lower()
        if not norm_q or norm_q in key or norm_q in c_low:
            matches.append({
                'key': key,
                **info,
                'state_substitute_stack': STATE_SUBSTITUTE_STACKS[info['state']],
            })

    ten_layer_stack = [
        '1. State-Held Tax Digests & Lists (VA 1782+, KY 1787+, GA digests, NC/TN archives)',
        '2. State Chancery / Equity Court & Appellate Supreme Court Suits (often survived when deeds burned)',
        '3. State & Federal Land Grants / Patents (BLM GLO Tract Books in AL/MS; State Land Offices in VA/NC/SC/GA/TN/KY/WV)',
        '4. State Legislative Petitions (divorces, estate relief, road crews, militia/pension relief)',
        '5. Neighbor FAN-Club Deeds & Re-recorded Deed Books (border-county landowners & post-fire re-recordings)',
        '6. Federal Direct Tax (1798), Agricultural, Mortality, Slave (1850/1860) & State Censuses (MS/AL)',
        '7. Revolutionary War, War of 1812, Civil War & Southern Claims Commission Pension/Claim Files (NARA)',
        '8. Colonial Parish Vestries, Baptist/Methodist/Presbyterian Church Minutes & Quaker Monthly Meetings',
        '9. Historic Newspapers (sheriff sales, estate citations, runaway/missing-friends notices)',
        '10. Surviving Parent/Daughter County Splits (pre-split deeds/wills sit in intact mother counties!)',
    ]

    return {
        'database': 'Southern Burned-County Survival Database (VA, NC, SC, GA, AL, MS, TN, KY, WV)',
        'status': 'DOCUMENTED',
        'query': {'county': args.county, 'state': state_q or None},
        'matched_count': len(matches),
        'matches': matches,
        'state_stack_overview': STATE_SUBSTITUTE_STACKS.get(state_q) if (state_q and not matches) else None,
        'ten_layer_burned_county_stack': ten_layer_stack,
        'research_note': (
            'A "courthouse burned in 1865" claim NEVER ends a Southern line. Always verify WHICH '
            'record series actually burned (e.g., Richland SC Probate survived while Deeds burned; '
            'Buncombe NC Deeds survived from 1792) and check state-held tax/land/equity/vital copies.'
        ),
    }


# =============================================================================
# 6. Deterministic Analyzer: Melungeon & "Cherokee Princess" Anti-Myth Firewall
# =============================================================================

TRI_RACIAL_SURNAME_CLUSTERS: dict[str, dict[str, Any]] = {
    'goins': {
        'variants': ['Gowen', 'Going', 'Goin', 'Goen', 'Goings', 'Gowin'],
        'communities': ['Melungeon (Newman\'s Ridge / Hancock TN & Wise/Lee VA)', 'Carmel OH / Magoffin KY', 'Lumbee (Robeson NC)', 'Redbones (SW LA)'],
        'colonial_counties': ['Charles City VA', 'Louisa VA', 'Goochland VA', 'Granville/Bute NC', 'Hawkins/Hancock TN', 'Grayson/Lee VA'],
        'heinegg_documented': True,
        'guion_miller_relevant': True,
        'notes': 'Mihill Gowen (freed in York Co. VA 1657/1658) & descendants across Louisa/Goochland VA, Granville NC, and Newman\'s Ridge TN. Tracked extensively in Paul Heinegg\'s Free African Americans.',
    },
    'collins': {
        'variants': ['Collin', 'Collings', 'Cullins'],
        'communities': ['Melungeon (Newman\'s Ridge TN, Floyd/Letcher KY, Wise VA)', 'Lumbee (Robeson NC)', 'Carmel OH'],
        'colonial_counties': ['Orange VA', 'Goochland VA', 'Granville/Orange NC', 'Wilkes/Ashe NC', 'Hawkins/Hancock TN', 'Floyd/Letcher KY'],
        'heinegg_documented': True,
        'guion_miller_relevant': True,
        'notes': 'Vardy Collins & extended Collins/Gibson/Bunch/Goins kin network on Newman\'s Ridge (Hawkins/Hancock TN); also check Orange VA / NC colonial tithables & Wilkes/Ashe NC.',
    },
    'gibson': {
        'variants': ['Gipson', 'Gibbs'],
        'communities': ['Melungeon (Newman\'s Ridge TN, Lee/Wise VA)', 'Magoffin/Floyd KY'],
        'colonial_counties': ['Louisa VA', 'Orange VA', 'Granville/Orange NC', 'Wilkes NC', 'Hawkins/Hancock TN', 'Lee VA'],
        'heinegg_documented': True,
        'guion_miller_relevant': True,
        'notes': 'Shepherd Gibson & kin traced from Louisa/Orange VA to NC/TN borderlands; appears as free-colored ("FPC"/"Mulatto") and later "White" across 1790–1860 censuses.',
    },
    'bunch': {
        'variants': ['Bunch', 'Bunche'],
        'communities': ['Melungeon (Newman\'s Ridge TN, Anderson/Grainger TN)', 'Piedmont VA/NC'],
        'colonial_counties': ['New Kent/Louisa VA', 'Chowan/Bertie NC', 'Grainger/Hawkins/Hancock TN'],
        'heinegg_documented': True,
        'guion_miller_relevant': False,
        'notes': 'John Bunch (Louisa VA / Chowan NC) famously associated with early colonial VA free-colored court petitions (1705) and Tennessee Ridge migrations.',
    },
    'mullins': {
        'variants': ['Mullens', 'Mullan', 'Mullen'],
        'communities': ['Melungeon / Appalachian (Wise/Dickenson VA, Pike/Letcher KY, Hancock TN)'],
        'colonial_counties': ['Goochland VA', 'Franklin/Henry VA', 'Ashe NC', 'Pike/Floyd KY', 'Wise/Russell VA'],
        'heinegg_documented': True,
        'guion_miller_relevant': True,
        'notes': 'Multiple distinct Mullins lines in Appalachia (both Scots-Irish/English and mixed-ancestry Melungeon branches around Wise Co. VA / Eastern KY); separate lines via deed & FAN-club clusters.',
    },
    'sizemore': {
        'variants': ['Sismore', 'Sysemore'],
        'communities': ['Appalachian / Guion Miller Eastern Cherokee Claims (VA, NC, KY, WV)', 'Melungeon-adjacent'],
        'colonial_counties': ['Lunenburg/Halifax VA', 'Ashe/Wilkes NC', 'Clay/Perry/Floyd KY', 'Wyoming/Logan WV'],
        'heinegg_documented': True,
        'guion_miller_relevant': True,
        'notes': 'Ned/Edward Sizemore & George "All" Sizemore generated thousands of Guion Miller Eastern Cherokee Applications (M1104) in 1906–1909 across KY, WV, VA, and NC (mostly rejected by Miller for lack of Cherokee roll linkage, yet rich in 3-generation family depositions!).',
    },
    'bowling': {
        'variants': ['Bolling', 'Bolen', 'Bowlin', 'Bolin', 'Boling'],
        'communities': ['Appalachian (Clay/Perry KY, Wise/Scott VA)', 'Guion Miller Eastern Cherokee Claims'],
        'colonial_counties': ['Henrico/Chesterfield/Goochland VA', 'Randolph/Ashe NC', 'Clay/Perry KY', 'Hawkins TN'],
        'heinegg_documented': True,
        'guion_miller_relevant': True,
        'notes': 'Heavy overlap with "Pocahontas / Red Bolling" and "Cherokee" oral traditions; audit carefully against Chesterfield/Goochland VA deeds and Guion Miller M1104 files.',
    },
    'chavis': {
        'variants': ['Chavers', 'Chavous', 'Chavus', 'Chevis', 'Chaves'],
        'communities': ['Lumbee (Robeson NC)', 'Brass Ankles / Upper SC', 'Piedmont VA/NC'],
        'colonial_counties': ['Surry/Henrico/Mecklenburg VA', 'Granville/Bute/Bladen/Robeson NC', 'Richland/Orangeburg SC'],
        'heinegg_documented': True,
        'guion_miller_relevant': False,
        'notes': 'One of the oldest documented free-people-of-color lineages in colonial Virginia (1600s) and North/South Carolina (Heinegg).',
    },
    'sweat': {
        'variants': ['Swett', 'Sweet'],
        'communities': ['Redbones (SW Louisiana / East Texas)', 'Brass Ankles (SC)', 'Lumbee (Robeson NC)'],
        'colonial_counties': ['Surry VA', 'Edgecombe/Halifax/Bladen NC', 'Orangeburg/Marion SC', 'St. Landry/Calcasieu LA'],
        'heinegg_documented': True,
        'guion_miller_relevant': False,
        'notes': 'Robert Sweat (1640 York Co. VA court case) & descendants migrated through NC/SC into the Redbone settlement of SW Louisiana (Neutral Strip).',
    },
    'oxendine': {
        'variants': ['Oxendyne', 'Oxendin'],
        'communities': ['Lumbee (Robeson NC)', 'Brass Ankles (Marion/Dillon SC)'],
        'colonial_counties': ['Northumberland/Lancaster VA', 'Bladen/Robeson NC', 'Marion SC'],
        'heinegg_documented': True,
        'guion_miller_relevant': False,
        'notes': 'Core Robeson County NC Lumbee surname traced to 18th-century Tidewater VA / Bladen NC free-colored court records.',
    },
    'locklear': {
        'variants': ['Lockleer', 'Locklier', 'Locklayer'],
        'communities': ['Lumbee (Robeson NC)', 'Brass Ankles (SC)'],
        'colonial_counties': ['Edgecombe/Bladen/Robeson NC', 'Marion/Marlboro SC'],
        'heinegg_documented': True,
        'guion_miller_relevant': False,
        'notes': 'Anchor Lumbee surname in Bladen/Robeson NC (1750s+ tax & land entries).',
    },
    'bass': {
        'variants': ['Basse'],
        'communities': ['Nansemond Indian / Piedmont VA-NC', 'Lumbee / Coharie (Sampson/Robeson NC)'],
        'colonial_counties': ['Norfolk/Nansemond VA', 'Bertie/Northampton/Wayne/Sampson NC'],
        'heinegg_documented': True,
        'guion_miller_relevant': False,
        'notes': 'John Bass (1638 Norfolk VA marriage to Nansemond woman Elizabeth) & multiple Norfolk/Nansemond/NC branches.',
    },
    'epps': {
        'variants': ['Eppes', 'Epes'],
        'communities': ['Piedmont VA/NC Free POC', 'Guion Miller / Southern Claims'],
        'colonial_counties': ['Charles City/Prince George/Dinwiddie VA', 'Halifax/Northampton NC'],
        'heinegg_documented': True,
        'guion_miller_relevant': False,
        'notes': 'Documented in Heinegg across Prince George/Dinwiddie VA & Halifax NC free-colored registers.',
    },
    'pettiford': {
        'variants': ['Petiford', 'Petteford', 'Pettyford'],
        'communities': ['Piedmont VA/NC', 'Lost Creek / Vigo IN & Ohio Free POC settlements'],
        'colonial_counties': ['King William/Henrico VA', 'Granville/Person/Wake NC'],
        'heinegg_documented': True,
        'guion_miller_relevant': False,
        'notes': 'Traceable from King William VA & Granville NC into 1830s–1850s Old Northwest free-colored farming settlements.',
    },
    'nickens': {
        'variants': ['Nicken', 'Nickins'],
        'communities': ['Chestnut Ridge (Barbour WV)', 'Piedmont VA/NC'],
        'colonial_counties': ['Lancaster/Northumberland VA', 'Hertford/Pasquotank NC', 'Barbour WV'],
        'heinegg_documented': True,
        'guion_miller_relevant': False,
        'notes': 'Edward Nicken (Lancaster Co. VA 1690s) & descendants across VA Northern Neck, Hertford NC, and Chestnut Ridge WV.',
    },
    'weaver': {
        'variants': ['Wever'],
        'communities': ['Hertford NC / Winton Triangle', 'Lumbee / Melungeon / Piedmont'],
        'colonial_counties': ['Norfolk/Lancaster VA', 'Hertford/Northampton/Robeson NC'],
        'heinegg_documented': True,
        'guion_miller_relevant': False,
        'notes': 'Documented in Heinegg in Hertford/Northampton NC and Norfolk VA; distinguish from German Weber->Weaver Palatine lines.',
    },
    'dial': {
        'variants': ['Dyal', 'Doyal', 'Doyle'],
        'communities': ['Lumbee (Robeson NC)', 'Redbones (LA)'],
        'colonial_counties': ['Bladen/Robeson NC', 'Marion SC', 'St. Landry LA'],
        'heinegg_documented': True,
        'guion_miller_relevant': False,
        'notes': 'Core Robeson County NC Lumbee surname; distinguish from Irish Doyle lines.',
    },
    'lowry': {
        'variants': ['Lowery', 'Lowrie', 'Lourie'],
        'communities': ['Lumbee (Robeson NC — Henry Berry Lowry!)', 'Appalachian Scots-Irish'],
        'colonial_counties': ['Franklin/Bute/Bladen/Robeson NC'],
        'heinegg_documented': True,
        'guion_miller_relevant': False,
        'notes': 'James Lowry (Robeson NC) & Henry Berry Lowry (Reconstruction-era Lumbee leader); separate from unrelated Scots-Irish Lowrys.',
    },
    'revels': {
        'variants': ['Revel', 'Revell', 'Revils'],
        'communities': ['Lumbee (Robeson NC)', 'Piedmont NC/VA', 'Lost Creek IN'],
        'colonial_counties': ['Northampton/Accomack VA', 'Cumberland/Bladen/Robeson NC'],
        'heinegg_documented': True,
        'guion_miller_relevant': False,
        'notes': 'Hiram Rhodes Revels (first African American US Senator, born Fayetteville NC) came from this Robeson/Cumberland free-POC & Lumbee-linked family.',
    },
    'riddle': {
        'variants': ['Riddell', 'Ruddle'],
        'communities': ['Melungeon / Upper East TN & SW VA', 'Hawkins/Hancock TN'],
        'colonial_counties': ['Orange/Goochland VA', 'Rowan/Wilkes NC', 'Hawkins TN'],
        'heinegg_documented': True,
        'guion_miller_relevant': True,
        'notes': 'Appears in Hancock/Hawkins TN & Wilkes NC alongside Collins/Goins/Gibson clusters.',
    },
    'sexton': {
        'variants': ['Saxton'],
        'communities': ['Melungeon-adjacent (Grayson/Wise VA, Letcher KY, Hancock TN)'],
        'colonial_counties': ['Shenandoah/Grayson VA', 'Ashe/Wilkes NC', 'Letcher/Floyd KY'],
        'heinegg_documented': False,
        'guion_miller_relevant': True,
        'notes': 'Frequent intermarriage with Melungeon families in Wise VA, Letcher KY & Hancock TN.',
    },
    'perkins': {
        'variants': ['Purkins'],
        'communities': ['Redbones (SW Louisiana)', 'Melungeon / Johnson Co. TN', 'Lumbee / NC'],
        'colonial_counties': ['Accomack VA', 'Bladen/Carteret/Anson NC', 'Marion SC', 'St. Landry/Calcasieu LA'],
        'heinegg_documented': True,
        'guion_miller_relevant': False,
        'notes': 'Joshua Perkins (Accomack VA -> Carteret/Bladen NC -> Pee Dee SC -> SW Louisiana Redbones!).',
    },
    'cumbo': {
        'variants': ['Cumba', 'Cumber', 'Combs'],
        'communities': ['Lumbee / Robeson NC', 'Brass Ankles (SC)', 'Piedmont VA'],
        'colonial_counties': ['James City/Charles City VA', 'Bladen/Robeson NC', 'Marion SC'],
        'heinegg_documented': True,
        'guion_miller_relevant': False,
        'notes': 'Emanuel Cambow (1665/1667 James City VA patent!) — one of the earliest free African/Creole landowners in colonial Virginia.',
    },
    'driggers': {
        'variants': ['Driggus', 'Rodrigues'],
        'communities': ['Brass Ankles (Colleton/Orangeburg/Marion SC)', 'Eastern Shore VA'],
        'colonial_counties': ['Northampton VA', 'Craven NC', 'Marion/Colleton/Orangeburg SC'],
        'heinegg_documented': True,
        'guion_miller_relevant': False,
        'notes': 'Emanuel Driggus (Northampton Co. VA 1640s) -> NC -> SC Brass Ankles (not modern Portuguese sailors, but 17th-c. Atlantic Creole!).',
    },
    'haithcock': {
        'variants': ['Hathcock', 'Heathcock'],
        'communities': ['Piedmont VA/NC', 'Carmel OH / Magoffin KY', 'Lumbee'],
        'colonial_counties': ['Surry/Southampton VA', 'Northampton/Halifax/Chatham NC', 'Highland/Ross OH'],
        'heinegg_documented': True,
        'guion_miller_relevant': False,
        'notes': 'Tracked in Heinegg from Surry VA & Northampton NC into Ohio/Kentucky mixed-ancestry settlements.',
    },
    'tann': {
        'variants': ['Tan'],
        'communities': ['Piedmont VA/NC Free POC', 'Lost Creek IN'],
        'colonial_counties': ['Southampton VA', 'Northampton/Wayne NC'],
        'heinegg_documented': True,
        'guion_miller_relevant': False,
        'notes': 'Documented in Heinegg across Southampton VA and Northampton NC.',
    },
    'walden': {
        'variants': ['Waldon', 'Wallen'],
        'communities': ['Piedmont VA/NC', 'Melungeon-adjacent (Lee VA / Hancock TN)'],
        'colonial_counties': ['Surry/Brunswick VA', 'Northampton/Halifax NC', 'Lee VA'],
        'heinegg_documented': True,
        'guion_miller_relevant': False,
        'notes': 'Documented in Heinegg in Surry VA & Northampton NC.',
    },
    'rooks': {
        'variants': ['Rook'],
        'communities': ['Hertford NC / Winton Triangle', 'Chesapeake'],
        'colonial_counties': ['Isle of Wight/Norfolk VA', 'Hertford/Gates NC'],
        'heinegg_documented': True,
        'guion_miller_relevant': False,
        'notes': 'Core Hertford Co. NC free-POC surname in Heinegg.',
    },
    'vann': {
        'variants': ['Van'],
        'communities': ['Cherokee Nation (James Vann)', 'Hertford/Chowan NC', 'Melungeon-adjacent'],
        'colonial_counties': ['Chowan/Hertford/Gates NC', 'Cherokee Nation GA/TN/OK'],
        'heinegg_documented': True,
        'guion_miller_relevant': True,
        'notes': 'CRITICAL DISTINCTION: Separate documented Cherokee Nation Vann lines (Dawes/Guion Miller) from Chowan/Hertford NC free-POC Vann lines!',
    },
    'jacobs': {
        'variants': ['Jacob'],
        'communities': ['Lumbee / Waccamaw Siouan (Bladen/Columbus/Robeson NC)', 'Chestnut Ridge WV'],
        'colonial_counties': ['Northampton VA', 'Bladen/Columbus/Robeson NC', 'Marion SC'],
        'heinegg_documented': True,
        'guion_miller_relevant': False,
        'notes': 'Core Waccamaw Siouan & Robeson/Columbus NC surname.',
    },
    'maynor': {
        'variants': ['Manor', 'Mainor', 'Maynard'],
        'communities': ['Lumbee (Robeson NC)', 'Chestnut Ridge (Barbour WV)'],
        'colonial_counties': ['Nansemond VA', 'Bladen/Robeson NC', 'Barbour WV'],
        'heinegg_documented': True,
        'guion_miller_relevant': False,
        'notes': 'Core Robeson Co. NC Lumbee & Chestnut Ridge WV surname.',
    },
    'ivey': {
        'variants': ['Ivy'],
        'communities': ['Lumbee (Robeson NC)', 'Southern VA/NC'],
        'colonial_counties': ['Norfolk VA', 'Robeson/Bladen NC'],
        'heinegg_documented': True,
        'guion_miller_relevant': False,
        'notes': 'Appears in Robeson NC Lumbee & Tidewater VA/NC clusters.',
    },
    'branham': {
        'variants': ['Branam', 'Branum'],
        'communities': ['Melungeon / Eastern KY & SW VA (Pike/Floyd KY, Wise VA)', 'SC'],
        'colonial_counties': ['Richmond/Fauquier VA', 'Russell/Scott/Wise VA', 'Pike/Floyd KY'],
        'heinegg_documented': True,
        'guion_miller_relevant': True,
        'notes': 'Closely intermarried with Mullins, Gibson, and Collins in Wise VA and Pike/Floyd KY.',
    },
    'mosley': {
        'variants': ['Moseley', 'Mosely'],
        'communities': ['Piedmont VA/NC', 'Chestnut Ridge WV', 'Redbones'],
        'colonial_counties': ['Princess Anne/Brunswick VA', 'Northampton/Edgecombe NC'],
        'heinegg_documented': True,
        'guion_miller_relevant': False,
        'notes': 'Documented in Heinegg across Princess Anne/Brunswick VA & Northampton NC.',
    },
    'scott': {
        'variants': ['Scot'],
        'communities': ['Piedmont VA/NC Free POC', 'Melungeon-adjacent (Lee VA / Hancock TN)'],
        'colonial_counties': ['Isle of Wight/Surry/Prince George VA', 'Halifax/Robeson NC'],
        'heinegg_documented': True,
        'guion_miller_relevant': False,
        'notes': 'Widespread British/Scots surname AND documented in Heinegg free-POC lines; distinguish strictly by county/tithable context.',
    },
    'bell': {
        'variants': ['Beall'],
        'communities': ['Piedmont VA/NC Free POC', 'Melungeon (Hawkins/Hancock TN)'],
        'colonial_counties': ['Surry/Sussex VA', 'Edgecombe/Halifax/Robeson NC', 'Hawkins TN'],
        'heinegg_documented': True,
        'guion_miller_relevant': False,
        'notes': 'Both Scots-Irish AND documented free-POC clusters in VA/NC/TN.',
    },
    'mitchell': {
        'variants': ['Mitchel'],
        'communities': ['Haliwa-Saponi / Piedmont NC', 'Chestnut Ridge (Barbour WV)'],
        'colonial_counties': ['Surry/Southampton VA', 'Halifax/Warren/Robeson NC', 'Barbour WV'],
        'heinegg_documented': True,
        'guion_miller_relevant': False,
        'notes': 'Core Chestnut Ridge (Barbour WV) & Haliwa-Saponi (Halifax/Warren NC) surname.',
    },
    'ransom': {
        'variants': ['Ransome'],
        'communities': ['Lumbee (Robeson NC)', 'Piedmont VA/NC'],
        'colonial_counties': ['Gloucester/Brunswick VA', 'Bladen/Robeson NC'],
        'heinegg_documented': True,
        'guion_miller_relevant': False,
        'notes': 'Documented in Robeson NC Lumbee & Piedmont VA/NC records.',
    },
}

_MYTH_TRIGGERS = {
    'portuguese': 'MYTH ALERT ("Portuguese Sailors / Vasco da Gama"): 19th-century Melungeon folklore claiming shipwrecked Portuguese sailors lacks primary colonial evidence. Modern historical & genetic work shows colonial Tidewater VA/NC/SC origins (African, European & Indigenous ancestry).',
    'turkish': 'MYTH ALERT ("Shipwrecked Turks / Ottoman Sailors"): Romanticized 19th-century newspaper lore; verify instead via colonial VA/NC tithable lists, court orders & Paul Heinegg\'s Free African Americans.',
    'lost colony': 'MYTH ALERT ("Roanoke Lost Colony"): No continuous documentary paper trail connects 1587 Roanoke settlers to specific 19th-century families without bridging 17th–18th c. Chowan/Bladen/Robeson primary records.',
    'cherokee princess': 'MYTH ALERT ("Cherokee Princess Grandmother"): Cherokee society was matrilineal with no European-style "princesses." In Appalachia and the Upper South, this family tradition frequently masked either (a) unverified frontier lore, (b) non-Cherokee Siouan/Algonquian/tri-racial heritage, or (c) African/mixed-race ancestry during Jim Crow. Always test against the 1906–1909 Guion Miller Roll (M1104), 1835 Henderson Roll, 1851 Siler/Chapman/Drennan Rolls, and Dawes Rolls (M1186).',
    'dna': 'DNA ANTI-MYTH & SOVEREIGNTY RULE: Commercial autosomal ethnicity percentages (e.g. "2% Indigenous Americas") CANNOT prove tribal citizenship or identify a specific tribe. Tribal enrollment requires documented lineal descent from official federal/tribal base rolls.',
}


def cmd_melungeon_firewall(args: argparse.Namespace) -> dict[str, Any]:
    """Run deterministic Melungeon / Tri-Racial Isolate & Cherokee Princess anti-myth analysis."""
    raw_surname = strip_accents((args.surname or '').strip())
    claim_text = strip_accents((args.claim or '').strip()).lower()
    if not raw_surname and not claim_text:
        raise ValueError('Provide --surname and/or --claim for melungeon-firewall.')

    low_s = raw_surname.lower()
    matched_clusters = []
    for key, info in TRI_RACIAL_SURNAME_CLUSTERS.items():
        all_forms = [key] + [v.lower() for v in info['variants']]
        if low_s and any(low_s == f or low_s in f or f in low_s for f in all_forms):
            matched_clusters.append({'cluster_key': key, **info})

    fired_myths = []
    for trigger, msg in _MYTH_TRIGGERS.items():
        if trigger in claim_text:
            fired_myths.append({'trigger': trigger, 'warning': msg})
    if not fired_myths and claim_text:
        fired_myths.append({
            'trigger': 'general-oral-tradition',
            'warning': (
                'Treat oral traditions ("Cherokee Princess", "Portuguese", "Black Dutch", "Indian blood") '
                'strictly as hypotheses requiring primary archival verification—never as proof.'
            ),
        })

    primary_checklist = [
        '1. Check Paul Heinegg, Free African Americans of North Carolina, Virginia, and South Carolina (freeafricanamericans.com — DOCUMENTED) for 1640–1810 colonial court, tithable & manumission abstracts.',
        '2. Track 1790–1870 US Federal Census racial-column shifts ("All Other Free Persons" -> "FPC" -> "Mulatto" -> "White" or "Indian" across neighboring enumerators!).',
        '3. Query NARA Guion Miller Eastern Cherokee Applications (M1104, 1906–1909) via `nara-appalachia-south --scope guion-miller-cherokee` for 3-generation sworn family affidavits (even rejected claims preserve parents/grandparents/siblings!).',
        '4. Inspect VA/NC County Court Order Books, Tithable Lists ("Mulatto/Free Negro" tax exemptions or levies), Free Negro Registers (1793–1865), and Bastardy/Apprenticeship Bonds.',
        '5. Separate common British/Scots-Irish homonyms (e.g., Mullins, Collins, Gibson, Scott, Bell) by triangulating FAN-club neighbors and colonial origin counties.',
    ]

    return {
        'analyzer': 'Melungeon, Tri-Racial Isolate & "Cherokee Princess" Anti-Myth Firewall',
        'status': 'DOCUMENTED',
        'input': {'surname': raw_surname or None, 'claim': args.claim or None},
        'matched_cluster_count': len(matched_clusters),
        'matched_clusters': matched_clusters,
        'total_cataloged_clusters': len(TRI_RACIAL_SURNAME_CLUSTERS),
        'fired_myth_firewalls': fired_myths,
        'primary_record_checklist': primary_checklist,
        'tribal_sovereignty_rule': (
            'Federally recognized Cherokee (Cherokee Nation, Eastern Band of Cherokee Indians, United Keetoowah Band) '
            'and other Indigenous nations determine citizenship strictly by lineal descent from official base rolls '
            '(Baker Roll 1924, Dawes Roll 1898–1906, Guion Miller Roll 1909), NEVER by commercial DNA ethnicity percentages '
            'or unverified family folklore.'
        ),
    }


# =============================================================================
# 7. Deterministic Router: 7 Appalachian & Southern Corridors (route-corridor)
# =============================================================================

CORRIDOR_ROUTES: dict[str, dict[str, Any]] = {
    'great-wagon-road': {
        'title': 'The Great Wagon Road (Philadelphia -> Shenandoah Valley -> Piedmont NC -> SC/GA)',
        'status': 'DOCUMENTED',
        'era': '1730s–1810s',
        'geography': 'Philadelphia / Lancaster / York PA -> Hagerstown MD -> Winchester (Frederick VA) -> Staunton (Augusta VA) -> Roanoke (Botetourt) -> Salisbury/Hillsborough (Rowan/Orange NC) -> Camden/Waxhaws SC -> Augusta GA',
        'key_records': [
            'Augusta County VA Court Records (1745+ intact! Indexed in Chalkley\'s Chronicles — query via `ia-southern-appalachia --scope chalkley-scots-irish`)',
            'Frederick County VA (1743+ intact) & Botetourt County VA (1770+ intact)',
            'Rowan County NC (1753+ intact!) & Mecklenburg/Anson NC deeds & Presbyterian/Moravian/Quaker minutes',
            'Lancaster, York & Cumberland Counties PA warrants & church records (starting anchor before heading south!)',
        ],
        'traps': [
            'Scots-Irish families frequently paused 1–2 generations in Augusta/Botetourt VA or Rowan/Mecklenburg NC before moving on to KY/TN/SC.',
            'Pre-1777 Southwest VA & KY settlers sit in extinct Fincastle County VA (records kept at Montgomery Co. VA, Christiansburg!).',
        ],
        'cli_followups': [
            'uv run scripts/appalachian_southern_cli.py ia-southern-appalachia --query "Augusta" --scope chalkley-scots-irish',
            'uv run scripts/appalachian_southern_cli.py wikidata-appalachia-counties --query "Augusta County"',
        ],
    },
    'wilderness-road-kentucky': {
        'title': 'Wilderness Road & Cumberland Gap (SW Virginia / East TN -> Central & Eastern Kentucky)',
        'status': 'DOCUMENTED',
        'era': '1775–1840s',
        'geography': 'Botetourt/Fincastle/Washington/Lee VA -> Cumberland Gap -> Crab Orchard -> Boonesborough, Harrodsburg, Danville, Lexington (Kentucky County VA -> KY 1792)',
        'key_records': [
            'Kentucky Secretary of State Land Office (Virginia Grants, Old Kentucky Grants, Tellico, South of Green River)',
            'KDLA Annual Kentucky Tax Lists (1787–1875+, surviving even for burned KY counties like Breathitt, Rockcastle & Montgomery)',
            'Draper Manuscripts Calendars (`ia-southern-appalachia --scope draper-frontier`)',
            'Washington County VA (1777+ intact) & Lincoln/Fayette/Jefferson KY (1780+ intact)',
        ],
        'traps': [
            'Kentucky was part of Fincastle County VA (1772–1776), then Kentucky County VA (1777–1780), then Lincoln/Fayette/Jefferson VA (1780–1792) before statehood on 1 June 1792.',
            'Check 1852–1862 & 1874–1878 KY Vital Statistics for early birth/marriage/death certificates listing parents!',
        ],
        'cli_followups': [
            'uv run scripts/appalachian_southern_cli.py ia-southern-appalachia --query "Kentucky Land Grants" --scope colonial-state-series',
            'uv run scripts/appalachian_southern_cli.py burned-county-recovery --county Breathitt --state KY',
        ],
    },
    'federal-road-deep-south': {
        'title': 'The Federal Road (Milledgeville GA -> Creek Nation / AL -> Mobile & Mississippi)',
        'status': 'DOCUMENTED',
        'era': '1805–1840s',
        'geography': 'Fort Wilkinson / Milledgeville GA -> Fort Mitchell AL -> Montgomery -> Fort Stoddert / Mobile AL',
        'key_records': [
            'Georgia 1805–1832 Land Lottery Grants (GA Virtual Vault)',
            'BLM GLO Federal Land Patents & Alabama/Mississippi Tract Books (survive burned counties!)',
            'Passport Books of Georgia Governors (1785–1820 — required to cross Creek Indian Territory!)',
            '1816, 1820, 1855, 1866 Alabama & Mississippi Territorial/State Censuses',
        ],
        'traps': [
            'Travelers passing through Creek Territory (1805–1814) often needed Georgia Governor\'s Passports — an extraordinary surviving bridge naming home county in GA/SC/NC!',
            'Alabama (1819) & Mississippi (1817) are Federal Public Land states: never stop at a burned AL/MS courthouse without pulling BLM GLO land entry files.',
        ],
        'cli_followups': [
            'uv run scripts/appalachian_southern_cli.py burned-county-recovery --county Conecuh --state AL',
        ],
    },
    'natchez-trace': {
        'title': 'Natchez Trace (Nashville / Middle TN -> Natchez MS & Lower Mississippi)',
        'status': 'DOCUMENTED',
        'era': '1790s–1830s',
        'geography': 'Nashville (Davidson TN) -> Columbia/Hohenwald TN -> Colbert\'s Ferry (Muscle Shoals AL) -> Pontotoc/Jackson -> Port Gibson -> Natchez (Adams MS)',
        'key_records': [
            'Spanish Natchez District Records (1779–1798) & Mississippi Territorial Petitions / Censuses (1805, 1810, 1816)',
            'Davidson County TN (1783+ intact) & Adams County MS (1798+ intact!)',
            'Mississippi Superior Court of Chancery (Jackson, 1821–1857)',
        ],
        'traps': [
            'Flatboatmen floated down the Ohio/Mississippi to Natchez/New Orleans and walked north up the Trace back to TN/KY/OH; deaths or court suits along the Trace sit in Adams/Claiborne MS or Maury/Davidson TN.',
        ],
        'cli_followups': [
            'uv run scripts/appalachian_southern_cli.py burned-county-recovery --county Simpson --state MS',
        ],
    },
    'coal-camp-textile-mill': {
        'title': 'Appalachian Coal-Camp & Piedmont Textile-Mill Migrations (1880–1940)',
        'status': 'DOCUMENTED',
        'era': '1880–1940',
        'geography': 'Pocahontas/New River/Kanawha Coalfields (McDowell, Mercer, Logan, Mingo WV; Tazewell/Wise VA), Eastern KY (Harlan, Perry, Letcher, Pike), Piedmont Mill Belt (Gastonia, Kannapolis, Spartanburg, Greenville, Danville)',
        'key_records': [
            'Library of Congress Sanborn Fire Insurance Maps (`sanborn-southern` — coal tipples, company houses, segregated quarters, mill villages!)',
            'WV Culture Vital Research Records Project (FREE 1853–1970s images!)',
            '1900–1950 US Censuses, WWI/WWII Draft Registration Cards (exact coal-company employer!), & UMWA / Company Hospital / Payroll Records',
            'Company-town & mill-village newspapers + Railroad Retirement Board files (N&W, C&O, L&N)',
        ],
        'traps': [
            'Families hopped rapidly between coal camps (e.g., Wise VA -> McDowell WV -> Harlan KY) and mill villages within a single decade; check 1900/1910/1920/1930/1940 children\'s birthplaces and WWI/WWII Draft employer lines.',
        ],
        'cli_followups': [
            'uv run scripts/appalachian_southern_cli.py sanborn-southern --city Bluefield --state "West Virginia"',
            'uv run scripts/appalachian_southern_cli.py sanborn-southern --city Harlan --state Kentucky',
        ],
    },
    'west-virginia-free-vitals': {
        'title': 'West Virginia Culture Vital Research Records Project (Free 1853–1970s Online Images)',
        'status': 'DOCUMENTED',
        'era': '1853–1970s',
        'geography': 'All 55 West Virginia counties (formerly western Virginia until 20 June 1863)',
        'key_records': [
            'WV Division of Culture and History Vital Research Records (`archive.wvculture.org/vrr` — FREE digitized birth, marriage & death images!)',
            'Pre-1863 Virginia birth/death records (started statewide 1853 — survived in state/county copies for WV even when county courthouses burned!)',
            'Sims Index to Land Grants in West Virginia & 1782–1863 LVA Tax Lists',
        ],
        'traps': [
            'Before 20 June 1863, all WV counties were Virginia counties — search pre-1863 tax lists & chancery suits at Library of Virginia (LVA), not only WV archives.',
            'Even in burned WV counties (Logan 1872, Lincoln 1909, Boone 1865, Webster 1888), WV Culture holds state duplicate vital registers!',
        ],
        'cli_followups': [
            'uv run scripts/appalachian_southern_cli.py burned-county-recovery --county Logan --state WV',
        ],
    },
    'borderer-scots-irish-naming': {
        'title': 'Scots-Irish / Anglo-Scottish Borderer Naming Clusters & Appalachian Endogamy Traps',
        'status': 'DOCUMENTED',
        'era': '1717–1900s',
        'geography': 'Ulster Plantation -> Delaware Valley / PA -> Shenandoah Valley -> Blue Ridge / Cumberlands / Ozarks',
        'key_records': [
            'Scottish/Ulster Naming Pattern (1st son = paternal grandfather, 2nd son = maternal grandfather, 3rd son = father; 1st daughter = maternal grandmother, 2nd daughter = paternal grandmother)',
            'Presbyterian Session Minutes (Stone Church / Tinkling Spring Augusta VA; Timber Ridge Rockbridge; Buffalo/Sugar Creek NC) & Primitive/Regular Baptist Church Minutes',
            'Court Order Books & Estates distinguishing "Junior / Senior" (in Appalachian deeds, Sr./Jr. simply means ELDER/YOUNGER of the same name in the neighborhood — NOT necessarily father and son!)',
        ],
        'traps': [
            'HOLLOW / CREEK PEDIGREE COLLAPSE: Repeated intermarriage among 5–8 founding families in isolated hollows creates multiple shared autosomal cM paths (inflating apparent DNA relationship proximity by 1–2 generations!).',
            'SAME-NAME COUSIN TRAP: Four "John Caldwells" or "William Mullinses" in one valley distinguished ONLY by creek/branch location (e.g., "John Mullins of Holly Creek" vs. "John Mullins of Caney Fork") — track creek names in tax lists and deeds!',
            'ELDER/YOUNGER TRAP: Pre-1850 "Sr." and "Jr." in Southern deeds/tax lists denoted age rank in the community, not guaranteed paternity.',
        ],
        'cli_followups': [
            'uv run scripts/appalachian_southern_cli.py ia-southern-appalachia --query "Scotch-Irish" --scope chalkley-scots-irish',
        ],
    },
}


def cmd_route_corridor(args: argparse.Namespace) -> dict[str, Any]:
    """Route one of 7 Appalachian/Southern migration & archival corridors."""
    corridor = (args.corridor or '').strip().lower()
    if corridor not in CORRIDOR_ROUTES:
        raise ValueError(f'Unknown --corridor {args.corridor!r}')
    info = CORRIDOR_ROUTES[corridor]
    return {
        'corridor': corridor,
        'status': info['status'],
        'all_available_corridors': list(CORRIDOR_ROUTES.keys()),
        **info,
    }


# =============================================================================
# CLI Parser & Main
# =============================================================================


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        prog='appalachian_southern_cli.py',
        description=(
            'Stdlib-only CLI for Appalachian, Melungeon, Scots-Irish Borderer & Southern US Genealogy '
            '(4 live HTTP 200 APIs + 3 deterministic forensic/routing tools).'
        ),
    )
    sub = parser.add_subparsers(dest='command', required=True)

    # 1. nara-appalachia-south
    p1 = sub.add_parser(
        'nara-appalachia-south',
        help='Live NARA Catalog v3 (WAF-safe keywords) for Guion Miller Cherokee, Southern Claims Commission & pensions.',
    )
    p1.add_argument('--query', default='', help='Clean keyword query (e.g., "Guion Miller", "Southern Claims Commission", surname).')
    p1.add_argument('--naid', default=None, help='Exact NARA NAID lookup.')
    p1.add_argument('--scope', default='all', choices=list(NARA_SOUTH_SCOPES.keys()))
    p1.add_argument('--record-group', default=None, help='Optional NARA RG (e.g. 75, 217, 233, 56, 15, 105, 109).')
    p1.add_argument('--online-only', action='store_true')
    p1.add_argument('--raw', action='store_true')
    p1.add_argument('--limit', type=int, default=10)
    p1.add_argument('--page', type=int, default=1)
    p1.add_argument('--output', default=None)

    # 2. ia-southern-appalachia
    p2 = sub.add_parser(
        'ia-southern-appalachia',
        help='Live Internet Archive texts (Chalkley Chronicles, Draper Manuscripts, VA/NC Colonial, KY Land Grants).',
    )
    p2.add_argument('--query', default='', help='Search terms (optional if --scope is non-all).')
    p2.add_argument('--scope', default='all', choices=list(IA_SOUTH_SCOPES.keys()))
    p2.add_argument('--year-min', default=None)
    p2.add_argument('--year-max', default=None)
    p2.add_argument('--raw', action='store_true')
    p2.add_argument('--limit', type=int, default=10)
    p2.add_argument('--page', type=int, default=1)
    p2.add_argument('--output', default=None)

    # 3. sanborn-southern
    p3 = sub.add_parser(
        'sanborn-southern',
        help='Live Library of Congress Sanborn Fire Insurance Maps JSON API for Southern/Appalachian towns.',
    )
    p3.add_argument('--city', default='', help='City or coal/mill town name (e.g., Bluefield, Asheville, Harlan).')
    p3.add_argument('--state', default='', help='State name (e.g., "West Virginia", "North Carolina", Kentucky).')
    p3.add_argument('--year', type=int, default=None, help='Optional map year.')
    p3.add_argument('--query', default='', help='Free-text query.')
    p3.add_argument('--limit', type=int, default=10)
    p3.add_argument('--output', default=None)

    # 4. wikidata-appalachia-counties
    p4 = sub.add_parser(
        'wikidata-appalachia-counties',
        help='Live Wikidata MediaWiki API resolving Appalachian/Southern counties & communities + P625 coordinates.',
    )
    p4.add_argument('--query', required=True, help='County or community name (e.g., "Hancock County", "Fincastle County", "Bluefield").')
    p4.add_argument('--language', default='en')
    p4.add_argument('--limit', type=int, default=5)
    p4.add_argument('--output', default=None)

    # 5. burned-county-recovery
    p5 = sub.add_parser(
        'burned-county-recovery',
        help='Deterministic database of 67 major Southern Burned Counties (VA, NC, SC, GA, AL, MS, TN, KY, WV) & 10-layer stack.',
    )
    p5.add_argument('--county', default='', help='County name (e.g., Buckingham, Hancock, Breathitt, Orangeburg).')
    p5.add_argument('--state', default='', help='Two-letter state abbreviation (VA, NC, SC, GA, AL, MS, TN, KY, WV).')
    p5.add_argument('--list-all', action='store_true', help='List all cataloged burned counties (optionally filtered by --state).')
    p5.add_argument('--output', default=None)

    # 6. melungeon-firewall
    p6 = sub.add_parser(
        'melungeon-firewall',
        help='Deterministic evidence-first analyzer for Tri-Racial Isolate (Melungeon/Lumbee/Brass Ankles/Redbones) & "Cherokee Princess" claims.',
    )
    p6.add_argument('--surname', default='', help='Surname to check against 38+ documented colonial clusters (e.g., Goins, Sizemore, Chavis).')
    p6.add_argument('--claim', default='', help='Oral tradition or claim text to test (e.g., "Cherokee Princess grandmother", "Portuguese sailors").')
    p6.add_argument('--output', default=None)

    # 7. route-corridor
    p7 = sub.add_parser(
        'route-corridor',
        help='Deterministic router for 7 Southern/Appalachian migration & record corridors.',
    )
    p7.add_argument('--corridor', required=True, choices=list(CORRIDOR_ROUTES.keys()))
    p7.add_argument('--output', default=None)

    return parser


def main(argv: list[str] | None = None) -> int:
    parser = build_parser()
    args = parser.parse_args(argv)
    dispatch = {
        'nara-appalachia-south': cmd_nara_appalachia_south,
        'ia-southern-appalachia': cmd_ia_southern_appalachia,
        'sanborn-southern': cmd_sanborn_southern,
        'wikidata-appalachia-counties': cmd_wikidata_appalachia_counties,
        'burned-county-recovery': cmd_burned_county_recovery,
        'melungeon-firewall': cmd_melungeon_firewall,
        'route-corridor': cmd_route_corridor,
    }
    try:
        result = dispatch[args.command](args)
    except Exception as exc:
        print(f'Error ({args.command}): {exc}', file=sys.stderr)
        return 1
    write_output(result, getattr(args, 'output', None))
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
