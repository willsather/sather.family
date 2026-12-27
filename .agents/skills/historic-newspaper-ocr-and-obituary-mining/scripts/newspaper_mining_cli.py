#!/usr/bin/env python3
# Copyright 2026 Jacob Cuthbertson (@ItsCuthulhu)
# Licensed under the Apache License, Version 2.0 (see LICENSE and NOTICE).
#
# /// script
# requires-python = ">=3.10"
# dependencies = []
# ///
"""Historic Newspaper OCR & Obituary Mining CLI.

Verified HTTP-200 live historic-newspaper APIs:
- National Library of Norway Newspapers API (api.nb.no, filter=mediatype:aviser — 3.9M+ items)
- Royal Library of the Netherlands Delpher SRU (jsru.kb.nl, x-collection=DDD_artikel — 100M+ articles)
- Internet Archive Historic Newspapers & Periodicals (archive.org/advancedsearch.php)
- Official UK Gazettes JSON API (thegazette.co.uk — London, Edinburgh & Belfast 1665-present)
- Europeana Historic Text & Newspaper Search API (api.europeana.eu/record/v2/search.json)

Deterministic local forensic tools:
- ocr-fuzz-query: 19th-century newsprint OCR corruption variants (rn<->m, cl<->d, c<->e,
  l<->1<->I, h<->b, u<->n, f<->t, S<->5, B<->8, ii<->u, vv<->w, line-break hyphenation splits)
  and ready-to-paste obituary/estate/social-column/address-only boolean queries.
- extract-obituary-clues: Extracts structured candidate clues from raw obituary/notice text
  tagged as CLUE_NEEDS_PRIMARY_VERIFICATION, flagging dateline and age traps.

Stdlib-only, cross-process fcntl 1 req/s rate limit, structured UTF-8 JSON to --output.
"""

import argparse
import fcntl
import html as html_lib
import json
import os
import re
import sys
import time
import xml.etree.ElementTree as ET
from urllib import error as urllib_error
from urllib import parse as urllib_parse
from urllib import request as urllib_request

LOCK_FILE = '/tmp/newspaper_mining_ratelimit.lock'
MIN_INTERVAL = 1.0


class RateLimitError(Exception):
    """Raised when an upstream API returns HTTP 429 after retries."""


def rate_limited_get_bytes(
    url: str,
    timeout: int = 25,
    retries: int = 3,
    extra_headers: dict[str, str] | None = None,
) -> bytes:
    """Perform an HTTP GET guarded by a cross-process 1 req/s fcntl lock."""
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

        headers = {
            'User-Agent': 'Mozilla/5.0 (compatible; GenealogyNewspaperMiningCLI/1.0; +https://github.com/ItIsCuthNotCup/genealogy-agent-skills)',
            'Accept': 'application/json, application/xml, text/xml;q=0.9, */*;q=0.8',
        }
        if extra_headers:
            headers.update(extra_headers)
        req = urllib_request.Request(url, headers=headers)
        try:
            with urllib_request.urlopen(req, timeout=timeout) as resp:
                return resp.read()
        except urllib_error.HTTPError as e:
            if e.code == 429 and attempt < retries - 1:
                time.sleep(2 ** attempt)
                continue
            if e.code >= 500 and attempt < retries - 1:
                time.sleep(2 ** attempt)
                continue
            body = ''
            try:
                body = e.read().decode('utf-8', errors='replace')[:800]
            except OSError:
                body = str(e.reason)
            if e.code == 429:
                raise RateLimitError(f'HTTP 429 from {url}: {body}') from e
            raise RuntimeError(f'HTTP {e.code} from {url}: {body}') from e
        except urllib_error.URLError as e:
            if attempt == retries - 1:
                raise RuntimeError(f'Connection error on {url}: {e}') from e
            time.sleep(2 ** attempt)
    raise RuntimeError(f'Exhausted retries for {url}')


def rate_limited_get_json(
    url: str,
    timeout: int = 25,
    retries: int = 3,
    extra_headers: dict[str, str] | None = None,
) -> dict:
    raw_bytes = rate_limited_get_bytes(url, timeout=timeout, retries=retries, extra_headers=extra_headers)
    return json.loads(raw_bytes.decode('utf-8', errors='replace'))


def strip_html(s: str | None) -> str:
    return re.sub(r'\s+', ' ', html_lib.unescape(re.sub(r'<[^>]+>', ' ', str(s or '')))).strip()


