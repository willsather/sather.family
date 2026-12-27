#!/usr/bin/env python3
# Copyright 2026 Jacob Cuthbertson (@ItsCuthulhu)
# Licensed under the Apache License, Version 2.0 (see LICENSE and NOTICE).
#
# /// script
# requires-python = ">=3.10"
# dependencies = []
# ///
"""Stdlib-only CLI for Colonial American & US State/Territorial Genealogy Records.

Live verified HTTP 200 API subcommands:
  nara-colonial-states  Search US National Archives Catalog (/proxy/v3/records/search)
                        scoped to Revolutionary War, 1798 Direct Tax, Territorial Papers,
                        bounty-land warrants, Freedmen's Bureau, Indian & federal census records.
  ia-us-local           Search Internet Archive (archive.org/advancedsearch.php) scoped to
                        US state & county histories, Pennsylvania Archives, NEHGR,
                        Massachusetts Tan Books, Virginia order books, colonial deeds,
                        and 1890 census substitutes.

Deterministic archival & phonetic subcommands:
  state-vital-and-census  Complete 50-state + DC reference engine covering statewide birth/
                          marriage/death registration start years & full-compliance decades,
                          state & territorial censuses, 1890 population/veteran schedule
                          survival, State-Land vs Federal-Land (PLSS) divide, and
                          pre-registration substitute stacks.
  soundex-and-miracode    Exact NARA American Soundex, 1910 Census Miracode (with 21-state
                          index coverage), NYSIIS, and multi-branch Daitch-Mokotoff Soundex.

Stdlib-only, cross-process fcntl 1 req/s rate limit (/tmp/us_colonial_states_ratelimit.lock),
UTF-8 JSON output via --output.
"""

from __future__ import annotations

import argparse
import fcntl
import html as html_lib
import json
import re
import sys
import time
import unicodedata
from urllib import error as urllib_error
from urllib import parse as urllib_parse
from urllib import request as urllib_request

LOCK_FILE = '/tmp/us_colonial_states_ratelimit.lock'
MIN_INTERVAL = 1.0
USER_AGENT = (
    'ColonialAmericanUSStateRecordsCLI/1.0 '
    '(https://github.com/ItIsCuthNotCup/genealogy-agent-skills; genealogy-research)'
)


# ---------------------------------------------------------------------------
# Polite cross-process rate-limited HTTP client (1 req/s)
# ---------------------------------------------------------------------------

def rate_limited_get(
    url: str,
    headers: dict[str, str] | None = None,
    timeout: int = 25,
    retries: int = 3,
) -> tuple[str, dict[str, str]]:
    """Perform HTTP GET with cross-process fcntl 1 req/s rate limit and exponential backoff."""
    req_headers = {'User-Agent': USER_AGENT}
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
                resp_headers = {k.lower(): v for k, v in resp.headers.items()}
                body = resp.read().decode('utf-8', errors='replace')
                return body, resp_headers
        except urllib_error.HTTPError as e:
            if e.code in (429, 500, 502, 503, 504) and attempt < retries - 1:
                time.sleep(2 ** attempt)
                continue
            err_body = ''
            try:
                err_body = e.read().decode('utf-8', errors='replace')[:800]
            except OSError:
                err_body = str(e.reason)
            raise RuntimeError(f'HTTP {e.code} for {url}: {err_body}') from e
        except urllib_error.URLError as e:
            if attempt == retries - 1:
                raise RuntimeError(f'Connection error for {url}: {e}') from e
            time.sleep(2 ** attempt)
    raise RuntimeError(f'Exhausted retries for {url}')


def rate_limited_get_json(
    url: str,
    headers: dict[str, str] | None = None,
    timeout: int = 25,
) -> dict:
    """Fetch JSON over HTTP GET, rejecting any HTML SPA shell fallback."""
    hdrs = {'Accept': 'application/json'}
    if headers:
        hdrs.update(headers)
    text, resp_headers = rate_limited_get(url, headers=hdrs, timeout=timeout)
    ctype = resp_headers.get('content-type', '').lower()
    stripped = text.lstrip()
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


# ---------------------------------------------------------------------------
# 1. Live HTTP 200 API: NARA Catalog (/proxy/v3/records/search)
# ---------------------------------------------------------------------------

NARA_SCOPE_PRESETS: dict[str, dict[str, str]] = {
    'all': {
        'label': 'General Colonial, Early US & State-Related Federal Holdings',
        'query_suffix': '',
        'default_rg': '',
    },
    'rev-war': {
        'label': 'Revolutionary War Pensions, Compiled Service Records & Continental Congress',
        'query_suffix': '"Revolutionary War"',
        'default_rg': '15',
    },
    'direct-tax-1798': {
        'label': '1798 U.S. Direct Tax ("Window Tax") Assessment Lists',
        'query_suffix': '"Direct Tax" 1798',
        'default_rg': '',
    },
    'territorial': {
        'label': 'Territorial Papers of the United States & Early Federal Governance',
        'query_suffix': 'Territorial',
        'default_rg': '59',
    },
    'bounty-land': {
        'label': 'Federal Bounty-Land Warrants & General Land Office (RG 15 / RG 49)',
        'query_suffix': '"Bounty Land"',
        'default_rg': '',
    },
    'freedmen': {
        'label': "Freedmen's Bureau & Freedman's Bank Records (RG 105)",
        'query_suffix': 'Freedmen',
        'default_rg': '105',
    },
    'indian': {
        'label': 'Bureau of Indian Affairs Rolls, Treaties & Census Records (RG 75)',
        'query_suffix': '',
        'default_rg': '75',
    },
    'census': {
        'label': 'Federal Decennial, Non-Population, Indian & 1890 Surviving Census Schedules (RG 29)',
        'query_suffix': '',
        'default_rg': '29',
    },
}


def cmd_nara_colonial_states(args: argparse.Namespace) -> dict:
    """Query NARA National Archives Catalog /proxy/v3/records/search JSON API."""
    scope = (args.scope or 'all').strip().lower()
    if scope not in NARA_SCOPE_PRESETS:
        raise ValueError(
            f'Invalid --scope {args.scope!r}; choose from {", ".join(NARA_SCOPE_PRESETS)}'
        )
    preset = NARA_SCOPE_PRESETS[scope]

    params: dict[str, str] = {
        'limit': str(min(max(args.limit, 1), 100)),
        'page': str(max(args.page, 1)),
    }
    raw_query = (args.query or '').strip()
    if args.naid:
        params['naId_is'] = str(args.naid).strip()
    elif raw_query:
        suffix = preset['query_suffix']
        if suffix and suffix.strip('"').lower() not in raw_query.lower():
            params['q'] = f'{raw_query} {suffix}'
        else:
            params['q'] = raw_query
    else:
        raise ValueError('Provide --query (or --naid) for nara-colonial-states')

    rg = (args.record_group or preset['default_rg']).strip()
    if rg:
        params['recordGroupNumber'] = rg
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
        naid = rec.get('naId')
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
            'naId': naid,
            'catalog_url': f'https://catalog.archives.gov/id/{naid}' if naid else None,
            'title': rec.get('title'),
            'level_of_description': rec.get('levelOfDescription'),
            'scope_note': strip_html(rec.get('scopeAndContentNote'))[:600],
            'ancestors': ancestors,
            'microform_publications': microforms,
            'digital_objects_count': len(dig_objs),
            'sample_digital_objects': sample_objects,
        })

    return {
        'source': 'US National Archives Catalog (/proxy/v3/records/search)',
        'status': 'VERIFIED_LIVE_HTTP_200',
        'scope': scope,
        'scope_description': preset['label'],
        'record_group_filter': rg or None,
        'query_url': url,
        'query': params.get('q'),
        'naid': args.naid,
        'total_found': total_val,
        'page': args.page,
        'returned': len(records),
        'records': records,
    }


# ---------------------------------------------------------------------------
# 2. Live HTTP 200 API: Internet Archive US State & Colonial Local Histories
# ---------------------------------------------------------------------------

IA_KIND_CLAUSES: dict[str, str] = {
    'all': (
        '(genealogy OR history OR archives OR "vital records" OR "order book" '
        'OR "county" OR "colonial" OR "deeds" OR "probate" OR "tax" '
        'OR "register" OR "census" OR "parish" OR "tan books")'
    ),
    'histories': '(history OR county OR township OR colonial OR pioneer OR annals)',
    'vital-tan-books': '("vital records" OR "to the year 1850" OR "births, marriages" OR parish OR "church records")',
    'archives-journals': '("Pennsylvania Archives" OR "New England Historical and Genealogical Register" OR "Genealogical" OR "Historical Society")',
    'deeds-order-books': '("order book" OR "deed book" OR "will book" OR probate OR "land grants" OR orphans)',
    'census-tax': '(census OR "tax list" OR "tithables" OR "1890" OR "direct tax" OR directory OR veterans)',
}


def cmd_ia_us_local(args: argparse.Namespace) -> dict:
    """Query Internet Archive advancedsearch.php for US state, colonial, and local volumes."""
    q = args.query.strip()
    kind = (args.kind or 'all').strip().lower()
    if kind not in IA_KIND_CLAUSES:
        raise ValueError(f'Invalid --kind {args.kind!r}; choose from {", ".join(IA_KIND_CLAUSES)}')

    state_filter_name: str | None = None
    if args.state:
        st_rec = _resolve_state(args.state)
        state_filter_name = st_rec['name']

    if args.raw:
        expr = f'({q}) AND mediatype:texts'
    else:
        parts = [f'({q})']
        if state_filter_name:
            parts.append(f'("{state_filter_name}")')
        parts.append(IA_KIND_CLAUSES[kind])
        parts.append('mediatype:texts')
        parts.append('NOT collection:newspapers')
        expr = ' AND '.join(parts)

    params_list = [
        ('q', expr),
        ('fl[]', 'identifier'),
        ('fl[]', 'title'),
        ('fl[]', 'creator'),
        ('fl[]', 'year'),
        ('fl[]', 'subject'),
        ('fl[]', 'collection'),
        ('rows', str(min(max(args.limit, 1), 100))),
        ('output', 'json'),
    ]
    url = 'https://archive.org/advancedsearch.php?' + urllib_parse.urlencode(params_list)
    raw = rate_limited_get_json(url, timeout=25)
    resp = raw.get('response', {})

    items = []
    for d in (resp.get('docs') or [])[: args.limit]:
        ident = d.get('identifier')
        items.append({
            'identifier': ident,
            'title': d.get('title'),
            'creator': d.get('creator'),
            'year': d.get('year'),
            'subject': d.get('subject'),
            'url': f'https://archive.org/details/{ident}' if ident else None,
        })

    return {
        'source': 'Internet Archive Advanced Search (US State, Colonial & Local Histories)',
        'status': 'VERIFIED_LIVE_HTTP_200',
        'kind': kind,
        'state_filter': state_filter_name,
        'query_url': url,
        'query': expr,
        'total_found': resp.get('numFound', len(items)),
        'returned': len(items),
        'records': items,
    }


# ---------------------------------------------------------------------------
# 3. Deterministic 50-State + DC Vital, State Census & 1890 Recovery Engine
# ---------------------------------------------------------------------------

def _mk_state(
    code: str,
    name: str,
    region: str,
    land_system: str,
    birth_start: int,
    marriage_start: int,
    death_start: int,
    compliance: str,
    city_exceptions: str,
    statutory_notes: str,
    state_censuses: list[int],
    state_census_notes: str,
    fed_1890_pop: str | None,
    fed_1890_vets: str,
    subs_1890: list[str],
    playbook: list[str],
    gap_years: tuple[int, int, str] | None = None,
) -> dict:
    return {
        'code': code,
        'name': name,
        'region': region,
        'land_system': land_system,
        'vital_registration': {
            'birth_start_year': birth_start,
            'marriage_start_year': marriage_start,
            'death_start_year': death_start,
            'full_compliance_note': compliance,
            'major_city_exceptions': city_exceptions,
            'statutory_notes': statutory_notes,
            'gap_window': (
                {
                    'start_year': gap_years[0],
                    'end_year': gap_years[1],
                    'reason': gap_years[2],
                }
                if gap_years
                else None
            ),
        },
        'state_and_territorial_censuses': {
            'years': state_censuses,
            'notes': state_census_notes,
        },
        'census_1890_recovery': {
            'surviving_1890_federal_population_fragments': fed_1890_pop,
            'surviving_1890_veterans_schedule_m123': fed_1890_vets,
            'recommended_1890_substitutes': subs_1890,
        },
        'colonial_and_state_playbook': playbook,
    }


