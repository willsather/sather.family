#!/usr/bin/env python3
# Copyright 2026 Jacob Cuthbertson (@ItsCuthulhu)
# Licensed under the Apache License, Version 2.0 (see LICENSE and NOTICE).
#
# /// script
# requires-python = ">=3.10"
# dependencies = []
# ///
"""Stdlib-only CLI for Land, Probate & FAN-Club Archaeology in Genealogy.

Live verified HTTP 200 API subcommands:
  sanborn-maps     Query Library of Congress Sanborn Fire Insurance Maps (1867-1970) JSON API
  ia-directories   Query Internet Archive City Directories, Probate Indexes & County Plat Atlases
  geocode          Geocode historic street addresses & measure neighbor proximity via OSM Nominatim
  uk-gazette       Query The Gazette (London, Edinburgh, Belfast, 1665-present) statutory notices

Deterministic archival forensics & playbooks:
  plss-decode      Parse US PLSS legal land descriptions (acreage, section geometry, adjacency,
                   and NARA Homestead Final Certificate / County Tract Book follow-up files)
  fan-matrix       Operationalize Elizabeth Shown Mills's FAN Club & Same-Tenement Archaeology
                   (co-occurrence, multi-record persistence, and role-weighted kinship priority)
  probate-playbook Escalation playbooks for loose probate packets, chancery partition suits,
                   dower releases, tax-list death dating, burned counties & street renumberings

Stdlib-only, cross-process file-locked 1 req/s rate limit (/tmp/land_probate_ratelimit.lock),
UTF-8 JSON output. Never bypasses CAPTCHAs, paywalls, or logins.
"""

from __future__ import annotations

import argparse
import fcntl
import html as html_lib
import json
import math
import os
import re
import sys
import time
from collections import defaultdict
from urllib import error as urllib_error
from urllib import parse as urllib_parse
from urllib import request as urllib_request

LOCK_FILE = '/tmp/land_probate_ratelimit.lock'
MIN_INTERVAL = 1.0
USER_AGENT = (
    'LandProbateGenealogyCLI/1.0 '
    '(https://github.com/ItIsCuthNotCup/genealogy-agent-skills; genealogy-research)'
)


# ---------------------------------------------------------------------------
# HTTP Client with Cross-Process fcntl 1 req/s Rate Limiting
# ---------------------------------------------------------------------------


class RateLimitError(Exception):
    """Raised when an upstream server returns HTTP 429 after retries."""


def rate_limited_get_json(
    url: str,
    headers: dict[str, str] | None = None,
    timeout: int = 35,
    retries: int = 3,
) -> dict | list:
    """Perform an HTTP GET with cross-process fcntl 1 req/s locking and backoff."""
    req_headers = {
        'User-Agent': USER_AGENT,
        'Accept': 'application/json',
    }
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
                payload = resp.read().decode('utf-8', errors='replace')
                return json.loads(payload)
        except urllib_error.HTTPError as e:
            if e.code in (429, 500, 502, 503, 504) and attempt < retries - 1:
                time.sleep(2 ** (attempt + 1))
                continue
            body = ''
            try:
                body = e.read().decode('utf-8', errors='replace')[:800]
            except OSError:
                body = str(e.reason)
            if e.code == 429:
                raise RateLimitError(f'HTTP 429 for {url}: {body}') from e
            raise RuntimeError(f'HTTP {e.code} for {url}: {body}') from e
        except (urllib_error.URLError, TimeoutError, OSError) as e:
            if attempt == retries - 1:
                raise RuntimeError(f'Connection error for {url}: {e}') from e
            time.sleep(2 ** (attempt + 1))

    raise RuntimeError(f'Exhausted retries for {url}')


def strip_html(text: str | None) -> str:
    if not text:
        return ''
    cleaned = re.sub(r'<style[^>]*>.*?</style>', ' ', text, flags=re.S | re.I)
    cleaned = re.sub(r'<script[^>]*>.*?</script>', ' ', cleaned, flags=re.S | re.I)
    cleaned = re.sub(r'<[^>]+>', ' ', cleaned)
    return re.sub(r'\s+', ' ', html_lib.unescape(cleaned)).strip()


# ---------------------------------------------------------------------------
# 1. Live HTTP 200: Library of Congress Sanborn Fire Insurance Maps API
# ---------------------------------------------------------------------------


def cmd_sanborn_maps(args: argparse.Namespace) -> dict:
    parts = [p.strip() for p in (args.city, args.state, args.query) if p and p.strip()]
    if args.year:
        parts.append(str(args.year))
    if not parts:
        raise ValueError('Provide at least one of --city, --state, --year, or --query for sanborn-maps')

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
            'description': ' '.join(item.get('description') or [])[:320] if isinstance(item.get('description'), list) else str(item.get('description') or '')[:320],
        })

    pagination = raw.get('pagination') or {}
    return {
        'archive': 'Library of Congress — Sanborn Fire Insurance Maps (1867–1970)',
        'status': 'VERIFIED (HTTP 200 JSON API)',
        'query_url': url,
        'query': q,
        'total_found': pagination.get('total', len(results)),
        'returned': len(results),
        'results': results,
        'archaeology_guidance': [
            'Sheet 1 of each multi-sheet Sanborn volume is the Key/Index Map showing street names, ward boundaries, and sheet numbers.',
            'Compare overlapping years (e.g., 1895 vs. 1916 vs. 1922) to catch street renumberings and renamed alleys.',
            'Inspect lot markings: D (dwelling), S (store), T (tenement), F (flats), brick (pink/red) vs. frame (yellow) construction, and adjacent factories/churches where boarders worked or worshipped.',
        ],
    }


# ---------------------------------------------------------------------------
# 2. Live HTTP 200: Internet Archive City Directories, Probate & Plat Atlases
# ---------------------------------------------------------------------------


def cmd_ia_directories(args: argparse.Namespace) -> dict:
    kind_clauses = {
        'directory': '(title:"city directory" OR title:"directory" OR subject:"Directories")',
        'probate': '(title:"probate" OR title:"wills" OR title:"orphans court" OR title:"surrogate" OR subject:"Probate")',
        'atlas': '(title:"plat book" OR title:"county atlas" OR title:"land ownership" OR title:"atlas of" OR subject:"Real property")',
        'all': '(title:"city directory" OR title:"directory" OR title:"probate" OR title:"wills" OR title:"plat book" OR title:"county atlas" OR subject:"Directories" OR subject:"Probate")',
    }
    clauses = [kind_clauses[args.kind], 'mediatype:texts']
    if args.place.strip():
        p = args.place.strip().replace('"', '')
        clauses.append(f'("{p}")')
    if args.query.strip():
        q_clean = args.query.strip().replace('"', '')
        clauses.append(f'({q_clean})')
    if args.year_from or args.year_to:
        y0 = args.year_from if args.year_from else 1600
        y1 = args.year_to if args.year_to else 2000
        clauses.append(f'year:[{y0} TO {y1}]')

    lucene_q = ' AND '.join(clauses)
    limit = min(max(args.limit, 1), 100)
    params = {
        'q': lucene_q,
        'fl[]': ['identifier', 'title', 'year', 'date', 'creator', 'mediatype', 'collection', 'subject'],
        'rows': str(limit),
        'page': '1',
        'output': 'json',
    }
    url = 'https://archive.org/advancedsearch.php?' + urllib_parse.urlencode(params, doseq=True)
    raw = rate_limited_get_json(url, timeout=25)
    if not isinstance(raw, dict):
        raise RuntimeError('Unexpected non-object JSON from Internet Archive')

    resp = raw.get('response') or {}
    items = []
    for doc in (resp.get('docs') or [])[:limit]:
        ident = doc.get('identifier', '')
        creator = doc.get('creator')
        if isinstance(creator, list):
            creator = '; '.join(str(c) for c in creator[:3])
        items.append({
            'identifier': ident,
            'title': doc.get('title'),
            'year': doc.get('year') or doc.get('date'),
            'creator': creator or '',
            'collection': (doc.get('collection') or [])[:5] if isinstance(doc.get('collection'), list) else doc.get('collection'),
            'url': f'https://archive.org/details/{ident}' if ident else '',
        })

    return {
        'archive': 'Internet Archive — City Directories, Probate Indexes & County Plat Atlases',
        'status': 'VERIFIED (HTTP 200 JSON API)',
        'query_url': url,
        'kind': args.kind,
        'lucene_query': lucene_q,
        'total_found': resp.get('numFound', len(items)),
        'returned': len(items),
        'items': items,
        'workflow_tip': (
            'advancedsearch.php locates digitized directory/probate/atlas volumes. '
            'To search inside OCR page text for a street number or surname, open the item URL '
            'or use open-archives-and-books ia-fulltext / ia-address (service_backend=fts).'
        ),
    }