# ---------------------------------------------------------------------------
# 1. National Library of Norway (api.nb.no) — Newspapers (mediatype:aviser)
# ---------------------------------------------------------------------------
def search_nb_no_newspapers(
    query: str,
    digital_only: bool,
    year_min: str,
    year_max: str,
    limit: int,
) -> dict:
    """Query National Library of Norway catalog API filtered to newspapers."""
    size = min(max(limit, 1), 50)
    params: list[tuple[str, str]] = [
        ('q', query),
        ('filter', 'mediatype:aviser'),
        ('size', str(size)),
    ]
    if digital_only:
        params.append(('filter', 'digital:Ja'))
    if year_min or year_max:
        ymin = (year_min or '1700').strip().zfill(4)
        ymax = (year_max or '2026').strip().zfill(4)
        params.append(('filter', f'date:[{ymin}0101 TO {ymax}1231]'))

    url = 'https://api.nb.no/catalog/v1/items?' + urllib_parse.urlencode(params)
    raw = rate_limited_get_json(url)
    page = raw.get('page', {})
    items = raw.get('_embedded', {}).get('items', [])
    records = []
    for it in items[:limit]:
        item_id = it.get('id', '')
        md = it.get('metadata', {})
        acc = it.get('accessInfo', {})
        origin = md.get('originInfo', {})
        geo = md.get('geographic', {})
        links = it.get('_links', {})
        records.append({
            'id': item_id,
            'title': md.get('title'),
            'issued': origin.get('issued'),
            'publisher': origin.get('publisher'),
            'city': geo.get('city'),
            'is_digital': acc.get('isDigital'),
            'is_public_domain': acc.get('isPublicDomain'),
            'access_allowed_from': acc.get('accessAllowedFrom'),
            'nb_url': f'https://www.nb.no/items/{item_id}' if item_id else '',
            'iiif_manifest': (links.get('presentation') or {}).get('href'),
        })
    return {
        'archive': 'National Library of Norway Newspapers (api.nb.no, mediatype:aviser)',
        'status': 'VERIFIED_HTTP_200',
        'query_url': url,
        'query': query,
        'total_elements': page.get('totalElements', len(records)),
        'returned': len(records),
        'records': records,
    }


# ---------------------------------------------------------------------------
# 2. Royal Library of the Netherlands Delpher SRU (jsru.kb.nl, DDD_artikel)
# ---------------------------------------------------------------------------
def search_nl_delpher_sru(
    query: str,
    article_type: str,
    year_min: str,
    year_max: str,
    fetch_ocr: bool,
    limit: int,
) -> dict:
    """Query Dutch Royal Library Delpher Historic Newspapers SRU (DDD_artikel)."""
    cql_parts = [query.strip()]
    if article_type and article_type != 'all':
        cql_parts.append(f'dc.type="{article_type}"')
    if year_min or year_max:
        ymin = (year_min or '1618').strip()
        ymax = (year_max or '1995').strip()
        cql_parts.append(f'date within "{ymin} {ymax}"')
    cql = ' AND '.join(cql_parts)

    max_recs = min(max(limit, 1), 50)
    params = {
        'operation': 'searchRetrieve',
        'x-collection': 'DDD_artikel',
        'version': '1.2',
        'query': cql,
        'maximumRecords': str(max_recs),
        'recordSchema': 'dc',
    }
    url = 'https://jsru.kb.nl/sru/sru?' + urllib_parse.urlencode(params)
    xml_bytes = rate_limited_get_bytes(url)
    root = ET.fromstring(xml_bytes)
    ns = {
        'srw': 'http://www.loc.gov/zing/srw/',
        'dc': 'http://purl.org/dc/elements/1.1/',
        'dcx': 'http://krait.kb.nl/coop/tel/handbook/telterms.html',
    }
    total_text = root.findtext('srw:numberOfRecords', default='0', namespaces=ns)
    records = []
    for rec in root.findall('.//srw:record', ns)[:limit]:
        rd = rec.find('srw:recordData', ns)
        if rd is None:
            continue
        ident = rd.findtext('dc:identifier', default='', namespaces=ns)
        delpher_url = ident[:-4] if ident.endswith(':ocr') else ident
        entry: dict[str, object] = {
            'date': rd.findtext('dc:date', default='', namespaces=ns),
            'title': rd.findtext('dc:title', default='', namespaces=ns),
            'type': rd.findtext('dc:type', default='', namespaces=ns),
            'publisher': [p.text for p in rd.findall('dc:publisher', ns) if p.text],
            'source': rd.findtext('dc:source', default='', namespaces=ns),
            'issued_span': rd.findtext('dcx:issued', default='', namespaces=ns),
            'ocr_resolver_url': ident,
            'delpher_url': delpher_url,
        }
        if fetch_ocr and ident:
            try:
                ocr_bytes = rate_limited_get_bytes(ident)
                ocr_root = ET.fromstring(ocr_bytes)
                ocr_text = ' '.join(t.strip() for t in ocr_root.itertext() if t and t.strip())
                entry['ocr_excerpt'] = re.sub(r'\s+', ' ', ocr_text)[:800]
            except Exception as exc:
                entry['ocr_error'] = str(exc)
        records.append(entry)

    return {
        'archive': 'Koninklijke Bibliotheek Delpher Historic Newspapers SRU (DDD_artikel, 1618-1995)',
        'status': 'VERIFIED_HTTP_200',
        'query_url': url,
        'cql_query': cql,
        'total_records': int(total_text) if total_text.isdigit() else len(records),
        'returned': len(records),
        'records': records,
    }