STATE_DB: list[dict] = [
    _mk_state(
        'AL', 'Alabama', 'South', 'Federal-Land (PLSS)',
        1908, 1936, 1908, 'Full vital compliance reached ~1925–1927 (births/deaths).',
        'Mobile (births/deaths from 1871), Birmingham (1890s+), Montgomery (1880s+); county marriage books begin at county formation (1803+).',
        'County Probate Judges kept marriage licenses/bonds from formation (statewide index begins Aug 1936). County health officers recorded scattered births/deaths 1881–1907.',
        [1820, 1821, 1823, 1838, 1840, 1844, 1850, 1855, 1866, 1907],
        '1866 Alabama State Census includes Black population by household; 1907 Confederate Veterans Census.',
        'Perry County (Beat 11, Marion) — surviving 1890 federal population fragment.',
        'DESTROYED (1921 Commerce Building fire; A-Kansas lost).',
        ['1890 Perry County surviving fragment (if applicable)', 'City directories (Birmingham, Mobile, Montgomery)', 'County tax assessment books & voter polls', '1880 & 1900 federal censuses + 1907 AL Confederate census'],
        ['BLM GLO Federal Land Patents & Tract Books (AL entered PLSS via St. Stephens & Huntsville meridians)', 'County Probate Court loose estate packets & marriage books (ADAH Montgomery)', 'State Confederate Pension Applications (ADAH)', '1865–1866 IRS Assessment Lists (NARA M754) & Freedmen\'s Bureau AL records (RG 105)'],
    ),
    _mk_state(
        'AK', 'Alaska', 'West', 'Federal-Land (PLSS)',
        1913, 1913, 1913, 'Territorial registration began 1913; full rural compliance ~1940s–1950s.',
        'Juneau, Nome, Sitka, Ketchikan municipal & US Commissioner records pre-1913.',
        'Before 1913, check US Commissioner court records (probate/marriages) and Russian Orthodox Church metrical books (1816–1936, Library of Congress/NARA).',
        [],
        'No territorial/state census outside federal enumerations (1870/1880/1890/1900+); 1890 statistical & special Sitka/town lists.',
        None,
        'DESTROYED (1921 fire; A-Kansas lost).',
        ['1890 Alaska census published statistical report & Alaska Gazetteer/directories', 'Russian Orthodox Church metrical registers', 'US Customs & mining claim district records'],
        ['Russian-American Company records (NARA M11) & Alaska Russian Church Archives', 'BLM Alaska PLSS / Native Allotment / Homestead files', 'BIA Alaska Indian & School records (RG 75)'],
    ),
    _mk_state(
        'AZ', 'Arizona', 'West', 'Federal-Land (PLSS) + Spanish/Mexican Private Land Claims',
        1909, 1995, 1909, 'Territorial registration began Jul 1909; full compliance ~1926 (marriages remain county Clerk of Superior Court until late index).',
        'Tucson, Phoenix, Prescott county recorder/health logs (1887–1908); county marriages begin 1864+.',
        'AZ DHS maintains births/deaths from Jul 1909 (earlier 1855–1908 delayed/county files exist). Marriages remain held at County Clerk of Superior Court.',
        [1864, 1866, 1867, 1869, 1872, 1874, 1876, 1880, 1882],
        'Rich territorial censuses (esp. 1864 Special Census & 1866–1882 Territorial Censuses at AZ State Library/Archives).',
        None,
        'DESTROYED (1921 fire; A-Kansas lost).',
        ['1890 Great Register of Voters (by county!)', 'Territorial tax assessment rolls & mining claims', 'Arizona Catholic diocesan registers (Tucson/Santa Fe)'],
        ['County Great Registers of Voters (often list exact age, birthplace & naturalization date!)', 'Spanish/Mexican Private Land Claims (Surveyor General)', 'BIA Reservation & Indian Census Rolls (Navajo, Apache, Hopi, Pima — NARA M595)'],
    ),
    _mk_state(
        'AR', 'Arkansas', 'South', 'Federal-Land (PLSS)',
        1914, 1917, 1914, 'Statewide births/deaths began Feb 1914; full compliance ~1927 (births) / 1923 (deaths).',
        'Little Rock (deaths 1881, births 1881) & Fort Smith (deaths 1881); county marriages from county formation.',
        'County Clerks recorded marriages from county creation (1808+); statewide marriage index begins 1917.',
        [1823, 1829, 1854, 1865, 1911],
        '1823/1829 Arkansas Sheriff Censuses (fragments) & 1911 Arkansas Census of Confederate Veterans.',
        None,
        'DESTROYED (1921 fire; A-Kansas lost).',
        ['1890 Personal Property & Real Estate Tax Books (Arkansas State Archives — nearly complete by county!)', '1890 Arkansas City Directories & Gazetteers', '1911 AR Confederate Veterans Census'],
        ['County Tax Assessment Books (survive even for burned counties via State Auditor copies)', 'BLM GLO PLSS Land Patents & Arkansas Donation Land Deeds', 'Western District of Arkansas (Fort Smith) US Court records (NARA Fort Worth)'],
    ),
    _mk_state(
        'CA', 'California', 'West', 'Federal-Land (PLSS) + Spanish/Mexican Ranchos',
        1905, 1905, 1905, 'Statewide vital registration began Jul 1905; near-immediate compliance for deaths (~1906), ~1920 for rural births.',
        'San Francisco (pre-1906 largely burned in 1906 Earthquake/Fire!), Los Angeles (1880s+), Sacramento (1850s+), Oakland/Alameda (1870s+).',
        'County Recorders kept births/marriages/deaths 1858–1905 (some 1850+). 1906 SF Fire destroyed most SF vital & court records — use McEnerney quiet-title suits & Catholic Archdiocese registers!',
        [1852],
        '1852 California State Census is a GOLDMINE: lists every Gold Rush resident, age, birthplace, AND previous state/country of residence!',
        None,
        'DESTROYED (1921 fire; A-Kansas lost).',
        ['1890 Great Register of Voters (nearly complete statewide — gives age, occupation, nativity & naturalization court/date!)', '1890 San Francisco/LA/Oakland City Directories', 'County tax assessment rolls'],
        ['1866–1908 California Great Registers of Voters', 'Spanish/Mexican Rancho Land Grants (Hoffman / US District Court Private Land Claims)', 'San Francisco 1906 Earthquake Reconstruction (McEnerney Actions, Archdiocese sacramental books, NARA Chinese Exclusion RG 85)'],
    ),
    _mk_state(
        'CO', 'Colorado', 'West', 'Federal-Land (PLSS) + Mexican Land Grants (South)',
        1907, 1881, 1907, 'Statewide births/deaths began 1907 (full compliance ~1928 births / 1910 deaths); county marriages from ~1881.',
        'Denver (deaths 1880+, births 1884+), Pueblo, Colorado Springs.',
        'Counties began keeping vital registers sporadically in 1876–1906; statewide index starts 1907.',
        [1885],
        '1885 Colorado State Census (taken under federal 1879 Act — complete federal-style household schedule!).',
        None,
        'DESTROYED (1921 fire; A-Kansas lost).',
        ['1885 Colorado State Census (only 5 years before 1890!)', '1890 Denver/Leadville/Pueblo City Directories', 'County tax rolls & mining claim books'],
        ['BLM GLO PLSS Homestead & Mineral Patents', 'County mining district records & Colorado State Archives territorial probate/court indexes', 'Railroad employment & hospital association records'],
    ),
    _mk_state(
        'CT', 'Connecticut', 'New England', 'State-Land',
        1897, 1897, 1897, 'Town clerks recorded vitals from ~1639+; statewide registration copies began Jul 1897 (nearly complete by 1852 town-law reform!).',
        'Town vital records (Barbour Collection abstracts pre-1850; original town clerk books 1639–present).',
        'CRITICAL: CT records are held at the TOWN level (169 towns), NOT county! 1852 statute mandated uniform town vital books.',
        [1756, 1774, 1782, 1917],
        'Colonial censuses (1756, 1774, 1782) and 1917 Connecticut Military Census (ages 16+ males + nurses).',
        None,
        'DESTROYED (1921 fire; A-Kansas lost).',
        ['1890 City/Town Directories (Hartford, New Haven, Bridgeport, Waterbury)', 'Town Grand Lists (property tax) & voter admission rolls', 'Hale Collection of CT Cemetery Inscriptions & Newspaper Notices (CSL)'],
        ['Barbour Collection (CT Town Vitals to ~1850) & Hale Collection (CT State Library)', 'CT Probate Districts (district-based, NOT county-based — loose probate packets digitized!)', 'Town Land Records (deeds kept by Town Clerk since 1639!) & CT Western Reserve (OH) papers'],
    ),
    _mk_state(
        'DE', 'Delaware', 'Mid-Atlantic', 'State-Land',
        1881, 1847, 1881, 'Statewide births/deaths began 1881 (brief 1861–1863 law); full compliance ~1913–1921; marriages 1847+ (county bonds from 1744).',
        'Wilmington (births/deaths 1881+, some 1861–1863).',
        'Delaware Public Archives holds early Quaker/Anglican/Presbyterian transcripts and marriage bonds from 1744; 1861–1863 vital registration lapsed during Civil War.',
        [1782],
        '1782 Reconstructed Delaware State Census (from assessment lists; 1790 federal census was lost and reconstructed from 1790 tax lists!).',
        None,
        'DESTROYED (1921 fire; A-Kansas lost).',
        ['1890 Wilmington City Directory & Delaware tax assessment lists', 'Delaware Public Archives vital card index (Tatnall Tombstone Collection)', 'New Castle / Kent / Sussex Orphans\' Court dockets'],
        ['Delaware Public Archives (Dover) — Marriage Reference Index & Orphans\' Court division plats', '1790 Reconstructed Census (from tax lists)', 'Duke of York Patents & Penn Proprietary Land Warrants (DE/PA border overlap pre-1776!)'],
    ),
    _mk_state(
        'DC', 'District of Columbia', 'Mid-Atlantic', 'State-Land (ceded by MD & VA)',
        1874, 1811, 1855, 'Deaths began 1855 (Civil War gap 1862–1865); births & marriage certificates 1874 (marriages from 1811 in Clerk of Court).',
        'Washington & Georgetown city vital registers (1855+ deaths; 1811+ marriage licenses).',
        'Before 1800, DC residents appear in Prince George\'s/Montgomery Co., MD or Fairfax/Alexandria Co., VA records (Alexandria was retroceded to VA in 1846!).',
        [1803, 1807, 1818, 1867, 1878, 1885, 1888, 1894, 1897, 1905, 1906, 1907, 1908, 1909, 1912, 1913, 1915, 1917, 1919],
        'DC Police Censuses (1885, 1888, 1894, 1897, 1905–1919) — partial schedules/directories survive at Historical Society of DC / NARA!',
        'Washington, DC (Q, 13th, 14th, R, Corcoran, Riggs, S, T streets) — surviving 1890 federal population fragment.',
        'SURVIVED PARTIALLY (M123 Roll 118, partial DC surviving schedules).',
        ['1890 Surviving DC population fragment (select streets)', '1890 Surviving 1890 Veterans Schedule (partial)', '1888 & 1894 DC Police Censuses & Boyd\'s Washington City Directories', '1890 DC Voter/Tax Assessment lists'],
        ['NARA RG 351 (Records of the Government of DC) & Building Permits (M1116, 1877–1949)', 'DC Recorder of Deeds & Old Probate/Orphans Court (1801+)', 'Freedmen\'s Bureau & Freedman\'s Bank DC Branch (1865–1874, RG 105)'],
    ),
    _mk_state(
        'FL', 'Florida', 'South', 'Federal-Land (PLSS) + Spanish Land Grants',
        1899, 1927, 1877, 'Statewide births/deaths consolidated 1917 (deaths began 1877, births 1899); full compliance ~1919–1927.',
        'Key West (1880s), Jacksonville (1893+), Tampa, Pensacola (earlier Catholic parish records from 1781!).',
        'County marriage books begin at county formation (statewide marriage index 1927+). Duval/Jacksonville 1901 fire destroyed many county records.',
        [1825, 1845, 1855, 1865, 1875, 1885, 1895, 1935, 1945],
        'GOLDMINE: 1885 (taken with federal aid), 1895, 1935, and 1945 FL State Censuses! 1935 & 1945 list every resident, age, birthplace, address & relationship!',
        None,
        'DESTROYED (1921 fire; A-Kansas lost).',
        ['1885 Florida State Census & 1895 Florida State Census (5 years before/after 1890!)', 'County tax rolls & voter registration books', 'City directories (Jacksonville, Tampa, Key West, Pensacola)'],
        ['Spanish Land Grants in Florida & St. Augustine / Pensacola Catholic Parish Registers (1594–1821!)', '1885, 1895, 1935, 1945 Florida State Censuses', 'BLM GLO PLSS Land Patents & Florida Confederate Pension Applications (State Library of FL)'],
    ),
    _mk_state(
        'GA', 'Georgia', 'South', 'State-Land',
        1919, 1952, 1919, 'Statewide births/deaths began Jan 1919; full compliance ~1928–1930; statewide marriage index Jun 1952.',
        'Savannah (deaths 1803+, births 1890+), Atlanta (deaths 1887+, births 1896+), Augusta (1880s+), Macon (1882+).',
        'County Ordinaries (Probate Courts) recorded marriage books from county formation (1780s+). Over 30 GA counties suffered courthouse fires!',
        [1798, 1824, 1827, 1831, 1834, 1838, 1845, 1852, 1859, 1864],
        'Fragmentary county state censuses (1824–1859, heads of household) + 1864 "Joe Brown\'s Census" (Militia Enrollment Lists — nearly complete statewide for men 16–60!).',
        'Muscogee County (City of Columbus) — surviving 1890 federal population fragment.',
        'DESTROYED (1921 fire; A-Kansas lost).',
        ['1890 Muscogee Co./Columbus surviving fragment (if applicable)', '1890 County Tax Digests (State copies at GA Archives — survive even for burned counties!)', '1890 Atlanta/Savannah/Macon/Augusta City Directories', '1864 Militia Enrollment + GA Confederate Pension files'],
        ['Georgia Land Lotteries (1805, 1807, 1820, 1821, 1827, 1832 — Headright & Lottery Grants at GA Archives!)', 'County Tax Digests (held at GA Archives, Morrow — bypass courthouse fires!)', 'Savannah Municipal Mortuary Records (1803+) & 1864 Militia Lists'],
    ),
    _mk_state(
        'HI', 'Hawaii', 'West', 'State-Land (Kingdom/Mahele Land System)',
        1896, 1896, 1896, 'Kingdom vital records begin ~1842–1853 (incomplete); Territory-wide registration 1896; full compliance ~1912–1929.',
        'Honolulu & Oahu plantation/board of health registers (1853+); Catholic/Protestant mission books from 1820s.',
        'Hawaii never used PLSS! Land titles stem from the 1848 Great Mahele (Land Commission Awards & Royal Patents).',
        [1847, 1850, 1853, 1860, 1866, 1872, 1878, 1884, 1890, 1896],
        'Kingdom censuses 1847–1896 (mostly statistical aggregates; select 1890/1896 fragments); first full US federal census is 1900.',
        None,
        'DESTROYED (1921 fire; A-Kansas lost).',
        ['1890 Kingdom of Hawaii Census (statistical) & 1890 Honolulu Directories', 'Hawaiian Sugar Planters\' Association (HSPA) plantation worker records', '1890s Kingdom naturalization & passenger arrival manifests (Hawaii State Archives)'],
        ['1848 Great Mahele (Buke Mahele, Native/Foreign Testimony & Land Commission Awards)', 'Hawaii State Archives Immigration/Plantation Labor & Chinese/Japanese/Portuguese arrival lists', 'Missionary & Catholic Church registers (Honolulu, Lahaina, Hilo)'],
    ),
    _mk_state(
        'ID', 'Idaho', 'West', 'Federal-Land (PLSS)',
        1911, 1947, 1911, 'Statewide births/deaths began Jul 1911; full compliance ~1926 (counties recorded some births/deaths 1907–1911).',
        'Boise & mining counties; county marriage books from 1864+.',
        'County Recorders kept marriages from county formation (statewide marriage index begins 1947) and sporadic county vital registers 1907–1911.',
        [1863, 1864],
        '1863/1864 Idaho Territorial Census fragments (includes parts of MT/WY when Idaho Terr. spanned all three!).',
        None,
        'DESTROYED (1921 fire; A-Kansas lost).',
        ['1890 Idaho County Tax Rolls & Great Registers of Voters', '1890 Idaho Statehood Admission & Militia Rolls', 'LDS Ward & Stake Church Census / Blessing records (SE Idaho)'],
        ['BLM GLO PLSS Land Patents & Carey Act Irrigation Grants', 'Idaho State Historical Society mining/territorial court files', 'LDS Church History Library / Ward records for southeastern Idaho'],
    ),
    _mk_state(
        'IL', 'Illinois', 'Midwest', 'Federal-Land (PLSS)',
        1916, 1962, 1916, 'Statewide births/deaths began Jan 1916 (county law 1877–1915); full compliance ~1922; statewide marriage index 1962+.',
        'Chicago (1871 Great Chicago Fire destroyed pre-Oct 1871 Cook Co. records! Cook Co. vitals start Oct 1871, births/deaths 1878).',
        'CRITICAL: 1877 County vital registration law created huge county birth/death ledgers (1877–1915) at County Clerks, though ~40–60% incomplete. Cook County pre-1871 burned!',
        [1810, 1818, 1820, 1825, 1830, 1835, 1840, 1845, 1855, 1865],
        '1855 & 1865 Illinois State Censuses survive for most counties (heads of household + age brackets; 1865 includes militia/agricultural stats).',
        'McDonough County (Mound Township) — surviving 1890 federal population fragment.',
        'DESTROYED (1921 fire; A-Kansas lost).',
        ['1890 McDonough Co. Mound Twp surviving fragment (if applicable)', '1890 Chicago Voter Registration & Lakeside Chicago City Directories', 'County Tax Collector books & 1890s Grand Army of the Republic (GAR) posts'],
        ['IRAD (Illinois Regional Archives Depository) county probate, deed & naturalization indexes', 'Illinois State Archives Statewide Marriage Index (1763–1900) & Public Domain Land Tract Sales', 'Chicago Archdiocese Catholic Parish records & 1871 Post-Fire Ante-Fire Abstract Books'],
    ),
    _mk_state(
        'IN', 'Indiana', 'Midwest', 'Federal-Land (PLSS)',
        1907, 1958, 1900, 'Statewide deaths began 1900, births 1907 (county health officers 1882+); full compliance ~1917 (births) / 1907 (deaths).',
        'Indianapolis (1872+), Evansville (1882+), Fort Wayne, Terre Haute.',
        'County Clerks kept marriage records from county formation (1800s+); County Health Departments kept births/deaths from 1882 (WPA indexed many 1882–1920 county vitals!).',
        [1807, 1853, 1859, 1865, 1871, 1877, 1883, 1889, 1895, 1901, 1907, 1913, 1919, 1925, 1931],
        '1807 Indiana Territorial Census + sexennial enumeration of white/adult male voters (1853–1931, county-level survival varies).',
        None,
        'DESTROYED (1921 fire; A-Kansas lost).',
        ['1889 & 1895 Indiana Sexennial Male Voter Enumerations (where surviving)', '1890 Indianapolis/Evansville/Fort Wayne City Directories', 'County tax duplicates & WPA County Vital Indexes (1882–1920)'],
        ['Indiana State Library WPA County Birth/Marriage/Death Indexes (1882–1920)', 'BLM GLO PLSS Land Patents (Vincennes & Jeffersonville Land Offices)', 'Early Vincennes French Catholic records (1749+) & Quaker Monthly Meetings'],
    ),
    _mk_state(
        'IA', 'Iowa', 'Midwest', 'Federal-Land (PLSS)',
        1880, 1880, 1880, 'Statewide vital registration began Jul 1880 (county clerks kept registers 1880–1921, transferred/indexed statewide); full compliance ~1924.',
        'Des Moines, Davenport, Dubuque, Sioux City.',
        '1880–1897 Iowa births/deaths are often incomplete (~50%); check County Clerk birth/death/marriage registers AND the phenomenal Iowa State Censuses!',
        [1836, 1838, 1840, 1844, 1846, 1847, 1849, 1851, 1852, 1854, 1856, 1859, 1885, 1895, 1905, 1915, 1925],
        'GOLDMINE: 1925 Iowa State Census records BOTH parents\' full names (including MOTHER\'S MAIDEN NAME), parents\' birthplaces, AND parents\' marriage place! 1915 uses individual cards with church, earnings & years in US/IA; 1885 & 1895 are full household schedules!',
        None,
        'DESTROYED (1921 fire; A-Kansas lost).',
        ['1885 Iowa State Census & 1895 Iowa State Census (bracket 1890 cleanly by +/- 5 years!)', '1890 Des Moines/Dubuque/Davenport City Directories', 'County tax lists & Iowa Old Age Assistance records (1934–1940s)'],
        ['1885, 1895, 1905, 1915, 1925 Iowa State Censuses (State Historical Society of Iowa)', '1856 Iowa State Census (lists years in Iowa — tracks frontier arrivals!)', 'BLM GLO PLSS Land Patents & County Probate Packets (often digitized on FamilySearch)'],
    ),
    _mk_state(
        'KS', 'Kansas', 'Midwest', 'Federal-Land (PLSS)',
        1911, 1913, 1911, 'Statewide births/deaths began Jul 1911; statewide marriage registration May 1913; full compliance ~1914–1917.',
        'Topeka, Wichita, Kansas City, Leavenworth (county/city registers 1885–1911).',
        'County Probate Judges kept marriage records from county organization (1855+). Some counties recorded births/deaths 1885–1911.',
        [1855, 1856, 1857, 1858, 1859, 1865, 1875, 1885, 1895, 1905, 1915, 1925],
        'GOLDMINE: Decennial KS State Censuses 1865–1925 survive nearly completely! Every schedule lists household members, ages, birthplaces, AND the state/country moved FROM to Kansas!',
        None,
        'DESTROYED (1921 fire; A-Kansas lost — Kansas was the last alphabetical state lost in the fire!).',
        ['1885 Kansas State Census & 1895 Kansas State Census (bracket 1890 completely!)', '1889/1895 County Enrollment of Civil War Veterans (Kansas Historical Society!)', 'County Personal Property Tax Rolls & City Directories'],
        ['1855–1925 Kansas Territorial & State Censuses (Kansas Historical Society / Ancestry / FS)', 'BLM GLO PLSS Homestead & Osage Trust Land Patents', '1855–1859 Territorial Voter & Bogus Legislature / Free-State rolls'],
    ),
    _mk_state(
        'KY', 'Kentucky', 'South', 'State-Land (Virginia Metes-and-Bounds)',
        1911, 1958, 1911, 'Statewide births/deaths began Jan 1911 (PLUS an earlier 1852–1862 statewide vital law!); full compliance ~1916–1920; statewide marriage index Jun 1958.',
        'Louisville (deaths 1866+, births 1898+), Lexington (1890s+), Covington (1880s+).',
        'CRITICAL: Check the 1852–1862 (and partial 1874–1878/1893–1904) Kentucky Vital Statistics! Many 1852–1862 county birth/death/marriage books survive and name parents & enslaved individuals.',
        [],
        'No general state population census, BUT Kentucky kept continuous annual County Tax Books (1787–1890s) that replace missing 1790 & 1800 federal censuses!',
        None,
        'SURVIVED PARTIALLY (M123 Rolls 1–4: roughly half of KY counties survived starting alphabetically; A–Henderson/part lost).',
        ['1890 Surviving KY Veterans Schedule (check if county survived!)', '1890 County Tax Assessment Books (KDLA Frankfort)', '1890 Louisville/Lexington/Covington City Directories', '1890–1891 School Census & Confederate Home/Pension records (1912+)'],
        ['Virginia Patents & Kentucky Old Grants / Tellico / West of Tennessee River Grants (KY Secretary of State Land Office)', 'Annual County Tax Lists 1787–1890s (KDLA) — track every male age 21+ & enslaved persons', '1852–1862 Kentucky Vital Statistics & County Marriage Bonds (from 1780s)'],
    ),
    _mk_state(
        'LA', 'Louisiana', 'South', 'Federal-Land (PLSS) + French/Spanish Arpents',
        1914, 1954, 1914, 'Statewide (outside Orleans Parish) births/deaths began 1914; full compliance ~1918–1927; Orleans Parish starts much earlier!',
        'NEW ORLEANS (Orleans Parish): births/deaths from 1790/1819, marriages 1831+; St. Louis Cathedral Catholic registers from 1720!',
        'Louisiana uses PARISHES (not counties) and Civil Law ("Successions" instead of probate, "Notarial Acts" instead of simple deeds).',
        [1853, 1858],
        'Colonial French & Spanish censuses (1721–1803, e.g., Opelousas, Attakapas, Avoyelles, Natchitoches); 1853/1858 state censuses mostly statistical/partial.',
        None,
        'SURVIVED (M123 Roll 5, Louisiana complete).',
        ['1890 Louisiana Veterans & Widows Schedule (M123 — survived!)', '1890 New Orleans / Shreveport City Directories & Voter Registration Lists', 'Parish Tax Assessment Rolls & Catholic Diocese sacramental books'],
        ['New Orleans Notarial Archives & Parish Successions (Civil Law forced-heirship records name ALL children!)', 'Catholic Diocese of New Orleans & Baton Rouge Sacramental Registers (1720s+)', 'French/Spanish Colonial Land Grants (American State Papers) & BLM GLO PLSS Patents'],
    ),
    _mk_state(
        'ME', 'Maine', 'New England', 'State-Land (part of MA until 1820)',
        1892, 1892, 1892, 'Statewide vital registration began Jan 1892 (nearly immediate compliance!); town clerk records start ~1650s–1750s.',
        'Portland, Bangor, Lewiston, Augusta town/city vital books (1700s–1891).',
        'Before 15 Mar 1820, Maine was the District of Maine inside MASSACHUSETTS — early deeds, probate, and Rev War pensions appear in MA archives & Maine Historical Society!',
        [1837],
        '1837 Maine State Census (partial town survival: Portland, Bangor, etc.); pre-1820 MA tax valuations (1771, 1798 Direct Tax).',
        None,
        'SURVIVED (M123 Roll 6–7, Maine complete).',
        ['1890 Maine Veterans & Widows Schedule (M123 — survived!)', '1890 Maine State Register / Year Book & City Directories', 'Town Valuation / Tax Lists & Town Clerk Vital Registers (pre-1892)'],
        ['Town-level Vital & Land Records (1640s–1891, Maine State Archives)', 'Pre-1820 Massachusetts Provincial & Revolutionary Records (Maine was MA!)', 'York Deeds (1642–1737 printed) & Eastern Lands / Kennebec Purchase grants'],
    ),
    _mk_state(
        'MD', 'Maryland', 'Mid-Atlantic', 'State-Land (Lord Baltimore Proprietary)',
        1898, 1951, 1898, 'Statewide births/deaths began Jul 1898 (full compliance ~1914–1916); statewide marriage index Jun 1951 (counties from 1777).',
        'BALTIMORE CITY: births & deaths kept independently from Jan 1875! County marriage licenses begin 1777 (Church of England parishes from 1692!).',
        'Colonial Maryland has extraordinary Anglican Parish Registers (1692+), Prerogative Court Testamentary Proceedings & Inventories (1635–1777), and Proprietary Patents.',
        [1776, 1778],
        '1776 Maryland Colonial Census (survives for many counties — gives exact ages & names!) + 1778 Oaths of Fidelity.',
        None,
        'SURVIVED (M123 Roll 8–9, Maryland complete).',
        ['1890 Maryland Veterans & Widows Schedule (M123 — survived!)', '1890 Baltimore City Directory & Police Census / Tax Lists', 'County Assessment Books & 1875–1898 Baltimore vital records'],
        ['Maryland State Archives (Annapolis) — Prerogative Court Wills/Inventories (1635–1777) & Provincial Court Deeds', 'Maryland Proprietary Patents & Debt Books (quit-rents)', 'Anglican (1692+), Catholic Jesuit & Quaker parish registers + Baltimore City Vital Records (1875+)'],
    ),
    _mk_state(
        'MA', 'Massachusetts', 'New England', 'State-Land',
        1841, 1841, 1841, 'FIRST US STATE with statewide vital registration (May 1841)! Full compliance by ~1850; town records begin 1639!',
        'Boston (town vitals 1630+, Registrar 1849+), Salem, Plymouth, Worcester, Springfield.',
        'PRE-1850 GOLDMINE: Massachusetts "Tan Books" (Systematic History Fund / NEHGS published Vital Records of MA towns to 1850) cover ~200+ towns!',
        [1765, 1776, 1855, 1865],
        '1855 & 1865 Massachusetts State Censuses (full household schedules naming every person, age, birthplace & occupation — indexed online!).',
        None,
        'SURVIVED (M123 Roll 10–14, Massachusetts complete).',
        ['1890 Massachusetts Veterans & Widows Schedule (M123 — survived!)', '1890 MA Vital Records (already 100% statewide in 1890!)', '1885 & 1895 MA State Census statistical abstracts + Boston/city directories & Polls (tax lists)'],
        ['Massachusetts "Tan Books" (Vital Records to 1850) & State Registry 1841+ (NEHGS / FamilySearch / Mass. Archives)', 'County Probate Courts (Suffolk 1636+, Middlesex 1649+, Essex 1636+, Plymouth 1686+) & Registry of Deeds (county-level in MA!)', '1771 Massachusetts Tax Valuation, 1798 Direct Tax (ME+MA), & NEHGR (1847–present)'],
    ),
    _mk_state(
        'MI', 'Michigan', 'Midwest', 'Federal-Land (PLSS) + French Ribbon Farms (Detroit)',
        1867, 1867, 1867, 'Statewide births/marriages/deaths began Apr 1867; full compliance ~1900 (deaths) / 1910–1915 (births).',
        'Detroit (Wayne Co. deaths 1897+, early Ste. Anne Catholic registers from 1704!).',
        'County Clerks recorded marriages from county organization (1817+). 1867–1905 births/deaths were collected annually by township supervisors — ~30% under-reported!',
        [1827, 1834, 1837, 1845, 1854, 1864, 1874, 1884, 1894, 1904],
        '1884 & 1894 Michigan State Censuses are rich full-household schedules (parents\' birthplaces, months in US, children born/living — check county survival!).',
        None,
        'SURVIVED (M123 Roll 15–20, Michigan complete).',
        ['1890 Michigan Veterans & Widows Schedule (M123 — survived!)', '1884 & 1894 Michigan State Censuses (bracket 1890 cleanly!)', '1867–1900 Michigan Statewide Vital Records (already running in 1890!) + City Directories'],
        ['SeekingMichigan / Archives of Michigan Death Certificates (1897–1952+) & 1867+ County Vitals', 'Ste. Anne de Détroit Catholic Registers (1704+) & French Ribbon Farm Claims (Private Land Claims)', '1884 & 1894 State Censuses + BLM GLO PLSS Land Patents'],
    ),
    _mk_state(
        'MN', 'Minnesota', 'Midwest', 'Federal-Land (PLSS)',
        1900, 1958, 1908, 'Statewide births began 1900, deaths 1908 (county clerks 1870–1899!); full compliance ~1910–1915; statewide marriage index 1958+.',
        'Minneapolis (1870+), St. Paul (1870+), Duluth (1887+).',
        'Counties began recording births/deaths in 1870 and marriages at county creation (1849+); MOMS (Minnesota Official Marriage System) indexes county marriages back to territorial days!',
        [1849, 1853, 1855, 1857, 1865, 1875, 1885, 1895, 1905],
        'GOLDMINE: 1857 Territorial + 1865, 1875, 1885, 1895, 1905 MN State Censuses survive nearly completely! 1875–1905 give exact birthplaces + parents\' birthplaces!',
        'Wright County (Rockford) — surviving 1890 federal population fragment.',
        'SURVIVED (M123 Roll 21–23, Minnesota complete).',
        ['1890 Minnesota Veterans & Widows Schedule (M123 — survived!)', '1885 & 1895 Minnesota State Censuses (bracket 1890 completely!)', '1890 Wright Co. Rockford surviving fragment + Minneapolis/St. Paul City Directories'],
        ['1857–1905 Minnesota Territorial & State Censuses (MN Historical Society)', 'MOMS (Minnesota Official Marriage System) & MNHS Death Certificate Index (1904/1908+)', 'BLM GLO PLSS Homestead Patents & Scandinavian/German parish books'],
    ),
    _mk_state(
        'MS', 'Mississippi', 'South', 'Federal-Land (PLSS) + Natchez Spanish/British Grants',
        1912, 1926, 1912, 'Statewide births/deaths began Nov 1912; full compliance ~1921–1925; statewide marriage index 1926+.',
        'Natchez (early Spanish/territorial records 1780s+), Vicksburg, Jackson.',
        'County Circuit Clerks kept marriage records from county creation (1799+); several counties split into two judicial districts (e.g., Bolivar, Chickasaw, Hinds, Jasper, Panola, Tallahatchie)!',
        [1805, 1808, 1810, 1816, 1818, 1820, 1822, 1823, 1824, 1825, 1830, 1833, 1837, 1841, 1845, 1853, 1866],
        '1810–1866 Territorial & State Censuses (heads of household; varying survival, strongest 1841/1845/1853/1866 at MDAH).',
        None,
        'SURVIVED (M123 Roll 24, Mississippi complete).',
        ['1890 Mississippi Veterans & Widows Schedule (M123 — survived!)', 'County Personal & Land Tax Rolls (MDAH Jackson — nearly complete from 1818!)', 'Mississippi Confederate Pension Applications & Voter Registers'],
        ['MDAH County Tax Rolls (1818–1900s) & 1805–1866 State Censuses', 'Watch dual-courthouse counties (2 judicial districts each!)', 'Natchez District Spanish/British Land Claims & BLM GLO PLSS Patents'],
    ),
    _mk_state(
        'MO', 'Missouri', 'Midwest', 'Federal-Land (PLSS) + French/Spanish Land Grants',
        1910, 1948, 1910, 'Statewide births/deaths began Jan 1910 (nearly complete by ~1911–1927); brief failed county law 1883–1893.',
        'ST. LOUIS CITY (deaths from 1850, births from 1870!), Kansas City (1874+), St. Joseph.',
        'NOTE: St. Louis City separated from St. Louis County in 1876 (independent city!). County Recorders kept marriages from county creation (1804+).',
        [1817, 1819, 1840, 1844, 1852, 1856, 1860, 1864, 1868, 1876],
        'Partial county state censuses (especially 1876 — ~15–20 counties survive, e.g. Callaway, Reynolds, Shelby, St. Charles).',
        None,
        'SURVIVED (M123 Roll 25–33, Missouri complete).',
        ['1890 Missouri Veterans & Widows Schedule (M123 — survived!)', '1890 St. Louis / Kansas City / St. Joseph City Directories & Police/Voter lists', '1883–1893 County Birth/Death Registers (where kept) & County Tax Lists'],
        ['Missouri Digital Heritage (1910–1970+ Death Certificates free online!)', 'French/Spanish Colonial Grants (Ste. Genevieve/St. Louis 1760s+) & New Madrid Earthquake Land Certificates (1815+)', 'St. Louis City vs County 1876 split & County Circuit/Probate packets'],
    ),
    _mk_state(
        'MT', 'Montana', 'West', 'Federal-Land (PLSS)',
        1907, 1943, 1907, 'Statewide births/deaths began Jun 1907; full compliance ~1922; statewide marriage index 1943+.',
        'Helena, Butte, Great Falls, Missoula (county clerks kept scattered births/deaths 1895–1907; marriages from 1864+).',
        'Montana counties kept marriage licenses from territorial organization (1864+).',
        [],
        'No general state population census (1864 Idaho Terr. census covered western MT).',
        None,
        'SURVIVED (M123 Roll 34, Montana complete).',
        ['1890 Montana Veterans & Widows Schedule (M123 — survived!)', '1890 Butte/Helena/Great Falls City Directories & County Tax/Assessment Rolls', 'Great Registers of Voters & Mining Claim Ledgers'],
        ['BLM GLO PLSS Homestead & Mineral Patents', 'Montana Historical Society Territorial Probate/Court & County Marriage books', 'Butte & Anaconda mining company/union/Catholic parish archives'],
    ),
    _mk_state(
        'NE', 'Nebraska', 'Midwest', 'Federal-Land (PLSS)',
        1904, 1909, 1904, 'Statewide births/deaths began 1904; full compliance ~1920; statewide marriage index 1909+.',
        'Omaha (births/deaths 1873+), Lincoln (1889+).',
        'County Judges kept marriage records from county creation (1855+).',
        [1854, 1855, 1856, 1865, 1869, 1874, 1875, 1876, 1878, 1879, 1885],
        '1885 Nebraska State Census (taken under federal 1879 Act — full household schedule with birthplaces & parents\' birthplaces!).',
        None,
        'SURVIVED (M123 Roll 35–38, Nebraska complete).',
        ['1890 Nebraska Veterans & Widows Schedule (M123 — survived!)', '1885 Nebraska State Census (only 5 years before 1890!)', '1890 Omaha/Lincoln City Directories & County Tax Assessment Rolls'],
        ['1885 Nebraska State Census & 1854–1856 Territorial Censuses', 'BLM GLO PLSS Homestead Patents (First Homestead Act claim 1863 in Beatrice, NE!)', 'Union Pacific / Burlington Railroad land-sale contracts'],
    ),
    _mk_state(
        'NV', 'Nevada', 'West', 'Federal-Land (PLSS)',
        1911, 1968, 1911, 'Statewide births/deaths began Jul 1911; full compliance ~1929; counties held marriages until 1968 statewide index.',
        'Virginia City / Storey Co., Reno, Carson City (county registers 1887–1911).',
        'County Recorders kept marriages from 1861+ (many out-of-state "quickie" marriages in Reno/Las Vegas in 20th c.!).',
        [1861, 1862, 1863, 1875],
        '1875 Nevada State Census (nearly complete full-household schedule covering Comstock mining boom!).',
        None,
        'SURVIVED (M123 Roll 39, Nevada complete).',
        ['1890 Nevada Veterans & Widows Schedule (M123 — survived!)', '1890 Nevada County Great Registers of Voters & Tax Assessment Rolls', 'Virginia City / Reno / Carson City Directories'],
        ['1875 Nevada State Census & 1862/1863 Territorial Censuses', 'County Great Registers of Voters & Comstock Mining District claims', 'BLM GLO PLSS Land & Mineral Patents'],
    ),
    _mk_state(
        'NH', 'New Hampshire', 'New England', 'State-Land',
        1850, 1850, 1850, 'Town records begin 1640s+; central state vital copies collected 1850+ (retroactively copied back to 1640s at NH Vital Records!); full compliance ~1880s.',
        'Portsmouth, Concord, Manchester, Nashua town/city clerk books.',
        'Town-based system (like MA/VT/CT/ME)! NH Division of Vital Records Administration holds statewide card index back to 1640–1900 (microfilmed on FamilySearch!).',
        [1732, 1742, 1767, 1773, 1775, 1776, 1786],
        '1776 Association Test (lists adult males signing loyalty pledge by town); provincial/state censuses 1732–1786.',
        None,
        'SURVIVED (M123 Roll 40, New Hampshire complete).',
        ['1890 New Hampshire Veterans & Widows Schedule (M123 — survived!)', '1890 NH Vital Records (already running statewide in 1890!)', 'Town Inventories (tax lists) & Manchester/Concord/Portsmouth Directories'],
        ['NH Statewide Town Vital Card Index (1640–1900+ at FamilySearch / NH Archives)', 'Provincial Deeds & Probate (pre-1771 ALL NH probate/deeds were centralized at Portsmouth — NH State Papers!)', 'Town Meeting & Warning-Out books + Masonian Proprietors grants'],
    ),
    _mk_state(
        'NJ', 'New Jersey', 'Mid-Atlantic', 'State-Land (East & West Jersey Proprietors)',
        1848, 1848, 1848, 'SECOND US STATE with statewide vital registration (May 1848)! Full compliance by ~1878 (State Bureau of Vital Statistics reorganization).',
        'Newark, Jersey City (Hudson Co.), Trenton, Camden, Paterson.',
        '1848–May 1878 returns are at NJ State Archives (often sparse/township-dependent); Jun 1878+ are much fuller (naming parents & mothers\' maiden names!).',
        [1855, 1865, 1875, 1885, 1895, 1905, 1915],
        'GOLDMINE: NJ State Censuses every 10 years 1855–1915! 1885–1915 list every person; 1905 & 1915 give EXACT birth month/year, country of birth, parents\' birthplaces & years in US!',
        'Hudson County (Jersey City) — surviving 1890 federal population fragment.',
        'SURVIVED (M123 Roll 41–44, New Jersey complete).',
        ['1890 New Jersey Veterans & Widows Schedule (M123 — survived!)', '1885 & 1895 NJ State Censuses (bracket 1890 completely!)', '1890 NJ Vital Records (100% statewide!) + Hudson Co. surviving fragment'],
        ['NJ State Archives (Trenton): 1848–1900+ Vitals, Marriage Bonds (1665–1800), Pre-1901 Wills & Inventories (centralized at Trenton!)', '1855–1915 NJ State Censuses', 'East Jersey & West Jersey Proprietary Land Surveys (NOT county-only pre-1785!) + Dutch Reformed / Quaker / Presbyterian books'],
    ),
    _mk_state(
        'NM', 'New Mexico', 'West', 'Federal-Land (PLSS) + Spanish/Mexican Land Grants',
        1920, 1900, 1920, 'Statewide births/deaths began Jan 1920; full compliance ~1930; county marriages from ~1863/1900.',
        'Santa Fe, Albuquerque, Las Cruces; Catholic Archdiocese of Santa Fe baptisms/marriages/burials from 1694!',
        'Pre-1920 vital reconstruction relies overwhelmingly on Archdiocese of Santa Fe sacramental registers (1694–present) and Spanish/Mexican census & land-grant dossiers.',
        [1750, 1790, 1823, 1845, 1885],
        '1885 New Mexico Territorial Census (taken under federal 1879 Act — complete federal-style schedule!).',
        None,
        'SURVIVED (M123 Roll 45, New Mexico complete).',
        ['1890 New Mexico Veterans & Widows Schedule (M123 — survived!)', '1885 New Mexico Territorial Census (5 years before 1890!)', 'Archdiocese of Santa Fe parish registers & County Tax Rolls'],
        ['Archdiocese of Santa Fe Sacramental Registers (1694+ — baptisms name 4 grandparents!)', 'Spanish & Mexican Archives of New Mexico (SANM I & II) + Private Land Claims', '1885 NM Territorial Census & BLM GLO PLSS Patents'],
    ),
    _mk_state(
        'NY', 'New York', 'Mid-Atlantic', 'State-Land',
        1880, 1880, 1880, 'Statewide registration (outside NYC/Albany/Buffalo/Yonkers) began 1880; full rural compliance ~1913–1915; mandatory town marriages 1908+.',
        'NYC (Manhattan deaths 1795+, Health Dept 1866+, Brooklyn 1866+, pre-1898 boroughs separate!); Albany/Buffalo/Yonkers started earlier (1870s) and are NOT in the State Dept of Health index before ~1914!',
        'CRITICAL: NYC 5 boroughs (Manhattan, Brooklyn, Queens, Bronx, Richmond/Staten Island) consolidated in 1898 — NYC keeps its OWN vital archive (Municipal Archives / DORIS), separate from NY State DOH in Albany!',
        [1825, 1835, 1845, 1855, 1865, 1875, 1892, 1905, 1915, 1925],
        'GOLDMINE: 1855, 1865, and 1875 NY State Censuses give EXACT NY COUNTY OF BIRTH and years in town! 1865 includes marriage/death/Civil War schedules; 1892 fills the 1890 federal gap (varies by county; NYC Police Census 1890 fills Manhattan/Bronx)!',
        'Westchester County (Eastchester) & Suffolk County (Brookhaven) — surviving 1890 federal population fragments.',
        'SURVIVED (M123 Roll 46–57, New York complete).',
        ['1890 New York Veterans & Widows Schedule (M123 — survived!)', '1892 New York State Census + 1890 NYC Police Census (Manhattan/Bronx)!', '1880+ NY Town & NYC Vital Records + Trow\'s NYC / Brooklyn / Buffalo Directories'],
        ['1855, 1865, 1875, 1892, 1905, 1915, 1925 NY State Censuses', 'NYC Municipal Archives (DORIS) vs NY State DOH (Albany) jurisdictional split', 'Dutch Reformed (New Netherland 1639+), Palatine 1710 Subsistence Lists, & NY Surrogate\'s Court Citations (naming ALL next-of-kin!)'],
    ),
    _mk_state(
        'NC', 'North Carolina', 'South', 'State-Land',
        1913, 1962, 1913, 'Statewide births/deaths began Oct 1913 (full compliance ~1917–1920); statewide marriage index 1962+.',
        'Raleigh, Charlotte, Wilmington (city death records 1880s–1913).',
        'County Clerks kept marriage bonds (1741–1868) and marriage registers (1851/1868+); cohabitation records (1866) document formerly enslaved marriages!',
        [1784],
        '1784–1787 North Carolina State Census (survives for ~25 counties — names heads + age/sex brackets).',
        'Gaston County (South Point & River Bend Twps) & Cleveland County (Twp 2) — surviving 1890 federal population fragments.',
        'SURVIVED (M123 Roll 58–59, North Carolina complete).',
        ['1890 North Carolina Veterans & Widows Schedule (M123 — survived!)', '1890 Gaston & Cleveland County surviving fragments (if applicable)', 'County Tax Lists & Voter Registration Books (NC State Archives) + Branson\'s NC Business Directory (1890)'],
        ['NC State Archives (Raleigh): County Estate Records (loose packets!), Marriage Bonds (1741–1868), & Land Grants (1663–1960)', 'Granville District Proprietary Grants (1748–1763) & NC Grants in Tennessee (pre-1796!)', '1866 Freedmen Cohabitation Records & Quaker / Moravian (Bethabara/Salem) records'],
    ),
    _mk_state(
        'ND', 'North Dakota', 'Midwest', 'Federal-Land (PLSS)',
        1893, 1925, 1893, 'Statewide vital registration enacted 1893 (counties sporadic until 1907 reorganization); full compliance ~1924; marriage index 1925+.',
        'Fargo, Bismarck, Grand Forks (county clerks kept marriages from territorial days).',
        'NDSU / ND Dept of Health holds a public Death Index (1881–present!).',
        [1885, 1905, 1915, 1925],
        '1885 Dakota Territory Census + 1905, 1915, and 1925 North Dakota State Censuses (complete schedules at SHSND / Ancestry!).',
        None,
        'SURVIVED (M123 Roll 60, North Dakota complete).',
        ['1890 North Dakota Veterans & Widows Schedule (M123 — survived!)', '1885 Dakota Territory Census (5 years before 1890!)', 'County Tax Lists & Prairie Homestead Patent / Tract Books'],
        ['1885 Dakota Territory & 1915/1925 ND State Censuses', 'BLM GLO PLSS Homestead & Northern Pacific Railroad Land Grants', 'Norwegian/German-Russian Lutheran church registers (prairie settlements)'],
    ),
    _mk_state(
        'OH', 'Ohio', 'Midwest', 'Federal-Land (PLSS) + State-Land Pockets (Virginia Military District, CT Western Reserve)',
        1908, 1949, 1908, 'Statewide births/deaths began Dec 1908 (full compliance ~1909–1912); county Probate Courts recorded births/deaths 1867–1908 & marriages from county creation!',
        'Cincinnati (Hamilton Co. burned 1884 — check church/cemetery/city health 1865+!), Cleveland (1870+), Columbus, Toledo.',
        'CRITICAL: Ohio is a LAND-SYSTEM HYBRID — check both BLM PLSS patents AND Virginia Military District (VMD) metes-and-bounds warrants or Connecticut Western Reserve deeds! 1867–1908 Probate Court Birth/Death registers cover most counties.',
        [1803, 1807, 1811, 1815, 1819, 1823, 1827, 1831, 1835, 1839, 1843, 1847, 1851, 1855, 1859, 1863, 1867, 1871, 1875, 1879, 1883, 1887, 1891, 1895, 1899, 1903, 1907, 1911],
        'Quadrennial enumerations of adult white/male inhabitants 1803–1911 (limited county survival; 1803–1835 State Auditor Tax Duplicates are near-complete!).',
        'Hamilton County (Cincinnati) & Clinton County (Wayne Twp) — surviving 1890 federal population fragments.',
        'SURVIVED (M123 Roll 61–75, Ohio complete).',
        ['1890 Ohio Veterans & Widows Schedule (M123 — survived!)', '1890 Hamilton & Clinton Co. surviving fragments (if applicable)', '1867–1908 County Probate Birth/Death/Marriage Registers + 1890 City Directories'],
        ['Ohio Hybrid Land System: Seven Ranges / Congress Lands (PLSS) vs Virginia Military District (metes-and-bounds) vs CT Western Reserve vs US Military District', '1867–1908 County Probate Birth/Death Ledgers (digitized on FamilySearch) & 1801–1838 Ohio Tax Lists', 'Ohio History Connection Death Certificates (1908–1953+)'],
    ),
    _mk_state(
        'OK', 'Oklahoma', 'South', 'Federal-Land (PLSS, excl. Panhandle/Indian Nations variations)',
        1908, 1990, 1908, 'Statewide births/deaths began Oct 1908; full compliance ~1928–1930; marriages remain county-held (District/County Court Clerks from 1890+).',
        'Oklahoma City, Tulsa, Guthrie.',
        'PRE-1907 SPLIT: Twin Territories! "Oklahoma Territory" (west, 1889 Land Run onward) vs "Indian Territory" (east — Five Civilized Tribes + others, NO counties before 1907 statehood!).',
        [1890, 1907],
        'GOLDMINE: 1890 Oklahoma Territorial Census survives for 7 counties (Logan, Oklahoma, Cleveland, Canadian, Kingfisher, Payne, Beaver)! 1907 Special Federal Census covers OK & Indian Territories.',
        None,
        'SURVIVED (M123 Roll 76, Oklahoma & Indian Territories complete).',
        ['1890 Oklahoma Territorial Census (7 counties — survived!)', '1890 Oklahoma & Indian Territory Veterans Schedule (M123 — survived!)', 'Dawes Commission / Tribal Rolls (1896–1907) & Indian Territory Federal Court marriages (1890–1907)'],
        ['Twin-Territory Split: Oklahoma Territory (1889+ Land Runs, RG 49 PLSS) vs Indian Territory (pre-1907 Federal Courts at Muskogee/Ardmore/McAlester/Vinita)', 'Dawes Commission Final Rolls & Application Packets (Five Civilized Tribes, NARA M1186/M1301)', 'OK2Explore (free Oklahoma Birth/Death Index 1908+)'],
    ),
    _mk_state(
        'OR', 'Oregon', 'West', 'Federal-Land (PLSS)',
        1903, 1906, 1903, 'Statewide births/deaths began Sep 1903; marriages 1906; full compliance ~1918–1928.',
        'Portland (1881–1903 city births/deaths & Oregon Donation Land Claims 1850–1855!).',
        'Oregon Donation Land Claims (1850–1855) are legendary genealogical goldmines — proving exact birth date/place AND marriage date/place to claim 320/640 acres!',
        [1842, 1843, 1845, 1849, 1850, 1851, 1852, 1853, 1854, 1855, 1856, 1857, 1858, 1859, 1865, 1875, 1885, 1895, 1905],
        'Territorial & State censuses 1842–1905 (partial county survival: Marion, Multnomah, Wasco, Umatilla, Jackson, Linn, etc. at Oregon State Archives).',
        None,
        'SURVIVED (M123 Roll 77, Oregon complete).',
        ['1890 Oregon Veterans & Widows Schedule (M123 — survived!)', '1885 & 1895 Oregon State Censuses (surviving counties)', '1890 Portland City Directory & County Tax Assessment Rolls'],
        ['Oregon Donation Land Claims (1850–1855, NARA RG 49 — names wife, marriage date & birthplaces!)', 'Oregon Historical Records Index (Oregon State Archives)', '1842–1905 Territorial/State Censuses & Hudson\'s Bay Co. / Catholic St. Paul & Oregon City registers'],
    ),
    _mk_state(
        'PA', 'Pennsylvania', 'Mid-Atlantic', 'State-Land (Penn Proprietary)',
        1906, 1885, 1906, 'Statewide births/deaths began Jan 1906 (immediate high compliance!); county marriage licenses began Oct 1885; county Orphans\' Court kept births/deaths 1893–1905 (plus brief 1852–1855 law!).',
        'PHILADELPHIA (deaths 1803/1860+, births 1860+, marriages 1860+); PITTSBURGH (1870+); Reading/Erie/Scranton/Harrisburg (1870s–1890s).',
        'CRITICAL: PA had NO statewide registration 1856–1892 (except big cities)! For 1893–1905 check County Clerk of Orphans\' Court Birth/Death Registers; for 1885+ check County Marriage License Dockets (name parents & birthplaces!).',
        [1779, 1786, 1793, 1800, 1807, 1814, 1821, 1828, 1835, 1842, 1849, 1856, 1863],
        'Pennsylvania Septennial Censuses (1779–1863 every 7 yrs — sparse county survival, e.g., Chester, Lancaster, Montgomery); PLUS 1798 US Direct Tax (nearly 100% survived for PA!).',
        None,
        'SURVIVED (M123 Roll 78–91, Pennsylvania complete).',
        ['1890 Pennsylvania Veterans & Widows Schedule (M123 — survived!)', '1885+ County Marriage Licenses & 1870–1905 Philadelphia/Pittsburgh city vitals', '1890 Boyd\'s/Gopsill\'s Philadelphia & Pittsburgh Directories + County Tax Assessment Books'],
        ['Pennsylvania Archives (9 printed series — land warrants, surveys, tax lists, Rev War militia/Depreciation Pay, marriages!)', '1798 U.S. Direct Tax ("Window Tax" — nearly complete for PA, NARA M372!)', 'County Orphans\' Court (estate partitions naming every heir!), 1893–1905 County Birth/Death ledgers, PHMC 1906–1975 Death Indices & German Lutheran/Reformed / Quaker records'],
    ),
    _mk_state(
        'RI', 'Rhode Island', 'New England', 'State-Land',
        1853, 1853, 1853, 'Statewide registration began Jun 1853 (towns recorded vitals from 1636+); full compliance ~1880s.',
        'Providence (1636+ town vitals, City Registrar 1850+), Newport, Warwick, Pawtucket.',
        'Town-based system (39 towns/cities). James N. Arnold\'s 21-volume "Vital Record of Rhode Island, 1636–1850" abstracts almost all pre-1850 town & church records!',
        [1774, 1777, 1782, 1865, 1875, 1885, 1895, 1905, 1915, 1925, 1935],
        'GOLDMINE: Decennial RI State Censuses 1865–1935! 1885 & 1895 bracket 1890; 1905–1935 give parents\' birthplaces and exact citizenship/naturalization details!',
        None,
        'SURVIVED (M123 Roll 92, Rhode Island complete).',
        ['1890 Rhode Island Veterans & Widows Schedule (M123 — survived!)', '1885 & 1895 Rhode Island State Censuses (bracket 1890 completely!)', '1890 RI Vital Records (100% statewide!) + Providence City Directory'],
        ['Arnold\'s Vital Record of Rhode Island (1636–1850) & RI State Archives 1853+ vitals', '1865–1935 Rhode Island State Censuses', 'Town Council Probate & Land Evidence Books (town-level since 1636!)'],
    ),
    _mk_state(
        'SC', 'South Carolina', 'South', 'State-Land',
        1915, 1950, 1915, 'Statewide births/deaths began Jan 1915 (full compliance ~1919–1928); statewide marriage index Jul 1950 (counties began marriage licenses ONLY in Jul 1911!).',
        'CHARLESTON (deaths 1821+, births 1877+!).',
        'CRITICAL TRAP: South Carolina did NOT require county marriage licenses until Jul 1911! Pre-1911 marriages must be proven via church registers, Equity Court bills, newspapers, deeds (dower renunciations!), and probate!',
        [1829, 1839, 1869, 1875],
        'State censuses 1829, 1839, 1869, 1875 (sparse county survival, e.g., Laurens, Fairfield, Richland, Clarendon).',
        None,
        'SURVIVED (M123 Roll 93, South Carolina complete).',
        ['1890 South Carolina Veterans & Widows Schedule (M123 — survived!)', 'Charleston Death/Birth Registers (1821+/1877+) & County Tax Duplicates', 'SC Confederate Pension Rolls & Church/Newspaper marriage notices'],
        ['Pre-1911 Marriage-License Absence: prove marriages via Equity Court, Dower Renunciations, Estate Settlements & Church registers', 'SC Dept. of Archives & History (SCDAH): Colonial Plats/Grants, Stub Entries to Indents (Rev War), & District Equity/Probate files (remember SC used "Districts" 1769–1868!)', 'Charleston Mesne Conveyance (centralized SC deeds/wills pre-1785!)'],
    ),
    _mk_state(
        'SD', 'South Dakota', 'Midwest', 'Federal-Land (PLSS)',
        1905, 1905, 1905, 'Statewide births/marriages/deaths began Jul 1905; full compliance ~1932 (delayed birth filings common).',
        'Sioux Falls, Rapid City, Aberdeen.',
        'South Dakota State Census cards (1905–1945) are among the richest substitutes in America for late-19th/early-20th c. families!',
        [1885, 1895, 1905, 1915, 1925, 1935, 1945],
        'GOLDMINE: 1885 Dakota Territory + 1895, 1905, 1915, 1925, 1935, 1945 SD State Censuses! 1905–1945 are individual cards recording birthplace, parents\' birthplaces, mother\'s maiden name (often), church, military & years in SD/US!',
        'Union County (Jefferson) — surviving 1890 federal population fragment.',
        'SURVIVED (M123 Roll 94, South Dakota complete).',
        ['1890 South Dakota Veterans & Widows Schedule (M123 — survived!)', '1885 Dakota Territory & 1895 SD State Censuses', '1890 Union County (Jefferson) surviving fragment'],
        ['1885–1945 Dakota Territory & South Dakota State Census Card Indexes', 'BLM GLO PLSS Homestead Patents & Sioux/Lakota Agency BIA Census Rolls (RG 75)', 'SD Dept. of Health >100-year public Birth Index'],
    ),
    _mk_state(
        'TN', 'Tennessee', 'South', 'State-Land (NC Grants + TN Grants; West TN Congress Reservation)',
        1914, 1945, 1914, 'Statewide births/deaths began Jan 1914 (plus brief 1908–1912 school-district enumeration!); full compliance ~1927; statewide marriage index 1945+.',
        'Nashville (deaths 1874+, births 1881+), Memphis (1874+), Knoxville (1881+), Chattanooga (1872+).',
        'County Clerks kept marriage bonds/licenses from county formation (1778+). West Tennessee (Jackson Purchase, 1818) uses Surveyor Districts (Sections/Ranges) resembling a mini-grid, NOT federal PLSS!',
        [1891],
        'No general state population census (1891 enumeration of male voters 21+ survives partially). County tax lists (1796+) are essential!',
        None,
        'SURVIVED (M123 Roll 95–97, Tennessee complete).',
        ['1890 Tennessee Veterans & Widows Schedule (M123 — survived!)', '1891 Enumeration of Male Voters (surviving counties) & County Tax Lists', '1890 Nashville/Memphis/Knoxville/Chattanooga Directories & City Vital Registers'],
        ['North Carolina Land Grants in Tennessee (1778–1790s) + TN State Land Grants (TSLA Nashville)', 'County Court Minutes (Pleas & Quarter Sessions) & Loose Chancery/Probate packets', 'TN Confederate Pension Applications & 1915–1922 Civil War Veterans Questionnaires (TSLA)'],
    ),
    _mk_state(
        'TX', 'Texas', 'South', 'State-Land (Spanish/Mexican & Republic of Texas Grants)',
        1903, 1966, 1903, 'Statewide births/deaths began 1903; full compliance ~1933–1940 (delayed birth certificates widespread in 1940s!); statewide marriage index 1966+.',
        'Galveston (1880s+), San Antonio, Houston, Dallas (Catholic parish registers from 1703 in San Antonio!).',
        'CRITICAL: Texas is a STATE-LAND state (NO BLM federal PLSS patents)! All original land titles come from the Texas General Land Office (Spanish, Mexican, Republic, and State grants/headrights/bounty!).',
        [1790, 1835, 1847, 1854, 1855],
        'Spanish/Mexican colonial censuses (1790–1835); Republic tax rolls (1837–1845); 1854–1855 Texas Scholastic Censuses (name parents & school-age children!).',
        'Ellis County (Justice Precinct 6, Mountain Peak & Ovilla) — surviving 1890 federal population fragment.',
        'SURVIVED (M123 Roll 98–99, Texas complete).',
        ['1890 Texas Veterans & Widows Schedule (M123 — survived!)', '1890 Ellis County surviving fragment (if applicable)', '1890 County Tax Rolls (TX Comptroller copies — nearly 100% survive at TSLAC!) & 1890 City Directories'],
        ['Texas General Land Office (GLO) Spanish/Mexican Titles, Headrights, Republic Bounty/Donation & School Land Grants', 'County Tax Rolls (1837–1910s, Texas State Library & Archives Commission — bypasses burned county courthouses!)', 'Texas Confederate Pension Files (TSLAC) & County Probate/Marriage books (from 1837)'],
    ),
    _mk_state(
        'UT', 'Utah', 'West', 'Federal-Land (PLSS)',
        1905, 1978, 1905, 'Statewide births/deaths began Jan 1905; full compliance ~1910–1915; county clerks kept marriages 1887+ (territorial law 1887 Edmund-Tucker Act!).',
        'Salt Lake City (deaths 1848+, births 1890+), Ogden.',
        'Before 1887, civil marriage licenses were NOT required in Utah Territory — check LDS Ward/Temple sealing records, Bishops\' Transcripts, and newspapers!',
        [1851, 1856],
        '1851 & 1856 Utah Territorial Censuses (survive!).',
        None,
        'SURVIVED (M123 Roll 100, Utah complete).',
        ['1890 Utah Veterans & Widows Schedule (M123 — survived!)', '1890 Salt Lake City / Ogden Directories & County Tax Assessment Rolls', 'LDS Ward & Stake Membership / Blessing / Patriarchal Records'],
        ['Pre-1887 Marriage Rule: no civil marriage licenses before Edmunds-Tucker Act (1887) — use LDS Ward & Temple records', 'Salt Lake City Sexton & Death Registers (1848–1905)', '1851/1856 Utah Territorial Censuses & BLM GLO PLSS Land Patents'],
    ),
    _mk_state(
        'VT', 'Vermont', 'New England', 'State-Land (NH & NY Colonial Grants + Republic of VT)',
        1857, 1857, 1857, 'Town clerks recorded vitals from ~1760s+; statewide copy reporting began 1857 (nearly complete by 1870s; retroactive card index back to 1760!).',
        'Burlington, Rutland, Bennington, Montpelier town clerk books.',
        'Town-based system (246 towns)! VT Vital Records card index (1760–1908 & 1909–2008) is digitized and indexed online!',
        [],
        'No 19th-c. state population census (1771 NY Cumberland/Gloucester Co. censuses + Town Grand Lists from 1780s+).',
        None,
        'SURVIVED (M123 Roll 101, Vermont complete).',
        ['1890 Vermont Veterans & Widows Schedule (M123 — survived!)', '1890 VT Vital Records (already statewide in 1890!)', 'Town Grand Lists (tax books) & Walton\'s Vermont Register (1890)'],
        ['VT Statewide Vital Card Index (1760–1954+ at VT State Archives / FamilySearch)', 'Town-level Deeds & Proprietors\' Records (town clerks) + Probate Districts (district-based!)', 'New Hampshire Grants & NY Land Patents (pre-1777 VT was disputed between NH and NY!)'],
    ),
    _mk_state(
        'VA', 'Virginia', 'South', 'State-Land (Crown / Northern Neck / Commonwealth Grants)',
        1853, 1853, 1853, 'Statewide vital registration ran 1853–1896, STOPPED 1896–1912 (16-year statutory gap!), and resumed Jun 14, 1912 (full compliance ~1913–1917)! Marriages ran continuously from 1853 (and county bonds from 1700s)!',
        'Richmond (1870s+ — many Richmond/Chancery records burned Apr 1865!), Norfolk, Petersburg, Lynchburg, Alexandria (retroceded from DC 1846).',
        'CRITICAL 1896–1912 VIRGINIA GAP: Virginia abolished statewide birth/death registration from 1896 until 14 Jun 1912! Marriages continued unbroken at County/Independent-City Clerks! Also note Virginia Independent Cities are separate from surrounding counties!',
        [1782, 1783, 1784, 1785],
        'No 19th-c. state census, BUT 1782–1785 VA State Enumerations (printed as 1790 Census substitute) + continuous annual Personal Property & Land Tax Lists (1782–1860s) survive at Library of Virginia!',
        None,
        'SURVIVED (M123 Roll 102–103, Virginia complete).',
        ['1890 Virginia Veterans & Widows Schedule (M123 — survived!)', '1853–1896 VA Birth/Death Registers (running right up to 1896!) & continuous Marriage Registers', 'Library of Virginia Personal Property & Land Tax Books + 1890 City Directories (Richmond, Norfolk, Lynchburg)'],
        ['VA 1896–1912 Birth/Death Gap: pivot to independent cities (Richmond/Norfolk), church baptisms, delayed births, cemetery/newspaper & Chancery Causes', 'Library of Virginia Chancery Records Index (free digitized equity suits — HUGE for burned counties & heir lists!)', 'VA Land Office Patents & Northern Neck Grants (1623–1779+), County Court Order Books, Vestry Books, Processioning & Tithables'],
        gap_years=(1896, 1912, 'Virginia repealed mandatory statewide birth/death registration from 1896 until June 14, 1912 (marriages continued uninterrupted at county/city clerks).'),
    ),
    _mk_state(
        'WA', 'Washington', 'West', 'Federal-Land (PLSS)',
        1907, 1968, 1907, 'Statewide births/deaths began Jul 1907 (county auditors 1891–1907); full compliance ~1917; statewide marriage index 1968+.',
        'Seattle (births/deaths 1891+), Tacoma (1887+), Spokane (1890+).',
        'Washington State Digital Archives has indexed millions of pre-1907 County Auditor birth/death/marriage registers and 1857–1892 Territorial/State Censuses for free!',
        [1857, 1860, 1871, 1878, 1879, 1881, 1883, 1885, 1887, 1889, 1892],
        'GOLDMINE: Biennial/frequent Washington Territorial Censuses (1871–1889) + 1892 State Census! Many 1885/1887/1889 schedules survive at WA State Digital Archives!',
        None,
        'SURVIVED (M123 Roll 104, Washington complete).',
        ['1890 Washington Veterans & Widows Schedule (M123 — survived!)', '1889 Washington Territorial Census & 1892 Washington State Census (bracket 1890 by 1–2 years!)', '1890 Seattle/Tacoma/Spokane City Directories'],
        ['Washington State Digital Archives (digitalarchives.wa.gov — 1857–1892 Territorial/State Censuses & County Auditor Vitals!)', 'Oregon Donation Land Claims (pre-1853 WA settlers!) & BLM GLO PLSS Homestead Patents', 'Hudson\'s Bay Co. (Fort Vancouver/Nisqually) & Catholic Mission registers'],
    ),
    _mk_state(
        'WV', 'West Virginia', 'South', 'State-Land (Virginia Metes-and-Bounds pre-1863)',
        1917, 1921, 1917, 'Statewide centralized births/deaths began 1917 (counties recorded vitals from 1853 under VA law — and continued after 1863!); full compliance ~1925; marriage index 1921+.',
        'Wheeling (1866+), Charleston, Huntington, Parkersburg.',
        'Before Jun 20, 1863, West Virginia was part of VIRGINIA — 1853–1862 births/marriages/deaths, tax lists, and land grants are in Virginia / WV Culture & History!',
        [],
        'No state population census (use pre-1863 Virginia Personal Property & Land Tax Lists 1782–1863!).',
        None,
        'SURVIVED (M123 Roll 105–106, West Virginia complete).',
        ['1890 West Virginia Veterans & Widows Schedule (M123 — survived!)', 'County Birth/Death/Marriage Registers (already kept statewide at county level in 1890 — WV Vital Research Records online!)', 'County Assessor Personal Property Books & 1890 Wheeling/Charleston Directories'],
        ['West Virginia Vital Research Records (archive.wvculture.org — free digitized 1853–1970+ county/state vital images!)', 'Pre-1863 Virginia Land Grants, Sims Index to Land Grants in WV, & VA Tax Lists', 'Library of Virginia Chancery & County Court Order Books (pre-1863)'],
    ),
    _mk_state(
        'WI', 'Wisconsin', 'Midwest', 'Federal-Land (PLSS)',
        1907, 1907, 1907, 'Statewide centralized registration began Oct 1907 (counties began recording 1852–1907, with pre-1907 indexes centralized at WI Historical Society!); full compliance ~1914.',
        'Milwaukee (1870+), Madison, Green Bay (Catholic parish books from 1700s!).',
        'Pre-1907 county marriage/birth/death registrations (esp. 1870–1907) were copied to the state and are searchable via Wisconsin Historical Society!',
        [1836, 1838, 1842, 1846, 1847, 1855, 1865, 1875, 1885, 1895, 1905],
        'GOLDMINE: Decennial WI State Censuses 1855–1905! 1885 & 1895 include Civil War Veterans schedules; 1905 is a full-household schedule with birthplaces & parents\' birthplaces!',
        None,
        'SURVIVED (M123 Roll 107–111, Wisconsin complete).',
        ['1890 Wisconsin Veterans & Widows Schedule (M123 — survived!)', '1885 & 1895 Wisconsin State Censuses (incl. 1885/1895 Veterans schedules!)', '1852–1907 County Vital Registers (already active in 1890!) + Milwaukee Directories'],
        ['Wisconsin Historical Society (wisconsinhistory.org — pre-1907 vital indexes & 1836–1905 Territorial/State Censuses!)', 'BLM GLO PLSS Land Patents (Green Bay, Mineral Point, Milwaukee Land Offices)', 'French Prairie du Chien / Green Bay Catholic registers & German/Scandinavian parish books'],
    ),
    _mk_state(
        'WY', 'Wyoming', 'West', 'Federal-Land (PLSS)',
        1909, 1941, 1909, 'Statewide births/deaths began Jul 1909; full compliance ~1922; statewide marriage index May 1941.',
        'Cheyenne, Laramie, Casper, Evanston (counties kept marriages from 1869+).',
        'Wyoming became the first US jurisdiction with women\'s suffrage (1869) — check early territorial voter/jury lists for women too!',
        [1869],
        '1869 Wyoming Territorial Census (partial/fragments); no later state censuses.',
        None,
        'SURVIVED (M123 Roll 112, Wyoming complete).',
        ['1890 Wyoming Veterans & Widows Schedule (M123 — survived!)', '1890 County Tax Assessment Rolls & Voter Lists', 'Cheyenne/Laramie City Directories & Union Pacific Railroad employee rosters'],
        ['BLM GLO PLSS Homestead, Desert Land & Stock-Raising Patents', 'Wyoming State Archives territorial probate/marriage & brand books', '1869 Territorial Census & Women\'s Suffrage / Jury Lists'],
    ),
]