# ---------------------------------------------------------------------------
# 3. Live HTTP 200: OpenStreetMap Nominatim Geocoder & Proximity Check
# ---------------------------------------------------------------------------


def _haversine_meters(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    r = 6371000.0
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    dphi = math.radians(lat2 - lat1)
    dlam = math.radians(lon2 - lon1)
    a = math.sin(dphi / 2.0) ** 2 + math.cos(phi1) * math.cos(phi2) * math.sin(dlam / 2.0) ** 2
    return 2.0 * r * math.atan2(math.sqrt(a), math.sqrt(1.0 - a))


def _nominatim_lookup(query: str, countrycodes: str, limit: int) -> tuple[str, list[dict]]:
    params: dict[str, str] = {
        'format': 'json',
        'q': query.strip(),
        'addressdetails': '1',
        'limit': str(limit),
    }
    if countrycodes.strip():
        params['countrycodes'] = countrycodes.strip().lower()
    url = 'https://nominatim.openstreetmap.org/search?' + urllib_parse.urlencode(params)
    raw = rate_limited_get_json(url, timeout=25)
    if not isinstance(raw, list):
        raise RuntimeError('Unexpected non-list JSON from Nominatim')

    hits = []
    for item in raw[:limit]:
        addr = item.get('address') or {}
        hits.append({
            'display_name': item.get('display_name'),
            'lat': float(item['lat']) if item.get('lat') is not None else None,
            'lon': float(item['lon']) if item.get('lon') is not None else None,
            'osm_type': item.get('osm_type'),
            'osm_id': item.get('osm_id'),
            'addresstype': item.get('addresstype') or item.get('type'),
            'boundingbox': item.get('boundingbox'),
            'address': {
                'house_number': addr.get('house_number', ''),
                'road': addr.get('road', ''),
                'neighbourhood': addr.get('neighbourhood', '') or addr.get('suburb', ''),
                'city': addr.get('city', '') or addr.get('town', '') or addr.get('village', ''),
                'county': addr.get('county', ''),
                'state': addr.get('state', ''),
                'postcode': addr.get('postcode', ''),
                'country_code': addr.get('country_code', ''),
            },
        })
    return url, hits


def cmd_geocode(args: argparse.Namespace) -> dict:
    limit = min(max(args.limit, 1), 10)
    url1, hits1 = _nominatim_lookup(args.query, args.countrycodes, limit)

    out: dict = {
        'archive': 'OpenStreetMap Nominatim — Historic Address & Neighborhood Geocoder',
        'status': 'VERIFIED (HTTP 200 JSON API)',
        'query_url': url1,
        'query': args.query,
        'returned': len(hits1),
        'results': hits1,
        'street_renumbering_warning': (
            'Modern coordinates reflect current street numbering. For pre-1858 Philadelphia, '
            'pre-1909 Chicago, or pre-1898 NYC/Brooklyn records, verify old vs. new house numbers '
            'using Sanborn Fire Insurance Maps and municipal renumbering tables before plotting.'
        ),
    }

    if args.compare and args.compare.strip():
        url2, hits2 = _nominatim_lookup(args.compare, args.countrycodes, 1)
        comparison: dict = {
            'compare_query': args.compare,
            'compare_query_url': url2,
            'compare_hit': hits2[0] if hits2 else None,
        }
        if hits1 and hits2 and hits1[0]['lat'] is not None and hits2[0]['lat'] is not None:
            m = _haversine_meters(
                hits1[0]['lat'], hits1[0]['lon'],
                hits2[0]['lat'], hits2[0]['lon'],
            )
            feet = m * 3.28084
            miles = m / 1609.344
            road1 = (hits1[0]['address'].get('road') or '').lower()
            road2 = (hits2[0]['address'].get('road') or '').lower()
            same_street = bool(road1 and road1 == road2)
            if m <= 35:
                band = 'same-building / immediate next-door tenement'
            elif m <= 160:
                band = 'same city block (~1 block or less)'
            elif m <= 500:
                band = 'walking-distance parish/neighborhood cluster (<= 500 m)'
            else:
                band = 'distinct neighborhood / wider district'
            comparison['proximity'] = {
                'distance_meters': round(m, 1),
                'distance_feet': round(feet, 1),
                'distance_miles': round(miles, 3),
                'estimated_urban_blocks': round(m / 120.0, 2),
                'same_street': same_street,
                'archaeology_band': band,
            }
        else:
            comparison['proximity'] = None
        out['comparison'] = comparison

    return out


# ---------------------------------------------------------------------------
# 4. Live HTTP 200: The Gazette (London, Edinburgh, Belfast) Estate Notices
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
        raise ValueError(f'Invalid edition {args.edition!r}')

    q = args.query.strip()
    if args.deceased_estates and 'deceased' not in q.lower() and 'executor' not in q.lower():
        q = f'{q} deceased'

    limit = min(max(args.limit, 1), 100)
    params: dict[str, str] = {
        'text': q,
        'results-page-size': str(limit),
        'results-page': '1',
    }
    if ed_map[ed]:
        params['edition'] = ed_map[ed]
    if args.start_year:
        params['start-publish-date'] = f'{args.start_year:04d}-01-01'
    if args.end_year:
        params['end-publish-date'] = f'{args.end_year:04d}-12-31'

    url = 'https://www.thegazette.co.uk/all-notices/notice/data.json?' + urllib_parse.urlencode(params)
    raw = rate_limited_get_json(url, timeout=25)
    if not isinstance(raw, dict):
        raise RuntimeError('Unexpected non-object JSON from The Gazette')

    entries = raw.get('entry') or []
    if isinstance(entries, dict):
        entries = [entries]

    records = []
    for e in entries[:limit]:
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
            'pdf_url': pdf_url,
            'snippet': strip_html(e.get('content'))[:450],
        })

    return {
        'archive': 'The Gazette (Official London, Edinburgh & Belfast Gazettes, 1665–present)',
        'status': 'VERIFIED (HTTP 200 JSON API)',
        'query_url': url,
        'query': q,
        'edition': args.edition,
        'total_found': int(raw.get('f:total', len(records)) or len(records)),
        'returned': len(records),
        'records': records,
    }


# ---------------------------------------------------------------------------
# 5. Deterministic: plss-decode (US Public Land Survey System)
# ---------------------------------------------------------------------------

MERIDIAN_INDEX: dict[str, str] = {
    '1st': 'First Principal Meridian (Ohio / Indiana)',
    '2nd': 'Second Principal Meridian (Indiana / Illinois)',
    '3rd': 'Third Principal Meridian (Illinois)',
    '4th': 'Fourth Principal Meridian (Illinois / Wisconsin / Minnesota)',
    '5th': 'Fifth Principal Meridian (AR, MO, IA, MN, ND, SD)',
    '6th': 'Sixth Principal Meridian (KS, NE, WY, CO, SD)',
    'michigan': 'Michigan Meridian (Michigan / Ohio)',
    'indian': 'Indian Meridian (Oklahoma)',
    'salt lake': 'Salt Lake Meridian (Utah)',
    'mount diablo': 'Mount Diablo Meridian (California / Nevada)',
    'san bernardino': 'San Bernardino Meridian (Southern California)',
    'humboldt': 'Humboldt Meridian (Northern California)',
    'willamette': 'Willamette Meridian (Oregon / Washington)',
    'boise': 'Boise Meridian (Idaho)',
    'new mexico': 'New Mexico Principal Meridian (NM / CO)',
    'gila': 'Gila and Salt River Meridian (Arizona)',
    'louisiana': 'Louisiana Meridian (Louisiana)',
    'st. helena': 'St. Helena Meridian (Louisiana)',
    'st helena': 'St. Helena Meridian (Louisiana)',
    'washington': 'Washington Meridian (Mississippi)',
    'choctaw': 'Choctaw Meridian (Mississippi)',
    'chickasaw': 'Chickasaw Meridian (Mississippi)',
    'huntsville': 'Huntsville Meridian (Alabama)',
    'st. stephens': 'St. Stephens Meridian (Alabama / Mississippi)',
    'st stephens': 'St. Stephens Meridian (Alabama / Mississippi)',
    'tallahassee': 'Tallahassee Meridian (Florida)',
    'black hills': 'Black Hills Meridian (South Dakota)',
    'montana': 'Principal Meridian Montana (Montana)',
    'cimarron': 'Cimarron Meridian (Oklahoma Panhandle)',
    'ute': 'Ute Meridian (Colorado)',
    'uintah': 'Uintah Special Meridian (Utah)',
    'wind river': 'Wind River Meridian (Wyoming)',
    'fairbanks': 'Fairbanks Meridian (Alaska)',
    'seward': 'Seward Meridian (Alaska)',
    'copper river': 'Copper River Meridian (Alaska)',
}


