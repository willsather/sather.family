#!/usr/bin/env python3
# Copyright 2026 Jacob Cuthbertson (@ItsCuthulhu)
# Licensed under the Apache License, Version 2.0 (see LICENSE and NOTICE).
#
# /// script
# requires-python = ">=3.10"
# dependencies = []
# ///
"""CLI client for US Federal & State Vital/Census Bridges:
- NARA 1950 U.S. Census JSON Search & High-Res IIIF Page Download
  (https://1950census.archives.gov/api/search)
- Pennsylvania State Archives (PHMC) Scanned Death/Birth Index PDF
  O(log N) Binary-Search OCR (pdftoppm + tesseract)

Stdlib-only (shells out to pdftoppm/tesseract for PDF OCR), cross-process
file-locked 1 req/s rate limit, file-based JSON output.
"""

import argparse
import fcntl
import json
import os
import subprocess
import sys
import tempfile
import time
from urllib import error as urllib_error
from urllib import parse as urllib_parse
from urllib import request as urllib_request

LOCK_FILE = '/tmp/us_vital_census_ratelimit.lock'
MIN_INTERVAL = 1.0


class RateLimitError(Exception):
    """Raised on HTTP 429."""


def rate_limited_fetch(url: str, timeout: int = 30, retries: int = 3, binary: bool = False):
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
            headers={'User-Agent': 'Mozilla/5.0 (compatible; GenealogyBridgeCLI/1.0)', 'Accept': 'application/json'},
        )
        try:
            with urllib_request.urlopen(req, timeout=timeout) as resp:
                data = resp.read()
                return data if binary else data.decode('utf-8', errors='replace')
        except urllib_error.HTTPError as e:
            if e.code == 429:
                wait_s = 2 ** attempt
                if attempt == retries - 1:
                    raise RateLimitError(f'HTTP 429 from {url}') from e
                time.sleep(wait_s)
                continue
            if e.code >= 500:
                wait_s = 2 ** attempt
                if attempt == retries - 1:
                    raise RuntimeError(f'HTTP {e.code} from {url}') from e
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


def search_1950(state: str, county: str, name: str, ed: str, limit: int) -> dict:
    params = {'state': state, 'limit': str(limit)}
    if county:
        params['county'] = county
    if name:
        params['name'] = name
    if ed:
        params['ed'] = ed
    url = 'https://1950census.archives.gov/api/search?' + urllib_parse.urlencode(params)
    raw = json.loads(rate_limited_fetch(url))
    items = []
    for r in raw.get('results', [])[:limit]:
        img = r.get('image')
        iiif_url = ''
        if img:
            iiif_url = f'https://1950census.archives.gov/iiif/2/{urllib_parse.quote(img, safe="")}/full/2400,/0/default.jpg'
        items.append({
            'ed': r.get('ed'),
            'description': r.get('description'),
            'image': img,
            'iiif_url': iiif_url,
            'names': [x.get('name', '') for x in (r.get('names') or [])][:20],
            'transcribe': [x.get('name', '') for x in (r.get('transcribe') or [])][:20],
        })
    return {
        'archive': 'NARA 1950 U.S. Census API',
        'query_url': url,
        'total': raw.get('total', len(items)),
        'returned': len(items),
        'results': items,
    }


def download_1950_image(image_path: str, output_jpg: str) -> dict:
    iiif_url = f'https://1950census.archives.gov/iiif/2/{urllib_parse.quote(image_path, safe="")}/full/2400,/0/default.jpg'
    data = rate_limited_fetch(iiif_url, timeout=45, binary=True)
    with open(output_jpg, 'wb') as f:
        f.write(data)
    return {'iiif_url': iiif_url, 'saved_to': output_jpg, 'bytes': len(data)}


def ocr_pdf_page(pdf_path: str, page_num: int, dpi: int = 120) -> str:
    env = dict(os.environ)
    env['OMP_THREAD_LIMIT'] = '1'
    with tempfile.TemporaryDirectory() as td:
        prefix = os.path.join(td, 'pg')
        cmd = ['pdftoppm', '-png', '-r', str(dpi), '-f', str(page_num), '-l', str(page_num), pdf_path, prefix]
        subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        pngs = [os.path.join(td, f) for f in os.listdir(td) if f.endswith('.png')]
        if not pngs:
            return ''
        return subprocess.check_output(
            ['tesseract', pngs[0], 'stdout', '--psm', '6'],
            env=env,
            stderr=subprocess.DEVNULL,
            timeout=30,
        ).decode('utf-8', errors='replace')


def get_pdf_page_count(pdf_path: str) -> int:
    out = subprocess.check_output(['pdfinfo', pdf_path], stderr=subprocess.DEVNULL).decode('utf-8', errors='replace')
    for ln in out.splitlines():
        if ln.startswith('Pages:'):
            return int(ln.split(':', 1)[1].strip())
    raise RuntimeError(f'Could not determine page count for {pdf_path}')