# Build fast lookup maps for all 51 states + DC
STATE_BY_CODE: dict[str, dict] = {s['code']: s for s in STATE_DB}
STATE_BY_NAME: dict[str, dict] = {s['name'].lower(): s for s in STATE_DB}
# Extra aliases for DC
STATE_ALIASES: dict[str, str] = {
    'washington dc': 'DC',
    'washington, dc': 'DC',
    'washington d.c.': 'DC',
    'd.c.': 'DC',
    'district of columbia': 'DC',
}


def _resolve_state(token: str) -> dict:
    clean = token.strip()
    up = clean.upper()
    if up in STATE_BY_CODE:
        return STATE_BY_CODE[up]
    low = clean.lower()
    if low in STATE_BY_NAME:
        return STATE_BY_NAME[low]
    if low in STATE_ALIASES:
        return STATE_BY_CODE[STATE_ALIASES[low]]
    raise ValueError(
        f'Unknown US state/jurisdiction {token!r}; pass a 2-letter code (e.g. PA, VA, NY, IA, MA, DC) '
        'or full name, or run with --list.'
    )


def _evaluate_year_for_state(st: dict, year: int) -> dict:
    vr = st['vital_registration']
    warnings: list[str] = []
    substitutes: list[str] = []

    b_yr = vr['birth_start_year']
    m_yr = vr['marriage_start_year']
    d_yr = vr['death_start_year']
    gap = vr['gap_window']

    if year < b_yr:
        warnings.append(
            f'BEFORE STATEWIDE BIRTH REGISTRATION: {year} predates {st["name"]} statewide birth registration ({b_yr}).'
        )
    if year < m_yr:
        warnings.append(
            f'BEFORE STATEWIDE MARRIAGE INDEX: {year} predates {st["name"]} statewide marriage index ({m_yr}) — check county/town marriage books, bonds, or church records.'
        )
    if year < d_yr:
        warnings.append(
            f'BEFORE STATEWIDE DEATH REGISTRATION: {year} predates {st["name"]} statewide death registration ({d_yr}).'
        )
    if gap and gap['start_year'] <= year <= gap['end_year']:
        warnings.append(
            f'STATUTORY REGISTRATION GAP ({gap["start_year"]}–{gap["end_year"]}): {gap["reason"]}'
        )

    if year < b_yr or year < d_yr or (gap and gap['start_year'] <= year <= gap['end_year']):
        substitutes.extend([
            'Church baptisms, marriages, and burials (parish registers / Quaker monthly meetings / Dutch Reformed)',
            'County/Town Probate Packets, Wills, Orphans\' Court & Chancery Equity Partition Suits',
            'Land Deeds (dower releases!), Tax Lists / Tithables, and Federal/State Censuses',
            'Local Newspapers (marriage/death notices) & Cemetery Headstone / Sexton Lot Records',
            f'Major city exception check: {vr["major_city_exceptions"]}',
        ])
    else:
        substitutes.append(
            f'Statewide registration was active in {year}, though rural/delayed compliance caveats may apply: {vr["full_compliance_note"]}'
        )

    censuses = st['state_and_territorial_censuses']['years']
    exact_state_census = year in censuses
    nearby_state_censuses = [y for y in censuses if abs(y - year) <= 10]
    if exact_state_census:
        warnings.append(
            f'EXACT STATE CENSUS MATCH ({year}): {st["name"]} conducted a State/Territorial Census in {year}! {st["state_and_territorial_censuses"]["notes"]}'
        )
    if 1885 <= year <= 1895:
        warnings.append(
            '1890 FEDERAL CENSUS FIRE WINDOW (1885–1895): Remember 99%+ of the 1890 US Federal Population Census was destroyed in the 1921 Commerce Building fire — check surviving fragments, 1890 Veterans Schedule (M123), and state substitutes.'
        )

    return {
        'target_year': year,
        'within_birth_registration': year >= b_yr and not (gap and gap['start_year'] <= year <= gap['end_year']),
        'within_marriage_state_index': year >= m_yr,
        'within_death_registration': year >= d_yr and not (gap and gap['start_year'] <= year <= gap['end_year']),
        'exact_state_census_year': exact_state_census,
        'nearby_state_censuses_within_10_yrs': nearby_state_censuses,
        'warnings': warnings,
        'recommended_substitutes_for_year': substitutes,
    }