def _section_grid_pos(sec: int) -> tuple[int, int]:
    """Return (col_west_to_east, row_south_to_north) in 0..5 for PLSS section 1..36."""
    if not 1 <= sec <= 36:
        raise ValueError(f'PLSS section must be 1..36, got {sec}')
    row_from_north = (sec - 1) // 6  # 0 is top row (1..6), 5 is bottom row (31..36)
    offset = (sec - 1) % 6
    if row_from_north % 2 == 0:
        # Even rows from north (1..6, 13..18, 25..30) run East -> West
        col = 5 - offset
    else:
        # Odd rows from north (7..12, 19..24, 31..36) run West -> East
        col = offset
    row_from_south = 5 - row_from_north
    return col, row_from_south


def _parse_plss(description: str) -> dict:
    raw = description.strip()
    if not raw:
        raise ValueError('Empty PLSS description')

    norm = raw.replace('¼', '1/4').replace('½', '1/2')
    norm = re.sub(r'\bof\b', ' ', norm, flags=re.I)
    norm = re.sub(r'[,;]+', ' ', norm)

    # Extract Section
    sec_match = re.search(r'\b(?:sec(?:tion)?\.?|s\.?)\s*(\d{1,2})\b', norm, flags=re.I)
    section: int | None = int(sec_match.group(1)) if sec_match else None
    if section is not None and not (1 <= section <= 36):
        raise ValueError(f'Invalid PLSS section {section} in {raw!r} (expected 1..36)')

    # Extract Township (e.g. T12N, T. 12 N., Twp 4S)
    twp_match = re.search(r'\b(?:twp\.?|t\.?)\s*(\d{1,3})\s*([ns])\.?\b', norm, flags=re.I)
    twp_num: int | None = int(twp_match.group(1)) if twp_match else None
    twp_dir: str | None = twp_match.group(2).upper() if twp_match else None

    # Extract Range (e.g. R4E, R. 4 E., Rng 8W)
    rng_match = re.search(r'\b(?:rng\.?|r\.?)\s*(\d{1,3})\s*([ew])\.?\b', norm, flags=re.I)
    rng_num: int | None = int(rng_match.group(1)) if rng_match else None
    rng_dir: str | None = rng_match.group(2).upper() if rng_match else None

    # Extract Meridian
    meridian_label = ''
    low = norm.lower()
    for key, full_name in MERIDIAN_INDEX.items():
        if re.search(rf'\b{re.escape(key)}\b', low):
            meridian_label = full_name
            break
    if not meridian_label:
        m_fallback = re.search(r'\b(\d+(?:st|nd|rd|th)|[A-Za-z. ]+?)\s*(?:P\.?\s*M\.?|Principal\s+Meridian)\b', norm, flags=re.I)
        if m_fallback:
            meridian_label = m_fallback.group(0).strip()

    # Extract aliquot tokens BEFORE section/township/range (or anywhere in prefix)
    prefix_end = len(norm)
    for m in (sec_match, twp_match, rng_match):
        if m and m.start() < prefix_end:
            prefix_end = m.start()
    aliquot_zone = norm[:prefix_end] if prefix_end > 0 else ''

    # Normalize dots inside directions like N.W. 1/4 -> NW 1/4
    aliquot_clean = re.sub(r'\b([ns])\.?\s*([ew])\.?', lambda m: (m.group(1) + m.group(2)).upper(), aliquot_zone, flags=re.I)
    token_re = re.compile(r'\b(NE|NW|SE|SW|N|S|E|W)\s*(1/4|1/2)\b', flags=re.I)
    tokens: list[tuple[str, str]] = []
    for m in token_re.finditer(aliquot_clean):
        d = m.group(1).upper()
        frac = m.group(2)
        if frac == '1/4' and d not in ('NE', 'NW', 'SE', 'SW'):
            raise ValueError(f'Invalid quarter-section token {m.group(0)!r} in {raw!r}')
        if frac == '1/2' and d not in ('N', 'S', 'E', 'W'):
            raise ValueError(f'Invalid half-section token {m.group(0)!r} in {raw!r}')
        tokens.append((d, frac))

    # Apply aliquots right-to-left (outermost -> innermost) inside [0, 1] x [0, 1]
    x0, x1 = 0.0, 1.0
    y0, y1 = 0.0, 1.0
    acreage = 640.0
    applied_steps = []
    for d, frac in reversed(tokens):
        xm = (x0 + x1) / 2.0
        ym = (y0 + y1) / 2.0
        if frac == '1/2':
            acreage /= 2.0
            if d == 'N':
                y0 = ym
            elif d == 'S':
                y1 = ym
            elif d == 'E':
                x0 = xm
            elif d == 'W':
                x1 = xm
        else:  # 1/4
            acreage /= 4.0
            if 'N' in d:
                y0 = ym
            else:
                y1 = ym
            if 'E' in d:
                x0 = xm
            else:
                x1 = xm
        applied_steps.append({
            'part': f'{d}{frac}',
            'acreage_after': acreage,
            'section_box': [round(x0, 6), round(x1, 6), round(y0, 6), round(y1, 6)],
        })

    # Township-grid and survey-wide coordinates (in miles from meridian/baseline origin)
    sec_col = sec_row = None
    twp_box = None
    survey_box = None
    fractional_tier_warning = None

    if section is not None:
        sec_col, sec_row = _section_grid_pos(section)
        tx0 = sec_col + x0
        tx1 = sec_col + x1
        ty0 = sec_row + y0
        ty1 = sec_row + y1
        twp_box = [round(tx0, 6), round(tx1, 6), round(ty0, 6), round(ty1, 6)]

        if section in {1, 2, 3, 4, 5, 6, 7, 18, 19, 30, 31}:
            fractional_tier_warning = (
                f'Section {section} lies on the North or West closing tier of a PLSS township. '
                'Northernmost/westernmost subdivisions are often patented as numbered Government Lots '
                'whose acreage can deviate slightly from exact 40/80/160-acre aliquots.'
            )

        if twp_num is not None and twp_dir and rng_num is not None and rng_dir:
            twp_idx = (twp_num - 1) if twp_dir == 'N' else -twp_num
            rng_idx = (rng_num - 1) if rng_dir == 'E' else -rng_num
            sx0 = rng_idx * 6.0 + tx0
            sx1 = rng_idx * 6.0 + tx1
            sy0 = twp_idx * 6.0 + ty0
            sy1 = twp_idx * 6.0 + ty1
            survey_box = [round(sx0, 6), round(sx1, 6), round(sy0, 6), round(sy1, 6)]

    width_miles = round(x1 - x0, 6)
    height_miles = round(y1 - y0, 6)

    return {
        'raw_description': raw,
        'aliquot_parts_inner_to_outer': [f'{d}{f}' for d, f in tokens],
        'aliquot_steps_outer_to_inner': applied_steps,
        'section': section,
        'section_grid_col_row': [sec_col, sec_row] if sec_col is not None else None,
        'township': f'T{twp_num}{twp_dir}' if twp_num is not None else None,
        'range': f'R{rng_num}{rng_dir}' if rng_num is not None else None,
        'meridian': meridian_label or 'Unspecified Principal Meridian',
        'acreage': int(acreage) if acreage.is_integer() else round(acreage, 4),
        'section_box_x0_x1_y0_y1': [round(x0, 6), round(x1, 6), round(y0, 6), round(y1, 6)],
        'township_box_miles': twp_box,
        'survey_box_miles': survey_box,
        'dimensions': {
            'width_miles': width_miles,
            'height_miles': height_miles,
            'width_feet': round(width_miles * 5280.0, 1),
            'height_feet': round(height_miles * 5280.0, 1),
            'width_chains': round(width_miles * 80.0, 2),
            'height_chains': round(height_miles * 80.0, 2),
        },
        'fractional_tier_warning': fractional_tier_warning,
    }


