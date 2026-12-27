#!/usr/bin/env python3
# Copyright 2026 Jacob Cuthbertson (@ItsCuthulhu)
# Licensed under the Apache License, Version 2.0 (see LICENSE and NOTICE).
#
# /// script
# requires-python = ">=3.10"
# dependencies = []
# ///
"""Stdlib-only CLI for Cemetery, Headstone & Burial Forensics.

Subcommands:
  historicgraves       Search HistoricGraves.com Irish headstone surveys & full epitaphs
  wikidata-cemetery    Query Wikidata MediaWiki API for cemeteries (P625/P2025/P856) or burials (P119/P535/P4359)
  archive-cemetery     Search Internet Archive for digitized cemetery transcriptions, sexton & burial records
  tombstone-calc       Exact calendar subtraction vs. 19th-century 8870 Formula birth-date calculator
  decode-epitaph       Forensic decoder for 75+ Hebrew, Latin/English, fraternal/military & Victorian motifs
  cemetery-escalation  Beyond-Find-a-Grave escalation protocol (sexton lot cards, funeral ledgers, permits)

Uses cross-process fcntl 1 req/s rate limiting (/tmp/cemetery_forensics_ratelimit.lock) on all HTTP calls
and writes structured UTF-8 JSON to --output.
"""

from __future__ import annotations

import argparse
import calendar
import datetime as dt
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

LOCK_FILE = '/tmp/cemetery_forensics_ratelimit.lock'
MIN_INTERVAL = 1.0
USER_AGENT = (
    'Mozilla/5.0 (compatible; CemeteryForensicsCLI/1.0; '
    '+https://github.com/ItIsCuthNotCup/genealogy-agent-skills)'
)

HISTORICGRAVES_SEARCH_URL = 'https://historicgraves.com/search/node/'
WIKIDATA_API_URL = 'https://www.wikidata.org/w/api.php'
ARCHIVE_SEARCH_URL = 'https://archive.org/advancedsearch.php'


# =============================================================================
# Cross-Process Rate-Limited HTTP Client (1 req/s via fcntl)
# =============================================================================
def rate_limited_open(url_or_req: str | urllib_request.Request, timeout: int = 25) -> str:
    """Perform an HTTP GET respecting a global cross-process 1 req/s lock."""
    os.makedirs(os.path.dirname(LOCK_FILE), exist_ok=True)
    with open(LOCK_FILE, 'a+', encoding='utf-8') as lf:
        fcntl.flock(lf.fileno(), fcntl.LOCK_EX)
        try:
            lf.seek(0)
            raw = lf.read().strip()
            last_ts = float(raw) if raw else 0.0
            elapsed = time.time() - last_ts
            if elapsed < MIN_INTERVAL:
                time.sleep(MIN_INTERVAL - elapsed)

            if isinstance(url_or_req, str):
                req = urllib_request.Request(
                    url_or_req,
                    headers={'User-Agent': USER_AGENT, 'Accept': 'application/json, text/html'},
                )
            else:
                req = url_or_req
                if not req.has_header('User-agent'):
                    req.add_header('User-Agent', USER_AGENT)

            try:
                with urllib_request.urlopen(req, timeout=timeout) as resp:
                    payload = resp.read().decode('utf-8', errors='replace')
            except urllib_error.HTTPError as exc:
                body = exc.read(500).decode('utf-8', errors='replace')
                raise RuntimeError(f'HTTP {exc.code} from {req.full_url}: {body[:200]}') from exc
            except urllib_error.URLError as exc:
                raise RuntimeError(f'Network error reaching {req.full_url}: {exc.reason}') from exc
            finally:
                lf.seek(0)
                lf.truncate()
                lf.write(f'{time.time():.6f}')
                lf.flush()
            return payload
        finally:
            fcntl.flock(lf.fileno(), fcntl.LOCK_UN)


def strip_tags(raw_html: str) -> str:
    text = re.sub(r'<br\s*/?>', '\n', raw_html, flags=re.I)
    text = re.sub(r'</p\s*>', '\n', text, flags=re.I)
    text = re.sub(r'<[^>]+>', ' ', text)
    text = html_lib.unescape(text)
    lines = [re.sub(r'[ \t]+', ' ', ln).strip() for ln in text.splitlines()]
    return '\n'.join(ln for ln in lines if ln)


def strip_accents(text: str) -> str:
    nfkd = unicodedata.normalize('NFKD', text)
    return ''.join(ch for ch in nfkd if not unicodedata.combining(ch))


# =============================================================================
# 1. HistoricGraves.com (Live HTTP 200 Irish Graveyard & Headstone Surveys)
# =============================================================================
def _parse_historicgraves_detail(grave_url: str) -> dict:
    html = rate_limited_open(grave_url, timeout=25)

    def _extract_field(field_slug: str) -> str:
        pat = (
            rf'field-name-field-{re.escape(field_slug)}[^>]*>.*?'
            r'<div class="field-item[^"]*">(.*?)</div>'
        )
        m = re.search(pat, html, re.S | re.I)
        return strip_tags(m.group(1)) if m else ''

    m_h1 = re.search(r'<h1[^>]*>(.*?)</h1>', html, re.S | re.I)
    m_gy = re.search(r'href="(/graveyard/[^"]+)"[^>]*>(.*?)</a>', html, re.S | re.I)

    lat = _extract_field('gps-gpslatitude')
    lon = _extract_field('gps-gpslongitude')
    if not lat or not lon:
        m_lat = re.search(r'field-name-field-gps-gpslatitude.*?(-?\d+\.\d+)', html, re.S)
        m_lon = re.search(r'field-name-field-gps-gpslongitude.*?(-?\d+\.\d+)', html, re.S)
        lat = m_lat.group(1) if m_lat else lat
        lon = m_lon.group(1) if m_lon else lon

    return {
        'monument_id': strip_tags(m_h1.group(1)) if m_h1 else '',
        'url': grave_url,
        'graveyard': strip_tags(m_gy.group(2)) if m_gy else _extract_field('graveyard-ref'),
        'graveyard_url': urllib_parse.urljoin('https://historicgraves.com/', m_gy.group(1)) if m_gy else '',
        'inscription': _extract_field('inscription'),
        'address': _extract_field('address'),
        'stonemason': _extract_field('stonemason'),
        'monument_type': _extract_field('type'),
        'legible': _extract_field('legible'),
        'notes': _extract_field('notes'),
        'gps': {'latitude': lat or None, 'longitude': lon or None},
    }


def cmd_historicgraves(args: argparse.Namespace) -> dict:
    if args.grave_url:
        detail = _parse_historicgraves_detail(args.grave_url.strip())
        return {
            'archive': 'HistoricGraves.com (Irish Headstone Inscriptions & GPS)',
            'mode': 'single_grave',
            'record': detail,
        }

    query = args.query.strip()
    if not query:
        raise ValueError('Provide --query or --grave-url.')

    limit = max(1, min(args.limit, 50))
    page = max(0, args.page)
    search_url = HISTORICGRAVES_SEARCH_URL + urllib_parse.quote(query)
    if page > 0:
        search_url += f'?page={page}'

    html = rate_limited_open(search_url, timeout=25)
    hits = []
    for li in re.findall(r'<li class="search-result">(.*?)</li>', html, re.S):
        m_a = re.search(r'<h3[^>]*class="title"[^>]*>.*?<a href="([^"]+)"[^>]*>(.*?)</a>', li, re.S)
        m_sn = re.search(r'<p class="search-snippet">(.*?)</p>', li, re.S)
        if not m_a:
            continue
        href = urllib_parse.urljoin('https://historicgraves.com/', m_a.group(1))
        entry_type = (
            'grave_monument' if href.rstrip('/').endswith('/grave')
            else 'graveyard' if '/graveyard/' in href
            else 'story_or_blog'
        )
        hits.append({
            'title': strip_tags(m_a.group(2)),
            'entry_type': entry_type,
            'url': href,
            'snippet': strip_tags(m_sn.group(1)) if m_sn else '',
        })
        if len(hits) >= limit:
            break

    if args.fetch_details:
        fetched = 0
        for item in hits:
            if item['entry_type'] == 'grave_monument' and fetched < args.max_details:
                try:
                    item['grave_details'] = _parse_historicgraves_detail(item['url'])
                    fetched += 1
                except Exception as exc:
                    item['grave_details_error'] = str(exc)

    return {
        'archive': 'HistoricGraves.com (Community GPS Headstone Surveys — Ireland)',
        'query_url': search_url,
        'query': query,
        'page': page,
        'count': len(hits),
        'results': hits,
    }


# =============================================================================
# 2. Wikidata MediaWiki API (Cemeteries & Burials: P119, P535, P2025, P4359, P625)
# =============================================================================
def _wd_claim_strings(claims: dict, prop: str) -> list[str]:
    vals = []
    for st in claims.get(prop, []):
        dv = st.get('mainsnak', {}).get('datavalue', {})
        if dv.get('type') == 'string' and isinstance(dv.get('value'), str):
            vals.append(dv['value'])
    return vals


def _wd_claim_qids(claims: dict, prop: str) -> list[str]:
    qids = []
    for st in claims.get(prop, []):
        dv = st.get('mainsnak', {}).get('datavalue', {})
        if dv.get('type') == 'wikibase-entityid':
            qid = dv.get('value', {}).get('id')
            if qid:
                qids.append(qid)
    return qids


def _wd_claim_times(claims: dict, prop: str) -> list[str]:
    out = []
    for st in claims.get(prop, []):
        dv = st.get('mainsnak', {}).get('datavalue', {})
        if dv.get('type') == 'time':
            t = dv.get('value', {}).get('time', '')
            if t:
                out.append(t.lstrip('+').split('T')[0])
    return out


def _wd_claim_coords(claims: dict, prop: str = 'P625') -> dict | None:
    for st in claims.get(prop, []):
        dv = st.get('mainsnak', {}).get('datavalue', {})
        if dv.get('type') == 'globecoordinate':
            v = dv.get('value', {})
            return {'latitude': v.get('latitude'), 'longitude': v.get('longitude')}
    return None


def _wd_fetch_entities(qids: list[str], props: str = 'labels|descriptions|claims|sitelinks') -> dict:
    if not qids:
        return {}
    params = urllib_parse.urlencode({
        'action': 'wbgetentities',
        'ids': '|'.join(qids[:50]),
        'props': props,
        'languages': 'en',
        'format': 'json',
    })
    raw = rate_limited_open(f'{WIKIDATA_API_URL}?{params}', timeout=20)
    return json.loads(raw).get('entities', {})