def cmd_state_vital_and_census(args: argparse.Namespace) -> dict:
    """Lookup state vital start dates, state censuses, 1890 recovery & colonial playbooks."""
    if args.list:
        summary = [
            {
                'code': s['code'],
                'name': s['name'],
                'region': s['region'],
                'land_system': s['land_system'],
                'birth_start': s['vital_registration']['birth_start_year'],
                'marriage_start': s['vital_registration']['marriage_start_year'],
                'death_start': s['vital_registration']['death_start_year'],
                'state_censuses': s['state_and_territorial_censuses']['years'],
                'has_1890_pop_fragment': bool(s['census_1890_recovery']['surviving_1890_federal_population_fragments']),
                'has_1890_vets_schedule': not s['census_1890_recovery']['surviving_1890_veterans_schedule_m123'].startswith('DESTROYED'),
            }
            for s in STATE_DB
        ]
        return {
            'tool': 'state-vital-and-census',
            'mode': 'list',
            'total_jurisdictions': len(summary),
            'jurisdictions': summary,
        }

    if not args.state:
        raise ValueError('Provide --state <code or name> or --list for state-vital-and-census')

    st = _resolve_state(args.state)
    result = {
        'tool': 'state-vital-and-census',
        'mode': 'detail',
        **st,
    }
    if args.year is not None:
        if args.year < 1600 or args.year > 2026:
            raise ValueError(f'Unreasonable --year {args.year}; expected 1600..2026')
        result['year_audit'] = _evaluate_year_for_state(st, args.year)
    return result


