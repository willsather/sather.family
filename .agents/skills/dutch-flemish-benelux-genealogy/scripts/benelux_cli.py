#!/usr/bin/env python3
# Copyright 2026 Jacob Cuthbertson (@ItsCuthulhu)
# Licensed under the Apache License, Version 2.0 (see LICENSE and NOTICE).
#
# /// script
# requires-python = ">=3.10"
# dependencies = []
# ///
"""Stdlib-only CLI for Dutch, Flemish & Benelux Genealogy (+ Dutch Colonial Corridors).

Live HTTP-200 verified endpoints:
  delpher-sru        Koninklijke Bibliotheek Delpher SRU (jsru.kb.nl: DDD_artikel 1618-1995
                     newspapers incl. familieberichten & Indies/Suriname press, GGC books, ANP)
  benelux-places     Official PDOK Locatieserver (NL), Vlaanderen Geopunt (Flanders/BE),
                     and Wikidata SPARQL (NL/BE/LU voormalige gemeenten & historical entities)
  europeana-benelux  Europeana Search API v2 filtered to Netherlands, Belgium & Luxembourg
  ia-benelux         Internet Archive advancedsearch.php for Benelux genealogies & almanacs

Deterministic local forensic & routing tools:
  dutch-name-analyze Tussenvoegsel splitter, pre-1811 Dutch/Flemish patronymics, regional
                     spelling shifts, 1811 Naamsaanneming, and Protest-Surname Anti-Myth Firewall
  route-benelux      Archive, statutory privacy-window (100/75/50), Huwelijksbijlagen,
                     Bevolkingsregisters, Antwerp Vreemdelingendossiers & Colonial router

Enforces cross-process 1 req/s fcntl rate limiting (/tmp/benelux_ratelimit.lock) on all HTTP calls
and writes structured UTF-8 JSON to --output.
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
import xml.etree.ElementTree as ET
from urllib import error as urllib_error
from urllib import parse as urllib_parse
from urllib import request as urllib_request

LOCK_FILE = '/tmp/benelux_ratelimit.lock'
MIN_INTERVAL = 1.0
CURRENT_YEAR = dt.date.today().year
USER_AGENT = (
    'BeneluxGenealogyCLI/1.0 '
    '(+https://github.com/ItIsCuthNotCup/genealogy-agent-skills)'
)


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
            'User-Agent': USER_AGENT,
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


def strip_accents(text: str) -> str:
    nfkd = unicodedata.normalize('NFKD', text)
    return ''.join(ch for ch in nfkd if not unicodedata.combining(ch))


# =============================================================================
# 1. Delpher SRU (jsru.kb.nl) — VERIFIED HTTP 200
# =============================================================================
def _format_cql_term(query: str) -> str:
    q = query.strip()
    if not q:
        raise ValueError('Query cannot be empty.')
    # Preserve explicit CQL expressions / quoted phrases / boolean queries
    if (
        '"' in q
        or '(' in q
        or '=' in q
        or re.search(r'\b(AND|OR|NOT)\b', q)
    ):
        return q
    if ' ' in q:
        return f'"{q}"'
    return q


def cmd_delpher_sru(args: argparse.Namespace) -> dict:
    collection = args.collection
    cql_parts = [_format_cql_term(args.query)]

    if collection == 'DDD_artikel' and args.type != 'all':
        cql_parts.append(f'type={args.type}')

    if collection == 'DDD_artikel':
        if args.region == 'indies':
            cql_parts.append(
                '(Batavia OR Soerabaja OR Semarang OR Bandoeng OR Medan OR '
                'Soerakarta OR Djokjakarta OR "Nederlands-Indië" OR "Nederlandsch-Indië")'
            )
        elif args.region == 'suriname-antilles':
            cql_parts.append(
                '(Paramaribo OR Suriname OR Curaçao OR Curacao OR Aruba OR '
                '"Nederlandsche Antillen" OR "West-Indië")'
            )

    if args.year_min:
        ymin = args.year_min.strip()
        if not re.fullmatch(r'\d{4}', ymin):
            raise ValueError('--year-min must be a 4-digit year YYYY.')
        cql_parts.append(f'date >= {ymin}')
    if args.year_max:
        ymax = args.year_max.strip()
        if not re.fullmatch(r'\d{4}', ymax):
            raise ValueError('--year-max must be a 4-digit year YYYY.')
        cql_parts.append(f'date <= {ymax}')

    cql = ' AND '.join(cql_parts)
    max_recs = min(max(args.limit, 1), 50)
    params = {
        'version': '1.2',
        'operation': 'searchRetrieve',
        'x-collection': collection,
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
        'diag': 'http://www.loc.gov/zing/srw/diagnostic/',
    }
    total_text = root.findtext('srw:numberOfRecords', default='0', namespaces=ns)
    diag_msg = root.findtext('.//diag:message', default='', namespaces=ns)

    records = []
    ocr_fetched = 0
    ocr_limit = max(args.fetch_ocr, 0)
    for rec in root.findall('.//srw:record', ns)[:max_recs]:
        rd = rec.find('srw:recordData', ns)
        if rd is None:
            continue
        ident = rd.findtext('dc:identifier', default='', namespaces=ns)
        if ident.startswith('http'):
            delpher_url = ident[:-4] if ident.endswith(':ocr') else ident
            ocr_url = ident if ident.endswith(':ocr') else None
        else:
            delpher_url = f'https://webggc.oclc.org/cbs/DB=2.37/CMD?ACT=SRCHA&IKT=12&TRM={ident}' if ident else ''
            ocr_url = None
        entry: dict[str, object] = {
            'date': rd.findtext('dc:date', default='', namespaces=ns),
            'title': rd.findtext('dc:title', default='', namespaces=ns),
            'type': rd.findtext('dc:type', default='', namespaces=ns),
            'publisher': [p.text for p in rd.findall('dc:publisher', ns) if p.text],
            'source': rd.findtext('dc:source', default='', namespaces=ns),
            'issued_span': rd.findtext('dcx:issued', default='', namespaces=ns),
            'identifier': ident,
            'ocr_resolver_url': ocr_url,
            'delpher_url': delpher_url,
        }
        if ocr_fetched < ocr_limit and ocr_url:
            try:
                ocr_bytes = rate_limited_get_bytes(ocr_url)
                ocr_root = ET.fromstring(ocr_bytes)
                ocr_text = ' '.join(t.strip() for t in ocr_root.itertext() if t and t.strip())
                entry['ocr_excerpt'] = re.sub(r'\s+', ' ', ocr_text)[:1200]
                ocr_fetched += 1
            except Exception as exc:
                entry['ocr_error'] = str(exc)
        records.append(entry)

    return {
        'archive': f'Koninklijke Bibliotheek Delpher SRU ({collection})',
        'status': 'VERIFIED_HTTP_200',
        'query_url': url,
        'collection': collection,
        'cql_query': cql,
        'diagnostic': diag_msg or None,
        'total_records': int(total_text) if total_text.isdigit() else len(records),
        'returned': len(records),
        'records': records,
    }


# =============================================================================
# 2. Benelux Places & Historical Gazetteer (PDOK + Geopunt + Wikidata) — VERIFIED HTTP 200
# =============================================================================
def _query_pdok_nl(place: str, limit: int) -> dict:
    params = {
        'q': place,
        'fq': 'type:(woonplaats OR gemeente)',
        'rows': str(min(max(limit, 1), 25)),
    }
    url = 'https://api.pdok.nl/bzk/locatieserver/search/v3_1/free?' + urllib_parse.urlencode(params)
    raw = rate_limited_get_json(url)
    resp = raw.get('response', {})
    docs = []
    for d in (resp.get('docs') or [])[:limit]:
        docs.append({
            'id': d.get('identificatie'),
            'type': d.get('type'),
            'display_name': d.get('weergavenaam'),
            'woonplaats': d.get('woonplaatsnaam'),
            'gemeente': d.get('gemeentenaam'),
            'gemeentecode': d.get('gemeentecode'),
            'provincie': d.get('provincienaam'),
            'centroid_wgs84': d.get('centroide_ll'),
        })
    return {
        'source': 'PDOK Locatieserver (Dutch Kadaster / BZK BAG)',
        'status': 'VERIFIED_HTTP_200',
        'query_url': url,
        'total_found': resp.get('numFound', len(docs)),
        'returned': len(docs),
        'results': docs,
    }


def _query_geopunt_flanders(place: str, limit: int) -> dict:
    params = {
        'q': place,
        'c': str(min(max(limit, 1), 25)),
    }
    url = 'https://geo.api.vlaanderen.be/geolocation/v4/Location?' + urllib_parse.urlencode(params)
    raw = rate_limited_get_json(url)
    items = []
    for r in (raw.get('LocationResult') or [])[:limit]:
        loc = r.get('Location') or {}
        items.append({
            'id': r.get('ID'),
            'formatted_address': r.get('FormattedAddress'),
            'municipality': r.get('Municipality'),
            'zipcode': r.get('Zipcode'),
            'location_type': r.get('LocationType'),
            'lat_wgs84': loc.get('Lat_WGS84'),
            'lon_wgs84': loc.get('Lon_WGS84'),
        })
    return {
        'source': 'Vlaanderen Geopunt Geolocation API (Flemish Government)',
        'status': 'VERIFIED_HTTP_200',
        'query_url': url,
        'returned': len(items),
        'results': items,
    }


def _query_wikidata_benelux(place: str, sparql: str, limit: int) -> dict:
    if sparql.strip():
        q = sparql.strip()
    else:
        safe = place.replace('"', '\\"').strip()
        lim = min(max(limit, 1), 30)
        # Match Benelux (Q55 NL, Q31 BE, Q32 LU) or historical Dutch/Belgian places
        q = f"""