# ---------------------------------------------------------------------------
# 3. Internet Archive Historic Newspapers & Periodicals (advancedsearch.php)
# ---------------------------------------------------------------------------
def search_ia_newspapers(
    query: str,
    scope: str,
    year_min: str,
    year_max: str,
    limit: int,
) -> dict:
    """Query Internet Archive digitized historic newspapers & periodicals."""
    if scope == 'newspapers':
        scope_expr = '(collection:newspapers OR collection:newsstand)'
    elif scope == 'periodicals':
        scope_expr = (
            '(collection:newspapers OR collection:newsstand OR subject:"newspapers" '
            'OR subject:"periodicals" OR title:"Gazette" OR title:"Herald" '
            'OR title:"Chronicle" OR title:"Times" OR title:"Tribune") AND mediatype:texts'
        )
    else:
        scope_expr = 'mediatype:texts'

    q_parts = [scope_expr, f'({query.strip()})']
    if year_min or year_max:
        ymin = (year_min or '1700').strip().zfill(4)
        ymax = (year_max or '2026').strip().zfill(4)
        q_parts.append(f'date:[{ymin}-01-01 TO {ymax}-12-31]')

    full_q = ' AND '.join(q_parts)
    rows = min(max(limit, 1), 100)
    params = {
        'q': full_q,
        'fl[]': ['identifier', 'title', 'date', 'creator', 'collection', 'description'],
        'rows': str(rows),
        'page': '1',
        'output': 'json',
    }
    url = 'https://archive.org/advancedsearch.php?' + urllib_parse.urlencode(params, doseq=True)
    raw = rate_limited_get_json(url)
    resp = raw.get('response', {})
    docs = []
    for d in (resp.get('docs') or [])[:limit]:
        ident = d.get('identifier', '')
        desc = d.get('description')
        if isinstance(desc, list):
            desc = ' '.join(str(x) for x in desc)
        docs.append({
            'identifier': ident,
            'title': d.get('title'),
            'date': d.get('date'),
            'creator': d.get('creator'),
            'collection': d.get('collection'),
            'snippet': strip_html(desc)[:500] if desc else '',
            'url': f'https://archive.org/details/{ident}' if ident else '',
            'djvu_text_url': f'https://archive.org/download/{ident}/{ident}_djvu.txt' if ident else '',
        })
    return {
        'archive': 'Internet Archive Historic Newspapers & Periodicals (advancedsearch.php)',
        'status': 'VERIFIED_HTTP_200',
        'query_url': url,
        'solr_query': full_q,
        'num_found': resp.get('numFound', len(docs)),
        'returned': len(docs),
        'records': docs,
    }


# ---------------------------------------------------------------------------
# 4. Official UK Gazettes (London, Edinburgh & Belfast, 1665-present)
# ---------------------------------------------------------------------------
def search_uk_gazette(
    query: str,
    edition: str,
    start_year: str,
    end_year: str,
    limit: int,
) -> dict:
    """Query the Official London, Edinburgh & Belfast Gazette JSON API."""
    params: list[tuple[str, str]] = [
        ('text', query),
        ('results-page-size', str(min(max(limit, 1), 100))),
        ('results-page', '1'),
    ]
    if start_year:
        params.append(('start-publish-date', f'{start_year.strip()}-01-01'))
    if end_year:
        params.append(('end-publish-date', f'{end_year.strip()}-12-31'))
    if edition and edition.lower() != 'all':
        params.append(('edition', edition.capitalize()))

    url = 'https://www.thegazette.co.uk/all-notices/notice/data.json?' + urllib_parse.urlencode(params)
    raw = rate_limited_get_json(url)
    entries = raw.get('entry') or []
    if isinstance(entries, dict):
        entries = [entries]
    records = []
    for e in entries[:limit]:
        records.append({
            'id': e.get('id'),
            'title': e.get('title'),
            'published': e.get('published'),
            'updated': e.get('updated'),
            'snippet': strip_html(e.get('content'))[:500],
        })
    return {
        'archive': 'The Gazette (Official London, Edinburgh & Belfast Gazettes, 1665-present)',
        'status': 'VERIFIED_HTTP_200',
        'query_url': url,
        'query': query,
        'edition': edition,
        'total_found': int(raw.get('f:total', len(records))),
        'returned': len(records),
        'records': records,
    }


# ---------------------------------------------------------------------------
# 5. Europeana Historic Text & Newspaper Search (api.europeana.eu)
# ---------------------------------------------------------------------------
def search_europeana_newspapers(
    query: str,
    country: str,
    newspaper_bias: bool,
    limit: int,
) -> dict:
    """Query Europeana v2 Search API for European digitized texts & newspapers."""
    effective_q = query.strip()
    if newspaper_bias:
        effective_q = f'({effective_q}) AND (newspaper OR avis OR tidning OR zeitung OR gazette OR courant OR journal)'
    params: list[tuple[str, str]] = [
        ('wskey', os.environ.get('EUROPEANA_API_KEY', 'api2demo')),
        ('query', effective_q),
        ('qf', 'TYPE:TEXT'),
        ('rows', str(min(max(limit, 1), 100))),
    ]
    if country.strip():
        params.append(('qf', f'COUNTRY:{country.strip().lower()}'))

    url = 'https://api.europeana.eu/record/v2/search.json?' + urllib_parse.urlencode(params)
    raw = rate_limited_get_json(url)
    items = []
    for it in (raw.get('items') or [])[:limit]:
        title = it.get('title')
        if isinstance(title, list):
            title = title[0] if title else ''
        cnt = it.get('country')
        if isinstance(cnt, list):
            cnt = cnt[0] if cnt else ''
        dp = it.get('dataProvider')
        if isinstance(dp, list):
            dp = dp[0] if dp else ''
        yr = it.get('year')
        if isinstance(yr, list):
            yr = yr[0] if yr else ''
        items.append({
            'id': it.get('id'),
            'title': title,
            'country': cnt,
            'data_provider': dp,
            'year': yr,
            'url': it.get('guid') or f"https://www.europeana.eu/item{it.get('id', '')}",
        })
    return {
        'archive': 'Europeana Pan-European Historic Text & Newspaper API',
        'status': 'VERIFIED_HTTP_200',
        'query_url': url,
        'query': effective_q,
        'total_results': raw.get('totalResults', len(items)),
        'returned': len(items),
        'records': items,
    }