def _check_box_adjacency(b1: list[float], b2: list[float], eps: float = 1e-6) -> dict:
    ax0, ax1, ay0, ay1 = b1
    bx0, bx1, by0, by1 = b2
    ix = min(ax1, bx1) - max(ax0, bx0)
    iy = min(ay1, by1) - max(ay0, by0)

    if ix > eps and iy > eps:
        relation = 'overlapping_or_same_tract'
        shared_edge_miles = 0.0
        min_gap_miles = 0.0
    elif (abs(ax1 - bx0) <= eps or abs(bx1 - ax0) <= eps) and iy > eps:
        relation = 'directly_adjoining_east_west'
        shared_edge_miles = round(iy, 6)
        min_gap_miles = 0.0
    elif (abs(ay1 - by0) <= eps or abs(by1 - ay0) <= eps) and ix > eps:
        relation = 'directly_adjoining_north_south'
        shared_edge_miles = round(ix, 6)
        min_gap_miles = 0.0
    elif (abs(ax1 - bx0) <= eps or abs(bx1 - ax0) <= eps) and (abs(ay1 - by0) <= eps or abs(by1 - ay0) <= eps):
        relation = 'corner_touching_diagonal'
        shared_edge_miles = 0.0
        min_gap_miles = 0.0
    else:
        dx = max(0.0, max(ax0, bx0) - min(ax1, bx1))
        dy = max(0.0, max(ay0, by0) - min(ay1, by1))
        min_gap_miles = round(math.hypot(dx, dy), 6)
        relation = 'nearby_non_adjoining' if min_gap_miles <= 2.0 else 'separate_tracts'
        shared_edge_miles = 0.0

    return {
        'relation': relation,
        'adjoining': relation in ('overlapping_or_same_tract', 'directly_adjoining_east_west', 'directly_adjoining_north_south'),
        'shared_border_miles': shared_edge_miles,
        'shared_border_feet': round(shared_edge_miles * 5280.0, 1),
        'minimum_gap_miles': min_gap_miles,
    }


def cmd_plss_decode(args: argparse.Namespace) -> dict:
    primary = _parse_plss(args.description)
    out: dict = {
        'tool': 'US Public Land Survey System (PLSS) Decoder & Adjacency Engine',
        'coordinate_convention': {
            'section_x': '0.0 (West line) -> 1.0 (East line), 1 mile',
            'section_y': '0.0 (South line) -> 1.0 (North line), 1 mile',
            'section_area_acres': 640,
        },
        'parcel': primary,
        'follow_up_primary_files': [
            {
                'record_class': 'NARA Land Entry Case Files (Record Group 49) — Homestead Final Certificate / Cash Entry / Pre-emption Files',
                'status': 'PRIMARY_TARGET',
                'what_it_proves': (
                    'Original homesteader application, citizenship/naturalization proof, exact birth date/place '
                    'or family size, date of settlement, crop/cabin inventory, AND sworn affidavits of 2–4 witness '
                    'neighbors (prime FAN-club & potential brother-in-law evidence!).'
                ),
            },
            {
                'record_class': 'BLM General Land Office (GLO) Patent Images & Tract Books (glorecords.blm.gov)',
                'status': 'DOCUMENTED (ASP.NET/WebForms portal — inspect in browser; Tract Books capture canceled/relinquished claims)',
                'what_it_proves': (
                    'Patent date, land office, certificate number, survey plat, and Tract Books showing earlier '
                    'canceled homesteads or contiguous filings on the same section.'
                ),
            },
            {
                'record_class': 'County Recorder Tract Books & Grantor/Grantee Deed Indexes',
                'status': 'PRIMARY_TARGET (also check FamilySearch Full-Text Search)',
                'what_it_proves': (
                    'Subsequent $1/love-and-affection deeds to children, mortgages, dower releases naming the wife, '
                    'and heirship deeds after death.'
                ),
            },
            {
                'record_class': 'County Plat Books & Land Ownership Atlases (1860s–1920s)',
                'status': 'VERIFIED_DISCOVERY via `ia-directories --kind atlas`',
                'what_it_proves': (
                    'Visual map of every neighboring landowner across the entire township, revealing in-laws '
                    'and chain-migration townsmen farming adjoining forties.'
                ),
            },
        ],
    }

    if args.compare and args.compare.strip():
        secondary = _parse_plss(args.compare)
        comp: dict = {'compare_parcel': secondary}
        m1 = primary['meridian']
        m2 = secondary['meridian']
        meridian_conflict = (
            m1 != 'Unspecified Principal Meridian'
            and m2 != 'Unspecified Principal Meridian'
            and m1 != m2
        )
        if meridian_conflict:
            comp['adjacency'] = {
                'relation': 'different_principal_meridians',
                'adjoining': False,
                'note': f'{m1} vs {m2} — different survey systems cannot be compared geometrically.',
            }
        elif primary['survey_box_miles'] and secondary['survey_box_miles']:
            adj = _check_box_adjacency(primary['survey_box_miles'], secondary['survey_box_miles'])
            adj['comparison_basis'] = 'survey_box_miles (township + range + boustrophedon section grid)'
            comp['adjacency'] = adj
        elif primary['township_box_miles'] and secondary['township_box_miles'] and primary['township'] == secondary['township'] and primary['range'] == secondary['range']:
            adj = _check_box_adjacency(primary['township_box_miles'], secondary['township_box_miles'])
            adj['comparison_basis'] = 'township_box_miles (same township/range)'
            comp['adjacency'] = adj
        elif primary['section'] == secondary['section'] and primary['township'] == secondary['township'] and primary['range'] == secondary['range']:
            adj = _check_box_adjacency(primary['section_box_x0_x1_y0_y1'], secondary['section_box_x0_x1_y0_y1'])
            adj['comparison_basis'] = 'section_box_x0_x1_y0_y1 (same section)'
            comp['adjacency'] = adj
        else:
            comp['adjacency'] = {
                'relation': 'insufficient_township_range_metadata',
                'adjoining': False,
                'note': 'Provide Section, Township (e.g. T12N), and Range (e.g. R4E) on both tracts to test cross-section adjacency.',
            }
        out['comparison'] = comp

    return out


# ---------------------------------------------------------------------------
# 6. Deterministic: fan-matrix (FAN Club & Same-Tenement Archaeology)
# ---------------------------------------------------------------------------

ROLE_WEIGHTS: dict[str, tuple[str, float]] = {
    'bondsman': ('bondsman', 4.0),
    'surety': ('bondsman', 4.0),
    'sponsor': ('sponsor', 4.0),
    'godparent': ('sponsor', 4.0),
    'godfather': ('sponsor', 4.0),
    'godmother': ('sponsor', 4.0),
    'compare': ('sponsor', 4.0),
    'executor': ('executor', 4.0),
    'executrix': ('executor', 4.0),
    'administrator': ('executor', 4.0),
    'administratrix': ('executor', 4.0),
    'guardian': ('executor', 4.0),
    'informant': ('informant', 3.5),
    'witness': ('witness', 3.0),
    'grantor': ('grantor', 3.0),
    'grantee': ('grantee', 3.0),
    'heir': ('heir', 3.0),
    'co-heir': ('heir', 3.0),
    'boarder': ('boarder', 2.8),
    'lodger': ('boarder', 2.8),
    'roomer': ('boarder', 2.8),
    'neighbor': ('neighbor', 2.2),
    'same_tenement': ('neighbor', 2.2),
    'same_block': ('neighbor', 2.2),
    'adjoining_tract': ('neighbor', 2.2),
    'subject': ('subject', 1.0),
    'target': ('subject', 1.0),
    'principal': ('subject', 1.0),
    'head': ('subject', 1.0),
    'spouse': ('spouse', 2.5),
}


def _normalize_name(name: str) -> str:
    return re.sub(r'\s+', ' ', (name or '').strip())


def _extract_surname(name: str) -> str:
    tokens = [t.strip('.,;:') for t in _normalize_name(name).split() if t.strip('.,;:')]
    return tokens[-1].lower() if tokens else ''


def _classify_event(event: str) -> str:
    ev = (event or '').lower()
    if any(k in ev for k in ('census', 'schedule', 'population')):
        return 'census'
    if any(k in ev for k in ('baptis', 'christen', 'godparent')):
        return 'baptism'
    if any(k in ev for k in ('marriag', 'wedding', 'banns')):
        return 'marriage'
    if any(k in ev for k in ('probate', 'will', 'estate', 'orphans', 'surrogate', 'chancery', 'administ', 'guard')):
        return 'probate'
    if any(k in ev for k in ('deed', 'patent', 'homestead', 'land', 'mortgage', 'tract', 'plat', 'lease')):
        return 'land_deed'
    if any(k in ev for k in ('naturaliz', 'citizenship', 'petition', 'declaration of intention')):
        return 'naturalization'
    if any(k in ev for k in ('manifest', 'passenger', 'ship', 'arrival')):
        return 'manifest'
    if any(k in ev for k in ('directory', 'city dir')):
        return 'directory'
    if any(k in ev for k in ('death', 'burial', 'cemetery', 'obituary')):
        return 'death_burial'
    if any(k in ev for k in ('tax', 'assessment', 'poll')):
        return 'tax'
    return re.sub(r'[^a-z0-9]+', '_', ev).strip('_') or 'other'


