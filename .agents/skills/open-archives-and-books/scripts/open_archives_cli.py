#!/usr/bin/env python3
# Copyright 2026 Jacob Cuthbertson (@ItsCuthulhu)
# Licensed under the Apache License, Version 2.0 (see LICENSE and NOTICE).
#
# /// script
# requires-python = ">=3.10"
# dependencies = []
# ///
"""CLI client for unconventional open European, British & Full-Text Book Archives:
- OpenArchieven.nl JSON API (260M+ Dutch, Belgian & Rhineland-border DTB/civil records)
- Internet Archive Full-Text Inside-Book OCR Search (40M+ digitized books, histories, directories)
- Internet Archive Reverse Street-Address Search (bypasses garbled immigrant surnames)
- Official London, Edinburgh & Belfast Gazette JSON API (1665-present probate, military & estate notices)
- Europeana Pan-European Cultural & Archival API (thousands of European archives & libraries)
- Wikidata SPARQL Read-Only Entity & Place Verifier (boundary history & historical figure verification)

Stdlib-only, cross-process file-locked 1 req/s rate limit, file-based JSON output.
"""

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

LOCK_FILE = '/tmp/open_archives_books_ratelimit.lock'
MIN_INTERVAL = 1.0


class RateLimitError(Exception):
    """Raised on HTTP 429."""


def rate_limited_get_json(url: str, timeout: int = 25, retries: int = 3, extra_headers: dict | None = None) -> dict:
    for attempt in range(retries):
        with open(LOCK_FILE, 'a+') as lf:
            fcntl.flock(lf, fcntl.LOCK_EX)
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
            fcntl.flock(lf, fcntl.LOCK_UN)

        headers = {
            'User-Agent': 'Mozilla/5.0 (compatible; GenealogyOpenArchivesCLI/2.0; +https://github.com/ItIsCuthNotCup/genealogy-agent-skills)',
            'Accept': 'application/json',
        }
        if extra_headers:
            headers.update(extra_headers)
        req = urllib_request.Request(url, headers=headers)
        try:
            with urllib_request.urlopen(req, timeout=timeout) as resp:
                return json.loads(resp.read().decode('utf-8', errors='replace'))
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


def strip_html(s: str) -> str:
    return re.sub(r'\s+', ' ', html_lib.unescape(re.sub(r'<[^>]+>', ' ', str(s or '')))).strip()


def search_openarch(name: str, place: str, eventtype: str, limit: int) -> dict:
    """Query OpenArchieven.nl (api.openarch.nl/1.0/records/search.json)."""
    params = {'name': name, 'number_show': str(min(max(limit, 1), 100))}
    if place:
        params['eventplace'] = place
    if eventtype:
        params['eventtype'] = eventtype
    url = 'https://api.openarch.nl/1.0/records/search.json?' + urllib_parse.urlencode(params)
    raw = rate_limited_get_json(url)
    resp = raw.get('response', {})
    docs = []
    for d in (resp.get('docs') or [])[:limit]:
        docs.append({
            'personname': d.get('personname'),
            'eventtype': d.get('eventtype'),
            'eventdate': d.get('eventdate'),
            'eventplace': d.get('eventplace'),
            'archive': d.get('archive'),
            'sourcetype': d.get('sourcetype'),
            'url': d.get('url'),
        })
    return {
        'archive': 'OpenArchieven.nl (Dutch / Belgian / Rhineland DTB & Civil)',
        'query_url': url,
        'number_found': resp.get('number_found', len(docs)),
        'returned': len(docs),
        'records': docs,
    }


def search_ia_fulltext(query: str, limit: int) -> dict:
    """Query Internet Archive Full-Text Inside-Book OCR Search API."""
    params = {
        'service_backend': 'fts',
        'hits_per_page': str(min(max(limit, 5), 50)),
        'user_query': query,
    }
    url = 'https://archive.org/services/search/beta/page_production/?' + urllib_parse.urlencode(params)
    raw = rate_limited_get_json(url)
    hits_box = raw.get('response', {}).get('body', {}).get('hits', {})
    hits = []
    for h in (hits_box.get('hits') or [])[:limit]:
        fields = h.get('fields') or {}
        ident = fields.get('identifier') or h.get('id', '')
        hits.append({
            'identifier': ident,
            'title': fields.get('title'),
            'creator': fields.get('creator'),
            'date': fields.get('date') or fields.get('year'),
            'url': f'https://archive.org/details/{ident}' if ident else '',
            'snippets': [strip_html(s) for s in (h.get('highlight') or {}).get('text', [])[:3]],
        })
    return {
        'archive': 'Internet Archive Full-Text Inside-Book OCR Search',
        'query_url': url,
        'query': query,
        'total_hits': hits_box.get('total', len(hits)),
        'returned': len(hits),
        'results': hits,
    }