# ---------------------------------------------------------------------------
# 4. Deterministic Phonetic & Census Indexing: Soundex, Miracode, NYSIIS, D-M
# ---------------------------------------------------------------------------

_SOUNDEX_MAP: dict[str, str] = {
    'B': '1', 'F': '1', 'P': '1', 'V': '1',
    'C': '2', 'G': '2', 'J': '2', 'K': '2', 'Q': '2', 'S': '2', 'X': '2', 'Z': '2',
    'D': '3', 'T': '3',
    'L': '4',
    'M': '5', 'N': '5',
    'R': '6',
}

# Exact 21 states indexed in 1910 NARA T1259-T1279 (Soundex vs Miracode cards)
CENSUS_1910_INDEXED_STATES: dict[str, dict[str, str]] = {
    'AL': {'name': 'Alabama', 'series': 'T1259', 'system': 'Soundex'},
    'AR': {'name': 'Arkansas', 'series': 'T1260', 'system': 'Miracode'},
    'CA': {'name': 'California', 'series': 'T1261', 'system': 'Miracode'},
    'FL': {'name': 'Florida', 'series': 'T1262', 'system': 'Miracode'},
    'GA': {'name': 'Georgia', 'series': 'T1263', 'system': 'Soundex'},
    'IL': {'name': 'Illinois', 'series': 'T1264', 'system': 'Miracode'},
    'KS': {'name': 'Kansas', 'series': 'T1265', 'system': 'Miracode'},
    'KY': {'name': 'Kentucky', 'series': 'T1266', 'system': 'Miracode'},
    'LA': {'name': 'Louisiana', 'series': 'T1267', 'system': 'Soundex'},
    'MI': {'name': 'Michigan', 'series': 'T1268', 'system': 'Miracode'},
    'MS': {'name': 'Mississippi', 'series': 'T1269', 'system': 'Soundex'},
    'MO': {'name': 'Missouri', 'series': 'T1270', 'system': 'Miracode'},
    'NC': {'name': 'North Carolina', 'series': 'T1271', 'system': 'Miracode'},
    'OH': {'name': 'Ohio', 'series': 'T1272', 'system': 'Miracode'},
    'OK': {'name': 'Oklahoma', 'series': 'T1273', 'system': 'Miracode'},
    'PA': {'name': 'Pennsylvania', 'series': 'T1274', 'system': 'Miracode'},
    'SC': {'name': 'South Carolina', 'series': 'T1275', 'system': 'Soundex'},
    'TN': {'name': 'Tennessee', 'series': 'T1276', 'system': 'Soundex'},
    'TX': {'name': 'Texas', 'series': 'T1277', 'system': 'Miracode/Soundex'},
    'VA': {'name': 'Virginia', 'series': 'T1278', 'system': 'Miracode/Soundex'},
    'WV': {'name': 'West Virginia', 'series': 'T1279', 'system': 'Miracode/Soundex'},
}