def _extract_year(date_str: str) -> int | None:
    m = re.search(r'\b(1[5-9]\d{2}|20[0-2]\d)\b', str(date_str or ''))
    return int(m.group(1)) if m else None


def _normalize_place(place: str) -> str:
    s = re.sub(r'\s+', ' ', (place or '').strip().lower())
    s = re.sub(r'\b(street|st\.?)\b', 'st', s)
    s = re.sub(r'\b(avenue|ave\.?)\b', 'ave', s)
    s = re.sub(r'\b(road|rd\.?)\b', 'rd', s)
    s = re.sub(r'[.,]+', '', s)
    return re.sub(r'\s+', ' ', s).strip()


def cmd_fan_matrix(args: argparse.Namespace) -> dict:
    in_path = os.path.abspath(args.input)
    if not os.path.exists(in_path):
        raise FileNotFoundError(f'Input JSON not found: {args.input}')

    with open(in_path, 'r', encoding='utf-8') as f:
        payload = json.load(f)

    if isinstance(payload, list):
        records = payload
        json_target = ''
    elif isinstance(payload, dict):
        records = payload.get('records') or []
        json_target = str(payload.get('target') or '').strip()
    else:
        raise ValueError('Input JSON must be a list of records or {"target": "...", "records": [...]}')

    if not records:
        raise ValueError('Input JSON contains zero records')

    # Determine focal target person
    target_name = _normalize_name(args.target or json_target)
    if not target_name:
        freq: dict[str, int] = defaultdict(int)
        for rec in records:
            for p in rec.get('people') or []:
                pname = _normalize_name(p.get('name', '') if isinstance(p, dict) else str(p))
                if pname:
                    freq[pname] += 1
        if not freq:
            raise ValueError('No people found in input records')
        target_name = max(freq.items(), key=lambda kv: kv[1])[0]

    target_key = target_name.lower()
    target_surname = _extract_surname(target_name)

    associates: dict[str, dict] = {}
    place_clusters: dict[str, dict] = {}
    surname_clusters: dict[str, dict] = {}
    target_record_count = 0

    for idx, rec in enumerate(records):
        event = str(rec.get('event') or f'Record {idx + 1}').strip()
        date_str = str(rec.get('date') or '').strip()
        place = str(rec.get('place') or '').strip()
        year = _extract_year(date_str)
        ev_class = _classify_event(event)
        norm_place = _normalize_place(place)

        raw_people = rec.get('people') or []
        parsed_people = []
        has_target = False
        for p in raw_people:
            if isinstance(p, dict):
                pname = _normalize_name(p.get('name', ''))
                prole_raw = str(p.get('role', 'associate')).strip().lower()
                pnotes = str(p.get('notes', '')).strip()
            else:
                pname = _normalize_name(str(p))
                prole_raw = 'associate'
                pnotes = ''
            if not pname:
                continue
            canon_role, weight = ROLE_WEIGHTS.get(prole_raw, (prole_raw or 'associate', 2.0))
            if pname.lower() == target_key:
                has_target = True
            parsed_people.append({
                'name': pname,
                'key': pname.lower(),
                'role': canon_role,
                'raw_role': prole_raw,
                'weight': weight,
                'notes': pnotes,
            })

        if has_target:
            target_record_count += 1

        # Track place / tenement / block clusters across all records
        if norm_place:
            pc = place_clusters.setdefault(norm_place, {
                'place': place,
                'normalized_place': norm_place,
                'record_count': 0,
                'years': set(),
                'events': [],
                'residents_and_associates': defaultdict(set),
            })
            pc['record_count'] += 1
            if year:
                pc['years'].add(year)
            pc['events'].append({'event': event, 'date': date_str})
            for pp in parsed_people:
                pc['residents_and_associates'][pp['name']].add(pp['role'])

        # If target appears in record (or no explicit target filtering needed when single-cluster)
        # Count every co-occurring person in records where target appears (or all non-target if target present).
        if not has_target:
            continue

        seen_in_this_record: dict[str, dict] = {}
        for pp in parsed_people:
            if pp['key'] == target_key:
                continue
            prev = seen_in_this_record.get(pp['key'])
            if prev is None or pp['weight'] > prev['weight']:
                seen_in_this_record[pp['key']] = pp

        for akey, pp in seen_in_this_record.items():
            entry = associates.setdefault(akey, {
                'name': pp['name'],
                'surname': _extract_surname(pp['name']),
                'co_occurrence_count': 0,
                'event_classes': set(),
                'places': set(),
                'years': [],
                'roles_counts': defaultdict(int),
                'role_weight_sum': 0.0,
                'census_years': set(),
                'appearances': [],
            })
            entry['co_occurrence_count'] += 1
            entry['event_classes'].add(ev_class)
            if place:
                entry['places'].add(place)
            if year:
                entry['years'].append(year)
                if ev_class == 'census':
                    entry['census_years'].add(year)
            entry['roles_counts'][pp['role']] += 1
            entry['role_weight_sum'] += pp['weight']
            entry['appearances'].append({
                'event': event,
                'date': date_str,
                'place': place,
                'role': pp['role'],
                'raw_role': pp['raw_role'],
                'notes': pp['notes'],
            })

            sn = entry['surname']
            if sn and sn != target_surname:
                sc = surname_clusters.setdefault(sn, {
                    'surname': sn.title(),
                    'distinct_people': set(),
                    'total_appearances': 0,
                    'event_classes': set(),
                })
                sc['distinct_people'].add(pp['name'])
                sc['total_appearances'] += 1
                sc['event_classes'].add(ev_class)

    ranked_associates = []
    for a in associates.values():
        roles_set = set(a['roles_counts'].keys())
        ev_classes = sorted(a['event_classes'])
        years_sorted = sorted(set(a['years']))
        span_years = (years_sorted[-1] - years_sorted[0]) if len(years_sorted) >= 2 else 0

        persistence = (
            len(ev_classes) * 2.5
            + max(0, a['co_occurrence_count'] - 1) * 1.5
            + (1.5 if span_years >= 5 else 0.0)
        )

        synergy = 0.0
        flags = []

        if 'sponsor' in roles_set and roles_set.intersection({'bondsman', 'executor'}):
            synergy += 3.0
            flags.append(
                'HIGH-PROBABILITY KIN / IN-LAW CLUSTER: Appears as both baptismal sponsor '
                'and probate bondsman/executor/guardian. Check marriage registers for a hidden '
                'married sister or sister-in-law.'
            )
        if len(a['census_years']) >= 2 or (roles_set.intersection({'neighbor', 'boarder'}) and len(years_sorted) >= 2):
            synergy += 2.5
            flags.append(
                'SAME-TENEMENT / CHAIN-MIGRATION ANCHOR: Persists in the same tenement/block/neighborhood '
                'across multiple years — cross-check ship manifests & European village origin.'
            )
        if a['surname'] and target_surname and a['surname'] != target_surname and roles_set.intersection({'boarder', 'sponsor', 'informant', 'bondsman'}):
            synergy += 1.0
            flags.append(
                'POTENTIAL MAIDEN-SURNAME CLUE: Different surname in high-trust role '
                '(boarder/sponsor/informant/bondsman) — test as spouse maiden surname or married sister surname.'
            )
        if 'witness' in roles_set and roles_set.intersection({'grantor', 'grantee', 'neighbor', 'heir'}):
            synergy += 2.0
            flags.append(
                'ADJOINING-TRACT / FAMILY LAND CLUSTER: Land transaction + witness co-occurrence — '
                'pull county deed books & loose probate packets for $1 / "love and affection" deeds.'
            )

        total_score = round(a['role_weight_sum'] + persistence + synergy, 2)
        if total_score < args.min_score:
            continue

        if total_score >= 14.0 or (len(ev_classes) >= 3 and a['co_occurrence_count'] >= 3):
            tier = 'Tier 1: High-Priority Kin / In-Law Candidate'
        elif total_score >= 7.5 or a['co_occurrence_count'] >= 2:
            tier = 'Tier 2: Strong FAN / Chain-Migration Associate'
        else:
            tier = 'Tier 3: Single-Record / Peripheral Contact'

        ranked_associates.append({
            'name': a['name'],
            'surname': a['surname'].title() if a['surname'] else '',
            'different_surname_from_target': bool(a['surname'] and target_surname and a['surname'] != target_surname),
            'kinship_priority_score': total_score,
            'kinship_tier': tier,
            'co_occurrence_count': a['co_occurrence_count'],
            'distinct_event_classes_count': len(ev_classes),
            'event_classes': ev_classes,
            'roles': dict(sorted(a['roles_counts'].items())),
            'places': sorted(a['places']),
            'years_observed': years_sorted,
            'year_span': span_years,
            'score_breakdown': {
                'role_weight_sum': round(a['role_weight_sum'], 2),
                'multi_record_persistence_score': round(persistence, 2),
                'synergy_bonus': round(synergy, 2),
            },
            'hypothesis_flags': flags,
            'appearances': a['appearances'],
        })

    ranked_associates.sort(
        key=lambda x: (-x['kinship_priority_score'], -x['co_occurrence_count'], x['name'])
    )

    place_summary = []
    for pc in place_clusters.values():
        yrs = sorted(pc['years'])
        place_summary.append({
            'place': pc['place'],
            'record_count': pc['record_count'],
            'years': yrs,
            'people_at_address': {k: sorted(v) for k, v in sorted(pc['residents_and_associates'].items())},
        })
    place_summary.sort(key=lambda x: (-x['record_count'], x['place']))

    surname_summary = []
    for sc in surname_clusters.values():
        surname_summary.append({
            'surname': sc['surname'],
            'distinct_people': sorted(sc['distinct_people']),
            'total_appearances': sc['total_appearances'],
            'event_classes': sorted(sc['event_classes']),
        })
    surname_summary.sort(key=lambda x: (-x['total_appearances'], -len(x['distinct_people']), x['surname']))

    return {
        'tool': "Elizabeth Shown Mills's FAN-Club & Same-Tenement Archaeology Matrix",
        'target_person': target_name,
        'records_analyzed': len(records),
        'target_record_count': target_record_count,
        'associates_found': len(ranked_associates),
        'ranked_associates': ranked_associates,
        'place_tenement_clusters': place_summary,
        'non_target_surname_clusters': surname_summary,
        'methodology_guardrails': [
            'High FAN score is a hypothesis generator, NEVER standalone proof of kinship — verify with civil/church/probate records.',
            'Always test whether two associates with the same name are homonyms (different ages/occupations) before merging.',
            'Same-tenement and boarder clusters are primary breakthroughs for recovering European origin villages and wives’ maiden names.',
        ],
    }