def cmd_wikidata_cemetery(args: argparse.Namespace) -> dict:
    query = args.query.strip()
    if not query:
        raise ValueError('Provide --query (cemetery or person name).')

    limit = max(1, min(args.limit, 25))
    search_params = urllib_parse.urlencode({
        'action': 'wbsearchentities',
        'search': query,
        'language': 'en',
        'limit': limit,
        'format': 'json',
    })
    search_url = f'{WIKIDATA_API_URL}?{search_params}'
    sdata = json.loads(rate_limited_open(search_url, timeout=20))
    search_hits = sdata.get('search', [])
    qids = [h['id'] for h in search_hits if h.get('id')]
    entities = _wd_fetch_entities(qids)

    # Collect linked QIDs (P17 country, P131 admin territory, P119 burial place, P31 instance of)
    linked_qids: set[str] = set()
    for ent in entities.values():
        cl = ent.get('claims', {})
        for prop in ('P17', 'P131', 'P119', 'P31'):
            linked_qids.update(_wd_claim_qids(cl, prop))

    linked_entities = _wd_fetch_entities(sorted(linked_qids)[:50], props='labels|descriptions|claims')

    def _label(qid: str) -> str:
        e = linked_entities.get(qid, {})
        return e.get('labels', {}).get('en', {}).get('value', qid)

    records = []
    for qid in qids:
        ent = entities.get(qid, {})
        cl = ent.get('claims', {})
        p31_qids = _wd_claim_qids(cl, 'P31')
        p119_qids = _wd_claim_qids(cl, 'P119')
        p535_ids = _wd_claim_strings(cl, 'P535')
        p2025_ids = _wd_claim_strings(cl, 'P2025')
        p4359_ids = _wd_claim_strings(cl, 'P4359')

        is_cemetery = 'Q39614' in p31_qids or bool(p2025_ids)
        is_human = 'Q5' in p31_qids or bool(p119_qids) or bool(p535_ids)

        if args.mode == 'cemetery' and not is_cemetery and not _wd_claim_coords(cl):
            continue
        if args.mode == 'person' and not is_human:
            continue

        burial_places = []
        for bqid in p119_qids:
            be = linked_entities.get(bqid, {})
            bcl = be.get('claims', {})
            bfag = _wd_claim_strings(bcl, 'P2025')
            burial_places.append({
                'qid': bqid,
                'name': _label(bqid),
                'wikidata_url': f'https://www.wikidata.org/wiki/{bqid}',
                'coordinates': _wd_claim_coords(bcl),
                'findagrave_cemetery_id': bfag[0] if bfag else None,
                'findagrave_cemetery_url': f'https://www.findagrave.com/cemetery/{bfag[0]}' if bfag else None,
                'official_website': _wd_claim_strings(bcl, 'P856')[:1] or None,
            })

        enwiki = ent.get('sitelinks', {}).get('enwiki', {}).get('title')
        records.append({
            'qid': qid,
            'label': ent.get('labels', {}).get('en', {}).get('value', ''),
            'description': ent.get('descriptions', {}).get('en', {}).get('value', ''),
            'wikidata_url': f'https://www.wikidata.org/wiki/{qid}',
            'wikipedia_url': f"https://en.wikipedia.org/wiki/{urllib_parse.quote(enwiki.replace(' ', '_'))}" if enwiki else None,
            'instance_of': [{'qid': q, 'label': _label(q)} for q in p31_qids],
            'country': [_label(q) for q in _wd_claim_qids(cl, 'P17')],
            'located_in': [_label(q) for q in _wd_claim_qids(cl, 'P131')],
            'coordinates': _wd_claim_coords(cl),
            'official_websites': _wd_claim_strings(cl, 'P856'),
            'birth_dates': _wd_claim_times(cl, 'P569'),
            'death_dates': _wd_claim_times(cl, 'P570'),
            'burial_places_P119': burial_places,
            'findagrave_cemetery_id_P2025': p2025_ids,
            'findagrave_cemetery_urls': [f'https://www.findagrave.com/cemetery/{x}' for x in p2025_ids],
            'findagrave_memorial_id_P535': p535_ids,
            'findagrave_memorial_urls': [f'https://www.findagrave.com/memorial/{x}' for x in p535_ids],
            'billiongraves_id_P4359': p4359_ids,
            'billiongraves_urls': [f'https://billiongraves.com/grave/-/{x}' for x in p4359_ids],
        })

    return {
        'archive': 'Wikidata MediaWiki API (Cemeteries, Coordinates, Find a Grave & BillionGraves IDs)',
        'search_url': search_url,
        'query': query,
        'mode': args.mode,
        'count': len(records),
        'results': records,
    }


# =============================================================================
# 3. Internet Archive Cemetery Transcriptions & Sexton Records
# =============================================================================
def cmd_archive_cemetery(args: argparse.Namespace) -> dict:
    terms = []
    if args.place.strip():
        terms.append(f'"{args.place.strip()}"')
    if args.surname.strip():
        terms.append(f'"{args.surname.strip()}"')
    if args.query.strip():
        terms.append(f'({args.query.strip()})')
    if not terms:
        raise ValueError('Provide at least one of --place, --surname, or --query.')

    cemetery_scope = (
        '(title:(cemetery OR cemeteries OR burial OR burials OR gravestone OR gravestones '
        'OR tombstone OR tombstones OR inscriptions OR epitaphs OR sexton OR churchyard OR interment) '
        'OR subject:(cemeteries OR epitaphs OR "burial records" OR "sepulchral monuments"))'
    )
    q_parts = [cemetery_scope, 'mediatype:texts', *terms]
    if args.year_start is not None or args.year_end is not None:
        ys = args.year_start if args.year_start is not None else 1600
        ye = args.year_end if args.year_end is not None else 2026
        q_parts.append(f'year:[{ys} TO {ye}]')

    full_q = ' AND '.join(q_parts)
    rows = max(1, min(args.limit, 50))
    params = urllib_parse.urlencode({
        'q': full_q,
        'fl[]': ['identifier', 'title', 'creator', 'year', 'mediatype', 'downloads', 'subject'],
        'sort[]': 'downloads desc',
        'rows': rows,
        'output': 'json',
    }, doseq=True)
    url = f'{ARCHIVE_SEARCH_URL}?{params}'
    data = json.loads(rate_limited_open(url, timeout=25))
    resp = data.get('response', {})

    docs = []
    for doc in resp.get('docs', []):
        ident = doc.get('identifier', '')
        in_book_q = args.surname.strip() or args.place.strip() or args.query.strip()
        docs.append({
            'identifier': ident,
            'title': doc.get('title', ''),
            'creator': doc.get('creator', ''),
            'year': doc.get('year'),
            'downloads': doc.get('downloads', 0),
            'subjects': doc.get('subject', []),
            'item_url': f'https://archive.org/details/{ident}' if ident else '',
            'inside_book_search_url': (
                f'https://archive.org/details/{ident}?q={urllib_parse.quote(in_book_q)}'
                if ident and in_book_q else ''
            ),
        })

    return {
        'archive': 'Internet Archive Cemetery Transcriptions, Burial Permits & Sexton Records',
        'query_url': url,
        'solr_query': full_q,
        'total_matching_volumes': resp.get('numFound', 0),
        'count': len(docs),
        'results': docs,
    }


# =============================================================================
# 4. Tombstone Birth-Date Calculator (Exact Calendar vs. 19th-Century 8870)
# =============================================================================
def _subtract_months_exact(d: dt.date, months: int) -> dt.date:
    total_months = (d.year * 12 + (d.month - 1)) - months
    new_year, zero_month = divmod(total_months, 12)
    new_month = zero_month + 1
    max_day = calendar.monthrange(new_year, new_month)[1]
    return dt.date(new_year, new_month, min(d.day, max_day))


def _add_ymd_forward(birth: dt.date, years: int, months: int, days: int) -> dt.date:
    target_year = birth.year + years
    total_months = (target_year * 12 + (birth.month - 1)) + months
    ny, zm = divmod(total_months, 12)
    nm = zm + 1
    max_day = calendar.monthrange(ny, nm)[1]
    d1 = dt.date(ny, nm, min(birth.day, max_day))
    return d1 + dt.timedelta(days=days)


def _compute_8870(death: dt.date, years: int, months: int, days: int) -> dict:
    """Apply the classic 19th-century 30-day-month stonecutter 8870 Formula."""
    d_int = death.year * 10000 + death.month * 100 + death.day
    age_int = years * 10000 + months * 100 + days
    raw_diff = d_int - age_int

    # Determine whether day borrow (70) and/or month borrow (8800) occurred
    borrowed_day = death.day < days
    effective_months = death.month - (1 if borrowed_day else 0)
    borrowed_month = effective_months < months

    correction = (8800 if borrowed_month else 0) + (70 if borrowed_day else 0)
    adjusted = raw_diff - correction

    # Parse YYYYMMDD (note: if death.day == days and days > 0? No, if death.day == days, DD becomes 00)
    y_8870 = adjusted // 10000
    m_8870 = (adjusted % 10000) // 100
    day_8870 = adjusted % 100

    notes = []
    if months >= 12 or days >= 30:
        notes.append(
            'Input age has months >= 12 or days >= 30; 8870 arithmetic assumes normalized 12-month years and 30-day months.'
        )

    valid_date_str = None
    normalized_date = None
    if m_8870 == 0:
        y_8870 -= 1
        m_8870 = 12
    if day_8870 == 0:
        # Day 00 in 30-day-month arithmetic corresponds to the 30th of the preceding month (or last day of prior month)
        prev_m = m_8870 - 1 if m_8870 > 1 else 12
        prev_y = y_8870 if m_8870 > 1 else y_8870 - 1
        last_real = calendar.monthrange(prev_y, prev_m)[1]
        normalized_date = dt.date(prev_y, prev_m, min(30, last_real))
        valid_date_str = normalized_date.isoformat()
        notes.append(
            f'Day component became 00 (death day == age days); in 30-day-month arithmetic this represents day 30 of {prev_y:04d}-{prev_m:02d} (capped to {valid_date_str} if Feb).'
        )
    else:
        max_real_day = calendar.monthrange(y_8870, m_8870)[1]
        if day_8870 > max_real_day:
            normalized_date = dt.date(y_8870, m_8870, max_real_day)
            valid_date_str = f'{y_8870:04d}-{m_8870:02d}-{day_8870:02d} (clamped to {normalized_date.isoformat()})'
            notes.append(
                f'30-day stonecutter arithmetic produced {y_8870:04d}-{m_8870:02d}-{day_8870:02d}, which exceeds real days in month {m_8870:02d}; real-calendar clamp is {normalized_date.isoformat()}.'
            )
        else:
            normalized_date = dt.date(y_8870, m_8870, day_8870)
            valid_date_str = normalized_date.isoformat()

    return {
        'birth_date': valid_date_str,
        'birth_date_iso': normalized_date.isoformat() if normalized_date else None,
        'formula_trace': {
            'death_yyyymmdd': d_int,
            'age_yyymmdd': age_int,
            'raw_subtraction': raw_diff,
            'borrowed_month_for_days_subtract_70': borrowed_day,
            'borrowed_year_for_months_subtract_8800': borrowed_month,
            'correction_applied': correction,
            'adjusted_yyyymmdd': adjusted,
            'generic_8870_constant_explanation': (
                'Because base-10 subtraction borrows 100 days per month instead of 30 (diff = 70) '
                'and 100 months per year instead of 12 (diff = 8800), subtracting 8870 whenever both '
                'columns borrow yields the exact 30-day-month stonecutter birth date.'
            ),
        },
        'notes': notes,
    }


def cmd_tombstone_calc(args: argparse.Namespace) -> dict:
    raw_date = args.death_date.strip().replace('/', '-')
    try:
        death = dt.date.fromisoformat(raw_date)
    except ValueError as exc:
        raise ValueError(f'Invalid --death-date "{args.death_date}"; expected YYYY-MM-DD.') from exc

    y, m, d = args.years, args.months, args.days
    if y < 0 or m < 0 or d < 0:
        raise ValueError('Age components (--years, --months, --days) must be non-negative.')

    # Exact calendar subtraction (standard Y -> M -> D order)
    after_y_year = death.year - y
    after_y_day = min(death.day, calendar.monthrange(after_y_year, death.month)[1])
    step_y = dt.date(after_y_year, death.month, after_y_day)
    step_ym = _subtract_months_exact(step_y, m)
    exact_birth = step_ym - dt.timedelta(days=d)

    # Alternate D -> M -> Y order (sometimes differs around Feb / 31-day boundaries)
    step_d = death - dt.timedelta(days=d)
    step_dm = _subtract_months_exact(step_d, m)
    alt_y_year = step_dm.year - y
    alt_birth = dt.date(alt_y_year, step_dm.month, min(step_dm.day, calendar.monthrange(alt_y_year, step_dm.month)[1]))

    forward_check_exact = _add_ymd_forward(exact_birth, y, m, d)
    res_8870 = _compute_8870(death, y, m, d)

    birth_8870_iso = res_8870['birth_date_iso']
    diff_days = None
    if birth_8870_iso:
        diff_days = (dt.date.fromisoformat(birth_8870_iso) - exact_birth).days

    return {
        'input': {
            'death_date': death.isoformat(),
            'age': {'years': y, 'months': m, 'days': d},
            'inscription_summary': f'Died {death.isoformat()}, aged {y}y {m}m {d}d',
        },
        'exact_calendar_method': {
            'birth_date': exact_birth.isoformat(),
            'alternate_day_first_order': alt_birth.isoformat() if alt_birth != exact_birth else None,
            'forward_check_from_exact': forward_check_exact.isoformat(),
            'forward_matches_death_date': forward_check_exact == death,
            'method': 'Real Gregorian month lengths (28/29/30/31) and leap years',
        },
        'formula_8870_method': res_8870,
        'comparison': {
            'difference_days_8870_minus_exact': diff_days,
            'methods_agree': diff_days == 0,
            'why_stonecutters_differed_by_1_to_3_days': (
                '19th-century stonecutters, parish clerks, and family Bibles routinely computed ages using '
                'uniform 30-day months (the 8870 Formula) rather than real 28/29/31-day calendar months. '
                'Whenever the interval crosses February or 31-day months (or if the stonecutter rounded '
                'a partial day or used "in the Xth year"), the true birth date often sits 1-3 days '
                'earlier or later than the naive calculation. Always search parish baptisms +/- 3 days around BOTH dates!'
            ),
            'recommended_baptism_search_window': {
                'earliest_candidate': min(
                    exact_birth,
                    alt_birth,
                    dt.date.fromisoformat(birth_8870_iso) if birth_8870_iso else exact_birth,
                ).isoformat(),
                'latest_candidate': max(
                    exact_birth,
                    alt_birth,
                    dt.date.fromisoformat(birth_8870_iso) if birth_8870_iso else exact_birth,
                ).isoformat(),
            },
        },
    }