def search_ia_address(street_number: str, street_name: str, city: str, limit: int) -> dict:
    """Reverse street-address full-text OCR search on Internet Archive.

    Bypasses surname garbling by searching house number + street name + city
    (using unquoted tokens since IA's FTS backend rejects quoted numeric phrases).
    """
    num = street_number.strip()
    st = re.sub(r'\b(street|st\.?|avenue|ave\.?|road|rd\.?|lane|ln\.?)\b', '', street_name, flags=re.I).strip()
    city_part = f' {city.strip()}' if city.strip() else ''
    expr = f'{num} {st}{city_part}'
    res = search_ia_fulltext(expr, limit)
    if not res.get('results') and city.strip():
        alt_res = search_ia_fulltext(f'{num} {st}', limit)
        if alt_res.get('results'):
            res = alt_res
    res['archive'] = 'Internet Archive Reverse Street-Address Full-Text Search'
    res['address_query'] = {'street_number': num, 'street_name': st, 'city': city.strip()}
    return res


def search_uk_gazette(query: str, edition: str, start_year: str, end_year: str, limit: int) -> dict:
    """Query the Official London, Edinburgh & Belfast Gazette JSON API (1665-present).

    Finds statutory probate creditor notices (naming executors & exact death dates),
    bankruptcies, military commissions, awards, and name changes across England,
    Scotland, and Northern Ireland.
    """
    ed = (edition or 'all').strip().lower()
    ed_prefix = {
        'all': 'all-notices',
        'london': 'London',
        'edinburgh': 'Edinburgh',
        'belfast': 'Belfast',
    }.get(ed, 'all-notices')

    params = {
        'text': query,
        'results-page-size': str(min(max(limit, 1), 100)),
        'results-page': '1',
    }
    if start_year:
        params['start-publish-date'] = f'{start_year}-01-01'
    if end_year:
        params['end-publish-date'] = f'{end_year}-12-31'

    # The unified all-notices endpoint supports text + edition filtering reliably
    url = f'https://www.thegazette.co.uk/all-notices/notice/data.json?{urllib_parse.urlencode(params)}'
    if ed_prefix != 'all-notices':
        url += '&' + urllib_parse.urlencode({'edition': ed_prefix})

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
            'snippet': strip_html(e.get('content'))[:450],
        })
    return {
        'archive': 'The Gazette (Official London, Edinburgh & Belfast Gazettes, 1665-present)',
        'query_url': url,
        'query': query,
        'edition': edition,
        'total_found': int(raw.get('f:total', len(records))),
        'returned': len(records),
        'records': records,
    }


def search_europeana(query: str, country: str, limit: int) -> dict:
    """Query Europeana Pan-European Cultural & Archival API."""
    params = {
        'wskey': os.environ.get('EUROPEANA_API_KEY', 'apidemo'),
        'query': query,
        'rows': str(min(max(limit, 1), 100)),
    }
    if country.strip():
        params['qf'] = f'COUNTRY:{country.strip().lower()}'
    url = 'https://api.europeana.eu/record/v2/search.json?' + urllib_parse.urlencode(params)
    raw = rate_limited_get_json(url)
    items = []
    for it in (raw.get('items') or [])[:limit]:
        items.append({
            'id': it.get('id'),
            'title': (it.get('title') or [''])[0] if isinstance(it.get('title'), list) else it.get('title'),
            'country': (it.get('country') or [''])[0] if isinstance(it.get('country'), list) else it.get('country'),
            'data_provider': (it.get('dataProvider') or [''])[0] if isinstance(it.get('dataProvider'), list) else it.get('dataProvider'),
            'year': (it.get('year') or [''])[0] if isinstance(it.get('year'), list) else it.get('year'),
            'type': it.get('type'),
            'url': it.get('guid') or f"https://www.europeana.eu/item{it.get('id', '')}",
        })
    return {
        'archive': 'Europeana Pan-European Archival & Library API',
        'query_url': url.replace(params['wskey'], '***'),
        'query': query,
        'country_filter': country,
        'total_results': raw.get('totalResults', len(items)),
        'returned': len(items),
        'items': items,
    }


def query_wikidata(entity_label: str, sparql: str, limit: int) -> dict:
    """Run a read-only Wikidata SPARQL lookup for historical entities, places, or deeds."""
    if sparql.strip():
        q = sparql.strip()
    else:
        safe = entity_label.replace('"', '\\"').strip()
        q = (
            'SELECT ?item ?itemLabel ?itemDescription ?birth ?death WHERE { '
            f'?item rdfs:label "{safe}"@en . '
            'OPTIONAL { ?item wdt:P569 ?birth . } '
            'OPTIONAL { ?item wdt:P570 ?death . } '
            'SERVICE wikibase:label { bd:serviceParam wikibase:language "en". } '
            f'}} LIMIT {min(max(limit, 1), 50)}'
        )
    url = 'https://query.wikidata.org/sparql?' + urllib_parse.urlencode({'format': 'json', 'query': q})
    raw = rate_limited_get_json(url, extra_headers={'Accept': 'application/sparql-results+json'})
    rows = []
    for b in (raw.get('results', {}).get('bindings') or [])[:limit]:
        rows.append({k: v.get('value') for k, v in b.items()})
    return {
        'archive': 'Wikidata SPARQL Knowledge Graph',
        'sparql': q,
        'returned': len(rows),
        'results': rows,
    }