# ---------------------------------------------------------------------------
# 6. Deterministic OCR Fuzz & Obituary/Social-Column Query Generator
# ---------------------------------------------------------------------------
OCR_CONFUSION_RULES: list[tuple[str, str, str]] = [
    ('rn', 'm', 'rn <-> m ligature merge/split'),
    ('m', 'rn', 'm <-> rn ligature split'),
    ('cl', 'd', 'cl <-> d letterform confusion'),
    ('d', 'cl', 'd <-> cl letterform confusion'),
    ('c', 'e', 'c <-> e broken crossbar'),
    ('e', 'c', 'e <-> c filled counter'),
    ('l', '1', 'l <-> 1 digit substitution'),
    ('l', 'I', 'l <-> I uppercase-I confusion'),
    ('I', 'l', 'I <-> l lowercase-l confusion'),
    ('h', 'b', 'h <-> b broken ascender/loop'),
    ('b', 'h', 'b <-> h open bottom loop'),
    ('u', 'n', 'u <-> n inverted arch'),
    ('n', 'u', 'n <-> u broken arch'),
    ('f', 't', 'f <-> t crossbar/hook confusion'),
    ('t', 'f', 't <-> f hook confusion'),
    ('S', '5', 'S <-> 5 digit substitution'),
    ('5', 'S', '5 <-> S letter substitution'),
    ('B', '8', 'B <-> 8 digit substitution'),
    ('8', 'B', '8 <-> B letter substitution'),
    ('ii', 'u', 'ii <-> u dot/arch merge'),
    ('u', 'ii', 'u <-> ii split'),
    ('vv', 'w', 'vv <-> w double-v merge'),
    ('w', 'vv', 'w <-> vv double-v split'),
]


def generate_ocr_variants(token: str, max_variants: int = 25) -> dict:
    """Generate 1-edit and key multi-edit 19th-century newsprint OCR variants."""
    clean = token.strip()
    single_edit: list[dict[str, str]] = []
    seen = {clean.lower()}

    for src, dst, rule_label in OCR_CONFUSION_RULES:
        start = 0
        while True:
            idx = clean.find(src, start)
            if idx == -1:
                break
            cand = clean[:idx] + dst + clean[idx + len(src):]
            if cand.lower() not in seen:
                seen.add(cand.lower())
                single_edit.append({'variant': cand, 'rule': rule_label})
            start = idx + 1

    # Also test case-insensitive match for single-char rules on lowercase positions if src was lowercase
    # Line-break hyphenation splits (column-edge word wrap artifacts in narrow 19th-c. columns)
    hyphen_splits: list[str] = []
    if len(clean) >= 5:
        mid = len(clean) // 2
        for split_idx in sorted({max(2, mid - 1), mid, min(len(clean) - 2, mid + 1)}):
            left, right = clean[:split_idx], clean[split_idx:]
            hyphen_splits.append(f'{left}- {right}')
            hyphen_splits.append(f'{left}-{right}')
            hyphen_splits.append(f'"{left}" "{right}"')

    return {
        'original': clean,
        'ocr_variants': single_edit[:max_variants],
        'line_break_hyphen_splits': hyphen_splits,
    }