SELECT DISTINCT ?item ?itemLabel ?itemDescription ?countryLabel ?adminLabel ?dissolved ?replacedByLabel WHERE {{
  {{ ?item rdfs:label "{safe}"@nl . }}
  UNION
  {{ ?item rdfs:label "{safe}"@fr . }}
  UNION
  {{ ?item rdfs:label "{safe}"@de . }}
  UNION
  {{ ?item rdfs:label "{safe}"@en . }}
  ?item wdt:P625 ?coord .
  OPTIONAL {{ ?item wdt:P17 ?country . }}
  OPTIONAL {{ ?item wdt:P131 ?admin . }}
  OPTIONAL {{ ?item wdt:P576 ?dissolved . }}
  OPTIONAL {{ ?item wdt:P1366 ?replacedBy . }}
  FILTER (!BOUND(?country) || ?country IN (wd:Q55, wd:Q31, wd:Q32, wd:Q29999, wd:Q15864))
  SERVICE wikibase:label {{ bd:serviceParam wikibase:language "nl,fr,de,en". }}
}} LIMIT {lim}
""".strip()

    url = 'https://query.wikidata.org/sparql?' + urllib_parse.urlencode({'format': 'json', 'query': q})
    raw = rate_limited_get_json(url, extra_headers={'Accept': 'application/sparql-results+json'})
    rows = []
    for b in (raw.get('results', {}).get('bindings') or [])[:limit]:
        rows.append({k: v.get('value') for k, v in b.items()})
    return {
        'source': 'Wikidata SPARQL Knowledge Graph (NL/BE/LU places, former municipalities & entities)',
        'status': 'VERIFIED_HTTP_200',
        'sparql': q,
        'returned': len(rows),
        'results': rows,
    }


def cmd_benelux_places(args: argparse.Namespace) -> dict:
    if not args.place and not args.sparql:
        raise ValueError('Provide --place or --sparql.')
    out: dict[str, object] = {
        'place_query': args.place or None,
        'country_scope': args.country,
        'sources': {},
    }
    sources: dict[str, object] = {}
    if args.place:
        if args.country in ('all', 'nl'):
            sources['netherlands_pdok'] = _query_pdok_nl(args.place, args.limit)
        if args.country in ('all', 'be'):
            sources['flanders_geopunt'] = _query_geopunt_flanders(args.place, args.limit)
    if args.include_wikidata or args.sparql or args.country in ('lu', 'all'):
        sources['wikidata_sparql'] = _query_wikidata_benelux(args.place or '', args.sparql, args.limit)
    out['sources'] = sources
    return out


# =============================================================================
# 3. Europeana Benelux API — VERIFIED HTTP 200
# =============================================================================
def cmd_europeana_benelux(args: argparse.Namespace) -> dict:
    wskey = os.environ.get('EUROPEANA_API_KEY', 'apidemo')
    params: list[tuple[str, str]] = [
        ('wskey', wskey),
        ('query', args.query),
        ('rows', str(min(max(args.limit, 1), 100))),
    ]
    if args.country == 'all':
        params.append(('qf', 'COUNTRY:(netherlands OR belgium OR luxembourg)'))
    else:
        params.append(('qf', f'COUNTRY:{args.country}'))

    url = 'https://api.europeana.eu/record/v2/search.json?' + urllib_parse.urlencode(params)
    raw = rate_limited_get_json(url)
    items = []
    for it in (raw.get('items') or [])[:args.limit]:
        title = it.get('title')
        country = it.get('country')
        dp = it.get('dataProvider')
        yr = it.get('year')
        items.append({
            'id': it.get('id'),
            'title': title[0] if isinstance(title, list) and title else title,
            'country': country[0] if isinstance(country, list) and country else country,
            'data_provider': dp[0] if isinstance(dp, list) and dp else dp,
            'year': yr[0] if isinstance(yr, list) and yr else yr,
            'type': it.get('type'),
            'url': it.get('guid') or f"https://www.europeana.eu/item{it.get('id', '')}",
        })
    return {
        'archive': 'Europeana Pan-European Cultural & Archival API (Benelux)',
        'status': 'VERIFIED_HTTP_200',
        'query_url': url.replace(wskey, '***'),
        'query': args.query,
        'country_filter': args.country,
        'total_results': raw.get('totalResults', len(items)),
        'returned': len(items),
        'items': items,
    }


# =============================================================================
# 4. Internet Archive Benelux Genealogy & Almanacs — VERIFIED HTTP 200
# =============================================================================
def cmd_ia_benelux(args: argparse.Namespace) -> dict:
    q_parts = ['mediatype:texts', f'({args.query.strip()})']
    if args.scope == 'genealogy':
        q_parts.append(
            '(Nederland OR Nederlandsch OR Amsterdam OR Rotterdam OR Zeeland OR Friesland OR '
            'Vlaanderen OR Antwerpen OR Brabant OR Belgium OR Belgique OR Luxembourg OR '
            'Suriname OR "New Netherland" OR Patriciaat OR Adelsboek OR Familieblad OR '
            'geslacht OR genealogie OR stamboom)'
        )
    if args.year_min or args.year_max:
        ymin = (args.year_min or '1500').strip().zfill(4)
        ymax = (args.year_max or str(CURRENT_YEAR)).strip().zfill(4)
        q_parts.append(f'date:[{ymin}-01-01 TO {ymax}-12-31]')

    full_q = ' AND '.join(q_parts)
    rows = min(max(args.limit, 1), 100)
    params = {
        'q': full_q,
        'fl[]': ['identifier', 'title', 'date', 'creator', 'language', 'collection'],
        'rows': str(rows),
        'page': '1',
        'output': 'json',
    }
    url = 'https://archive.org/advancedsearch.php?' + urllib_parse.urlencode(params, doseq=True)
    raw = rate_limited_get_json(url)
    resp = raw.get('response', {})
    docs = []
    for d in (resp.get('docs') or [])[:args.limit]:
        ident = d.get('identifier', '')
        docs.append({
            'identifier': ident,
            'title': d.get('title'),
            'date': d.get('date'),
            'creator': d.get('creator'),
            'language': d.get('language'),
            'url': f'https://archive.org/details/{ident}' if ident else '',
        })
    return {
        'archive': 'Internet Archive Benelux Genealogies, Almanacs & Monographs',
        'status': 'VERIFIED_HTTP_200',
        'query_url': url,
        'query': args.query,
        'scope': args.scope,
        'num_found': resp.get('numFound', len(docs)),
        'returned': len(docs),
        'results': docs,
    }


# =============================================================================
# 5. Deterministic Dutch/Flemish Surname, Tussenvoegsel & Patronymic Analyzer
# =============================================================================
MULTI_WORD_TUSSENVOEGSELS = [
    'van der', 'van den', 'van de', "van 't", 'van het', 'van ter',
    'op den', 'op de', "op 't", 'op het',
    'uit den', 'uit de', "uit 't", 'uyt den', 'uyt de', "uyt 't",
    'in den', 'in de', "in 't", 'in het',
    'aan de', 'aan den', "aan 't",
    'bij de', 'bij den', 'onder de', 'over de', 'voor de', 'voor den',
    'de la', 'du', 'des',
]

SINGLE_WORD_TUSSENVOEGSELS = [
    'van', 'de', 'den', 'der', 'ten', 'ter', 'te', 'op', 'uit', 'uyt',
    'in', 'aan', 'bij', 'onder', 'over', 'tot', 'voor', "d'", "'t", "'s", 's',
]

FUSED_FLEMISH_PREFIXES = [
    ('vander', 'van der'),
    ('vanden', 'van den'),
    ('vande', 'van de'),
    ('opden', 'op den'),
    ('opde', 'op de'),
    ('uytde', 'uit de'),
    ('uitde', 'uit de'),
    ('ver', 'van der'),
]

COLONIAL_NEW_NETHERLAND_SHIFTS: dict[str, list[str]] = {
    'op den graeff': ['Updegraff', 'Updegrave', 'Opdegraff', 'Updegrove'],
    'van kouwenhoven': ['Conover', 'Crownover', 'Couwenhoven', 'Kouwenhoven'],
    'van der bilt': ['Vanderbilt', 'Van Der Bilt'],
    'van leeuwen': ['Van Leeuwen', 'VanLeeuwen', 'Van Liew', 'VanLeuven'],
    'bogaert': ['Bogart', 'Bogert', 'Bogaard', 'Boogaert'],
    'kuykendall': ['Kuykendall', 'Kuykendal', 'Coykendall', 'van Kuykendaal'],
    'schoonmaker': ['Schoonmaker', 'Shoemaker', 'Schoenmaker'],
    'van cortlandt': ['Van Cortlandt', 'Cortlandt', 'Cortland'],
    'roosevelt': ['Roosevelt', 'van Rosevelt', 'Rosenvelt'],
    'van ness': ['Van Ness', 'Vanness', 'Van Es'],
    'de vries': ['De Vries', 'DeVries', 'Devries', 'Vries'],
    'van dijk': ['Van Dijk', 'Van Dyk', 'Van Dyke', 'Vandyke'],
    'van dyk': ['Van Dyk', 'Van Dijk', 'Van Dyke', 'Vandyke'],
    'van dyke': ['Van Dyke', 'Van Dijk', 'Van Dyk'],
    'bakker': ['Bakker', 'Backer', 'Becker', 'Baker'],
    'de bruin': ['De Bruin', 'De Bruijn', 'De Bruyn', 'Debruyn'],
    'de bruijn': ['De Bruijn', 'De Bruyn', 'De Bruin', 'Brown'],
    'de jong': ['De Jong', 'De Jongh', 'De Young', 'Young'],
    'de groot': ['De Groot', 'De Groodt', 'Groot'],
    'de wit': ['De Wit', 'De Witt', 'Dewitt'],
    'hendriks': ['Hendriks', 'Hendrikx', 'Hendrickx', 'Hendricks', 'Hendrix'],
    'meijer': ['Meijer', 'Meyer', 'Meier', 'Meyers'],
}

PROTEST_SURNAME_ANTI_MYTH_DB: dict[str, dict[str, str]] = {
    'naaktgeboren': {
        'myth': 'Claimed to be an 1811 joke/protest name meaning "born naked" to mock Napoleon.',
        'reality': (
            'FALSE MYTH: Documented as "Nacktgeboren" / "Naaktgeboren" in German/Dutch border records '
            'long before 1811 (first attested in the Netherlands before Napoleonic registration, likely '
            'from Job 1:21 "naked I came from my mother\'s womb", foundling origin, or German Nacktgeboren).'
        ),
    },
    'poepjes': {
        'myth': 'Claimed to have been invented in 1811 to mock Napoleon with a scatological joke ("little poops").',
        'reality': (
            'FALSE MYTH: Attested well before 1811 in Overijssel/Friesland; derives from the West Frisian / '
            'Low German personal name "Poppe" / "Pope" + diminutive "-je-s", or regional dialect for a small '
            'bundle/doll (unrelated to modern Dutch slang).'
        ),
    },
    'zondervan': {
        'myth': 'Claimed to be an 1811 protest name ("without a \'van\'") by someone refusing an aristocratic prefix.',
        'reality': (
            'HISTORICAL NUANCE: While a popular 19th-century anecdote tells of a Frisian man registering '
            '"Zondervan", CBG/Meertens studies note most "silly" 1811 names predated Napoleon or reflected '
            'practical differentiation (distinguishing branches with vs. without "van"); verify exact 1811 '
            'Naamsaanneming act at Tresoar/AlleFriezen before repeating folklore.'
        ),
    },
    'springintveld': {
        'myth': 'Claimed to be an 1811 joke name ("jump in the field").',
        'reality': (
            'FALSE MYTH: Recorded in Holland and Utrecht by the 17th century (e.g., Leiden/Haarlem), '
            'originating as a medieval occupational/character nickname for a lively herald, runner, or soldier.'
        ),
    },
    'suikerbuik': {
        'myth': 'Claimed to be an 1811 joke name ("sugar belly").',
        'reality': (
            'FALSE MYTH: Documented in Zeeland/West Brabant centuries before 1811 (nickname for someone '
            'with a sweet tooth or sugar confectioner).'
        ),
    },
    'pierewiet': {
        'myth': 'Claimed to be an 1811 nonsense protest surname.',
        'reality': (
            'FALSE MYTH: Traditional Dutch dialectal name for the lapwing (kievit) / lively person, '
            'attested in records prior to 1811.'
        ),
    },
    'rotzooi': {
        'myth': 'Claimed to be an 1811 protest name ("mess/rubbish").',
        'reality': (
            'FALSE MYTH: No authentic 1811 Naamsaanneming record proves families invented "Rotzooi" against '
            'Napoleon; early variants reflect topographical/dialect words ("roet/rode" = cleared land + "ooi" = meadow).'
        ),
    },
}

PATRONYMIC_MALE_SUFFIXES = ('szoon', 'sz.', 'szn', 'sz', 'zoon', 'sen', 'se', 's', 'z', 'en', 'es')
PATRONYMIC_FEMALE_SUFFIXES = ('sdochter', 'dochter', 'sdr.', 'sdr', 'dr.', 'dr', 'sd', 'se', 's', 'en')

COMMON_NL_GIVEN_STEMS = {
    'jan': ('Jan / Johannes', ['Jansz', 'Janszoon', 'Jans', 'Jansen', 'Janssen', 'Johannis'], ['Jansdr', 'Jansdochter', 'Jans', 'Janse']),
    'pieter': ('Pieter / Petrus', ['Pietersz', 'Pieterszoon', 'Pieters', 'Pietersen', 'Petri'], ['Pietersdr', 'Pietersdochter', 'Pieters', 'Pieterse']),
    'hendrik': ('Hendrik / Henricus', ['Hendriksz', 'Hendrikszoon', 'Hendriks', 'Hendriksen', 'Hendrickx'], ['Hendriksdr', 'Hendriksdochter', 'Hendriks']),
    'willem': ('Willem / Wilhelmus', ['Willemsz', 'Willemszoon', 'Willems', 'Willemsen', 'Willemsdr'], ['Willemsdr', 'Willemsdochter', 'Willems']),
    'cornelis': ('Cornelis / Cornelius', ['Cornelisz', 'Corneliszoon', 'Cornelis', 'Cornelissen', 'Kornelisz'], ['Cornelisdr', 'Cornelisdochter', 'Cornelisse']),
    'gerrit': ('Gerrit / Gerardus', ['Gerritsz', 'Gerritszoon', 'Gerrits', 'Gerritsen', 'Gerardi'], ['Gerritsdr', 'Gerritsdochter', 'Gerrits']),
    'dirk': ('Dirk / Theodorus', ['Dirksz', 'Dirkszoon', 'Dirks', 'Dirksen', 'Dircx'], ['Dirksdr', 'Dirksdochter', 'Dirks']),
    'adriaan': ('Adriaan / Adrianus', ['Adriaansz', 'Adriaanszoon', 'Adriaensz', 'Ariejansz', 'Adriaansen'], ['Adriaansdr', 'Adriaensdr', 'Adriaans']),
    'jacob': ('Jacob / Jacobus', ['Jacobsz', 'Jacobszoon', 'Jacobs', 'Jacobsen', 'Jacobi'], ['Jacobsdr', 'Jacobsdochter', 'Jacobs']),
    'claes': ('Claes / Nicolaas', ['Claesz', 'Claeszoon', 'Klaasz', 'Klaassen', 'Claessens'], ['Claesdr', 'Klaasdr', 'Claes']),
    'klaas': ('Klaas / Nicolaas', ['Klaasz', 'Claesz', 'Klaassen', 'Claessens'], ['Klaasdr', 'Claesdr', 'Klaas']),
    'maarten': ('Maarten / Martinus', ['Maartensz', 'Maertensz', 'Maartens', 'Martens', 'Martini'], ['Maartensdr', 'Maertensdr']),
    'arend': ('Arend / Arnoldus', ['Arendsz', 'Arentsz', 'Arends', 'Arendsen', 'Arents'], ['Arendsdr', 'Arentsdr']),
    'teunis': ('Teunis / Antonius', ['Teunisz', 'Theunisz', 'Teunissen', 'Tonis'], ['Teunisdr', 'Theunisdr']),
    'joost': ('Joost / Justus', ['Joostsz', 'Joosten', 'Jodoci'], ['Joostdr', 'Joosten']),
}


def _split_tussenvoegsel(raw_input: str) -> dict:
    cleaned = re.sub(r'\s+', ' ', raw_input.strip())
    # If input looks like "Leeuwen, van" normalize to "van Leeuwen"
    if ',' in cleaned:
        parts = [p.strip() for p in cleaned.split(',', 1)]
        if parts[1]:
            cleaned = f'{parts[1]} {parts[0]}'

    tokens = cleaned.split(' ')
    # Check if user passed "Jan van Leeuwen" (leading given name before tussenvoegsel)
    given_detected = None
    surname_tokens = tokens[:]

    low_tokens = [t.lower() for t in tokens]
    # Try finding a multi-word or single-word tussenvoegsel inside tokens
    found_idx = None
    found_len = 0
    for idx in range(len(tokens)):
        # Do not consume the very last token as tussenvoegsel
        if idx >= len(tokens) - 1:
            break
        rem2 = ' '.join(low_tokens[idx:idx + 2])
        if idx + 2 < len(tokens) and rem2 in MULTI_WORD_TUSSENVOEGSELS:
            found_idx = idx
            found_len = 2
            break
        if low_tokens[idx] in SINGLE_WORD_TUSSENVOEGSELS:
            found_idx = idx
            found_len = 1
            break

    if found_idx is not None and found_idx > 0:
        given_detected = ' '.join(tokens[:found_idx])
        surname_tokens = tokens[found_idx:]
        tussen_tokens = surname_tokens[:found_len]
        stem_tokens = surname_tokens[found_len:]
    elif found_idx == 0:
        tussen_tokens = surname_tokens[:found_len]
        stem_tokens = surname_tokens[found_len:]
    else:
        # Check if 2+ tokens and no tussenvoegsel (e.g. "Pieter Jansz" or "Jan Bakker")
        if len(tokens) >= 2:
            given_detected = ' '.join(tokens[:-1])
            tussen_tokens = []
            stem_tokens = [tokens[-1]]
        else:
            tussen_tokens = []
            stem_tokens = tokens[:]

    tussenvoegsel = ' '.join(tussen_tokens).lower()
    stem = ' '.join(stem_tokens).strip()

    # Check fused Flemish prefix if no explicit space-separated tussenvoegsel was found
    fused_note = None
    if not tussenvoegsel and stem:
        low_stem = stem.lower()
        for fused, split_form in FUSED_FLEMISH_PREFIXES:
            if low_stem.startswith(fused) and len(low_stem) > len(fused) + 2:
                remainder = stem[len(fused):]
                remainder_cap = remainder[0].upper() + remainder[1:]
                fused_note = (
                    f'Possible fused prefix "{fused}" detected -> split Dutch equivalent: '
                    f'"{split_form} {remainder_cap}" (index under "{remainder_cap}, {split_form}" in NL).'
                )
                break

    # Normalize stem capitalization carefully
    stem_cap = ' '.join(w[0].upper() + w[1:] if w else '' for w in stem.split(' '))
    if tussenvoegsel:
        tv_title = ' '.join(
            w if w.startswith("'") else (w[0].upper() + w[1:])
            for w in tussenvoegsel.split(' ')
        )
        nl_index = f'{stem_cap}, {tussenvoegsel}'
        be_index = f'{tv_title} {stem_cap}'
        combined_forms = [
            f'{tv_title} {stem_cap}',
            f'{tv_title.replace(" ", "")}{stem_cap}',
            f'{tv_title[0].upper()}{tussenvoegsel[1:].replace(" ", "")}{stem_cap.lower()}',
            f'{tussenvoegsel} {stem_cap}',
            stem_cap,
        ]
    else:
        nl_index = stem_cap
        be_index = stem_cap
        combined_forms = [stem_cap]

    # Deduplicate preserving order
    seen_cf = set()
    combined_unique = []
    for f in combined_forms:
        if f and f not in seen_cf:
            seen_cf.add(f)
            combined_unique.append(f)

    return {
        'raw_input': raw_input,
        'detected_given_name': given_detected,
        'tussenvoegsel': tussenvoegsel or None,
        'main_stem': stem_cap,
        'netherlands_archive_index': nl_index,
        'flemish_belgian_index': be_index,
        'combined_americanized_forms': combined_unique,
        'fused_prefix_note': fused_note,
    }


def _generate_orthographic_variants(stem: str, tussenvoegsel: str | None) -> list[str]:
    base = stem.strip()
    if not base:
        return []
    candidates = {base}

    rules = [
        ('ij', 'y'), ('y', 'ij'), ('ij', 'ei'), ('ei', 'ij'), ('ey', 'ij'), ('ij', 'ey'),
        ('aa', 'ae'), ('ae', 'aa'),
        ('oo', 'oe'), ('oe', 'oo'), ('uu', 'ue'), ('ue', 'uu'),
        ('ck', 'k'), ('k', 'ck'), ('ckx', 'ks'), ('ks', 'ckx'), ('kx', 'ks'),
        ('gh', 'g'), ('g', 'gh'),
        ('c', 'k'), ('k', 'c'),
        ('dt', 't'), ('dt', 'd'), ('d', 'dt'),
        ('sch', 's'), ('ph', 'f'), ('z', 's'), ('s', 'z'),
        ('sz', 'sen'), ('sen', 'sz'), ('sz', 's'),
        ('uij', 'uy'), ('uy', 'uij'), ('ui', 'uy'),
    ]

    for old, new in rules:
        low = base.lower()
        if old in low:
            replaced = re.sub(re.escape(old), new, base, flags=re.IGNORECASE)
            if replaced:
                candidates.add(replaced[0].upper() + replaced[1:])

    # Build full prefixed variants for stem orthographic changes first
    out = set()
    for c in candidates:
        if tussenvoegsel and not c.lower().startswith(tussenvoegsel.split()[0]):
            out.add(f'{tussenvoegsel} {c}')
            out.add(f'{tussenvoegsel.title()} {c}')
            out.add(f'{tussenvoegsel.title().replace(" ", "")}{c}')
        out.add(c)

    # Add colonial/US full-surname shift matches directly without re-prepending tussenvoegsel
    full_lower = f'{tussenvoegsel} {base}'.strip().lower() if tussenvoegsel else base.lower()
    if full_lower in COLONIAL_NEW_NETHERLAND_SHIFTS:
        for alt in COLONIAL_NEW_NETHERLAND_SHIFTS[full_lower]:
            out.add(alt)
    return sorted(out)


def _analyze_patronymic(stem: str, father_given: str) -> dict:
    results: dict[str, object] = {
        'detected_from_surname': None,
        'inferred_father_given_name': None,
        'sex_hint': None,
        'father_given_patronymics': None,
    }
    low = stem.lower().strip()

    # Check female markers first (-dr, -dochter) so -sdr isn't swallowed by -s
    for suf in PATRONYMIC_FEMALE_SUFFIXES:
        if low.endswith(suf) and len(low) > len(suf) + 2:
            root = stem[:len(stem) - len(suf)]
            if suf in ('sdochter', 'dochter', 'sdr.', 'sdr', 'dr.', 'dr', 'sd'):
                results['detected_from_surname'] = f'-{suf} (female Dutch/Flemish patronymic: daughter of {root})'
                results['inferred_father_given_name'] = root
                results['sex_hint'] = 'female'
                break

    if not results['detected_from_surname']:
        for suf in PATRONYMIC_MALE_SUFFIXES:
            if low.endswith(suf) and len(low) > len(suf) + 2:
                root = stem[:len(stem) - len(suf)]
                if suf in ('szoon', 'sz.', 'szn', 'sz', 'zoon'):
                    results['detected_from_surname'] = f'-{suf} (male Dutch patronymic: son of {root})'
                    results['inferred_father_given_name'] = root
                    results['sex_hint'] = 'male'
                    break
                if suf in ('sen', 's') and root.lower() in COMMON_NL_GIVEN_STEMS:
                    results['detected_from_surname'] = (
                        f'-{suf} (patronymic or frozen patronymic surname from {root})'
                    )
                    results['inferred_father_given_name'] = root
                    results['sex_hint'] = 'male_or_frozen_family_name'
                    break

    fg = father_given.strip()
    if fg:
        fg_low = fg.lower()
        if fg_low in COMMON_NL_GIVEN_STEMS:
            label, male_forms, female_forms = COMMON_NL_GIVEN_STEMS[fg_low]
        else:
            cap = fg[0].upper() + fg[1:]
            label = cap
            male_forms = [f'{cap}sz', f'{cap}szoon', f'{cap}s', f'{cap}sen']
            female_forms = [f'{cap}sdr', f'{cap}sdochter', f'{cap}dr', f'{cap}s']
        results['father_given_patronymics'] = {
            'father_given': label,
            'male_children_forms': male_forms,
            'female_children_forms': female_forms,
            'warning': (
                'Pre-1811 Dutch/Flemish patronymics changed every generation! '
                'Search marriage/baptism registers by given name + father\'s patronymic, NOT fixed modern surname.'
            ),
        }
    return results


def cmd_dutch_name_analyze(args: argparse.Namespace) -> dict:
    parsed = _split_tussenvoegsel(args.name)
    stem = parsed['main_stem']
    tussen = parsed['tussenvoegsel']
    variants = _generate_orthographic_variants(stem, tussen)
    patronymic = _analyze_patronymic(stem, args.father_given or '')

    # Anti-myth protest surname check
    key_norm = strip_accents(re.sub(r'[^a-z]', '', stem.lower()))
    protest_hit = PROTEST_SURNAME_ANTI_MYTH_DB.get(key_norm)

    region_notes = []
    if args.region in ('auto', 'netherlands'):
        region_notes.append(
            f'Netherlands Archive Sorting Rule: Index under stem "{parsed["netherlands_archive_index"]}" '
            '(NOT under V/D/T!). Friesland/Groningen/Drenthe/Overijssel adopted fixed surnames via the '
            '18 August 1811 Napoleonic Decree (Registers van Naamsaanneming, 1811-1812 & 1825-1826).'
        )
    if args.region in ('auto', 'flanders'):
        region_notes.append(
            f'Flanders / Belgium Indexing Rule: Civil registers since 1796 freeze prefixes capitalized '
            f'("{parsed["flemish_belgian_index"]}") or fused ("Vandeputte", "Vanderlinden"). '
            'Flemish orthography retains archaic "ae" (Maes), "ey" (De Mey), and "ckx" (Hendrickx).'
        )
    if args.region in ('auto', 'new-netherland'):
        region_notes.append(
            'New Netherland (NY/NJ/DE 1624-1750) Rule: Dutch Reformed Church baptisms used patronymics '
            'well after 1664 before freezing into surnames or dropping/fusing "Van" (e.g., Van Leeuwen -> Van Liew, '
            'Op den Graeff -> Updegraff, Van Kouwenhoven -> Conover).'
        )

    return {
        'input': args.name,
        'region': args.region,
        'tussenvoegsel_analysis': parsed,
        'patronymic_analysis': patronymic,
        'orthographic_and_us_variants': variants,
        'region_indexing_rules': region_notes,
        'anti_myth_firewall': {
            'rule': (
                '1811 Napoleonic "Silly Protest Surname" Myth Firewall: Almost all famous Dutch names '
                '(Naaktgeboren, Poepjes, Springintveld, Suikerbuik, Pierewiet) existed centuries BEFORE '
                '1811 as literal, geographic, occupational, or dialectal names — NOT anti-Napoleon jokes.'
            ),
            'specific_match': protest_hit,
        },
    }


# =============================================================================
# 6. Deterministic Benelux & Dutch Colonial Archive Router
# =============================================================================
def _nl_be_privacy_status(year: int | None, event_type: str, country: str) -> dict | None:
    if year is None:
        return None
    age = CURRENT_YEAR - year
    # Netherlands & Belgium modern statutory privacy windows: 100 yrs birth, 75 yrs marriage, 50 yrs death
    windows = {'birth': 100, 'marriage': 75, 'death': 50}
    if event_type in windows:
        cutoff = windows[event_type]
        is_public = age > cutoff
        release_year = year + cutoff + 1
        return {
            'jurisdiction': country,
            'event_type': event_type,
            'event_year': year,
            'age_years_in_2026': age,
            'statutory_closure_years': cutoff,
            'publicly_open_in_archives': is_public,
            'earliest_public_release_year': release_year,
            'guidance': (
                f'PUBLIC ({year} {event_type} is >{cutoff} yrs old — check digitized municipal/regional archives & FamilySearch).'
                if is_public
                else f'CLOSED TO PUBLIC UNTIL {release_year} ({cutoff}-yr privacy rule; eligible direct heirs/next-of-kin may request extracts with proof).'
            ),
        }
    return {
        'jurisdiction': country,
        'event_year': year,
        'age_years_in_2026': age,
        'statutory_closures': 'Birth: 100 yrs | Marriage: 75 yrs | Death: 50 yrs',
        'public_in_2026_cutoffs': {
            'birth_open_up_to': CURRENT_YEAR - 101,
            'marriage_open_up_to': CURRENT_YEAR - 76,
            'death_open_up_to': CURRENT_YEAR - 51,
        },
    }


BENELUX_PLAYBOOKS = {
    'netherlands': {
        'region_label': 'Kingdom of the Netherlands (12 Provinces)',
        'civil_registration_start': '1811 nationwide (1796+ in annexed Limburg, Zeeland-Flanders & parts of Noord-Brabant)',
        'privacy_closures': '100 years Births | 75 years Marriages | 50 years Deaths (public in 2026: births <=1925, marriages <=1950, deaths <=1975)',
        'primary_record_classes': [
            {
                'record_class': 'Burgerlijke Stand (Civil Registration, 1811+)',
                'status': 'DOCUMENTED',
                'where': 'Regional Historical Centres (RHCs: Stadsarchief Amsterdam, Zeeuws Archief, BHIC, Gelders Archief, Groninger Archieven, Tresoar, Utrechts Archief, Noord-Hollands Archief), WieWasWie (wiewaswie.nl — Anubis bot-gated, browser), OpenArchieven.nl (timed out in VM, browser), FamilySearch.',
                'power_features': [
                    'Birth, marriage, and death acts record exact hour/date, house/street address, occupations, parents\' names/ages, and witnesses (often uncles/brothers).',
                ],
            },
            {
                'record_class': 'Huwelijksbijlagen (Marriage Supplements, 1811–1932) — #1 SUPERPOWER',
                'status': 'DOCUMENTED',
                'where': 'FamilySearch Dutch Civil Registration collections ("Huwelijksbijlagen" volumes indexed by municipality/year) & Regional Archives.',
                'power_features': [
                    'Contains 4–8 primary enclosures per marriage: birth extracts of bride/groom, death acts of deceased parents, DEATH ACTS OF GRANDPARENTS (if parents already died!!), and Nationale Militie military conscription clearances (physical height/eyes/hair + service or exemption!).',
                ],
            },
            {
                'record_class': 'Bevolkingsregisters (Population Registers, 1850–1939) & Gezinskaarten / Persoonskaarten (1939+)',
                'status': 'DOCUMENTED',
                'where': 'Municipal/Regional Archives (1850–1939) & CBG Centrum voor familiegeschiedenis (cbg.nl — 1939–1994 Persoonskaarten & 1994+ Persoonslijsten for deceased persons).',
                'power_features': [
                    'Continuous household tracking listing every resident, exact birth date/place, denomination, occupation, previous municipality (van waar gekomen), and destination municipality/country (waarheen vertrokken — catches US/colonial departures!).',
                ],
            },
            {
                'record_class': 'Delpher Historic Newspapers & Familieberichten (1618–1995)',
                'status': 'VERIFIED (Live HTTP 200 via `delpher-sru`)',
                'where': 'Royal Library of the Netherlands (jsru.kb.nl / delpher.nl).',
                'power_features': [
                    'Bridges the 50/75/100-year privacy gap! 20th-century birth, engagement, 25th/50th wedding anniversary, and death notices (familieberichten) list surviving children, spouses, residences, and cemeteries.',
                ],
            },
            {
                'record_class': 'Pre-1811 DTB (Doop-, Trouw- en Begraafboeken), Notariële Akten & Naamsaanneming (1811)',
                'status': 'DOCUMENTED',
                'where': 'Municipal/Provincial Archives (DTB back to ~1570s; Schepenbanken civil banns; Amsterdam/Rotterdam/Zeeland Notariële Akten; Memories van Successie estate tax 1818–1927; 1811–1826 Naamsaanneming at Tresoar/AlleFriezen).',
                'power_features': [
                    'Notarial wills, VOC crew powers of attorney, and Memories van Successie name distant heirs across provinces and colonies.',
                ],
            },
        ],
        'critical_traps': [
            'Tussenvoegsel Indexing Trap: "Jan van Leeuwen" is filed under "Leeuwen, van" in Dutch archives (NEVER under V!).',
            'Pre-1811 Patronymic Generation-Shift: Before 1811, children used father\'s given name + -sz/-dr (Pieter Jansz -> son Jan Pietersz).',
            '1811 Protest-Surname Myth: Almost all humorous Dutch surnames predated Napoleon by centuries.',
        ],
    },
    'belgium': {
        'region_label': 'Belgium (Flanders, Wallonia & Brussels)',
        'civil_registration_start': '1796 (French annexation — 1796–1805 uses French Republican Calendar An IV–An XIV!)',
        'privacy_closures': '100 years Births | 75 years Marriages | 50 years Deaths (modern Belgian Civil Code; check 75-yr transition notes on older portals)',
        'primary_record_classes': [
            {
                'record_class': 'Rijksarchief / Archives de l\'État en Belgique (agatha.arch.be)',
                'status': 'DOCUMENTED (HTTP 200 landing page; free login for scans)',
                'where': 'https://agatha.arch.be (État Civil / Burgerlijke Stand 1796+, Tables Décennales, pre-1796 Latin parish books).',
                'power_features': [
                    'Covers all 10 Belgian provinces + Brussels; includes Huwelijksbijlagen (marriage supplements) and Tables Décennales (10-yr indexes).',
                ],
            },
            {
                'record_class': 'Antwerp Police Immigration Files (Vreemdelingendossiers, ~1840–1930)',
                'status': 'DOCUMENTED (FelixArchief HTTP 403 to scripts; use browser / Rijksarchief Beveren & FamilySearch)',
                'where': 'FelixArchief Antwerpen (felixarchief.antwerpen.be) & Rijksarchief te Beveren / FamilySearch ("Belgium, Antwerp, Police Immigration Index").',
                'power_features': [
                    'GOLDMINE FOR NON-BELGIAN EMIGRANTS: Millions of Germans, Poles, Galicians, Russians, Jews, and Central Europeans transited Antwerp via the Red Star Line (1873–1934). Police dossiers record exact origin village, parents, previous residences, and sometimes photos!',
                ],
            },
            {
                'record_class': 'Bevolkingsregisters / Registres de population (1846+)',
                'status': 'DOCUMENTED',
                'where': 'Municipal archives (Stadsarchief Antwerpen, Gent, Brugge, Leuven, Liège, Brussels) & State Archives.',
                'power_features': [
                    'Continuous household tracking comparable to Dutch Bevolkingsregisters, recording move-in/move-out communes and overseas departures.',
                ],
            },
            {
                'record_class': 'Vlaanderen Geopunt & Europeana Belgium',
                'status': 'VERIFIED (Live HTTP 200 via `benelux-places` & `europeana-benelux`)',
                'where': 'geo.api.vlaanderen.be & api.europeana.eu (COUNTRY:belgium).',
                'power_features': [
                    'Resolves Flemish communes, postcodes, and Belgian cultural/archival holdings.',
                ],
            },
        ],
        'critical_traps': [
            '1796–1805 Republican Calendar & Language Shifts: Belgian registers are in FRENCH (1796–1814, Republican dates to 1805), DUTCH (1815–1830), then Flemish/Dutch or French post-1830!',
            'Prefix Sorting Flip: Unlike the Netherlands, Belgium alphabetizes "Van Leeuwen" under V and "De Smet" under D (and often fuses "Vandeputte", "Vanderlinden").',
            '1839 Partition of Limburg & Luxembourg + 1920 East Cantons (Eupen-Malmedy used German Standesamt pre-1920!).',
        ],
    },
    'luxembourg': {
        'region_label': 'Grand Duchy of Luxembourg',
        'civil_registration_start': '1796 (French Dept. of Forêts — Republican Calendar 1796–1805)',
        'privacy_closures': '100 years Births | 75–100 years Marriages/Deaths depending on municipal deposit',
        'primary_record_classes': [
            {
                'record_class': 'État Civil / Zivilstand & Catholic Parish Registers',
                'status': 'DOCUMENTED',
                'where': 'FamilySearch Luxembourg Civil Registration (1796–1941), Matricula Online (data.matricula-online.eu — Luxembourg diocesan parish books), Archives nationales de Luxembourg (ANLux, query.anlux.lu), Luxracines.',
                'power_features': [
                    'Civil acts from 1796–1814 are in French; post-1815 alternate between French and German! Parish books are in Latin/German.',
                ],
            },
            {
                'record_class': 'Europeana Luxembourg & Wikidata Gazetteer',
                'status': 'VERIFIED (Live HTTP 200 via `europeana-benelux` & `benelux-places`)',
                'where': 'api.europeana.eu (COUNTRY:luxembourg) & query.wikidata.org/sparql.',
                'power_features': [
                    'Resolves trilingual commune names (Luxembourgish/French/German, e.g., Ettelbréck / Ettelbruck / Ettelbrück).',
                ],
            },
        ],
        'critical_traps': [
            '1839 Partition of Luxembourg: Western half became the Belgian Province of Luxembourg (Arlon, Bastogne, Marche, Neufchâteau, Virton); eastern half remained the Grand Duchy!',
            '19th-Century Emigration Corridors: Heavy Luxembourgish migration to US Midwest (Wisconsin, Iowa, Minnesota, Illinois/Chicago) and South America (Argentina, Brazil) — US censuses frequently mislabel Luxembourgers as "Germany", "France", or "Belgium"!',
        ],
    },
    'colonial': {
        'region_label': 'Dutch Colonial & Diaspora Corridors (East Indies, Suriname/Caribbean, Cape Colony, New Netherland)',
        'civil_registration_start': 'Varies by colony (New Netherland 1639 DRC; Cape Colony 1652 NGK; East Indies 1828 BS; Suriname 1826/1863)',
        'privacy_closures': '100/75/50 yrs for Dutch civil deposits; VOC/pre-1863/Delpher Indies press open',
        'primary_record_classes': [
            {
                'record_class': 'Dutch East Indies / Indonesia (Nederlands-Indië) — Delpher Indies Press & Roosje Roos',
                'status': 'VERIFIED (`delpher-sru --region indies`) + DOCUMENTED (`roosjeroos.nl`, IGV, Nationaal Archief)',
                'where': 'Delpher SRU (`delpher-sru --region indies` for Bataviaasch Nieuwsblad, Java-Bode, Soerabaijasch Handelsblad, De Locomotief), Roosje Roos (roosjeroos.nl — 1828–1949 Burgerlijke Stand index), Nationaal Archief (VOC Opvarenden 1699–1795, KNIL military stamboeken, 1942–1945 Japanese internment cards), Regeeringsalmanak voor Nederlandsch-Indië.',
                'power_features': [
                    'Delpher Indies familieberichten and Regeeringsalmanakken bridge civil acts lost during WWII / Bersiap (1942–1949)!',
                ],
            },
            {
                'record_class': 'Suriname & Dutch Caribbean (Curaçao, Aruba, Bonaire, St. Maarten/Eustatius/Saba)',
                'status': 'VERIFIED (`delpher-sru --region suriname-antilles`) + DOCUMENTED (Nationaal Archief Open Data)',
                'where': 'Nationaal Archief Suriname Slavenregisters (1826–1863) & 1863 Emancipation Registers (Vrijgemaakten), Hindostani (1873–1916) & Javanese (1890–1939) Contract Laborer datasets, Delpher (De Surinamer, Amigoe di Curaçao).',
                'power_features': [
                    '1863 Emancipation Registers link enslaved mothers/children and newly adopted hereditary surnames directly to plantation estates!',
                ],
            },
            {
                'record_class': 'Cape Colony (South Africa, 1652–1806) & New Netherland (NY/NJ/DE, 1624–1750+)',
                'status': 'VERIFIED (`ia-benelux`) + DOCUMENTED (Stadsarchief Amsterdam Notarieel, Holland Society, eGGSA)',
                'where': 'Cape Colony: VOC monsterrollen, opgaafrollen, Cape Town/Stellenbosch/Drakenstein NGK registers (FamilySearch/eGGSA), 1688 Huguenot arrivals via Rotterdam/Amsterdam. New Netherland: NY/NJ Dutch Reformed Church baptisms/marriages, Holland Society Year Books, New Netherland Institute, Amsterdam Notarial deeds.',
                'power_features': [
                    'Both colonies preserved Dutch patronymics and Amsterdam notarial powers-of-attorney naming exact European home villages!',
                ],
            },
        ],
        'critical_traps': [
            'Indies WWII / Bersiap Record Gaps: Always triangulate Roosje Roos + Regeeringsalmanak + Delpher Indies familieberichten + KNIL stamboeken.',
            'New Netherland Patronymic-to-Surname Shift: Siblings born in 1660s New Amsterdam/Albany often froze different surnames (one kept patronymic, another kept Dutch village name).',
        ],
    },
}


def _year_layer_guidance(year: int | None) -> list[str]:
    if year is None:
        return []
    notes = []
    if year < 1796:
        notes.append(f'{year}: Pre-civil era across Benelux -> search DTB / Latin parish registers, Schepenbanken (civil banns), Notariële Akten, and VOC/guild rolls.')
    elif year <= 1805:
        notes.append(f'{year}: French Republican Calendar (An IV–An XIV) in Belgium, Luxembourg & French-annexed southern NL enclaves (Limburg/Zeeland-Flanders); DTB still active in northern Dutch Republic until 1811!')
    elif year <= 1811:
        notes.append(f'{year}: Civil registration active in Belgium/Luxembourg/Southern NL; northern Netherlands transitions to Burgerlijke Stand & 1811 Naamsaanneming in 1811!')
    elif year <= 1849:
        notes.append(f'{year}: Golden Huwelijksbijlagen era (NL 1811–1932) + Naamsaanneming (1811–1826) + Memories van Successie (1818+). Check 1839 partition if in Limburg or Luxembourg.')
    elif year <= 1939:
        notes.append(f'{year}: Peak Bevolkingsregisters (NL 1850–1939, BE 1846+) + Huwelijksbijlagen (to 1932) + Antwerp Vreemdelingendossiers + Delpher familieberichten!')
    else:
        notes.append(f'{year}: Post-1939 modern privacy era -> NL Persoonskaarten/Persoonslijsten (CBG, deceased only) + Delpher familieberichten (to 1995) + direct-heir civil extracts.')
    return notes


def cmd_route_benelux(args: argparse.Namespace) -> dict:
    region = args.region
    if region == 'all':
        selected = BENELUX_PLAYBOOKS
    else:
        selected = {region: BENELUX_PLAYBOOKS[region]}

    privacy_country = 'Belgium' if region == 'belgium' else ('Luxembourg' if region == 'luxembourg' else 'Netherlands')
    privacy = _nl_be_privacy_status(args.year, args.event_type, privacy_country)

    province_notes = []
    if args.province:
        p = args.province.strip()
        pl = p.lower()
        if any(k in pl for k in ('friesland', 'fryslan', 'groningen', 'drenthe', 'overijssel')):
            province_notes.append(f'{p}: Heavy 1811 Napoleonic Naamsaanneming impact — check Tresoar / AlleFriezen or Groninger Archieven surname adoption books!')
        elif any(k in pl for k in ('zeeland', 'limburg', 'brabant')):
            province_notes.append(f'{p}: Southern Dutch border province — French civil registration started earlier (1796 in Limburg/Zeeland-Flanders); check cross-border Belgian Flemish/Walloon parishes!')
        elif any(k in pl for k in ('antwerp', 'antwerpen')):
            province_notes.append(f'{p}: Check FelixArchief / Rijksarchief Beveren Antwerp Police Vreemdelingendossiers (1840–1930) for Red Star Line emigrants & foreign residents!')
        elif any(k in pl for k in ('indie', 'java', 'batavia', 'sumatra', 'suriname', 'curacao')):
            province_notes.append(f'{p}: Dutch Colonial corridor — run `delpher-sru --region indies` or `suriname-antilles` and cross-check Roosje Roos / Nationaal Archief!')
        else:
            province_notes.append(f'{p}: Verify historical municipal mergers via `benelux-places --place "{p}" --include-wikidata` before searching civil indexes.')

    return {
        'region_requested': region,
        'filters': {
            'province': args.province or None,
            'year': args.year,
            'event_type': args.event_type,
        },
        'privacy_closure_assessment': privacy,
        'timeline_guidance': _year_layer_guidance(args.year),
        'province_guidance': province_notes,
        'playbooks': selected,
    }


# =============================================================================
# Output Writer & CLI Parser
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
        description='Dutch, Flemish & Benelux Genealogy CLI (live HTTP-200 APIs + deterministic analysis)'
    )
    sub = parser.add_subparsers(dest='command', required=True)

    # 1. delpher-sru
    p_del = sub.add_parser(
        'delpher-sru',
        help='Query KB Delpher SRU (100M+ Dutch & Indies/Suriname newspapers 1618-1995, GGC, ANP)',
    )
    p_del.add_argument('--query', required=True, help='Surname, phrase, or CQL expression (e.g., "Van Leeuwen")')
    p_del.add_argument(
        '--collection',
        default='DDD_artikel',
        choices=['DDD_artikel', 'GGC', 'ANP'],
        help='Delpher SRU collection (default DDD_artikel)',
    )
    p_del.add_argument(
        '--type',
        default='all',
        choices=['all', 'familiebericht', 'artikel', 'advertentie', 'illustratie'],
        help='Article type filter for DDD_artikel (use familiebericht for birth/marriage/death notices)',
    )
    p_del.add_argument(
        '--region',
        default='all',
        choices=['all', 'indies', 'suriname-antilles'],
        help='Optional Dutch colonial press filter for DDD_artikel',
    )
    p_del.add_argument('--year-min', default='', help='Optional start year YYYY')
    p_del.add_argument('--year-max', default='', help='Optional end year YYYY')
    p_del.add_argument('--fetch-ocr', type=int, default=0, help='Fetch OCR text for first N hits (default 0)')
    p_del.add_argument('--limit', type=int, default=15, help='Max records (1-50, default 15)')
    p_del.add_argument('--output', required=True, help='Output UTF-8 JSON file path')

    # 2. benelux-places
    p_plc = sub.add_parser(
        'benelux-places',
        help='Resolve NL/BE/LU places & former municipalities via PDOK, Geopunt & Wikidata SPARQL',
    )
    p_plc.add_argument('--place', default='', help='Town, village, or municipality name (e.g., Dinteloord, Antwerpen, Hoek)')
    p_plc.add_argument(
        '--country',
        default='all',
        choices=['all', 'nl', 'be', 'lu'],
        help='Country filter (default all)',
    )
    p_plc.add_argument('--include-wikidata', action='store_true', help='Also query Wikidata SPARQL for historical mergers')
    p_plc.add_argument('--sparql', default='', help='Optional custom read-only Wikidata SPARQL query')
    p_plc.add_argument('--limit', type=int, default=10, help='Max results per source (1-25, default 10)')
    p_plc.add_argument('--output', required=True, help='Output UTF-8 JSON file path')

    # 3. europeana-benelux
    p_eu = sub.add_parser(
        'europeana-benelux',
        help='Query Europeana Search API v2 across Netherlands, Belgium & Luxembourg collections',
    )
    p_eu.add_argument('--query', required=True, help='Search query (person, town, archive)')
    p_eu.add_argument(
        '--country',
        default='all',
        choices=['all', 'netherlands', 'belgium', 'luxembourg'],
        help='Benelux country filter (default all)',
    )
    p_eu.add_argument('--limit', type=int, default=15, help='Max items (1-100, default 15)')
    p_eu.add_argument('--output', required=True, help='Output UTF-8 JSON file path')

    # 4. ia-benelux
    p_ia = sub.add_parser(
        'ia-benelux',
        help='Search Internet Archive for Benelux genealogies, Patriciaat, almanacs & New Netherland texts',
    )
    p_ia.add_argument('--query', required=True, help='Search query (e.g., "Patriciaat", "Van Leeuwen", "New Netherland")')
    p_ia.add_argument(
        '--scope',
        default='genealogy',
        choices=['genealogy', 'all'],
        help='Filter to Benelux genealogy/historical terms or search all IA texts',
    )
    p_ia.add_argument('--year-min', default='', help='Optional start year YYYY')
    p_ia.add_argument('--year-max', default='', help='Optional end year YYYY')
    p_ia.add_argument('--limit', type=int, default=15, help='Max results (1-100, default 15)')
    p_ia.add_argument('--output', required=True, help='Output UTF-8 JSON file path')

    # 5. dutch-name-analyze
    p_nm = sub.add_parser(
        'dutch-name-analyze',
        help='Split tussenvoegsels, expand pre-1811 patronymics/spelling shifts & run Protest-Surname Firewall',
    )
    p_nm.add_argument('--name', required=True, help='Dutch/Flemish surname or full name (e.g., "Jan van Leeuwen")')
    p_nm.add_argument('--father-given', default='', help='Optional father\'s given name for pre-1811 patronymic generation')
    p_nm.add_argument(
        '--region',
        default='auto',
        choices=['auto', 'netherlands', 'flanders', 'new-netherland'],
        help='Indexing/orthographic rule profile (default auto)',
    )
    p_nm.add_argument('--output', required=True, help='Output UTF-8 JSON file path')

    # 6. route-benelux
    p_rt = sub.add_parser(
        'route-benelux',
        help='Route NL, Belgium, Luxembourg & Dutch Colonial archives + 100/75/50 privacy windows',
    )
    p_rt.add_argument(
        '--region',
        required=True,
        choices=['netherlands', 'belgium', 'luxembourg', 'colonial', 'all'],
        help='Benelux region or colonial corridor',
    )
    p_rt.add_argument('--province', default='', help='Optional province/colony (e.g., Zeeland, Friesland, Antwerpen, Suriname)')
    p_rt.add_argument('--year', type=int, default=None, help='Optional event year for era & privacy assessment')
    p_rt.add_argument(
        '--event-type',
        default='all',
        choices=['all', 'birth', 'marriage', 'death'],
        help='Event type for 100/75/50 privacy closure calculation',
    )
    p_rt.add_argument('--output', required=True, help='Output UTF-8 JSON file path')

    return parser


def main() -> None:
    parser = build_parser()
    args = parser.parse_args()
    try:
        if args.command == 'delpher-sru':
            data = cmd_delpher_sru(args)
        elif args.command == 'benelux-places':
            data = cmd_benelux_places(args)
        elif args.command == 'europeana-benelux':
            data = cmd_europeana_benelux(args)
        elif args.command == 'ia-benelux':
            data = cmd_ia_benelux(args)
        elif args.command == 'dutch-name-analyze':
            data = cmd_dutch_name_analyze(args)
        elif args.command == 'route-benelux':
            data = cmd_route_benelux(args)
        else:
            sys.exit(1)
        write_output(data, args.output)
    except Exception as exc:
        print(f'Error: {exc}', file=sys.stderr)
        sys.exit(1)


if __name__ == '__main__':
    main()