# =============================================================================
# 5. Forensic Epitaph, Hebrew, Latin & Fraternal Emblem Decoder (75 Entries)
# =============================================================================
EPITAPH_LEXICON: list[dict] = [
    # --- HEBREW / JEWISH INSCRIPTIONS & SYMBOLS (19 entries) ---
    {
        'id': 'heb_po_nikbar',
        'category': 'hebrew',
        'symbol_or_abbr': 'פ״נ / פה נקבר / פה נטמן',
        'transliteration': 'Po Nikbar / Po Nitman (P.N.)',
        'meaning': 'Here lies buried / Here is interred',
        'forensic_significance': 'Opening formula on nearly all Ashkenazi/Sephardi Jewish headstones; everything immediately following identifies the deceased.',
        'archival_lead': 'Compare inscription opening against cemetery Chevra Kadisha / Pinkas burial register.',
        'patterns': [r'פ[״"\']?נ', r'פה\s+נקבר', r'פה\s+נטמן', r'\bpo\s+nikbar\b', r'\bpo\s+nitman\b'],
    },
    {
        'id': 'heb_po_tamun',
        'category': 'hebrew',
        'symbol_or_abbr': 'פ״ט / פה טמון',
        'transliteration': 'Po Tamun (P.T.)',
        'meaning': 'Here is concealed / buried',
        'forensic_significance': 'Regional variant of פ״נ common in Western, Central, and older German/Dutch Jewish cemeteries (e.g., Altona, Amsterdam, Frankfurt).',
        'archival_lead': 'Indicates Western/Central Ashkenazi gravestone tradition; check Epidat / Steinheim Institute & municipal Jewish burial books.',
        'patterns': [r'פ[״"\']?ט', r'פה\s+טמון', r'\bpo\s+tamun\b'],
    },
    {
        'id': 'heb_tnzbh',
        'category': 'hebrew',
        'symbol_or_abbr': 'תנצב״ה / ת.נ.צ.ב.ה.',
        'transliteration': 'Tehi Nishmato/Nishmatah Tzerurah BiTzror HaChaim',
        'meaning': 'May his/her soul be bound up in the bond of everlasting life (1 Samuel 25:29)',
        'forensic_significance': 'Standard closing blessing at the bottom of Jewish gravestones; marks the end of genealogical text.',
        'archival_lead': 'Text immediately ABOVE תנצב״ה usually contains the Hebrew death date (day of week, lunar day, Hebrew month, 5xxx year).',
        'patterns': [r'תנצב[״"\']?ה', r'ת\.נ\.צ\.ב\.ה', r'\btnzbh\b', r'\bt\.n\.z\.b\.h\.?\b'],
    },
    {
        'id': 'heb_ben',
        'category': 'hebrew',
        'symbol_or_abbr': 'בן / ב״ר',
        'transliteration': 'Ben / Bar (son of)',
        'meaning': 'Son of [father\'s Hebrew given name]',
        'forensic_significance': 'GOLDMINE: Reveals the deceased man\'s Hebrew given name AND his father\'s Hebrew given name (even when English civil records only show an Americanized surname!).',
        'archival_lead': 'Use father\'s Hebrew name to verify European synagogue/civil birth registers, circumcision (Mohel) books, and immigrant manifests.',
        'patterns': [r'(?:^|\s)בן(?:\s|$)', r'ב[״"\']ר', r'\bben\s+[a-z\u0590-\u05ff]+'],
    },
    {
        'id': 'heb_bat',
        'category': 'hebrew',
        'symbol_or_abbr': 'בת',
        'transliteration': 'Bat (daughter of)',
        'meaning': 'Daughter of [father\'s Hebrew given name]',
        'forensic_significance': 'GOLDMINE FOR MAIDEN PATRONYMIC: Names the woman\'s biological father on her married gravestone, cutting straight through married surname changes!',
        'archival_lead': 'Cross-reference father\'s Hebrew given name against marriage Ketubah records and siblings\' headstones in the same family/landsmanshaft plot.',
        'patterns': [r'(?:^|\s)בת(?:\s|$)', r'\bbat\s+[a-z\u0590-\u05ff]+'],
    },
    {
        'id': 'heb_hakohen',
        'category': 'hebrew',
        'symbol_or_abbr': 'הכהן / כ״ץ / ברכת כהנים',
        'transliteration': 'HaKohen / Katz / Cohanic Blessing Hands',
        'meaning': 'Of the Priestly lineage (descendant of Aaron)',
        'forensic_significance': 'Inherited strictly along the Y-DNA patrilineal line! Can disprove false connections if one brother is HaKohen and a putative brother is HaLevi or Israelite.',
        'archival_lead': 'Look for carved spread-finger blessing hands on the stone; verify paternal line in synagogue aliyah/burial ledgers (check surnames Cohen, Katz, Kaplan, Kagan).',
        'patterns': [r'הכהן', r'כ[״"\']?ץ', r'\bhakohen\b', r'\bkohen\b', r'\bcohanic\b', r'blessing\s+hands'],
    },
    {
        'id': 'heb_halevi',
        'category': 'hebrew',
        'symbol_or_abbr': 'הלוי / סג״ל / Pitcher & Basin',
        'transliteration': 'HaLevi / Segal / Levitical Ewer',
        'meaning': 'Of the Levite lineage (assistants to the priests)',
        'forensic_significance': 'Inherited strictly along the patrilineal line! A carved pitcher/ewer pouring water signals Levite status even if the surname is not Levy/Segal.',
        'archival_lead': 'Check Levite status across putative cousins/brothers; helps distinguish unrelated families sharing common surnames like Horowitz or Epstein.',
        'patterns': [r'הלוי', r'סג[״"\']?ל', r'\bhalevi\b', r'\blevite\b', r'pitcher', r'ewer'],
    },
    {
        'id': 'heb_reb',
        'category': 'hebrew',
        'symbol_or_abbr': 'ר׳ / הר״ר',
        'transliteration': 'Reb / HaReb',
        'meaning': 'Respectful honorific ("Mr." / "Master"), NOT necessarily an ordained rabbi!',
        'forensic_significance': 'CLASSIC TRAP: English translators often misread ר׳ ("Reb") as "Rabbi", creating phantom rabbinical ancestors.',
        'archival_lead': 'Check for explicit הרב ("HaRav") or מוהר״ר ("Moreinu HaRav") plus rabbinical ordination/kehilla records before claiming an ancestor was a rabbi.',
        'patterns': [r'(?:^|\s)ר[׳\']', r'הר[״"\']?ר', r'\breb\b'],
    },
    {
        'id': 'heb_harav',
        'category': 'hebrew',
        'symbol_or_abbr': 'הרב / מוהר״ר / אב״ד',
        'transliteration': 'HaRav / Moreinu HaRav / Av Beit Din',
        'meaning': 'Ordained Rabbi / Our Teacher the Rabbi / Head of Rabbinical Court',
        'forensic_significance': 'Genuine rabbinical title (unlike simple ר׳ Reb).',
        'archival_lead': 'Search yeshiva ordination lists, Oholei Shem, JewishGen Rabbinic SIG, and local kehilla minute books.',
        'patterns': [r'הרב', r'מוהר[״"\']?ר', r'אב[״"\']?ד', r'\bharav\b', r'\bav\s+beit\s+din\b'],
    },
    {
        'id': 'heb_zl',
        'category': 'hebrew',
        'symbol_or_abbr': 'ז״ל / זצ״ל',
        'transliteration': 'Zikhrono LiVracha (Z"L) / Zecher Tzaddik LiVracha',
        'meaning': 'Of blessed memory (used after the name of a deceased father or relative)',
        'forensic_significance': 'If ז״ל appears after the FATHER\'S name (e.g., "son of Moshe Z"L"), it proves the father had ALREADY DIED before this person died!',
        'archival_lead': 'Use ז״ל vs. נ״י / שליט״א ("may he live long") on the father\'s name to bound the father\'s death date!',
        'patterns': [r'ז[״"\']?ל', r'זצ[״"\']?ל', r'\bz"l\b', r'\bzichrono\b'],
    },
    {
        'id': 'heb_ah',
        'category': 'hebrew',
        'symbol_or_abbr': 'ע״ה',
        'transliteration': 'Alav HaShalom / Aleha HaShalom (A"H)',
        'meaning': 'Peace be upon him / her',
        'forensic_significance': 'Honorific for deceased person or deceased parent.',
        'archival_lead': 'When attached to a parent\'s name, confirms the parent predeceased the buried individual.',
        'patterns': [r'ע[״"\']?ה', r'\balav\s+hashalom\b', r'\baleha\s+hashalom\b'],
    },
    {
        'id': 'heb_hyd',
        'category': 'hebrew',
        'symbol_or_abbr': 'הי״ד',
        'transliteration': 'Hashem Yikom Damo/Damah (H.Y.D.)',
        'meaning': 'May God avenge his/her blood',
        'forensic_significance': 'CRITICAL FORENSIC MARKER: Indicates murder, pogrom, martyrdom, or Holocaust/Shoah victim! Frequently carved on postwar family monuments as a cenotaph naming relatives killed in Europe.',
        'archival_lead': 'Immediately cross-check Yad Vashem Pages of Testimony, Arolsen Archives, JRI-Poland, and survivor landsmanshaft Yizkor books!',
        'patterns': [r'הי[״"\']?ד', r'\bhashem\s+yikom\b', r'\bh\.?y\.?d\.?\b'],
    },
    {
        'id': 'heb_isha_keshera',
        'category': 'hebrew',
        'symbol_or_abbr': 'אשה כשרה / אשת חיל / מרת',
        'transliteration': 'Ishah Kesherah / Eshet Chayil / Marat',
        'meaning': 'Virtuous woman / Woman of valor / Mrs. (Marat)',
        'forensic_significance': 'Confirms female deceased; מרת (Marat) is the female equivalent of ר׳ ("Mrs." / respected woman).',
        'archival_lead': 'Read immediately after מרת for her Hebrew given name, followed by בת ("daughter of") for her father\'s Hebrew name.',
        'patterns': [r'אשה\s+כשרה', r'אשת\s+חיל', r'מרת', r'\bmart?at\b', r'\beshet\s+chayil\b'],
    },
    {
        'id': 'heb_niftar',
        'category': 'hebrew',
        'symbol_or_abbr': 'נפטר / נפטרה / נלב״ע',
        'transliteration': 'Niftar / Niftarah / Nilba',
        'meaning': 'Departed this life / Went to his/her eternal world',
        'forensic_significance': 'Directly precedes the Hebrew lunar calendar death date (Day, Month, 5xxx Year — note Hebrew days begin at sunset!).',
        'archival_lead': 'Convert the Hebrew date carefully (accounting for after-sunset deaths shifting the civil date by +1 day) via Hebcal before matching death certificates.',
        'patterns': [r'נפטרה?', r'נלב[״"\']?ע', r'\bniftar\b', r'\bniftarah\b'],
    },
    {
        'id': 'heb_yeled',
        'category': 'hebrew',
        'symbol_or_abbr': 'ילד / ילדה / תינוק / עולל',
        'transliteration': 'Yeled / Yaldah / Tinok / Olal',
        'meaning': 'Young boy / young girl / infant / babe',
        'forensic_significance': 'Marks child or infant grave, sometimes buried in dedicated infant rows or at the foot of a grandparent\'s grave.',
        'archival_lead': 'Request the full cemetery row/section map to find unindexed infant siblings nearby.',
        'patterns': [r'ילד[ה]?', r'תינוק', r'עולל'],
    },
    {
        'id': 'heb_shabbat_candles',
        'category': 'hebrew',
        'symbol_or_abbr': 'Broken Candle / Shabbat Candlesticks',
        'transliteration': 'Nerot Shabbat / Broken Candle Motif',
        'meaning': 'Jewish woman\'s grave; broken candle = life/motherhood cut short',
        'forensic_significance': 'Identifies an adult Jewish woman (mitzvah of lighting Shabbat candles) even if Hebrew lettering has eroded.',
        'archival_lead': 'Search cemetery Chevra Kadisha women\'s burial rolls by exact plot coordinates.',
        'patterns': [r'broken\s+candle', r'shabbat\s+candle', r'candlestick'],
    },
    {
        'id': 'heb_star_of_david',
        'category': 'hebrew',
        'symbol_or_abbr': 'מגן דוד / Star of David',
        'transliteration': 'Magen David (Hexagram)',
        'meaning': 'Jewish burial identity marker (common mid-19th century onward)',
        'forensic_significance': 'Distinguishes Jewish burials in non-sectarian/municipal cemeteries; rare on pre-1830 Jewish stones.',
        'archival_lead': 'Check if the surrounding plots belong to a Jewish benevolent society or landsmanshaft section.',
        'patterns': [r'מגן\s+דוד', r'star\s+of\s+david', r'magen\s+david'],
    },
    {
        'id': 'heb_books_torah',
        'category': 'hebrew',
        'symbol_or_abbr': 'Bookshelf / Torah Scroll / Crown (כ״ת)',
        'transliteration': 'Sefarim / Keter Torah',
        'meaning': 'Scholar, scribe (sofer), rabbi, or learned patriarch ("Crown of Torah")',
        'forensic_significance': 'Denotes religious scholarship or community leadership.',
        'archival_lead': 'Check synagogue board/gabai records, Hebrew newspapers (HaMagid, Der Tog, Forverts), and rabbinic directories.',
        'patterns': [r'torah\s+scroll', r'keter\s+torah', r'bookshelf', r'open\s+torah'],
    },
    {
        'id': 'heb_tzedakah',
        'category': 'hebrew',
        'symbol_or_abbr': 'Tzedakah Box / Pushke',
        'transliteration': 'Kupat Tzedakah',
        'meaning': 'Charitable benefactor / alms-collector (gabbai tzedakah)',
        'forensic_significance': 'Shows active membership in a Jewish burial or mutual-aid society.',
        'archival_lead': 'Look for society donation ledgers and landsman society memorial plaques.',
        'patterns': [r'tzedakah', r'pushke', r'charity\s+box'],
    },

    # --- LATIN & HISTORIC ENGLISH / SPANISH EPITAPHS (17 entries) ---
    {
        'id': 'lat_aet',
        'category': 'latin_english',
        'symbol_or_abbr': 'Æt. / Aet. / A.E. / Ætatis',
        'transliteration': 'Aetatis suae',
        'meaning': 'Aged / "of his/her age"',
        'forensic_significance': '1-YEAR TRAP: "Aged 40 years" = 40 completed years; "Aetatis suae 40" ("in the 40th year of his age") classically meant age 39!',
        'archival_lead': 'Cross-check birth year across two possibilities (N and N-1) in parish baptisms.',
        'patterns': [r'æ\s*t\.?', r'\baet\.?\b', r'\ba\.e\.?\b', r'\baetatis\b'],
    },
    {
        'id': 'lat_ob',
        'category': 'latin_english',
        'symbol_or_abbr': 'Ob. / Obiit',
        'transliteration': 'Obiit',
        'meaning': 'Died / departed this life',
        'forensic_significance': 'Separates birth/age clauses from death date on Latin and pre-1850 English/Scottish stones.',
        'archival_lead': 'Check probate/executor records and church burial register within 2-5 days after Ob. date.',
        'patterns': [r'\bob\.?\s*(?:die|\d|\w)', r'\bobiit\b'],
    },
    {
        'id': 'lat_his',
        'category': 'latin_english',
        'symbol_or_abbr': 'H.I.S. / H.S.E. / H.J.',
        'transliteration': 'Hic Iacet Sepultus / Hic Situs Est / Hic Jacet',
        'meaning': 'Here lies buried / Here is laid / Here lies',
        'forensic_significance': 'Standard Latin opening formula (17th-19th century clergy, scholars, Catholic, and Scottish/Irish stones).',
        'archival_lead': 'Read carefully for Latinized forenames (Gulielmus=William, Jacobus=James/Jacob, Joanna=Jane/Joan).',
        'patterns': [r'\bh\.?\s*i\.?\s*s\.?\b', r'\bh\.?\s*s\.?\s*e\.?\b', r'\bh\.?\s*j\.?\b', r'\bhic\s+(?:jacet|iacet|situs)\b'],
    },
    {
        'id': 'eng_relict',
        'category': 'latin_english',
        'symbol_or_abbr': 'Relict of',
        'transliteration': 'Relict of [Husband\'s Name]',
        'meaning': 'Surviving WIDOW of the named husband',
        'forensic_significance': 'CRITICAL DISTINCTION: "Relict of John Smith" proves John Smith died FIRST, and she survived him (or remained his widow at her death).',
        'archival_lead': 'Search probate/estate administration of the husband BEFORE this woman\'s death date — she may appear as administratrix or dower claimant!',
        'patterns': [r'\brelict\s+of\b', r'\brelict\b'],
    },
    {
        'id': 'eng_consort',
        'category': 'latin_english',
        'symbol_or_abbr': 'Consort of',
        'transliteration': 'Consort of [Husband\'s Name]',
        'meaning': 'Wife who died BEFORE her husband (husband was still alive when stone was cut!)',
        'forensic_significance': 'CRITICAL DISTINCTION: Never confuse with Relict! "Consort of John Smith" proves John Smith was STILL LIVING on the day she died!',
        'archival_lead': 'Search for the husband\'s remarriage (often within 1-3 years!) and subsequent censuses/probates after her death date.',
        'patterns': [r'\bconsort\s+of\b', r'\bconsort\b'],
    },
    {
        'id': 'lat_uxor',
        'category': 'latin_english',
        'symbol_or_abbr': 'Ux. / Uxor',
        'transliteration': 'Uxor',
        'meaning': 'Wife of',
        'forensic_significance': 'Identifies marital link on Latin, Scottish, and colonial tombstones.',
        'archival_lead': 'Check marriage banns/bonds under both husband\'s surname and any maiden surname noted on the stone.',
        'patterns': [r'\bux\.?\b', r'\buxor\b'],
    },
    {
        'id': 'eng_inft',
        'category': 'latin_english',
        'symbol_or_abbr': 'Inft. / Inf.',
        'transliteration': 'Infant',
        'meaning': 'Infant (typically under 1 year, often unbaptized or unnamed)',
        'forensic_significance': 'Often signals a stillbirth or neonatal death omitted from federal censuses.',
        'archival_lead': 'Check sexton lot card for parents\' names and state/county birth/stillbirth certificates.',
        'patterns': [r'\binft\.?\b', r'\binfant\s+(?:son|daughter|child)\b'],
    },
    {
        'id': 'spa_parvulo',
        'category': 'latin_english',
        'symbol_or_abbr': 'Párvulo / Párvula',
        'transliteration': 'Parvulo / Parvula',
        'meaning': 'Young baptized child (usually under age 7 in Hispanic/Catholic burial records)',
        'forensic_significance': 'Confirms Hispanic/Latin Catholic infant/child burial; matches "entierro de párvulo" in parish burial registers.',
        'archival_lead': 'Search Catholic parish Libros de Defunciones (often separate Párvulos section!) and Registro Civil.',
        'patterns': [r'p[aá]rvul[oa]s?'],
    },
    {
        'id': 'spa_qepd',
        'category': 'latin_english',
        'symbol_or_abbr': 'Q.E.P.D. / D.E.P.',
        'transliteration': 'Que en paz descanse / Descanse en paz',
        'meaning': 'May he/she rest in peace',
        'forensic_significance': 'Standard Spanish/Latin American closing epitaph.',
        'archival_lead': 'Check for dual maternal+paternal surnames (apellido paterno + materno) and "nació / falleció" dates.',
        'patterns': [r'\bq\.?\s*e\.?\s*p\.?\s*d\.?\b', r'\bd\.?\s*e\.?\s*p\.?\b'],
    },
    {
        'id': 'lat_rip',
        'category': 'latin_english',
        'symbol_or_abbr': 'R.I.P.',
        'transliteration': 'Requiescat in pace',
        'meaning': 'May he/she rest in peace',
        'forensic_significance': 'Strongly associated with Roman Catholic, Anglican, or liturgical Christian burials.',
        'archival_lead': 'Look for Catholic diocesan cemetery burial card and parish Libri Defunctorum.',
        'patterns': [r'\br\.?\s*i\.?\s*p\.?\b', r'\brequiescat\b'],
    },
    {
        'id': 'lat_ihs',
        'category': 'latin_english',
        'symbol_or_abbr': 'I.H.S. / IHS',
        'transliteration': 'Iesus Hominum Salvator (Greek ΙΗΣΟΥΣ Christogram)',
        'meaning': 'Jesus Savior of Mankind (often with a cross rising from the H)',
        'forensic_significance': 'Standard Catholic / High-Church Anglican symbol; helps differentiate Catholic vs. Nonconformist burials in mixed towns.',
        'archival_lead': 'Prioritize local Roman Catholic parish burial registers.',
        'patterns': [r'\bi\.?\s*h\.?\s*s\.?\b'],
    },
    {
        'id': 'eng_sm',
        'category': 'latin_english',
        'symbol_or_abbr': 'S.M. / S.I.S.',
        'transliteration': 'Sacred to the Memory of',
        'meaning': 'Dedicated to the memory of (note: can occasionally be a cenotaph!)',
        'forensic_significance': '"In Memory of" / "Sacred to the Memory of" (especially for mariners or war dead) does NOT always guarantee physical remains are beneath that stone!',
        'archival_lead': 'Verify actual interment in the cemetery sexton burial ledger — stone may be a cenotaph while body was lost at sea or buried elsewhere.',
        'patterns': [r'\bs\.?\s*m\.?\b', r'\bs\.?\s*i\.?\s*s\.?\b', r'sacred\s+to\s+the\s+memory'],
    },
    {
        'id': 'lat_dom',
        'category': 'latin_english',
        'symbol_or_abbr': 'D.O.M.',
        'transliteration': 'Deo Optimo Maximo',
        'meaning': 'To God, the Best and Greatest',
        'forensic_significance': 'Classic Roman Catholic / Italian / Continental European monumental header.',
        'archival_lead': 'Check Italian Ufficio Servizi Cimiteriali or European parish death registers.',
        'patterns': [r'\bd\.?\s*o\.?\s*m\.?\b'],
    },
    {
        'id': 'lat_pp_fc',
        'category': 'latin_english',
        'symbol_or_abbr': 'P.P. / F.C.',
        'transliteration': 'Posuit / Faciendum Curavit',
        'meaning': 'Erected by / Caused this monument to be made',
        'forensic_significance': 'Identifies the surviving relative (son, wife, brother, heir) who paid for the monument!',
        'archival_lead': 'Trace the named erector in estate/probate records and lot ownership cards.',
        'patterns': [r'\bp\.?\s*p\.?\b', r'\bf\.?\s*c\.?\b', r'\bfaciendum\s+curavit\b', r'\bposuit\b'],
    },
    {
        'id': 'lat_natus',
        'category': 'latin_english',
        'symbol_or_abbr': 'Nat. / Natus / Nata',
        'transliteration': 'Natus / Nata',
        'meaning': 'Born (male / female)',
        'forensic_significance': 'Explicitly marks birth date on Latin/European stones.',
        'archival_lead': 'Compare against civil birth/baptism registers (watch for pre-1752 Old Style Julian dates!).',
        'patterns': [r'\bnat\.?\b', r'\bnatus\b', r'\bnata\b'],
    },
    {
        'id': 'lat_sep',
        'category': 'latin_english',
        'symbol_or_abbr': 'Sep. / Sepultus',
        'transliteration': 'Sepultus / Sepulta',
        'meaning': 'Buried / Interred (gives BURIAL date, not necessarily death date!)',
        'forensic_significance': 'TRAP: Burial date may be 2-7 days (or months in frozen winter!) after the death date.',
        'archival_lead': 'Check parish burial register vs. civil death certificate for true death date.',
        'patterns': [r'\bsep\.?\b', r'\bsepultus\b', r'\bsepulta\b'],
    },
    {
        'id': 'lat_fecit',
        'category': 'latin_english',
        'symbol_or_abbr': 'Fecit / Carver\'s Signature',
        'transliteration': 'Fecit ("made it")',
        'meaning': 'Stonecarver\'s signature at bottom corner of monument',
        'forensic_significance': 'Dated stones by the same carver reveal extended kin networks and quarry provenance (e.g., when two families shared the exact same distant carver).',
        'archival_lead': 'Check local newspaper ads and probate estate accounts ("paid [Carver] $18 for gravestones")!',
        'patterns': [r'\bfecit\b'],
    },

    # --- FRATERNAL ORDERS, LINEAGE & MILITARY EMBLEMS (25 entries) ---
    {
        'id': 'frat_gar',
        'category': 'fraternal_military',
        'symbol_or_abbr': 'GAR / G.A.R.',
        'transliteration': 'Grand Army of the Republic (1866-1956)',
        'meaning': 'Union Civil War veteran (honorably discharged Army, Navy, Marine, or Revenue Cutter)',
        'forensic_significance': 'CONFIRMED UNION CIVIL WAR SERVICE: Brass star-and-eagle flag holder or carved G.A.R. post number (e.g., "Post 12").',
        'archival_lead': 'Pull GAR Post Descriptive Book (lists birthplace, enlistment unit, residence, muster dates!), state GAR annual Encampment Death Rolls, NARA Civil War Pension File, and Soldier\'s Home records.',
        'patterns': [r'\bg\.?\s*a\.?\s*r\.?\b', r'grand\s+army\s+of\s+the\s+republic'],
    },
    {
        'id': 'frat_wrc',
        'category': 'fraternal_military',
        'symbol_or_abbr': 'WRC / W.R.C.',
        'transliteration': 'Woman\'s Relief Corps',
        'meaning': 'Official women\'s auxiliary to the Grand Army of the Republic (Union Civil War)',
        'forensic_significance': 'Signals a Union veteran\'s wife, mother, sister, daughter, or loyal Unionist woman.',
        'archival_lead': 'Check local WRC corps membership rosters & state WRC convention obituaries.',
        'patterns': [r'\bw\.?\s*r\.?\s*c\.?\b', r'woman.?s\s+relief\s+corps'],
    },
    {
        'id': 'frat_suvcw',
        'category': 'fraternal_military',
        'symbol_or_abbr': 'SUVCW / S.U.V.',
        'transliteration': 'Sons of Union Veterans of the Civil War',
        'meaning': 'Lineal male descendant of a Union Civil War veteran',
        'forensic_significance': 'Proves direct descent from a Union soldier/sailor.',
        'archival_lead': 'Check SUVCW membership applications & Camp grave-registration records.',
        'patterns': [r'\bs\.?\s*u\.?\s*v\.?(?:c\.?w\.?)?\b', r'sons\s+of\s+union\s+veterans'],
    },
    {
        'id': 'frat_ucv_scv',
        'category': 'fraternal_military',
        'symbol_or_abbr': 'UCV / SCV / C.S.A.',
        'transliteration': 'United Confederate Veterans / Sons of Confederate Veterans',
        'meaning': 'Confederate Civil War veteran (or lineal male descendant)',
        'forensic_significance': 'Confirms Confederate service; UCV Cross of Honor on stone.',
        'archival_lead': 'Pull state Confederate Pension Applications (usually state archives, NOT NARA!), UCV camp rosters, and Confederate Veteran magazine obituaries.',
        'patterns': [r'\bu\.?\s*c\.?\s*v\.?\b', r'\bs\.?\s*c\.?\s*v\.?\b', r'\bc\.?\s*s\.?\s*a\.?\b', r'united\s+confederate\s+veterans'],
    },
    {
        'id': 'frat_udc',
        'category': 'fraternal_military',
        'symbol_or_abbr': 'UDC / U.D.C.',
        'transliteration': 'United Daughters of the Confederacy',
        'meaning': 'Lineal female descendant of a Confederate soldier or civil supporter',
        'forensic_significance': 'Lineage application names ancestors back to the 1860s.',
        'archival_lead': 'Request UDC chapter membership lineage files and Southern Cross of Honor recipient lists.',
        'patterns': [r'\bu\.?\s*d\.?\s*c\.?\b', r'united\s+daughters\s+of\s+the\s+confederacy'],
    },
    {
        'id': 'frat_dar_sar',
        'category': 'fraternal_military',
        'symbol_or_abbr': 'DAR / SAR',
        'transliteration': 'Daughters / Sons of the American Revolution',
        'meaning': 'Proven lineal descendant of an American Revolutionary War patriot',
        'forensic_significance': 'GOLDMINE: Every DAR/SAR marker corresponds to a documented multi-generation lineage paper!',
        'archival_lead': 'Search DAR Genealogical Research System (GRS) ancestor/member index and SAR Patriot Research System.',
        'patterns': [r'\bd\.?\s*a\.?\s*r\.?\b', r'\bs\.?\s*a\.?\s*r\.?\b', r'daughters\s+of\s+the\s+american\s+revolution', r'sons\s+of\s+the\s+american\s+revolution'],
    },
    {
        'id': 'frat_ioof',
        'category': 'fraternal_military',
        'symbol_or_abbr': 'IOOF / FLT / Three Links',
        'transliteration': 'Independent Order of Odd Fellows ("Friendship, Love, Truth")',
        'meaning': 'Odd Fellows fraternal mutual-aid member (3 interlocking chain links)',
        'forensic_significance': 'Odd Fellows lodges maintained burial plots, orphanages, old-age homes, and paid sick/funeral benefits.',
        'archival_lead': 'Contact the state/provincial Grand Lodge of IOOF for surviving lodge minute books, initiation ledgers (which often record birthplace and age!), and cemetery plot deeds.',
        'patterns': [r'\bi\.?\s*o\.?\s*o\.?\s*f\.?\b', r'\bf\.?\s*l\.?\s*t\.?\b', r'odd\s+fellows', r'three\s+links'],
    },
    {
        'id': 'frat_rebekahs',
        'category': 'fraternal_military',
        'symbol_or_abbr': 'Rebekahs / D. of R.',
        'transliteration': 'Daughters of Rebekah (IOOF Auxiliary)',
        'meaning': 'Female Odd Fellows auxiliary member (dove, crescent moon, seven stars)',
        'forensic_significance': 'Usually wife, daughter, or sister of an IOOF Odd Fellow.',
        'archival_lead': 'Check local Rebekah Lodge minute books and nearby IOOF men\'s graves for husband/father.',
        'patterns': [r'\brebekah\b', r'daughters\s+of\s+rebekah'],
    },
    {
        'id': 'frat_wow',
        'category': 'fraternal_military',
        'symbol_or_abbr': 'WOW / W.O.W. / Carved Tree Stump',
        'transliteration': 'Woodmen of the World ("Dum Tacet Clamat" — Though Silent, He Speaks)',
        'meaning': 'Woodmen of the World fraternal life insurance member (1890-1920s iconic carved tree-stump monuments)',
        'forensic_significance': 'MAJOR ARCHIVAL LEAD: WOW provided free or subsidized carved tree-stump headstones as a life-insurance benefit!',
        'archival_lead': 'Query WoodmenLife (Omaha, NE) historical archives / regional camps for life-insurance death claim files, beneficiary names, and Camp rosters!',
        'patterns': [r'\bw\.?\s*o\.?\s*w\.?\b', r'woodmen\s+of\s+the\s+world', r'dum\s+tacet\s+clamat', r'tree\s+stump'],
    },
    {
        'id': 'frat_mwa',
        'category': 'fraternal_military',
        'symbol_or_abbr': 'MWA / M.W.A. / Axe, Maul & Wedge',
        'transliteration': 'Modern Woodmen of America',
        'meaning': 'Modern Woodmen fraternal life-insurance society member',
        'forensic_significance': 'Signals an active life-insurance policy naming spouse/children as beneficiaries.',
        'archival_lead': 'Check Modern Woodmen (Rock Island, IL) heritage records, local Camp rosters, and newspaper death-claim notices.',
        'patterns': [r'\bm\.?\s*w\.?\s*a\.?\b', r'modern\s+woodmen'],
    },
    {
        'id': 'frat_masons',
        'category': 'fraternal_military',
        'symbol_or_abbr': 'F&AM / AF&AM / Square & Compasses (G)',
        'transliteration': 'Free and Accepted Masons / Ancient Free and Accepted Masons',
        'meaning': 'Freemason (Blue Lodge member)',
        'forensic_significance': 'MOST VALUABLE FRATERNAL ARCHIVE: Masonic Grand Lodges keep near-complete card indexes of every member\'s initiation, passing, raising, birth date, occupation, and death/dimit dates!',
        'archival_lead': 'Write to the STATE/NATIONAL Grand Lodge Librarian/Historian (e.g., Grand Lodge of PA, NY, Scotland, Ireland) with lodge name/number and death date!',
        'patterns': [r'\ba?\.?\s*f\.?\s*&\s*a\.?\s*m\.?\b', r'square\s+and\s+compass(?:es)?', r'\bmasonic\b', r'\bfreemason'],
    },
    {
        'id': 'frat_oes',
        'category': 'fraternal_military',
        'symbol_or_abbr': 'OES / O.E.S. / Inverted 5-Point Star (FATAL)',
        'transliteration': 'Order of the Eastern Star (F.A.T.A.L.)',
        'meaning': 'Masonic-affiliated order for wives, daughters, mothers, widows, and sisters of Master Masons',
        'forensic_significance': 'Proves a close male relative (husband, father, brother, or son) was a Master Mason!',
        'archival_lead': 'Check OES Chapter membership rolls AND state Grand Lodge records for her qualifying male Mason.',
        'patterns': [r'\bo\.?\s*e\.?\s*s\.?\b', r'eastern\s+star', r'\bf\.?\s*a\.?\s*t\.?\s*a\.?\s*l\.?\b'],
    },
    {
        'id': 'frat_kofc',
        'category': 'fraternal_military',
        'symbol_or_abbr': 'KofC / K. of C.',
        'transliteration': 'Knights of Columbus',
        'meaning': 'Catholic men\'s fraternal benefit & insurance society',
        'forensic_significance': 'Confirms practicing Roman Catholic man and likely life-insurance policy.',
        'archival_lead': 'Contact the local KofC Council or KofC Supreme Council Archives (New Haven, CT) for membership/insurance beneficiary files.',
        'patterns': [r'\bk\.?\s*of\s*c\.?\b', r'\bkofc\b', r'knights\s+of\s+columbus'],
    },
    {
        'id': 'frat_bpoe',
        'category': 'fraternal_military',
        'symbol_or_abbr': 'BPOE / B.P.O.E. / Elk Clock at 11:00',
        'transliteration': 'Benevolent and Protective Order of Elks',
        'meaning': 'Elks Lodge member (antlers/clock hands at 11 o\'clock — "Eleven O\'Clock Toast")',
        'forensic_significance': 'Lodge maintained dedicated Elks Rest cemetery sections and memorial rolls.',
        'archival_lead': 'Request deceased member card from the local BPOE Lodge Secretary (often records initiation date, occupation, next of kin).',
        'patterns': [r'\bb\.?\s*p\.?\s*o\.?\s*e\.?\b', r'\belks\b', r'eleven\s+o.?clock\s+toast'],
    },
    {
        'id': 'frat_aoh',
        'category': 'fraternal_military',
        'symbol_or_abbr': 'AOH / A.O.H.',
        'transliteration': 'Ancient Order of Hibernians',
        'meaning': 'Irish-Catholic fraternal & mutual-benefit society',
        'forensic_significance': 'Strong marker of 19th/early-20th century Irish immigrant community ties; divisions often tracked Irish county of origin!',
        'archival_lead': 'Search local AOH Division minute books, Irish-American newspapers, and St. Patrick\'s parish records.',
        'patterns': [r'\ba\.?\s*o\.?\s*h\.?\b', r'ancient\s+order\s+of\s+hibernians', r'hibernians'],
    },
    {
        'id': 'frat_vfw',
        'category': 'fraternal_military',
        'symbol_or_abbr': 'VFW / V.F.W.',
        'transliteration': 'Veterans of Foreign Wars',
        'meaning': 'US military veteran who served overseas in a foreign war/expedition',
        'forensic_significance': 'Confirms overseas combat/campaign service (Spanish-American War, WWI, WWII, Korea, etc.).',
        'archival_lead': 'Order Official Military Personnel File (OMPF) / VA Headstone Application (Form 40-1330 / NARA M1845/M2113) and check local VFW Post rosters.',
        'patterns': [r'\bv\.?\s*f\.?\s*w\.?\b', r'veterans\s+of\s+foreign\s+wars'],
    },
    {
        'id': 'frat_american_legion',
        'category': 'fraternal_military',
        'symbol_or_abbr': 'AL / A.L. / American Legion',
        'transliteration': 'The American Legion (founded 1919)',
        'meaning': 'Wartime US military veteran (WWI onward)',
        'forensic_significance': 'Points directly to state American Legion / WPA Veterans Grave Registration Surveys.',
        'archival_lead': 'Check county/state Veterans Grave Registration cards (often digitized on FamilySearch/State Archives) and local Legion Post rosters.',
        'patterns': [r'american\s+legion', r'\ba\.?\s*l\.?\s+post\b'],
    },
    {
        'id': 'frat_osia',
        'category': 'fraternal_military',
        'symbol_or_abbr': 'OSIA / O.S.I.A.',
        'transliteration': 'Order Sons of Italy in America',
        'meaning': 'Italian-American mutual-aid fraternal lodge member',
        'forensic_significance': 'Italian lodges frequently organized by hometown/region and paid death benefits.',
        'archival_lead': 'Check local OSIA Lodge death-benefit ledgers and Immigration History Research Center (IHRC) / State Grand Lodge archives.',
        'patterns': [r'\bo\.?\s*s\.?\s*i\.?\s*a\.?\b', r'sons\s+of\s+italy'],
    },
    {
        'id': 'frat_kofp',
        'category': 'fraternal_military',
        'symbol_or_abbr': 'KofP / FCB / Knights of Pythias',
        'transliteration': 'Knights of Pythias ("Friendship, Charity, Benevolence")',
        'meaning': 'Knights of Pythias fraternal member (shield with FCB & crossed axes/halberds)',
        'forensic_significance': 'Maintained mutual-benefit insurance and cemetery plots.',
        'archival_lead': 'Check state Grand Lodge of Knights of Pythias archives and local lodge records.',
        'patterns': [r'\bk\.?\s*of\s*p\.?\b', r'\bf\.?\s*c\.?\s*b\.?\b', r'knights\s+of\s+pythias'],
    },
    {
        'id': 'frat_foe',
        'category': 'fraternal_military',
        'symbol_or_abbr': 'FOE / F.O.E.',
        'transliteration': 'Fraternal Order of Eagles',
        'meaning': 'Fraternal Order of Eagles member ("Liberty, Truth, Justice, Equality")',
        'forensic_significance': 'Aerie membership records and funeral benefit ledgers.',
        'archival_lead': 'Query local FOE Aerie secretary for historical membership rolls.',
        'patterns': [r'\bf\.?\s*o\.?\s*e\.?\b', r'fraternal\s+order\s+of\s+eagles'],
    },
    {
        'id': 'frat_moose',
        'category': 'fraternal_military',
        'symbol_or_abbr': 'LOOM / L.O.O.M.',
        'transliteration': 'Loyal Order of Moose',
        'meaning': 'Loyal Order of Moose fraternal member',
        'forensic_significance': 'Mooseheart orphanage / Moosehaven retirement home ties if widowed or elderly.',
        'archival_lead': 'Check Mooseheart/Moosehaven historical archives and local Lodge membership logs.',
        'patterns': [r'\bl\.?\s*o\.?\s*o\.?\s*m\.?\b', r'loyal\s+order\s+of\s+moose'],
    },
    {
        'id': 'frat_redmen',
        'category': 'fraternal_military',
        'symbol_or_abbr': 'IORM / T.O.T.E.',
        'transliteration': 'Improved Order of Red Men',
        'meaning': 'American patriotic fraternal benefit society (non-Indigenous! Beware false Native ancestry myths!)',
        'forensic_significance': 'ANTI-MYTH WARNING: T.O.T.E. / Improved Order of Red Men members were almost exclusively non-Indigenous fraternalists — do NOT mistake this emblem for Native American ancestry!',
        'archival_lead': 'Check local Tribe/Council rosters and state Great Council records.',
        'patterns': [r'\bi\.?\s*o\.?\s*r\.?\s*m\.?\b', r'\bt\.?\s*o\.?\s*t\.?\s*e\.?\b', r'improved\s+order\s+of\s+red\s+men'],
    },
    {
        'id': 'frat_grange',
        'category': 'fraternal_military',
        'symbol_or_abbr': 'PofH / Grange',
        'transliteration': 'Patrons of Husbandry (The Grange)',
        'meaning': 'Rural agricultural society member (wheat sheaf, sickle, plow)',
        'forensic_significance': 'Signals farming household active in county Grange.',
        'archival_lead': 'Check county historical society Grange minute books & state Grange memorials.',
        'patterns': [r'\bp\.?\s*of\s*h\.?\b', r'patrons\s+of\s+husbandry', r'\bgrange\b'],
    },
    {
        'id': 'frat_bnai_brith',
        'category': 'fraternal_military',
        'symbol_or_abbr': 'B\'nai B\'rith / Menorah & I.O.B.B.',
        'transliteration': 'Independent Order of B\'nai B\'rith',
        'meaning': 'Jewish fraternal service & mutual-aid lodge member',
        'forensic_significance': 'Older US/European urban Jewish middle-class and German-Jewish mutual aid network.',
        'archival_lead': 'Check B\'nai B\'rith International Archives and American Jewish Archives (Cincinnati).',
        'patterns': [r'b.?nai\s+b.?rith', r'\bi\.?\s*o\.?\s*b\.?\s*b\.?\b'],
    },
    {
        'id': 'frat_arbeter_ring',
        'category': 'fraternal_military',
        'symbol_or_abbr': 'Workmen\'s Circle / Arbeter Ring',
        'transliteration': 'The Workmen\'s Circle (Arbeter Ring)',
        'meaning': 'Yiddish secular Jewish labor & mutual-aid society member',
        'forensic_significance': 'Operated major dedicated cemetery sections in NYC (Mount Carmel, Beth David, Mount Hebron), Philadelphia, Chicago, etc.',
        'archival_lead': 'Check YIVO Institute Workmen\'s Circle Cemetery Dept. cards (which list exact shtetl birthplace, occupation, and spouse!).',
        'patterns': [r'workmen.?s\s+circle', r'arbeter\s+ring', r'ארבעטער\s+רינג'],
    },

    # --- VICTORIAN & MATERIAL HEADSTONE MOTIFS (14 entries) ---
    {
        'id': 'motif_lamb',
        'category': 'victorian_motif',
        'symbol_or_abbr': 'Carved Lamb',
        'transliteration': 'Lamb (Innocence / Child)',
        'meaning': 'Grave of an infant or young child (under ~10 years old)',
        'forensic_significance': 'Even when the inscription is totally weathered away, a carved lamb narrows the burial to a child!',
        'archival_lead': 'Inspect the cemetery lot card for children dying young in that family plot.',
        'patterns': [r'\blamb\b'],
    },
    {
        'id': 'motif_broken_column',
        'category': 'victorian_motif',
        'symbol_or_abbr': 'Broken Column / Broken Pillar',
        'transliteration': 'Broken Column',
        'meaning': 'Life cut short prematurely (typically a young adult or breadwinner in prime of life)',
        'forensic_significance': 'Signals premature or sudden death (accident, epidemic, childbirth, war).',
        'archival_lead': 'Check local newspapers around the death date for accident/inquest/epidemic reports.',
        'patterns': [r'broken\s+(?:column|pillar|shaft)'],
    },
    {
        'id': 'motif_weeping_willow',
        'category': 'victorian_motif',
        'symbol_or_abbr': 'Weeping Willow',
        'transliteration': 'Weeping Willow',
        'meaning': 'Mourning, grief, and earthly sorrow (popular c. 1790-1870)',
        'forensic_significance': 'Stylistic dating anchor (post-1785 Neoclassical transition away from skull/cherub motifs).',
        'archival_lead': 'Dates stone carving style roughly to late 18th to mid-19th century.',
        'patterns': [r'weeping\s+willow', r'\bwillow\b'],
    },
    {
        'id': 'motif_anchor',
        'category': 'victorian_motif',
        'symbol_or_abbr': 'Anchor',
        'transliteration': 'Anchor (Hope / Mariner)',
        'meaning': 'Christian hope/steadfastness (Hebrews 6:19) OR actual occupation as a sailor/ship captain',
        'forensic_significance': 'If combined with a ship, compass, or coastal cemetery, strongly hints at maritime trade.',
        'archival_lead': 'Check crew lists, Seamen\'s Protection Certificates, Lloyd\'s Captains Registers, or Navy pensions.',
        'patterns': [r'\banchor\b'],
    },
    {
        'id': 'motif_clasped_hands',
        'category': 'victorian_motif',
        'symbol_or_abbr': 'Clasped Hands',
        'transliteration': 'Clasped Hands (Farewell / Reunion)',
        'meaning': 'Marital bond or farewell until heaven (check cuff styles: masculine + feminine cuffs = husband & wife; two identical cuffs = fraternal)',
        'forensic_significance': 'Cuff details distinguish a married couple\'s joint monument from an IOOF/fraternal handshake!',
        'archival_lead': 'Verify whether both spouses are buried in the same lot.',
        'patterns': [r'clasped\s+hands', r'shaking\s+hands'],
    },
    {
        'id': 'motif_inverted_torch',
        'category': 'victorian_motif',
        'symbol_or_abbr': 'Inverted Torch',
        'transliteration': 'Extinguished / Inverted Torch',
        'meaning': 'Earthly life extinguished (if burning downward: soul still lives in next world)',
        'forensic_significance': '19th-century Victorian/Neoclassical grief motif.',
        'archival_lead': 'Often appears on family obelisks; inspect all 4 faces of the monument!',
        'patterns': [r'inverted\s+torch', r'extinguished\s+torch'],
    },
    {
        'id': 'motif_draped_urn',
        'category': 'victorian_motif',
        'symbol_or_abbr': 'Draped Urn',
        'transliteration': 'Urn with Veil / Drape',
        'meaning': 'Mortality and the veil separating earthly life from eternity (c. 1790-1860)',
        'forensic_significance': 'Does NOT imply cremation! Almost all 18th/19th-century draped urns mark standard coffin earth burials.',
        'archival_lead': 'Expect standard earth-burial sexton and church records.',
        'patterns': [r'draped\s+urn', r'urn\s+with\s+drape', r'\burn\b'],
    },
    {
        'id': 'motif_wheat_sheaf',
        'category': 'victorian_motif',
        'symbol_or_abbr': 'Sheaf of Wheat',
        'transliteration': 'Sheaf of Wheat',
        'meaning': 'Fullness of life / ripe old age (usually aged 70+ — "gathered into the harvest")',
        'forensic_significance': 'Also occasionally appears on Patrons of Husbandry (Grange) farmer stones.',
        'archival_lead': 'Check probate estate inventory for farm/land deeds.',
        'patterns': [r'sheaf\s+of\s+wheat', r'wheat\s+sheaf'],
    },
    {
        'id': 'motif_pointing_hand',
        'category': 'victorian_motif',
        'symbol_or_abbr': 'Hand Pointing Up / Down',
        'transliteration': 'Index Finger Pointing Upward / Downward',
        'meaning': 'Upward = soul ascended to heaven; Downward = sudden/unexpected call by God',
        'forensic_significance': 'Downward-pointing hand often marks sudden death (stroke, accident, heart failure).',
        'archival_lead': 'Check death certificate cause-of-death or coroner inquest.',
        'patterns': [r'pointing\s+(?:up|down|finger|hand)'],
    },
    {
        'id': 'motif_open_book',
        'category': 'victorian_motif',
        'symbol_or_abbr': 'Open Book / Bible',
        'transliteration': 'Open Bible / Book of Life',
        'meaning': 'Devout faith, clergy, teacher, or Book of Life',
        'forensic_significance': 'Sometimes inscribed with deceased\'s favorite scripture or hymn reference.',
        'archival_lead': 'Check church denominational yearbooks if clergy.',
        'patterns': [r'open\s+(?:book|bible)'],
    },
    {
        'id': 'motif_crossed_swords',
        'category': 'victorian_motif',
        'symbol_or_abbr': 'Crossed Swords / Musket',
        'transliteration': 'Military Arms',
        'meaning': 'Military service or officer rank',
        'forensic_significance': 'Indicates military career or wartime service.',
        'archival_lead': 'Pull military service/pension files matching exact death date.',
        'patterns': [r'crossed\s+swords', r'\bmusket\b'],
    },
    {
        'id': 'motif_deaths_head',
        'category': 'victorian_motif',
        'symbol_or_abbr': 'Winged Death\'s Head / Skull & Crossbones',
        'transliteration': 'Memento Mori (1650-1760)',
        'meaning': '"Remember death" — colonial Puritan, Scottish, and early 18th-c. motif',
        'forensic_significance': 'Strong pre-1770 chronological marker in New England, Scotland, and Ulster.',
        'archival_lead': 'Check colonial probate packets, town vital books, and Scottish Old Parish Registers (OPRs).',
        'patterns': [r'death.?s\s+head', r'skull\s+and\s+crossbones', r'memento\s+mori'],
    },
    {
        'id': 'motif_winged_cherub',
        'category': 'victorian_motif',
        'symbol_or_abbr': 'Winged Cherub / Soul Effigy',
        'transliteration': 'Soul Effigy (c. 1730-1815)',
        'meaning': 'Resurrection & soul ascending (transitional era between death\'s head and willow-and-urn)',
        'forensic_significance': 'Dates monument style roughly to mid-18th through early 19th century.',
        'archival_lead': 'Examine slate/sandstone carving workshop for regional attributions.',
        'patterns': [r'winged\s+cherub', r'soul\s+effigy'],
    },
    {
        'id': 'motif_white_bronze',
        'category': 'victorian_motif',
        'symbol_or_abbr': 'White Bronze / Cast Zinc Monument',
        'transliteration': 'Monumental Bronze Co. Zinc Marker (1874-1914)',
        'meaning': 'Hollow bluish-gray cast-zinc monument (Bridgeport, CT / Western White Bronze)',
        'forensic_significance': 'Extremely crisp surviving lettering (doesn\'t weather like marble!); removable bolted side panels sometimes conceal added plaques.',
        'archival_lead': 'Look for foundry stamp near base and check Monumental Bronze Co. catalogs/records.',
        'patterns': [r'white\s+bronze', r'zinc\s+monument', r'monumental\s+bronze'],
    },
]