# ---------------------------------------------------------------------------
# 7. Deterministic: probate-playbook (Jurisdictions & Street Renumbering)
# ---------------------------------------------------------------------------

STREET_RENUMBERING_FOREVER: dict[str, dict] = {
    'philadelphia': {
        'city': 'Philadelphia, PA',
        'major_renumbering_year': 1858,
        'system': '1858 Decimal / Hundred-Block Grid (00-99 between numbered streets, Market St N/S baseline)',
        'traps': [
            'Pre-1858 street numbers (e.g., "142 S. Front" or "84 Vine") do NOT match post-1858 100-block addresses!',
            'Major East-West streets were renamed in 1853-1858: Cedar -> South, Mulberry -> Arch, Sassafras -> Race, High -> Market.',
            '1854 City-County Consolidation absorbed Spring Garden, Northern Liberties, Kensington, Southwark, Moyamensing, West Philadelphia, and Germantown — pre-1854 directories list districts separately.',
        ],
        'conversion_sources': [
            'McElroy’s / Cohen’s 1858–1860 Philadelphia Directories (cross-reference old & new numbers)',
            'Free Library of Philadelphia & Athenaeum Hexamer/Sanborn Atlases',
        ],
    },
    'chicago': {
        'city': 'Chicago, IL',
        'major_renumbering_year': 1909,
        'system': '1909 Brennan Uniform Grid System (effective 1 Sep 1909; Loop completed 1911) — 800 numbers/mile outward from State & Madison (0/0)',
        'traps': [
            'Pre-1909 addresses (1900 Census, 1905 directories) CANNOT be plotted directly on modern Google Maps or compared blindly with 1910 Census addresses!',
            'Diagonal avenues (Milwaukee, Lincoln, Clark, Archer, Ogden) and many East-West streets changed both house numbers AND N/S/E/W prefixes.',
            'Same family living at one house from 1900 to 1910 appears at TWO completely different street numbers across those two censuses.',
        ],
        'conversion_sources': [
            'Chicago Historical Society / Newberry Library 1909 Street Numbering Conversion Guide',
            'Sanborn Fire Insurance Maps (1894–1906 vs. 1911–1920) showing old & new numbers in corners',
        ],
    },
    'new york': {
        'city': 'New York City / Brooklyn / Queens, NY',
        'major_renumbering_year': 1898,
        'system': '1898 Greater NY Consolidation + Queens Hyphenated Block-Lot System (1910s–1930s)',
        'traps': [
            'Before 1898, Brooklyn, Queens, Staten Island, and parts of the Bronx were separate municipalities with duplicate street names.',
            'Queens converted sequential house numbers to hyphenated block-lot format (e.g., "114-23 109th Ave").',
            'Lower East Side & Harlem Ward/Election District boundaries shifted almost every census — use Perris/Sanborn maps by cross-street.',
        ],
        'conversion_sources': [
            'NYPL Digital Collections Perris & Sanborn Insurance Atlases',
            'Morse One-Step Unified Census ED Finder + NYC Municipal Archives street-name change tables',
        ],
    },
    'boston': {
        'city': 'Boston, MA',
        'major_renumbering_year': 1872,
        'system': '1868–1874 Annexations (Roxbury, Dorchester, Charlestown, Brighton, West Roxbury) + 1872 Great Fire Rebuilding',
        'traps': [
            'Pre-annexation towns maintain separate directories, tax lists, and vital series prior to 1868–1874.',
        ],
        'conversion_sources': ['Boston Public Library Bromley & Sanborn Atlases; Norman B. Leventhal Map Center'],
    },
    'san francisco': {
        'city': 'San Francisco, CA',
        'major_renumbering_year': 1906,
        'system': '1906 Earthquake & Fire Destruction of City Hall / Recorder Deeds & Probates',
        'traps': [
            'Virtually all pre-1906 SF Superior Court probate files and Recorder deed books burned in April 1906.',
        ],
        'conversion_sources': [
            '1906 McEnerney Act Quiet-Title Suits, Spring Valley Water Co. tap records, Hibernia Bank signatures, and Sanborn 1899/1905 vs 1913 maps',
        ],
    },
}