def build_ocr_fuzz_queries(
    surname: str,
    given: str,
    spouse_given: str,
    town: str,
    street_number: str,
    street_name: str,
    max_variants: int,
) -> dict:
    """Generate deterministic OCR corruption variants and obituary/social boolean queries."""
    surname_clean = surname.strip()
    given_clean = given.strip()
    spouse_clean = spouse_given.strip()
    town_clean = town.strip()

    surname_data = generate_ocr_variants(surname_clean, max_variants=max_variants)
    given_data = generate_ocr_variants(given_clean, max_variants=min(max_variants, 12)) if given_clean else None

    top_variants = [v['variant'] for v in surname_data['ocr_variants'][:8]]
    or_terms = [f'"{surname_clean}"'] + [f'"{v}"' for v in top_variants]
    surname_or_clause = '(' + ' OR '.join(or_terms) + ')'
    town_suffix = f' AND "{town_clean}"' if town_clean else ''

    boolean_queries: dict[str, list[str]] = {
        'ocr_fuzzy_surname_or': [
            f'{surname_or_clause}{town_suffix}',
            f'{surname_or_clause} AND ("died" OR "obituary" OR "funeral" OR "aged")',
        ],
        'coverture_and_married_woman': [],
        'obituary_and_migration_clues': [],
        'estate_probate_and_legal': [
            f'"{surname_clean}" AND ("estate of" OR "letters testamentary" OR "orphans court" OR "administratrix" OR "executor"){town_suffix}',
            f'"{surname_clean}" AND ("Card of Thanks" OR "card of thanks"){town_suffix}',
            f'"{surname_clean}" AND ("sheriff sale" OR "delinquent tax" OR "partition" OR "heirs of"){town_suffix}',
        ],
        'social_and_visiting_columns': [
            f'"{surname_clean}" AND ("visiting her sister" OR "visiting his brother" OR "visiting relatives" OR "guest of"){town_suffix}',
            f'"{surname_clean}" AND ("golden wedding" OR "50th anniversary" OR "family reunion"){town_suffix}',
        ],
        'address_only_without_surname': [],
    }

    if spouse_clean:
        boolean_queries['coverture_and_married_woman'].extend([
            f'"Mrs. {spouse_clean} {surname_clean}"{town_suffix}',
            f'"Mrs {spouse_clean} {surname_clean}"{town_suffix}',
            f'"Mrs. {spouse_clean[0]}. {surname_clean}"{town_suffix}',
            f'("{spouse_clean} {surname_clean}" AND ("widow of" OR "relict of" OR "wife of")){town_suffix}',
        ])
    else:
        boolean_queries['coverture_and_married_woman'].append(
            f'"Mrs." AND "{surname_clean}" AND ("widow of" OR "relict of" OR "wife of"){town_suffix}'
        )

    if given_clean:
        boolean_queries['obituary_and_migration_clues'].extend([
            f'"{given_clean} {surname_clean}" AND ("survived by" OR "leaves" OR "preceded in death"){town_suffix}',
            f'"{given_clean} {surname_clean}" AND ("formerly of" OR "native of" OR "born in"){town_suffix}',
            f'"{surname_clean}, {given_clean}" AND ("died" OR "funeral" OR "interment"){town_suffix}',
        ])
        boolean_queries['social_and_visiting_columns'].append(
            f'"{given_clean} {surname_clean}" AND ("visiting her sister" OR "visiting his brother" OR "returned from"){town_suffix}'
        )
    else:
        boolean_queries['obituary_and_migration_clues'].extend([
            f'"{surname_clean}" AND ("survived by" OR "preceded in death"){town_suffix}',
            f'"{surname_clean}" AND ("formerly of" OR "native of" OR "born in"){town_suffix}',
        ])

    if street_number.strip() and street_name.strip():
        num = street_number.strip()
        st = re.sub(r'\b(street|st\.?|avenue|ave\.?|road|rd\.?|lane|ln\.?|drive|dr\.?)\b', '', street_name, flags=re.I).strip()
        boolean_queries['address_only_without_surname'] = [
            f'"{num} {st}" AND ("died" OR "funeral" OR "obituary" OR "interment" OR "residence")',
            f'"{num} {st}" NOT "{surname_clean}"',
            f'{num} {st}' + (f' {town_clean}' if town_clean else ''),
        ]
    else:
        boolean_queries['address_only_without_surname'] = [
            'Provide --street-number and --street-name to generate surname-free reverse address queries (catches severely garbled OCR).'
        ]

    return {
        'tool': 'ocr-fuzz-query',
        'inputs': {
            'surname': surname_clean,
            'given': given_clean,
            'spouse_given': spouse_clean,
            'town': town_clean,
            'street_number': street_number.strip(),
            'street_name': street_name.strip(),
        },
        'surname_ocr_analysis': surname_data,
        'given_ocr_analysis': given_data,
        'boolean_queries': boolean_queries,
        'portal_tips': {
            'internet_archive': 'Use unquoted tokens for house-number address queries; IA FTS dislikes quoted numeric phrases.',
            'delpher_sru': 'Combine surname OR variants with dc.type="familiebericht" for Dutch birth/marriage/death announcements.',
            'uk_gazette': 'Search surname + county/regiment/solicitor surname for statutory probate & creditor notices.',
            'chronicling_america_browser': 'Use proximity search (~5) in browser UI when LoC API is unavailable.',
        },
    }


# ---------------------------------------------------------------------------
# 7. Deterministic Obituary & Notice Clue Extractor
# ---------------------------------------------------------------------------
LODGE_PATTERNS: list[tuple[str, str]] = [
    ('Masons / Freemasons', r'\b(?:F\.?\s*&\s*A\.?\s*M\.?|A\.?\s*F\.?\s*&\s*A\.?\s*M\.?|Free\s+and\s+Accepted\s+Masons|Masonic\s+Lodge|Freemasons?)\b'),
    ('Order of the Eastern Star', r'\b(?:O\.?\s*E\.?\s*S\.?|Order\s+of\s+(?:the\s+)?Eastern\s+Star)\b'),
    ('Odd Fellows (I.O.O.F.)', r'\b(?:I\.?\s*O\.?\s*O\.?\s*F\.?|Independent\s+Order\s+of\s+Odd\s+Fellows|Odd\s+Fellows)\b'),
    ('Rebekahs', r'\bRebekah\s+(?:Lodge|Degree)\b'),
    ('Knights of Pythias', r'\b(?:K\.?\s*of\s*P\.?|Knights?\s+of\s+Pythias)\b'),
    ('Grand Army of the Republic (G.A.R.)', r'\b(?:G\.?\s*A\.?\s*R\.?|Grand\s+Army\s+of\s+the\s+Republic)\b'),
    ('Womans Relief Corps (W.R.C.)', r'\b(?:W\.?\s*R\.?\s*C\.?|Woman\'?s\s+Relief\s+Corps)\b'),
    ('Elks (B.P.O.E.)', r'\b(?:B\.?\s*P\.?\s*O\.?\s*E\.?|Elks\s+Lodge)\b'),
    ('Woodmen of the World / M.W.A.', r'\b(?:Woodmen\s+of\s+the\s+World|Modern\s+Woodmen|M\.?\s*W\.?\s*A\.?)\b'),
    ('Knights of Columbus', r'\b(?:K\.?\s*of\s*C\.?|Knights?\s+of\s+Columbus)\b'),
    ('Orange Lodge (L.O.L.)', r'\b(?:L\.?\s*O\.?\s*L\.?|Loyal\s+Orange\s+(?:Lodge|Institution)|Orange\s+Lodge)\b'),
    ('Royal Arcanum', r'\bRoyal\s+Arcanum\b'),
    ('Foresters (I.O.F. / A.O.F.)', r'\b(?:Independent\s+Order\s+of\s+Foresters|Ancient\s+Order\s+of\s+Foresters|Foresters)\b'),
    ('American Legion / V.F.W.', r'\b(?:American\s+Legion|V\.?\s*F\.?\s*W\.?|Veterans\s+of\s+Foreign\s+Wars)\b'),
]