def write_output(data: dict, output_path: str):
    with open(output_path, 'w', encoding='utf-8') as f:
        json.dump(data, f, indent=2, ensure_ascii=False)
    print(f'Success! Data written to: {output_path}')


def main():
    parser = argparse.ArgumentParser(
        description='Open European, British Gazette, Europeana, Wikidata & Internet Archive Full-Text CLI'
    )
    sub = parser.add_subparsers(dest='command', required=True)

    p_oa = sub.add_parser('openarch', help='Search OpenArchieven.nl (260M+ Dutch/Belgian/Rhineland records)')
    p_oa.add_argument('--name', required=True, help='Person name or surname (keep town separate in --place!)')
    p_oa.add_argument('--place', default='', help='Optional town/place filter (e.g., Hoek, Meeden, Dinteloord)')
    p_oa.add_argument('--eventtype', default='', help='Optional Dutch event type (Doop, Trouwen, Begraven, Geboorte, Overlijden)')
    p_oa.add_argument('--limit', type=int, required=True, help='Maximum records to return')
    p_oa.add_argument('--output', required=True, help='Output JSON path')

    p_ia = sub.add_parser('ia-fulltext', help='Full-text inside-book OCR search across 40M+ Internet Archive books & histories')
    p_ia.add_argument('--query', required=True, help='Boolean/phrase query (e.g., \'"Drumlongfield" Cuthbertson\')')
    p_ia.add_argument('--limit', type=int, required=True, help='Maximum book hits to return')
    p_ia.add_argument('--output', required=True, help='Output JSON path')

    p_addr = sub.add_parser('ia-address', help='Reverse street-address full-text OCR search (bypasses surname garbling)')
    p_addr.add_argument('--number', required=True, help='House number (e.g., 437, 5527, 5745)')
    p_addr.add_argument('--street', required=True, help='Street name (e.g., Woodlawn, Baynton, Vine)')
    p_addr.add_argument('--city', default='', help='Optional city filter (e.g., Philadelphia)')
    p_addr.add_argument('--limit', type=int, required=True, help='Maximum book/directory hits to return')
    p_addr.add_argument('--output', required=True, help='Output JSON path')

    p_gz = sub.add_parser('uk-gazette', help='Search Official London, Edinburgh & Belfast Gazette JSON API (1665-present)')
    p_gz.add_argument('--query', required=True, help='Search text (e.g., "Cuthbertson Fermanagh", "Fyffe Tyrone")')
    p_gz.add_argument('--edition', default='all', choices=['all', 'London', 'Edinburgh', 'Belfast'], help='Gazette edition')
    p_gz.add_argument('--start-year', default='', help='Optional start year YYYY')
    p_gz.add_argument('--end-year', default='', help='Optional end year YYYY')
    p_gz.add_argument('--limit', type=int, required=True, help='Maximum notices to return')
    p_gz.add_argument('--output', required=True, help='Output JSON path')

    p_eu = sub.add_parser('europeana', help='Search Europeana Pan-European Cultural & Archival API')
    p_eu.add_argument('--query', required=True, help='Search query (surname, town, or historical figure)')
    p_eu.add_argument('--country', default='', help='Optional country filter (e.g., netherlands, italy, germany, france)')
    p_eu.add_argument('--limit', type=int, required=True, help='Maximum items to return')
    p_eu.add_argument('--output', required=True, help='Output JSON path')

    p_wd = sub.add_parser('wikidata', help='Query Wikidata SPARQL for historical figure / place verification')
    p_wd.add_argument('--entity', default='', help='Exact English label to look up (e.g., "Drumlongfield")')
    p_wd.add_argument('--sparql', default='', help='Optional custom read-only SPARQL query (overrides --entity)')
    p_wd.add_argument('--limit', type=int, required=True, help='Maximum rows to return')
    p_wd.add_argument('--output', required=True, help='Output JSON path')

    args = parser.parse_args()
    try:
        if args.command == 'openarch':
            data = search_openarch(args.name, args.place, args.eventtype, args.limit)
        elif args.command == 'ia-fulltext':
            data = search_ia_fulltext(args.query, args.limit)
        elif args.command == 'ia-address':
            data = search_ia_address(args.number, args.street, args.city, args.limit)
        elif args.command == 'uk-gazette':
            data = search_uk_gazette(args.query, args.edition, args.start_year, args.end_year, args.limit)
        elif args.command == 'europeana':
            data = search_europeana(args.query, args.country, args.limit)
        elif args.command == 'wikidata':
            if not args.entity and not args.sparql:
                raise ValueError('Provide either --entity or --sparql')
            data = query_wikidata(args.entity, args.sparql, args.limit)
        else:
            sys.exit(1)
        write_output(data, args.output)
    except Exception as e:
        print(f'Error: {e}', file=sys.stderr)
        sys.exit(1)


if __name__ == '__main__':
    main()