PLAYBOOKS: dict[str, dict] = {
    'us-state-land': {
        'title': 'US State-Land States (Original 13 Colonies + ME, VT, KY, TN, WV, TX, HI — Metes & Bounds)',
        'escalation_steps': [
            {
                'step': 1,
                'record_class': 'Loose Probate Packets / Estate Papers (NOT just Recorded Will Books)',
                'why_critical': (
                    'Clerks copied only the bare will into Will Books. Original loose estate packets hold '
                    'settlement receipts signed by married daughters’ husbands ("Rec’d of Exr. in right of my wife Mary"), '
                    'vendue/estate-sale buyer lists (prime FAN club!), doctor’s last-illness bills (pinpoints death week), '
                    'and guardianship bonds for minor orphans.'
                ),
            },
            {
                'step': 2,
                'record_class': 'Equity / Chancery Court Partition & Division Suits',
                'why_critical': (
                    'When an ancestor died intestate owning land, or heirs petitioned to divide/sell real estate, '
                    'chancery law required naming EVERY living heir, married daughter, spouse, and exact out-of-state '
                    'county/state of residence (including distant grandchildren!).'
                ),
            },
            {
                'step': 3,
                'record_class': 'Grantor/Grantee Deeds & Wife’s Dower Releases (Privy Examinations)',
                'why_critical': (
                    'A married woman’s separate dower acknowledgment proves she was living on that exact date; '
                    'disappearance of her dower release or appearance of a new wife’s name narrows death/remarriage. '
                    'Always read deeds from 5–20 years AFTER death for heirship sales!'
                ),
            },
            {
                'step': 4,
                'record_class': 'Annual County Tax Lists (Land & Personal Property / Poll Lists)',
                'why_critical': (
                    'Tax-list vanishing-year death dating: when "John Smith" flips to "Widow Smith" or '
                    '"John Smith Est." or "heirs of John Smith", you pinpoint an unrecorded death to a 12-month window '
                    'and catch sons turning 16/21 when they first enter poll tax!'
                ),
            },
            {
                'step': 5,
                'record_class': 'State Land Patents, Headrights, Warrants & Surveys (Metes-and-Bounds)',
                'why_critical': (
                    'Metes-and-bounds surveys name adjoining neighbors ("bounded on the east by Thomas Fife’s line") '
                    'and chain carriers (often sons or brothers-in-law).'
                ),
            },
        ],
        'anti_myth_firewall': [
            'Do NOT stop when an ancestor "left no will" — intestate administrations, Orphans’ Court divisions, and chancery partitions generate MORE genealogical detail than wills.',
            'Always check both Grantor AND Grantee indexes 10–30 years after death for delayed estate partitions.',
        ],
    },
    'us-federal-plss': {
        'title': 'US Federal Public Land States (30 PLSS States: Midwest, South & West)',
        'escalation_steps': [
            {
                'step': 1,
                'record_class': 'Decode Exact Legal Description (`plss-decode`)',
                'why_critical': 'Convert Section/Township/Range/Meridian into exact acreage and test section-line adjacency with neighbors via `plss-decode --compare`.',
            },
            {
                'step': 2,
                'record_class': 'NARA RG 49 Land Entry Case Files (Homestead Final Certificate, Cash Entry, Bounty-Land)',
                'why_critical': (
                    'Homestead Final Certificate packets preserve sworn claimant testimony, citizenship/naturalization papers, '
                    'exact family composition, cabin/crop descriptions, AND sworn affidavits of 2–4 witness neighbors.'
                ),
            },
            {
                'step': 3,
                'record_class': 'BLM GLO Patent Index & Tract Books (`glorecords.blm.gov` — DOCUMENTED)',
                'why_critical': 'Patent index shows completed titles; Tract Books additionally reveal CANCELED/RELINQUISHED homesteads and neighboring entrymen on the same section.',
            },
            {
                'step': 4,
                'record_class': 'County Plat Books & Land Atlases (`ia-directories --kind atlas`)',
                'why_critical': 'Shows every farm owner’s name printed directly inside each 40/80/160-acre block across 1870s–1920s editions.',
            },
            {
                'step': 5,
                'record_class': 'County Circuit/Probate Loose Estate Packets & Heirship Affidavits',
                'why_critical': 'Proves death date, widow’s dower/homestead election, minor guardianships, and out-of-state heirs.',
            },
        ],
        'anti_myth_firewall': [
            'A missing BLM patent does NOT mean your ancestor never farmed federal land — relinquished or commuted claims appear ONLY in BLM Tract Books and local land-office registers.',
            'Two farmers in different sections (e.g., Sec 14 and Sec 15) can share a common fence line — always check boustrophedon township geometry via `plss-decode`.',
        ],
    },
    'us-burned-county': {
        'title': 'US Burned-County Workarounds (Courthouse Fires, Floods & Civil War Losses)',
        'escalation_steps': [
            {
                'step': 1,
                'record_class': 'Post-Fire Re-Recorded Deeds (Look in Deed Books dated 10–30 Years AFTER the Fire!)',
                'why_critical': 'Landowners brought surviving parchment deeds back to the courthouse after a fire to re-establish title — Deed Books dated 1867–1895 routinely preserve 1780–1860 deeds!',
            },
            {
                'step': 2,
                'record_class': 'State Capital Copies of County Tax Lists & Land Grants',
                'why_critical': 'Counties mailed duplicate annual personal-property and land tax books to the State Auditor/Capitol, surviving local courthouse fires intact.',
            },
            {
                'step': 3,
                'record_class': 'State Supreme / Appellate Court & Federal District Court Case Files',
                'why_critical': 'Appealed estate, land, and chancery disputes were copied in full and stored in state capital archives.',
            },
            {
                'step': 4,
                'record_class': 'Neighboring Parent/Daughter Counties, State Legislative Petitions & Southern Claims Commission',
                'why_critical': 'Boundary splits placed older deeds in parent counties; Union/Southern Claims files and newspapers preserve multi-witness testimony.',
            },
        ],
        'anti_myth_firewall': [
            'NEVER accept "the courthouse burned, so nothing exists" — state tax duplicates, re-recorded deeds, appellate transcripts, church vestry minutes, and federal claims routinely bypass local losses.',
        ],
    },
    'urban-tenement': {
        'title': 'Urban Tenement, Block Archaeology & Street-Renumbering Forensics',
        'escalation_steps': [
            {
                'step': 1,
                'record_class': 'Historical Street-Renumbering Check BEFORE Plotting Addresses',
                'why_critical': 'Verify whether the city renumbered streets or shifted wards (Philadelphia 1858, Chicago 1909, NYC/Brooklyn 1898, Boston 1868–1874, SF 1906).',
            },
            {
                'step': 2,
                'record_class': 'Sanborn Fire Insurance Maps (`sanborn-maps`) + Nominatim (`geocode`)',
                'why_critical': 'Sanborn maps distinguish tenements (T), flats (F), stores (S), rear alley dwellings, adjacent factories, and old vs. new block numbers.',
            },
            {
                'step': 3,
                'record_class': 'City Directories (`ia-directories --kind directory` + `ia-address`)',
                'why_critical': 'Annual directories bridge 10-year census gaps, expose occupations/employers, and show the exact year a wife becomes "wid. of ..." (pinpointing death within 12 months!).',
            },
            {
                'step': 4,
                'record_class': 'Same-Tenement / Same-Block Census & FAN-Matrix Extraction (`fan-matrix`)',
                'why_critical': 'Harvest 10–15 households on BOTH sides of the ancestor across 1880–1940 censuses plus boarders — chain migration packed fellow villagers into the same stairwell.',
            },
            {
                'step': 5,
                'record_class': 'Urban Surrogate/Orphans’ Court Citations & Cemetery Lot-Owner Cards',
                'why_critical': 'Probate citations list next-of-kin still living overseas; cemetery plot lot cards list every relative, married daughter, and in-law buried in the same family plot.',
            },
        ],
        'anti_myth_firewall': [
            'Never merge or separate two urban households across 1900 vs. 1910 solely because street numbers differ without checking municipal renumbering tables (especially Chicago 1909 and Philadelphia 1858)!',
        ],
    },
    'uk-ireland': {
        'title': 'UK & Ireland Probate, Deeds, Valuation & Statutory Gazette Playbook',
        'escalation_steps': [
            {
                'step': 1,
                'record_class': 'The Gazette Statutory Estate Notices (`uk-gazette --deceased-estates`)',
                'why_critical': 'Trustee Act creditor notices in London, Edinburgh & Belfast Gazettes publish exact death dates, townland/street addresses, and executors even for mid-20th-century closed civil years.',
            },
            {
                'step': 2,
                'record_class': 'England & Wales: Principal Probate Registry (`1858+`) & PCC `PROB 11` / Diocesan Courts (`pre-1858`) + Manorial Rolls',
                'why_critical': 'National Probate Calendar names executors, exact death date, and estate value; Manorial Court Rolls trace copyhold land inheritance when parish burials fail.',
            },
            {
                'step': 3,
                'record_class': 'Scotland: Commissariot (`CC`, `1513–1823`), Sheriff Court (`SC`, `1824+`) & Register of Sasines (`1617+`)',
                'why_critical': 'Distinguish Testament Testamentar (will) from Testament Dative (intestate inventory); Register of Sasines records heritable property & marriage contracts.',
            },
            {
                'step': 4,
                'record_class': 'Ireland: Registry of Deeds (`1708–1929` Fire Survivor!), PRONI Will Calendars & `VAL/12/B` Revision Books',
                'why_critical': 'Dublin Registry of Deeds escaped the 1922 Four Courts fire; `VAL/12/B` strike-throughs in ink colors date exact occupancy transfer to widows/heirs.',
            },
        ],
        'anti_myth_firewall': [
            'Do NOT assume all Irish land/estate proof perished in 1922 — Registry of Deeds (1708–1929), PRONI Will Books, and Valuation Revision Books survived.',
        ],
    },
    'european-notarial': {
        'title': 'Continental European Notarial Acts, Land Cadastres & Estate Inventories',
        'escalation_steps': [
            {
                'step': 1,
                'record_class': 'Notarial Marriage Contracts (*Contrats de mariage* / *Eheverträge* / *Huwelijkse voorwaarden*)',
                'why_critical': 'Frequently name grandparents, collateral uncles/brothers acting as witnesses, dowry property origins, and precise ancestral villages when church registers are burned.',
            },
            {
                'step': 2,
                'record_class': 'Post-Mortem Inventories & Partitions (*Inventaires après décès* / *Nachlassinventare* / *Boedelinventarissen* / *Partages*)',
                'why_critical': 'Itemize every heir (including absent emigrants!), guardians for minors, debts owed to/by neighbors (FAN club), and real estate parcels.',
            },
            {
                'step': 3,
                'record_class': 'Fiscal Estate Indexes & Farm-Transfer Contracts (France `3 Q`, German *Hofübergabeverträge*, Italian *Catasto Onciario*)',
                'why_critical': 'France Series `3 Q` (*Tables des successions*) indexes every resident’s death/heirs; German *Hofübergabeverträge* record retired parents’ maintenance clauses (*Altenteil*) and all siblings’ payoffs.',
            },
            {
                'step': 4,
                'record_class': 'Powers of Attorney (*Procurationes* / *Vollmachten*) for Emigrants',
                'why_critical': 'Emigrants in America/Australia sent notarized powers of attorney back to their European notary to claim inheritances — naming exact US city & current married surname!',
            },
        ],
        'anti_myth_firewall': [
            'Never skip European notarial archives just because church baptisms burned — notaries kept independent bound protocols listing multi-generational families and migrant heirs.',
        ],
    },
}