def cmd_decode_epitaph(args: argparse.Namespace) -> dict:
    cat_filter = args.category.lower()

    if args.lookup:
        q = strip_accents(args.lookup.strip().lower())
        matches = []
        for entry in EPITAPH_LEXICON:
            if cat_filter != 'all' and entry['category'] != cat_filter:
                continue
            hay = strip_accents(
                ' '.join([
                    entry['id'],
                    entry['symbol_or_abbr'],
                    entry['transliteration'],
                    entry['meaning'],
                    entry['forensic_significance'],
                ]).lower()
            )
            if q in hay or any(re.search(p, args.lookup, re.I) for p in entry['patterns']):
                matches.append({k: v for k, v in entry.items() if k != 'patterns'})
        return {
            'mode': 'lexicon_lookup',
            'query': args.lookup,
            'category_filter': cat_filter,
            'lexicon_size': len(EPITAPH_LEXICON),
            'count': len(matches),
            'matches': matches,
        }

    text = args.text.strip()
    if not text:
        raise ValueError('Provide --text "<inscription>" or --lookup "<term>".')

    detected = []
    for entry in EPITAPH_LEXICON:
        if cat_filter != 'all' and entry['category'] != cat_filter:
            continue
        matched_spans = []
        for pat in entry['patterns']:
            for m in re.finditer(pat, text, re.I):
                span = m.group(0).strip()
                if span and span not in matched_spans:
                    matched_spans.append(span)
        if matched_spans:
            detected.append({
                'id': entry['id'],
                'category': entry['category'],
                'symbol_or_abbr': entry['symbol_or_abbr'],
                'transliteration': entry['transliteration'],
                'meaning': entry['meaning'],
                'matched_in_text': matched_spans,
                'forensic_significance': entry['forensic_significance'],
                'archival_lead': entry['archival_lead'],
            })

    # Extract year/age clues opportunistically
    years_found = re.findall(r'\b(1[5-9]\d{2}|20[0-2]\d)\b', text)
    hebrew_years = re.findall(r'[הת][א-ת]{2,4}[״"\']?[א-ת]', text)
    age_phrase = re.findall(
        r'(?:aged?|æ?t\.?|aet\.?)\s*\d+\s*(?:y(?:rs?|ears?)?)?(?:[,\s]+\d+\s*(?:m(?:os?|onths?)?))?(?:[,\s]+\d+\s*(?:d(?:ays?)?))?',
        text,
        re.I,
    )

    return {
        'mode': 'epitaph_scan',
        'input_text': text,
        'lexicon_size': len(EPITAPH_LEXICON),
        'detected_count': len(detected),
        'detected_markers': detected,
        'extracted_clues': {
            'gregorian_years': sorted(set(years_found)),
            'possible_hebrew_year_chronograms': sorted(set(hebrew_years)),
            'age_phrases_for_tombstone_calc': age_phrase,
        },
        'forensic_reminder': (
            'Carved headstone dates are SECONDARY evidence (often carved days, years, or decades after death). '
            'Always corroborate against sexton lot cards, burial permits, and civil/parish death registers.'
        ),
    }


