#!/usr/bin/env python3
# Copyright 2026 Jacob Cuthbertson (@ItsCuthulhu)
# Licensed under the Apache License, Version 2.0 (see LICENSE and NOTICE).
#
# /// script
# requires-python = ">=3.10"
# dependencies = []
# ///
"""Stdlib-only CLI for Polish, Ukrainian, Czech, Slovak, Hungarian & Central European Genealogy.

Live HTTP 200 API subcommands:
  matricula            Search Matricula Online (data.matricula-online.eu) Catholic parish registers & books
  wikidata-placenames  Resolve multilingual historical town names via Wikidata MediaWiki API
  kramerius-cz         Search Czech National Library Kramerius 5 public directories & full-text OCR
  archive-gazetteers   Search Internet Archive for Central European gazetteers, schematismuses & directories

Deterministic offline engines:
  partition-router     11-region imperial sovereignty, register language/script, privacy & archive router
  decode-vital-terms   85-term multilingual vital-record & occupation decoder + feminine suffix un-inflector

Uses cross-process fcntl 1 req/s rate limiting (/tmp/central_euro_ratelimit.lock) on all HTTP calls
and writes structured UTF-8 JSON to --output.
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
import unicodedata
from urllib import error as urllib_error
from urllib import parse as urllib_parse
from urllib import request as urllib_request

LOCK_FILE = '/tmp/central_euro_ratelimit.lock'
MIN_INTERVAL = 1.0  # strict 1 req/s ceiling across concurrent processes
CURRENT_YEAR = 2026
USER_AGENT = (
    'CentralEuroGenealogyCLI/1.0 '
    '(https://github.com/ItIsCuthNotCup/genealogy-agent-skills) Python-urllib/3.12'
)

MATRICULA_SEARCH_URL = 'https://data.matricula-online.eu/en/suchen/'
WIKIDATA_API_URL = 'https://www.wikidata.org/w/api.php'
KRAMERIUS5_SEARCH_URL = 'https://kramerius5.nkp.cz/search/api/v5.0/search'
ARCHIVE_SEARCH_URL = 'https://archive.org/advancedsearch.php'

WIKIDATA_LANGS = 'en|pl|uk|de|cs|sk|hu|ru|be|lt|hr|ro|yi|la'


class RateLimitError(Exception):
    """Raised when an upstream endpoint returns HTTP 429 after retries."""


def rate_limited_fetch(
    url: str,
    timeout: int = 30,
    retries: int = 3,
    accept: str = 'application/json, text/html, */*',
) -> str:
    """Polite cross-process fcntl-locked 1 req/s HTTP GET with exponential backoff on 429/5xx."""
    lock_dir = os.path.dirname(LOCK_FILE)
    if lock_dir:
        os.makedirs(lock_dir, exist_ok=True)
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
                'User-Agent': USER_AGENT,
                'Accept': accept,
                'Accept-Language': 'en-US,en;q=0.9,pl;q=0.8,cs;q=0.8,de;q=0.7',
            },
        )
        try:
            with urllib_request.urlopen(req, timeout=timeout) as resp:
                body = resp.read().decode('utf-8', errors='replace')
                if 'Making sure you&#39;re not a bot!' in body or '_Incapsula_Resource' in body:
                    raise RuntimeError(
                        f'Upstream anti-bot gate encountered at {url}; inspect interactively in browser without bypassing.'
                    )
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
                body_err = e.read().decode('utf-8', errors='replace')[:400]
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


def strip_accents(text: str) -> str:
    # Handle Polish Ł/ł explicitly because NFKD does not decompose stroke-L.
    text = text.replace('Ł', 'L').replace('ł', 'l')
    nfkd = unicodedata.normalize('NFKD', text)
    return ''.join(ch for ch in nfkd if not unicodedata.combining(ch))


# =============================================================================
# 1. LIVE: Matricula Online (data.matricula-online.eu/en/suchen/)
# =============================================================================
def parse_matricula_parish_books(parish_url: str) -> dict:
    """Fetch a Matricula parish page and extract register signature, type, date span & external links."""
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
        skip_hosts = (
            'enable-javascript.com',
            'icar-us.eu',
            'wikimedia.at',
            'matricula-online.eu',
            'googletagmanager.com',
        )
        for ext_m in re.finditer(r'<a[^>]+href="(https?://[^"]+)"[^>]*>(.*?)</a>', html, re.S):
            href = ext_m.group(1).strip()
            if any(h in href for h in skip_hosts):
                continue
            label = strip_tags(ext_m.group(2))
            if label:
                external_links.append({'label': label, 'url': href})

    return {'books': books, 'external_archive_links': external_links}


def cmd_matricula(args: argparse.Namespace) -> dict:
    limit = max(1, min(args.limit, 50))
    fetch_books = max(0, min(args.fetch_books, 5))
    params = {'place': args.place, 'diocese': args.diocese}
    url = MATRICULA_SEARCH_URL + '?' + urllib_parse.urlencode(params)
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
        'source': 'Matricula Online (ICARUS)',
        'status': 'VERIFIED_HTTP_200',
        'query': {'place': args.place, 'diocese': args.diocese, 'url': url},
        'coverage_note': (
            'Strongest for Silesia/Wrocław (/en/polen/breslau/), Austrian Silesia/Teschen, Austria, '
            'Slovenia, Serbia, and Bosnia-Herzegovina; for Bohemia/Moravia use regional Czech archives '
            '(DOCUMENTED) and for Galicia/Congress Poland use AGAD/Szukaj w Archiwach/Geneteka (DOCUMENTED).'
        ),
        'result_count': len(results),
        'results': results,
    }


# =============================================================================
# 2. LIVE: Wikidata MediaWiki API (Multilingual Historic Place-Name Resolver)
# =============================================================================
def _extract_wikidata_coords(claims: dict) -> dict | None:
    p625 = claims.get('P625', [])
    if not p625:
        return None
    mainsnak = p625[0].get('mainsnak', {})
    datavalue = mainsnak.get('datavalue', {})
    val = datavalue.get('value', {})
    if isinstance(val, dict) and 'latitude' in val and 'longitude' in val:
        return {'latitude': val['latitude'], 'longitude': val['longitude']}
    return None


def cmd_wikidata_placenames(args: argparse.Namespace) -> dict:
    limit = max(1, min(args.limit, 10))
    search_params = {
        'action': 'wbsearchentities',
        'search': args.place,
        'language': args.search_language,
        'uselang': 'en',
        'type': 'item',
        'format': 'json',
        'limit': limit,
    }
    search_url = WIKIDATA_API_URL + '?' + urllib_parse.urlencode(search_params)
    search_data = json.loads(rate_limited_fetch(search_url, accept='application/json'))
    hits = search_data.get('search', [])

    # Fallback: if English search returned 0 hits for a diacritic/non-English spelling, retry with pl/de/cs/uk
    fallback_lang_used = None
    if not hits and args.search_language == 'en':
        for fb_lang in ('pl', 'de', 'cs', 'uk', 'hu', 'sk'):
            fb_params = dict(search_params)
            fb_params['language'] = fb_lang
            fb_url = WIKIDATA_API_URL + '?' + urllib_parse.urlencode(fb_params)
            fb_data = json.loads(rate_limited_fetch(fb_url, accept='application/json'))
            if fb_data.get('search'):
                hits = fb_data['search']
                fallback_lang_used = fb_lang
                break

    qids = [h['id'] for h in hits if 'id' in h]
    entities_out: list[dict] = []

    if qids:
        get_params = {
            'action': 'wbgetentities',
            'ids': '|'.join(qids),
            'props': 'labels|aliases|descriptions|claims',
            'languages': WIKIDATA_LANGS,
            'format': 'json',
        }
        get_url = WIKIDATA_API_URL + '?' + urllib_parse.urlencode(get_params)
        get_data = json.loads(rate_limited_fetch(get_url, accept='application/json'))
        entities = get_data.get('entities', {})

        for qid in qids:
            ent = entities.get(qid, {})
            labels = {
                lang: obj.get('value', '')
                for lang, obj in sorted(ent.get('labels', {}).items())
                if obj.get('value')
            }
            aliases = {
                lang: [a.get('value', '') for a in arr if a.get('value')]
                for lang, arr in sorted(ent.get('aliases', {}).items())
                if arr
            }
            all_names: list[str] = []
            seen_names: set[str] = set()
            for v in labels.values():
                if v not in seen_names:
                    seen_names.add(v)
                    all_names.append(v)
            for arr in aliases.values():
                for v in arr:
                    if v not in seen_names:
                        seen_names.add(v)
                        all_names.append(v)

            desc_en = ent.get('descriptions', {}).get('en', {}).get('value', '')
            coords = _extract_wikidata_coords(ent.get('claims', {}))

            entities_out.append({
                'qid': qid,
                'wikidata_url': f'https://www.wikidata.org/wiki/{qid}',
                'description_en': desc_en,
                'coordinates': coords,
                'labels_by_language': labels,
                'historical_aliases_by_language': aliases,
                'unique_search_names': all_names,
            })

    return {
        'source': 'Wikidata MediaWiki API (wbsearchentities + wbgetentities)',
        'status': 'VERIFIED_HTTP_200',
        'query': {
            'place': args.place,
            'search_language': args.search_language,
            'fallback_language_used': fallback_lang_used,
        },
        'result_count': len(entities_out),
        'results': entities_out,
    }


# =============================================================================
# 3. LIVE: National Library of the Czech Republic Kramerius 5 API
# =============================================================================
def _escape_solr_phrase(text: str) -> str:
    return text.replace('\\', '\\\\').replace('"', '\\"')


def cmd_kramerius_cz(args: argparse.Namespace) -> dict:
    limit = max(1, min(args.limit, 30))
    phrase = _escape_solr_phrase(args.query.strip())

    if args.mode == 'ocr':
        q_parts = ['dostupnost:public', 'fedora.model:page', f'text_ocr:"{phrase}"']
        if args.title_filter:
            tf = _escape_solr_phrase(args.title_filter.strip())
            q_parts.append(f'root_title:"{tf}"')
        solr_q = ' AND '.join(q_parts)
        params = {
            'q': solr_q,
            'wt': 'json',
            'rows': limit,
            'fl': 'PID,dc.title,rok,datum_str,fedora.model,dostupnost,root_title,root_pid',
            'hl': 'true',
            'hl.fl': 'text_ocr',
            'hl.snippets': 3,
        }
    else:
        q_parts = ['dostupnost:public', '(fedora.model:monograph OR fedora.model:periodical)', f'dc.title:"{phrase}"']
        if args.title_filter:
            tf = _escape_solr_phrase(args.title_filter.strip())
            q_parts.append(f'dc.title:"{tf}"')
        solr_q = ' AND '.join(q_parts)
        params = {
            'q': solr_q,
            'wt': 'json',
            'rows': limit,
            'fl': 'PID,dc.title,dc.creator,rok,datum_str,fedora.model,dostupnost,pages_count,keywords',
        }

    url = KRAMERIUS5_SEARCH_URL + '?' + urllib_parse.urlencode(params)
    data = json.loads(rate_limited_fetch(url, accept='application/json'))
    resp = data.get('response', {})
    docs = resp.get('docs', [])
    highlighting = data.get('highlighting', {})

    results: list[dict] = []
    for d in docs:
        pid = d.get('PID', '')
        uuid_bare = pid.replace('uuid:', '') if pid.startswith('uuid:') else pid
        hl_snippets = []
        if pid in highlighting:
            raw_snips = highlighting[pid].get('text_ocr', [])
            hl_snippets = [re.sub(r'\s+', ' ', strip_tags(s)).strip() for s in raw_snips]
        entry = {
            'pid': pid,
            'model': d.get('fedora.model', ''),
            'title': d.get('dc.title', ''),
            'root_title': d.get('root_title', ''),
            'root_pid': d.get('root_pid', ''),
            'year': d.get('rok') or d.get('datum_str') or None,
            'creator': d.get('dc.creator', []),
            'pages_count': d.get('pages_count'),
            'availability': d.get('dostupnost', ''),
            'kramerius_url': f'https://kramerius5.nkp.cz/search/handle/{pid}' if pid else '',
            'ndk_url': f'https://ndk.cz/uuid/{uuid_bare}' if uuid_bare else '',
        }
        if hl_snippets:
            entry['ocr_snippets'] = hl_snippets
        results.append(entry)

    return {
        'source': 'National Library of the Czech Republic (Kramerius 5 API)',
        'status': 'VERIFIED_HTTP_200',
        'query': {'query': args.query, 'mode': args.mode, 'title_filter': args.title_filter or None, 'solr_q': solr_q},
        'total_matches': resp.get('numFound', 0),
        'result_count': len(results),
        'results': results,
    }


# =============================================================================
# 4. LIVE: Internet Archive Central European Gazetteers & Directories
# =============================================================================
IA_REGION_FILTERS = {
    'all': '',
    'galicia': '(Galicia OR Galizien OR Galicya OR Galicja OR Lemberg OR Lwów OR Krakau OR Kraków)',
    'bohemia-moravia': '(Bohemia OR Böhmen OR Moravia OR Mähren OR Prag OR Praha OR Brünn OR Brno OR Chytilův)',
    'poland': '(Poland OR Polen OR Polska OR Posen OR Poznań OR Warszawa OR Warsaw OR Królestwo Polskie)',
    'hungary-slovakia': '(Hungary OR Ungarn OR Magyarország OR Pressburg OR Pozsony OR Kaschau OR Slovakia)',
    'silesia': '(Silesia OR Schlesien OR Śląsk OR Breslau OR Wrocław OR Teschen)',
    'ukraine-volhynia': '(Ukraine OR Ruthenia OR Volhynia OR Podolia OR Bukovina OR Bukowina OR Czernowitz)',
}


def cmd_archive_gazetteers(args: argparse.Namespace) -> dict:
    limit = max(1, min(args.limit, 50))
    q_parts = [f'({args.query.strip()})']
    region_clause = IA_REGION_FILTERS.get(args.region, '')
    if region_clause:
        q_parts.append(region_clause)
    if args.year_from or args.year_to:
        y0 = args.year_from if args.year_from else '*'
        y1 = args.year_to if args.year_to else '*'
        q_parts.append(f'year:[{y0} TO {y1}]')
    q_parts.append('mediatype:texts')
    full_q = ' AND '.join(q_parts)

    params = {
        'q': full_q,
        'fl[]': ['identifier', 'title', 'creator', 'year', 'language', 'description', 'mediatype'],
        'rows': limit,
        'page': 1,
        'output': 'json',
    }
    url = ARCHIVE_SEARCH_URL + '?' + urllib_parse.urlencode(params, doseq=True)
    data = json.loads(rate_limited_fetch(url, accept='application/json'))
    resp = data.get('response', {})
    docs = resp.get('docs', [])

    results: list[dict] = []
    for d in docs:
        ident = d.get('identifier', '')
        desc = d.get('description', '')
        if isinstance(desc, list):
            desc = ' '.join(str(x) for x in desc)
        results.append({
            'identifier': ident,
            'title': d.get('title', ''),
            'creator': d.get('creator', ''),
            'year': d.get('year', ''),
            'language': d.get('language', ''),
            'description': (str(desc)[:350] + '...') if len(str(desc)) > 350 else str(desc),
            'url': f'https://archive.org/details/{ident}' if ident else '',
        })

    return {
        'source': 'Internet Archive (archive.org/advancedsearch.php)',
        'status': 'VERIFIED_HTTP_200',
        'query': {'query': args.query, 'region_filter': args.region, 'full_q': full_q},
        'total_matches': resp.get('numFound', 0),
        'result_count': len(results),
        'results': results,
    }


# =============================================================================
# 5. DETERMINISTIC: 11-Region Partition Router & Privacy Calculator
# =============================================================================
PARTITION_REGIONS = {
    'galicia': {
        'label': 'Galicia & Lodomeria (Western & Eastern Galicia)',
        'modern_states': ['Poland (Lesser Poland / Podkarpackie)', 'Ukraine (Lviv, Ivano-Frankivsk, Ternopil Oblasts)'],
        'timeline': [
            (0, 1771, 'Polish-Lithuanian Commonwealth (Ruthenian, Belz, Kraków, Sandomierz Voivodeships)',
             'Latin (Roman Catholic), Church Slavonic/Polish (Greek Catholic / Uniate), Hebrew/Yiddish (kahal).',
             'Ecclesiastical parish registers only (Council of Trent mandates 1563+; earliest survivors ~1600s).'),
            (1772, 1867, 'Austrian Empire / Habsburg Kingdom of Galicia and Lodomeria (after 1st Partition 1772; Kraków annexed 1846)',
             'Latin (columns & vital entries) with German or Polish pre-printed headings; Jewish records in German/Polish; Greek Catholic in Latin/Polish/Church Slavonic; Austrian Josephinian house numbers (Hausnummer) mandatory from 1770s/1784.',
             'Imperial Decree of Joseph II (1784): Parish priests (Roman Catholic, Greek Catholic, Protestant) AND Jewish rabbinical registrars acted as official state vital registrars using standardized Hausnummer columns. No separate secular civil registry existed.'),
            (1868, 1918, 'Austro-Hungarian Empire — Cisleithania (Autonomous Crownland of Galicia and Lodomeria)',
             'Latin (Catholic), Polish/German/Ukrainian (Rusyn) headings; Jewish *Metryki izraelickie* kept in Polish/German; Austrian *Hausnummer* on every entry.',
             'Parish & Jewish communal *Metryki* remained legal state vital records throughout Austro-Hungarian rule until 1918.'),
            (1919, 1939, 'Second Polish Republic (Lwów, Stanisławów, Tarnopol, Kraków Voivodeships)',
             'Polish & Latin (Roman Catholic), Polish/Ukrainian (Greek Catholic), Polish (Jewish).',
             'In former Austrian Galicia, parish & Jewish communal offices continued acting as civil registrars until 1946.'),
            (1940, 1945, 'WWII Occupation: Western Galicia in German General Government; Eastern Galicia in Soviet Ukrainian SSR (1939–41) & Distrikt Galizien (1941–44)',
             'German / Polish / Ukrainian / Russian.',
             'Extreme disruption; many Eastern Galician Roman Catholic parish books evacuated west in 1944–46 ("Zabużański" collections).'),
            (1946, 9999, 'Post-WWII Split: Western Galicia (Poland) / Eastern Galicia (Ukrainian SSR -> Ukraine 1991+)',
             'Polish (west of Bug/San) / Ukrainian & Russian (east of San in Soviet Ukraine, Ukrainian since 1991).',
             'Poland introduced universal secular USC (*Urząd Stanu Cywilnego*) on 1 Jan 1946; USSR/Ukraine used secular ZAGS (*ЗАГС*) from 1940s onward.'),
        ],
        'privacy_rules': {
            'poland_standard': {'birth': 100, 'marriage': 80, 'death': 80, 'notes': 'Polish Civil Acts Law (Prawo o aktach stanu cywilnego): 100 yrs births, 80 yrs marriages/deaths.'},
            'ukraine_standard': {'birth': 75, 'marriage': 75, 'death': 75, 'notes': 'Ukraine archival privacy ceiling: 75 years for restricted personal civil records.'},
        },
        'border_transfers': (
            'CRITICAL ZABUŻAŃSKI RULE: Post-1945, Polish parishes east of the Bug/San rivers (Lwów, Stanisławów, Tarnopol archdioceses) '
            'evacuated thousands of Roman Catholic metrical books to Poland. Pre-1945 originals sit in **AGAD Warsaw (Fond 301)** and '
            'regional diocesan archives (Lubaczów, Przemyśl, Wrocław, Kraków), while civil duplicates & post-1900 books are at **USC Warszawa-Śródmieście (Zabużańskie)**. '
            'Greek Catholic & Jewish books from Eastern Galicia mostly stayed in **TsDIAL (Central State Historical Archive in Lviv)** and oblast archives.'
        ),
        'archives': [
            {'name': 'AGAD Warsaw — Zabużański Fond 301 (Eastern Galicia RC & Jewish Metryki)', 'url': 'https://agad.gov.pl/', 'status': 'DOCUMENTED'},
            {'name': 'Szukaj w Archiwach (Polish State Archives — Western Galicia & AGAD scans)', 'url': 'https://www.szukajwarchiwach.gov.pl/', 'status': 'DOCUMENTED (Incapsula WAF — open in browser)'},
            {'name': 'Geneteka (PTG indexed Galician parishes)', 'url': 'https://geneteka.genealodzy.pl/', 'status': 'DOCUMENTED (Interactive HTML)'},
            {'name': 'TsDIAL Lviv (Central State Historical Archive of Ukraine in Lviv — Greek Catholic & Jewish)', 'url': 'https://tsdial.archives.gov.ua/', 'status': 'DOCUMENTED'},
            {'name': 'Internet Archive (Galician Schematismuses & Skorowidz)', 'cli': 'archive-gazetteers', 'status': 'VERIFIED'},
            {'name': 'Wikidata Multilingual Place-Name Resolver', 'cli': 'wikidata-placenames', 'status': 'VERIFIED'},
        ],
        'traps': [
            'Austrian *Hausnummer* (house number) is a Rosetta Stone: track families across births/marriages/deaths by house number when surnames repeat!',
            'Do NOT conflate Roman Catholic (*rz.-kat.*), Greek Catholic (*gr.-kat.*), and Orthodox books in the same Galician village; intermarriage across rites followed strict gender-of-child baptismal rules.',
            'US manifests saying "Austria" or "Poland" for 1880–1914 emigrants overwhelmingly mean Galicia.',
        ],
    },
    'congress-poland': {
        'label': 'Congress Poland (Kingdom of Poland / Former Russian Partition)',
        'modern_states': ['Central & Eastern Poland (Warsaw, Łódź, Lublin, Kielce, Białystok/Suwałki, Kalisz, Radom)'],
        'timeline': [
            (0, 1794, 'Polish-Lithuanian Commonwealth (Crown of Poland)',
             'Latin (Roman Catholic parishes), Polish/Latin.',
             'Ecclesiastical parish registers only (earliest survivors ~1600s).'),
            (1795, 1806, 'Third Partition — Prussian (South/New East Prussia) & Austrian (West Galicia) rule',
             'Latin / German / Polish.',
             'Ecclesiastical registers; Prussian/Austrian administrative oversight.'),
            (1807, 1814, 'Duchy of Warsaw (Napoleonic client state)',
             'Polish (Napoleonic Civil Code vital acts in narrative paragraph form!).',
             'BREAKTHROUGH: Napoleonic Code introduced mandatory **civil-style vital registration in 1808** (*Akta Stanu Cywilnego*), administered initially by Catholic priests acting as civil officers (*Urzędnik Stanu Cywilnego*) for ALL confessions (including Jews until 1826)!'),
            (1815, 1867, 'Congress Kingdom of Poland (Russian Empire personal union; Polish administration)',
             'Polish (Latin alphabet, narrative Napoleonic paragraph format — NOT tabular!).',
             'Civil-parish hybrid registers (*Akta Stanu Cywilnego*): Catholic, Protestant, and separate Jewish civil books (1826+).'),
            (1868, 1917, 'Russian Empire — Vistula Land (*Privislinsky Krai*) after 1863 January Uprising',
             'RUSSIAN CYRILLIC ONLY! (Even Roman Catholic, Lutheran, and Jewish vital registers were written in handwritten Russian Cyrillic from **1868** through WWI!)',
             'Civil-parish hybrid *Akta Stanu Cywilnego* in Russian Cyrillic; names transliterated phonetically into Cyrillic (e.g., Szczepański -> Щепанский).'),
            (1918, 1939, 'Second Polish Republic (Central Poland)',
             'Polish (Latin alphabet).',
             'Pre-1946 civil-parish hybrid continued in former Congress Poland.'),
            (1940, 1945, 'German General Government / Warthegau occupation',
             'German / Polish.',
             'Severe Warsaw archival losses during the 1944 Warsaw Uprising; check surviving duplicates sent to district courts.'),
            (1946, 9999, 'Poland (universal secular USC)',
             'Polish.',
             'Secular *Urząd Stanu Cywilnego* (USC) nationwide from 1 Jan 1946.'),
        ],
        'privacy_rules': {
            'poland_standard': {'birth': 100, 'marriage': 80, 'death': 80, 'notes': '100 yrs births, 80 yrs marriages, 80 yrs deaths. Books past closure transfer to Polish State Archives (AP) and appear on Szukaj w Archiwach.'},
        },
        'border_transfers': (
            'Congress Poland parish books from the eastern Suwałki/Grodno/Chełm/Białystok borderlands occasionally sit in Lithuanian (LVIA) or Belarusian (NIAB Grodno) archives; '
            '1944 Warsaw Uprising destroyed many central Warsaw parish/civil books, though surviving duplicates and *Księgi Ludności Stałej* (permanent population books!) survive in regional branches.'
        ),
        'archives': [
            {'name': 'Szukaj w Archiwach (Polish State Archives)', 'url': 'https://www.szukajwarchiwach.gov.pl/', 'status': 'DOCUMENTED (Incapsula WAF — open in browser)'},
            {'name': 'Geneteka (PTG — massive Congress Poland & 1868–1917 Cyrillic indexing!)', 'url': 'https://geneteka.genealodzy.pl/', 'status': 'DOCUMENTED (Interactive HTML)'},
            {'name': 'Metryki Genealodzy (direct scan mirrors)', 'url': 'https://metryki.genealodzy.pl/', 'status': 'DOCUMENTED'},
            {'name': 'Wikidata Multilingual Place-Name Resolver', 'cli': 'wikidata-placenames', 'status': 'VERIFIED'},
        ],
        'traps': [
            '1868 RUSSIAN CYRILLIC SWITCH: Every Roman Catholic, Protestant, and Jewish record in Congress Poland from 1868–1917 is in handwritten Russian Cyrillic — NOT Polish or Latin!',
            'Napoleonic narrative format (1808–1945): No tidy columns! Ages, house numbers, occupations, and mothers’ maiden names are buried inside long prose paragraphs (dates often written out in words!).',
            'Watch out for Julian vs. Gregorian **double-dating** (12-day gap 1800–1899, 13-day gap 1900+) in late-19th-century Russian-era entries: e.g., *10/22 мая*.',
        ],
    },
    'prussian-posen-silesia': {
        'label': 'Prussian Partition — Posen (Wielkopolska), Silesia, Pomerania, West & East Prussia',
        'modern_states': ['Western & Northern Poland (Poznań, Wrocław, Gdańsk, Szczecin, Katowice, Bydgoszcz, Olsztyn)', 'Russia (Kaliningrad Oblast)'],
        'timeline': [
            (0, 1771, 'Polish-Lithuanian Commonwealth (Royal Prussia / Greater Poland) & Habsburg Silesia (to 1742)',
             'Latin (Catholic), German (Protestant), Polish.',
             'Ecclesiastical parish registers only.'),
            (1742, 1873, 'Kingdom of Prussia (Silesia 1742+, West Prussia/Netze 1772, Posen 1793/1815)',
             'Latin or Polish (Catholic *Kirchenbücher*), German *Kurrentschrift* (Protestant & state *Duplikate*).',
             'Church registers + Prussian court duplicates (*Kirchenbuchduplikate* ~1794–1874).'),
            (1874, 1918, 'German Empire — Kingdom of Prussia (*Preußen*)',
             'German *Kurrentschrift* on standardized printed *Standesamt* forms!',
             'UNIVERSAL SECULAR CIVIL REGISTRATION began **1 October 1874** (*Standesamt*) across all Prussian provinces — recording exact parent names, mother’s maiden name, and *Zweitregister* duplicates!'),
            (1919, 1939, 'Interwar Split: Second Polish Republic (Posen/Pomorze/Eastern Upper Silesia) vs. Weimar/Nazi Germany (Lower Silesia, Western Pomerania, East Prussia)',
             'Polish (in II RP territories) / German (in Germany & Danzig Free City).',
             'Polish-held ex-Prussian territories kept the Prussian secular *Standesamt* / USC system continuously!'),
            (1940, 1945, 'WWII (Warthegau, Danzig-Westpreußen, Schlesien, Ostpreußen)',
             'German.',
             '1945 evacuations sent many eastern *Standesamt* books westward to **Standesamt I in Berlin**; others remained in Polish State Archives.'),
            (1946, 9999, 'Poland (Recovered Territories & Wielkopolska) / Kaliningrad',
             'Polish (or Russian in Kaliningrad).',
             'Surviving Prussian *Standesamt* books sit in Polish State Archives (*Archiwum Państwowe*) OR *Standesamt I in Berlin*.'),
        ],
        'privacy_rules': {
            'poland_standard': {'birth': 100, 'marriage': 80, 'death': 80, 'notes': 'Books held in Poland follow 100/80/80 yrs.'},
            'germany_standesamt_i': {'birth': 110, 'marriage': 80, 'death': 30, 'notes': 'Records evacuated to Standesamt I in Berlin follow German PStG 110/80/30 yrs.'},
        },
        'border_transfers': (
            'Records from Posen, Silesia, Pomerania, and East/West Prussia did NOT all burn! They split between Polish State Archives '
            '(via Szukaj w Archiwach, BaSIA, Poznan Project) and **Standesamt I in Berlin** / **EZAB Berlin** (Evangelical) / **Heimatortskarteien (HOK) Bayreuth** (17M+ expellee cards).'
        ),
        'archives': [
            {'name': 'Matricula Online (/en/polen/breslau/ — FREE Wrocław/Silesia & Teschen registers)', 'cli': 'matricula', 'status': 'VERIFIED'},
            {'name': 'Wikidata Multilingual Place-Name Resolver (German <-> Polish town names)', 'cli': 'wikidata-placenames', 'status': 'VERIFIED'},
            {'name': 'BaSIA (Wielkopolska / Posen indexed scans)', 'url': 'https://www.basia.famula.pl/', 'status': 'DOCUMENTED'},
            {'name': 'Szukaj w Archiwach (Polish State Archives — Prussian Standesamt)', 'url': 'https://www.szukajwarchiwach.gov.pl/', 'status': 'DOCUMENTED (Incapsula WAF)'},
            {'name': 'Geneteka & Pommerscher Greif', 'url': 'https://geneteka.genealodzy.pl/', 'status': 'DOCUMENTED'},
            {'name': 'Standesamt I in Berlin / EZAB / Bundesarchiv Bayreuth (HOK)', 'url': 'https://www.berlin.de/labo/buergerdienste/standesamt-i-in-berlin/', 'status': 'DOCUMENTED'},
        ],
        'traps': [
            'Always search **BOTH** the German name (*Breslau, Posen, Bromberg, Kattowitz, Danzig, Stettin*) AND the Polish name (*Wrocław, Poznań, Bydgoszcz, Katowice, Gdańsk, Szczecin*).',
            '1 Oct 1874 Prussian *Standesamt* start is 15 months EARLIER than the rest of Imperial Germany (1 Jan 1876)!',
            'In *Kurrentschrift*, watch out for *u*-bows and feminine `-in` suffixes on pre-1874 German Protestant entries.',
        ],
    },
    'bohemia-moravia': {
        'label': 'Bohemia, Moravia & Czech Silesia (Czech Lands)',
        'modern_states': ['Czech Republic'],
        'timeline': [
            (0, 1783, 'Lands of the Bohemian Crown (Habsburg Monarchy)',
             'Latin, Czech, or German *Kurrentschrift* (mixed by parish/era; post-1620 Counter-Reformation Catholic monopoly until 1781 Patent of Toleration).',
             'Ecclesiastical parish registers (*matriky*); Land Cadastres (*Berní rula* 1654, *Tereziánský katastr*) & *Soupis poddaných podle víry* (1651).'),
            (1784, 1867, 'Austrian Empire (Kingdom of Bohemia, Margraviate of Moravia, Duchy of Upper & Lower Silesia)',
             'German *Kurrentschrift* (dominant administrative/Sudeten) or Czech (or Latin earlier); Austrian Josephinian house numbers (*čísla popisná / Hausnummern*) mandatory!',
             'Parish *matriky* (Catholic, tolerated Protestant 1781+, Jewish *židovské matriky*) served as official state vital records.'),
            (1868, 1918, 'Austro-Hungarian Empire — Cisleithania (Bohemia, Moravia, Austrian Silesia)',
             'Czech or German (depending on parish/municipality language); *čísla popisná* house numbers universal.',
             'Parish *matriky* remained legal state vital records; limited secular civil registry (*občanské matriky*) introduced 1870 only for unchurched/mixed cases.'),
            (1918, 1938, 'First Czechoslovak Republic',
             'Czech (or German in Sudetenland).',
             'Parish *matriky* remained valid alongside municipal civil registries.'),
            (1938, 1945, 'Protectorate of Bohemia and Moravia / Reichsgau Sudetenland',
             'German & Czech.',
             'Sudetenland switched to German *Standesamt* in 1938; Protectorate kept *matriky* + German occupational records.'),
            (1945, 9999, 'Czechoslovakia (1945–1992) -> Czech Republic (1993+)',
             'Czech.',
             'Church *matriky* stripped of civil status on **1 January 1950** (Law 268/1949); universal municipal *matriční úřad* thereafter.'),
        ],
        'privacy_rules': {
            'czechia_standard': {
                'birth': 100,
                'marriage': 75,
                'death': 75,
                'notes': 'Czech Act on Vital Registers (301/2000 Sb.): 100 yrs births, 75 yrs marriages, 75 yrs deaths (note: 30 yrs archival restriction on certain non-vital personal files, and Czech regional archives release entire *matrika* volumes only once the LAST entry in the book clears 100/75 yrs!).',
            },
        },
        'border_transfers': (
            'Czechia has **7 regional state archives** (SOA Prague, Třeboň, Plzeň, Litoměřice, Hradec Králové/Zámrsk, MZA Brno, ZA Opava) that digitized nearly 100% of surviving *matriky* FREE online! '
            'Because books only move from local municipal *matriční úřad* to the regional SOA once the *newest* entry in a multi-decade book clears 100/75 yrs, a birth from 1895 in a book spanning 1890–1935 may still sit at the town hall!'
        ),
        'archives': [
            {'name': 'Kramerius 5 — National Library of the Czech Republic (Chytilův adresář, místopis, full-text OCR)', 'cli': 'kramerius-cz', 'status': 'VERIFIED'},
            {'name': 'Matricula Online (Austrian Silesia / Teschen & border parishes)', 'cli': 'matricula', 'status': 'VERIFIED'},
            {'name': 'Wikidata Multilingual Place-Name Resolver (Czech <-> German town names)', 'cli': 'wikidata-placenames', 'status': 'VERIFIED'},
            {'name': 'MZA Brno — ActaPublica (Moravia)', 'url': 'https://www.mza.cz/actapublica/', 'status': 'DOCUMENTED (Interactive web portal)'},
            {'name': 'Porta Fontium (Plzeň / West Bohemia & Bavaria)', 'url': 'https://www.portafontium.eu/', 'status': 'DOCUMENTED (Open in browser; strict SSL chain)'},
            {'name': 'eBadatelna SOA Praha (Central Bohemia)', 'url': 'https://ebadatelna.soapraha.cz/', 'status': 'DOCUMENTED (Apache Wicket session portal)'},
            {'name': 'DigiArchiv Třeboň / SOA Litoměřice / Vademecum Opava / Zámrsk', 'url': 'https://digi.ceskearchivy.cz/', 'status': 'DOCUMENTED'},
        ],
        'traps': [
            'THE WHOLE-BOOK CLOSURE TRAP: If a birth book runs 1885–1938, the ENTIRE book remains at the local town hall (*matriční úřad*) until 2039 — even the 1885 births!',
            'CZECH FEMININE `-ová` / `-á` SUFFIXES: *Marie Nováková* is born to/married to *Novák* (and *Novotná* to *Novotný*) — strip `-ová` when indexing male lines or searching US manifests!',
            'SUDETEN GERMAN PLACE NAMES: Always map *Budweis ↔ České Budějovice*, *Pilsen ↔ Plzeň*, *Brünn ↔ Brno*, *Olmütz ↔ Olomouc*, *Reichenberg ↔ Liberec* via `wikidata-placenames`.',
        ],
    },
    'slovakia-upper-hungary': {
        'label': 'Slovakia (Upper Hungary / Felvidék)',
        'modern_states': ['Slovakia'],
        'timeline': [
            (0, 1840, 'Kingdom of Hungary (Habsburg Upper Hungary / Felvidék)',
             'LATIN (dominant Catholic/church register language until ~1840s!), German (mining/Spiš towns), or early Slovak/Biblical Czech (*bibličtina* in Lutheran books).',
             'Ecclesiastical parish registers only (kept in Slovak State Regional Archives — *Štátny archív*).'),
            (1841, 1894, 'Kingdom of Hungary (1848 Revolution, Neo-Absolutism, 1867 Compromise — Transleithania)',
             'HUNGARIAN (Magyarization shift from Latin to Hungarian in 1840s–1890s; occasional Latin, German, or Slovak in Lutheran/Greek Catholic books).',
             'Church registers acted as state vital records; Hungarian **surname-first** order appears in Hungarian-language entries!'),
            (1895, 1918, 'Kingdom of Hungary — Universal State Civil Registration',
             'HUNGARIAN ONLY (standardized state civil printed columns; surname FIRST!).',
             'UNIVERSAL SECULAR CIVIL REGISTRATION began **1 October 1895** (*állami anyakönyvek*) across ALL of Upper Hungary/Slovakia!'),
            (1918, 1938, 'First Czechoslovak Republic (Slovakia)',
             'Slovak (and Hungarian in southern districts).',
             'Secular municipal civil registration alongside church books.'),
            (1939, 1945, 'First Slovak Republic (and 1938 First Vienna Award southern strip returned temporarily to Hungary)',
             'Slovak (or Hungarian in Vienna Award southern belt).',
             'Southern towns (Košice/Kassa, Komárno/Komárom, Nové Zámky/Érsekújvár) fell under Hungarian administration Nov 1938–1945.'),
            (1945, 9999, 'Czechoslovakia (1945–1992) -> Slovak Republic (1993+)',
             'Slovak.',
             'Secular *matričný úrad* registers.'),
        ],
        'privacy_rules': {
            'slovakia_standard': {'birth': 100, 'marriage': 100, 'death': 100, 'notes': 'Slovak archival & vital-register privacy rule: **100 years** from creation before records are open for public consultation without descendant proof (post-1895 civil books <100 yrs sit at municipal *matričný úrad*).'},
        },
        'border_transfers': (
            'Pre-1895 church books in Slovakia were centralized into **7 Slovak State Regional Archives (*Štátny archív*)** (Bratislava, Nitra, Banská Bystrica, Žilina/Bytča, Košice, Prešov, Levoča) '
            'and filmed extensively by FamilySearch (check county *župa* / *vármegye* boundaries!). 1895–1918 Hungarian civil duplicates often exist both locally in Slovakia and in Hungarian archival catalogs.'
        ),
        'archives': [
            {'name': 'Wikidata Multilingual Place-Name Resolver (Slovak <-> Hungarian <-> German towns)', 'cli': 'wikidata-placenames', 'status': 'VERIFIED'},
            {'name': 'Kramerius 5 (includes Chytilův Úplný adresář Slovenska & interwar directories)', 'cli': 'kramerius-cz', 'status': 'VERIFIED'},
            {'name': 'Slovakiana (Slovak cultural heritage portal)', 'url': 'https://www.slovakiana.sk/', 'status': 'DOCUMENTED (SPA web portal)'},
            {'name': 'FamilySearch Slovakia Church & Synagogue Books (1592–1935 free indexed/scanned w/ free login)', 'url': 'https://www.familysearch.org/', 'status': 'DOCUMENTED (Login required)'},
            {'name': 'RadixIndex (Hungarian/Upper Hungary genealogy portal)', 'url': 'https://www.radixindex.com/', 'status': 'DOCUMENTED (Interactive/subscription)'},
        ],
        'traps': [
            'THE THREE-LANGUAGE FLIP: A single Slovak parish skips from **Latin** (to ~1840s) -> **Hungarian** (~1840s–1918) -> **Slovak** (1918+)! A *Ján Kováč* becomes *Joannes Kovács* in 1830 and *Kovács János* (surname FIRST!) in 1896!',
            'Place names on US manifests: Look up Hungarian *vármegye* (county) names — *Zemplén, Sáros, Szepes, Árva, Trencsén, Pozsony, Nyitra, Abauj-Torna, Ung*!',
        ],
    },
    'subcarpathian-rus': {
        'label': 'Subcarpathian Rus (Carpathian Ruthenia / Kárpátalja / Zakarpattia)',
        'modern_states': ['Ukraine (Zakarpattia Oblast — Uzhhorod, Mukachevo, Berehove, Khust, Rakhiv)'],
        'timeline': [
            (0, 1894, 'Kingdom of Hungary (Ung, Bereg, Ugocsa, Máramaros counties — *vármegyék*)',
             'Latin, Hungarian, and Church Slavonic / Rusyn (Greek Catholic Eparchy of Mukachevo); Yiddish/Hungarian/German (Jewish).',
             'Ecclesiastical registers (Greek Catholic dominant, plus Reformed, Roman Catholic, Jewish) kept as state vital records.'),
            (1895, 1918, 'Kingdom of Hungary — Universal State Civil Registration',
             'HUNGARIAN ONLY (surname FIRST; standardized civil columns!).',
             'Mandatory secular **1 October 1895 Hungarian civil registration** (*állami anyakönyvek*) applied fully across Ung, Bereg, Ugocsa, and Máramaros!'),
            (1919, 1938, 'First Czechoslovak Republic (*Podkarpatská Rus*)',
             'Czech, Rusyn/Ukrainian, Hungarian.',
             'Czechoslovak civil & parish registration.'),
            (1939, 1944, 'Carpatho-Ukraine (March 1939) -> Re-annexed by Kingdom of Hungary',
             'Hungarian (and Rusyn).',
             '1944 Holocaust deportations devastated the region’s large Jewish community (Munkács/Mukachevo, Ungvár/Uzhhorod).'),
            (1945, 9999, 'Soviet Ukrainian SSR (1945–1991) -> Independent Ukraine (1991+)',
             'Russian / Ukrainian Cyrillic.',
             'Soviet ZAGS civil registration; pre-1945 Greek Catholic & Jewish books held in **DAZO (State Archive of Zakarpattia Oblast, Uzhhorod & Berehove)**.'),
        ],
        'privacy_rules': {
            'ukraine_standard': {'birth': 75, 'marriage': 75, 'death': 75, 'notes': 'Ukraine 75-year archival restriction on personal ZAGS records; pre-1945 books in DAZO are largely open.'},
        },
        'border_transfers': (
            'Note the 1920 Trianon / 1945 Soviet split of **Ung, Bereg, Ugocsa, and Máramaros** counties: '
            'southern portions of Ugocsa/Máramaros lie in **Romania** (Maramureș/Satu Mare), western parts of Ung/Zemplén in **Slovakia**, and the core in **Ukraine (Zakarpattia)**.'
        ),
        'archives': [
            {'name': 'Wikidata Multilingual Place-Name Resolver (Ukrainian <-> Hungarian <-> Czech <-> Yiddish)', 'cli': 'wikidata-placenames', 'status': 'VERIFIED'},
            {'name': 'DAZO (State Archive of Zakarpattia Oblast — Uzhhorod & Berehove)', 'url': 'https://dazo.gov.ua/', 'status': 'DOCUMENTED'},
            {'name': 'FamilySearch Zakarpattia / Carpatho-Rus Microfilms', 'url': 'https://www.familysearch.org/', 'status': 'DOCUMENTED (Login required)'},
        ],
        'traps': [
            'US manifests often list **"Hungary"**, **"Ruthenia"**, or **"Czechoslovakia"** for the exact same village (*Uzhhorod / Ungvár / Užhorod*, *Mukachevo / Munkács / Mukačevo*)!',
            'Greek Catholic (*görögkatolikus*) vs. Reformed (*református*) vs. Roman Catholic (*r.k.*) — never assume one parish per village.',
        ],
    },
    'volhynia-podolia': {
        'label': 'Volhynia & Podolia (Right-Bank Ukraine / Former Russian Pale & Interwar Eastern Poland)',
        'modern_states': ['Ukraine (Volyn, Rivne, Zhytomyr, Khmelnytskyi, Vinnytsia Oblasts)'],
        'timeline': [
            (0, 1792, 'Polish-Lithuanian Commonwealth (Volhynian, Podolian, Bracław Voivodeships)',
             'Latin (Roman Catholic), Polish, Church Slavonic (Uniate/Greek Catholic & Orthodox).',
             'Parish registers (early survival uneven).'),
            (1793, 1917, 'Russian Empire (Volhynian & Podolian Governorates / *Gubernii*; Pale of Settlement)',
             'RUSSIAN CYRILLIC (Orthodox *metricheskie knigi*, Jewish *ravvinat* dual Russian/Hebrew books, and post-1848/1864 Roman Catholic & German Lutheran books)! Pre-1848 Catholic books often in Latin/Polish.',
             'Russian Orthodox Consistory kept **duplicate *metricheskie knigi*** in the gubernia archive (Zhytomyr, Lutsk, Kamianets-Podilskyi) — huge survival rate!'),
            (1918, 1939, 'Interwar Partition: Western Volhynia (Wołyń Voivodeship, Poland) vs. Eastern Volhynia & Podolia (Ukrainian SSR)',
             'Polish/Latin/Ukrainian in Western Volhynia (Lutsk, Rivne, Kovel); Ukrainian/Russian Cyrillic ZAGS in Soviet Podolia/Zhytomyr.',
             '1921 Treaty of Riga split Volhynia in half!'),
            (1940, 9999, 'Ukrainian SSR (1940–1991) -> Independent Ukraine (1991+)',
             'Ukrainian / Russian Cyrillic.',
             'Pre-1945 Western Volhynian Roman Catholic books evacuated to **AGAD Warsaw (Fond 301)** & diocesan archives; Orthodox/Jewish/Lutheran books remain in **DAZhO (Zhytomyr)**, **DAVO (Lutsk)**, **DARO (Rivne)**, **DAKhO (Khmelnytskyi)**, **DAVnO (Vinnytsia)**, and **TsDIAK (Kyiv)**.'),
        ],
        'privacy_rules': {
            'ukraine_standard': {'birth': 75, 'marriage': 75, 'death': 75, 'notes': '75-year archival closure on ZAGS records in Ukraine; Polish Zabużański Fond 301 follows Poland 100/80/80 yrs.'},
        },
        'border_transfers': (
            'WESTERN VOLHYNIA ZABUŻAŃSKI SPLIT: Roman Catholic parish books from pre-1939 Wołyń Voivodeship (Łuck/Lutsk diocese) were largely evacuated to Poland (**AGAD Warsaw / Przemyśl / Lublin**) or survive in Lutsk/Rivne/Zhytomyr; '
            'Volhynian German Lutheran records (e.g., Zhitomir/Heimtal/Kostopol) sit heavily in **St. Petersburg Consistory microfilms (FamilySearch)** and **DAZhO**.'
        ),
        'archives': [
            {'name': 'TsDIAK Kyiv & Regional Ukrainian Archives (Zhytomyr DAZhO, Vinnytsia DAVnO, Lutsk DAVO)', 'url': 'https://cdiak.archives.gov.ua/', 'status': 'DOCUMENTED'},
            {'name': 'AGAD Warsaw Fond 301 (Western Volhynia RC Zabużański)', 'url': 'https://agad.gov.pl/', 'status': 'DOCUMENTED'},
            {'name': 'Wikidata Multilingual Place-Name Resolver', 'cli': 'wikidata-placenames', 'status': 'VERIFIED'},
        ],
        'traps': [
            'JULIAN CALENDAR TRAP (OLD STYLE): Russian Empire Orthodox, Catholic, and Jewish records used the **Julian calendar** (+12 days in 1800–1899, +13 days in 1900–1917 to convert to Gregorian!).',
            'Orthodox *metricheskie knigi* omit mothers’ maiden names! Trace the marriage entry (which names the bride’s father) or *ispovednye rospisi* (confessional lists) & *revizskie skazki* (tax/revision lists).',
        ],
    },
    'hungary': {
        'label': 'Hungary (Kingdom of Hungary / Transleithania & Post-Trianon Hungary)',
        'modern_states': ['Hungary'],
        'timeline': [
            (0, 1894, 'Kingdom of Hungary (Habsburg / Austro-Hungarian Transleithania from 1867)',
             'LATIN (to ~1840s in Catholic books), HUNGARIAN (1840s+), German (Danube Swabian/urban), Slovak/Serbian/Romanian in minority parishes.',
             'Confessional church & Jewish registers served as state vital records; national **1828 Land Census** & **1869 Hungarian Census** survive selectively.'),
            (1895, 1919, 'Kingdom of Hungary — Universal State Civil Registration',
             'HUNGARIAN ONLY (surname FIRST!).',
             'LANDMARK START: **1 October 1895** universal secular state civil registration (*állami anyakönyvek*) — extraordinarily rich records naming parents’ birthplaces, ages, religions, occupations, and addresses!'),
            (1920, 9999, 'Post-Trianon Hungary (1920–present)',
             'Hungarian (surname FIRST!).',
             'Secular municipal *anyakönyv* registration; 1895–1980 civil registers extensively filmed by FamilySearch.'),
        ],
        'privacy_rules': {
            'hungary_standard': {
                'birth': 90,
                'marriage': 60,
                'death': 30,
                'notes': 'Hungarian Civil Registry Act (2010/I / archival 90/60/30 rules — 90 yrs after birth, 60 yrs after marriage, 30 yrs after death, or 130 yrs if birth date unknown).',
            },
        },
        'border_transfers': (
            'Before the **1920 Treaty of Trianon**, "Hungary" included Slovakia (*Upper Hungary*), Transylvania/Banat (*Romania*), Vojvodina (*Serbia*), Croatia-Slavonia, Burgenland (*Austria*), and Subcarpathian Rus (*Ukraine*). '
            'Always identify the historical *vármegye* (county) first!'
        ),
        'archives': [
            {'name': 'Wikidata Multilingual Place-Name Resolver (Hungarian <-> Slovak/Romanian/German)', 'cli': 'wikidata-placenames', 'status': 'VERIFIED'},
            {'name': 'Internet Archive (Hungarian Gazetteers / Magyarország helységnévtára)', 'cli': 'archive-gazetteers', 'status': 'VERIFIED'},
            {'name': 'Hungaricana (Hungarian Cultural Heritage — censuses, urbárium, archives)', 'url': 'https://archives.hungaricana.hu/', 'status': 'DOCUMENTED (HTML web portal)'},
            {'name': 'RadixIndex (Hungarian parish & civil index)', 'url': 'https://www.radixindex.com/', 'status': 'DOCUMENTED'},
            {'name': 'MACSE (Magyar Családtörténet-kutató Egyesület)', 'url': 'https://macse.hu/', 'status': 'DOCUMENTED'},
        ],
        'traps': [
            'EASTERN NAME ORDER (SURNAME FIRST): Every Hungarian register writes **FamilyName GivenName** (e.g., *Kovács István* = Surname *Kovács*, Given *István*; *Nagy Erzsébet* = Surname *Nagy*, Given *Erzsébet*).',
            'MARRIED WOMEN’S `-né` SUFFIX: *Kovács Istvánné* literally means **"Mrs. István Kovács"** — it hides her own given name and maiden surname! Look for *született* (*szül.*) = maiden name in 1895+ civil records.',
            '1895 Civil Start: Never look for pre-Oct-1895 Hungarian secular civil certificates — go straight to church/synagogue books before Oct 1895!',
        ],
    },
    'croatia-slavonia': {
        'label': 'Croatia-Slavonia & Dalmatia',
        'modern_states': ['Croatia'],
        'timeline': [
            (0, 1894, 'Kingdom of Croatia-Slavonia (Hungarian Crown) & Kingdom of Dalmatia (Austrian Cisleithania) + Military Frontier (*Vojna Krajina* to 1881)',
             'Latin (Roman Catholic), Church Slavonic/Serbian Cyrillic (Serbian Orthodox), Italian/Croatian (Dalmatia), German (Military Frontier / Slavonia).',
             'Ecclesiastical *matične knjige* (parish registers).'),
            (1895, 1918, 'Late Austro-Hungarian Split: Croatia-Slavonia vs. Međimurje/Baranja vs. Dalmatia/Istria',
             'Croatian, Hungarian (Međimurje & Baranja 1895+), Italian/German/Croatian (Dalmatia/Istria).',
             'Međimurje & Baranja (directly in Hungary proper) got **1 Oct 1895 Hungarian state civil registration**; autonomous Croatia-Slavonia & Dalmatia relied on church *matične knjige* until **1946**!'),
            (1918, 1945, 'Kingdom of Yugoslavia (1918–1941) / NDH (1941–1945)',
             'Croatian / Serbian (Latin & Cyrillic).',
             'Church *matične knjige* remained primary.'),
            (1946, 9999, 'SFR Yugoslavia (1945–1991) -> Republic of Croatia (1991+)',
             'Croatian.',
             'Universal state civil registration (*matični uredi*) enacted in **1946**; church books 1860s–1946 were confiscated into state archives (many returned or copied).'),
        ],
        'privacy_rules': {
            'croatia_standard': {'birth': 100, 'marriage': 100, 'death': 100, 'notes': 'Croatian Archives Act: personal civil/vital records generally open after 100 years (or 70 yrs after death).'},
        },
        'border_transfers': (
            'Note the 3-way Habsburg split: **Dalmatia & Istria** (Austrian Cisleithania, Italian/Croatian), **Croatia-Slavonia** (autonomous under Hungarian Crown), and **Međimurje & Baranja** (Hungarian 1895 civil books!). '
            'Also check **Military Frontier (*Vojna Krajina*)** Orthodox/Catholic registers (Lika, Banija, Kordun, Slavonia) in Zagreb (HDA) and Vienna (Kriegsarchiv).'
        ),
        'archives': [
            {'name': 'Matricula Online (select Croatian/Slavonian/Serbian/Bosnian border parishes)', 'cli': 'matricula', 'status': 'VERIFIED'},
            {'name': 'Wikidata Multilingual Place-Name Resolver (Croatian <-> Italian <-> Hungarian <-> German)', 'cli': 'wikidata-placenames', 'status': 'VERIFIED'},
            {'name': 'ARHiNET — Croatian State Archives (Hrvatski državni arhiv)', 'url': 'https://arhinet.arhiv.hr/', 'status': 'DOCUMENTED'},
            {'name': 'FamilySearch Croatia Church Books (1516–1949)', 'url': 'https://www.familysearch.org/', 'status': 'DOCUMENTED (Login required)'},
        ],
        'traps': [
            'Do NOT expect 1895 Hungarian civil registration in Zagreb or Split — only **Međimurje & Baranja** had 1895 Hungarian civil books; the rest kept church *matične knjige* until **1946**!',
            'In Dalmatia & Istria, search Italian/Venetian forms alongside Croatian (*Spalato ↔ Split*, *Ragusa ↔ Dubrovnik*, *Fiume ↔ Rijeka*, *Zara ↔ Zadar*).',
        ],
    },
    'transylvania-bukovina': {
        'label': 'Transylvania, Banat & Bukovina',
        'modern_states': ['Romania (Transylvania, Banat, Crișana, Maramureș, Southern Bukovina/Suceava)', 'Ukraine (Northern Bukovina / Chernivtsi Oblast)'],
        'timeline': [
            (0, 1774, 'Habsburg Principality of Transylvania (1699+) / Banat of Temeswar (1718+) / Principality of Moldavia (Bukovina pre-1775)',
             'Latin, Hungarian, German (Transylvanian Saxons & Banat Swabians), Church Slavonic/Romanian Cyrillic.',
             'Ecclesiastical parish registers.'),
            (1775, 1894, 'SPLIT REGIME: Transylvania/Banat (Hungarian Kingdom from 1867) vs. Austrian Duchy of Bukovina (1775–1918 Cisleithania)',
             'Transylvania/Banat: Hungarian, German, Latin, Romanian; Bukovina: German, Romanian, Ukrainian, Polish, Yiddish.',
             'Bukovina followed Austrian Cisleithanian parish-as-state rules (*Hausnummer*!), while Transylvania/Banat followed Hungarian church rules until 1895.'),
            (1895, 1918, 'Transylvania/Banat (Hungarian 1895 Civil Start) vs. Bukovina (Austrian Parish Registers to 1918)',
             'Transylvania/Banat: HUNGARIAN (1895+ universal state civil *állami anyakönyvek*); Bukovina: German/Romanian/Ukrainian/Polish parish & Jewish books.',
             'CRITICAL SPLIT: **1 October 1895** civil registration started in Transylvania & Banat (Hungary), NOT in Austrian Bukovina!'),
            (1919, 1940, 'Kingdom of Romania (Greater Romania)',
             'Romanian (Latin alphabet).',
             'Romanian civil registration (*Starea Civilă*).'),
            (1940, 9999, 'Post-WWII Split: Northern Bukovina (Chernivtsi, Ukraine) / Southern Bukovina, Transylvania & Banat (Romania)',
             'Romanian (Romania) / Ukrainian & Russian (Chernivtsi Oblast, Ukraine).',
             'Pre-1918 Chernivtsi (*Czernowitz*) Austrian parish & Jewish records sit in **DACO (State Archive of Chernivtsi Oblast)**; Transylvanian/Banat records sit in Romanian County *Arhivele Naționale*.'),
        ],
        'privacy_rules': {
            'romania_standard': {'birth': 100, 'marriage': 100, 'death': 100, 'notes': 'Romanian Civil Status Law (119/1996): 100-year transfer/closure window before civil registers move to County National Archives (*DJAN*).'},
            'ukraine_standard': {'birth': 75, 'marriage': 75, 'death': 75, 'notes': 'Northern Bukovina (Chernivtsi) follows Ukraine 75-year archival closure.'},
        },
        'border_transfers': (
            'Transylvania & Banat vs. Bukovina had **opposite imperial administrations** under Austria-Hungary! '
            'Transylvania/Banat belonged to **Hungary (Transleithania)** -> 1895 Hungarian civil registers; '
            'Bukovina belonged to **Austria (Cisleithania)** -> Austrian parish *Matriken* with *Hausnummer* until 1918, then split in 1940/1945 between Ukraine (Chernivtsi) and Romania (Suceava).'
        ),
        'archives': [
            {'name': 'Wikidata Multilingual Place-Name Resolver (Romanian <-> Hungarian <-> German <-> Ukrainian)', 'cli': 'wikidata-placenames', 'status': 'VERIFIED'},
            {'name': 'Internet Archive (Bukovina / Czernowitz / Transylvania Schematismuses & Gazetteers)', 'cli': 'archive-gazetteers', 'status': 'VERIFIED'},
            {'name': 'Arhivele Naționale ale României (Romanian National Archives)', 'url': 'https://arhivelenationale.ro/', 'status': 'DOCUMENTED'},
            {'name': 'DACO — State Archive of Chernivtsi Oblast (Northern Bukovina)', 'url': 'https://cv.archives.gov.ua/', 'status': 'DOCUMENTED'},
        ],
        'traps': [
            'Do NOT treat Bukovina and Transylvania identically! Bukovina was **Austrian** (Czernowitz, Suceava); Transylvania was **Hungarian** (Kolozsvár/Cluj, Brassó/Brașov, Temesvár/Timișoara)!',
            'Search all 3–4 language names per town: *Cluj / Kolozsvár / Klausenburg*, *Brașov / Brassó / Kronstadt*, *Chernivtsi / Czernowitz / Cernăuți / Czerniowce*.',
        ],
    },
    'lithuania-belarus': {
        'label': 'Lithuania & Belarus (Former Grand Duchy of Lithuania / Russian Northwestern Krai)',
        'modern_states': ['Lithuania', 'Belarus', 'NE Poland (Podlaskie / Suwałki)'],
        'timeline': [
            (0, 1794, 'Grand Duchy of Lithuania (Polish-Lithuanian Commonwealth)',
             'Latin (Roman Catholic), Polish, Church Slavonic/Ruthenian (Uniate & Orthodox), Hebrew/Yiddish.',
             'Parish registers & Grand Duchy *Metryka Litewska* / inventories.'),
            (1795, 1917, 'Russian Empire — Northwestern Krai (Vilna, Kovno, Grodno, Minsk, Vitebsk, Mogilev Governorates; Pale of Settlement)',
             'Latin/Polish (Catholic pre-1848/1864) -> **RUSSIAN CYRILLIC ONLY** for Catholic (post-1848/1864), Orthodox, and Jewish *metricheskie knigi*! (Note: Suwałki Governorate inside Congress Poland kept Polish until 1868, then Russian Cyrillic!)',
             'Russian Imperial confessional *metricheskie knigi* + **Revizskie Skazki** (soul tax revisions 1795–1858) + **1897 All-Russian Census** (partially surviving in Vilna/Kovno/Tobolsk)!'),
            (1918, 1939, 'Interwar Split: Republic of Lithuania (Kaunas capital) vs. Second Polish Republic (Wilno, Nowogródek, Polesie, Białystok) vs. Byelorussian SSR (Minsk)',
             'Lithuanian (Lithuania), Polish (Wilno/Nowogródek/Polesie), Belarusian/Russian Cyrillic (BSSR).',
             'Catholic/Lutheran/Jewish parish & rabbinical registers continued in interwar Lithuania and eastern Poland until 1940/1945.'),
            (1940, 9999, 'Lithuanian SSR & Byelorussian SSR (1940–1991) -> Independent Lithuania & Belarus (1991+)',
             'Lithuanian / Russian / Belarusian.',
             'Soviet ZAGS civil registration; pre-1940 books centralized in **LVIA (Vilnius)**, **NIAB Minsk**, and **NIAB Grodno** (plus selected Kresy Catholic books in **AGAD Warsaw** & Białystok).'),
        ],
        'privacy_rules': {
            'lithuania_standard': {'birth': 100, 'marriage': 100, 'death': 100, 'notes': 'Lithuania: 100 yrs from birth / 30 yrs after death (LVIA holds pre-1940 church & 1940–1945 books).'},
            'belarus_standard': {'birth': 75, 'marriage': 75, 'death': 75, 'notes': 'Belarus archival law: 75-year restriction on personal ZAGS records; pre-1917 *metricheskie knigi* in NIAB Minsk & NIAB Grodno are open.'},
        },
        'border_transfers': (
            'THE VILNA / GRODNO / MINSK TRIANGLE: Vilna Governorate spanned modern **Lithuania AND Belarus**! '
            'Records from Oshmyany, Lida, Vileyka, or Braslav may be in **LVIA (Vilnius)**, **NIAB Grodno**, or **NIAB Minsk** — AND interwar Wilno/Polesie Catholic books may have evacuated to **AGAD / Białystok / Łódź**!'
        ),
        'archives': [
            {'name': 'Wikidata Multilingual Place-Name Resolver (Lithuanian <-> Polish <-> Belarusian <-> Russian <-> Yiddish)', 'cli': 'wikidata-placenames', 'status': 'VERIFIED'},
            {'name': 'ePaveldas / LVIA Lithuanian State Historical Archives', 'url': 'https://www.epaveldas.lt/', 'status': 'DOCUMENTED'},
            {'name': 'NIAB Minsk & NIAB Grodno (National Historical Archives of Belarus)', 'url': 'https://niab.by/', 'status': 'DOCUMENTED'},
            {'name': 'Radzima.net / FamilySearch Belarus & Lithuania Metrical Books', 'url': 'https://www.familysearch.org/', 'status': 'DOCUMENTED'},
        ],
        'traps': [
            'THE 1839 POLOTSK UNIATE ABOLITION: Greek Catholic (Uniate) parishes in Belarus/Lithuania were forcibly merged into the Russian Orthodox Church in **1839** — if a family "disappears" from Catholic books around 1839, check **Orthodox** *metricheskie knigi*!',
            '1897 RUSSIAN CENSUS SURVIVAL: Unlike most of the Russian Empire where 1897 census sheets were pulped, large runs survive for **Vilna, Kovno, Grodno, and Minsk** governorates!',
            'Search Lithuanian gendered/declined surnames (*-as/-is/-us* vs *-ienė* married vs *-aitė/-utė/-ytė* unmarried daughter) alongside Polish & Russian forms!',
        ],
    },
}


def _select_timeline_slice(timeline: list[tuple[int, int, str, str, str]], year: int) -> dict:
    for y_start, y_end, sovereignty, lang_script, regime in timeline:
        if y_start <= year <= y_end:
            return {
                'period_span': f'{y_start if y_start > 0 else "pre"}-{y_end if y_end < 9999 else "present"}',
                'imperial_sovereignty': sovereignty,
                'expected_languages_and_scripts': lang_script,
                'civil_vs_ecclesiastical_regime': regime,
            }
    return {
        'period_span': 'unknown',
        'imperial_sovereignty': 'Unknown for year',
        'expected_languages_and_scripts': 'Unknown',
        'civil_vs_ecclesiastical_regime': 'Unknown',
    }


def _evaluate_privacy(privacy_rules: dict, year: int, event_type: str) -> dict:
    age = CURRENT_YEAR - year
    out: dict = {'event_year': year, 'years_elapsed_in_2026': age, 'event_type_checked': event_type, 'jurisdictions': {}}
    for jkey, rules in privacy_rules.items():
        if event_type == 'all':
            statuses = {}
            for et in ('birth', 'marriage', 'death'):
                threshold = rules[et]
                statuses[et] = {
                    'closure_years': threshold,
                    'status': 'OPEN_PUBLIC_ARCHIVE' if age > threshold else 'PRIVACY_RESTRICTED_LOCAL_OFFICE',
                    'public_release_year': year + threshold + 1,
                }
            out['jurisdictions'][jkey] = {'rules': statuses, 'notes': rules['notes']}
        else:
            threshold = rules[event_type]
            out['jurisdictions'][jkey] = {
                'closure_years': threshold,
                'status': 'OPEN_PUBLIC_ARCHIVE' if age > threshold else 'PRIVACY_RESTRICTED_LOCAL_OFFICE',
                'public_release_year': year + threshold + 1,
                'notes': rules['notes'],
            }
    return out


def cmd_partition_router(args: argparse.Namespace) -> dict:
    region = args.region
    year = args.year
    if year < 1500 or year > CURRENT_YEAR:
        raise ValueError(f'--year must be between 1500 and {CURRENT_YEAR}; got {year}.')

    info = PARTITION_REGIONS[region]
    slice_info = _select_timeline_slice(info['timeline'], year)
    privacy = _evaluate_privacy(info['privacy_rules'], year, args.event_type)

    denomination_notes = []
    if args.denomination in ('all', 'greek-catholic') and region in ('galicia', 'subcarpathian-rus', 'slovakia-upper-hungary', 'transylvania-bukovina', 'lithuania-belarus'):
        denomination_notes.append(
            'GREEK CATHOLIC (UNIATE): Kept separate *matriky / metricheskie* books from Roman Catholics! Under Austria (Galicia/Bukovina), children of mixed RC/GC marriages followed parent-by-sex rite rules (sons=father’s rite, daughters=mother’s rite).'
        )
    if args.denomination in ('all', 'jewish') and region in ('galicia', 'congress-poland', 'volhynia-podolia', 'lithuania-belarus', 'hungary', 'bohemia-moravia', 'subcarpathian-rus'):
        denomination_notes.append(
            'JEWISH VITAL RECORDS: Kept separately from Christian parishes — in Galicia/Bohemia (*židovské matriky* / *metryki izraelickie* via AGAD Fond 300 & JRI-Poland), in Congress Poland (separate civil books 1826+, Russian Cyrillic 1868+), and in the Russian Pale (dual Hebrew + Russian *ravvinat* books).'
        )
    if args.denomination in ('all', 'orthodox') and region in ('volhynia-podolia', 'lithuania-belarus', 'transylvania-bukovina', 'croatia-slavonia'):
        denomination_notes.append(
            'EASTERN ORTHODOX: Russian Empire & Balkans kept Julian-calendar Orthodox *metricheskie knigi* (often missing mother’s maiden surname — check marriage acts & confessional lists!).'
        )

    return {
        'region': region,
        'region_label': info['label'],
        'modern_states': info['modern_states'],
        'event_year': year,
        'denomination_filter': args.denomination,
        'historical_context_at_year': slice_info,
        'privacy_closure_status': privacy,
        'post_wwii_border_transfers': info['border_transfers'],
        'denomination_guidance': denomination_notes,
        'surviving_archives': info['archives'],
        'critical_traps': info['traps'],
    }


# =============================================================================
# 6. DETERMINISTIC: 85-Term Multilingual Vital-Record Decoder & Feminine Suffix Engine
# =============================================================================
VITAL_TERMS: list[dict[str, str]] = [
    # --- A. Vital Events & Column Headers (22) ---
    {'id': 'born', 'category': 'vital_events', 'english': 'born', 'latin': 'natus / nata', 'polish': 'urodzony / urodzona (ur.)', 'czech_slovak': 'narozen / narozena / narodený (nar.)', 'hungarian': 'született (szül.)', 'ukrainian_russian': 'народився / родился (narodyvsya / rodilsya)', 'german': 'geboren (geb.)'},
    {'id': 'baptized', 'category': 'vital_events', 'english': 'baptized / christened', 'latin': 'baptizatus / renatus', 'polish': 'ochrzczony / ochrzczona (ochrz.)', 'czech_slovak': 'pokřtěn / pokřtěna / pokrstený', 'hungarian': 'megkeresztelt / keresztelt', 'ukrainian_russian': 'охрещений / крещён (okhreshcheny / kreshchen)', 'german': 'getauft (get.)'},
    {'id': 'date_of_birth', 'category': 'vital_events', 'english': 'date of birth', 'latin': 'dies nativitatis', 'polish': 'data urodzenia / dzień urodzenia', 'czech_slovak': 'den narození / dátum narodenia', 'hungarian': 'születés ideje / napja', 'ukrainian_russian': 'дата народження / время рождения (data narodzhennya)', 'german': 'Geburtstag / Geburtsdatum'},
    {'id': 'date_of_baptism', 'category': 'vital_events', 'english': 'date of baptism', 'latin': 'dies baptismi', 'polish': 'data chrztu', 'czech_slovak': 'den křtu / deň krstu', 'hungarian': 'keresztelés napja', 'ukrainian_russian': 'дата хрещення / время крещения (vremya kreshcheniya)', 'german': 'Tauftag / Taufdatum'},
    {'id': 'place_of_birth', 'category': 'vital_events', 'english': 'place of birth / origin', 'latin': 'locus nativitatis / locus originis', 'polish': 'miejsce urodzenia', 'czech_slovak': 'místo narození / miesto narodenia', 'hungarian': 'születési hely', 'ukrainian_russian': 'місце народження / место рождения (mesto rozhdeniya)', 'german': 'Geburtsort / Herkunftsort'},
    {'id': 'house_number', 'category': 'vital_events', 'english': 'house number (Austrian conscription number)', 'latin': 'numerus domus (Nr. dom.)', 'polish': 'numer domu (nr domu)', 'czech_slovak': 'číslo popisné (č.p. / č.d.)', 'hungarian': 'házszám', 'ukrainian_russian': 'номер будинку / № дома (nomer doma)', 'german': 'Hausnummer / Konskriptionsnummer (HNr.)'},
    {'id': 'married', 'category': 'vital_events', 'english': 'married / wedded', 'latin': 'copulati / matrimonio juncti', 'polish': 'zaślubieni / małżeństwo / ślub (śl.)', 'czech_slovak': 'oddáni / sňatek / sobáš', 'hungarian': 'házasság / esküvő / összeadva', 'ukrainian_russian': 'вінчані / бракосочетание (venchanie / brak)', 'german': 'getraut / copuliert / Eheschließung (oo)'},
    {'id': 'banns', 'category': 'vital_events', 'english': 'marriage banns / proclamations', 'latin': 'denuntiationes / proclamationes', 'polish': 'zapowiedzi', 'czech_slovak': 'ohlášky', 'hungarian': 'hirdetés', 'ukrainian_russian': 'оглашения / оголошення (oglasheniya)', 'german': 'Aufgebot / Verkündigung'},
    {'id': 'died', 'category': 'vital_events', 'english': 'died / deceased', 'latin': 'mortuus / defunctus / obiit', 'polish': 'zmarł / zmarła / zgon (zm.)', 'czech_slovak': 'zemřel / zemřela / zomrel (zem.)', 'hungarian': 'meghalt / elhunyt (†)', 'ukrainian_russian': 'помер / умер / умерла (pomer / umer)', 'german': 'gestorben / verstorben (gest. / †)'},
    {'id': 'buried', 'category': 'vital_events', 'english': 'buried / interred', 'latin': 'sepultus / humatus', 'polish': 'pochowany / pogrzeb', 'czech_slovak': 'pohřben / pochovaný', 'hungarian': 'eltemetve / temetés', 'ukrainian_russian': 'похований / погребён (pokhovany / pogreben)', 'german': 'begraben / beerdigt (beerd.)'},
    {'id': 'cause_of_death', 'category': 'vital_events', 'english': 'cause of death / illness', 'latin': 'causa mortis / morbus', 'polish': 'przyczyna śmierci / choroba', 'czech_slovak': 'příčina úmrtí / príčina smrti', 'hungarian': 'halál oka', 'ukrainian_russian': 'причина смерті / от чего умер (prichina smerti)', 'german': 'Todesursache / Krankheit'},
    {'id': 'age', 'category': 'vital_events', 'english': 'age / years', 'latin': 'aetas / annorum', 'polish': 'wiek / lat (l.)', 'czech_slovak': 'věk / let / vek', 'hungarian': 'kor / életkor / év', 'ukrainian_russian': 'вік / лета / возраст (vik / vozrast / leta)', 'german': 'Alter / Jahre'},
    {'id': 'sex_male', 'category': 'vital_events', 'english': 'male sex', 'latin': 'masculus / sexus virilis', 'polish': 'płeć męska / mężczyzna', 'czech_slovak': 'pohlaví mužské / muž', 'hungarian': 'férfi / fiú', 'ukrainian_russian': 'чоловіча стать / мужеска пола (muzhskogo pola)', 'german': 'männlich (männl.)'},
    {'id': 'sex_female', 'category': 'vital_events', 'english': 'female sex', 'latin': 'femina / sexus muliebris', 'polish': 'płeć żeńska / kobieta', 'czech_slovak': 'pohlaví ženské / žena', 'hungarian': 'nő / leány', 'ukrainian_russian': 'жіноча стать / женска пола (zhenskogo pola)', 'german': 'weiblich (weibl.)'},
    {'id': 'legitimate', 'category': 'vital_events', 'english': 'legitimate (born in wedlock)', 'latin': 'legitimus / thori legitimi', 'polish': 'ślubny / z prawego łoża', 'czech_slovak': 'manželský / manželské', 'hungarian': 'törvényes', 'ukrainian_russian': 'законнонароджений / законнорожденный (zakonnorozhdenny)', 'german': 'ehelich (ehel.)'},
    {'id': 'illegitimate', 'category': 'vital_events', 'english': 'illegitimate (born out of wedlock)', 'latin': 'illegitimus / spurius / naturalis', 'polish': 'nieślubny / nieprawy', 'czech_slovak': 'nemanželský / nemanželské', 'hungarian': 'törvénytelen', 'ukrainian_russian': 'позашлюбний / незаконнорожденный (nezakonnorozhdenny)', 'german': 'unehelich (unehel.)'},
    {'id': 'twins', 'category': 'vital_events', 'english': 'twins', 'latin': 'gemini', 'polish': 'bliźnięta', 'czech_slovak': 'dvojčata / dvojičky', 'hungarian': 'ikrek', 'ukrainian_russian': 'близнюки / близнецы (blyznyuky / bliznetsy)', 'german': 'Zwillinge'},
    {'id': 'stillborn', 'category': 'vital_events', 'english': 'stillborn', 'latin': 'mortuus natus / abortivus', 'polish': 'martwo urodzony', 'czech_slovak': 'mrtvě narozený', 'hungarian': 'halva született', 'ukrainian_russian': 'мертвонароджений / мертворожденный (mertvorozhdenny)', 'german': 'totgeboren'},
    {'id': 'given_name', 'category': 'vital_events', 'english': 'given / baptismal name', 'latin': 'praenomen / nomen', 'polish': 'imię', 'czech_slovak': 'jméno / meno', 'hungarian': 'keresztnév / utónév', 'ukrainian_russian': "ім'я / имя (imya)", 'german': 'Vorname / Taufname'},
    {'id': 'surname', 'category': 'vital_events', 'english': 'surname / family name', 'latin': 'cognomen / nomen gentilitium', 'polish': 'nazwisko', 'czech_slovak': 'příjmení / priezvisko', 'hungarian': 'vezetéknév / családi név (written FIRST!)', 'ukrainian_russian': 'прізвище / фамилия (prizvyshche / familiya)', 'german': 'Familienname / Zuname'},
    {'id': 'residence', 'category': 'vital_events', 'english': 'place of residence', 'latin': 'domicilium / habitatio / ex pago', 'polish': 'miejsce zamieszkania / zamieszkały', 'czech_slovak': 'bydliště / bydlisko', 'hungarian': 'lakhely / lakóhely', 'ukrainian_russian': 'місце проживання / место жительства (zhitelstvo)', 'german': 'Wohnort / Aufenthaltsort'},
    {'id': 'remarks', 'category': 'vital_events', 'english': 'remarks / marginal notes', 'latin': 'annotatio / observatio', 'polish': 'uwagi', 'czech_slovak': 'poznámky / poznámka', 'hungarian': 'megjegyzés / észrevétel', 'ukrainian_russian': 'примітки / примечания (primechaniya)', 'german': 'Anmerkung / Bemerkungen'},

    # --- B. Kinship & Marital Status (22) ---
    {'id': 'father', 'category': 'kinship_marital', 'english': 'father', 'latin': 'pater / genitor', 'polish': 'ojciec', 'czech_slovak': 'otec', 'hungarian': 'apa / atya', 'ukrainian_russian': 'батько / отец (batko / otets)', 'german': 'Vater'},
    {'id': 'mother', 'category': 'kinship_marital', 'english': 'mother', 'latin': 'mater / genitrix', 'polish': 'matka', 'czech_slovak': 'matka', 'hungarian': 'anya', 'ukrainian_russian': 'мати / мать (maty / mat)', 'german': 'Mutter'},
    {'id': 'parents', 'category': 'kinship_marital', 'english': 'parents', 'latin': 'parentes', 'polish': 'rodzice', 'czech_slovak': 'rodiče / rodičia', 'hungarian': 'szülők', 'ukrainian_russian': 'батьки / родители (batky / roditeli)', 'german': 'Eltern'},
    {'id': 'son', 'category': 'kinship_marital', 'english': 'son', 'latin': 'filius', 'polish': 'syn', 'czech_slovak': 'syn', 'hungarian': 'fia / fiú', 'ukrainian_russian': 'син / сын (syn)', 'german': 'Sohn'},
    {'id': 'daughter', 'category': 'kinship_marital', 'english': 'daughter', 'latin': 'filia', 'polish': 'córka', 'czech_slovak': 'dcera / dcéra', 'hungarian': 'leánya / lánya', 'ukrainian_russian': 'дочка / дочь (dochka / doch)', 'german': 'Tochter'},
    {'id': 'child', 'category': 'kinship_marital', 'english': 'child / infant', 'latin': 'infans / proles', 'polish': 'dziecko / dziecię', 'czech_slovak': 'dítě / dieťa', 'hungarian': 'gyermek', 'ukrainian_russian': 'дитина / младенец (dytyna / mladenets)', 'german': 'Kind'},
    {'id': 'husband', 'category': 'kinship_marital', 'english': 'husband', 'latin': 'maritus / conjux / vir', 'polish': 'mąż / małżonek', 'czech_slovak': 'manžel', 'hungarian': 'férj', 'ukrainian_russian': 'чоловік / муж (cholovik / muzh)', 'german': 'Ehemann / Gatte'},
    {'id': 'wife', 'category': 'kinship_marital', 'english': 'wife', 'latin': 'uxor / conjux / mulier', 'polish': 'żona / małżonka', 'czech_slovak': 'manželka / choť', 'hungarian': 'feleség / neje', 'ukrainian_russian': 'дружина / жена (druzhyna / zhena)', 'german': 'Ehefrau / Gattin'},
    {'id': 'nee_maiden_name', 'category': 'kinship_marital', 'english': 'née / maiden surname', 'latin': 'nata / de domo', 'polish': 'z domu (z d.) / nazwisko panieńskie', 'czech_slovak': 'rozená (roz.) / rodená', 'hungarian': 'született (szül.) / leánykori név', 'ukrainian_russian': 'уроджена / урождённая (urozhdennaya)', 'german': 'geborene (geb.)'},
    {'id': 'groom', 'category': 'kinship_marital', 'english': 'bridegroom', 'latin': 'sponsus / neosponsus', 'polish': 'pan młody / nowożeniec / oblubieniec', 'czech_slovak': 'ženich', 'hungarian': 'vőlegény', 'ukrainian_russian': 'наречений / жених (narecheny / zhenikh)', 'german': 'Bräutigam'},
    {'id': 'bride', 'category': 'kinship_marital', 'english': 'bride', 'latin': 'sponsa / neosponsa', 'polish': 'panna młoda / oblubienica', 'czech_slovak': 'nevěsta / nevesta', 'hungarian': 'menyasszony', 'ukrainian_russian': 'наречена / невеста (narechena / nevesta)', 'german': 'Braut'},
    {'id': 'bachelor', 'category': 'kinship_marital', 'english': 'bachelor / single man', 'latin': 'caelebs / juvenis', 'polish': 'kawaler / młodzian', 'czech_slovak': 'svobodný / mládenec / slobodný', 'hungarian': 'nőtlen / legény', 'ukrainian_russian': 'холостяк / парубок / холост (kholost)', 'german': 'ledig / Junggeselle'},
    {'id': 'spinster', 'category': 'kinship_marital', 'english': 'spinster / maiden / single woman', 'latin': 'virgo / puella / innupta', 'polish': 'panna / dziewica', 'czech_slovak': 'svobodná / panna / slobodná', 'hungarian': 'hajadon', 'ukrainian_russian': 'дівиця / девица (divytsya / devitsa)', 'german': 'ledig / Jungfrau'},
    {'id': 'widow', 'category': 'kinship_marital', 'english': 'widow', 'latin': 'vidua / relicta (rel.)', 'polish': 'wdowa', 'czech_slovak': 'vdova', 'hungarian': 'özvegy (özv.)', 'ukrainian_russian': 'вдова (vdova)', 'german': 'Witwe (Wwe.)'},
    {'id': 'widower', 'category': 'kinship_marital', 'english': 'widower', 'latin': 'viduus', 'polish': 'wdowiec', 'czech_slovak': 'vdovec', 'hungarian': 'özvegy férfi', 'ukrainian_russian': 'вдівець / вдовец (vdivets / vdovets)', 'german': 'Witwer'},
    {'id': 'godparents', 'category': 'kinship_marital', 'english': 'godparents / sponsors', 'latin': 'patrini / susceptores / levantes', 'polish': 'rodzice chrzestni / kumowie', 'czech_slovak': 'kmotři / krstní rodičia', 'hungarian': 'keresztszülők', 'ukrainian_russian': 'хрещені батьки / восприемники (vospriemniki)', 'german': 'Taufpaten / Paten'},
    {'id': 'godfather', 'category': 'kinship_marital', 'english': 'godfather', 'latin': 'patrinus / susceptor', 'polish': 'ojciec chrzestny / kum', 'czech_slovak': 'kmotr / krstný otec', 'hungarian': 'keresztapa', 'ukrainian_russian': 'хрещений батько / восприемник (vospriemnik / kum)', 'german': 'Taufpate / Pate'},
    {'id': 'godmother', 'category': 'kinship_marital', 'english': 'godmother', 'latin': 'matrina / susceptrix', 'polish': 'matka chrzestna / kuma', 'czech_slovak': 'kmotra / krstná matka', 'hungarian': 'keresztanya', 'ukrainian_russian': 'хрещена мати / восприемница (vospriemnitsa / kuma)', 'german': 'Taufpatin / Patin'},
    {'id': 'witnesses', 'category': 'kinship_marital', 'english': 'witnesses (marriage/death)', 'latin': 'testes', 'polish': 'świadkowie', 'czech_slovak': 'svědci / svedkovia', 'hungarian': 'tanúk', 'ukrainian_russian': 'свідки / свидетели / поручители (svideteli / poruchiteli)', 'german': 'Zeugen / Trauzeugen'},
    {'id': 'midwife', 'category': 'kinship_marital', 'english': 'midwife', 'latin': 'obstetrix', 'polish': 'akuszerka / położna / babka', 'czech_slovak': 'porodní bába / babica', 'hungarian': 'bába / szülésznő', 'ukrainian_russian': 'повитуха / бабка-повитуха (povitukha)', 'german': 'Hebamme'},
    {'id': 'officiant_priest', 'category': 'kinship_marital', 'english': 'officiating priest / pastor / registrar', 'latin': 'parochus / baptizans / copulans', 'polish': 'proboszcz / ksiądz / urzędnik', 'czech_slovak': 'farář / kněz / farár', 'hungarian': 'lelkész / plébános / anyakönyvvezető', 'ukrainian_russian': 'священник / парох (svyashchennik / parokh)', 'german': 'Pfarrer / Pastor / Standesbeamter'},
    {'id': 'deceased_late', 'category': 'kinship_marital', 'english': 'the late / formerly deceased', 'latin': 'olim / quondam / pie defunctus', 'polish': 'świętej pamięci (ś.p.) / zmarły', 'czech_slovak': 'zemřelý / nebožtík', 'hungarian': 'néhai / boldogult', 'ukrainian_russian': 'покійний / покойный (pokiyny / pokoyny)', 'german': 'weiland / selig / verstorben'},

    # --- C. Occupations, Social Estates & Military (28) ---
    {'id': 'peasant_farmer', 'category': 'occupations_estates', 'english': 'peasant / full-holding farmer', 'latin': 'agricola / colonus / rusticus', 'polish': 'kmieć / rolnik / gospodarz / włościanin', 'czech_slovak': 'sedlák / rolník / hospodář / gazda', 'hungarian': 'földműves / gazda / jobbágy', 'ukrainian_russian': 'хлібороб / селянин / крестьянин (krestyanin / selyanin)', 'german': 'Bauer / Ganzbauer / Landwirt'},
    {'id': 'cottager_smallholder', 'category': 'occupations_estates', 'english': 'cottager / smallholder', 'latin': 'hortulanus / casarius / inquilinus', 'polish': 'chałupnik / zagrodnik', 'czech_slovak': 'chalupník / domkář / zahradník', 'hungarian': 'zsellér / házas zsellér', 'ukrainian_russian': 'халупник / бобыль / однодворец (bobyl / odnodvorets)', 'german': 'Häusler / Gärtner / Kätner'},
    {'id': 'landless_laborer', 'category': 'occupations_estates', 'english': 'landless tenant / day-laborer / farmhand', 'latin': 'inquilinus / subinquilinus / mercenarius', 'polish': 'komornik / wyrobnik / parobek', 'czech_slovak': 'podruh / nádeník / čeledín', 'hungarian': 'lakó / béres / napszámos', 'ukrainian_russian': 'комірник / батрак / поденщик (batrak / podenshchik)', 'german': 'Inwohner / Einlieger / Tagelöhner'},
    {'id': 'noble_gentry', 'category': 'occupations_estates', 'english': 'nobleman / gentry', 'latin': 'nobilis / generosus (Gen.)', 'polish': 'szlachcic / urodzony / wielmożny', 'czech_slovak': 'šlechtic / zeman / urozený', 'hungarian': 'nemes / nemzetes', 'ukrainian_russian': 'шляхтич / дворянин (shlyakhtych / dvoryanin)', 'german': 'Adeliger / Edler / Wohlgeboren'},
    {'id': 'townsman_burgess', 'category': 'occupations_estates', 'english': 'townsman / citizen / burgess', 'latin': 'civis / oppidanus', 'polish': 'mieszczanin / obywatel', 'czech_slovak': 'měšťan / soused / mešťan', 'hungarian': 'polgár', 'ukrainian_russian': 'міщанин / мещанин (mishchanyn / meshchanin)', 'german': 'Bürger / Stadtbürger'},
    {'id': 'blacksmith', 'category': 'occupations_estates', 'english': 'blacksmith', 'latin': 'faber ferrarius', 'polish': 'kowal', 'czech_slovak': 'kovář / kováč', 'hungarian': 'kovács', 'ukrainian_russian': 'коваль / кузнец (koval / kuznets)', 'german': 'Schmied / Hufschmied'},
    {'id': 'tailor', 'category': 'occupations_estates', 'english': 'tailor', 'latin': 'sartor', 'polish': 'krawiec', 'czech_slovak': 'krejčí / krajčír', 'hungarian': 'szabó', 'ukrainian_russian': 'кравець / портной (kravets / portnoy)', 'german': 'Schneider'},
    {'id': 'shoemaker', 'category': 'occupations_estates', 'english': 'shoemaker / cobbler', 'latin': 'sutor / calcearius', 'polish': 'szewc', 'czech_slovak': 'švec / obuvník', 'hungarian': 'csizmadia / varga / cipész', 'ukrainian_russian': 'швець / сапожник (shvets / sapozhnik)', 'german': 'Schuhmacher / Schuster'},
    {'id': 'weaver', 'category': 'occupations_estates', 'english': 'weaver', 'latin': 'textor', 'polish': 'tkacz', 'czech_slovak': 'tkadlec / tkáč', 'hungarian': 'takács', 'ukrainian_russian': 'ткач (tkach)', 'german': 'Weber / Leineweber'},
    {'id': 'miller', 'category': 'occupations_estates', 'english': 'miller', 'latin': 'molitor', 'polish': 'młynarz', 'czech_slovak': 'mlynář / mlynár', 'hungarian': 'molnár', 'ukrainian_russian': 'мірошник / мельник (miroshnyk / melnik)', 'german': 'Müller'},
    {'id': 'carpenter', 'category': 'occupations_estates', 'english': 'carpenter / joiner', 'latin': 'faber lignarius / carpentarius', 'polish': 'cieśla / stolarz', 'czech_slovak': 'tesař / truhlář / tesár', 'hungarian': 'ács / asztalos', 'ukrainian_russian': 'тесля / столяр / плотник (teslya / plotnik)', 'german': 'Zimmermann / Tischler'},
    {'id': 'butcher', 'category': 'occupations_estates', 'english': 'butcher', 'latin': 'lanius / carnifex', 'polish': 'rzeźnik / masarz', 'czech_slovak': 'řezník / mäsiar', 'hungarian': 'mészáros / hentes', 'ukrainian_russian': 'різник / мясник (riznyk / myasnik)', 'german': 'Fleischer / Metzger'},
    {'id': 'baker', 'category': 'occupations_estates', 'english': 'baker', 'latin': 'pistor', 'polish': 'piekarz', 'czech_slovak': 'pekař / pekár', 'hungarian': 'pék', 'ukrainian_russian': 'пекар / пекарь (pekar)', 'german': 'Bäcker'},
    {'id': 'innkeeper', 'category': 'occupations_estates', 'english': 'innkeeper / tavernkeeper', 'latin': 'caupo / tabernarius / propinator', 'polish': 'karczmarz / szynkarz / oberżysta', 'czech_slovak': 'hostinský / krčmář / krčmár', 'hungarian': 'kocsmáros / vendéglős', 'ukrainian_russian': 'корчмар / шинкарь (korchmar / shinkar)', 'german': 'Gastwirt / Krüger / Schankwirt'},
    {'id': 'merchant', 'category': 'occupations_estates', 'english': 'merchant / trader', 'latin': 'mercator / negotiator', 'polish': 'kupiec / handlarz', 'czech_slovak': 'obchodník / kupec', 'hungarian': 'kereskedő', 'ukrainian_russian': 'купець / купец / торговец (kupets)', 'german': 'Kaufmann / Händler'},
    {'id': 'teacher_cantor', 'category': 'occupations_estates', 'english': 'schoolteacher / cantor', 'latin': 'ludirector / praeceptor / cantor', 'polish': 'nauczyciel / organista', 'czech_slovak': 'učitel / kantor / učiteľ', 'hungarian': 'tanító / kántor', 'ukrainian_russian': 'вчитель / учитель / дяк (uchitel / dyak)', 'german': 'Lehrer / Schulmeister / Kantor'},
    {'id': 'soldier_reservist', 'category': 'occupations_estates', 'english': 'soldier / reservist / veteran', 'latin': 'miles / ex-miles / miles dimissus', 'polish': 'żołnierz / rezerwista / urlopnik', 'czech_slovak': 'voják / vysloužilec / vojak', 'hungarian': 'katona / obsitos / honvéd', 'ukrainian_russian': 'солдат / рядовой / отставной (soldat / ryadovoy)', 'german': 'Soldat / Urlauber / Reservist'},
    {'id': 'miner', 'category': 'occupations_estates', 'english': 'miner', 'latin': 'fossor / metallicus', 'polish': 'górnik / rębacz', 'czech_slovak': 'horník / havíř / baník', 'hungarian': 'bányász', 'ukrainian_russian': 'шахтар / горняк (shakhtar / gornyak)', 'german': 'Bergmann / Häuer'},
    {'id': 'shepherd', 'category': 'occupations_estates', 'english': 'shepherd / herdsman', 'latin': 'pastor / opilio', 'polish': 'pasterz / owczarz', 'czech_slovak': 'pastýř / ovčák / pastier', 'hungarian': 'pásztor / juhász', 'ukrainian_russian': 'пастух / чабан / вівчар (pastukh / chaban)', 'german': 'Hirte / Schäfer'},
    {'id': 'cooper', 'category': 'occupations_estates', 'english': 'cooper / barrelmaker', 'latin': 'doliarius / vietor', 'polish': 'bednarz', 'czech_slovak': 'bednář / debnár', 'hungarian': 'kádár', 'ukrainian_russian': 'бондар / бондарь (bondar)', 'german': 'Böttcher / Küfer / Binder'},
    {'id': 'wheelwright', 'category': 'occupations_estates', 'english': 'wheelwright / cartwright', 'latin': 'rotifex', 'polish': 'kołodziej / stelmach', 'czech_slovak': 'kolář / kolár', 'hungarian': 'bognár / kerékgyártó', 'ukrainian_russian': 'стельмах / колесник (stelmakh / kolesnik)', 'german': 'Stellmacher / Wagner'},
    {'id': 'forester', 'category': 'occupations_estates', 'english': 'forester / gamekeeper', 'latin': 'saltuarius / venator', 'polish': 'leśniczy / gajowy', 'czech_slovak': 'lesník / hajný', 'hungarian': 'erdész / vadász', 'ukrainian_russian': 'лісник / лесничий (lisnyk / lesnichy)', 'german': 'Förster / Jäger'},
    {'id': 'servant_maid', 'category': 'occupations_estates', 'english': 'servant / farmhand / maid', 'latin': 'famulus / ancilla', 'polish': 'służący / służąca / parobek', 'czech_slovak': 'slouha / děvečka / sluha', 'hungarian': 'szolga / cseléd', 'ukrainian_russian': 'слуга / наймит / прислуга (sluga / naymyt)', 'german': 'Knecht / Magd / Dienstbote'},
    {'id': 'clerk_official', 'category': 'occupations_estates', 'english': 'clerk / official / notary', 'latin': 'scriba / officialis', 'polish': 'urzędnik / pisarz', 'czech_slovak': 'úředník / písař / úradník', 'hungarian': 'hivatalnok / jegyző', 'ukrainian_russian': 'чиновник / писар / урядник (chinovnik / pisar)', 'german': 'Beamter / Schreiber'},
    {'id': 'artisan_master', 'category': 'occupations_estates', 'english': 'master craftsman / journeyman', 'latin': 'artifex / magister / sodalis', 'polish': 'majster / rzemieślnik / czeladnik', 'czech_slovak': 'mistr / řemeslník / tovaryš', 'hungarian': 'mester / iparos / segéd', 'ukrainian_russian': 'майстер / ремісник / мастер (master / remeslennik)', 'german': 'Meister / Handwerker / Geselle'},
    {'id': 'village_mayor', 'category': 'occupations_estates', 'english': 'village headman / mayor / magistrate', 'latin': 'scultetus / judex pagi', 'polish': 'sołtys / wójt', 'czech_slovak': 'rychtář / starosta / richtár', 'hungarian': 'bíró / községi bíró', 'ukrainian_russian': 'війт / староста / солтис (viyt / starosta)', 'german': 'Schulze / Dorfrichter / Ortsvorsteher'},
    {'id': 'retired_pensioner', 'category': 'occupations_estates', 'english': 'retired farmer / pensioner (life-annuitant)', 'latin': 'emeritus / sustentarius', 'polish': 'emeryt / dożywotnik / wycużnik', 'czech_slovak': 'výměnkář / výminkář / dôchodca', 'hungarian': 'nyugdíjas', 'ukrainian_russian': 'відставник / пенсіонер (otstavnik)', 'german': 'Ausgedinger / Altsitzer / Pensionär'},
    {'id': 'bricklayer_mason', 'category': 'occupations_estates', 'english': 'bricklayer / stonemason', 'latin': 'murarius', 'polish': 'murarz', 'czech_slovak': 'zedník / murár', 'hungarian': 'kőműves', 'ukrainian_russian': 'муляр / каменщик (mulyar / kamenshchik)', 'german': 'Maurer'},

    # --- D. Denominations, Months & Calendar Traps (13) ---
    {'id': 'roman_catholic', 'category': 'religion_calendar', 'english': 'Roman Catholic', 'latin': 'catholicus / ritus latini (r.c.)', 'polish': 'rzymskokatolicki (rz.-kat.)', 'czech_slovak': 'římskokatolický (řím.-kat.)', 'hungarian': 'római katolikus (r.k.)', 'ukrainian_russian': 'римо-католик / римско-католический', 'german': 'römisch-katholisch (röm.-kath.)'},
    {'id': 'greek_catholic', 'category': 'religion_calendar', 'english': 'Greek Catholic / Uniate (Eastern Rite Catholic)', 'latin': 'graeco-catholicus (gr.-cath.) / unitus', 'polish': 'greckokatolicki (gr.-kat.) / unicki', 'czech_slovak': 'řeckokatolický / gréckokatolícky', 'hungarian': 'görögkatolikus (g.k.)', 'ukrainian_russian': 'греко-католик / уніат (greko-katolyk)', 'german': 'griechisch-katholisch (gr.-kath.)'},
    {'id': 'eastern_orthodox', 'category': 'religion_calendar', 'english': 'Eastern Orthodox', 'latin': 'graeco-orientalis / orthodoxus', 'polish': 'prawosławny', 'czech_slovak': 'pravoslavný / pravoslávny', 'hungarian': 'görögkeleti (g.kel.) / ortodox', 'ukrainian_russian': 'православний / православный (pravoslavny)', 'german': 'griechisch-orientalisch / orthodox'},
    {'id': 'lutheran', 'category': 'religion_calendar', 'english': 'Evangelical Lutheran (Augsburg Confession)', 'latin': 'evangelicus Augustanae confessionis (A.C.)', 'polish': 'ewangelicko-augsburski (ewang.)', 'czech_slovak': 'evangelický augsburského vyznání (ev. a.v.)', 'hungarian': 'ágostai hitvallású evangélikus (ág. ev.)', 'ukrainian_russian': 'євангелічно-лютеранський / лютеранский', 'german': 'evangelisch-lutherisch / A.B.'},
    {'id': 'reformed_calvinist', 'category': 'religion_calendar', 'english': 'Evangelical Reformed / Calvinist (Helvetic)', 'latin': 'evangelicus Helveticae confessionis (H.C.)', 'polish': 'ewangelicko-reformowany', 'czech_slovak': 'evangelický helvetského vyznání (ev. h.v.)', 'hungarian': 'református (ref.) / helvét hitvallású', 'ukrainian_russian': 'реформатський / кальвіністський', 'german': 'evangelisch-reformiert / H.B.'},
    {'id': 'jewish_mosaic', 'category': 'religion_calendar', 'english': 'Jewish / Israelite / Mosaic', 'latin': 'israelita / judaeus / mosaicus', 'polish': 'mojżeszowy / izraelita / starozakonny', 'czech_slovak': 'izraelita / mojžíšské vyznání / žid', 'hungarian': 'izraelita (izr.)', 'ukrainian_russian': 'іудей / иудей / еврей (iudey / evrey)', 'german': 'israelitisch / mosaisch / jüdisch'},
    {'id': 'september_7bris', 'category': 'religion_calendar', 'english': 'September (TRAP: Latin 7bris = Sept, NOT July!)', 'latin': 'September / 7bris / Septembris', 'polish': 'wrzesień', 'czech_slovak': 'září / september', 'hungarian': 'szeptember', 'ukrainian_russian': 'вересень / сентябрь (sentyabr)', 'german': 'September / 7bris'},
    {'id': 'october_8bris', 'category': 'religion_calendar', 'english': 'October (TRAP: Latin 8bris = Oct, NOT August!)', 'latin': 'October / 8bris / Octobris', 'polish': 'październik', 'czech_slovak': 'říjen / október', 'hungarian': 'október', 'ukrainian_russian': 'жовтень / октябрь (oktyabr)', 'german': 'Oktober / 8bris'},
    {'id': 'november_9bris', 'category': 'religion_calendar', 'english': 'November (TRAP: Latin 9bris = Nov, NOT Sept!)', 'latin': 'November / 9bris / Novembris', 'polish': 'listopad', 'czech_slovak': 'listopad / november', 'hungarian': 'november', 'ukrainian_russian': 'листопад / ноябрь (noyabr)', 'german': 'November / 9bris'},
    {'id': 'december_xbris', 'category': 'religion_calendar', 'english': 'December (TRAP: Latin Xbris/10bris = Dec, NOT Oct!)', 'latin': 'December / Xbris / 10bris', 'polish': 'grudzień', 'czech_slovak': 'prosinec / december', 'hungarian': 'december', 'ukrainian_russian': 'грудень / декабрь (dekabr)', 'german': 'Dezember / Xbris'},
    {'id': 'old_style_julian', 'category': 'religion_calendar', 'english': 'Old Style Julian date (add +12d 1800-99, +13d 1900+ for Gregorian)', 'latin': 'stilo veteri (st.v.)', 'polish': 'stary styl (st.st.)', 'czech_slovak': 'starý styl', 'hungarian': 'régi naptár', 'ukrainian_russian': 'старий стиль / по старому стилю (stary stil)', 'german': 'alter Stil (a.St.)'},
    {'id': 'same_month_ejusdem', 'category': 'religion_calendar', 'english': 'of the same month', 'latin': 'ejusdem (ejusd.) / hujus', 'polish': 'tegoż miesiąca (t.m.)', 'czech_slovak': 'téhož měsíce (t.m.)', 'hungarian': 'ugyanazon hó', 'ukrainian_russian': 'того ж місяця / того же месяца', 'german': 'desselben Monats (d.M.)'},
    {'id': 'here_ibidem', 'category': 'religion_calendar', 'english': 'in the same place / ibid.', 'latin': 'ibidem (ibid.) / loci', 'polish': 'tamże / w tymże miejscu', 'czech_slovak': 'tamtéž', 'hungarian': 'ugyanott', 'ukrainian_russian': 'там само / там же (tam zhe)', 'german': 'ebenda / daselbst'},
]


def uninflect_central_euro_surname(surname: str) -> dict:
    """Un-inflect Polish, Czech/Slovak, East Slavic & German feminine suffixes + generate search variants."""
    raw = surname.strip()
    tokens = raw.split()
    warnings: list[str] = []
    masculine_candidates: list[str] = []
    inferred_roles: list[str] = []

    def add_cand(val: str, role: str) -> None:
        if val and val not in masculine_candidates:
            masculine_candidates.append(val)
        if role and role not in inferred_roles:
            inferred_roles.append(role)

    # Check Hungarian surname-first order if 2 tokens
    if len(tokens) == 2:
        warnings.append(
            f'Two-token input "{raw}": In Hungarian civil/church registers (1840s–present), surnames come FIRST '
            f'(so "{tokens[0]}" would be the surname and "{tokens[1]}" the given name). Also check if "{tokens[1]}" ends in "-né" (meaning "Mrs. {tokens[0]} {tokens[1][:-2]}").'
        )

    target = tokens[-1] if len(tokens) > 1 else raw
    lower = target.lower()

    # 1. Polish adjectival feminine: -ska/-cki/-dzka -> -ski/-cki/-dzki
    if re.search(r'(?:ska|cka|dzka|żka|zka)$', lower):
        add_cand(target[:-1] + 'i', 'Polish/West Slavic feminine adjectival surname (-ska/-cka -> -ski/-cki)')

    # 2. Polish archaic married wife: -owa / -ina / -yna (e.g., Nowakowa -> Nowak, Kowalczykowa -> Kowalczyk)
    if lower.endswith('owa') and len(target) > 4:
        # Distinguish Polish -owa (wife of) vs Czech/Slovak -ová
        stem = target[:-3]
        add_cand(stem, 'Polish archaic MARRIED WOMAN suffix -owa (meaning "wife of ' + stem + '")')
        if lower.endswith('kowa') or lower.endswith('lowa'):
            add_cand(stem + 'ek', 'Polish/Czech mobile -e- stem restoration (e.g., Dudkowa -> Dudek)')
        add_cand(stem + 'a', 'Possible vowel-ending masculine stem (e.g., Zarębina / Zaręba)')
    if lower.endswith(('ina', 'yna')) and len(target) > 4:
        stem = target[:-3]
        add_cand(stem + 'a', 'Polish archaic married suffix -ina/-yna (e.g., Sapieżyna -> Sapieha / Zaręba)')
        add_cand(stem, 'East Slavic / Polish stem (' + stem + ')')

    # 3. Polish archaic unmarried daughter: -ówna / -anka (e.g., Nowakówna -> Nowak, Zarębianka -> Zaręba)
    if lower.endswith('ówna') and len(target) > 5:
        stem = target[:-4]
        add_cand(stem, 'Polish archaic UNMARRIED DAUGHTER suffix -ówna (meaning "daughter of ' + stem + '")')
        add_cand(stem + 'ek', 'Possible mobile -e- stem (e.g., Dudkówna -> Dudek)')
    elif lower.endswith('owna') and len(target) > 5:
        stem = target[:-4]
        add_cand(stem, 'Polish archaic UNMARRIED DAUGHTER suffix -owna (ASCII form of -ówna, "daughter of ' + stem + '")')
    if lower.endswith('anka') and len(target) > 5:
        stem = target[:-4]
        add_cand(stem + 'a', 'Polish archaic UNMARRIED DAUGHTER suffix -anka (for -a masculine surnames, e.g., Zarębianka -> Zaręba)')
        if stem.endswith('i'):
            add_cand(stem[:-1] + 'a', 'Polish palatalized -ianka stem -> -a')

    # 4. Czech & Slovak feminine: -ová / -á (e.g., Nováková -> Novák, Novotná -> Novotný, Krejčová -> Krejčí)
    if lower.endswith('ová') and len(target) > 4:
        stem = target[:-3]
        add_cand(stem, 'Czech/Slovak feminine suffix -ová -> ' + stem)
        add_cand(stem + 'ý', 'Czech/Slovak -ová on -ý/-í stem (e.g., Krejčová -> Krejčí / Krejčý)')
        add_cand(stem + 'í', 'Czech/Slovak -ová on -í stem')
        add_cand(stem + 'a', 'Czech/Slovak -ová on -a stem (e.g., Svobodová -> Svoboda)')
        if stem.endswith('k') and len(stem) > 3:
            add_cand(stem[:-1] + 'ek', 'Czech mobile -e- restoration (e.g., Horáčková -> Horáček, Jelínková -> Jelínek)')
        if stem.endswith('c') and len(stem) > 3:
            add_cand(stem[:-1] + 'ec', 'Czech/Slovak mobile -e- restoration (e.g., Moravcová -> Moravec)')
    elif lower.endswith('á') and len(target) > 3:
        add_cand(target[:-1] + 'ý', 'Czech/Slovak adjectival feminine -á -> masculine -ý (e.g., Novotná -> Novotný)')
        add_cand(target[:-1] + 'í', 'Czech/Slovak adjectival feminine -á -> masculine -í')

    # 5. Ukrainian / Russian feminine (Latin translit & Cyrillic)
    if lower.endswith(('skaya', 'skaia', 'ckaya')) and len(target) > 6:
        add_cand(re.sub(r'(?:skaya|skaia)$', 'sky', target, flags=re.I), 'East Slavic feminine -skaya -> -sky / -ski')
        add_cand(re.sub(r'(?:skaya|skaia)$', 'ski', target, flags=re.I), 'Polish/East Slavic -ski equivalent')
    if lower.endswith(('ova', 'eva')) and len(target) > 4 and not lower.endswith('kowa'):
        add_cand(target[:-1], 'East Slavic / South Slavic feminine -ova/-eva -> -ov/-ev')
    # Cyrillic suffixes
    if target.endswith(('ська', 'цька', 'зька')) and len(target) > 4:
        add_cand(target[:-1] + 'ий', 'Ukrainian feminine -ська/-цька -> -ський/-цький')
    if target.endswith(('ская', 'цкая')) and len(target) > 4:
        add_cand(target[:-2] + 'ий', 'Russian feminine -ская/-цкая -> -ский/-цкий')
    if target.endswith(('ова', 'ева', 'ёва', 'іна', 'ина')) and len(target) > 3:
        add_cand(target[:-1], 'Ukrainian/Russian feminine -ова/-ева/-ина -> -ов/-ев/-ин')

    # 6. Hungarian married -né
    if lower.endswith('né') and len(target) > 3:
        if len(tokens) == 2:
            add_cand(tokens[0], f'Hungarian married-wife marker "-né" on two-token Hungarian name (husband surname "{tokens[0]}", given "{target[:-2]}" — literally "Mrs. {target[:-2]} {tokens[0]}")')
            add_cand(f'{tokens[0]} {target[:-2]}', 'Husband full name in Hungarian order (Surname Given)')
        else:
            add_cand(target[:-2], 'Hungarian married-wife marker "-né" (literally "Mrs. <husband name>")')

    if not masculine_candidates:
        masculine_candidates.append(target)

    # Generate ASCII & Central European orthographic variants for all candidates
    variant_set: list[str] = []
    seen_v: set[str] = set()

    def add_var(v: str) -> None:
        if v and v not in seen_v:
            seen_v.add(v)
            variant_set.append(v)

    for cand in [target] + masculine_candidates:
        add_var(cand)
        ascii_v = strip_accents(cand)
        add_var(ascii_v)
        # Polish / Czech / German phonetic digraph equivalents
        add_var(re.sub(r'cz', 'č', ascii_v, flags=re.I))
        add_var(re.sub(r'sz', 'š', ascii_v, flags=re.I))
        add_var(re.sub(r'rz', 'ř', ascii_v, flags=re.I))
        add_var(re.sub(r'w', 'v', ascii_v, flags=re.I))
        add_var(re.sub(r'v', 'w', ascii_v, flags=re.I))
        add_var(re.sub(r'ą', 'on', cand, flags=re.I))
        add_var(re.sub(r'ę', 'en', cand, flags=re.I))
        add_var(re.sub(r'tsch', 'č', ascii_v, flags=re.I))
        add_var(re.sub(r'sch', 'sz', ascii_v, flags=re.I))

    return {
        'input_surname': raw,
        'inferred_grammatical_roles': inferred_roles,
        'masculine_base_candidates': masculine_candidates,
        'orthographic_search_variants': variant_set[:24],
        'warnings': warnings,
    }


def cmd_decode_vital_terms(args: argparse.Namespace) -> dict:
    category = args.category
    term_q = (args.term or '').strip()
    surname_q = (args.surname or '').strip()

    pool = [t for t in VITAL_TERMS if category == 'all' or t['category'] == category]
    matched_terms: list[dict[str, str]] = []

    if term_q:
        q_norm = strip_accents(term_q.lower())
        for entry in pool:
            haystack = ' | '.join(entry.values())
            if q_norm in strip_accents(haystack.lower()):
                matched_terms.append(entry)
    elif args.list_all or not surname_q:
        matched_terms = pool

    surname_analysis = uninflect_central_euro_surname(surname_q) if surname_q else None

    return {
        'dictionary_total_terms': len(VITAL_TERMS),
        'category_filter': category,
        'term_query': term_q or None,
        'matched_term_count': len(matched_terms),
        'matched_terms': matched_terms,
        'surname_uninflection': surname_analysis,
    }


# =============================================================================
# Output Writer & CLI Argument Parser
# =============================================================================
def write_output(data: dict, output_path: str) -> None:
    parent = os.path.dirname(os.path.abspath(output_path))
    if parent:
        os.makedirs(parent, exist_ok=True)
    with open(output_path, 'w', encoding='utf-8') as fh:
        json.dump(data, fh, indent=2, ensure_ascii=False)
    print(f'Success! Data written to: {output_path}')


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        description='Polish, Ukrainian, Czech, Slovak, Hungarian & Central European Genealogy CLI'
    )
    sub = parser.add_subparsers(dest='command', required=True)

    # 1. matricula
    p_mat = sub.add_parser(
        'matricula',
        help='Search Matricula Online (data.matricula-online.eu) for Catholic parish registers',
    )
    p_mat.add_argument('--place', required=True, help='Parish or town name (e.g., Breslau, Teschen, Marburg)')
    p_mat.add_argument('--diocese', default='', help='Optional diocese filter')
    p_mat.add_argument('--fetch-books', type=int, default=2, help='Fetch detailed book tables for top N parishes (0-5)')
    p_mat.add_argument('--limit', type=int, default=15, help='Max parish matches (1-50, default 15)')
    p_mat.add_argument('--output', required=True, help='Output UTF-8 JSON file path')

    # 2. wikidata-placenames
    p_wd = sub.add_parser(
        'wikidata-placenames',
        help='Resolve multilingual historical Central European place names via Wikidata MediaWiki API',
    )
    p_wd.add_argument('--place', required=True, help='Town/city/region name (e.g., Lviv, Bratislava, Wrocław)')
    p_wd.add_argument('--search-language', default='en', help='Initial search language code (default: en)')
    p_wd.add_argument('--limit', type=int, default=5, help='Max entity matches (1-10, default 5)')
    p_wd.add_argument('--output', required=True, help='Output UTF-8 JSON file path')

    # 3. kramerius-cz
    p_kr = sub.add_parser(
        'kramerius-cz',
        help='Search Czech National Library Kramerius 5 public directories & full-text OCR',
    )
    p_kr.add_argument('--query', required=True, help='Search term (e.g., Novák, Chytilův, Adresář)')
    p_kr.add_argument('--mode', default='ocr', choices=['ocr', 'title'], help='Search page OCR text or monograph titles')
    p_kr.add_argument('--title-filter', default='', help='Optional root_title / title filter (e.g., Adresář)')
    p_kr.add_argument('--limit', type=int, default=10, help='Max results (1-30, default 10)')
    p_kr.add_argument('--output', required=True, help='Output UTF-8 JSON file path')

    # 4. archive-gazetteers
    p_ia = sub.add_parser(
        'archive-gazetteers',
        help='Search Internet Archive for Central European gazetteers, schematismuses & directories',
    )
    p_ia.add_argument('--query', required=True, help='Search query (e.g., Schematismus, Skorowidz, Ortslexikon)')
    p_ia.add_argument(
        '--region',
        default='all',
        choices=list(IA_REGION_FILTERS.keys()),
        help='Optional Central European region keyword boost',
    )
    p_ia.add_argument('--year-from', type=int, default=None, help='Optional earliest publication year')
    p_ia.add_argument('--year-to', type=int, default=None, help='Optional latest publication year')
    p_ia.add_argument('--limit', type=int, default=10, help='Max results (1-50, default 10)')
    p_ia.add_argument('--output', required=True, help='Output UTF-8 JSON file path')

    # 5. partition-router
    p_pr = sub.add_parser(
        'partition-router',
        help='Route 11 Central/Eastern European regions by year for sovereignty, scripts, privacy & archives',
    )
    p_pr.add_argument(
        '--region',
        required=True,
        choices=list(PARTITION_REGIONS.keys()),
        help='Historical partition or crownland region',
    )
    p_pr.add_argument('--year', type=int, required=True, help='Event year (1500-2026)')
    p_pr.add_argument(
        '--event-type',
        default='all',
        choices=['all', 'birth', 'marriage', 'death'],
        help='Vital event type for privacy-closure check (default: all)',
    )
    p_pr.add_argument(
        '--denomination',
        default='all',
        choices=['all', 'roman-catholic', 'greek-catholic', 'orthodox', 'lutheran-reformed', 'jewish'],
        help='Optional confession filter',
    )
    p_pr.add_argument('--output', required=True, help='Output UTF-8 JSON file path')

    # 6. decode-vital-terms
    p_dv = sub.add_parser(
        'decode-vital-terms',
        help='Decode 85 multilingual vital-record terms & un-inflect Slavic/Czech/Hungarian feminine surnames',
    )
    p_dv.add_argument('--term', default='', help='Term to look up across Latin, Polish, Czech/Slovak, Hungarian, Uk/Ru, German')
    p_dv.add_argument('--surname', default='', help='Surname to un-inflect (-ska, -owa, -ówna, -ová, -skaya, -né) & expand')
    p_dv.add_argument(
        '--category',
        default='all',
        choices=['all', 'vital_events', 'kinship_marital', 'occupations_estates', 'religion_calendar'],
        help='Filter dictionary by category',
    )
    p_dv.add_argument('--list-all', action='store_true', help='Output the full 85-term dictionary')
    p_dv.add_argument('--output', required=True, help='Output UTF-8 JSON file path')

    return parser


def main() -> None:
    parser = build_parser()
    args = parser.parse_args()
    try:
        if args.command == 'matricula':
            data = cmd_matricula(args)
        elif args.command == 'wikidata-placenames':
            data = cmd_wikidata_placenames(args)
        elif args.command == 'kramerius-cz':
            data = cmd_kramerius_cz(args)
        elif args.command == 'archive-gazetteers':
            data = cmd_archive_gazetteers(args)
        elif args.command == 'partition-router':
            data = cmd_partition_router(args)
        elif args.command == 'decode-vital-terms':
            data = cmd_decode_vital_terms(args)
        else:
            sys.exit(1)
        write_output(data, args.output)
    except Exception as exc:
        print(f'Error: {exc}', file=sys.stderr)
        sys.exit(1)


if __name__ == '__main__':
    main()