def _tag_clues(items: list[str], category: str) -> list[dict[str, str]]:
    seen = set()
    out = []
    for raw in items:
        cleaned = re.sub(r'\s+', ' ', raw).strip(' ,;.')
        if not cleaned or cleaned.lower() in seen:
            continue
        seen.add(cleaned.lower())
        out.append({
            'category': category,
            'text': cleaned,
            'status': 'CLUE_NEEDS_PRIMARY_VERIFICATION',
        })
    return out


def _split_clauses(text: str) -> list[str]:
    """Split text into sentences/clauses without breaking on common genealogical abbreviations."""
    abbr = r'(?:Mrs|Mr|Ms|Dr|Rev|Hon|Capt|Gen|Lt|Col|Maj|Sgt|Prof|St|Co|Ave|Rd|Blvd|Ln|Pl|Ct|No|Jr|Sr|inst|ult|prox|Jan|Feb|Mar|Apr|Aug|Sept|Oct|Nov|Dec)'
    # Temporarily protect abbreviation dots, single-letter initial dots (A.), and dotted lodge acronyms (I.O.O.F.)
    sentinel = '\u2024'
    protected = re.sub(rf'\b({abbr})\.', rf'\1{sentinel}', text, flags=re.I)
    protected = re.sub(r'\b([A-Z])\.', rf'\1{sentinel}', protected)
    protected = re.sub(r'([A-Z])\.(?=[A-Z\s&])', rf'\1{sentinel}', protected)
    parts = re.split(r'[.;\n]+', protected)
    return [p.replace(sentinel, '.').strip() for p in parts if p.strip()]