CENSUS_1930_SOUNDEX_STATES: list[str] = [
    'AL (M2049)', 'AR (M2050)', 'FL (M2051)', 'GA (M2052)',
    'KY [partial, M2053]', 'LA (M2054)', 'MS (M2055)', 'NC (M2056)',
    'SC (M2057)', 'TN (M2058)', 'VA (M2059)', 'WV [partial, M2060]',
]


def _normalize_ascii_letters(text: str) -> str:
    decomposed = unicodedata.normalize('NFKD', text)
    ascii_only = ''.join(ch for ch in decomposed if not unicodedata.combining(ch))
    return re.sub(r'[^A-Za-z]', '', ascii_only).upper()


def compute_nara_soundex(surname: str) -> str:
    """Exact NARA American Soundex (1880/1900/1910/1920/1930 US Census standard).

    Rule for H/W vs Vowels:
    - H and W are transparent (they do NOT separate adjacent consonants with the same code,
      so e.g. Ashcraft -> S(2) + H + C(2) collapses to 2 -> A261).
    - Vowels (A, E, I, O, U, Y) ARE separators (they prevent adjacent identical codes from
      collapsing, e.g. Tymczak -> C(2)+Z(2) collapses, A separates K(2) -> T522).
    - An initial consonant's code is compared against the next letter after transparent H/W;
      if identical without an intervening vowel, it collapses (e.g. Pfister -> P(1)+F(1) -> P236).
    """
    word = _normalize_ascii_letters(surname)
    if not word:
        return ''
    first_letter = word[0]
    # Remove H and W everywhere after index 0 (transparent), keep vowels as separators
    filtered = first_letter + ''.join(ch for ch in word[1:] if ch not in ('H', 'W'))

    prev_code = _SOUNDEX_MAP.get(first_letter, '')
    digits: list[str] = []
    for ch in filtered[1:]:
        if ch in ('A', 'E', 'I', 'O', 'U', 'Y'):
            prev_code = ''  # vowel separates identical adjacent consonant codes
            continue
        code = _SOUNDEX_MAP.get(ch, '')
        if code and code != prev_code:
            digits.append(code)
            if len(digits) == 3:
                break
        prev_code = code

    return first_letter + (''.join(digits) + '000')[:3]


