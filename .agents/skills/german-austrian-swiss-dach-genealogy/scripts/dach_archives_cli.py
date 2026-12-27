#!/usr/bin/env python3
# Copyright 2026 Jacob Cuthbertson (@ItsCuthulhu)
# Licensed under the Apache License, Version 2.0 (see LICENSE and NOTICE).
#
# /// script
# requires-python = ">=3.10"
# dependencies = []
# ///
"""CLI client & deterministic research toolkit for German, Austrian & Swiss (DACH) Genealogy:
- Matricula Online (data.matricula-online.eu — live Catholic/parish register search & book inventory)
- German Wikisource (de.wikisource.org/w/api.php — live ADB & BLKÖ biographical search & extracts)
- DNB GND Gazetteer via lobid.org (lobid.org/gnd/search — live DACH places, persons, families)
  + Swiss GeoAdmin Swisstopo (api3.geo.admin.ch — live Swiss municipality / Bürgerort BFS verification)
- Deutsche Nationalbibliothek SRU (services.dnb.de/sru/dnb — live Ortssippenbuch / OFB discovery)
- kurrent-variants: Deterministic Kurrentschrift / Fraktur orthography & feminine -in suffix engine
- route-dach: Deterministic DACH jurisdiction router & PStG privacy-window calculator

Stdlib-only, file-locked 1 req/s rate limiting, UTF-8 JSON output.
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
import xml.etree.ElementTree as ET
from datetime import datetime, timezone
from urllib import error as urllib_error
from urllib import parse as urllib_parse
from urllib import request as urllib_request

LOCK_FILE = '/tmp/dach_archives_ratelimit.lock'
MIN_INTERVAL = 1.0  # polite 1 req/s ceiling across concurrent processes
CURRENT_YEAR = 2026


class RateLimitError(Exception):
    """Raised when an upstream archive returns HTTP 429 after retries."""


def rate_limited_fetch(url: str, timeout: int = 30, retries: int = 3, accept: str = 'application/json, text/html, text/xml, */*') -> str:
    """Polite cross-process fcntl-locked 1 req/s HTTP GET with exponential backoff on 429/5xx."""
    os.makedirs(os.path.dirname(LOCK_FILE), exist_ok=True)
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

        req = urllib_request.Request(
            url,
            headers={
                'User-Agent': 'Mozilla/5.0 (compatible; DachGenealogyCLI/1.0; +https://github.com/ItsCuthulhu)',
                'Accept': accept,
                'Accept-Language': 'de-DE,de;q=0.9,en;q=0.8',
            },
        )
        try:
            with urllib_request.urlopen(req, timeout=timeout) as resp:
                data = resp.read()
                body = data.decode('utf-8', errors='replace')
                if 'Making sure you&#39;re not a bot!' in body or '_Incapsula_Resource' in body:
                    raise RuntimeError(f'Upstream anti-bot gate encountered at {url}; inspect interactively in browser without bypassing.')
                return body
        except urllib_error.HTTPError as e:
            if e.code == 429:
                wait_s = 2 ** attempt
                print(f'Rate limited (429) on {url}, retrying in {wait_s}s...', file=sys.stderr)
                if attempt == retries - 1:
                    raise RateLimitError(f'HTTP 429 from {url} (limit {1/MIN_INTERVAL} req/s)') from e
                time.sleep(wait_s)
                continue
            if e.code >= 500:
                wait_s = 2 ** attempt
                print(f'Server error {e.code} on {url}, retrying in {wait_s}s...', file=sys.stderr)
                if attempt == retries - 1:
                    raise RuntimeError(f'HTTP {e.code} from {url} after {retries} retries') from e
                time.sleep(wait_s)
                continue
            body_err = ''
            try:
                body_err = e.read().decode('utf-8', errors='replace')[:500]
            except OSError:
                body_err = str(e.reason)
            raise RuntimeError(f'HTTP {e.code} from {url}: {body_err}') from e
        except urllib_error.URLError as e:
            if attempt == retries - 1:
                raise RuntimeError(f'Connection error on {url}: {e}') from e
            time.sleep(2 ** attempt)
    raise RuntimeError(f'Failed to fetch {url} after {retries} retries')


def strip_tags(s: str) -> str:
    return re.sub(r'\s+', ' ', html_lib.unescape(re.sub(r'<[^>]+>', ' ', s))).strip()


# ---------------------------------------------------------------------------
# 1. LIVE: Matricula Online (data.matricula-online.eu)
# ---------------------------------------------------------------------------

def parse_matricula_parish_books(parish_url: str) -> dict:
    """Fetch a Matricula parish page and extract register signature, type, date span, and external archive links."""
    html = rate_limited_fetch(parish_url, accept='text/html')
    books: list[dict] = []
    pattern = re.compile(
        r'<tr>\s*<td[^>]*>.*?href="([^"]+)"[^>]*>.*?</a>.*?</td>\s*'
        r'<td[^>]*>(.*?)</td>\s*<td[^>]*>(.*?)</td>\s*<td[^>]*>(.*?)</td>\s*</tr>'
        r'(?:\s*<tr class="collapse"[^>]*>\s*<td[^>]*>(.*?)</td>\s*</tr>)?',
        re.S,
    )
    for m in pattern.finditer(html):
        viewer_path = m.group(1).strip()
        signature = strip_tags(m.group(2))
        register_type = strip_tags(m.group(3))
        date_range = strip_tags(m.group(4))
        details_html = m.group(5) or ''
        details: dict[str, str] = {}
        for dt_m in re.finditer(r'<dt>(.*?)</dt>\s*<dd>(.*?)</dd>', details_html, re.S):
            k = strip_tags(dt_m.group(1))
            v = strip_tags(dt_m.group(2))
            if k:
                details[k] = v
        books.append({
            'signature': signature,
            'register_type': register_type,
            'date_range': date_range,
            'viewer_url': urllib_parse.urljoin('https://data.matricula-online.eu', viewer_path),
            'details': details,
        })

    external_links: list[dict[str, str]] = []
    if not books:
        skip_hosts = ('enable-javascript.com', 'icar-us.eu', 'wikimedia.at', 'matricula-online.eu', 'googletagmanager.com')
        for ext_m in re.finditer(r'<a[^>]+href="(https?://[^"]+)"[^>]*>(.*?)</a>', html, re.S):
            href = ext_m.group(1).strip()
            if any(h in href for h in skip_hosts):
                continue
            label = strip_tags(ext_m.group(2))
            if label:
                external_links.append({'label': label, 'url': href})

    return {'books': books, 'external_archive_links': external_links}


def query_matricula(place: str, diocese: str, fetch_books: int, limit: int) -> dict:
    """Search Matricula Online for digitized parish registers across Austria, Germany, Poland/Silesia, Luxembourg, Italy."""
    params = {'place': place, 'diocese': diocese}
    url = 'https://data.matricula-online.eu/de/suchen/?' + urllib_parse.urlencode(params)
    html = rate_limited_fetch(url, accept='text/html')

    item_re = re.compile(
        r'<a class="list-group-item list-group-item-action" href="([^"]+)"[^>]*>(.*?)</a>',
        re.S,
    )
    results: list[dict] = []
    for m in item_re.finditer(html):
        href = m.group(1).strip()
        inner = m.group(2)
        title_m = re.search(r'<span class="text-primary">(.*?)</span>', inner, re.S)
        meta_m = re.search(r'<span class="text-muted">(.*?)</span>', inner, re.S)
        title = strip_tags(title_m.group(1)) if title_m else strip_tags(inner)
        meta = strip_tags(meta_m.group(1)) if meta_m else ''
        full_url = urllib_parse.urljoin('https://data.matricula-online.eu', href)
        results.append({
            'parish': title,
            'jurisdiction_diocese': meta,
            'url': full_url,
            'path': href,
        })
        if len(results) >= limit:
            break

    books_fetched = 0
    for rec in results:
        if books_fetched >= fetch_books:
            break
        parsed = parse_matricula_parish_books(rec['url'])
        rec['books'] = parsed['books']
        rec['book_count'] = len(parsed['books'])
        if parsed['external_archive_links']:
            rec['external_archive_links'] = parsed['external_archive_links']
        books_fetched += 1

    return {
        'portal': 'Matricula Online (ICARUS)',
        'status': 'VERIFIED_LIVE',
        'query': {'place': place, 'diocese': diocese},
        'search_url': url,
        'returned_count': len(results),
        'books_fetched_parishes': books_fetched,
        'results': results,
        'archival_note': (
            'Matricula Online provides free digitized Catholic (and select Protestant/military) '
            'parish books across Austria, Germany (Bavaria, Münster, Paderborn, Passau, Augsburg, '
            'Fulda, Hildesheim, etc.), Poland/Silesia, Luxembourg, Slovenia, and South Tyrol. '
            'If a German Protestant parish is absent here, check Archion (paid) or Ortssippenbücher.'
        ),
    }


# ---------------------------------------------------------------------------
# 2. LIVE: German Wikisource ADB / BLKÖ (de.wikisource.org/w/api.php)
# ---------------------------------------------------------------------------

def query_wikisource_bio(query: str, collection: str, fetch_extracts: int, limit: int) -> dict:
    """Query German Wikisource MediaWiki API for ADB, BLKÖ, or historical DACH articles."""
    if collection == 'adb':
        srsearch = f'intitle:ADB {query}'
    elif collection == 'blko':
        srsearch = f'intitle:BLKÖ {query}'
    elif collection == 'adb-blko':
        srsearch = f'(intitle:ADB OR intitle:BLKÖ) {query}'
    else:
        srsearch = query

    params = {
        'action': 'query',
        'list': 'search',
        'srsearch': srsearch,
        'srlimit': str(min(max(limit, 1), 50)),
        'format': 'json',
    }
    url = 'https://de.wikisource.org/w/api.php?' + urllib_parse.urlencode(params)
    raw = rate_limited_fetch(url, accept='application/json')
    payload = json.loads(raw)

    search_block = payload.get('query', {})
    total_hits = search_block.get('searchinfo', {}).get('totalhits', 0)
    hits = search_block.get('search', [])

    results: list[dict] = []
    for item in hits[:limit]:
        title = item.get('title', '')
        page_url = 'https://de.wikisource.org/wiki/' + urllib_parse.quote(title.replace(' ', '_'))
        results.append({
            'title': title,
            'pageid': item.get('pageid'),
            'wordcount': item.get('wordcount'),
            'timestamp': item.get('timestamp'),
            'snippet': strip_tags(item.get('snippet', '')),
            'url': page_url,
        })

    if fetch_extracts > 0 and results:
        for r in results[:fetch_extracts]:
            ext_params = {
                'action': 'query',
                'prop': 'extracts',
                'exchars': '1200',
                'explaintext': '1',
                'titles': r['title'],
                'format': 'json',
            }
            ext_url = 'https://de.wikisource.org/w/api.php?' + urllib_parse.urlencode(ext_params)
            ext_data = json.loads(rate_limited_fetch(ext_url, accept='application/json'))
            pages = ext_data.get('query', {}).get('pages', {})
            for p in pages.values():
                if isinstance(p, dict):
                    r['extract'] = p.get('extract', '')
                    break

    return {
        'portal': 'German Wikisource (ADB / BLKÖ / Historical Texts)',
        'status': 'VERIFIED_LIVE',
        'query': {'query': query, 'collection': collection, 'srsearch': srsearch},
        'total_hits': total_hits,
        'returned_count': len(results),
        'results': results,
        'archival_note': (
            'ADB = Allgemeine Deutsche Biographie (1875–1912, 56 vols, ~26,500 DACH notables); '
            'BLKÖ = Biographisches Lexikon des Kaiserthums Oesterreich (1856–1891, 60 vols, Habsburg Empire '
            'incl. Austria, Bohemia, Moravia, Galicia, Hungary, Tyrol). Always verify ADB/BLKÖ claims '
            'against primary church or civil registers.'
        ),
    }


# ---------------------------------------------------------------------------
# 3. LIVE: DNB GND via lobid.org + Swiss GeoAdmin Swisstopo BFS check
# ---------------------------------------------------------------------------

def query_swiss_bfs(name: str, limit: int) -> list[dict]:
    """Query Swiss Federal GeoAdmin SearchServer (gg25 municipalities) for Bürgerort/BFS verification."""
    params = {
        'searchText': name,
        'type': 'locations',
        'origins': 'gg25',
    }
    url = 'https://api3.geo.admin.ch/rest/services/api/SearchServer?' + urllib_parse.urlencode(params)
    data = json.loads(rate_limited_fetch(url, accept='application/json'))
    out: list[dict] = []
    for item in data.get('results', [])[:limit]:
        attrs = item.get('attrs', {})
        out.append({
            'label': strip_tags(attrs.get('label', '')),
            'bfs_municipality_number': attrs.get('featureId'),
            'detail': attrs.get('detail'),
            'lat': attrs.get('lat'),
            'lon': attrs.get('lon'),
        })
    return out


def query_gnd_gazetteer(name: str, entity_type: str, include_swiss_bfs: bool, limit: int) -> dict:
    """Query German National Library GND via lobid.org JSON-LD API (places, persons, families)."""
    type_map = {
        'place': 'type:PlaceOrGeographicName',
        'person': 'type:Person',
        'family': 'type:Family',
        'all': '',
    }
    flt = type_map[entity_type]
    params = {
        'q': name,
        'size': str(min(max(limit, 1), 50)),
        'format': 'json',
    }
    if flt:
        params['filter'] = flt
    url = 'https://lobid.org/gnd/search?' + urllib_parse.urlencode(params)
    data = json.loads(rate_limited_fetch(url, accept='application/json'))

    members = []
    for m in data.get('member', [])[:limit]:
        entry: dict = {
            'gnd_id': m.get('gndIdentifier'),
            'id_url': m.get('id'),
            'preferred_name': m.get('preferredName'),
            'types': m.get('type', []),
            'variant_names': m.get('variantName', [])[:15],
            'geographic_areas': [g.get('label') for g in m.get('geographicAreaCode', []) if isinstance(g, dict)],
            'historical_info': m.get('biographicalOrHistoricalInformation', []),
        }
        if 'geo' in m and isinstance(m['geo'], dict):
            entry['geo'] = m['geo']
        if entity_type in ('person', 'family', 'all'):
            if m.get('dateOfBirth'):
                entry['date_of_birth'] = m.get('dateOfBirth')
            if m.get('dateOfDeath'):
                entry['date_of_death'] = m.get('dateOfDeath')
            if m.get('placeOfBirth'):
                entry['place_of_birth'] = [p.get('label') for p in m.get('placeOfBirth', []) if isinstance(p, dict)]
            if m.get('placeOfDeath'):
                entry['place_of_death'] = [p.get('label') for p in m.get('placeOfDeath', []) if isinstance(p, dict)]
            if m.get('familialRelationship'):
                entry['familial_relationships'] = [
                    {'name': f.get('label'), 'id': f.get('id')}
                    for f in m.get('familialRelationship', [])[:15]
                    if isinstance(f, dict)
                ]
        if m.get('broaderTermPartitive'):
            entry['broader_territories'] = [
                b.get('label') for b in m.get('broaderTermPartitive', []) if isinstance(b, dict)
            ]
        members.append(entry)

    result: dict = {
        'portal': 'German National Library GND (via hbz lobid.org)',
        'status': 'VERIFIED_LIVE',
        'query': {'name': name, 'entity_type': entity_type},
        'search_url': url,
        'total_items': data.get('totalItems', 0),
        'returned_count': len(members),
        'results': members,
    }
    if include_swiss_bfs:
        result['swiss_bfs_municipalities'] = query_swiss_bfs(name, limit)
        result['swiss_note'] = (
            'Swiss citizens hold a hereditary Bürgerort (Heimatort / Place of Origin) registered in '
            'the Zivilstandsamt Familienregister. Verify merged or renamed Gemeinden via BFS numbers above, '
            'then check the Historisches Lexikon der Schweiz (hls-dhs-dss.ch) and Familiennamenbuch der Schweiz.'
        )
    return result


# ---------------------------------------------------------------------------
# 4. LIVE: Deutsche Nationalbibliothek SRU (Ortssippenbücher / OFB finder)
# ---------------------------------------------------------------------------

def query_dnb_ofb(place: str, term: str, limit: int) -> dict:
    """Query DNB SRU catalog for Ortssippenbücher, Ortsfamilienbücher, and parish/local family books."""
    cql = f'({term}) AND ({place})' if term else place
    params = {
        'version': '1.1',
        'operation': 'searchRetrieve',
        'query': cql,
        'recordSchema': 'MARC21-xml',
        'maximumRecords': str(min(max(limit, 1), 50)),
    }
    url = 'https://services.dnb.de/sru/dnb?' + urllib_parse.urlencode(params)
    xml_raw = rate_limited_fetch(url, accept='text/xml, application/xml')
    root = ET.fromstring(xml_raw)
    ns = {'srw': 'http://www.loc.gov/zing/srw/', 'marc': 'http://www.loc.gov/MARC21/slim'}

    total_records = int(root.findtext('.//srw:numberOfRecords', default='0', namespaces=ns) or 0)
    records = []
    for rec in root.findall('.//marc:record', namespaces=ns)[:limit]:
        dnb_id = rec.findtext('.//marc:controlfield[@tag="001"]', default='', namespaces=ns)
        title = ' '.join(
            sf.text.strip()
            for sf in rec.findall('.//marc:datafield[@tag="245"]/marc:subfield', namespaces=ns)
            if sf.text
        )
        pub = ' '.join(
            sf.text.strip()
            for sf in rec.findall('.//marc:datafield[@tag="264"]/marc:subfield', namespaces=ns)
            if sf.text
        )
        if not pub:
            pub = ' '.join(
                sf.text.strip()
                for sf in rec.findall('.//marc:datafield[@tag="260"]/marc:subfield', namespaces=ns)
                if sf.text
            )
        series = ' '.join(
            sf.text.strip()
            for sf in rec.findall('.//marc:datafield[@tag="490"]/marc:subfield', namespaces=ns)
            if sf.text
        )
        subjects = [
            sf.text.strip()
            for sf in rec.findall('.//marc:datafield[@tag="650"]/marc:subfield[@code="a"]', namespaces=ns)
            if sf.text
        ]
        records.append({
            'dnb_id': dnb_id,
            'dnb_url': f'https://d-nb.info/{dnb_id}' if dnb_id else '',
            'title': title,
            'publication': pub,
            'series': series,
            'subjects': subjects[:8],
        })

    return {
        'portal': 'Deutsche Nationalbibliothek (DNB SRU MARC21-XML)',
        'status': 'VERIFIED_LIVE',
        'query': {'place': place, 'term': term, 'cql': cql},
        'total_records': total_records,
        'returned_count': len(records),
        'results': records,
        'archival_note': (
            'Ortssippenbücher (OSB) / Ortsfamilienbücher (OFB) are compiled village family reconstitutions '
            'built from Kirchenbücher and Standesamt registers. Treat them as Grade B/C secondary finding aids '
            'and always corroborate dates against the underlying parish/civil book.'
        ),
    }


# ---------------------------------------------------------------------------
# 5. DETERMINISTIC: Kurrentschrift / Fraktur & Feminine -in Variants
# ---------------------------------------------------------------------------

KURRENT_CONFUSION_RULES = [
    {
        'group': 'n / u / e / r',
        'triggers': set('nuer'),
        'case_sensitive': False,
        'warning': (
            'Lowercase Kurrent n, u, e, and r share almost identical vertical zig-zag strokes (Grundstriche). '
            'Only the tiny overhead curve (u-Bogen) distinguishes u from n! Misreadings like Braun↔Brann, '
            'Meister↔Meuster, Bauer↔Baner, and Kauer↔Kaner are routine.'
        ),
    },
    {
        'group': 'B / L',
        'triggers': set('BL'),
        'case_sensitive': True,
        'warning': (
            'Capital Kurrent B and L have nearly identical upper loops and sweeping bases — transcribe '
            'Bauer/Lauer, Becker/Lecker, and Bachmann/Lachmann carefully.'
        ),
    },
    {
        'group': 'C / E',
        'triggers': set('CE'),
        'case_sensitive': True,
        'warning': (
            'Capital Kurrent C and E differ only by a faint middle crossbar — watch Carl/Earl, '
            'Cramer/Eramer, and Christian/Ehristian.'
        ),
    },
    {
        'group': 'f / long-s (ſ) / h',
        'triggers': set('fsh'),
        'case_sensitive': False,
        'warning': (
            'Kurrent/Fraktur long-s (ſ), f, and h all extend above AND below the baseline. Medial ſs (ſz/ß) '
            'frequently misreads as fh, ff, or hs (e.g., Hoffmann↔Hoßmann, Schäfer↔Schäſer).'
        ),
    },
    {
        'group': 'k / t / l',
        'triggers': set('ktl'),
        'case_sensitive': False,
        'warning': (
            'Lowercase Kurrent k, t, and l share tall upper loops; k is often misread as lt or t, '
            'and final -dt/-tt/-t merge into a single downstroke.'
        ),
    },
    {
        'group': 'K / R',
        'triggers': set('KR'),
        'case_sensitive': True,
        'warning': (
            'Capital Kurrent K and R share an identical left stem and top loop — verify Richter/Kichter '
            'and Klein/Rlein against sibling signatures.'
        ),
    },
    {
        'group': 'w / m',
        'triggers': set('wm'),
        'case_sensitive': False,
        'warning': (
            'Lowercase Kurrent w and m both use triple vertical strokes; a trailing loop on w easily looks like m.'
        ),
    },
    {
        'group': 'g / q / z / j',
        'triggers': set('gqzj'),
        'case_sensitive': False,
        'warning': (
            'Descender loops on g, q, z, and j are frequently conflated by modern OCR and hurried clerks.'
        ),
    },
]

UMLAUT_RESTORE_MAP = {
    'äu': ['äu', 'au'],
    'aeu': ['aeu', 'au'],
    'ä': ['ä', 'a'],
    'ae': ['ae', 'a'],
    'ö': ['ö', 'o'],
    'oe': ['oe', 'o'],
    'ü': ['ü', 'u'],
    'ue': ['ue', 'u'],
}

TOKEN_SUB_GROUPS = [
    ('ä', ('ä', 'ae', 'a')),
    ('ae', ('ae', 'ä', 'a')),
    ('ö', ('ö', 'oe', 'o')),
    ('oe', ('oe', 'ö', 'o')),
    ('ü', ('ü', 'ue', 'u')),
    ('ue', ('ue', 'ü', 'u')),
    ('ß', ('ß', 'ss', 'sz')),
    ('ss', ('ss', 'ß', 'sz')),
    ('sz', ('sz', 'ß', 'ss')),
    ('dt', ('dt', 'tt', 't')),
    ('tt', ('tt', 'dt', 't')),
    ('ck', ('ck', 'k')),
    ('ph', ('ph', 'f')),
    ('th', ('th', 't')),
    ('sch', ('sch', 'sh')),
    ('ei', ('ei', 'ey', 'ai', 'ay')),
    ('ey', ('ey', 'ei', 'ai', 'ay')),
    ('ai', ('ai', 'ay', 'ei', 'ey')),
    ('ay', ('ay', 'ai', 'ei', 'ey')),
    ('ie', ('ie', 'i', 'ih')),
    ('c', ('c', 'k', 'z')),
    ('k', ('k', 'ck', 'c')),
    ('v', ('v', 'f', 'w')),
    ('f', ('f', 'v', 'ph')),
    ('w', ('w', 'v')),
    ('z', ('z', 'tz', 'c')),
    ('t', ('t', 'th', 'dt')),
]


def _case_preserve(template: str, variant_lower: str) -> str:
    if not template:
        return variant_lower
    if template[0].isupper():
        return variant_lower[0].upper() + variant_lower[1:] if variant_lower else ''
    return variant_lower


def _strip_feminine_in(stem_lower: str) -> list[str]:
    """Strip 17th-19th c. feminine -in/-inn suffix and restore possible base umlaut removals."""
    bases: list[str] = []
    raw_bases: list[str] = []
    if stem_lower.endswith('inn') and len(stem_lower) > 4:
        raw_bases.append(stem_lower[:-3])
        raw_bases.append(stem_lower[:-2])  # keep single -n if stem ended in -n
    elif stem_lower.endswith('in') and len(stem_lower) > 3:
        raw_bases.append(stem_lower[:-2])

    for b in raw_bases:
        if b not in bases:
            bases.append(b)
        for uml, cands in UMLAUT_RESTORE_MAP.items():
            if uml in b:
                for cand in cands:
                    restored = b.replace(uml, cand, 1)
                    if restored not in bases:
                        bases.append(restored)
        if b.endswith('er') and 'äu' in b:
            alt = b.replace('äu', 'au')
            if alt not in bases:
                bases.append(alt)
    return bases


def _add_feminine_in(stem_lower: str) -> list[str]:
    """Generate historical feminine -in / -inn forms from a base masculine German surname."""
    if stem_lower.endswith(('in', 'inn')):
        return []
    forms: list[str] = [stem_lower + 'in', stem_lower + 'inn']
    umlaut_pairs = [('au', 'äu'), ('a', 'ä'), ('o', 'ö'), ('u', 'ü')]
    for plain, uml in umlaut_pairs:
        idx = stem_lower.find(plain)
        if idx != -1:
            uml_stem = stem_lower[:idx] + uml + stem_lower[idx + len(plain):]
            forms.append(uml_stem + 'in')
            break
    return forms


def _valid_token_match(text: str, tok: str, pos: int) -> bool:
    if tok == 'ue' and pos > 0 and text[pos - 1] in ('a', 'e', 'ä', 'o', 'ö'):
        return False
    if tok == 'ae' and pos > 0 and text[pos - 1] in ('a', 'e', 'i', 'o', 'u'):
        return False
    return True


def generate_kurrent_variants(surname: str, include_feminine: bool = True, max_variants: int = 80) -> dict:
    """Generate Kurrentschrift/Fraktur orthographic variants, feminine -in forms, regex, and confusion alerts."""
    cleaned = surname.strip()
    if not cleaned:
        raise ValueError('Surname must be non-empty.')
    lower = cleaned.lower()

    seed_stems: list[str] = [lower]
    stripped_bases = _strip_feminine_in(lower)
    is_likely_fem = bool(stripped_bases)

    if include_feminine:
        for b in stripped_bases:
            if b not in seed_stems:
                seed_stems.append(b)
        for f_form in _add_feminine_in(lower):
            if f_form not in seed_stems:
                seed_stems.append(f_form)

    variants_lower: list[str] = []
    seen: set[str] = set()

    def add_var(v: str):
        if v and v not in seen and len(variants_lower) < max_variants:
            seen.add(v)
            variants_lower.append(v)

    for seed in seed_stems:
        add_var(seed)

    # 1-step and 2-step deterministic orthographic substitutions on each seed stem
    for seed in list(seed_stems):
        first_pass: list[str] = [seed]
        for tok, reps in TOKEN_SUB_GROUPS:
            start = 0
            while True:
                pos = seed.find(tok, start)
                if pos == -1:
                    break
                if _valid_token_match(seed, tok, pos):
                    for rep in reps:
                        if rep == tok:
                            continue
                        cand = seed[:pos] + rep + seed[pos + len(tok):]
                        add_var(cand)
                        if len(first_pass) < 30 and cand not in first_pass:
                            first_pass.append(cand)
                start = pos + len(tok)

        # Second pass for compound shifts (e.g., Müller -> Mueller + ss/dt, Weiß -> Weiss/Weisz)
        for base1 in first_pass[1:12]:
            for tok, reps in TOKEN_SUB_GROUPS[:16]:
                if tok in base1:
                    pos = base1.find(tok)
                    if _valid_token_match(base1, tok, pos):
                        for rep in reps:
                            if rep == tok:
                                continue
                            add_var(base1[:pos] + rep + base1[pos + len(tok):])

    formatted_variants = [_case_preserve(cleaned, v) for v in variants_lower]

    # Build clean case-insensitive search regex from sorted variants
    escaped = [re.escape(v) for v in sorted(formatted_variants, key=lambda x: (-len(x), x))]
    search_regex = r'\b(?:' + '|'.join(escaped) + r')\b'

    # Trigger Kurrent letter-confusion warnings relevant to the letters present
    present_lower = set(lower)
    present_exact = set(cleaned)
    warnings = []
    for rule in KURRENT_CONFUSION_RULES:
        source_set = present_exact if rule['case_sensitive'] else present_lower
        matched_letters = sorted(source_set & rule['triggers'])
        if matched_letters:
            warnings.append({
                'confusion_group': rule['group'],
                'matched_letters_in_surname': matched_letters,
                'paleography_warning': rule['warning'],
            })

    return {
        'tool': 'kurrent-variants',
        'status': 'DETERMINISTIC',
        'input_surname': cleaned,
        'detected_feminine_in_suffix': is_likely_fem,
        'feminine_stripped_base_candidates': [_case_preserve(cleaned, b) for b in stripped_bases],
        'variant_count': len(formatted_variants),
        'variants': formatted_variants,
        'search_regex': search_regex,
        'kurrent_letter_confusion_warnings': warnings,
        'paleography_tip': (
            'In 17th–19th century German/Austrian/Swiss Kirchenbücher, women frequently appear with the '
            'feminine suffix -in/-inn (e.g., Müllerin, Bäuerin, Schmidin), sometimes with added umlaut. '
            'Always search BOTH the bare surname and -in forms, and check ASCII ae/oe/ue/ss substitutions '
            'in US passenger lists and census indexes.'
        ),
    }


# ---------------------------------------------------------------------------
# 6. DETERMINISTIC: DACH Jurisdiction Router & PStG Privacy Calculator
# ---------------------------------------------------------------------------

DACH_REGIONS = {
    'prussia': {
        'name': 'Prussia (Preußen — Brandenburg, Berlin, Rhineland, Westphalia, Hanover, Schleswig-Holstein, Hesse-Nassau, Saxony Prov.)',
        'civil_registration_start': '1874-10-01 (1 October 1874 — earliest German state-wide Standesamt! Note Rhineland/left bank of Rhine began French État Civil 1798/1804 under Napoleon)',
        'privacy_law': 'Personenstandsgesetz (PStG § 5): 110 years births, 80 years marriages, 30 years deaths (open in 2026: births ≤1915, marriages ≤1945, deaths ≤1995)',
        'primary_archives': [
            'Standesamt & Landesarchiv / Kreisarchiv (post-Oct 1874 civil registers & Zweitregister duplicate books)',
            'Landesarchiv Berlin (P Rep. civil registers & Standesamt I Berlin)',
            'Archion (archion.de — paid Protestant Kirchenbücher across Berlin-Brandenburg, Hanover, Westphalia, Rhineland, EKMD)',
            'Matricula Online (data.matricula-online.eu — FREE Catholic Kirchenbücher for Münster, Paderborn, Hildesheim, Osnabrück, Cologne)',
            'Landesarchiv NRW (archive.nrw.de — Rhineland & Westphalia digitized Standesamt & Zivilstandsregister 1798–1940s)',
            'Arcinsys Hessen / Niedersachsen (arcinsys.hessen.de, arcinsys.niedersachsen.de)',
        ],
        'critical_traps': [
            'Left-bank Rhineland (Cologne, Trier, Koblenz, Aachen, Palatinate) had French-era civil registration from 1798! Do not assume church-only before 1874.',
            'In 1874–1938 Prussia, duplicates (Zweitregister / Nebenregister) were filed at the Amtsgericht/Kreisarchiv — if a town hall burned, check the Landesarchiv for the surviving Zweitregister!',
            'Hanover & Schleswig-Holstein became Prussian provinces in 1866/1867; Hesse-Nassau in 1866.',
        ],
    },
    'imperial-germany': {
        'name': 'Imperial Germany & Non-Prussian States (Bavaria, Württemberg, Baden, Hesse, Kingdom of Saxony, Thuringia, Mecklenburg, Hanseatic Cities)',
        'civil_registration_start': '1876-01-01 (1 January 1876 nationwide under Reichsgesetz; exceptions: Hamburg Dec 1865, Frankfurt 1850, Baden 1870 civil / 1810 Standesbücher, Palatinate 1798)',
        'privacy_law': 'Personenstandsgesetz (PStG § 5): 110 years births, 80 years marriages, 30 years deaths (open in 2026: births ≤1915, marriages ≤1945, deaths ≤1995)',
        'primary_archives': [
            'Matricula Online (FREE Catholic Kirchenbücher: Passau, Augsburg, Regensburg, Würzburg, Bamberg, Eichstätt, Speyer, Fulda, Mainz)',
            'Archion (paid Protestant Kirchenbücher: Bavaria/ELKB, Württemberg, Baden, Saxony, Thuringia, Mecklenburg)',
            'Baden-Württemberg Landesarchiv (landesarchiv-bw.de — FREE digitized 1810–1870 Baden Standesbücher & Auswanderer emigration files!)',
            'Staatsarchiv Hamburg (Auswandererlisten / Hamburg Passenger Lists 1850–1934; 1915–1919 WWI gap)',
            'Bremen Die Maus / Passenger Lists (1920–1939; pre-1907 Bremen lists largely pulped — check Auswanderer petitions in home state archives!)',
            'DNB / Genealogy.net Ortssippenbücher (OSB / OFB — especially dense in Baden, Württemberg, Hesse, and Palatinate)',
        ],
        'critical_traps': [
            'Baden kept state-supervised Standesbücher (by parish) starting 1810 — online FREE via Landesarchiv Baden-Württemberg!',
            'Bavaria required official emigration petitions (Auswanderungskonsens / Entlassung aus dem bayerischen Staatsverband) and Heimatrecht settlement proofs.',
            'Direct descendants may still request closed (<110/80/30 yr) Standesamt records with proof of lineage under PStG § 62.',
        ],
    },
    'eastern-territories': {
        'name': 'Former German Eastern Territories (Silesia / Schlesien, Pomerania / Pommern, East Prussia / Ostpreußen, West Prussia / Westpreußen, Posen / Provinz Posen)',
        'civil_registration_start': '1874-10-01 (Prussian Standesamt across all eastern provinces)',
        'privacy_law': 'Poland (USC / State Archives): 100 years births, 80 years marriages, 80 years deaths! Germany (Standesamt I Berlin): PStG 110 / 80 / 30 years.',
        'primary_archives': [
            'Szukaj w Archiwach (szukajwarchiwach.gov.pl — Polish State Archives FREE digitized Standesamt & parish scans; note Incapsula bot protection in automated scripts, use browser)',
            'Standesamt I in Berlin (Landesarchiv Berlin — surviving eastern Standesamt registers & Zweitregister transferred west)',
            'BaSiS / Pommerscher Greif (pommerscher-greif.de — Pomerania), Verein für Familienforschung in Ost- und Westpreußen (VFFOW), Poznan Project (poznan-project.org — 1800–1899 Posen marriages)',
            'Geneteka (geneteka.genealodzy.pl — volunteer Polish/German civil & parish index)',
            'EZAB (Evangelisches Zentralarchiv Berlin — Protestant church books from former eastern provinces; also via Archion)',
            'Matricula Online (select Silesian registers incl. Breslau/Wrocław Elisabeth- & Bernhardin-Kirche)',
            'Bundesarchiv Lastenausgleich (Bayreuth — WWII expellees / Heimatortskarteien / HOK by Kirchlicher Suchdienst!)',
        ],
        'critical_traps': [
            'NEVER stop because a town moved to Poland, Russia (Kaliningrad), or Lithuania (Memel): most Standesamt books survived locally in Polish State Archives (Archiwum Państwowe) OR in Standesamt I Berlin!',
            'Check BOTH German and Polish/Russian town names (e.g., Breslau→Wrocław, Stettin→Szczecin, Danzig→Gdańsk, Posen→Poznań, Königsberg→Kaliningrad).',
            'Heimatortskarteien (HOK — 1950s card index of 17+ million eastern expellees by pre-1945 street address) sit at Lastenausgleichsarchiv Bayreuth & FamilySearch!',
        ],
    },
    'austria-bohemia': {
        'name': 'Austria, Bohemia, Moravia, Sudetenland & Habsburg Crownlands',
        'civil_registration_start': 'Parish registers (Matriken) served as state vital records until 1938 (Austria/Sudetenland) or 1949 (Czechoslovakia)! Early civil Notzivilehe 1870+ in Austria; Jewish Matriken 1784+.',
        'privacy_law': 'Austria PStG: 100 years births, 75 years marriages, 30 years deaths. Czechia: 100 years births, 75 years marriages/deaths.',
        'primary_archives': [
            'Matricula Online (data.matricula-online.eu — FREE complete Catholic Matriken for Vienna, Lower/Upper Austria, Salzburg, Styria, Carinthia, Tyrol, Vorarlberg, Burgenland)',
            'ANNO (anno.onb.ac.at — Austrian National Library historic newspapers, obituaries/Todesanzeigen, Reichspost, Neue Freie Presse)',
            'GenTeam.at (FREE Austrian/Bohemian/Moravian index — Vienna Catholic & Jewish indices, Wiener Meldezettel, Todesanzeigen)',
            'Czech Regional Digital Archives (100% FREE scans!): Porta Fontium (Plzeň/West Bohemia), SOA Litoměřice (North Bohemia/Sudetenland), Acta Publica (Brno/Moravia), DigiArchiv (Třeboň/South Bohemia), eBadatelna (Prague/Central Bohemia), Vademecum (Opava/Silesia), Zámrsk (East Bohemia)',
            'Lehmann’s Wiener Adressbuch (digital.wienbibliothek.at) & WStLA Wiener Meldezettel',
            'DÖW (doew.at — Austrian Nazi-era victims) & German Wikisource BLKÖ (Biographisches Lexikon des Kaiserthums Oesterreich)',
        ],
        'critical_traps': [
            'Before 1938, there was NO secular Standesamt for Catholics/Protestants in Austria — the priest WAS the civil registrar! Search Matricula first.',
            'House numbers (Konskriptionsnummer / Hausnummer) in Austrian/Bohemian Matriken track exact farms/dwellings across generations.',
            'US manifests saying "Austria" before 1918 frequently mean Galicia (Poland/Ukraine), Bohemia/Moravia (Czechia), Bukovina, or Hungary.',
        ],
    },
    'switzerland': {
        'name': 'Switzerland (Schweiz / Suisse / Svizzera — 26 Cantons)',
        'civil_registration_start': '1876-01-01 (Federal Zivilstandsamt nationwide); 1798–1803 Helvetic & select cantonal registers earlier (e.g., Geneva/Vaud/Bern Chorgerichtsmanuale & Taufrodel from 1528!)',
        'privacy_law': 'Swiss Civil Code (ZGB) / ZStV: Strict privacy — generally 100–120 years for births, 100 years marriages, 30–70 years deaths (varies by Canton); direct descendants may request Familienregister extracts.',
        'primary_archives': [
            'BÜRGERORT / HEIMATORT SUPERPOWER: Every Swiss citizen belongs to a hereditary Place of Origin (Bürgerort / Heimatort) — NOT necessarily their birthplace!',
            'Familiennamenbuch der Schweiz / Register of Swiss Surnames (hls-dhs-dss.ch/famn/ — maps every pre-1962 Swiss surname to its exact Bürgerort municipalities!)',
            'Historisches Lexikon der Schweiz (hls-dhs-dss.ch — authoritative historical & family articles in DE/FR/IT)',
            'Cantonal Staatsarchive (e.g., Staatsarchiv Bern — FREE digitized Kirchenbücher / Rodel!; Staatsarchiv Zürich; Staatsarchiv Basel-Stadt; Archives cantonales vaudoises)',
            'Swisstopo / GeoAdmin (api3.geo.admin.ch — official BFS municipality numbers & historical Gemeindefusionen)',
            'Zivilstandsamt Familienregister (1876+ linked multi-generation family sheets stored by Bürgerort!)',
        ],
        'critical_traps': [
            'NEVER confuse Geburtsort (birthplace) or Wohnort (residence) with Bürgerort / Heimatort (Place of Origin)! Even if a family lived in Basel or Zurich for three generations, all vital events were reported back to their ancestral Bürgerort.',
            'Check Gemeindefusionen (municipality mergers) via BFS numbers before searching modern Zivilstandskreise.',
            'Bernese & Swiss Anabaptist/Mennonite emigrants appear in Täuferrodel and Auswanderungsrödel (emigration tax lists — Manumission / Abzug).',
        ],
    },
    'alsace-lorraine': {
        'name': 'Alsace-Lorraine (Elsass-Lothringen — Bas-Rhin, Haut-Rhin, Moselle)',
        'civil_registration_start': '1792-09-20 (French État Civil — 20 September 1792! Continuous through German Reichsland period 1871–1918 and French return 1918+)',
        'privacy_law': 'French Code du patrimoine: 75 years for births & marriages (online scans generally capped ~1920–1940s); deaths open immediately (INSEE deaths 1970+ free!).',
        'primary_archives': [
            'Archives d’Alsace — Bas-Rhin (archives.bas-rhin.fr / Adeloch — FREE digitized État Civil 1792–1912 + parish books!)',
            'Archives d’Alsace — Haut-Rhin (archives.haut-rhin.fr — FREE digitized État Civil & Tables Décennales)',
            'Archives Départementales de la Moselle (archives57.com — FREE État Civil & parish registers)',
            'Tables Décennales (10-year alphabetical civil index tables 1802–1932 — fastest way to locate exact birth/marriage/death dates!)',
            'Port of Le Havre & Paris Passport / Optants 1871–1872 lists (Alsatians opting for French nationality after 1871 Franco-Prussian War!)',
        ],
        'critical_traps': [
            'Alsace-Lorraine changed nationality FOUR times (France → Germany 1871 → France 1918 → Germany 1940 → France 1945) — records from 1871–1918 are written in German Kurrentschrift under Standesamt forms, while pre-1871 and post-1918 are in French!',
            'Check the French Republican Calendar (1792–1805: Vendémiaire–Fructidor / An II–An XIV) in early État Civil books!',
            '1871–1872 Optants lists (Bulletin des Lois) record tens of thousands of families choosing French citizenship or emigrating to Paris, Algeria, and the US.',
        ],
    },
}


def compute_pstg_status(region: str, event_year: int | None, event_type: str | None) -> dict | None:
    if event_year is None or event_type is None:
        return None
    if region in ('prussia', 'imperial-germany'):
        windows = {'birth': 110, 'marriage': 80, 'death': 30}
        law = 'German Personenstandsgesetz (PStG § 5)'
    elif region == 'eastern-territories':
        windows = {'birth': 100, 'marriage': 80, 'death': 80}
        law = 'Polish Civil Status Act (100/80/80; note Standesamt I Berlin uses German PStG 110/80/30)'
    elif region == 'austria-bohemia':
        windows = {'birth': 100, 'marriage': 75, 'death': 30}
        law = 'Austrian PStG / Czech Civil Registry Act (100/75/30)'
    elif region == 'switzerland':
        windows = {'birth': 100, 'marriage': 100, 'death': 50}
        law = 'Swiss ZGB/ZStV (cantonal archive closures typically 100/100/30–70)'
    else:  # alsace-lorraine
        windows = {'birth': 75, 'marriage': 75, 'death': 0}
        law = 'French Code du patrimoine (75 yrs birth/marriage, deaths immediate)'

    req_years = windows[event_type]
    release_year = event_year + req_years
    is_open = CURRENT_YEAR >= release_year
    return {
        'law': law,
        'event_type': event_type,
        'event_year': event_year,
        'statutory_closure_years': req_years,
        'public_release_year': release_year,
        'is_publicly_open_in_2026': is_open,
        'guidance': (
            f'Publicly open as of {CURRENT_YEAR} (moved to municipal/state archive).'
            if is_open
            else f'Still under privacy closure until {release_year} (remains at local Standesamt/Zivilstandsamt; direct descendants may request with proof of lineage).'
        ),
    }


def route_dach_region(region: str, town: str, event_year: int | None, event_type: str | None) -> dict:
    """Route DACH genealogical research across Prussia, Imperial Germany, Eastern Territories, Austria/Bohemia, Switzerland, Alsace-Lorraine."""
    if region == 'all':
        return {
            'tool': 'route-dach',
            'status': 'DETERMINISTIC',
            'available_regions': list(DACH_REGIONS.keys()),
            'regions': DACH_REGIONS,
        }

    info = DACH_REGIONS[region]
    out: dict = {
        'tool': 'route-dach',
        'status': 'DETERMINISTIC',
        'region_key': region,
        'town_queried': town or None,
        'jurisdiction': info,
        'wwii_anti_myth_reminder': (
            'Do NOT assume WWII destroyed all records: check Zweitregister duplicate civil books, '
            'Kirchenbücher (Matricula/Archion), Ortssippenbücher, Melderegister resident cards, '
            'Adressbücher, and Auswanderer emigration petitions.'
        ),
    }
    pstg = compute_pstg_status(region, event_year, event_type)
    if pstg:
        out['privacy_window_check'] = pstg
    return out


# ---------------------------------------------------------------------------
# Output & CLI Argument Parser
# ---------------------------------------------------------------------------

def write_output(data: dict, output_path: str):
    data_with_meta = {
        'generated_at_utc': datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'),
        **data,
    }
    parent = os.path.dirname(os.path.abspath(output_path))
    if parent:
        os.makedirs(parent, exist_ok=True)
    with open(output_path, 'w', encoding='utf-8') as f:
        json.dump(data_with_meta, f, indent=2, ensure_ascii=False)
    print(f'Success! Data written to: {output_path}')


def main():
    parser = argparse.ArgumentParser(
        description='German, Austrian & Swiss (DACH) Genealogy Archives & Paleography CLI',
    )
    sub = parser.add_subparsers(dest='command', required=True)

    # 1. matricula
    p_mat = sub.add_parser('matricula', help='Search Matricula Online for free digitized Catholic/parish books')
    p_mat.add_argument('--place', required=True, help='Parish or town name (e.g., Salzburg, Passau, Breslau)')
    p_mat.add_argument('--diocese', default='', help='Optional diocese filter')
    p_mat.add_argument('--fetch-books', type=int, default=0, help='Fetch register book tables for top N parishes (default 0)')
    p_mat.add_argument('--limit', type=int, default=20, help='Max parishes to return (default 20)')
    p_mat.add_argument('--output', required=True, help='Output UTF-8 JSON file path')

    # 2. wikisource-bio
    p_ws = sub.add_parser('wikisource-bio', help='Search German Wikisource (ADB & BLKÖ biographies)')
    p_ws.add_argument('--query', required=True, help='Person, surname, or place query (e.g., Mozart, Goethe)')
    p_ws.add_argument('--collection', choices=['adb', 'blko', 'adb-blko', 'all'], default='adb-blko', help='Collection filter (default adb-blko)')
    p_ws.add_argument('--fetch-extracts', type=int, default=0, help='Fetch plain-text extracts for top N results (default 0)')
    p_ws.add_argument('--limit', type=int, default=15, help='Max search hits to return (default 15)')
    p_ws.add_argument('--output', required=True, help='Output UTF-8 JSON file path')

    # 3. gnd-gazetteer
    p_gnd = sub.add_parser('gnd-gazetteer', help='Query DNB GND via lobid.org + optional Swiss BFS Bürgerort check')
    p_gnd.add_argument('--name', required=True, help='Place, person, or family name (e.g., Heidelberg, Grindelwald, Fugger)')
    p_gnd.add_argument('--entity-type', choices=['place', 'person', 'family', 'all'], default='place', help='GND entity type (default place)')
    p_gnd.add_argument('--include-swiss-bfs', action='store_true', help='Also query Swiss GeoAdmin Swisstopo BFS municipality registry')
    p_gnd.add_argument('--limit', type=int, default=10, help='Max GND entries to return (default 10)')
    p_gnd.add_argument('--output', required=True, help='Output UTF-8 JSON file path')

    # 4. dnb-ofb
    p_ofb = sub.add_parser('dnb-ofb', help='Search Deutsche Nationalbibliothek SRU for Ortssippenbücher / OFB')
    p_ofb.add_argument('--place', required=True, help='Town or village name (e.g., Eppingen, Weinheim)')
    p_ofb.add_argument('--term', default='Ortssippenbuch OR Ortsfamilienbuch', help='Catalog filter term (default: Ortssippenbuch OR Ortsfamilienbuch)')
    p_ofb.add_argument('--limit', type=int, default=15, help='Max DNB records to return (default 15)')
    p_ofb.add_argument('--output', required=True, help='Output UTF-8 JSON file path')

    # 5. kurrent-variants
    p_kur = sub.add_parser('kurrent-variants', help='Generate Kurrentschrift/Fraktur variants & feminine -in forms')
    p_kur.add_argument('--surname', required=True, help='German/Austrian/Swiss surname (e.g., Müllerin, Weiß, Schaefer)')
    p_kur.add_argument('--no-feminine', action='store_true', help='Disable feminine -in/-inn suffix stripping/addition')
    p_kur.add_argument('--max-variants', type=int, default=80, help='Max variants to emit (default 80)')
    p_kur.add_argument('--output', required=True, help='Output UTF-8 JSON file path')

    # 6. route-dach
    p_rte = sub.add_parser('route-dach', help='Route DACH research by historical jurisdiction & check PStG privacy dates')
    p_rte.add_argument(
        '--region',
        choices=['prussia', 'imperial-germany', 'eastern-territories', 'austria-bohemia', 'switzerland', 'alsace-lorraine', 'all'],
        required=True,
        help='DACH jurisdiction key (or all)',
    )
    p_rte.add_argument('--town', default='', help='Optional town name for logging context')
    p_rte.add_argument('--event-year', type=int, default=None, help='Optional event year to calculate PStG privacy status')
    p_rte.add_argument('--event-type', choices=['birth', 'marriage', 'death'], default=None, help='Event type for PStG privacy check')
    p_rte.add_argument('--output', required=True, help='Output UTF-8 JSON file path')

    args = parser.parse_args()
    try:
        if args.command == 'matricula':
            data = query_matricula(args.place, args.diocese, args.fetch_books, args.limit)
        elif args.command == 'wikisource-bio':
            data = query_wikisource_bio(args.query, args.collection, args.fetch_extracts, args.limit)
        elif args.command == 'gnd-gazetteer':
            data = query_gnd_gazetteer(args.name, args.entity_type, args.include_swiss_bfs, args.limit)
        elif args.command == 'dnb-ofb':
            data = query_dnb_ofb(args.place, args.term, args.limit)
        elif args.command == 'kurrent-variants':
            data = generate_kurrent_variants(args.surname, include_feminine=not args.no_feminine, max_variants=args.max_variants)
        elif args.command == 'route-dach':
            if (args.event_year is None) != (args.event_type is None):
                raise ValueError('Provide BOTH --event-year and --event-type together, or omit both.')
            data = route_dach_region(args.region, args.town, args.event_year, args.event_type)
        else:
            sys.exit(1)
        write_output(data, args.output)
    except Exception as e:
        print(f'Error: {e}', file=sys.stderr)
        sys.exit(1)


if __name__ == '__main__':
    main()