def extract_obituary_clues(text: str, publication_date: str = '') -> dict:
    """Deterministically extract genealogical candidate clues and traps from obituary text."""
    norm = re.sub(r'\s+', ' ', text).strip()
    clauses = _split_clauses(norm)

    # 1. Explicit & relative dates
    month_pat = (
        r'(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|June?|July?|'
        r'Aug(?:ust)?|Sept?(?:ember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\.?'
    )
    explicit_dates = re.findall(
        rf'\b{month_pat}\s+\d{{1,2}}(?:st|nd|rd|th)?(?:,?\s+\d{{4}})?\b'
        rf'|\b\d{{1,2}}(?:st|nd|rd|th)?\s+(?:of\s+)?{month_pat}(?:,?\s+\d{{4}})?\b'
        r'|\b\d{1,2}(?:st|nd|rd|th)?\s+(?:inst\.?|ult\.?|prox\.?)\b',
        norm,
        flags=re.I,
    )
    relative_dates = re.findall(
        r'\b(?:yesterday|today|last\s+(?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)|'
        r'(?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)\s+(?:last|morning|evening|night|afternoon))\b',
        norm,
        flags=re.I,
    )

    # 2. Ages (including "in his Nth year" off-by-one trap)
    age_matches = re.findall(
        r'\b(?:aged?\s+\d{1,3}(?:\s+years?(?:,?\s+\d{1,2}\s+months?)?(?:,?\s+\d{1,2}\s+days?)?)?|'
        r'\d{1,3}\s+years?\s+of\s+age|'
        r'in\s+(?:his|her|the)\s+\d{1,3}(?:st|nd|rd|th)\s+year(?:\s+of\s+(?:his|her)\s+age)?)\b',
        norm,
        flags=re.I,
    )

    # 3. Relationship & survivor clauses (matched per protected clause)
    rel_clauses: list[str] = []
    origin_clauses: list[str] = []
    burial_clauses: list[str] = []
    for cl in clauses:
        rel_clauses.extend(re.findall(
            r'(?:survived\s+by\s+.+|'
            r'(?:leaves|leaving)\s+(?:to\s+mourn\s+)?.+|'
            r'preceded\s+in\s+death\s+by\s+.+|'
            r'(?:widow|relict|consort|wife|husband|son|daughter|mother|father)\s+of\s+[^,]+)',
            cl,
            flags=re.I,
        ))
        origin_clauses.extend(re.findall(
            r'(?:(?:formerly|late)\s+of\s+[^,]+|'
            r'native\s+of\s+[^,]+|'
            r'born\s+(?:in|at|near)\s+[^,]+|'
            r'(?:emigrated|came\s+to\s+(?:this\s+country|America|the\s+United\s+States))\s+.+)',
            cl,
            flags=re.I,
        ))
        burial_clauses.extend(re.findall(
            r'(?:inter(?:ment|red)\s+(?:at|in)\s+.+|'
            r'burial\s+(?:at|in)\s+.+|'
            r'[A-Z][a-zA-Z\s\.\'-]{1,40}\s+Cemetery\b.*|'
            r'funeral\s+(?:services?\s+)?(?:from|at)\s+.+|'
            r'pallbearers?\s*[:\-]?\s*.+)',
            cl,
            flags=re.I,
        ))

    # 4. Married women / "Mrs. ..." mentions (vital for discovering sisters' married surnames)
    mrs_mentions = re.findall(
        r'\bMrs\.?(?:\s+(?:[A-Z]\.|[A-Z][a-zA-Z\'-]+)){1,4}',
        norm,
    )

    # 7. Street addresses
    addresses = re.findall(
        r'\b\d{1,5}\s+(?:[NSEW]\.?\s+)?[A-Z0-9][a-zA-Z0-9\'\.-]+(?:\s+[A-Z][a-zA-Z\'\.-]+)?\s+'
        r'(?:St\.?|Street|Ave\.?|Avenue|Rd\.?|Road|Blvd\.?|Boulevard|Ln\.?|Lane|Dr\.?|Drive|Ct\.?|Court|Pl\.?|Place|Way|Terrace|Pike)\b',
        norm,
    )

    # 8. Fraternal & civic lodges
    lodges: list[str] = []
    for label, pat in LODGE_PATTERNS:
        if re.search(pat, norm, flags=re.I):
            lodges.append(label)

    # 9. Automated traps & warnings
    warnings: list[str] = []
    if relative_dates:
        warnings.append(
            f'DATELINE_RELATIVE_DATE_TRAP: Found relative date phrase(s) {relative_dates}. '
            'Verify the masthead publication date AND check whether the notice was reprinted from an earlier local paper or delayed in a weekly edition.'
        )
    if any(re.search(r'\b(?:inst|ult|prox)\.?\b', d, flags=re.I) for d in explicit_dates):
        warnings.append(
            'INST_ULT_DATE_TRAP: "inst." = current month of issue, "ult." = previous month, "prox." = next month. Resolve strictly against the masthead issue date.'
        )
    if any(re.search(r'in\s+(?:his|her|the)\s+\d+(?:st|nd|rd|th)\s+year', a, flags=re.I) for a in age_matches):
        warnings.append(
            'NTH_YEAR_AGE_TRAP: "in his/her Nth year" means completed age is (N - 1), NOT N (e.g., "in his 75th year" = age 74).'
        )
    if mrs_mentions:
        warnings.append(
            'COVERTURE_MRS_NAMING: "Mrs. [Husband Given] [Surname]" masks the woman\'s own given name and maiden surname; cross-check surviving brothers/sisters to reconstruct maiden name.'
        )

    return {
        'tool': 'extract-obituary-clues',
        'epistemic_rule': 'Newspaper obituaries are secondary/hearsay reports; ALL extracted items are tagged CLUE_NEEDS_PRIMARY_VERIFICATION and must be verified against civil vital records, probate, or parish registers.',
        'publication_date_input': publication_date or None,
        'extracted_clues': {
            'explicit_dates': _tag_clues(explicit_dates, 'explicit_date'),
            'relative_dates': _tag_clues(relative_dates, 'relative_date'),
            'ages': _tag_clues(age_matches, 'age'),
            'survivors_and_relationships': _tag_clues(rel_clauses, 'relationship'),
            'married_women_and_sisters': _tag_clues(mrs_mentions, 'mrs_mention'),
            'origin_and_migration': _tag_clues(origin_clauses, 'origin_migration'),
            'burial_and_funeral': _tag_clues(burial_clauses, 'burial_funeral'),
            'street_addresses': _tag_clues(addresses, 'street_address'),
            'fraternal_and_civic_lodges': _tag_clues(lodges, 'fraternal_lodge'),
        },
        'traps_and_warnings': warnings,
    }


def write_output(data: dict, output_path: str) -> None:
    parent = os.path.dirname(os.path.abspath(output_path))
    if parent:
        os.makedirs(parent, exist_ok=True)
    with open(output_path, 'w', encoding='utf-8') as f:
        json.dump(data, f, indent=2, ensure_ascii=False)
    print(f'Success! Data written to: {output_path}')