# =============================================================================
# 6. Beyond-Find-a-Grave Cemetery Escalation Protocol
# =============================================================================
COUNTRY_BURIAL_GUIDES = {
    'US': {
        'primary_archives': [
            'Cemetery Sexton / Superintendent Plot & Lot Ownership Cards (private, municipal, church, or diocesan office)',
            'County/Municipal Burial, Transit & Disinterment Permits (critical when death occurred in another city/state or shipped by rail)',
            'State/County WPA Veterans Grave Registration Surveys (1930s) & VA Form 40-1330 / NARA M1845/M2113 Headstone Applications (1879-1985)',
            'US VA Nationwide Gravesite Locator (DOCUMENTED portal: https://gravelocator.cem.va.gov/ngl/ — JS-session/Dynatrace protected; query in browser)',
        ],
        'traps': [
            'Many 19th-century city/rural cemeteries had NO central stone inventory; Find a Grave photos only capture surviving stones, missing 40-70% of unmarked burials!',
            'Veterans buried in private cemeteries often still have a surviving VA Headstone Application naming unit, enlistment/discharge dates, and next-of-kin applicant.',
        ],
    },
    'UK': {
        'primary_archives': [
            'Local Council Bereavement Services / Municipal Burial Board Registers (1850s+)',
            'Parish Burial Registers (Anglican) & Non-Conformist Registers (TNA RG 4/6/8 — e.g., Bunhill Fields)',
            'DeceasedOnline & Statutory Gazette probate creditor notices (London/Edinburgh Gazette)',
        ],
        'traps': [
            'Common/public ("pauper") graves often hold 6-12 unrelated people with no headstone; ONLY the council burial register reveals who is in the grave.',
            'Exclusive Right of Burial (EROB) deeds name the legal grave owner and subsequent transfers to heirs!',
        ],
    },
    'IRELAND': {
        'primary_archives': [
            'HistoricGraves.com (live CLI `historicgraves` — GPS-tagged community headstone transcriptions)',
            'Glasnevin Trust / Dublin Cemeteries Trust & Belfast City Cemetery (online burial registers)',
            'IGP-Web County Cemetery Transcripts & Local Authority Burial Ground Registers',
        ],
        'traps': [
            'Pre-1900 rural Irish graves often remained unmarked or had stones erected decades later by returning emigrants; check valuation/parish registers and Belfast/Dublin newspaper funeral notices.',
        ],
    },
    'CANADA': {
        'primary_archives': [
            'Municipal Cemetery Services & Diocesan Catholic Burial Registers (Drouin / BAnQ in Quebec)',
            'Ontario Genealogical Society (OGS) & provincial cemetery transcription books (many digitized on Internet Archive)',
            'Commonwealth War Graves Commission (CWGC) & Veterans Affairs Canada Virtual War Memorial',
        ],
        'traps': [
            'Winter deaths in northern provinces were frequently placed in receiving vaults and buried months later in spring — burial date != death date!',
        ],
    },
    'GERMANY': {
        'primary_archives': [
            'Local Friedhofsverwaltung (Cemetery Administration) & Standesamt Sterberegister (1874/1876+)',
            'Volksbund Deutsche Kriegsgräberfürsorge (military graves) & local Ortssippenbücher',
        ],
        'traps': [
            'RUHEFRIST TRAP: German graves are typically leased for 20-30 years (Ruhezeit) and then cleared/reused unless extended! Absence of a modern headstone does NOT mean the person wasn\'t buried there — ask the Friedhofsverwaltung for historical Belegungsbücher (interment books)!',
        ],
    },
    'JEWISH_DIASPORA': {
        'primary_archives': [
            'Chevra Kadisha (Burial Society) Pinkas / Interment Ledgers & Synagogue/Landsmanshaft Plot Maps',
            'JOWBR (JewishGen Online Worldwide Burial Registry — DOCUMENTED portal, login required)',
            'YIVO Workmen\'s Circle Cemetery Cards & Holocaust Memorial / Cenotaph Stones (look for הי״ד)',
        ],
        'traps': [
            'Jewish cemeteries strictly preserve graves permanently, EXCEPT under Nazi destruction or Soviet urban clearance; look for Landsmanshaft (hometown society) section names on cemetery gates/maps — they reveal the ancestral Eastern European shtetl!',
        ],
    },
    'ITALY': {
        'primary_archives': [
            'Comune Ufficio Servizi Cimiteriali / Registro dei Seppellimenti',
            'Stato Civile Atti di Morte (Antenati / FamilySearch)',
        ],
        'traps': [
            'Italian ossuary / *loculi* niche leases expire after 10-30 years unless renewed, moving bones to a communal ossuary; historical cemetery registers preserve the original burial record!',
        ],
    },
}


