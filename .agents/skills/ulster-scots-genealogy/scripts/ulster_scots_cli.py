#!/usr/bin/env python3
# Copyright 2026 Jacob Cuthbertson (@ItsCuthulhu)
# Licensed under the Apache License, Version 2.0 (see LICENSE and NOTICE).
#
# /// script
# requires-python = ">=3.10"
# dependencies = []
# ///
"""CLI client for Ulster-Scots, Northern Ireland & Scottish Genealogy:
- PRONI Will Calendars (apps.proni.gov.uk — survived the 1922 Four Courts fire)
- Registry of Deeds Ireland Index (irishdeedsindex.net, 1708-1929 — survived 1922 fire!)
- HistoricGraves.com digitized Irish graveyard headstone inscriptions
- IGP-Web & FailteRomhat county parish/census/Griffith/Flaxgrower transcript scanner
  with automatic Scots/Ulster spelling-drift regex expansion.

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

LOCK_FILE = '/tmp/ulster_scots_ratelimit.lock'
MIN_INTERVAL = 1.0

ULSTER_DRIFT_GROUPS = {
    'cuthbertson': r'cuth?bert\w*|cul[bv]ert\w*|cutherbert\w*|cudbert\w*|coulbert\w*',
    'fife': r'\bf[yi]ff?e?s?\b',
    'nicholl': r'\b(?:mc)?nick?l?e\w*|\b(?:mc)?nicholl?e?\w*|\bnicoll?s?\b',
    'read': r'\br[ei][ae]d\b',
    'corscaden': r'cor?sc?add?en\w*',
    'mcgrath': r'm[ac]*grath\w*',
    'crozier': r'cro[sz]ier\w*',
    'maxwell': r'maxwell\w*',
    'caldwell': r'caldwell\w*',
    'robb': r'\brobb?e?\b',
}


def rate_limited_open(req_or_url, timeout: int = 25, retries: int = 3):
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

        if isinstance(req_or_url, str):
            req = urllib_request.Request(
                req_or_url,
                headers={'User-Agent': 'Mozilla/5.0 (compatible; UlsterScotsCLI/2.0)'},
            )
        else:
            req = req_or_url
        try:
            with urllib_request.urlopen(req, timeout=timeout) as resp:
                return resp.read().decode('utf-8', errors='replace')
        except urllib_error.HTTPError as e:
            if e.code in (429, 500, 502, 503, 504) and attempt < retries - 1:
                time.sleep(2 ** attempt)
                continue
            body = ''
            try:
                body = e.read().decode('utf-8', errors='replace')[:800]
            except OSError:
                body = str(e.reason)
            raise RuntimeError(f'HTTP {e.code}: {body}') from e
        except urllib_error.URLError as e:
            if attempt == retries - 1:
                raise RuntimeError(f'Connection error: {e}') from e
            time.sleep(2 ** attempt)


def strip_tags(s: str) -> str:
    return re.sub(r'\s+', ' ', html_lib.unescape(re.sub(r'<[^>]+>', ' ', s))).strip()


def scan_transcript_url(url: str, surname: str, townland: str, limit: int) -> dict:
    """Fetch an IGP-Web / FailteRomhat transcript page and match with Ulster spelling drift."""
    html = rate_limited_open(url)
    key = surname.strip().lower()
    pat = ULSTER_DRIFT_GROUPS.get(key, re.escape(surname.strip()))
    rx = re.compile(pat, re.I)
    tl_rx = re.compile(re.escape(townland.strip()), re.I) if townland.strip() else None

    text = re.sub(r'</tr>|</p>|<br\s*/?>', '\n', html, flags=re.I)
    text = html_lib.unescape(re.sub(r'<[^>]+>', ' ', text))

    hits = []
    for raw_ln in text.splitlines():
        ln = re.sub(r'\s+', ' ', raw_ln).strip()
        if len(ln) < 6:
            continue
        if rx.search(ln):
            if tl_rx and not tl_rx.search(ln):
                continue
            hits.append(ln[:300])
            if len(hits) >= limit:
                break

    return {
        'url': url,
        'surname': surname,
        'drift_regex': pat,
        'townland_filter': townland,
        'hit_count': len(hits),
        'hits': hits,
    }


def query_proni_wills(surname: str, forename: str, keywords: str, limit: int) -> dict:
    """Query PRONI Will Calendars ASP.NET WebForms search (apps.proni.gov.uk)."""
    url = 'https://apps.proni.gov.uk/WillsCalendar_IE/WillsSearch.aspx'
    opener = urllib_request.build_opener(urllib_request.HTTPCookieProcessor())
    req_get = urllib_request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
    with opener.open(req_get, timeout=25) as r:
        form_html = r.read().decode('utf-8', errors='replace')

    fields = {}
    for m in re.finditer(r'<input[^>]+type="hidden"[^>]*>', form_html, re.I):
        tag = m.group(0)
        nm = re.search(r'name="([^"]+)"', tag)
        vl = re.search(r'value="([^"]*)"', tag)
        if nm:
            fields[nm.group(1)] = html_lib.unescape(vl.group(1)) if vl else ''

    fields['ctl00$ContentPlaceHolder1$txtSurname'] = surname
    fields['ctl00$ContentPlaceHolder1$txtForename'] = forename
    fields['ctl00$ContentPlaceHolder1$txtAbstract'] = keywords
    fields['ctl00$ContentPlaceHolder1$grpMatch'] = 'rbMatchAll'
    fields['ctl00$ContentPlaceHolder1$btnSearch'] = 'Search'

    data = urllib_parse.urlencode(fields).encode('utf-8')
    req_post = urllib_request.Request(
        url,
        data=data,
        headers={
            'User-Agent': 'Mozilla/5.0',
            'Content-Type': 'application/x-www-form-urlencoded',
            'Referer': url,
        },
    )
    time.sleep(MIN_INTERVAL)
    with opener.open(req_post, timeout=30) as r:
        step1_html = r.read().decode('utf-8', errors='replace')

    m_next = re.search(r'(WillsSearchResults\.aspx[^"\']*)', step1_html, re.I)
    next_url = 'https://apps.proni.gov.uk/WillsCalendar_IE/' + (
        m_next.group(1) if m_next else 'WillsSearchResults.aspx'
    )
    time.sleep(MIN_INTERVAL)
    with opener.open(urllib_request.Request(next_url, headers={'User-Agent': 'Mozilla/5.0'}), timeout=30) as r:
        res_html = r.read().decode('utf-8', errors='replace')

    rows = []
    for tr in re.findall(r'<tr[^>]*>.*?</tr>', res_html, re.S):
        tds = [strip_tags(td) for td in re.findall(r'<td[^>]*>.*?</td>', tr, re.S)]
        if len(tds) >= 5 and any(surname.lower() in c.lower() for c in tds[:2]):
            rows.append({
                'surname': tds[0],
                'forename': tds[1],
                'date_of_death': tds[2],
                'date_of_grant': tds[3],
                'abstract': tds[4],
            })
            if len(rows) >= limit:
                break

    return {
        'archive': 'PRONI Will Calendars (Northern Ireland)',
        'search_url': url,
        'query': {'surname': surname, 'forename': forename, 'keywords': keywords},
        'count': len(rows),
        'results': rows,
    }


def query_irish_deeds(
    surname: str,
    forename: str,
    residence: str,
    match_mode: str,
    start_year: int,
    end_year: int,
    marriage_only: bool,
    memorial_id: str,
    limit: int,
) -> dict:
    """Query the Registry of Deeds Ireland Index (irishdeedsindex.net, 1708-1929).

    These land deeds, leases, and marriage settlements SURVIVED the 1922 Dublin
    Four Courts fire and frequently prove father-son-wife relationships across
    Fermanagh, Donegal, Tyrone, and Wexford back to 1708.
    """
    if memorial_id:
        mem_url = f'https://irishdeedsindex.net/mem.php?memorial={urllib_parse.quote(memorial_id.strip())}'
        html = rate_limited_open(mem_url)
        parties = []
        for tr in re.findall(r'<tr[^>]*>.*?</tr>', html, re.S):
            tds = [strip_tags(td) for td in re.findall(r'<td[^>]*>.*?</td>', tr, re.S)]
            if len(tds) >= 6 and re.match(r'^[A-Z]{1,2}$', tds[0]):
                parties.append(tds)
        return {
            'archive': 'Registry of Deeds Ireland Index (Memorial Full Extract)',
            'memorial_id': memorial_id.strip(),
            'url': mem_url,
            'parties_count': len(parties),
            'parties': parties,
            'full_text': strip_tags(html)[:3500],
        }

    url = 'https://irishdeedsindex.net/search/index.php'
    mode = {'exact': 'exact', 'begins': 'begins', 'contains': 'contains', 'wildcard': 'wild card'}.get(
        match_mode, 'contains'
    )
    payload = {
        'my_family': surname,
        'exact_name': mode,
        'exact': mode,
        'my_forename': forename,
        'my_title': '',
        'my_volume': '',
        'my_residence': residence,
        'my_comment': '',
        'my_role': '',
        'my_st_yr': str(start_year),
        'my_end_yr': str(end_year),
        'ms1': 'MS' if marriage_only else '',
        'date_year': '2007',
        'date_month': '04',
        'date_day': '01',
        'my_date': '20070401',
        'my_action': 'search',
        'my_indexer': '',
    }
    if marriage_only:
        payload['ms'] = 'on'
    req = urllib_request.Request(
        url,
        data=urllib_parse.urlencode(payload).encode('utf-8'),
        headers={'User-Agent': 'Mozilla/5.0 (compatible; UlsterScotsCLI/2.0)'},
    )
    html = rate_limited_open(req, timeout=30)

    records = []
    # Match innermost <tr> rows containing a mem.php?memorial= link
    for tr in re.findall(r'<tr[^>]*>(?:(?!</tr).)*?mem\.php\?memorial=\d+(?:(?!</tr).)*?</tr>', html, re.S):
        m_mem = re.search(r'mem\.php\?memorial=(\d+)', tr)
        if not m_mem:
            continue
        tds = [strip_tags(td) for td in re.findall(r'<td[^>]*>.*?</td>', tr, re.S)]
        # Locate the memorial number cell to align columns cleanly even on nested rows
        mem_no = m_mem.group(1)
        idx_mem = next((i for i, v in enumerate(tds) if v == mem_no), -1)
        if idx_mem >= 3 and len(tds) >= idx_mem + 12:
            base = idx_mem - 3
            records.append({
                'idx_no': tds[base],
                'volume': tds[base + 1],
                'page': tds[base + 2],
                'memorial': mem_no,
                'memorial_url': f'https://irishdeedsindex.net/mem.php?memorial={mem_no}',
                'year': tds[base + 4],
                'month': tds[base + 5],
                'day': tds[base + 6],
                'deed_type': tds[base + 7],
                'ms_or_w': tds[base + 8],
                'family_name': tds[base + 10],
                'forename': tds[base + 11],
                'title': tds[base + 12] if len(tds) > base + 12 else '',
                'residence': tds[base + 13] if len(tds) > base + 13 else '',
                'role': tds[base + 14] if len(tds) > base + 14 else '',
                'date_registered': tds[base + 20] if len(tds) > base + 20 else '',
                'comments': tds[base + 21] if len(tds) > base + 21 else '',
            })
            if len(records) >= limit:
                break

    return {
        'archive': 'Registry of Deeds Ireland Index (1708-1929 — 1922 Fire Survivor)',
        'search_url': url,
        'query': {
            'surname': surname,
            'forename': forename,
            'residence': residence,
            'match': match_mode,
            'years': f'{start_year}-{end_year}',
            'marriage_only': marriage_only,
        },
        'count': len(records),
        'results': records,
    }


def query_historic_graves(query: str, limit: int) -> dict:
    """Query HistoricGraves.com digitized Irish graveyard headstone inscriptions."""
    url = 'https://historicgraves.com/search/node/' + urllib_parse.quote(query.strip())
    html = rate_limited_open(url, timeout=25)
    hits = []
    for li in re.findall(r'<li class="search-result">(.*?)</li>', html, re.S):
        m_a = re.search(r'<h3[^>]*class="title"[^>]*>.*?<a href="([^"]+)"[^>]*>(.*?)</a>', li, re.S)
        m_sn = re.search(r'<p class="search-snippet">(.*?)</p>', li, re.S)
        if m_a:
            hits.append({
                'title': strip_tags(m_a.group(2)),
                'url': urllib_parse.urljoin('https://historicgraves.com/', m_a.group(1)),
                'snippet': strip_tags(m_sn.group(1)) if m_sn else '',
            })
            if len(hits) >= limit:
                break
    return {
        'archive': 'HistoricGraves.com (Irish Headstone Inscriptions)',
        'query_url': url,
        'query': query,
        'count': len(hits),
        'results': hits,
    }


def write_output(data: dict, output_path: str):
    with open(output_path, 'w', encoding='utf-8') as f:
        json.dump(data, f, indent=2, ensure_ascii=False)
    print(f'Success! Data written to: {output_path}')


def main():
    parser = argparse.ArgumentParser(description='Ulster-Scots, PRONI, Irish Deeds & Headstones CLI')
    sub = parser.add_subparsers(dest='command', required=True)

    p_igp = sub.add_parser('igp-scan', help='Scan an IGP-Web or FailteRomhat transcript with Ulster spelling drift')
    p_igp.add_argument('--url', required=True, help='Transcript page URL')
    p_igp.add_argument('--surname', required=True, help='Target surname (auto-expands known Ulster drift groups)')
    p_igp.add_argument('--townland', default='', help='Optional townland filter (e.g., Drumlongfield, Makenny)')
    p_igp.add_argument('--limit', type=int, required=True, help='Maximum matching lines to return')
    p_igp.add_argument('--output', required=True, help='Output JSON path')

    p_proni = sub.add_parser('proni-wills', help='Query PRONI Will Calendars (apps.proni.gov.uk)')
    p_proni.add_argument('--surname', required=True, help='Testator surname')
    p_proni.add_argument('--forename', default='', help='Optional forename')
    p_proni.add_argument('--keywords', default='', help='Optional townland/county/abstract keyword')
    p_proni.add_argument('--limit', type=int, required=True, help='Maximum results to return')
    p_proni.add_argument('--output', required=True, help='Output JSON path')

    p_deeds = sub.add_parser('irish-deeds', help='Query Registry of Deeds Ireland Index (1708-1929 fire survivor)')
    p_deeds.add_argument('--surname', default='', help='Family name (e.g., Cuthbertson, Fife, Crozier, Caldwell)')
    p_deeds.add_argument('--forename', default='', help='Optional forename')
    p_deeds.add_argument('--residence', default='', help='Optional county/parish/townland filter (e.g., Fermanagh, Donegal, Wexford)')
    p_deeds.add_argument('--match', default='contains', choices=['exact', 'begins', 'contains', 'wildcard'], help='Surname match mode')
    p_deeds.add_argument('--start-year', type=int, default=1700, help='Start year (default 1700)')
    p_deeds.add_argument('--end-year', type=int, default=1930, help='End year (default 1930)')
    p_deeds.add_argument('--marriage-only', action='store_true', help='Filter to Marriage Settlements only')
    p_deeds.add_argument('--memorial', default='', help='Fetch full deed extract by memorial number (overrides search)')
    p_deeds.add_argument('--limit', type=int, required=True, help='Maximum deed rows to return')
    p_deeds.add_argument('--output', required=True, help='Output JSON path')

    p_graves = sub.add_parser('historic-graves', help='Query HistoricGraves.com Irish headstone inscriptions')
    p_graves.add_argument('--query', required=True, help='Search query (e.g., "Cuthbertson", "Fyffe Fermanagh")')
    p_graves.add_argument('--limit', type=int, required=True, help='Maximum headstone hits to return')
    p_graves.add_argument('--output', required=True, help='Output JSON path')

    args = parser.parse_args()
    try:
        if args.command == 'igp-scan':
            data = scan_transcript_url(args.url, args.surname, args.townland, args.limit)
        elif args.command == 'proni-wills':
            data = query_proni_wills(args.surname, args.forename, args.keywords, args.limit)
        elif args.command == 'irish-deeds':
            if not args.memorial and not (args.surname or args.residence):
                raise ValueError('Provide --memorial or at least --surname / --residence')
            data = query_irish_deeds(
                args.surname,
                args.forename,
                args.residence,
                args.match,
                args.start_year,
                args.end_year,
                args.marriage_only,
                args.memorial,
                args.limit,
            )
        elif args.command == 'historic-graves':
            data = query_historic_graves(args.query, args.limit)
        else:
            sys.exit(1)
        write_output(data, args.output)
    except Exception as e:
        print(f'Error: {e}', file=sys.stderr)
        sys.exit(1)


if __name__ == '__main__':
    main()