def main() -> None:
    parser = argparse.ArgumentParser(
        description='Historic Newspaper OCR & Obituary Mining CLI (HTTP-200 verified APIs + deterministic OCR/clue tools)'
    )
    sub = parser.add_subparsers(dest='command', required=True)

    # 1. nb-no-newspapers
    p_nb = sub.add_parser('nb-no-newspapers', help='Search National Library of Norway digitized newspapers (api.nb.no)')
    p_nb.add_argument('--query', required=True, help='Search query (surname, place, phrase)')
    p_nb.add_argument('--digital-only', action='store_true', help='Restrict to digitized issues (digital:Ja)')
    p_nb.add_argument('--year-min', default='', help='Optional start year YYYY')
    p_nb.add_argument('--year-max', default='', help='Optional end year YYYY')
    p_nb.add_argument('--limit', type=int, default=10, help='Maximum records to return (default: 10)')
    p_nb.add_argument('--output', required=True, help='Output JSON file path')

    # 2. nl-delpher-sru
    p_nl = sub.add_parser('nl-delpher-sru', help='Search Dutch Royal Library Delpher Historic Newspapers SRU (1618-1995)')
    p_nl.add_argument('--query', required=True, help='CQL search term or expression')
    p_nl.add_argument('--article-type', default='all', choices=['all', 'familiebericht', 'artikel', 'advertentie', 'illustratie'], help='Delpher article type filter (familiebericht = births/marriages/deaths)')
    p_nl.add_argument('--year-min', default='', help='Optional start year YYYY')
    p_nl.add_argument('--year-max', default='', help='Optional end year YYYY')
    p_nl.add_argument('--fetch-ocr', action='store_true', help='Fetch OCR XML excerpt for returned hits (rate-limited)')
    p_nl.add_argument('--limit', type=int, default=10, help='Maximum records to return (default: 10)')
    p_nl.add_argument('--output', required=True, help='Output JSON file path')

    # 3. ia-newspapers
    p_ia = sub.add_parser('ia-newspapers', help='Search Internet Archive historic newspapers & periodicals')
    p_ia.add_argument('--query', required=True, help='Search query (surname, phrase, or boolean)')
    p_ia.add_argument('--scope', default='newspapers', choices=['newspapers', 'periodicals', 'all-texts'], help='Collection scope')
    p_ia.add_argument('--year-min', default='', help='Optional start year YYYY')
    p_ia.add_argument('--year-max', default='', help='Optional end year YYYY')
    p_ia.add_argument('--limit', type=int, default=10, help='Maximum records to return (default: 10)')
    p_ia.add_argument('--output', required=True, help='Output JSON file path')

    # 4. uk-gazette
    p_uk = sub.add_parser('uk-gazette', help='Search Official London, Edinburgh & Belfast Gazettes (1665-present)')
    p_uk.add_argument('--query', required=True, help='Search text (surname, place, regiment, estate)')
    p_uk.add_argument('--edition', default='all', choices=['all', 'London', 'Edinburgh', 'Belfast'], help='Gazette edition')
    p_uk.add_argument('--start-year', default='', help='Optional start year YYYY')
    p_uk.add_argument('--end-year', default='', help='Optional end year YYYY')
    p_uk.add_argument('--limit', type=int, default=10, help='Maximum records to return (default: 10)')
    p_uk.add_argument('--output', required=True, help='Output JSON file path')

    # 5. europeana-newspapers
    p_eu = sub.add_parser('europeana-newspapers', help='Search Europeana digitized historic texts & newspapers')
    p_eu.add_argument('--query', required=True, help='Search query')
    p_eu.add_argument('--country', default='', help='Optional country filter (e.g., netherlands, germany, sweden)')
    p_eu.add_argument('--no-newspaper-bias', action='store_true', help='Search all TYPE:TEXT without adding newspaper keywords')
    p_eu.add_argument('--limit', type=int, default=10, help='Maximum records to return (default: 10)')
    p_eu.add_argument('--output', required=True, help='Output JSON file path')

    # 6. ocr-fuzz-query
    p_fuzz = sub.add_parser('ocr-fuzz-query', help='Generate 19th-c. OCR corruption variants & obituary/social boolean queries')
    p_fuzz.add_argument('--surname', required=True, help='Target surname')
    p_fuzz.add_argument('--given', default='', help='Optional given name')
    p_fuzz.add_argument('--spouse-given', default='', help='Optional husband given name for "Mrs. John Smith" queries')
    p_fuzz.add_argument('--town', default='', help='Optional town/city/county')
    p_fuzz.add_argument('--street-number', default='', help='Optional street number for surname-free address query')
    p_fuzz.add_argument('--street-name', default='', help='Optional street name for surname-free address query')
    p_fuzz.add_argument('--max-variants', type=int, default=25, help='Maximum OCR variants to emit (default: 25)')
    p_fuzz.add_argument('--output', required=True, help='Output JSON file path')

    # 7. extract-obituary-clues
    p_ext = sub.add_parser('extract-obituary-clues', help='Extract structured candidate clues & traps from raw obituary text')
    src_grp = p_ext.add_mutually_exclusive_group(required=True)
    src_grp.add_argument('--text', help='Raw obituary/notice text string')
    src_grp.add_argument('--file', help='Path to UTF-8 text file containing raw obituary/notice text')
    p_ext.add_argument('--publication-date', default='', help='Optional masthead publication date YYYY-MM-DD')
    p_ext.add_argument('--output', required=True, help='Output JSON file path')

    args = parser.parse_args()
    try:
        if args.command == 'nb-no-newspapers':
            data = search_nb_no_newspapers(args.query, args.digital_only, args.year_min, args.year_max, args.limit)
        elif args.command == 'nl-delpher-sru':
            data = search_nl_delpher_sru(args.query, args.article_type, args.year_min, args.year_max, args.fetch_ocr, args.limit)
        elif args.command == 'ia-newspapers':
            data = search_ia_newspapers(args.query, args.scope, args.year_min, args.year_max, args.limit)
        elif args.command == 'uk-gazette':
            data = search_uk_gazette(args.query, args.edition, args.start_year, args.end_year, args.limit)
        elif args.command == 'europeana-newspapers':
            data = search_europeana_newspapers(args.query, args.country, not args.no_newspaper_bias, args.limit)
        elif args.command == 'ocr-fuzz-query':
            data = build_ocr_fuzz_queries(
                args.surname,
                args.given,
                args.spouse_given,
                args.town,
                args.street_number,
                args.street_name,
                args.max_variants,
            )
        elif args.command == 'extract-obituary-clues':
            if args.file:
                with open(args.file, 'r', encoding='utf-8') as f:
                    raw_text = f.read()
            else:
                raw_text = args.text
            data = extract_obituary_clues(raw_text, args.publication_date)
        else:
            sys.exit(1)
        write_output(data, args.output)
    except Exception as e:
        print(f'Error: {e}', file=sys.stderr)
        sys.exit(1)


if __name__ == '__main__':
    main()