def compute_nysiis(surname: str) -> dict[str, str]:
    """Exact Taft (1970) NYSIIS (New York State Identification and Intelligence System)."""
    name = _normalize_ascii_letters(surname)
    if not name:
        return {'full': '', 'six_char': ''}

    # Step 1: Translate first characters
    if name.startswith('MAC'):
        name = 'MCC' + name[3:]
    elif name.startswith('KN'):
        name = 'NN' + name[2:]
    elif name.startswith('K'):
        name = 'C' + name[1:]
    elif name.startswith(('PH', 'PF')):
        name = 'FF' + name[2:]
    elif name.startswith('SCH'):
        name = 'SSS' + name[3:]

    # Step 2: Translate last characters
    if name.endswith(('EE', 'IE')):
        name = name[:-2] + 'Y'
    elif name.endswith(('DT', 'RT', 'RD', 'NT', 'ND')):
        name = name[:-2] + 'D'

    # Step 3: First character of key = first character of transformed name
    key = [name[0]]
    vowels = set('AEIOU')
    n = len(name)
    i = 1
    while i < n:
        ch = name[i]
        prev_ch = name[i - 1]
        next_ch = name[i + 1] if i + 1 < n else ''

        if name[i:i + 2] == 'EV':
            repl = 'AF'
            step = 2
        elif ch in vowels:
            repl = 'A'
            step = 1
        elif ch == 'Q':
            repl = 'G'
            step = 1
        elif ch == 'Z':
            repl = 'S'
            step = 1
        elif ch == 'M':
            repl = 'N'
            step = 1
        elif name[i:i + 2] == 'KN':
            repl = 'N'
            step = 2
        elif ch == 'K':
            repl = 'C'
            step = 1
        elif name[i:i + 3] == 'SCH':
            repl = 'SSS'
            step = 3
        elif name[i:i + 2] == 'PH':
            repl = 'FF'
            step = 2
        elif ch == 'H' and (prev_ch not in vowels or (next_ch and next_ch not in vowels) or not next_ch):
            repl = prev_ch
            step = 1
        elif ch == 'W' and prev_ch in vowels:
            repl = prev_ch
            step = 1
        else:
            repl = ch
            step = 1

        for rch in repl:
            if rch != key[-1]:
                key.append(rch)
        i += step

    res = ''.join(key)
    if len(res) > 1 and res.endswith('S'):
        res = res[:-1]
    if len(res) > 2 and res.endswith('AY'):
        res = res[:-2] + 'Y'
    if len(res) > 1 and res.endswith('A'):
        res = res[:-1]

    return {
        'full': res,
        'six_char': res[:6],
    }