def cmd_probate_playbook(args: argparse.Namespace) -> dict:
    jur = args.jurisdiction
    selected = list(PLAYBOOKS.keys()) if jur == 'all' else [jur]
    city_l = (args.city or '').strip().lower()

    matched_renumbering = []
    for key, info in STREET_RENUMBERING_FOREVER.items():
        if (city_l and key in city_l) or jur in ('urban-tenement', 'all'):
            matched_renumbering.append(info)

    return {
        'tool': 'Land, Probate & Urban Street-Renumbering Forensics Playbook',
        'jurisdiction_requested': jur,
        'context': {
            'city': args.city,
            'state': args.state,
            'year': args.year,
        },
        'playbooks': {k: PLAYBOOKS[k] for k in selected},
        'street_renumbering_forensics': matched_renumbering,
    }


# ---------------------------------------------------------------------------
# Output & Argument Parser
# ---------------------------------------------------------------------------


def write_output(data: dict, path: str) -> None:
    out_abs = os.path.abspath(path)
    os.makedirs(os.path.dirname(out_abs), exist_ok=True)
    with open(out_abs, 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
        f.write('\n')
    print(f'Wrote {path}')


def main() -> None:
    parser = argparse.ArgumentParser(
        description='Land, Probate & FAN-Club Archaeology CLI (Stdlib-only, 1 req/s rate-limited)'
    )
    sub = parser.add_subparsers(dest='command', required=True)

    # 1. sanborn-maps (LIVE HTTP 200)
    p_san = sub.add_parser(
        'sanborn-maps',
        help='Query Library of Congress Sanborn Fire Insurance Maps (1867-1970) JSON API',
    )
    p_san.add_argument('--city', default='', help='City name (e.g. "Philadelphia", "Chicago")')
    p_san.add_argument('--state', default='', help='State name (e.g. "Pennsylvania", "Illinois")')
    p_san.add_argument('--year', type=int, default=None, help='Map edition year (e.g. 1916)')
    p_san.add_argument('--query', default='', help='Optional extra keywords or county')
    p_san.add_argument('--limit', type=int, default=10, help='Maximum volumes to return (1-50)')
    p_san.add_argument('--output', required=True, help='Output UTF-8 JSON file path')

    # 2. ia-directories (LIVE HTTP 200)
    p_ia = sub.add_parser(
        'ia-directories',
        help='Query Internet Archive City Directories, Probate Indexes & County Plat Atlases',
    )
    p_ia.add_argument('--place', default='', help='City, county, or state (e.g. "Philadelphia")')
    p_ia.add_argument('--query', default='', help='Additional title/keyword filter')
    p_ia.add_argument(
        '--kind',
        default='all',
        choices=['all', 'directory', 'probate', 'atlas'],
        help='Record type filter',
    )
    p_ia.add_argument('--year-from', type=int, default=None, help='Start year filter (YYYY)')
    p_ia.add_argument('--year-to', type=int, default=None, help='End year filter (YYYY)')
    p_ia.add_argument('--limit', type=int, default=15, help='Maximum items to return (1-100)')
    p_ia.add_argument('--output', required=True, help='Output UTF-8 JSON file path')

    # 3. geocode (LIVE HTTP 200)
    p_geo = sub.add_parser(
        'geocode',
        help='Geocode historic street addresses & compute neighbor distance via OSM Nominatim',
    )
    p_geo.add_argument('--query', required=True, help='Address or place query (e.g. "5745 Vine St, Philadelphia, PA")')
    p_geo.add_argument('--compare', default='', help='Optional second address to measure distance & block proximity')
    p_geo.add_argument('--countrycodes', default='', help='Optional ISO 3166-1alpha2 filter (e.g. "us" or "gb")')
    p_geo.add_argument('--limit', type=int, default=5, help='Max results for primary query (1-10)')
    p_geo.add_argument('--output', required=True, help='Output UTF-8 JSON file path')

    # 4. uk-gazette (LIVE HTTP 200)
    p_gaz = sub.add_parser(
        'uk-gazette',
        help='Query The Gazette (London, Edinburgh, Belfast, 1665-present) statutory notices',
    )
    p_gaz.add_argument('--query', required=True, help='Surname, full name, or town')
    p_gaz.add_argument('--edition', default='all', choices=['all', 'london', 'edinburgh', 'belfast'], help='Gazette edition')
    p_gaz.add_argument('--deceased-estates', action='store_true', help='Bias query toward statutory deceased estate notices')
    p_gaz.add_argument('--start-year', type=int, default=None, help='Start year (YYYY)')
    p_gaz.add_argument('--end-year', type=int, default=None, help='End year (YYYY)')
    p_gaz.add_argument('--limit', type=int, default=15, help='Max notices (1-100)')
    p_gaz.add_argument('--output', required=True, help='Output UTF-8 JSON file path')

    # 5. plss-decode (Deterministic)
    p_plss = sub.add_parser(
        'plss-decode',
        help='Parse US PLSS legal land descriptions, compute acreage/coordinates & check tract adjacency',
    )
    p_plss.add_argument(
        '--description',
        required=True,
        help='PLSS description, e.g. "W1/2 NW1/4 Sec 14 T12N R4E 3rd PM"',
    )
    p_plss.add_argument(
        '--compare',
        default='',
        help='Optional second PLSS description to test exact section/township border adjacency',
    )
    p_plss.add_argument('--output', required=True, help='Output UTF-8 JSON file path')

    # 6. fan-matrix (Deterministic)
    p_fan = sub.add_parser(
        'fan-matrix',
        help='Compute FAN-Club co-occurrence, multi-record persistence & role-weighted kinship scores',
    )
    p_fan.add_argument('--input', required=True, help='Input JSON file with archival records & people/roles')
    p_fan.add_argument('--target', default='', help='Optional focal person name (overrides JSON "target")')
    p_fan.add_argument('--min-score', type=float, default=0.0, help='Minimum kinship priority score filter')
    p_fan.add_argument('--output', required=True, help='Output UTF-8 JSON file path')

    # 7. probate-playbook (Deterministic)
    p_pb = sub.add_parser(
        'probate-playbook',
        help='Output jurisdiction-specific probate, land, burned-county & street-renumbering playbooks',
    )
    p_pb.add_argument(
        '--jurisdiction',
        required=True,
        choices=[
            'us-state-land',
            'us-federal-plss',
            'us-burned-county',
            'urban-tenement',
            'uk-ireland',
            'european-notarial',
            'all',
        ],
        help='Legal/land jurisdiction',
    )
    p_pb.add_argument('--city', default='', help='Optional city for street-renumbering alerts (e.g. Philadelphia, Chicago, New York)')
    p_pb.add_argument('--state', default='', help='Optional state/region context')
    p_pb.add_argument('--year', type=int, default=None, help='Optional target year context')
    p_pb.add_argument('--output', required=True, help='Output UTF-8 JSON file path')

    args = parser.parse_args()
    try:
        if args.command == 'sanborn-maps':
            data = cmd_sanborn_maps(args)
        elif args.command == 'ia-directories':
            data = cmd_ia_directories(args)
        elif args.command == 'geocode':
            data = cmd_geocode(args)
        elif args.command == 'uk-gazette':
            data = cmd_uk_gazette(args)
        elif args.command == 'plss-decode':
            data = cmd_plss_decode(args)
        elif args.command == 'fan-matrix':
            data = cmd_fan_matrix(args)
        elif args.command == 'probate-playbook':
            data = cmd_probate_playbook(args)
        else:
            raise ValueError(f'Unknown command: {args.command}')
        write_output(data, args.output)
    except Exception as e:
        print(f'Error: {e}', file=sys.stderr)
        sys.exit(1)


if __name__ == '__main__':
    main()
