#!/usr/bin/env python3
# Copyright 2026 Jacob Cuthbertson (@ItsCuthulhu)
# Licensed under the Apache License, Version 2.0 (see LICENSE and NOTICE).
#
# /// script
# requires-python = ">=3.10"
# dependencies = []
# ///
"""CLI client for open Southern Italian State Archive portals & Surname Triangulation:
- Archivio di Stato di Salerno (Liste di Leva: assa.cultura.gov.it)
- Archivio di Stato di Cosenza (PosterCosenza: postercosenza.cultura.gov.it)
- Archivio di Stato di Messina (Distretto Militare PDFs: asmessina.cultura.gov.it)
- Cognomix Multi-Surname Micro-Geolocation (cognomix.it commune heatmap overlap)

Stdlib-only, file-locked 1 req/s rate limiting, file-based JSON output.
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

LOCK_FILE = '/tmp/italian_archives_ratelimit.lock'
MIN_INTERVAL = 1.0  # polite 1 req/s default across concurrent agents

# Cognomix heatmap color tiers (higher weight = stronger local concentration)
COGNOMIX_HEAT_SCORE = {
    '#D700FF': 7,  # highest peak concentration
    '#FF00A0': 6,
    '#FF2300': 5,
    '#FF7800': 4,
    '#FFCC00': 3,
    '#FFFF00': 2,
    '#FFFF99': 1,
}


class RateLimitError(Exception):
    """Raised when an archive returns HTTP 429."""


def rate_limited_fetch(url: str, timeout: int = 30, retries: int = 3, binary: bool = False):
    """Polite cross-process rate-limited HTTP GET with retry on 429/5xx."""
    os.makedirs(os.path.dirname(LOCK_FILE), exist_ok=True)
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

        req = urllib_request.Request(
            url,
            headers={
                'User-Agent': 'Mozilla/5.0 (compatible; GenealogyResearchCLI/2.0)',
                'Accept-Language': 'it-IT,it;q=0.9,en;q=0.8',
            },
        )
        try:
            with urllib_request.urlopen(req, timeout=timeout) as resp:
                data = resp.read()
                return data if binary else data.decode('utf-8', errors='replace')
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
            body = ''
            try:
                body = e.read().decode('utf-8', errors='replace')[:800]
            except OSError:
                body = str(e.reason)
            raise RuntimeError(f'HTTP {e.code} from {url}: {body}') from e
        except urllib_error.URLError as e:
            if attempt == retries - 1:
                raise RuntimeError(f'Connection error on {url}: {e}') from e
            time.sleep(2 ** attempt)


def strip_tags(s: str) -> str:
    return re.sub(r'\s+', ' ', html_lib.unescape(re.sub(r'<[^>]+>', ' ', s))).strip()


def query_salerno(surname: str, comune: str, limit: int) -> dict:
    """Query Archivio di Stato di Salerno Liste di Leva (assa.cultura.gov.it)."""
    base = 'https://assa.cultura.gov.it/vistadb/listeleva.php'
    params = {
        'operation': 'ssearch',
        'quick_filter': surname,
        'quick_filter_fields[]': 'cognome',
        'quick_filter_operator': 'CONTAINS',
        'recperpage': str(min(max(limit, 20), 200)),
    }
    url = f'{base}?{urllib_parse.urlencode(params)}'
    html = rate_limited_fetch(url)

    records = []
    for tr in re.findall(r'<tr[^>]*>.*?</tr>', html, re.S):
        m_pk = re.search(r'operation=view&(?:amp;)?pk0=(\d+)', tr)
        if not m_pk:
            continue
        tds = [strip_tags(td) for td in re.findall(r'<td[^>]*>.*?</td>', tr, re.S)]
        if len(tds) < 7:
            continue
        rec_text = ' '.join(tds)
        if comune and comune.lower() not in rec_text.lower():
            continue
        pk0 = m_pk.group(1)
        records.append({
            'pk0': pk0,
            'url': f'{base}?operation=view&pk0={pk0}',
            'columns': tds,
        })
        if len(records) >= limit:
            break

    return {
        'archive': 'Archivio di Stato di Salerno — Liste di Leva',
        'query_url': url,
        'surname': surname,
        'comune_filter': comune,
        'count': len(records),
        'records': records,
    }


def query_cosenza(surname: str, comune: str, limit: int) -> dict:
    """Query Archivio di Stato di Cosenza PosterCosenza (postercosenza.cultura.gov.it)."""
    base = 'https://postercosenza.cultura.gov.it/ricerca-anagrafica/'
    params = {'cognome': surname}
    if comune:
        params['comune'] = comune
    url = f'{base}?{urllib_parse.urlencode(params)}'
    html = rate_limited_fetch(url)

    personas = []
    seen = set()
    for m in re.finditer(r'poster_persona_id=(\d+)["\'][^>]*>(.*?)</a>', html, re.S):
        pid = m.group(1)
        if pid in seen:
            continue
        seen.add(pid)
        label = strip_tags(m.group(2))
        personas.append({
            'poster_persona_id': pid,
            'label': label,
            'url': f'{base}?poster_persona_id={pid}',
        })
        if len(personas) >= limit:
            break

    return {
        'archive': 'Archivio di Stato di Cosenza — PosterCosenza',
        'query_url': url,
        'surname': surname,
        'comune_filter': comune,
        'count': len(personas),
        'personas': personas,
    }


def query_messina_index(limit: int) -> dict:
    """Fetch available Distretto Militare PDF links from Archivio di Stato di Messina."""
    url = 'https://asmessina.cultura.gov.it/patrimonio/banche-dati/distretto-militare'
    html = rate_limited_fetch(url)
    pdfs = []
    seen = set()
    for href in re.findall(r'href="([^"]+\.pdf)"', html, re.I):
        full = urllib_parse.urljoin(url, href)
        if full in seen:
            continue
        seen.add(full)
        pdfs.append({'filename': os.path.basename(urllib_parse.urlparse(full).path), 'url': full})
        if len(pdfs) >= limit:
            break
    return {
        'archive': 'Archivio di Stato di Messina — Distretto Militare',
        'source_url': url,
        'pdf_count': len(pdfs),
        'pdfs': pdfs,
    }


def fetch_cognomix_province_map(surname: str, region: str, province: str) -> dict:
    """Fetch commune-level heatmap distribution for one Italian surname in a province."""
    slug = re.sub(r'\s+', '_', surname.strip().upper())
    reg = re.sub(r'\s+', '-', region.strip().upper())
    prov = re.sub(r'\s+', '-', province.strip().upper())
    url = f'https://www.cognomix.it/mappe-dei-cognomi-italiani/{urllib_parse.quote(slug)}/{urllib_parse.quote(reg)}/{urllib_parse.quote(prov)}'
    html = rate_limited_fetch(url, timeout=20)
    m = re.search(r'var\s+jsonStili\s*=\s*\{(.*?)\}\s*;', html, re.S)
    communes = {}
    if m:
        for cm, col in re.findall(r'"#([A-Za-z][^"\s]*)"\s*:\s*\{[^}]*fillColor:"([^"]+)"', m.group(1)):
            c_up = col.upper()
            communes[cm] = {'color': c_up, 'weight': COGNOMIX_HEAT_SCORE.get(c_up, 1)}
    return {'surname': surname.strip(), 'slug': slug, 'url': url, 'communes': communes}


def triangulate_surnames(surnames_csv: str, region: str, province: str, limit: int) -> dict:
    """Intersect commune heatmaps of 2+ linked surnames to triangulate ancestral village."""
    names = [s.strip() for s in surnames_csv.split(',') if s.strip()]
    if not names:
        raise ValueError('Provide at least one surname in --surnames')

    maps = [fetch_cognomix_province_map(n, region, province) for n in names]
    commune_sets = [set(m['communes'].keys()) for m in maps]
    all_communes = set().union(*commune_sets) if commune_sets else set()

    ranked = []
    for cm in all_communes:
        matched = []
        score = 0
        for m in maps:
            if cm in m['communes']:
                matched.append(m['surname'])
                score += m['communes'][cm]['weight']
        ranked.append({
            'commune': cm,
            'surnames_present': matched,
            'match_count': len(matched),
            'combined_heat_score': score,
            'details': {m['surname']: m['communes'][cm] for m in maps if cm in m['communes']},
        })

    ranked.sort(key=lambda r: (-r['match_count'], -r['combined_heat_score'], r['commune']))
    full_overlap = [r for r in ranked if r['match_count'] == len(names)]

    return {
        'archive': 'Cognomix Italian Multi-Surname Micro-Geolocation (Onomastic Triangulation)',
        'region': region.upper(),
        'province': province.upper(),
        'surnames': names,
        'per_surname_counts': {m['surname']: len(m['communes']) for m in maps},
        'exact_overlap_count': len(full_overlap),
        'exact_overlap_communes': full_overlap[:limit],
        'top_ranked_communes': ranked[:limit],
        'source_urls': {m['surname']: m['url'] for m in maps},
        'gps_note': 'Onomastic triangulation narrows candidate ancestral towns (Grade C/D hypothesis); always verify against civil or Liste di Leva primary records.',
    }


def write_output(data: dict, output_path: str):
    with open(output_path, 'w', encoding='utf-8') as f:
        json.dump(data, f, indent=2, ensure_ascii=False)
    print(f'Success! Data written to: {output_path}')


def main():
    parser = argparse.ArgumentParser(description='Southern Italian State Archives & Surname Triangulation CLI')
    sub = parser.add_subparsers(dest='command', required=True)

    p_sal = sub.add_parser('salerno', help='Query Salerno Liste di Leva (assa.cultura.gov.it)')
    p_sal.add_argument('--surname', required=True, help='Surname or substring (e.g., Napoletano, Francia)')
    p_sal.add_argument('--comune', default='', help='Optional town filter (e.g., Eboli)')
    p_sal.add_argument('--limit', type=int, required=True, help='Maximum records to return')
    p_sal.add_argument('--output', required=True, help='Output JSON path')

    p_cos = sub.add_parser('cosenza', help='Query Cosenza PosterCosenza (postercosenza.cultura.gov.it)')
    p_cos.add_argument('--surname', required=True, help='Surname (e.g., Di Leo, Violante)')
    p_cos.add_argument('--comune', default='', help='Optional town (e.g., Nocara)')
    p_cos.add_argument('--limit', type=int, required=True, help='Maximum personas to return')
    p_cos.add_argument('--output', required=True, help='Output JSON path')

    p_mes = sub.add_parser('messina', help='List Messina Distretto Militare PDF indexes (asmessina.cultura.gov.it)')
    p_mes.add_argument('--limit', type=int, required=True, help='Maximum PDF links to return')
    p_mes.add_argument('--output', required=True, help='Output JSON path')

    p_tri = sub.add_parser('surname-triangulate', help='Intersect Cognomix Italian commune heatmaps for 2+ linked surnames')
    p_tri.add_argument('--surnames', required=True, help='Comma-separated linked surnames (e.g., "Calderaro,Randazzo")')
    p_tri.add_argument('--region', required=True, help='Italian region (e.g., SICILIA, CAMPANIA, CALABRIA)')
    p_tri.add_argument('--province', required=True, help='Italian province (e.g., MESSINA, SALERNO, COSENZA)')
    p_tri.add_argument('--limit', type=int, required=True, help='Maximum ranked communes to return')
    p_tri.add_argument('--output', required=True, help='Output JSON path')

    args = parser.parse_args()
    try:
        if args.command == 'salerno':
            data = query_salerno(args.surname, args.comune, args.limit)
        elif args.command == 'cosenza':
            data = query_cosenza(args.surname, args.comune, args.limit)
        elif args.command == 'messina':
            data = query_messina_index(args.limit)
        elif args.command == 'surname-triangulate':
            data = triangulate_surnames(args.surnames, args.region, args.province, args.limit)
        else:
            sys.exit(1)
        write_output(data, args.output)
    except Exception as e:
        print(f'Error: {e}', file=sys.stderr)
        sys.exit(1)


if __name__ == '__main__':
    main()