# Canonical Daitch-Mokotoff Soundex Coding Chart (Mokotoff & Daitch, 1985; JewishGen/Avotaynu)
# Tuple: (pattern, start_of_name, before_vowel, other_position)
# None = Not Coded (NC). Lists represent branching alternatives.
_DM_RULES: list[tuple[str, list[str | None], list[str | None], list[str | None]]] = [
    ('SCHTSCH', ['2'], ['4'], ['4']),
    ('SCHTSH',  ['2'], ['4'], ['4']),
    ('SCHTCH',  ['2'], ['4'], ['4']),
    ('SHTCH',   ['2'], ['4'], ['4']),
    ('SHTSH',   ['2'], ['4'], ['4']),
    ('STSCH',   ['2'], ['4'], ['4']),
    ('TTSCH',   ['4'], ['4'], ['4']),
    ('ZHDZH',   ['2'], ['4'], ['4']),
    ('SHCH',    ['2'], ['4'], ['4']),
    ('SCHT',    ['2'], ['43'], ['43']),
    ('SCHD',    ['2'], ['43'], ['43']),
    ('STCH',    ['2'], ['4'], ['4']),
    ('STRZ',    ['2'], ['4'], ['4']),
    ('STRS',    ['2'], ['4'], ['4']),
    ('STSH',    ['2'], ['4'], ['4']),
    ('SZCZ',    ['2'], ['4'], ['4']),
    ('SZCS',    ['2'], ['4'], ['4']),
    ('TTCH',    ['4'], ['4'], ['4']),
    ('TSCH',    ['4'], ['4'], ['4']),
    ('TTSZ',    ['4'], ['4'], ['4']),
    ('ZDZH',    ['2'], ['4'], ['4']),
    ('ZSCH',    ['4'], ['4'], ['4']),
    ('SCH',     ['4'], ['4'], ['4']),
    ('SHT',     ['2'], ['43'], ['43']),
    ('SZT',     ['2'], ['43'], ['43']),
    ('SHD',     ['2'], ['43'], ['43']),
    ('SZD',     ['2'], ['43'], ['43']),
    ('TCH',     ['4'], ['4'], ['4']),
    ('THS',     ['4'], ['4'], ['4']),
    ('TRZ',     ['4'], ['4'], ['4']),
    ('TRS',     ['4'], ['4'], ['4']),
    ('TSH',     ['4'], ['4'], ['4']),
    ('TTS',     ['4'], ['4'], ['4']),
    ('TTZ',     ['4'], ['4'], ['4']),
    ('TZS',     ['4'], ['4'], ['4']),
    ('TSZ',     ['4'], ['4'], ['4']),
    ('ZDZ',     ['2'], ['4'], ['4']),
    ('ZHD',     ['2'], ['43'], ['43']),
    ('ZSH',     ['4'], ['4'], ['4']),
    ('CHS',     ['5'], ['54'], ['54']),
    ('CSZ',     ['4'], ['4'], ['4']),
    ('CZS',     ['4'], ['4'], ['4']),
    ('DRZ',     ['4'], ['4'], ['4']),
    ('DRS',     ['4'], ['4'], ['4']),
    ('DSH',     ['4'], ['4'], ['4']),
    ('DSZ',     ['4'], ['4'], ['4']),
    ('DZH',     ['4'], ['4'], ['4']),
    ('DZS',     ['4'], ['4'], ['4']),
    ('AI',      ['0'], ['1'], [None]),
    ('AJ',      ['0'], ['1'], [None]),
    ('AY',      ['0'], ['1'], [None]),
    ('AU',      ['0'], ['7'], [None]),
    ('CH',      ['5', '4'], ['5', '4'], ['5', '4']),
    ('CK',      ['5', '45'], ['5', '45'], ['5', '45']),
    ('CZ',      ['4'], ['4'], ['4']),
    ('CS',      ['4'], ['4'], ['4']),
    ('DS',      ['4'], ['4'], ['4']),
    ('DZ',      ['4'], ['4'], ['4']),
    ('DT',      ['3'], ['3'], ['3']),
    ('EI',      ['0'], ['1'], [None]),
    ('EJ',      ['0'], ['1'], [None]),
    ('EY',      ['0'], ['1'], [None]),
    ('EU',      ['1'], ['1'], [None]),
    ('FB',      ['7'], ['7'], ['7']),
    ('IA',      ['1'], [None], [None]),
    ('IE',      ['1'], [None], [None]),
    ('IO',      ['1'], [None], [None]),
    ('IU',      ['1'], [None], [None]),
    ('KS',      ['5'], ['54'], ['54']),
    ('KH',      ['5'], ['5'], ['5']),
    ('MN',      ['66'], ['66'], ['66']),
    ('NM',      ['66'], ['66'], ['66']),
    ('OI',      ['0'], ['1'], [None]),
    ('OJ',      ['0'], ['1'], [None]),
    ('OY',      ['0'], ['1'], [None]),
    ('PF',      ['7'], ['7'], ['7']),
    ('PH',      ['7'], ['7'], ['7']),
    ('RZ',      ['94', '4'], ['94', '4'], ['94', '4']),
    ('RS',      ['94', '4'], ['94', '4'], ['94', '4']),
    ('SH',      ['4'], ['4'], ['4']),
    ('SC',      ['2'], ['4'], ['4']),
    ('ST',      ['2'], ['43'], ['43']),
    ('SD',      ['2'], ['43'], ['43']),
    ('SZ',      ['4'], ['4'], ['4']),
    ('TH',      ['3'], ['3'], ['3']),
    ('TS',      ['4'], ['4'], ['4']),
    ('TC',      ['4'], ['4'], ['4']),
    ('TZ',      ['4'], ['4'], ['4']),
    ('UI',      ['0'], ['1'], [None]),
    ('UJ',      ['0'], ['1'], [None]),
    ('UY',      ['0'], ['1'], [None]),
    ('UE',      ['0'], [None], [None]),
    ('ZD',      ['2'], ['43'], ['43']),
    ('ZH',      ['4'], ['4'], ['4']),
    ('ZS',      ['4'], ['4'], ['4']),
    ('A',       ['0'], [None], [None]),
    ('B',       ['7'], ['7'], ['7']),
    ('C',       ['5', '4'], ['5', '4'], ['5', '4']),
    ('D',       ['3'], ['3'], ['3']),
    ('E',       ['0'], [None], [None]),
    ('F',       ['7'], ['7'], ['7']),
    ('G',       ['5'], ['5'], ['5']),
    ('H',       ['5'], ['5'], [None]),
    ('I',       ['0'], [None], [None]),
    ('J',       ['1', '4'], ['1', '4'], ['1', '4']),
    ('K',       ['5'], ['5'], ['5']),
    ('L',       ['8'], ['8'], ['8']),
    ('M',       ['6'], ['6'], ['6']),
    ('N',       ['6'], ['6'], ['6']),
    ('O',       ['0'], [None], [None]),
    ('P',       ['7'], ['7'], ['7']),
    ('Q',       ['5'], ['5'], ['5']),
    ('R',       ['9'], ['9'], ['9']),
    ('S',       ['4'], ['4'], ['4']),
    ('T',       ['3'], ['3'], ['3']),
    ('U',       ['0'], [None], [None]),
    ('V',       ['7'], ['7'], ['7']),
    ('W',       ['7'], ['7'], ['7']),
    ('X',       ['5'], ['54'], ['54']),
    ('Y',       ['1'], [None], [None]),
    ('Z',       ['4'], ['4'], ['4']),
]

_DM_VOWELS = set('AEIOUY')


def compute_daitch_mokotoff(surname: str) -> list[str]:
    """Exact multi-branch 6-digit Daitch-Mokotoff Soundex coding."""
    word = _normalize_ascii_letters(surname)
    if not word:
        return []

    # Tokenize left-to-right via greedy longest-match rules
    # Each step appends (is_mn_nm, list_of_code_options)
    tokens: list[tuple[bool, list[str | None]]] = []
    pos = 0
    n = len(word)
    while pos < n:
        matched = False
        for pat, start_opts, bvowel_opts, other_opts in _DM_RULES:
            plen = len(pat)
            if word.startswith(pat, pos):
                if pos == 0:
                    opts = start_opts
                elif pos + plen < n and word[pos + plen] in _DM_VOWELS:
                    opts = bvowel_opts
                else:
                    opts = other_opts
                tokens.append((pat in ('MN', 'NM'), opts))
                pos += plen
                matched = True
                break
        if not matched:
            pos += 1

    # Expand branches tracking (accumulated_digits, prev_was_coded)
    # Note: NC (None) sets prev_was_coded=False so vowels break duplicate-code collapse
    # (e.g. Lipshitz = L-I-P-SH-I-TZ -> 874400), while MN/NM emits '66' as an uncollapsed pair.
    states: list[tuple[str, bool]] = [('', False)]
    for is_mn_nm, opts in tokens:
        next_states: list[tuple[str, bool]] = []
        seen_states: set[tuple[str, bool]] = set()
        for acc, prev_coded in states:
            for code in opts:
                if code is None:
                    st = (acc, False)
                else:
                    if is_mn_nm:
                        new_acc = acc + code
                    elif prev_coded and acc and code[0] == acc[-1]:
                        new_acc = acc + code[1:]
                    else:
                        new_acc = acc + code
                    st = (new_acc[:6], True)
                if st not in seen_states:
                    seen_states.add(st)
                    next_states.append(st)
        states = next_states

    codes: list[str] = []
    seen_codes: set[str] = set()
    for acc, _ in states:
        padded = (acc + '000000')[:6]
        if padded not in seen_codes:
            seen_codes.add(padded)
            codes.append(padded)
    return codes


def cmd_soundex_and_miracode(args: argparse.Namespace) -> dict:
    """Compute NARA Soundex, 1910 Miracode metadata, NYSIIS, and Daitch-Mokotoff codes."""
    raw = args.surname.strip()
    if not raw:
        raise ValueError('--surname must not be empty')

    sdx = compute_nara_soundex(raw)
    nysiis = compute_nysiis(raw)
    dm_codes = compute_daitch_mokotoff(raw)

    return {
        'tool': 'soundex-and-miracode',
        'input_surname': raw,
        'normalized_ascii': _normalize_ascii_letters(raw),
        'nara_american_soundex': {
            'code': sdx,
            'used_in_censuses': ['1880 (households with children <=10 ONLY)', '1900 (all states)', '1910 (21 states)', '1920 (all states)', '1930 (10 Southern states + partial KY/WV)'],
        },
        'census_1910_miracode': {
            'code': sdx,
            'note': '1910 Miracode uses the exact same 4-character phonetic code as NARA Soundex, organized on cards by visitation/family number instead of sheet/line.',
            'indexed_21_states_1910': CENSUS_1910_INDEXED_STATES,
            'unindexed_in_1910_nara': (
                'All other 29 states + DC + AK/HI were NOT Soundexed or Miracoded in 1910 by WPA/Census (search by Enumeration District or online full-text name index).'
            ),
            'census_1930_soundex_states': CENSUS_1930_SOUNDEX_STATES,
        },
        'nysiis': {
            'full': nysiis['full'],
            'six_char': nysiis['six_char'],
            'note': 'New York State Identification and Intelligence System phonetic code; preserves trailing/vowel cues lost in Soundex.',
        },
        'daitch_mokotoff_soundex': {
            'codes': dm_codes,
            'note': '6-digit multi-branch D-M Soundex (1985) for European/Slavic/Germanic/Yiddish surnames (e.g., C->K/TZ, CH->KH/TCH, CK->K/TSK, J->Y/DZH, RS/RZ->94/4).',
        },
    }


# ---------------------------------------------------------------------------
# Output & Argument Parsing
# ---------------------------------------------------------------------------

def write_output(data: dict, output_path: str) -> None:
    with open(output_path, 'w', encoding='utf-8') as f:
        json.dump(data, f, indent=2, ensure_ascii=False)
    print(f'Success! Data written to: {output_path}')


def main() -> None:
    parser = argparse.ArgumentParser(
        description='Colonial American & US State Records Genealogy CLI (Live NARA/IA + 51-State Engine + Soundex/Miracode/NYSIIS/D-M)'
    )
    sub = parser.add_subparsers(dest='command', required=True)

    # 1. nara-colonial-states
    p_nara = sub.add_parser(
        'nara-colonial-states',
        help='Search NARA Catalog v3 (/proxy/v3/records/search) for Rev War, 1798 Direct Tax, Territorial, Freedmen, Indian, Census & Bounty-Land files',
    )
    p_nara.add_argument('--query', default='', help='Search query (e.g., "1798 Direct Tax Pennsylvania", "Cuthbertson")')
    p_nara.add_argument('--naid', default='', help='Optional exact NARA naId lookup')
    p_nara.add_argument(
        '--scope',
        default='all',
        choices=list(NARA_SCOPE_PRESETS.keys()),
        help='Colonial/early-US archival preset scope (default: all)',
    )
    p_nara.add_argument('--record-group', default='', help='Optional NARA Record Group number override (e.g., 15, 29, 49, 59, 75, 93, 105)')
    p_nara.add_argument('--online-only', action='store_true', help='Restrict to records with digitized objects online')
    p_nara.add_argument('--page', type=int, default=1, help='Result page (default: 1)')
    p_nara.add_argument('--limit', type=int, default=10, help='Maximum records to return (default: 10)')
    p_nara.add_argument('--output', required=True, help='Output JSON path')

    # 2. ia-us-local
    p_ia = sub.add_parser(
        'ia-us-local',
        help='Search Internet Archive for US state/county histories, PA Archives, NEHGR, MA Tan Books, VA order books & 1890 substitutes',
    )
    p_ia.add_argument('--query', required=True, help='Search query (e.g., "Pennsylvania Archives", "Lancaster County", "Vital records of Hopkinton")')
    p_ia.add_argument('--state', default='', help='Optional US state filter (2-letter code or full name, e.g., PA, MA, VA)')
    p_ia.add_argument(
        '--kind',
        default='all',
        choices=list(IA_KIND_CLAUSES.keys()),
        help='Optional collection focus (default: all)',
    )
    p_ia.add_argument('--raw', action='store_true', help='Pass query directly with mediatype:texts without additional local-history scoping')
    p_ia.add_argument('--limit', type=int, default=10, help='Maximum items to return (default: 10)')
    p_ia.add_argument('--output', required=True, help='Output JSON path')

    # 3. state-vital-and-census
    p_st = sub.add_parser(
        'state-vital-and-census',
        help='Complete 50-state + DC database of vital registration start dates, state censuses, 1890 fire recovery & colonial playbooks',
    )
    p_st.add_argument('--state', default='', help='2-letter state code or full name (e.g., PA, MA, VA, NY, IA, DC)')
    p_st.add_argument('--list', action='store_true', help='List all 51 jurisdictions (50 states + DC) with summary metadata')
    p_st.add_argument('--year', type=int, default=None, help='Optional event year to audit against registration start dates, gaps & state censuses')
    p_st.add_argument('--output', required=True, help='Output JSON path')

    # 4. soundex-and-miracode
    p_sdx = sub.add_parser(
        'soundex-and-miracode',
        help='Compute NARA American Soundex, 1910 Census Miracode, NYSIIS & Daitch-Mokotoff Soundex codes',
    )
    p_sdx.add_argument('--surname', required=True, help='Surname to encode (e.g., Ashcraft, Cuthbertson, Kowalski)')
    p_sdx.add_argument('--output', required=True, help='Output JSON path')

    args = parser.parse_args()
    try:
        if args.command == 'nara-colonial-states':
            data = cmd_nara_colonial_states(args)
        elif args.command == 'ia-us-local':
            data = cmd_ia_us_local(args)
        elif args.command == 'state-vital-and-census':
            data = cmd_state_vital_and_census(args)
        elif args.command == 'soundex-and-miracode':
            data = cmd_soundex_and_miracode(args)
        else:
            sys.exit(1)
        write_output(data, args.output)
    except Exception as e:
        print(f'Error: {e}', file=sys.stderr)
        sys.exit(1)


if __name__ == '__main__':
    main()