def cmd_cemetery_escalation(args: argparse.Namespace) -> dict:
    country_key = args.country.strip().upper().replace('-', '_').replace(' ', '_')
    aliases = {
        'USA': 'US', 'UNITED_STATES': 'US',
        'ENGLAND': 'UK', 'SCOTLAND': 'UK', 'WALES': 'UK', 'BRITAIN': 'UK', 'GREAT_BRITAIN': 'UK',
        'IE': 'IRELAND', 'EIRE': 'IRELAND', 'NORTHERN_IRELAND': 'UK',
        'DE': 'GERMANY', 'AUSTRIA': 'GERMANY', 'SWITZERLAND': 'GERMANY',
        'JEWISH': 'JEWISH_DIASPORA', 'ISRAEL': 'JEWISH_DIASPORA', 'ASHKENAZI': 'JEWISH_DIASPORA',
        'CA': 'CANADA', 'IT': 'ITALY',
    }
    norm_country = aliases.get(country_key, country_key)
    country_guide = COUNTRY_BURIAL_GUIDES.get(norm_country, COUNTRY_BURIAL_GUIDES['US'])

    has_stone = args.has_stone.lower()
    target_cem = args.cemetery_name.strip() or '<Target Cemetery Name>'
    target_person = args.deceased_name.strip() or '<Deceased Full Name>'
    target_year = args.death_year or '<Death Year>'

    core_steps = [
        {
            'step': 1,
            'action': 'Call or Write the Cemetery Sexton / Superintendent for LOT & PLOT CARDS (Not Just One Name!)',
            'why_critical': (
                'Find a Grave only reflects visible stones photographed by volunteers. The cemetery office holds the '
                'Plot/Lot Ownership Card and Full Lot Interment List — exposing UNMARKED graves, infants, and '
                'MARRIED SISTERS OR IN-LAWS buried in the exact same family lot under different surnames!'
            ),
            'exact_items_to_request': [
                f'1. Plot/Lot Ownership Card for the lot containing {target_person} (names the original lot purchaser & transfer heirs).',
                '2. Complete Lot Interment List (every single burial in that lot/section, marked OR unmarked).',
                '3. Chronological Burial Register entry (exact interment date, last residence, age, cause of death, funeral director, and next-of-kin payer).',
                '4. Section/Plot Map showing adjacent lots (neighbors/in-laws often bought adjoining lots!).',
            ],
            'ready_to_send_script': (
                f'Hello, I am researching my ancestor {target_person} (buried around {target_year} at {target_cem}). '
                f'Could you please check your historical Lot Ownership Card and the complete Lot Interment List '
                f'for all individuals buried in that plot (including any unmarked graves), as well as the burial '
                f'register entry listing the funeral home/undertaker?'
            ),
        },
        {
            'step': 2,
            'action': 'Pull Funeral Home / Undertaker Ledgers',
            'why_critical': (
                'Undertaker records (often cited on the death certificate and sexton ledger) frequently record '
                'WHO PAID FOR THE FUNERAL, exact parents\' names, church affiliation, casket/pallbearers, '
                'and shipping destinations — often surviving even when early civil death certificates are missing!'
            ),
            'how_to_locate_successor': [
                'Read the undertaker line on the death certificate, sexton register, or newspaper notice.',
                'If the funeral home closed, ask the State/County Funeral Directors Association or local Historical Society who acquired its archival case books.',
            ],
        },
        {
            'step': 3,
            'action': 'Obtain Municipal Burial, Transit & Disinterment Permits',
            'why_critical': (
                'When someone died in a hospital, distant city, or another state/country and was returned home by train/ship, '
                'a Burial-Transit Permit was filed at BOTH the place of death and the receiving cemetery. '
                'Disinterment/Removal Permits reveal later reburials when old urban churchyards were cleared!'
            ),
        },
        {
            'step': 4,
            'action': 'Mine Newspaper Undertaker Notices, Sextons\' Weekly Reports & Fraternal Lodge Tributes',
            'why_critical': (
                'Even when a family did not pay for a narrative obituary, 19th- and early-20th-century newspapers '
                'printed weekly "Sexton\'s Reports / City Mortuary Reports", "Deaths / Funeral Notices" naming the '
                'funeral home and cemetery, and fraternal lodge resolutions (IOOF, GAR, Masons, AOH, WOW).'
            ),
        },
    ]

    if has_stone == 'no':
        core_steps.insert(0, {
            'step': 0,
            'action': 'UNMARKED GRAVE PROTOCOL: Never Assume "No Photo = Not Buried There"',
            'why_critical': (
                '40-70% of 19th-century burials never received a durable carved stone (wood markers rotted, marble '
                'eroded flat, or families could not afford a stone during depressions/epidemics).'
            ),
            'checklist': [
                'Check nearby family plots on the sexton lot card for vacant/unmarked grave spaces.',
                'If indigent/hospital/almshouse burial: ask municipal archives for Potter\'s Field / County Home / City Cemetery numbered-stake ledgers.',
                'Check church Parish Burial Registers (which recorded every Christian burial regardless of headstone).',
                'Check Internet Archive (`archive-cemetery` subcommand) for pre-erosion 1890s-1930s DAR/historical society transcription books!',
            ],
        })

    documented_portals = [
        {
            'name': 'Find a Grave',
            'url': 'https://www.findagrave.com/',
            'status': 'DOCUMENTED (browser/manual only; protected against automated scraping)',
            'evidence_rule': 'Treat user-typed bios WITHOUT a clear stone photo or primary citation as Grade C/D unproven leads — never fact!',
        },
        {
            'name': 'BillionGraves',
            'url': 'https://billiongraves.com/',
            'status': 'DOCUMENTED (browser/manual only; GPS-pinned stone photos)',
            'evidence_rule': 'Strong GPS coordinates on photographed stones; still verify dates against civil/sexton registers.',
        },
        {
            'name': 'US VA Nationwide Gravesite Locator',
            'url': 'https://gravelocator.cem.va.gov/ngl/',
            'status': 'DOCUMENTED (JS-session / Dynatrace protected web app; HTTP probe returns system-busy page to raw clients)',
            'evidence_rule': 'Covers US National Cemeteries, state veterans cemeteries, and VA-furnished markers in private cemeteries.',
        },
        {
            'name': 'JOWBR (JewishGen Online Worldwide Burial Registry)',
            'url': 'https://www.jewishgen.org/databases/cemetery/',
            'status': 'DOCUMENTED (free account login required)',
            'evidence_rule': 'Premier global Jewish cemetery index combining headstone photos with Chevra Kadisha burial logs.',
        },
        {
            'name': 'Interment.net',
            'url': 'https://www.interment.net/',
            'status': 'DOCUMENTED (browser/manual transcription index)',
            'evidence_rule': 'Valuable volunteer cemetery transcriptions worldwide; cross-check original sexton ledgers for omissions.',
        },
    ]

    return {
        'protocol': 'Beyond-Find-a-Grave Cemetery & Burial Escalation Protocol',
        'inputs': {
            'country': norm_country,
            'has_stone': has_stone,
            'cemetery_name': target_cem,
            'deceased_name': target_person,
            'death_year': target_year,
        },
        'escalation_steps': core_steps,
        'country_specific_guidance': country_guide,
        'documented_portals': documented_portals,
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
        description='Cemetery, Headstone & Burial Forensics CLI'
    )
    sub = parser.add_subparsers(dest='command', required=True)

    # 1. historicgraves
    p_hg = sub.add_parser(
        'historicgraves',
        help='Search live HistoricGraves.com Irish headstone surveys & full monument inscriptions',
    )
    p_hg.add_argument('--query', default='', help='Search term (surname, townland, or graveyard)')
    p_hg.add_argument('--grave-url', default='', help='Direct HistoricGraves /grave URL to parse in full')
    p_hg.add_argument('--page', type=int, default=0, help='Search result page index (0-based)')
    p_hg.add_argument('--limit', type=int, default=15, help='Max results (1-50, default 15)')
    p_hg.add_argument('--fetch-details', action='store_true', help='Fetch full epitaph & GPS from /grave pages')
    p_hg.add_argument('--max-details', type=int, default=3, help='Max /grave pages to fetch when --fetch-details is set')
    p_hg.add_argument('--output', required=True, help='Output UTF-8 JSON file path')

    # 2. wikidata-cemetery
    p_wd = sub.add_parser(
        'wikidata-cemetery',
        help='Query live Wikidata MediaWiki API for cemeteries (P625/P2025/P856) or burials (P119/P535/P4359)',
    )
    p_wd.add_argument('--query', required=True, help='Cemetery or person name (e.g., "Green-Wood Cemetery", "Leonard Bernstein")')
    p_wd.add_argument('--mode', default='auto', choices=['auto', 'cemetery', 'person'], help='Filter entity type')
    p_wd.add_argument('--limit', type=int, default=10, help='Max search candidates (1-25, default 10)')
    p_wd.add_argument('--output', required=True, help='Output UTF-8 JSON file path')

    # 3. archive-cemetery
    p_ia = sub.add_parser(
        'archive-cemetery',
        help='Search Internet Archive for digitized cemetery transcriptions, epitaphs, sexton & burial permits',
    )
    p_ia.add_argument('--place', default='', help='City, county, or parish (e.g., Boston, Fermanagh)')
    p_ia.add_argument('--surname', default='', help='Optional surname or family name')
    p_ia.add_argument('--query', default='', help='Optional additional Solr terms')
    p_ia.add_argument('--year-start', type=int, default=None, help='Optional publication/record start year')
    p_ia.add_argument('--year-end', type=int, default=None, help='Optional publication/record end year')
    p_ia.add_argument('--limit', type=int, default=15, help='Max volumes (1-50, default 15)')
    p_ia.add_argument('--output', required=True, help='Output UTF-8 JSON file path')

    # 4. tombstone-calc
    p_tc = sub.add_parser(
        'tombstone-calc',
        help='Calculate birth date via Exact Calendar subtraction AND the 19th-century 8870 Formula',
    )
    p_tc.add_argument('--death-date', required=True, help='Death date YYYY-MM-DD (e.g., 1888-04-01)')
    p_tc.add_argument('--years', type=int, default=0, help='Age years on stone')
    p_tc.add_argument('--months', type=int, default=0, help='Age months on stone')
    p_tc.add_argument('--days', type=int, default=0, help='Age days on stone')
    p_tc.add_argument('--output', required=True, help='Output UTF-8 JSON file path')

    # 5. decode-epitaph
    p_de = sub.add_parser(
        'decode-epitaph',
        help='Decode Hebrew, Latin/English, fraternal/military acronyms & Victorian headstone motifs',
    )
    grp_de = p_de.add_mutually_exclusive_group(required=True)
    grp_de.add_argument('--text', help='Full or partial epitaph text / symbols to scan')
    grp_de.add_argument('--lookup', help='Search term or acronym in the 75-entry forensic lexicon')
    p_de.add_argument(
        '--category',
        default='all',
        choices=['all', 'hebrew', 'latin_english', 'fraternal_military', 'victorian_motif'],
        help='Optional category filter',
    )
    p_de.add_argument('--output', required=True, help='Output UTF-8 JSON file path')

    # 6. cemetery-escalation
    p_ce = sub.add_parser(
        'cemetery-escalation',
        help='Emit Beyond-Find-a-Grave Escalation Protocol (sexton lot cards, funeral ledgers, permits)',
    )
    p_ce.add_argument('--country', default='US', help='Country/tradition (US, UK, Ireland, Canada, Germany, Italy, Jewish_Diaspora)')
    p_ce.add_argument('--has-stone', default='unknown', choices=['yes', 'no', 'unknown'], help='Whether a physical headstone is known to exist')
    p_ce.add_argument('--cemetery-name', default='', help='Optional cemetery name to pre-fill sexton script')
    p_ce.add_argument('--deceased-name', default='', help='Optional deceased ancestor name')
    p_ce.add_argument('--death-year', type=int, default=None, help='Optional approximate death year')
    p_ce.add_argument('--output', required=True, help='Output UTF-8 JSON file path')

    return parser


def main() -> None:
    parser = build_parser()
    args = parser.parse_args()
    try:
        if args.command == 'historicgraves':
            data = cmd_historicgraves(args)
        elif args.command == 'wikidata-cemetery':
            data = cmd_wikidata_cemetery(args)
        elif args.command == 'archive-cemetery':
            data = cmd_archive_cemetery(args)
        elif args.command == 'tombstone-calc':
            data = cmd_tombstone_calc(args)
        elif args.command == 'decode-epitaph':
            data = cmd_decode_epitaph(args)
        elif args.command == 'cemetery-escalation':
            data = cmd_cemetery_escalation(args)
        else:
            sys.exit(1)
        write_output(data, args.output)
    except Exception as exc:
        print(f'Error: {exc}', file=sys.stderr)
        sys.exit(1)


if __name__ == '__main__':
    main()