def extract_page_surnames(txt: str) -> list[str]:
    """Extract plausible leading surnames from an alphabetical ledger OCR page."""
    skip = {'PENNSYLVANIA', 'DEATH', 'BIRTH', 'INDEX', 'PAGE', 'NAME', 'YEARS', 'YEAR', 'COMMONWEALTH', 'STATE', 'FILE', 'DATE'}
    words = []
    for ln in txt.splitlines():
        clean = ln.strip()
        if len(clean) < 8:
            continue
        parts = clean.split()
        if len(parts) < 3:
            continue
        tok = ''.join(c for c in parts[0].upper() if c.isalpha())
        if len(tok) >= 4 and tok not in skip:
            words.append(tok)
    return words


def binary_search_alpha_pdf(pdf_path: str, target_surname: str, window: int = 2) -> dict:
    """O(log N) binary search across an alphabetical scanned state vital-index PDF."""
    total_pages = get_pdf_page_count(pdf_path)
    target = target_surname.strip().upper()
    lo, hi = 1, total_pages
    probes = []
    best_page = 1

    while lo <= hi:
        mid = (lo + hi) // 2
        txt = ocr_pdf_page(pdf_path, mid, dpi=115)
        words = extract_page_surnames(txt)
        # Use median of top-7 / bottom-7 surnames to resist single-line OCR letter errors
        top = sorted(words[:7])
        bot = sorted(words[-7:])
        first_w = top[len(top) // 2] if top else ''
        last_w = bot[len(bot) // 2] if bot else ''
        probes.append({'page': mid, 'first': first_w, 'last': last_w, 'rows': len(words)})
        best_page = mid

        if not first_w:
            lo = mid + 1
            continue
        if target < first_w:
            hi = mid - 1
        elif last_w and target > last_w:
            lo = mid + 1
        else:
            break

    # Scan [best_page - window, best_page + window] for exact/prefix matches
    prefix = target[:5]
    hits = []
    start_p = max(1, best_page - window)
    end_p = min(total_pages, best_page + window)
    for pg in range(start_p, end_p + 1):
        txt = ocr_pdf_page(pdf_path, pg, dpi=125)
        for ln in txt.splitlines():
            if prefix in ln.upper():
                hits.append({'page': pg, 'line': ln.strip()})

    return {
        'pdf': pdf_path,
        'total_pages': total_pages,
        'target_surname': target,
        'probes': probes,
        'scanned_pages': [start_p, end_p],
        'hit_count': len(hits),
        'hits': hits,
    }


def write_output(data: dict, output_path: str):
    with open(output_path, 'w', encoding='utf-8') as f:
        json.dump(data, f, indent=2, ensure_ascii=False)
    print(f'Success! Data written to: {output_path}')


def main():
    parser = argparse.ArgumentParser(description='US 1950 Census & State Vital Index Bridge CLI')
    sub = parser.add_subparsers(dest='command', required=True)

    p_c50 = sub.add_parser('census1950', help='Search NARA 1950 US Census JSON API')
    p_c50.add_argument('--state', required=True, help='Two-letter US state code (e.g., PA)')
    p_c50.add_argument('--county', default='', help='County name (e.g., Philadelphia)')
    p_c50.add_argument('--name', default='', help='Surname or name query')
    p_c50.add_argument('--ed', default='', help='Optional Enumeration District (e.g., 51-684)')
    p_c50.add_argument('--limit', type=int, required=True, help='Maximum results to return')
    p_c50.add_argument('--output', required=True, help='Output JSON path')

    p_img = sub.add_parser('iiif-download', help='Download high-res 1950 Census IIIF scan')
    p_img.add_argument('--image', required=True, help='NARA image path from census1950 output')
    p_img.add_argument('--output-jpg', required=True, help='Destination JPG path')
    p_img.add_argument('--output', required=True, help='Output JSON metadata path')

    p_pdf = sub.add_parser('pdf-bsearch', help='O(log N) binary-search OCR on alphabetical scanned vital index PDF')
    p_pdf.add_argument('--pdf', required=True, help='Local path to scanned PDF index (e.g., PHMC D-75_M-N-O.pdf)')
    p_pdf.add_argument('--surname', required=True, help='Target surname to locate')
    p_pdf.add_argument('--window', type=int, default=2, help='Adjacent pages to scan around hit (default 2)')
    p_pdf.add_argument('--output', required=True, help='Output JSON path')

    args = parser.parse_args()
    try:
        if args.command == 'census1950':
            data = search_1950(args.state, args.county, args.name, args.ed, args.limit)
        elif args.command == 'iiif-download':
            data = download_1950_image(args.image, args.output_jpg)
        elif args.command == 'pdf-bsearch':
            data = binary_search_alpha_pdf(args.pdf, args.surname, args.window)
        else:
            sys.exit(1)
        write_output(data, args.output)
    except Exception as e:
        print(f'Error: {e}', file=sys.stderr)
        sys.exit(1)


if __name__ == '__main__':
    main()
