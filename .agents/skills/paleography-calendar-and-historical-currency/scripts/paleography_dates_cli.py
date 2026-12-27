#!/usr/bin/env python3
# Copyright 2026 Jacob Cuthbertson (@ItsCuthulhu)
# Licensed under the Apache License, Version 2.0 (see LICENSE and NOTICE).
#
# /// script
# requires-python = ">=3.10"
# dependencies = []
# ///
"""Stdlib-only CLI for Paleography, Historical Calendars & Historical Currency.

Subcommands:
  convert-calendar    Exact bidirectional conversion across Gregorian, Julian (w/ Lady Day
                      double-dating & jurisdiction timelines), Quaker, French Republican
                      (An I-An XIV), and Hebrew (Dershowitz-Reingold) calendars.
  decode-archaic-term Fuzzy/substring lookup across a 165+ entry lexicon of archaic causes
                      of death, historic occupations, kinship/legal traps, parish Latin,
                      and court/probate/land terms.
  est-birth-window    Compute exact [earliest_birth, latest_birth] intervals across vital &
                      census events (w/ US 1790-1950 & UK 1841-1921 Census Day lookup and
                      automatic UK 1841 age-rounding widening), intersection, & outliers.
  currency-convert    Exact pre-decimal British £/s/d/farthing/guinea/mark arithmetic plus
                      order-of-magnitude historical wage & probate-tier contextualization.

100% Python 3.10+ stdlib-only (dependencies = []), UTF-8 JSON output.
"""

from __future__ import annotations

import argparse
import datetime as dt
import difflib
import json
import os
import re
import sys
import unicodedata
from fractions import Fraction
from typing import Any


# =============================================================================
# Helpers
# =============================================================================

def strip_accents(text: str) -> str:
    nfkd = unicodedata.normalize('NFKD', text)
    return ''.join(ch for ch in nfkd if not unicodedata.combining(ch))


def write_output(data: dict[str, Any], path: str | None) -> None:
    if path:
        out_abs = os.path.abspath(path)
        os.makedirs(os.path.dirname(out_abs), exist_ok=True)
        with open(out_abs, 'w', encoding='utf-8') as f:
            json.dump(data, f, ensure_ascii=False, indent=2)
            f.write('\n')
        print(f'Wrote {path}')
    else:
        print(json.dumps(data, ensure_ascii=False, indent=2))


# =============================================================================
# 1. Calendar Math: JDN, Julian/Gregorian, Lady Day, Jurisdictions
# =============================================================================

MONTH_NAMES: dict[str, int] = {
    'jan': 1, 'january': 1, 'januarii': 1, 'januarius': 1,
    'feb': 2, 'february': 2, 'februarii': 2, 'februarius': 2,
    'mar': 3, 'march': 3, 'martii': 3, 'martius': 3,
    'apr': 4, 'april': 4, 'aprilis': 4,
    'may': 5, 'maii': 5, 'maius': 5,
    'jun': 6, 'june': 6, 'junii': 6, 'junius': 6,
    'jul': 7, 'july': 7, 'julii': 7, 'julius': 7,
    'aug': 8, 'august': 8, 'augusti': 8, 'augustus': 8,
    'sep': 9, 'sept': 9, 'september': 9, 'septembris': 9, '7ber': 9, '7bris': 9,
    'oct': 10, 'october': 10, 'octobris': 10, '8ber': 10, '8bris': 10,
    'nov': 11, 'november': 11, 'novembris': 11, '9ber': 11, '9bris': 11,
    'dec': 12, 'december': 12, 'decembris': 12, '10ber': 12, 'xber': 12, 'xbris': 12,
}

MONTH_FULL = [
    '', 'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
]

WEEKDAYS_FROM_JDN = [
    'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'
]


def is_gregorian_leap(y: int) -> bool:
    return (y % 4 == 0 and y % 100 != 0) or (y % 400 == 0)


def is_julian_leap(y: int) -> bool:
    return y % 4 == 0


def days_in_month(y: int, m: int, julian: bool = False) -> int:
    if m in (1, 3, 5, 7, 8, 10, 12):
        return 31
    if m in (4, 6, 9, 11):
        return 30
    if m == 2:
        leap = is_julian_leap(y) if julian else is_gregorian_leap(y)
        return 29 if leap else 28
    raise ValueError(f'Invalid month {m}')


def validate_ymd(y: int, m: int, d: int, julian: bool = False) -> None:
    if not (1 <= m <= 12):
        raise ValueError(f'Invalid month {m}; must be 1..12')
    dim = days_in_month(y, m, julian=julian)
    if not (1 <= d <= dim):
        cal_name = 'Julian' if julian else 'Gregorian'
        raise ValueError(f'Invalid day {d} for {MONTH_FULL[m]} {y} ({cal_name}, max {dim})')


def gregorian_to_jdn(y: int, m: int, d: int) -> int:
    a = (14 - m) // 12
    y_adj = y + 4800 - a
    m_adj = m + 12 * a - 3
    return d + (153 * m_adj + 2) // 5 + 365 * y_adj + y_adj // 4 - y_adj // 100 + y_adj // 400 - 32045


def jdn_to_gregorian(jdn: int) -> tuple[int, int, int]:
    a = jdn + 32044
    b = (4 * a + 3) // 146097
    c = a - (146097 * b) // 4
    d = (4 * c + 3) // 1461
    e = c - (1461 * d) // 4
    m = (5 * e + 2) // 153
    day = e - (153 * m + 2) // 5 + 1
    month = m + 3 - 12 * (m // 10)
    year = 100 * b + d - 4800 + (m // 10)
    return year, month, day


def julian_to_jdn(y: int, m: int, d: int) -> int:
    a = (14 - m) // 12
    y_adj = y + 4800 - a
    m_adj = m + 12 * a - 3
    return d + (153 * m_adj + 2) // 5 + 365 * y_adj + y_adj // 4 - 32083


def jdn_to_julian(jdn: int) -> tuple[int, int, int]:
    c = jdn + 32082
    d = (4 * c + 3) // 1461
    e = c - (1461 * d) // 4
    m = (5 * e + 2) // 153
    day = e - (153 * m + 2) // 5 + 1
    month = m + 3 - 12 * (m // 10)
    year = d - 4800 + (m // 10)
    return year, month, day


def jdn_to_rd(jdn: int) -> int:
    return jdn - 1721425


def rd_to_jdn(rd: int) -> int:
    return rd + 1721425


def jdn_weekday(jdn: int) -> str:
    return WEEKDAYS_FROM_JDN[jdn % 7]


def fmt_ymd(y: int, m: int, d: int) -> str:
    return f'{y:04d}-{m:02d}-{d:02d}'


def julian_gregorian_day_offset(jy: int, jm: int, jd: int) -> int:
    """Exact (Gregorian date - Julian date) day offset at Julian (jy, jm, jd)."""
    jdn = julian_to_jdn(jy, jm, jd)
    if jm == 2 and jd == 29 and not is_gregorian_leap(jy):
        # 1700-02-29 Julian -> 1700-03-11 Gregorian (+11 relative to Feb 29)
        return jdn - gregorian_to_jdn(jy, 2, 28) - 1
    return jdn - gregorian_to_jdn(jy, jm, jd)


def resolve_double_year(ya: int, suffix: str) -> int:
    if len(suffix) == 4:
        return int(suffix)
    if len(suffix) == 2:
        century = (ya // 100) * 100
        cand = century + int(suffix)
        return cand if cand >= ya else cand + 100
    if len(suffix) == 1:
        decade = (ya // 10) * 10
        cand = decade + int(suffix)
        return cand if cand >= ya else cand + 10
    raise ValueError(f'Invalid double-year suffix /{suffix}')


def parse_standard_date(date_str: str) -> tuple[int, int | None, int, int]:
    """Parse YYYY-MM-DD, YYYY/YY-MM-DD, DD-MM-YYYY, DD Mon YYYY(/YY), Mon DD YYYY(/YY)."""
    s = re.sub(r'\s+', ' ', date_str.strip())

    # 1. YYYY(/YY)-MM-DD
    m = re.match(r'^(\d{4})(?:/(\d{1,4}))?[-/.](\d{1,2})[-/.](\d{1,2})$', s)
    if m:
        ya = int(m.group(1))
        yb = resolve_double_year(ya, m.group(2)) if m.group(2) else None
        return ya, yb, int(m.group(3)), int(m.group(4))

    # 2. DD-MM-YYYY(/YY) or DD/MM/YYYY(/YY)
    m = re.match(r'^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})(?:/(\d{1,4}))?$', s)
    if m:
        d, mon, ya = int(m.group(1)), int(m.group(2)), int(m.group(3))
        yb = resolve_double_year(ya, m.group(4)) if m.group(4) else None
        return ya, yb, mon, d

    # 3. DD Mon YYYY(/YY)
    m = re.match(r'^(\d{1,2})(?:st|nd|rd|th)?\s+([A-Za-z0-9]+)\.?,?\s+(\d{4})(?:/(\d{1,4}))?$', s, re.I)
    if m:
        d = int(m.group(1))
        mk = m.group(2).lower().rstrip('.')
        if mk not in MONTH_NAMES:
            raise ValueError(f'Unrecognized month {m.group(2)!r} in {date_str!r}')
        ya = int(m.group(3))
        yb = resolve_double_year(ya, m.group(4)) if m.group(4) else None
        return ya, yb, MONTH_NAMES[mk], d

    # 4. Mon DD, YYYY(/YY)
    m = re.match(r'^([A-Za-z0-9]+)\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})(?:/(\d{1,4}))?$', s, re.I)
    if m:
        mk = m.group(1).lower().rstrip('.')
        if mk not in MONTH_NAMES:
            raise ValueError(f'Unrecognized month {m.group(1)!r} in {date_str!r}')
        d = int(m.group(2))
        ya = int(m.group(3))
        yb = resolve_double_year(ya, m.group(4)) if m.group(4) else None
        return ya, yb, MONTH_NAMES[mk], d

    raise ValueError(
        f'Unsupported date format {date_str!r}. Examples: "1732-02-11", "1731/32-02-11", '
        '"11 Feb 1731/32", "14 May 1948", "15-11-1742".'
    )


JURISDICTION_PROFILES: dict[str, dict[str, Any]] = {
    'england': {
        'label': 'England, Wales, Ireland & British North American Colonies',
        'jan1_transition': '1752-01-01 (previously Lady Day, 25 March; 1751 had no Jan 1–Mar 24)',
        'gregorian_last_julian': (1752, 9, 2),
        'gregorian_first_gregorian': (1752, 9, 14),
        'days_skipped': 11,
        'notes': (
            'Under the Calendar (New Style) Act 1750: 24 Mar 1750/1 was followed by 25 Mar 1751; '
            '31 Dec 1751 by 1 Jan 1752; and Wed 2 Sep 1752 OS by Thu 14 Sep 1752 NS (11 days skipped).'
        ),
    },
    'scotland': {
        'label': 'Scotland',
        'jan1_transition': '1600-01-01 (Act of Privy Council, Dec 1599)',
        'gregorian_last_julian': (1752, 9, 2),
        'gregorian_first_gregorian': (1752, 9, 14),
        'days_skipped': 11,
        'notes': (
            'Scotland switched New Year from 25 March to 1 January in 1600 (152 years before England), '
            'so Scottish Jan–Mar dates 1600–1752 do NOT carry a +1 Lady Day year shift, though Scotland '
            'kept the Julian day count until Wed 2 Sep 1752 OS -> Thu 14 Sep 1752 NS.'
        ),
    },
    'catholic-europe': {
        'label': 'Catholic Europe (Italy, Spain, Portugal, Poland-Lithuania; France Dec 1582; Catholic Low Countries)',
        'jan1_transition': 'Varied by region (generally 1 Jan by late 16th century, though Easter/Christmas/Annunciation styles persisted locally)',
        'gregorian_last_julian': (1582, 10, 4),
        'gregorian_first_gregorian': (1582, 10, 15),
        'days_skipped': 10,
        'notes': (
            'Papal bull Inter gravissimas: Thu 4 Oct 1582 OS -> Fri 15 Oct 1582 NS (10 days skipped). '
            'France switched 9 Dec -> 20 Dec 1582; Catholic German states 1583–1585; Hungary 1587.'
        ),
    },
    'protestant-germany': {
        'label': 'Protestant German States, Denmark-Norway & Protestant Dutch Provinces / Swiss Cantons',
        'jan1_transition': '16th century (generally 1 Jan)',
        'gregorian_last_julian': (1700, 2, 18),
        'gregorian_first_gregorian': (1700, 3, 1),
        'days_skipped': 10,
        'notes': (
            'Protestant German Empire & Denmark-Norway switched from 18 Feb 1700 OS directly to 1 Mar 1700 NS '
            '(skipping 19–28 Feb 1700; 1700 was a Julian leap year so 18 Feb OS + 11 = 1 Mar NS). '
            'Protestant Dutch provinces (Gelderland, Utrecht, Overijssel, Friesland, Groningen, Drenthe) '
            'and Protestant Swiss cantons transitioned between Jul 1700 and Jan 1701.'
        ),
    },
    'sweden': {
        'label': 'Sweden (including Finland until 1809)',
        'jan1_transition': '16th century (1 Jan)',
        'gregorian_last_julian': (1753, 2, 17),
        'gregorian_first_gregorian': (1753, 3, 1),
        'days_skipped': 11,
        'notes': (
            'UNIQUE SWEDISH CALENDAR (1700–1712): Sweden skipped Feb 29, 1700 to drift gradually toward Gregorian, '
            'but kept leap days in 1704 and 1708, leaving it 1 day ahead of Julian and 10 behind Gregorian. '
            'Charles XII reverted to Julian by inserting February 30, 1712 (1712-02-30 Swedish = 1712-02-29 Julian '
            '= 1712-03-11 Gregorian). Sweden finally adopted Gregorian on 17 Feb 1753 OS -> 1 Mar 1753 NS.'
        ),
    },
    'russia': {
        'label': 'Russian Empire / Soviet Russia',
        'jan1_transition': '1700-01-01 (Peter the Great; pre-1700 used Byzantine Anno Mundi starting 1 Sept)',
        'gregorian_last_julian': (1918, 1, 31),
        'gregorian_first_gregorian': (1918, 2, 14),
        'days_skipped': 13,
        'notes': (
            'Russia used the Julian calendar until Wed 31 Jan 1918 OS, followed by Thu 14 Feb 1918 NS '
            '(13 days skipped). Pre-1700 Muscovite records used Anno Mundi (AM - 5508 for Jan–Aug; AM - 5509 for Sept–Dec).'
        ),
    },
    'greece': {
        'label': 'Greece',
        'jan1_transition': '1 Jan',
        'gregorian_last_julian': (1923, 2, 15),
        'gregorian_first_gregorian': (1923, 3, 1),
        'days_skipped': 13,
        'notes': (
            'Last European country to adopt the Gregorian civil calendar: Thu 15 Feb 1923 OS -> '
            'Fri 1 Mar 1923 NS (13 days skipped).'
        ),
    },
}


# =============================================================================
# 2. Quaker Calendar
# =============================================================================

ORDINAL_WORDS: dict[str, int] = {
    'first': 1, '1st': 1, 'i': 1,
    'second': 2, '2nd': 2, 'ii': 2,
    'third': 3, '3rd': 3, 'iii': 3,
    'fourth': 4, '4th': 4, 'iv': 4,
    'fifth': 5, '5th': 5, 'v': 5,
    'sixth': 6, '6th': 6, 'vi': 6,
    'seventh': 7, '7th': 7, 'vii': 7,
    'eighth': 8, '8th': 8, 'viii': 8,
    'ninth': 9, '9th': 9, 'ix': 9,
    'tenth': 10, '10th': 10, 'x': 10,
    'eleventh': 11, '11th': 11, 'xi': 11,
    'twelfth': 12, '12th': 12, 'xii': 12,
}

ORDINAL_SUFFIX = {
    1: '1st', 2: '2nd', 3: '3rd', 4: '4th', 5: '5th', 6: '6th',
    7: '7th', 8: '8th', 9: '9th', 10: '10th', 11: '11th', 12: '12th',
}


def _parse_quaker_month_token(tok: str) -> int:
    t = tok.strip().lower().rstrip('.')
    t = re.sub(r'(?:mo|mos|month|m)$', '', t).strip()
    if t.isdigit():
        m = int(t)
        if 1 <= m <= 12:
            return m
    if t in ORDINAL_WORDS:
        return ORDINAL_WORDS[t]
    m_ord = re.match(r'^(\d{1,2})(?:st|nd|rd|th)$', t)
    if m_ord:
        m = int(m_ord.group(1))
        if 1 <= m <= 12:
            return m
    raise ValueError(f'Unrecognized Quaker month token {tok!r}; expected 1..12, 1st..12th, First..Twelfth, or i..xii.')


def parse_quaker_date(date_str: str) -> tuple[int, int | None, int, int]:
    """Parse Quaker ordinal date into (quaker_year_a, quaker_year_b_or_None, q_month_1_to_12, day)."""
    s = re.sub(r'\s+', ' ', date_str.strip())

    # Pattern A: "15th 11th mo 1742" or "15th of 11th month 1742/3" or "15 xi 1742"
    m = re.match(
        r'^(\d{1,2})(?:st|nd|rd|th)?(?:\s+of)?\s+(?:the\s+)?([A-Za-z0-9]+)\s*(?:mo\.?|mos\.?|month|m\.?)?\s*,?\s*(\d{4})(?:/(\d{1,4}))?$',
        s,
        re.I,
    )
    if m:
        day = int(m.group(1))
        q_month = _parse_quaker_month_token(m.group(2))
        ya = int(m.group(3))
        yb = resolve_double_year(ya, m.group(4)) if m.group(4) else None
        return ya, yb, q_month, day

    # Pattern B: "11th mo 15, 1742"
    m = re.match(
        r'^([A-Za-z0-9]+)\s*(?:mo\.?|mos\.?|month|m\.?)\s+(\d{1,2})(?:st|nd|rd|th)?,?\s*(\d{4})(?:/(\d{1,4}))?$',
        s,
        re.I,
    )
    if m:
        q_month = _parse_quaker_month_token(m.group(1))
        day = int(m.group(2))
        ya = int(m.group(3))
        yb = resolve_double_year(ya, m.group(4)) if m.group(4) else None
        return ya, yb, q_month, day

    # Pattern C: "15-11-1742" or "15/11/1742" (DD-MM-YYYY)
    m = re.match(r'^(\d{1,2})[-/](\d{1,2})[-/](\d{4})(?:/(\d{1,4}))?$', s)
    if m:
        day, q_month, ya = int(m.group(1)), int(m.group(2)), int(m.group(3))
        yb = resolve_double_year(ya, m.group(4)) if m.group(4) else None
        return ya, yb, q_month, day

    # Pattern D: "1742-11-15" (YYYY-MM-DD)
    m = re.match(r'^(\d{4})(?:/(\d{1,4}))?[-/](\d{1,2})[-/](\d{1,2})$', s)
    if m:
        ya = int(m.group(1))
        yb = resolve_double_year(ya, m.group(2)) if m.group(2) else None
        q_month, day = int(m.group(3)), int(m.group(4))
        return ya, yb, q_month, day

    raise ValueError(
        f'Could not parse Quaker date {date_str!r}. Examples: "15th 11th mo 1742", '
        '"15-11-1742", "3rd 1st mo 1752", "15 xi 1742/3".'
    )


def convert_quaker_date(date_str: str) -> dict[str, Any]:
    ya, yb, q_month, day = parse_quaker_date(date_str)
    if not (1 <= q_month <= 12):
        raise ValueError(f'Quaker month must be 1..12; got {q_month}')

    warnings: list[str] = []

    if ya < 1752:
        # Old Style Quaker: 1st mo = March .. 10th mo = Dec, 11th mo = Jan, 12th mo = Feb
        cal_month = ((q_month + 1) % 12) + 1  # 1->3(Mar), 10->12(Dec), 11->1(Jan), 12->2(Feb)
        if q_month in (11, 12):
            if ya == 1751 and yb is None:
                warnings.append(
                    '1751 QUAKER 10-MONTH YEAR TRAP: Under the 1751 London/Philadelphia Yearly Meeting '
                    'calendar reform, 1751 ran only from 1st Month (March 1751) through 10th Month (December 1751); '
                    '11th and 12th months 1751 were eliminated because 1st Month 1752 became January 1752. '
                    'Interpreting as Jan/Feb 1751/52 (i.e. historical Jan/Feb 1752).'
                )
            os_year = ya
            hist_year = yb if yb is not None else ya + 1
        elif q_month == 1 and day <= 24:
            os_year = ya
            if yb is not None:
                hist_year = yb
            else:
                hist_year = ya
                warnings.append(
                    f'MARCH 1–24 QUAKER AMBIGUITY: Pre-1752 Quaker 1st Month = March. Technically Lady Day '
                    f'(25 March) incremented the English legal year, so "{day} 1st mo {ya}" could mean '
                    f'{ya}/{str(ya + 1)[-2:]} (historical March {ya + 1}), though many Quaker clerks already '
                    f'incremented the year on 1st of 1st Month (March {ya}). Verify neighboring meeting entries!'
                )
        else:
            os_year = ya
            hist_year = yb if yb is not None else ya

        validate_ymd(hist_year, cal_month, day, julian=True)
        jdn = julian_to_jdn(hist_year, cal_month, day)
        gy, gm, gd = jdn_to_gregorian(jdn)
        offset = julian_gregorian_day_offset(hist_year, cal_month, day)

        return {
            'input': date_str,
            'source_calendar': 'quaker',
            'quaker_parsed': f'{day} {ORDINAL_SUFFIX[q_month]} mo {ya}' + (f'/{str(yb)[-2:]}' if yb else ''),
            'quaker_regime': 'Pre-1752 Old Style (1st mo = March, 11th mo = January, 12th mo = February)',
            'old_style_legal_year': os_year,
            'historical_year': hist_year,
            'double_dated_notation': f'{os_year}/{str(hist_year)[-2:]}' if os_year != hist_year else None,
            'julian_date': fmt_ymd(hist_year, cal_month, day),
            'julian_formatted': f'{day} {MONTH_FULL[cal_month]} {os_year}' + (f'/{str(hist_year)[-2:]}' if os_year != hist_year else '') + ' (OS)',
            'gregorian_date': fmt_ymd(gy, gm, gd),
            'gregorian_formatted': f'{gd} {MONTH_FULL[gm]} {gy} (NS)',
            'julian_gregorian_offset_days': offset,
            'weekday': jdn_weekday(jdn),
            'julian_day_number': jdn,
            'transition_note': (
                'Effective 1 January 1752, British & Colonial Friends shifted 1st Month from March to January '
                'and on 14 September 1752 adopted the Gregorian day count (skipping Sept 3–13, 1752).'
            ),
            'warnings': warnings,
        }

    # Year >= 1752: 1st mo = January .. 12th mo = December
    cal_month = q_month
    hist_year = yb if yb is not None else ya

    if hist_year == 1752 and cal_month == 9 and 3 <= day <= 13:
        raise ValueError(
            'INVALID QUAKER/BRITISH DATE: Sept 3–13, 1752 did not exist in Britain or the American Colonies '
            '(Wed 2nd 9th mo 1752 OS was followed directly by Thu 14th 9th mo 1752 NS).'
        )

    is_1752_pre_sep14 = (hist_year == 1752 and (cal_month < 9 or (cal_month == 9 and day <= 2)))
    if is_1752_pre_sep14:
        validate_ymd(hist_year, cal_month, day, julian=True)
        jdn = julian_to_jdn(hist_year, cal_month, day)
        gy, gm, gd = jdn_to_gregorian(jdn)
        offset = julian_gregorian_day_offset(hist_year, cal_month, day)
        warnings.append(
            '1752 INTERIM WINDOW (Jan 1 – Sep 2, 1752): In 1752, 1st Month had ALREADY shifted to January, '
            'but Britain & the Colonies were still 11 days behind on the Julian calendar until 14 Sep 1752!'
        )
        regime = '1752 Interim (1st mo = January, still Julian until 14 Sep 1752)'
        jul_iso = fmt_ymd(hist_year, cal_month, day)
        greg_iso = fmt_ymd(gy, gm, gd)
    else:
        validate_ymd(hist_year, cal_month, day, julian=False)
        jdn = gregorian_to_jdn(hist_year, cal_month, day)
        jy, jm, jd = jdn_to_julian(jdn)
        offset = julian_gregorian_day_offset(jy, jm, jd)
        regime = 'Post-14 Sep 1752 New Style (1st mo = January, Gregorian)'
        jul_iso = fmt_ymd(jy, jm, jd)
        greg_iso = fmt_ymd(hist_year, cal_month, day)

    return {
        'input': date_str,
        'source_calendar': 'quaker',
        'quaker_parsed': f'{day} {ORDINAL_SUFFIX[q_month]} mo {hist_year}',
        'quaker_regime': regime,
        'historical_year': hist_year,
        'julian_date': jul_iso,
        'gregorian_date': greg_iso,
        'julian_gregorian_offset_days': offset,
        'weekday': jdn_weekday(jdn),
        'julian_day_number': jdn,
        'transition_note': (
            'Beginning 1752, Quaker 1st Month = January (1751 had only 10 months: Mar–Dec); '
            'from 14 Sep 1752 onward, days match the Gregorian calendar.'
        ),
        'warnings': warnings,
    }


def jdn_to_quaker_summary(jdn: int) -> dict[str, Any]:
    """Express a JDN in Quaker notation (Old Style pre-1752, Interim 1752, New Style post-Sep 14 1752)."""
    gy, gm, gd = jdn_to_gregorian(jdn)
    jy, jm, jd = jdn_to_julian(jdn)
    sep14_1752_jdn = gregorian_to_jdn(1752, 9, 14)
    jan1_1752_jul_jdn = julian_to_jdn(1752, 1, 1)

    if jdn < jan1_1752_jul_jdn:
        # Old Style Julian, 1st mo = March
        q_mo = ((jm - 3) % 12) + 1
        if jm in (1, 2) or (jm == 3 and jd <= 24):
            q_yr_str = f'{jy - 1}/{str(jy)[-2:]}'
        else:
            q_yr_str = str(jy)
        return {
            'formatted': f'{jd} {ORDINAL_SUFFIX[q_mo]} mo {q_yr_str} (OS)',
            'month_ordinal': q_mo,
            'day': jd,
            'note': 'Pre-1752 Old Style (1st mo = March; Lady Day 25 Mar New Year)',
        }
    if jdn < sep14_1752_jdn:
        return {
            'formatted': f'{jd} {ORDINAL_SUFFIX[jm]} mo {jy} (1752 Julian)',
            'month_ordinal': jm,
            'day': jd,
            'note': '1752 Interim (1st mo = Jan, Julian day count prior to 14 Sep 1752)',
        }
    return {
        'formatted': f'{gd} {ORDINAL_SUFFIX[gm]} mo {gy} (NS)',
        'month_ordinal': gm,
        'day': gd,
        'note': 'Post-14 Sep 1752 New Style (1st mo = Jan, Gregorian)',
    }


# =============================================================================
# 3. French Republican Calendar (An I - An XIV: 1792-09-22 to 1805-12-31)
# =============================================================================

REP_EPOCH_JDN = gregorian_to_jdn(1792, 9, 22)
REP_END_JDN = gregorian_to_jdn(1805, 12, 31)
REP_LEAP_YEARS = {3, 7, 11}  # Historical astronomical equinox Annees sextiles

ROMAN_YEARS = {
    1: 'I', 2: 'II', 3: 'III', 4: 'IV', 5: 'V', 6: 'VI', 7: 'VII',
    8: 'VIII', 9: 'IX', 10: 'X', 11: 'XI', 12: 'XII', 13: 'XIII', 14: 'XIV',
}
ROMAN_TO_INT = {v: k for k, v in ROMAN_YEARS.items()}

REP_MONTHS = [
    (1, 'Vendémiaire', 'Autumn'),
    (2, 'Brumaire', 'Autumn'),
    (3, 'Frimaire', 'Autumn'),
    (4, 'Nivôse', 'Winter'),
    (5, 'Pluviôse', 'Winter'),
    (6, 'Ventôse', 'Winter'),
    (7, 'Germinal', 'Spring'),
    (8, 'Floréal', 'Spring'),
    (9, 'Prairial', 'Spring'),
    (10, 'Messidor', 'Summer'),
    (11, 'Thermidor', 'Summer'),
    (12, 'Fructidor', 'Summer'),
    (13, 'Jours Complémentaires', 'Epagomenal'),
]

SANSCULOTTIDES = {
    1: 'Jour de la Vertu',
    2: 'Jour du Génie',
    3: 'Jour du Travail',
    4: "Jour de l'Opinion",
    5: 'Jour des Récompenses',
    6: 'Jour de la Révolution',
}


def rep_year_length(rep_year: int) -> int:
    return 366 if rep_year in REP_LEAP_YEARS else 365


def rep_to_jdn(rep_year: int, month: int, day: int) -> int:
    if not (1 <= rep_year <= 14):
        raise ValueError(f'Republican year must be 1..14 (An I..An XIV); got {rep_year}')
    if not (1 <= month <= 13):
        raise ValueError(f'Republican month must be 1..13; got {month}')
    if month <= 12:
        if not (1 <= day <= 30):
            raise ValueError(f'{REP_MONTHS[month - 1][1]} has days 1..30; got {day}')
    else:
        max_c = 6 if rep_year in REP_LEAP_YEARS else 5
        if not (1 <= day <= max_c):
            raise ValueError(f'An {ROMAN_YEARS[rep_year]} has {max_c} Jours Complémentaires; got {day}')
    offset = sum(rep_year_length(y) for y in range(1, rep_year)) + (month - 1) * 30 + (day - 1)
    jdn = REP_EPOCH_JDN + offset
    if jdn > REP_END_JDN:
        gy, gm, gd = jdn_to_gregorian(jdn)
        raise ValueError(
            f'Date {fmt_ymd(gy, gm, gd)} falls after 10 Nivôse An XIV (1805-12-31), when the Republican calendar was abolished.'
        )
    return jdn


def jdn_to_rep(jdn: int) -> dict[str, Any] | None:
    if jdn < REP_EPOCH_JDN or jdn > REP_END_JDN:
        return None
    rem = jdn - REP_EPOCH_JDN
    ry = 1
    while ry <= 14:
        ylen = rep_year_length(ry)
        if rem < ylen:
            break
        rem -= ylen
        ry += 1
    rm = (rem // 30) + 1
    rd = (rem % 30) + 1
    roman = ROMAN_YEARS[ry]
    m_name = REP_MONTHS[rm - 1][1]
    comp = SANSCULOTTIDES.get(rd) if rm == 13 else None
    day_str = '1er' if rd == 1 else str(rd)
    formatted = (
        f'{day_str} Jour Complémentaire ({comp}) An {roman}'
        if rm == 13
        else f'{day_str} {m_name} An {roman}'
    )
    return {
        'formatted': formatted,
        'year': ry,
        'year_roman': f'An {roman}',
        'is_annee_sextile': ry in REP_LEAP_YEARS,
        'month': rm,
        'month_name': m_name,
        'day': rd,
        'complementary_day_name': comp,
    }


def parse_republican_date(raw: str) -> tuple[int, int, int]:
    cleaned = strip_accents(raw.strip()).lower()
    cleaned = re.sub(r'\s+', ' ', cleaned)

    # Numeric format: An II-11-09 or 2-11-09
    m_num = re.match(r'^(?:an\s+)?([ivx]+|\d{1,2})[-/](\d{1,2})[-/](\d{1,2})$', cleaned)
    if m_num:
        yt = m_num.group(1).upper()
        ry = int(yt) if yt.isdigit() else ROMAN_TO_INT.get(yt, 0)
        if not (1 <= ry <= 14):
            raise ValueError(f'Invalid Republican year {yt!r}')
        return ry, int(m_num.group(2)), int(m_num.group(3))

    ym = re.search(r'(?:\ban\s+)([ivx]+|\d{1,2})\b\s*$', cleaned)
    if not ym:
        raise ValueError(f'Could not parse Republican year ("An I".."An XIV") in {raw!r}')
    yt = ym.group(1).upper()
    if yt.isdigit():
        ry = int(yt)
    elif yt in ROMAN_TO_INT:
        ry = ROMAN_TO_INT[yt]
    else:
        raise ValueError(f'Invalid Republican year token {yt!r}')

    head = cleaned[:ym.start()].strip()
    for cday, cname in SANSCULOTTIDES.items():
        if strip_accents(cname).lower() in head:
            return ry, 13, cday

    dm = re.match(r'^(\d{1,2})(?:er|e|eme|st|nd|rd|th)?\s+(.+)$', head)
    if not dm:
        raise ValueError(f'Could not parse day and month in {raw!r}')
    day = int(dm.group(1))
    mt = dm.group(2).strip()
    aliases = {
        'vendemiaire': 1, 'brumaire': 2, 'frimaire': 3,
        'nivose': 4, 'pluviose': 5, 'ventose': 6,
        'germinal': 7, 'floreal': 8, 'prairial': 9,
        'messidor': 10, 'thermidor': 11, 'fructidor': 12,
        'sansculottide': 13, 'sansculottides': 13, 'sans-culottide': 13, 'sans-culottides': 13,
        'jour complementaire': 13, 'jours complementaires': 13, 'complementaire': 13,
    }
    month = aliases.get(mt)
    if month is None:
        for k, v in aliases.items():
            if mt.startswith(k):
                month = v
                break
    if month is None:
        raise ValueError(f'Unrecognized French Republican month {mt!r} in {raw!r}')
    return ry, month, day


# =============================================================================
# 4. Hebrew Calendar (Dershowitz-Reingold Arithmetic Algorithm)
# =============================================================================

HEBREW_EPOCH_RD = -1373427  # Rata Die of 1 Tishrei 1 AM (rd 1 = 0001-01-01 Gregorian)

HEBREW_MONTH_NAMES: dict[int, str] = {
    1: 'Nisan', 2: 'Iyar', 3: 'Sivan', 4: 'Tammuz', 5: 'Av', 6: 'Elul',
    7: 'Tishrei', 8: 'Cheshvan', 9: 'Kislev', 10: 'Tevet', 11: 'Shevat',
    12: 'Adar', 13: 'Adar II',
}

HEBREW_MONTH_ALIASES: dict[str, int] = {
    'nisan': 1, 'nissan': 1,
    'iyar': 2, 'iyyar': 2,
    'sivan': 3, 'siwan': 3,
    'tammuz': 4, 'tamuz': 4,
    'av': 5, 'ab': 5,
    'elul': 6,
    'tishrei': 7, 'tishri': 7,
    'cheshvan': 8, 'heshvan': 8, 'marcheshvan': 8, 'marheshvan': 8, 'kheshvan': 8,
    'kislev': 9,
    'tevet': 10, 'teveth': 10, 'tebet': 10,
    'shevat': 11, 'shvat': 11, 'shebat': 11,
    'adar': 12, 'adar i': 12, 'adar 1': 12, 'adar alef': 12, 'adar aleph': 12, 'adar rishon': 12,
    'adar ii': 13, 'adar 2': 13, 'adar bet': 13, 'adar beth': 13, 'adar sheni': 13, 'veadar': 13, 've-adar': 13,
}


def is_hebrew_leap(y: int) -> bool:
    return ((7 * y + 1) % 19) < 7


def hebrew_elapsed_days(y: int) -> int:
    months = (235 * y - 234) // 19
    parts = 12084 + 13753 * months
    day = 29 * months + parts // 25920
    if (3 * (day + 1)) % 7 < 3:
        day += 1
    return day


def hebrew_new_year_delay(y: int) -> int:
    ny0 = hebrew_elapsed_days(y - 1)
    ny1 = hebrew_elapsed_days(y)
    ny2 = hebrew_elapsed_days(y + 1)
    if ny2 - ny1 == 356:
        return 2
    if ny1 - ny0 == 382:
        return 1
    return 0


def hebrew_new_year_rd(y: int) -> int:
    return HEBREW_EPOCH_RD + hebrew_elapsed_days(y) + hebrew_new_year_delay(y)


def hebrew_days_in_year(y: int) -> int:
    return hebrew_new_year_rd(y + 1) - hebrew_new_year_rd(y)


def hebrew_year_type(y: int) -> str:
    days = hebrew_days_in_year(y)
    rem = days % 10
    if rem == 3:
        return 'Deficient (Chaserah)'
    if rem == 4:
        return 'Regular (Kesidrah)'
    if rem == 5:
        return 'Complete (Shelemah)'
    return f'Unknown ({days} days)'


def last_day_of_hebrew_month(y: int, m: int) -> int:
    if m in (2, 4, 6, 10, 13):
        return 29
    if m == 12 and not is_hebrew_leap(y):
        return 29
    if m == 8 and (hebrew_days_in_year(y) % 10 != 5):
        return 29
    if m == 9 and (hebrew_days_in_year(y) % 10 == 3):
        return 29
    return 30


def hebrew_to_rd(y: int, m: int, d: int) -> int:
    if m < 1 or m > (13 if is_hebrew_leap(y) else 12):
        raise ValueError(
            f'Invalid Hebrew month {m} for year {y} (leap={is_hebrew_leap(y)})'
        )
    max_d = last_day_of_hebrew_month(y, m)
    if not (1 <= d <= max_d):
        m_name = 'Adar I' if (m == 12 and is_hebrew_leap(y)) else HEBREW_MONTH_NAMES[m]
        raise ValueError(f'Hebrew month {m_name} {y} has {max_d} days; got {d}')

    rd = hebrew_new_year_rd(y) + d - 1
    if m < 7:
        last_m = 13 if is_hebrew_leap(y) else 12
        for mm in range(7, last_m + 1):
            rd += last_day_of_hebrew_month(y, mm)
        for mm in range(1, m):
            rd += last_day_of_hebrew_month(y, mm)
    else:
        for mm in range(7, m):
            rd += last_day_of_hebrew_month(y, mm)
    return rd


def rd_to_hebrew(rd: int) -> tuple[int, int, int]:
    approx = (rd - HEBREW_EPOCH_RD) * 98496 // 35975351
    year = approx - 1
    while hebrew_new_year_rd(year + 1) <= rd:
        year += 1
    start_m = 1 if rd >= hebrew_to_rd(year, 1, 1) else 7
    month = start_m
    while rd > hebrew_to_rd(year, month, last_day_of_hebrew_month(year, month)):
        month += 1
    day = rd - hebrew_to_rd(year, month, 1) + 1
    return year, month, day


def format_hebrew(hy: int, hm: int, hd: int) -> str:
    if hm == 12 and is_hebrew_leap(hy):
        m_name = 'Adar I'
    else:
        m_name = HEBREW_MONTH_NAMES[hm]
    return f'{hd} {m_name} {hy}'


def parse_hebrew_date(date_str: str) -> tuple[int, int, int]:
    s = re.sub(r'\s+', ' ', date_str.strip())

    # 1. Numeric YYYY-MM-DD (Nisan=1..Adar=12, Adar II=13)
    m = re.match(r'^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$', s)
    if m:
        return int(m.group(1)), int(m.group(2)), int(m.group(3))

    # 2. Numeric DD-MM-YYYY
    m = re.match(r'^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$', s)
    if m:
        return int(m.group(3)), int(m.group(2)), int(m.group(1))

    # 3. "5 Iyar 5708" or "15 Adar II 5784"
    m = re.match(r'^(\d{1,2})(?:st|nd|rd|th)?\s+([A-Za-z][A-Za-z0-9\s-]*?)\s+(\d{4})$', s, re.I)
    if m:
        day = int(m.group(1))
        m_tok = re.sub(r'\s+', ' ', m.group(2).strip().lower())
        if m_tok not in HEBREW_MONTH_ALIASES:
            raise ValueError(f'Unrecognized Hebrew month {m.group(2)!r} in {date_str!r}')
        return int(m.group(3)), HEBREW_MONTH_ALIASES[m_tok], day

    # 4. "Iyar 5, 5708"
    m = re.match(r'^([A-Za-z][A-Za-z0-9\s-]*?)\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})$', s, re.I)
    if m:
        m_tok = re.sub(r'\s+', ' ', m.group(1).strip().lower())
        if m_tok not in HEBREW_MONTH_ALIASES:
            raise ValueError(f'Unrecognized Hebrew month {m.group(1)!r} in {date_str!r}')
        return int(m.group(3)), HEBREW_MONTH_ALIASES[m_tok], int(m.group(2))

    raise ValueError(
        f'Could not parse Hebrew date {date_str!r}. Examples: "5 Iyar 5708", "1 Tishrei 5660", "5708-02-05".'
    )


def hebrew_year_span(hy: int) -> dict[str, Any]:
    start_rd = hebrew_new_year_rd(hy)
    end_rd = hebrew_new_year_rd(hy + 1) - 1
    start_jdn = rd_to_jdn(start_rd)
    end_jdn = rd_to_jdn(end_rd)
    sg = jdn_to_gregorian(start_jdn)
    eg = jdn_to_gregorian(end_jdn)
    sj = jdn_to_julian(start_jdn)
    ej = jdn_to_julian(end_jdn)
    days = end_rd - start_rd + 1
    return {
        'mode': 'hebrew_year_span',
        'hebrew_year': hy,
        'is_hebrew_leap_year': is_hebrew_leap(hy),
        'year_length_days': days,
        'year_type': hebrew_year_type(hy),
        'rosh_hashanah_1_tishrei': {
            'gregorian': fmt_ymd(*sg),
            'julian': fmt_ymd(*sj),
            'weekday': jdn_weekday(start_jdn),
        },
        'end_29_elul': {
            'gregorian': fmt_ymd(*eg),
            'julian': fmt_ymd(*ej),
            'weekday': jdn_weekday(end_jdn),
        },
        'civil_span_gregorian': f'{fmt_ymd(*sg)} to {fmt_ymd(*eg)}',
        'sunset_note': 'Hebrew days begin at sunset on the evening preceding the listed Gregorian civil date.',
    }


def _enrich_from_jdn(jdn: int) -> dict[str, Any]:
    gy, gm, gd = jdn_to_gregorian(jdn)
    jy, jm, jd = jdn_to_julian(jdn)
    offset = julian_gregorian_day_offset(jy, jm, jd)
    rd = jdn_to_rd(jdn)
    hy, hm, hd = rd_to_hebrew(rd)
    rep = jdn_to_rep(jdn)
    quaker = jdn_to_quaker_summary(jdn)

    # Lady Day double-dating notation if pre-1752 Jan 1 - Mar 24 in Julian
    lady_day_dd = None
    if jy < 1752 and (jm in (1, 2) or (jm == 3 and jd <= 24)):
        lady_day_dd = f'{jy - 1}/{str(jy)[-2:]}-{jm:02d}-{jd:02d}'

    return {
        'julian_day_number': jdn,
        'weekday': jdn_weekday(jdn),
        'gregorian': {
            'iso': fmt_ymd(gy, gm, gd),
            'formatted': f'{gd} {MONTH_FULL[gm]} {gy} (NS)',
        },
        'julian': {
            'iso': fmt_ymd(jy, jm, jd),
            'formatted': f'{jd} {MONTH_FULL[jm]} {jy} (OS)',
            'lady_day_double_date_england': lady_day_dd,
        },
        'julian_gregorian_offset_days': offset,
        'offset_explanation': f'Gregorian is {offset:+d} days relative to Julian on this date.',
        'quaker_equivalent': quaker,
        'french_republican_equivalent': rep,
        'hebrew_equivalent': {
            'formatted': format_hebrew(hy, hm, hd),
            'numeric_nisan1_iso': fmt_ymd(hy, hm, hd),
            'hebrew_year': hy,
            'is_leap_year': is_hebrew_leap(hy),
            'sunset_note': 'Hebrew day begins at sunset on the evening before this civil date.',
        },
    }


def cmd_convert_calendar(args: argparse.Namespace) -> dict[str, Any]:
    if args.hebrew_year is not None:
        return hebrew_year_span(args.hebrew_year)

    if not args.date:
        raise ValueError('Provide --date (or --hebrew-year YYYY).')

    src = (args.from_cal or 'gregorian').lower()
    jur = args.jurisdiction.lower() if args.jurisdiction else None
    warnings: list[str] = []

    if src == 'quaker':
        q_res = convert_quaker_date(args.date)
        jdn = q_res['julian_day_number']
        enriched = _enrich_from_jdn(jdn)
        q_res['all_calendars'] = enriched
        if jur and jur in JURISDICTION_PROFILES:
            q_res['jurisdiction_profile'] = JURISDICTION_PROFILES[jur]
        return q_res

    if src == 'republican':
        ry, rm, rd = parse_republican_date(args.date)
        jdn = rep_to_jdn(ry, rm, rd)
        enriched = _enrich_from_jdn(jdn)
        return {
            'input': args.date,
            'source_calendar': 'republican',
            'parsed_republican': enriched['french_republican_equivalent'],
            **enriched,
            'republican_leap_years_note': 'Historical astronomical equinox leap years (Années sextiles): An III, An VII, An XI.',
            'jurisdiction_profile': JURISDICTION_PROFILES.get(jur) if jur else None,
            'warnings': warnings,
        }

    if src == 'hebrew':
        hy, hm, hd = parse_hebrew_date(args.date)
        rd = hebrew_to_rd(hy, hm, hd)
        jdn = rd_to_jdn(rd)
        enriched = _enrich_from_jdn(jdn)
        return {
            'input': args.date,
            'source_calendar': 'hebrew',
            'parsed_hebrew': format_hebrew(hy, hm, hd),
            **enriched,
            'jurisdiction_profile': JURISDICTION_PROFILES.get(jur) if jur else None,
            'warnings': warnings,
        }

    # Julian or Gregorian
    ya, yb, month, day = parse_standard_date(args.date)
    is_lady_day_window = (month in (1, 2)) or (month == 3 and day <= 24)

    # Special Swedish Feb 30, 1712 handling
    if jur == 'sweden' and ya == 1712 and month == 2 and day == 30:
        # Swedish 1712-02-30 == Julian 1712-02-29 == Gregorian 1712-03-11
        jdn = julian_to_jdn(1712, 2, 29)
        enriched = _enrich_from_jdn(jdn)
        return {
            'input': args.date,
            'source_calendar': 'swedish_calendar_1700_1712',
            'jurisdiction': 'sweden',
            'swedish_double_leap_note': (
                'VALID HISTORICAL SWEDISH DATE: 30 February 1712 was added once in Sweden & Finland '
                'to restore alignment with the Julian calendar (1712-02-30 Swedish = 1712-02-29 Julian = 1712-03-11 Gregorian).'
            ),
            **enriched,
            'jurisdiction_profile': JURISDICTION_PROFILES['sweden'],
            'warnings': warnings,
        }

    if src == 'julian':
        if yb is not None:
            if yb != ya + 1:
                warnings.append(f'Unusual double-date {ya}/{yb}; expected {ya}/{ya + 1}.')
            if not is_lady_day_window:
                warnings.append('Lady Day double-dating normally applies only between 1 January and 24 March.')
            os_year = ya
            hist_year = yb
        else:
            os_year = ya
            hist_year = ya
            if ya < 1752 and is_lady_day_window:
                if jur == 'scotland' and ya >= 1600:
                    warnings.append(
                        f'SCOTLAND 1600 RULE: Scotland moved New Year to 1 January in 1600, so {fmt_ymd(ya, month, day)} '
                        f'in a Scottish OPR is historical year {ya} (no +1 Lady Day shift).'
                    )
                elif jur in ('england', None):
                    warnings.append(
                        f'LADY DAY CHECK (England/Colonies pre-1752): Legal New Year was 25 March! If "{args.date}" was '
                        f'copied verbatim from an English/Colonial parish register without a slash, the historical Jan-1 year '
                        f'was {ya + 1} (i.e. {ya}/{str(ya + 1)[-2:]} -> Gregorian {fmt_ymd(*jdn_to_gregorian(julian_to_jdn(ya + 1, month, day)))}).'
                    )
        validate_ymd(hist_year, month, day, julian=True)
        jdn = julian_to_jdn(hist_year, month, day)
        enriched = _enrich_from_jdn(jdn)
        if jur in ('england', 'scotland') and hist_year == 1752 and month == 9 and 3 <= day <= 13:
            warnings.append(
                'INVALID BRITISH DATE: 3–13 September 1752 were skipped under the Calendar (New Style) Act 1750.'
            )
        return {
            'input': args.date,
            'source_calendar': 'julian',
            'old_style_legal_year': os_year,
            'historical_year': hist_year,
            'double_dated_notation': f'{os_year}/{str(hist_year)[-2:]}' if os_year != hist_year else None,
            **enriched,
            'jurisdiction': jur,
            'jurisdiction_profile': JURISDICTION_PROFILES.get(jur) if jur else None,
            'warnings': warnings,
        }

    # src == 'gregorian'
    if yb is not None:
        warnings.append(
            f'Double-date {ya}/{yb} is an Old Style (Julian/Lady Day) convention; interpreting historical year {yb} as Gregorian.'
        )
        hist_year = yb
    else:
        hist_year = ya

    validate_ymd(hist_year, month, day, julian=False)
    jdn = gregorian_to_jdn(hist_year, month, day)
    enriched = _enrich_from_jdn(jdn)
    if (hist_year, month, day) < (1582, 10, 15):
        warnings.append(
            'PROLEPTIC GREGORIAN: Prior to 15 October 1582, the Gregorian calendar did not yet exist; '
            'all European contemporary documents used the Julian calendar.'
        )
    elif jur and jur in JURISDICTION_PROFILES:
        prof = JURISDICTION_PROFILES[jur]
        fg = prof['gregorian_first_gregorian']
        if (hist_year, month, day) < fg:
            warnings.append(
                f'JURISDICTION NOTE ({jur}): {prof["label"]} had NOT yet adopted the Gregorian calendar on '
                f'{fmt_ymd(hist_year, month, day)} (adopted {fmt_ymd(*fg)}); local records used Julian '
                f'{enriched["julian"]["iso"]}.'
            )

    return {
        'input': args.date,
        'source_calendar': 'gregorian',
        'historical_year': hist_year,
        **enriched,
        'jurisdiction': jur,
        'jurisdiction_profile': JURISDICTION_PROFILES.get(jur) if jur else None,
        'warnings': warnings,
    }


# =============================================================================
# 5. Archaic Term Lexicon (165+ entries across 5 categories)
# =============================================================================

def _e(
    term: str,
    category: str,
    meaning: str,
    modern_equivalent: str,
    genealogical_significance: str,
    aliases: list[str] | None = None,
    traps_or_notes: str = '',
) -> dict[str, Any]:
    return {
        'term': term,
        'aliases': aliases or [],
        'category': category,
        'meaning': meaning,
        'modern_equivalent': modern_equivalent,
        'genealogical_significance': genealogical_significance,
        'traps_or_notes': traps_or_notes,
    }


ARCHAIC_LEXICON: list[dict[str, Any]] = [
    # -------------------------------------------------------------------------
    # DEATH (45 entries)
    # -------------------------------------------------------------------------
    _e('Consumption', 'death', 'Progressive wasting disease of the lungs', 'Pulmonary tuberculosis',
       'Strongly indicates household contagion risk; check siblings/spouses for cluster deaths within 1–5 years.',
       ['White Plague', 'Decline', 'Wasting']),
    _e('Phthisis', 'death', 'Wasting away / pulmonary consumption', 'Pulmonary tuberculosis',
       'Standard medical/Latinate death-register term for tuberculosis.', ['Phthisis pulmonalis', 'Tabes pulmonalis']),
    _e('Dropsy', 'death', 'Abnormal accumulation of fluid in body cavities or tissues',
       'Edema (congestive heart failure, cirrhosis, or renal failure)',
       'Symptom rather than single disease; in elderly adults usually points to cardiac or kidney failure.',
       ['Hydropsy', 'Anasarca', 'Ascites']),
    _e('Apoplexy', 'death', 'Sudden loss of consciousness and paralysis', 'Stroke / cerebrovascular accident (CVA)',
       'Often struck suddenly; explains abrupt intestate deaths without prior wills.', ['Apoplectic fit', 'Stroke of apoplexy']),
    _e('Marasmus', 'death', 'Severe progressive wasting in infants and young children',
       'Severe malnutrition / failure to thrive / chronic malabsorption',
       'Common in bottle-fed, orphaned, or institutional/workhouse infants.', ['Athrepsia', 'Infantile atrophy']),
    _e("Bright's Disease", 'death', 'Acute or chronic inflammation of the kidneys with albuminuria',
       'Glomerulonephritis / chronic kidney disease',
       'Frequently followed scarlet fever or chronic hypertension in 19th-century adults.', ['Brights disease', 'Albuminuria']),
    _e('Quinsy', 'death', 'Severe suppurative inflammation of the tonsils and throat',
       'Peritonsillar abscess / severe streptococcal tonsillitis',
       'Could suffocate a patient rapidly before antibiotics.', ['Quinsey', 'Cynanche tonsillaris']),
    _e('Childbed Fever', 'death', 'Postpartum uterine/systemic infection following delivery',
       'Puerperal sepsis (Group A Streptococcus)',
       'CRITICAL GENEALOGY CLUE: Death within days/weeks of an infant birth strongly links mother to that child (and explains rapid widower remarriages!).',
       ['Puerperal fever', 'Puerperal septicemia', 'In childbed']),
    _e('Scrofula', 'death', 'Swelling and ulceration of cervical lymph nodes',
       'Tuberculous cervical lymphadenitis (often bovine TB from unpasteurized milk)',
       'Historically thought curable by royal touch ("King\'s Evil").', ["King's Evil", 'Struma']),
    _e('Summer Complaint', 'death', 'Acute summer diarrhea and dehydration in infants/toddlers',
       'Cholera infantum / bacterial gastroenteritis',
       'Peaked July–September in crowded cities before milk pasteurization and municipal water sanitation.',
       ['Cholera infantum', 'Summer diarrhea']),
    _e('Inanition', 'death', 'Exhaustion from lack of nourishment or inability to assimilate food',
       'Starvation / dehydration / neonatal failure to thrive',
       'Often recorded for premature newborns or elderly patients unable to eat.', ['Exhaustion', 'Marasmus']),
    _e('La Grippe', 'death', 'Acute epidemic respiratory illness', 'Influenza',
       'Used heavily during the 1889–90 and 1918–19 pandemics.', ['Grippe', 'The Grip', 'Russian flu']),
    _e('Putrid Sore Throat', 'death', 'Ulcerative, necrotic throat infection with pseudomembrane',
       'Diphtheria (or severe scarlet fever / strep)',
       'Highly contagious; frequently wiped out multiple children in one household in a single week.',
       ['Malignant sore throat', 'Throat distemper', 'Cynanche maligna']),
    _e('Milk Leg', 'death', 'Painful white swelling of the leg in a postpartum woman',
       'Phlegmasia alba dolens / postpartum deep vein thrombosis (DVT) -> pulmonary embolism',
       'Confirms a recent childbirth (within ~1–6 weeks prior to death).', ['Phlegmasia dolens', 'White leg']),
    _e('Brain Fever', 'death', 'High fever accompanied by delirium, headache, or stupor',
       'Meningitis, encephalitis, or cerebral typhoid/typhus',
       'Non-specific pre-microbiology diagnosis covering CNS infections.', ['Phrenitis', 'Cerebral fever', 'Inflammation of the brain']),
    _e('Ague', 'death', 'Recurring chills, high fever, and sweating cycles', 'Malaria (intermittent fever)',
       'Endemic in low-lying river valleys, fens, and American frontier bottomlands well into the late 1800s.',
       ['Chills and fever', 'Marsh fever', 'Intermittent fever', 'Dumb ague']),
    _e('Croup', 'death', 'Barking cough and acute airway obstruction in children',
       'Laryngotracheobronchitis (or laryngeal diphtheria)',
       'Membranous croup almost always indicated diphtheria.', ['Membranous croup', 'Hives (archaic Scottish croup)']),
    _e('Softening of the Brain', 'death', 'Progressive neurological decline with confusion/paralysis',
       'Cerebral infarction (ischemic stroke), vascular dementia, or neurosyphilis',
       '19th-century autopsy term for necrotic brain tissue (encephalomalacia).', ['Ramollissement', 'Encephalomalacia']),
    _e('Lockjaw', 'death', 'Painful muscle spasms locking the jaw and body', 'Tetanus (Clostridium tetani)',
       'Often followed farm injuries, rusty nails, or unsterile umbilical cord cutting in newborns (trismus nascentium).',
       ['Tetanus', 'Trismus']),
    _e("St. Anthony's Fire", 'death', 'Spreading fiery red skin infection or gangrenous poisoning',
       'Erysipelas (streptococcal cellulitis) or ergotism',
       'Can indicate contaminated rye flour (ergotism) or fatal skin sepsis.', ['Saint Anthonys fire', 'Erysipelas', 'Ignis sacer']),
    _e('Mortification', 'death', 'Death and decay of body tissue following trauma or ischemia',
       'Gangrene / necrosis',
       'Often resulted from compound fractures, frostbite, or diabetes.', ['Gangrene', 'Sphacelus']),
    _e('Falling Sickness', 'death', 'Sudden recurrent convulsions and loss of consciousness', 'Epilepsy',
       'Fatal during drowning, fire accidents, or status epilepticus.', ['Epilepsy', 'Morbus caducus', 'Fits']),
    _e('Congestion of the Lungs', 'death', 'Fluid-filled lungs and respiratory failure',
       'Pneumonia or acute pulmonary edema',
       'Classic 19th-century catch-all for severe pneumonia.', ['Lung fever', 'Congestion of lungs', 'Inflammation of the lungs']),
    _e('Typhoid Fever', 'death', 'Prolonged fever, rose spots, and intestinal perforation',
       'Enteric fever (Salmonella enterica serovar Typhi)',
       'Water/sewage-borne; distinct from louse-borne typhus only after ~1850.', ['Enteric fever', 'Slow fever', 'Nervous fever']),
    _e('Ship Fever', 'death', 'Epidemic fever with rash in crowded ships, jails, or camps',
       'Epidemic typhus (louse-borne Rickettsia prowazekii)',
       'Decimated 1847 Irish Famine "coffin ships" and Civil War prisons.', ['Jail fever', 'Camp fever', 'Gaol fever', 'Typhus']),
    _e('Yellow Jack', 'death', 'Acute hemorrhagic viral fever with jaundice and black vomit',
       'Yellow fever',
       'Caused massive summer epidemics in New Orleans, Savannah, Charleston, Philadelphia, and Caribbean ports.',
       ['Bronze John', 'Saffron scourge', 'Vomito negro']),
    _e('Bloody Flux', 'death', 'Severe diarrhea with blood and mucus', 'Dysentery (bacillary or amoebic)',
       'Leading killer in military camps and early settlements.', ['Flux', 'The Flux', 'Dysentery']),
    _e('Pleurisy', 'death', 'Sharp chest pain with fever and fluid around the lung',
       'Pleuritis / empyema (often secondary to pneumonia or TB)',
       'Frequently co-occurred with tuberculosis or bacterial pneumonia.', ['Pleuritis', 'Stitch in the side']),
    _e('Palsy', 'death', 'Loss of voluntary muscle control or tremor', 'Paralysis (stroke) or Parkinsonism',
       '"Shaking palsy" = Parkinson\'s disease; "dead palsy" = severe stroke.', ['Shaking palsy', 'Paralysis', 'Hemiplegia']),
    _e('Senile Decay', 'death', 'Gradual physical decline in advanced age', 'Geriatric multi-organ failure / frailty',
       'Standard certificate entry when no acute cause was investigated in the elderly.', ['Old age', 'Debility', 'Senility', 'Decay of nature']),
    _e('Teething', 'death', 'Infant death attributed to eruption of teeth',
       'Usually acute gastroenteritis, meningitis, or respiratory infection coincident with infancy',
       'Confirms decedent was roughly 6–24 months old.', ['Dentition', 'Cutting teeth']),
    _e('Convulsions', 'death', 'Violent involuntary seizures in infants or adults',
       'Febrile seizures, meningitis, hypocalcemia, eclampsia, or tetanus',
       'Extremely common catch-all for infant deaths in 18th–19th c. bills of mortality.', ['Fits', 'Spasms', 'Eclampsia']),
    _e('Hooping Cough', 'death', 'Paroxysmal coughing fits ending in an inspiratory whoop', 'Pertussis (Whooping cough)',
       'Major cause of infant/toddler mortality in spring/winter.', ['Chin cough', 'Whooping cough', 'Pertussis']),
    _e('Scarlatina', 'death', 'High fever, strawberry tongue, and fine red rash', 'Scarlet fever',
       'Often caused post-streptococcal nephritis (Bright\'s disease) weeks later.', ['Scarlet fever', 'Canker rash']),
    _e('Milk Sickness', 'death', 'Fatal vomiting, trembling, and acidosis after dairy consumption',
       'Tremetol poisoning from cows grazing white snakeroot',
       'Classic frontier Midwest killer (notably killed Nancy Hanks Lincoln in Indiana, 1818).', ['The Trembles', 'Milk-sick']),
    _e('Gravel', 'death', 'Severe urinary pain and obstruction', 'Kidney or bladder stones (nephrolithiasis) -> urosepsis',
       'Could lead to fatal urinary retention or uremia.', ['The Stone', 'Calculus', 'Strangury']),
    _e('Syncope', 'death', 'Sudden fatal loss of consciousness', 'Sudden cardiac arrest / fatal arrhythmia',
       'Often listed alongside "heart disease" on 19th-century coroner inquests.', ['Heart failure', 'Cardiac syncope']),
    _e('Chlorosis', 'death', 'Severe pallor, weakness, and greenish-yellow complexion in young women',
       'Severe iron-deficiency anemia',
       'Rarely directly fatal unless masking underlying TB or hemorrhage.', ['Green sickness']),
    _e('Water on the Brain', 'death', 'Enlarged head or pressure inside the skull',
       'Hydrocephalus or tuberculous meningitis',
       'Frequent diagnosis in infants and young children.', ['Hydrocephalus', 'Dropsical head']),
    _e('White Swelling', 'death', 'Chronic pale swelling of a joint without surface redness',
       'Tuberculosis of the bone or joint (e.g. knee/hip)',
       'Often led to amputation or fatal systemic TB.', ['Pott disease', 'Scrofulous joint']),
    _e('Blackwater Fever', 'death', 'Dark hemoglobin-stained urine with high fever and jaundice',
       'Severe intravascular hemolysis complicating falciparum malaria',
       'Endemic in tropical colonies and US Deep South.', ['Hemoglobinuric fever']),
    _e('Imposthume', 'death', 'Deep internal abscess or purulent swelling', 'Internal abscess / empyema / appendiceal abscess',
       'Common 16th–18th century term before surgical drainage.', ['Aposteme', 'Gatherings']),
    _e('Spotted Fever', 'death', 'High fever with petechial skin rash', 'Meningococcal meningitis, typhus, or Rocky Mountain spotted fever',
       'Check season and region to distinguish meningitis (winter/spring) from tick/louse vectors.', ['Petechial fever', 'Cerebrospinal fever']),
    _e('Glanders', 'death', 'Fatal ulcerating respiratory/skin infection contracted from horses',
       'Burkholderia mallei infection (zoonotic)',
       'Strong occupational clue: ostlers, carters, cavalrymen, stable workers.', ['Farcy']),
    _e('Phossy Jaw', 'death', 'Painful necrosis of the jawbone in match-factory workers',
       'White-phosphorus osteonecrosis of the jaw',
       '19th-century occupational disease of matchstick dippers.', ['Phosphorus necrosis']),

    # -------------------------------------------------------------------------
    # OCCUPATION (38 entries)
    # -------------------------------------------------------------------------
    _e('Cordwainer', 'occupation', 'Skilled shoemaker crafting new footwear from fine leather',
       'Bespoke shoemaker',
       'Higher status than a Cobbler (who only repaired old shoes); look for guild/apprenticeship records.',
       ['Cordiner', 'Corviser']),
    _e('Cooper', 'occupation', 'Maker and repairer of wooden barrels, casks, tubs, and buckets',
       'Barrel maker',
       'Vital in ports, breweries, and agricultural towns; wet coopers vs. dry coopers.', ['Hooper']),
    _e('Fletcher', 'occupation', 'Maker of arrows (distinct from Bowyer)', 'Arrow maker',
       'Medieval/Tudor craft; also survives as an occupational surname.', []),
    _e('Ostler', 'occupation', 'Person employed at an inn or tavern to tend guests\' horses',
       'Stableman / groom',
       'Frequently appears in coaching-inn towns along post roads.', ['Hostler']),
    _e('Collier', 'occupation', 'Worker who mines coal or burns wood into charcoal',
       'Coal miner (or charcoal burner in pre-1750 forest areas)',
       'Check colliery accident inquiries and mining union records.', ['Coalminer', 'Charcoal burner']),
    _e('Puddler', 'occupation', 'Ironworker stirring molten pig iron to refine it into wrought iron',
       'Skilled iron-foundry furnace worker',
       'Concentrated in industrial hubs (Black Country, South Wales, Pittsburgh, Ruhr).', ['Iron puddler']),
    _e('Scrivener', 'occupation', 'Professional writer of deeds, contracts, bonds, and legal copies',
       'Notary / legal copyist / clerk',
       'Often witnessed local wills and deeds—recognize their recurring signature vs. kin.', ['Money scrivener', 'Public scribe']),
    _e('Joiner', 'occupation', 'Woodworker crafting fitted interior woodwork, doors, and furniture',
       'Finish carpenter / cabinetmaker',
       'Higher skill tier than rough house-carpenter.', ['House joiner']),
    _e('Draper', 'occupation', 'Merchant dealing in woolen or linen cloth and dry goods',
       'Textile / dry-goods merchant',
       'Often prosperous burgesses or guild freemen leaving detailed probates.', ['Linen draper', 'Woollen draper']),
    _e('Chandler', 'occupation', 'Maker/seller of candles and soap, or supplier of ship/grocery stores',
       'Candle maker or ship/provision supplier',
       'Distinguish tallow/wax chandler from ship chandler or corn chandler.', ['Tallow chandler', 'Ship chandler']),
    _e('Wheelwright', 'occupation', 'Craftsman building and repairing wooden spoked wheels and carts',
       'Wheel and wagon builder',
       'Worked closely with village blacksmiths (who fitted iron tires).', ['Cartwright']),
    _e('Husbandman', 'occupation', 'Small tenant farmer or smallholder cultivating land',
       'Small farmer (below Yeoman, above Labourer)',
       'Key English status marker in 1500–1800 wills and parish books.', []),
    _e('Yeoman', 'occupation', 'Substantial independent farmer owning freehold land (historically 40s+ freehold)',
       'Prosperous landowning farmer',
       'Above Husbandman, below Gentleman; regularly left wills and served as jurors/churchwardens.', ['Franklyn']),
    _e('Ag Lab', 'occupation', 'Census shorthand for Agricultural Labourer',
       'Landless farm worker',
       'Rarely owned land; trace via Poor Law settlement exams, militia rolls, and parish registers.', ['Agricultural Labourer', 'Ag. Lab.']),
    _e('Cottier', 'occupation', 'Rural Irish/Scottish cottager renting a cabin and tiny potato/crop plot via labor',
       'Small tenant cottager / farm laborer',
       'Common in pre-Famine Irish tithe and Griffith records.', ['Cotter', 'Bollman']),
    _e('Charwoman', 'occupation', 'Woman hired by the day ("chore/char") for scrubbing and domestic cleaning',
       'Day-hire domestic cleaner',
       'Common occupation for working-class widows in 1841–1921 UK/US censuses.', ['Charewoman', 'Day cleaner']),
    _e('Spinster', 'occupation', 'Originally a woman spinning yarn; legally any unmarried woman from ~1600 onward',
       'Unmarried woman (legal status) or wool/flax spinner',
       'TRAP: On marriage licenses and wills, "Spinster" means unmarried—NOT necessarily a textile worker!', []),
    _e('Haberdasher', 'occupation', 'Dealer in small sewing wares (buttons, ribbons, thread) or men\'s hats',
       'Small-wares merchant / hatter',
       'London Haberdashers\' Company freemen leave rich apprenticeship bindings.', []),
    _e('Tinker', 'occupation', 'Itinerant mender of metal pots, kettles, and pans',
       'Traveling tinsmith / metal mender',
       'Highly mobile; check quarter sessions, peddler licenses, and Traveller family networks.', ['Tinkler', 'Brazier']),
    _e('Sawyer', 'occupation', 'Worker who sawed felled logs into planks using a two-man pit saw',
       'Manual lumber sawyer',
       'Worked in pairs (top-sawyer vs. pit-man); common in forest and shipyard parishes.', ['Pit sawyer', 'Top sawyer']),
    _e('Millwright', 'occupation', 'Skilled engineer who designed and built watermills, windmills, and gearing',
       'Industrial mill engineer / mechanic',
       'High-mobility skilled tradesmen recruited across regions.', []),
    _e('Drayman', 'occupation', 'Driver of a heavy flat cart (dray), especially hauling beer barrels',
       'Heavy-freight / brewery cart driver',
       'Check brewery employment and urban guild records.', ['Carman', 'Wagoner']),
    _e('Fellmonger', 'occupation', 'Buyer and preparer of sheepskins and animal hides ("fells") for tanners',
       'Hide and wool-pelt preparer',
       'Often operated near rivers and tanneries.', ['Skinners', 'Peltmonger']),
    _e('Fuller', 'occupation', 'Cloth finisher who pounded and scoured woven wool with fuller\'s earth',
       'Woolen textile finisher',
       'Also called Tucker (SW England) or Walker (Scotland/North) — source of those surnames!', ['Tucker', 'Walker']),
    _e('Chapman', 'occupation', 'Traveling peddler or smallware hawker selling chapbooks and goods',
       'Itinerant merchant / peddler',
       'Check hawker/peddler license registers; frequently crossed county boundaries.', ['Pedlar', 'Hawker']),
    _e('Victualler', 'occupation', 'Innkeeper, tavern keeper, or licensed supplier of food and drink',
       'Pub/innkeeper or food provisioner',
       'Licensed Victuallers left annual Quarter Sessions alehouse recognizances naming sureties!', ['Licensed victualler', 'Innkeeper']),
    _e('Carter', 'occupation', 'Driver of a two-wheeled horse cart hauling farm or commercial goods',
       'Freight/team driver',
       'Distinct from Coachman (passengers).', ['Teamster', 'Waggoner']),
    _e('Thatcher', 'occupation', 'Builder and repairer of straw, reed, or heather roofs',
       'Thatch roofer',
       'Rural craft often passed father-to-son.', []),
    _e('Tanner', 'occupation', 'Craftsman converting raw animal hides into leather using oak-bark tannin',
       'Leather maker',
       'Prosperous trade; distinct from Currier (who dressed/oiled finished leather).', ['Currier', 'Barkman']),
    _e('Turner', 'occupation', 'Woodworker shaping chair legs, bowls, and bobbins on a lathe',
       'Lathe woodworker',
       'Also bone/ivory/brass turner in urban workshops.', ['Wood turner', 'Chair turner']),
    _e('Whitesmith', 'occupation', 'Metalworker finishing bright/polished iron, tin, or galvanized ware',
       'Tinsmith / finishing smith (vs. Blacksmith working rough hot iron)',
       'Helps separate same-name metalworkers in city directories.', ['Tinsmith']),
    _e('Drover', 'occupation', 'Herder driving cattle or sheep along drovers\' roads to distant markets',
       'Long-distance livestock herder',
       'Explains marriages and births far from home along Scottish/Welsh-to-London droving routes!', []),
    _e('Hind', 'occupation', 'Married farm servant hired annually on Scottish Borders / Northern English farms',
       'Contract farm laborer (often housed in tied cottage)',
       'Look for annual hiring-fair moves every Whitsunday/Martinmas!', ['Ploughman', 'Farm servant']),
    _e('Loriner', 'occupation', 'Maker of metal bits, spurs, stirrups, and bridle hardware',
       'Saddlery metalworker',
       'Closely allied with Saddlers and Coachmakers.', ['Lorimer']),
    _e('Glazier', 'occupation', 'Craftsman cutting and setting window glass in lead or wood',
       'Window glass installer',
       'Often combined with Plumber ("Plumber & Glazier").', []),
    _e('Factor', 'occupation', 'Commercial agent, estate steward (Scotland), or commission merchant',
       'Estate manager / commercial broker',
       'In Scotland, managed Highland/Lowland estates and rent rolls.', ['Steward', 'Bailiff']),
    _e('Mangler', 'occupation', 'Operator of a laundry mangle pressing washed linen/clothes',
       'Commercial laundry presser',
       'Common working-class occupation in 19th-century cities.', ['Laundress']),
    _e('Pauper', 'occupation', 'Person receiving statutory parish poor relief or workhouse support',
       'Indigent relief recipient',
       'GOLDMINE: Triggers Poor Law Settlement Examinations detailing birth parish, parents, and work history!', ['Inmate', 'Almsman']),

    # -------------------------------------------------------------------------
    # KINSHIP & LEGAL TRAPS (27 entries)
    # -------------------------------------------------------------------------
    _e('Cousin', 'kinship', 'Broad 16th–18th c. term for any collateral relative (often niece, nephew, uncle, aunt)',
       'Kinsman / niece / nephew / cousin',
       'TRAP: Never assume "my cousin John" in a 1650 will means first cousin—test niece/nephew/in-law first!', ['Cosin', 'Cozen']),
    _e('In-law', 'kinship', 'Relation by marriage OR step-relationship prior to ~1850',
       'Step-relative (stepchild, stepparent, stepsibling) OR marriage in-law',
       'TRAP: "Son-in-law" / "daughter-in-law" / "father-in-law" in 17th–early 19th c. wills routinely meant stepchild or stepfather!',
       ['Son-in-law', 'Daughter-in-law', 'Father-in-law', 'Mother-in-law', 'Brother-in-law']),
    _e('Junior / Senior', 'kinship', 'Distinguished younger from older living man of the SAME name in the same town',
       'Younger vs. older namesake (NOT necessarily father and son!)',
       'TRAP: Could be uncle/nephew, cousins, or unrelated neighbors. When Senior died, Junior dropped "Jr." or became "Sr."!',
       ['Jr.', 'Sr.', 'The elder', 'The younger']),
    _e('Natural son', 'kinship', 'Ambiguous: biological (vs. step/adopted) in early eras; illegitimate in 18th–19th c.',
       'Biological child OR child born out of wedlock',
       'Check era and Latin (*filius naturalis* vs. *filius legitimus*): in 1600s could still be legitimate blood child!',
       ['Natural daughter', 'Natural child']),
    _e('Nephew', 'kinship', 'Sibling\'s son — OR grandchild in pre-1700 documents (Latin nepos)',
       'Brother\'s/sister\'s son OR grandchild (pre-1700)',
       'TRAP: Early English/Latin wills translating *nepos* as "nephew" frequently mean grandson!', ['Nepos']),
    _e('Niece', 'kinship', 'Sibling\'s daughter — OR granddaughter in pre-1700 documents (Latin neptis)',
       'Brother\'s/sister\'s daughter OR granddaughter (pre-1700)',
       'Check generation gap before assuming sibling\'s child.', ['Neptis']),
    _e('Relict', 'kinship', 'Surviving widow of a deceased husband (occasionally widower: relictus)',
       'Widow',
       'Proves the named husband was already deceased by the document date.', ['Relicta', 'Widow']),
    _e('Mrs.', 'kinship', 'Contraction of "Mistress": 17th–early 18th c. honorific of gentle social rank',
       'Gentlewoman / respected lady (even if UNMARRIED!)',
       'TRAP: "Mrs. Elizabeth Smith" in 1680 does NOT prove she was ever married!', ['Mistress', 'Mris']),
    _e('Mr.', 'kinship', 'Contraction of "Master": reserved for gentlemen, clergy, magistrates, and master tradesmen',
       'Gentleman / man of social standing',
       'Helps separate a gentleman namesake from a yeoman or laborer in the same parish.', ['Master', 'Gent.']),
    _e('Infant', 'kinship', 'Legal minor under the age of majority (usually under 21)',
       'Legal minor (aged 0–20, NOT necessarily a baby!)',
       'TRAP: An "infant heir" in Chancery or probate court could be a 19-year-old soldier or married woman!', ['Minor']),
    _e('Goodman / Goodwife', 'kinship', 'Respectful address for yeoman/husbandman-class householders below Mr./Mrs.',
       'Respectable middling householder / wife',
       'Standard in 17th-century New England and English parish records.', ['Goody']),
    _e('Feme covert', 'kinship', 'Married woman whose legal rights were subsumed under her husband\'s coverture',
       'Married woman under common-law coverture',
       'Explains why wives could rarely sign deeds or sue without their husband joining—until Married Women\'s Property Acts.',
       ['Covert', 'Under coverture']),
    _e('Feme sole', 'kinship', 'Unmarried adult woman, widow, or legally divorced/separated woman acting in her own right',
       'Single woman or widow with independent legal capacity',
       'Could own land, sign deeds, and sue independently.', ['Femme sole']),
    _e('Dower thirds', 'kinship', 'Widow\'s life interest in one-third of her late husband\'s real estate',
       'Widow\'s statutory 1/3 life estate',
       'If a wife signed a "dower release" on a deed, it confirms marriage AND often reveals her first name.', ['Dower', 'Thirds']),
    _e('Curtesy', 'kinship', 'Widower\'s life estate in his deceased wife\'s inherited land if a live child was born',
       'Husband\'s life estate in wife\'s land',
       'Proves both marriage AND at least one live-born child of the marriage.', ['Tenant by the curtesy']),
    _e('Intestate', 'kinship', 'Dying without leaving a valid last will and testament',
       'No will left; estate settled via statutory administration',
       'Look for Administration Bonds, Inventories, and Orphans\' Court divisions—often richer in heir lists than wills!', []),
    _e('Nuncupative', 'kinship', 'Oral deathbed will spoken before witnesses and written down afterward',
       'Oral will',
       'Requires witness depositions stating exact deathbed date and relationship to testator.', ['Nuncupative will']),
    _e('Quitclaim', 'kinship', 'Deed releasing any claim/title a grantor holds without warranty',
       'Release of hereditary or partial claim',
       'GOLDMINE: Siblings and spouses routinely signed joint quitclaims to one heir when settling parents\' estates!',
       ['Quit-claim', 'Release']),
    _e('Brother / Sister', 'kinship', 'Biological sibling, half-sibling, sibling-in-law, OR fellow church member',
       'Sibling / in-law / church congregant',
       'Verify whether "Brother" in Puritan/Baptist/Quaker minutes means religious fellowship rather than blood.',
       ['Brother-in-law', 'Brethren']),
    _e('Alias', 'kinship', 'Dual surname notation in 16th–19th c. British/Scottish records',
       'Illegitimacy (both parents\' names), maternal inheritance name, or Scottish married woman\'s maiden name',
       'In Scotland, wives routinely appeared as "Margaret Campbell alias Brown" (maiden + married or vice versa)!', []),
    _e('Consanguinity', 'kinship', 'Blood kinship (distinct from Affinity = kinship by marriage)',
       'Blood relationship',
       'Catholic/Anglican dispensation records state exact degree of consanguinity (e.g., 3rd/4th degree = 2nd/3rd cousins).',
       ['Affinity']),
    _e('Heir at law', 'kinship', 'Person entitled to inherit real property by law (primogeniture or statute)',
       'Statutory/common-law real-property heir',
       'In pre-1780s colonies/England, the eldest son as heir-at-law often took land automatically outside the will.',
       ['Heir-at-law']),
    _e('Next friend', 'kinship', 'Adult relative or friend bringing a lawsuit on behalf of a minor or married woman',
       'Litigation representative (prochein ami)',
       'Frequently a maternal uncle, grandfather, or adult brother—great kinship clue.', ['Prochein ami']),
    _e('Posthumous child', 'kinship', 'Child born after the biological father\'s death',
       'Posthumously born child',
       'Explains a child baptized months after the father\'s burial or added in estate distribution accounts.', ['Posthumus']),
    _e('Putative father', 'kinship', 'Alleged biological father named in a bastardy bond or paternity order',
       'Reputed father in illegitimacy records',
       'Check parish bastardy bonds and Quarter Sessions to recover an illegitimate child\'s paternal line.', ['Reputed father']),
    _e('Kinsman', 'kinship', 'General relative by blood or marriage', 'Relative (unspecified degree)',
       'Common in 17th–18th c. probate clauses; check collateral lines.', ['Kinswoman']),
    _e('Adoptive / Bound', 'kinship', 'Apprenticed or bound-out orphan/pauper child (often NOT formal adoption)',
       'Indentured apprentice or ward (not always blood kin)',
       'Prior to modern adoption statutes (mid-19th c.+), household "adopted" children were often bound orphans or nieces/nephews.',
       ['Bound child', 'Apprentice']),

    # -------------------------------------------------------------------------
    # LATIN & NOTARIAL ABBREVIATIONS (38 entries)
    # -------------------------------------------------------------------------
    _e('uxor', 'latin', 'Wife (often abbreviated ux.)', 'Wife',
       'Look for "et ux." on deeds and "uxor ejus" in parish registers.', ['ux.', 'uxore', 'uxoris']),
    _e('vidua', 'latin', 'Widow (abbreviated vid.)', 'Widow',
       'Distinguishes a widowed bride/testator from a spinster (*virgo* / *soluta*).', ['vid.', 'viduae']),
    _e('filius / filia', 'latin', 'Son / daughter (abbreviated f. or fil.)', 'Son / daughter',
       '*filius legitimus* = legitimate son; *filius naturalis* = biological/illegitimate (check era).',
       ['filius', 'filia', 'fil.', 'f.']),
    _e('obiit', 'latin', 'He/she died (abbreviated ob.)', 'Died',
       'Note difference between *obiit* (death date) and *sepultus* (burial date, typically 1–3 days later).', ['ob.', 'obiit sine prole']),
    _e('sepultus / sepulta', 'latin', 'He/she was buried (abbreviated sep.)', 'Buried',
       'Male (*sepultus*) vs. female (*sepulta*) ending helps confirm gender when given names are faded.',
       ['sepultus', 'sepulta', 'sep.']),
    _e('baptizatus / baptizata', 'latin', 'He/she was baptized (abbreviated bap. / bapt.)', 'Baptized / christened',
       'Records baptism date—birth may have been days earlier (or years earlier in non-conformist/frontier families!).',
       ['baptizatus', 'baptizata', 'bap.', 'bapt.']),
    _e('natus / nata', 'latin', 'Born (male *natus*, female *nata*)', 'Born',
       'When both *natus* and *baptizatus* appear, record both dates separately!', ['natus', 'nata', 'nat.']),
    _e('patrini', 'latin', 'Godparents / baptismal sponsors (also *susceptores*, *compatres*)', 'Godparents / sponsors',
       'TOP KINSHIP CLUE: Godparents were overwhelmingly aunts, uncles, grandparents, or sibling-in-laws!',
       ['susceptores', 'patrinus', 'matrina', 'compater']),
    _e('testes', 'latin', 'Witnesses to a marriage, will, or deed', 'Witnesses',
       'Trace witnesses across FAN-club records; marriage witnesses were often fathers or brothers.', ['testis', 'testibus']),
    _e('ejusdem', 'latin', 'Of the same (month, year, or parish)', 'Of the same',
       'Crucial in registers: "14 ejusdem" refers back to the month or parish written in the preceding entry!', ['eiusdem', 'ejusd.']),
    _e('circa', 'latin', 'Around / approximately (abbreviated c. or ca.)', 'About / approximately',
       'Indicates an estimated date or age.', ['ca.', 'c.']),
    _e('inst.', 'latin', 'Abbreviation for *instant* ("in the current month")', 'This current month',
       'In newspaper/letter notices: "died on the 4th inst." = 4th of the issue\'s month.', ['instant']),
    _e('ult.', 'latin', 'Abbreviation for *ultimo* ("in the last/previous month")', 'Last month',
       'TRAP: If a Jan 3 newspaper reports "died on the 28th ult.", the death was Dec 28 of the PREVIOUS year!', ['ultimo']),
    _e('prox.', 'latin', 'Abbreviation for *proximo* ("in the next/coming month")', 'Next month',
       'Common in court summonses and banns notices.', ['proximo']),
    _e('viz.', 'latin', 'Abbreviation for *videlicet* ("namely / that is to say")', 'Namely / to wit',
       'The trailing "-z" is a medieval scribal abbreviation sign for *-et*, NOT the letter z.', ['videlicet']),
    _e('ss.', 'latin', 'Abbreviation for *scilicet* ("to wit / namely")', 'To wit / namely (legal venue caption)',
       'Appears after county/state headers in English & US affidavits ("State of Virginia, County of Augusta, ss.").', ['scilicet']),
    _e('et ux.', 'latin', 'Abbreviation for *et uxor* ("and wife")', 'And wife',
       'TRAP: Deed indexes often print "John Miller et ux."—pull the full deed to uncover the wife\'s given name!', ['et uxor']),
    _e('et al.', 'latin', 'Abbreviation for *et alii / et aliae* ("and others")', 'And others',
       'TRAP: Indexers use "et al." to skip co-heirs; always read the full deed/lawsuit body to recover every sibling!', ['et alii']),
    _e('7ber / 8ber / 9ber / Xber', 'latin',
       'OLD STYLE MONTH FIREWALL: Latin numeric month abbreviations counting from March (1st month)',
       '7ber = September, 8ber = October, 9ber = November, Xber (10ber) = December',
       'CRITICAL TRAP: NEVER read 7ber as July, 8ber as August, 9ber as September, or Xber as October! (Septem=7, Octo=8, Novem=9, Decem=10).',
       ['7ber', '8ber', '9ber', 'Xber', '7bris', '8bris', '9bris', 'Xbris', '10ber']),
    _e('matrimonium', 'latin', 'Marriage / matrimony (*matrimonio juncti sunt*)', 'Marriage',
       'Watch for *dispensatio* (consanguinity/affinity impediment) in Catholic marriage entries.', ['nuptiae', 'matrimonio juncti']),
    _e('conjuges', 'latin', 'Married couple / spouses', 'Husband and wife',
       'Standard Catholic register phrase for a married couple.', ['conjux', 'coniuges']),
    _e('infans', 'latin', 'Small child or infant (parvulus = little child)', 'Infant / young child',
       'Check burial age; *parvulus* could be up to ~7 years old.', ['parvulus']),
    _e('pauper', 'latin', 'Poor person (buried or married without parish fee)', 'Indigent / poor person',
       'Explains missing probate or missing tax entries.', ['pauperes']),
    _e('ignotus / ignota', 'latin', 'Unknown (e.g., *patre ignoto* = father unknown; *peregrinus ignotus* = unknown stranger)',
       'Unknown',
       'Indicates illegitimacy or an unidentified traveler\'s burial.', ['ignotus', 'ignota', 'patre ignoto']),
    _e('illegitimus', 'latin', 'Born outside lawful wedlock (*spurius*, *nothus*, *ex illicito coitu*)',
       'Illegitimate',
       'Often triggers marginal notes if parents later married (*legitimatus per subsequens matrimonium*).',
       ['spurius', 'nothus']),
    _e('quondam', 'latin', 'Formerly / the late / deceased', 'Late / formerly (deceased)',
       'When attached to a parent\'s name ("filius quondam Joannis"), proves John was ALREADY dead by that date!', ['defunctus', 'olim']),
    _e('nuper', 'latin', 'Recently / late of (a place or deceased)', 'Recently / late of',
       'Indicates either recent death or recent migration from a prior parish.', []),
    _e('gemelli', 'latin', 'Twins (also *gemini*)', 'Twins',
       'Check adjacent baptism entries if only one twin is indexed.', ['gemini']),
    _e('dominus / domina', 'latin', 'Lord/Sir or Reverend priest/minister (Dns/Dna) or noble lady',
       'Reverend / Sir / Lady',
       'In parish books, *Dns* before a name usually denotes the officiating clergyman or esquire.', ['Dns', 'Dna', 'Dom.']),
    _e('et vir', 'latin', 'And husband', 'And husband',
       'Appears in legal captions when a married woman conveys inherited property.', []),
    _e('ibidem', 'latin', 'In the same place (abbreviated ibid.)', 'Same place / parish',
       'Confirm what preceding entry established the parish/town.', ['ibid.', 'ibi']),
    _e('item', 'latin', 'Also / likewise (introducing each clause or bequest in a will)', 'Also / next clause',
       'Does NOT mean a physical object—it is the Latin adverb introducing the next bequest!', []),
    _e('L.S.', 'latin', 'Abbreviation for *Locus Sigilli* ("place of the seal")', 'Place of the seal',
       'Copied into deed/will transcripts inside a drawn circle or brackets `[L.S.]`.', ['Locus Sigilli']),
    _e('aetatis suae', 'latin', 'Of his/her age (abbreviated aet. or aetat.)', 'Aged / in the Nth year of age',
       'TRAP: Strictly, "aetatis suae 50" can mean in the 50th year of life (age 49 completed), though often used loosely as age 50.',
       ['aet.', 'aetat.']),
    _e('sine prole', 'latin', 'Without offspring / children (abbreviated s.p. or d.s.p. = died without issue)',
       'Died without surviving children',
       'Explains why an estate passed horizontally to siblings/nephews instead of descendants.', ['s.p.', 'd.s.p.', 'ob. s.p.']),
    _e('per procurationem', 'latin', 'By proxy / by power of attorney (abbreviated p.p.)', 'By proxy / on behalf of',
       'Indicates someone signed on behalf of an absent or ill principal.', ['p.p.']),
    _e('anno regni', 'latin', 'In the regnal year of the monarch (e.g. *14 Eliz I*)', 'Regnal year',
       'Counted from the monarch\'s accession anniversary, NOT 1 January!', ['A.R.']),
    _e('anno domini', 'latin', 'In the year of the Lord (A.D.)', 'Calendar year',
       'Pre-1752 English documents used Lady Day (25 March) to start each A.D. year.', ['A.D.']),

    # -------------------------------------------------------------------------
    # LEGAL, COURT & PROBATE TERMS (18 entries)
    # -------------------------------------------------------------------------
    _e('Messuage', 'legal', 'Dwelling house together with outbuildings, garden, yard, and adjoining land',
       'Homestead / house and lot',
       'Standard English/Colonial deed & will phrasing for a residential holding.', ['Tenement and messuage']),
    _e('Moiety', 'legal', 'An equal half share (or occasionally any fractional share) of property',
       'Half share (1/2)',
       'Often indicates two co-heirs (e.g., two daughters as co-heiresses) or a widow/heir split.', ['Moyety']),
    _e('Entail', 'legal', 'Land tenure restricting inheritance strictly to lineal heirs (*fee tail*)',
       'Entailed inheritance (cannot be sold out of the bloodline)',
       'Requires a formal "common recovery" or "fine" (barring the entail) before land can be sold.', ['Fee tail', 'Tail male']),
    _e('Fee simple', 'legal', 'Absolute, unrestricted ownership of land inheritable by any heir',
       'Outright land ownership',
       'Owner could sell, mortgage, or devise the land freely by will.', ['Fee-simple']),
    _e('Primogeniture', 'legal', 'Common-law rule granting all real estate to the eldest surviving son',
       'Eldest-son land inheritance',
       'Explains why younger sons emigrated or received only cash legacies while the eldest son took the farm.', []),
    _e('Copyhold', 'legal', 'Manorial land held "at the will of the lord" by copy of the manor court roll',
       'Manorial leasehold/customary tenure (abolished England 1922/1926)',
       'GOLDMINE: Manor Court Rolls record exact surrenders, admissions, death dates, and next-of-kin heirs!', []),
    _e('Freehold', 'legal', 'Land held freely in fee simple or for life, outside manorial copyhold',
       'Free land ownership / life estate',
       'Qualified men to vote (40-shilling freehold in England) and appear on Freeholders\' Lists.', []),
    _e('Indenture', 'legal', 'Two- or multi-party deed historically cut along a wavy ("indented") line for matching',
       'Bilateral deed or apprenticeship contract',
       'Covers both land conveyances and apprentice bindings.', ['Deed of indenture']),
    _e('Deed poll', 'legal', 'Unilateral deed executed by one party with a straight-cut ("polled") top edge',
       'Single-party deed (e.g., name change, power of attorney, release)',
       'In England/Commonwealth, formal surname changes are often enrolled by Deed Poll.', []),
    _e('Letters of administration', 'legal', 'Probate court grant authorizing an administrator to settle an intestate estate',
       'Intestate estate administration grant (Admon)',
       'Administrators were typically the widow, eldest son, or principal creditor; look for the accompanying Admon Bond!', ['Admon', 'Letters of Admon']),
    _e('Guardian ad litem', 'legal', 'Guardian appointed by a court solely to represent a minor or incompetent in a lawsuit',
       'Litigation guardian for a minor/heir',
       'Often a trusted uncle, brother-in-law, or family attorney; proves the heir was under 21.', []),
    _e('Esquire / Gentleman', 'legal', 'Legal social ranks below Knight/Baronet and above Yeoman',
       'Gentry / professional or magistrate class',
       'Esq. denoted barristers, JPs, sheriffs, or eldest sons of knights; Gent. lived on rents/profession without manual labor.',
       ['Esquire', 'Gentleman', 'Esq.', 'Gent.']),
    _e('Codicil', 'legal', 'Formal legal supplement modifying, adding to, or revoking part of an existing will',
       'Will amendment',
       'Often written years after the original will—reveals deaths of earlier beneficiaries or births of new grandchildren!', []),
    _e('Seisin', 'legal', 'Legal possession of freehold real property (*seised in fee*)',
       'Legal possession of freehold land',
       'In Scotland, documented in the Register of Sasines (1617+); in England, via livery of seisin.', ['Seised', 'Sasine']),
    _e('Chattels', 'legal', 'Movable personal property (livestock, tools, household goods, cash, leases)',
       'Personal estate (vs. real estate)',
       'Pre-1858 ecclesiastical probate courts primarily governed chattels/personal estate.', ['Goods and chattels', 'Personal estate']),
    _e('Administration bond', 'legal', 'Surety bond posted by an estate administrator or bastardy defendant with cosigners',
       'Probate / court surety bond',
       'Cosigners (bondsmen/sureties) are almost always brothers, brothers-in-law, or close FAN-club neighbors.', ['Admin bond', 'Surety bond']),
    _e('Escheat', 'legal', 'Reversion of land to the Crown or state when an owner dies intestate with no legal heirs',
       'Reversion of heirless estate to state/Crown',
       'Triggers Crown/Treasury Solicitor heir-hunting files (e.g., TNA TS 17 Bona Vacantia!).', ['Bona vacantia']),
    _e('Metes and bounds', 'legal', 'Land survey description using compass bearings, chains/rods/poles, trees, and neighbor lines',
       'Surveyed boundary description',
       'Names every adjoining landowner—map them to reconstruct the ancestor\'s neighborhood FAN-club!', []),
]


def cmd_decode_archaic_term(args: argparse.Namespace) -> dict[str, Any]:
    cat = (args.category or 'all').lower()
    query = (args.term or '').strip()
    limit = max(1, min(args.limit, 200))

    pool = [e for e in ARCHAIC_LEXICON if cat == 'all' or e['category'] == cat]
    cat_counts: dict[str, int] = {}
    for e in ARCHAIC_LEXICON:
        cat_counts[e['category']] = cat_counts.get(e['category'], 0) + 1

    if not query:
        return {
            'query': None,
            'category': cat,
            'total_lexicon_entries': len(ARCHAIC_LEXICON),
            'category_counts': cat_counts,
            'returned': len(pool[:limit]),
            'matches': pool[:limit],
        }

    q_norm = strip_accents(query.lower()).strip()
    scored: list[tuple[float, dict[str, Any]]] = []
    for entry in pool:
        t_norm = strip_accents(entry['term'].lower())
        aliases_norm = [strip_accents(a.lower()) for a in entry['aliases']]
        m_norm = strip_accents(entry['meaning'].lower())
        mod_norm = strip_accents(entry['modern_equivalent'].lower())
        trap_norm = strip_accents(entry['traps_or_notes'].lower())

        score = 0.0
        match_type = 'none'
        if q_norm == t_norm or q_norm in aliases_norm:
            score = 1.0
            match_type = 'exact'
        elif q_norm in t_norm or any(q_norm in a for a in aliases_norm) or any(a in q_norm for a in aliases_norm if len(a) >= 3):
            score = 0.9
            match_type = 'term_or_alias_substring'
        elif q_norm in m_norm or q_norm in mod_norm or q_norm in trap_norm:
            score = 0.78
            match_type = 'definition_substring'
        else:
            candidates = [t_norm] + aliases_norm + re.split(r'[\s/(),]+', t_norm)
            best_sim = max(
                (difflib.SequenceMatcher(None, q_norm, c).ratio() for c in candidates if c),
                default=0.0,
            )
            if best_sim >= 0.56:
                score = round(best_sim * 0.85, 4)
                match_type = 'fuzzy'

        if score > 0:
            item = dict(entry)
            item['match_score'] = round(score, 4)
            item['match_type'] = match_type
            scored.append((score, item))

    scored.sort(key=lambda x: (-x[0], x[1]['term']))
    matches = [item for _, item in scored[:limit]]

    return {
        'query': query,
        'category': cat,
        'total_lexicon_entries': len(ARCHAIC_LEXICON),
        'category_counts': cat_counts,
        'match_count': len(scored),
        'returned': len(matches),
        'matches': matches,
    }


# =============================================================================
# 6. Birth Window Estimator (US & UK Census Day Lookup + UK 1841 Rounding + Outliers)
# =============================================================================

US_CENSUS_DAYS: dict[int, str] = {
    1790: '1790-08-02',
    1800: '1800-08-04',
    1810: '1810-08-06',
    1820: '1820-08-07',
    1830: '1830-06-01',
    1840: '1840-06-01',
    1850: '1850-06-01',
    1860: '1860-06-01',
    1870: '1870-06-01',
    1880: '1880-06-01',
    1890: '1890-06-02',
    1900: '1900-06-01',
    1910: '1910-04-15',
    1920: '1920-01-01',
    1930: '1930-04-01',
    1940: '1940-04-01',
    1950: '1950-04-01',
}

UK_CENSUS_DAYS: dict[int, str] = {
    1841: '1841-06-06',
    1851: '1851-03-30',
    1861: '1861-04-07',
    1871: '1871-04-02',
    1881: '1881-04-03',
    1891: '1891-04-05',
    1901: '1901-03-31',
    1911: '1911-04-02',
    1921: '1921-06-19',
}


def _subtract_years(d: dt.date, years: int) -> dt.date:
    try:
        return d.replace(year=d.year - years)
    except ValueError:
        return dt.date(d.year - years, 2, 28)


def _resolve_event_date(raw_date: str, ev_type: str) -> tuple[dt.date, str | None]:
    s = raw_date.strip()
    t = ev_type.lower()
    if re.fullmatch(r'\d{4}', s):
        yr = int(s)
        if 'uk' in t and yr in UK_CENSUS_DAYS:
            return dt.date.fromisoformat(UK_CENSUS_DAYS[yr]), f'Resolved UK {yr} Census Day ({UK_CENSUS_DAYS[yr]})'
        if 'us' in t and yr in US_CENSUS_DAYS:
            return dt.date.fromisoformat(US_CENSUS_DAYS[yr]), f'Resolved US {yr} Census Day ({US_CENSUS_DAYS[yr]})'
        if yr in UK_CENSUS_DAYS and '1841' in t:
            return dt.date.fromisoformat(UK_CENSUS_DAYS[yr]), f'Resolved UK {yr} Census Day ({UK_CENSUS_DAYS[yr]})'
        raise ValueError(
            f'Year-only date {s!r} requires a recognized US/UK census year type (e.g. us_census or uk_census) or full YYYY-MM-DD.'
        )
    return dt.date.fromisoformat(s), None


def _compute_single_event_window(ev: dict[str, Any]) -> dict[str, Any]:
    raw_date = str(ev.get('date', '')).strip()
    ev_type = str(ev.get('type', 'event')).strip()
    age_val = ev.get('age')
    if age_val is None:
        raise ValueError(f'Event missing "age": {ev}')
    age = int(age_val)
    if age < 0 or age > 130:
        raise ValueError(f'Unrealistic age {age} in event {ev}')

    ev_date, census_note = _resolve_event_date(raw_date, ev_type)
    t_low = ev_type.lower()

    # Check Census Day note if full date is in a US/UK census year
    if census_note is None:
        if ('uk' in t_low or 'england' in t_low or 'scotland' in t_low) and ev_date.year in UK_CENSUS_DAYS:
            official = UK_CENSUS_DAYS[ev_date.year]
            if ev_date.isoformat() != official:
                census_note = f'Note: Official UK {ev_date.year} Census Day was {official} (provided {ev_date.isoformat()}).'
            else:
                census_note = f'Official UK {ev_date.year} Census Day ({official}).'
        elif 'us' in t_low and ev_date.year in US_CENSUS_DAYS:
            official = US_CENSUS_DAYS[ev_date.year]
            if ev_date.isoformat() != official:
                census_note = f'Note: Official US {ev_date.year} Census Day was {official} (provided {ev_date.isoformat()}); US enumerators legally asked for age as of Census Day.'
            else:
                census_note = f'Official US {ev_date.year} Census Day ({official}).'

    # UK 1841 Census rounding detection
    is_uk_1841 = (
        ('uk' in t_low or 'england' in t_low or 'scotland' in t_low or 'wales' in t_low or '1841' in t_low)
        and ev_date.year == 1841
        and ('census' in t_low or ev_date.isoformat() == '1841-06-06')
    )
    age_min = age
    age_max = age
    rounding_note = None
    if is_uk_1841:
        if age >= 15 and age % 5 == 0:
            age_max = age + 4
            rounding_note = (
                f'UK 1841 CENSUS AGE-ROUNDING APPLIED: Enumerators rounded ages 15+ DOWN to nearest 5; '
                f'stated age {age} represents true age {age}–{age_max} on 1841-06-06 (+0..+4 yr widening).'
            )
        elif age >= 15:
            rounding_note = (
                f'UK 1841 non-multiple-of-5 age ({age}): enumerator did not apply standard 5-year rounding; '
                'using exact [age, age] window.'
            )
        else:
            rounding_note = f'UK 1841 age {age} < 15: recorded without 5-year rounding.'

    earliest = _subtract_years(ev_date, age_max + 1) + dt.timedelta(days=1)
    latest = _subtract_years(ev_date, age_min)

    return {
        'type': ev_type,
        'event_date': ev_date.isoformat(),
        'stated_age': age,
        'effective_age_range': [age_min, age_max],
        'earliest_birth': earliest.isoformat(),
        'latest_birth': latest.isoformat(),
        'window_days': (latest - earliest).days + 1,
        'census_note': census_note,
        'rounding_note': rounding_note,
        '_earliest_date': earliest,
        '_latest_date': latest,
    }


def _parse_event_flag(spec: str) -> dict[str, Any]:
    # Format: YYYY-MM-DD:type:age=NN (also tolerate YYYY:type:NN)
    parts = spec.split(':')
    if len(parts) < 3:
        raise ValueError(f'Invalid --event {spec!r}; expected "YYYY-MM-DD:type:age=NN"')
    date_part = parts[0].strip()
    type_part = parts[1].strip()
    age_part = ':'.join(parts[2:]).strip()
    m = re.match(r'^(?:age\s*=\s*)?(\d{1,3})$', age_part, re.I)
    if not m:
        raise ValueError(f'Invalid age spec {age_part!r} in --event {spec!r}; expected age=NN')
    return {'date': date_part, 'type': type_part, 'age': int(m.group(1))}


def cmd_est_birth_window(args: argparse.Namespace) -> dict[str, Any]:
    raw_events: list[dict[str, Any]] = []
    if args.events:
        ev_str = args.events.strip()
        if ev_str.startswith('@'):
            with open(ev_str[1:], 'r', encoding='utf-8') as f:
                loaded = json.load(f)
        elif os.path.isfile(ev_str):
            with open(ev_str, 'r', encoding='utf-8') as f:
                loaded = json.load(f)
        else:
            loaded = json.loads(ev_str)
        if not isinstance(loaded, list):
            raise ValueError('--events JSON must be a list of {"date": ..., "type": ..., "age": ...} objects')
        raw_events.extend(loaded)

    if args.event:
        for spec in args.event:
            raw_events.append(_parse_event_flag(spec))

    if not raw_events:
        raise ValueError('Provide --events JSON or one or more --event "YYYY-MM-DD:type:age=NN" flags.')

    computed = [_compute_single_event_window(ev) for ev in raw_events]

    # Global intersection
    max_e = max(c['_earliest_date'] for c in computed)
    min_l = min(c['_latest_date'] for c in computed)
    consistent = max_e <= min_l

    consensus_indices: list[int] = list(range(len(computed)))
    outliers: list[dict[str, Any]] = []

    if not consistent:
        # Find largest mutually consistent subset (break ties by narrowest span / earliest)
        best_subset: list[int] = []
        best_bounds: tuple[dt.date, dt.date] | None = None
        n = len(computed)
        for i in range(n):
            e_i, l_i = computed[i]['_earliest_date'], computed[i]['_latest_date']
            # Test both boundary anchor intervals starting from event i
            for anchor in (e_i, l_i):
                grp = [
                    j for j in range(n)
                    if computed[j]['_earliest_date'] <= anchor <= computed[j]['_latest_date']
                ]
                ge = max(computed[j]['_earliest_date'] for j in grp)
                gl = min(computed[j]['_latest_date'] for j in grp)
                if ge <= gl:
                    if len(grp) > len(best_subset):
                        best_subset = grp
                        best_bounds = (ge, gl)
                    elif len(grp) == len(best_subset) and best_bounds is not None:
                        if (gl - ge) < (best_bounds[1] - best_bounds[0]):
                            best_subset = grp
                            best_bounds = (ge, gl)

        consensus_indices = best_subset
        ce, cl = best_bounds if best_bounds is not None else (computed[0]['_earliest_date'], computed[0]['_latest_date'])

        for idx, c in enumerate(computed):
            if idx not in consensus_indices:
                re_d, rl_d = c['_earliest_date'], c['_latest_date']
                if rl_d < ce:
                    gap_days = (ce - rl_d).days
                    direction = 'earlier'
                elif re_d > cl:
                    gap_days = (re_d - cl).days
                    direction = 'later'
                else:
                    gap_days = 0
                    direction = 'overlapping_partial'
                gap_years = round(gap_days / 365.2425, 2)
                outliers.append({
                    'event_index': idx,
                    'type': c['type'],
                    'event_date': c['event_date'],
                    'stated_age': c['stated_age'],
                    'record_window': [c['earliest_birth'], c['latest_birth']],
                    'consensus_window': [ce.isoformat(), cl.isoformat()],
                    'discrepancy_days': gap_days,
                    'discrepancy_years': gap_years,
                    'direction': direction,
                    'explanation': (
                        f'{c["type"]} ({c["event_date"]}, age {c["stated_age"]}) implies birth '
                        f'[{c["earliest_birth"]} .. {c["latest_birth"]}], which is {gap_days} days (~{gap_years} yrs) '
                        f'{direction} than the consensus cluster [{ce.isoformat()} .. {cl.isoformat()}]. '
                        'Check informant age-guessing, age rounding/vanity, transcription error, or a same-name relative.'
                    ),
                })

        consensus_window = {
            'earliest_birth': ce.isoformat(),
            'latest_birth': cl.isoformat(),
            'span_days': (cl - ce).days + 1,
            'supporting_event_indices': consensus_indices,
        }
        strict_intersection = None
    else:
        strict_intersection = {
            'earliest_birth': max_e.isoformat(),
            'latest_birth': min_l.isoformat(),
            'span_days': (min_l - max_e).days + 1,
        }
        consensus_window = strict_intersection

    clean_events = []
    for idx, c in enumerate(computed):
        item = {k: v for k, v in c.items() if not k.startswith('_')}
        item['event_index'] = idx
        item['in_consensus'] = idx in consensus_indices
        clean_events.append(item)

    return {
        'event_count': len(clean_events),
        'all_events_consistent': consistent,
        'strict_intersection_window': strict_intersection,
        'consensus_birth_window': consensus_window,
        'outliers': outliers,
        'events': clean_events,
    }


# =============================================================================
# 7. Historical Currency Converter (£/s/d + Historical Purchasing Context)
# =============================================================================

# Purchasing-power & daily laborer wage benchmarks (ORDER-OF-MAGNITUDE ONLY)
# UK wages in pence (d) per day; US wages in USD ($) per day
UK_ERA_BENCHMARKS = [
    (1500, 1599, 7.0, 200, 'Tudor England', 'Unskilled agricultural laborer ~6d–8d/day (~£8–£10/yr); craftsman ~10d–12d/day'),
    (1600, 1699, 10.0, 250, '17th-Century Britain & Colonies', 'Unskilled laborer ~8d–12d/day (~£10–£15/yr); skilled artisan ~16d–20d/day'),
    (1700, 1769, 13.0, 270, 'Early–Mid Georgian Britain', 'Rural laborer ~1s–1s 2d/day (~£14–£18/yr); London artisan ~2s–2s 6d/day'),
    (1770, 1815, 20.0, 280, 'Industrial Revolution / Napoleonic Era', 'Agricultural laborer ~1s 4d–2s/day (~£20–£28/yr); wartime inflation raised grain prices sharply'),
    (1816, 1849, 21.0, 290, 'Regency / Early Victorian (Post-Waterloo)', 'Unskilled/farm laborer ~1s 6d–2s/day (~£23–£30/yr); skilled artisan ~3s–4s/day (~£45–£62/yr)'),
    (1850, 1879, 28.0, 295, 'Mid-Victorian Britain', 'Farm/general laborer ~2s–2s 8d/day (~£30–£42/yr); skilled tradesman ~4s–5s/day'),
    (1880, 1913, 34.0, 300, 'Late Victorian & Edwardian Britain', 'Unskilled urban/farm laborer ~2s 6d–3s 4d/day (~£40–£52/yr); skilled engineer ~5s–6s 6d/day'),
    (1914, 1945, 96.0, 280, 'WWI / Interwar / WWII Britain', 'Sharp nominal wage rise; unskilled laborer ~6s–10s/day across 1920s–1930s (~£90–£150/yr)'),
    (1946, 1970, 360.0, 260, 'Post-WWII Pre-Decimal Britain (until Decimal Day 15 Feb 1971)', 'Manual worker ~£1 5s–£2/day in 1950s (~£350–£600/yr)'),
]

US_ERA_BENCHMARKS = [
    (1792, 1829, 0.85, 280, 'Early Republic United States', 'Farm/unskilled day laborer ~$0.75–$1.00/day (~$200–$280/yr); skilled carpenter ~$1.25–$1.75/day'),
    (1830, 1860, 1.00, 290, 'Antebellum United States', 'Unskilled laborer ~$0.85–$1.25/day (~$250–$350/yr); skilled artisan ~$1.50–$2.25/day'),
    (1861, 1879, 1.50, 290, 'Civil War & Reconstruction', 'Union private $13–$16/month; civilian laborer ~$1.25–$1.75/day (Greenback inflation peak 1864–65)'),
    (1880, 1913, 1.65, 295, 'Gilded Age & Progressive Era', 'Unskilled factory/farm laborer ~$1.35–$2.00/day (~$400–$600/yr); skilled machinist ~$2.50–$3.50/day'),
    (1914, 1945, 4.00, 280, 'WWI, Interwar & WWII US', 'Unskilled wage rose ~$2.50/day (1916) to ~$4–$6/day (1920s–1940s); acute deflation during 1930s Depression'),
    (1946, 1979, 14.00, 260, 'Post-WWII United States', 'Manufacturing/manual worker ~$10–$20/day across 1950s–1960s'),
]


def parse_historical_currency(amount_str: str, region_hint: str | None = None) -> dict[str, Any]:
    s = amount_str.strip()
    low = s.lower()

    # Detect US dollar
    if '$' in s or 'dollar' in low or 'usd' in low or (region_hint == 'us' and '£' not in s and not re.search(r'\b(guinea|mark|crown|florin|groat|shilling|pence)\b|[sd]\b', low)):
        cleaned = re.sub(r'[$,\s]|dollars?|usd', '', low)
        try:
            val = float(cleaned)
        except ValueError as exc:
            raise ValueError(f'Could not parse US dollar amount {amount_str!r}') from exc
        return {
            'system': 'us_decimal',
            'amount_usd': round(val, 2),
            'canonical_formatted': f'${val:,.2f}',
        }

    # Pre-decimal British £/s/d/farthings/named coins -> exact Fraction of pence
    total_pence = Fraction(0)
    matched_any = False

    # Handle shorthand "12/6" or "12/-"
    m_slash = re.fullmatch(r'(\d+)\s*/\s*(\d+|-)', s)
    if m_slash:
        sh = int(m_slash.group(1))
        pn = 0 if m_slash.group(2) == '-' else int(m_slash.group(2))
        total_pence = Fraction(sh * 12 + pn)
        matched_any = True
    else:
        # Handle dotted £12.10.6
        m_dot = re.fullmatch(r'£?\s*(\d+)\.(\d{1,2})\.(\d{1,2})', s)
        if m_dot:
            p, sh, pn = int(m_dot.group(1)), int(m_dot.group(2)), int(m_dot.group(3))
            total_pence = Fraction(p * 240 + sh * 12 + pn)
            matched_any = True

    if not matched_any:
        # Replace unicode fractions
        norm = s.replace('½', ' 1/2 ').replace('¼', ' 1/4 ').replace('¾', ' 3/4 ')
        # Extract £N / N pounds / N l. / N li.
        for m in re.finditer(r'£\s*(\d+(?:\.\d+)?)|(\d+(?:\.\d+)?)\s*(?:pounds?|l\.?|li\.?)(?=\s|$|\d)', norm, re.I):
            val = Fraction(str(m.group(1) or m.group(2)))
            total_pence += val * 240
            matched_any = True
        # Named coins
        coin_patterns = [
            (r'(\d+(?:\.\d+)?)\s*half[-\s]?guineas?\b', Fraction(126)),
            (r'(\d+(?:\.\d+)?)\s*guineas?\b', Fraction(252)),
            (r'(\d+(?:\.\d+)?)\s*sovereigns?\b', Fraction(240)),
            (r'(\d+(?:\.\d+)?)\s*marks?\b', Fraction(160)),
            (r'(\d+(?:\.\d+)?)\s*nobles?\b', Fraction(80)),
            (r'(\d+(?:\.\d+)?)\s*half[-\s]?crowns?\b', Fraction(30)),
            (r'(\d+(?:\.\d+)?)\s*crowns?\b', Fraction(60)),
            (r'(\d+(?:\.\d+)?)\s*florins?\b', Fraction(24)),
            (r'(\d+(?:\.\d+)?)\s*sixpences?\b', Fraction(6)),
            (r'(\d+(?:\.\d+)?)\s*groats?\b', Fraction(4)),
            (r'(\d+(?:\.\d+)?)\s*threepences?\b', Fraction(3)),
            (r'(\d+(?:\.\d+)?)\s*halfpenn(?:y|ies)\b', Fraction(1, 2)),
            (r'(\d+(?:\.\d+)?)\s*farthings?\b', Fraction(1, 4)),
        ]
        # Remove matched half-guinea/half-crown before matching guinea/crown
        working = norm
        for pat, mult in coin_patterns:
            for m in re.finditer(pat, working, re.I):
                total_pence += Fraction(str(m.group(1))) * mult
                matched_any = True
            working = re.sub(pat, ' ', working, flags=re.I)

        # Shillings: Ns or N shillings
        for m in re.finditer(r'(\d+(?:\.\d+)?)\s*(?:s\.?|shillings?)(?=\s|$|\d)', working, re.I):
            total_pence += Fraction(str(m.group(1))) * 12
            matched_any = True
        # Pence with optional fraction like 6 1/2 d or 6d
        for m in re.finditer(r'(\d+)(?:\s+(\d+/\d+))?\s*(?:d\.?|pence|pennies)(?=\s|$|\d)', working, re.I):
            val = Fraction(int(m.group(1)))
            if m.group(2):
                val += Fraction(m.group(2))
            total_pence += val
            matched_any = True
        # Farthings: Nf
        for m in re.finditer(r'(\d+)\s*f\.?(?=\s|$)', working, re.I):
            total_pence += Fraction(int(m.group(1)), 4)
            matched_any = True

    if not matched_any:
        # Plain number fallback
        if re.fullmatch(r'\d+(?:\.\d+)?', s):
            val = Fraction(s)
            total_pence = val * 240
        else:
            raise ValueError(
                f'Could not parse historical currency {amount_str!r}. Examples: '
                '"£45 12s 6d", "£12 10s 6d", "5 guineas", "3 marks", "12/6", "$250".'
            )

    total_farthings = int(round(float(total_pence * 4)))
    pounds = total_farthings // 960
    rem_f = total_farthings % 960
    shillings = rem_f // 48
    rem_f %= 48
    pence = rem_f // 4
    farthings = rem_f % 4

    canon_parts = [f'£{pounds}']
    if shillings or pence or farthings:
        canon_parts.append(f'{shillings}s')
    if pence or farthings:
        f_sym = {0: '', 1: '¼', 2: '½', 3: '¾'}[farthings]
        canon_parts.append(f'{pence}{f_sym}d')
    canonical_lsd = ' '.join(canon_parts) if pounds else (
        f'{shillings}s {pence}d' if shillings else f'{pence}d'
    )
    if pounds == 0 and farthings and not shillings and not pence:
        canonical_lsd = f'{farthings} farthings'

    return {
        'system': 'uk_predecimal_lsd',
        'canonical_lsd': canonical_lsd,
        'breakdown': {
            'pounds': pounds,
            'shillings': shillings,
            'pence': pence,
            'farthings': farthings,
        },
        'exact_total_farthings': total_farthings,
        'exact_total_pence': float(total_pence) if total_pence.denominator != 1 else int(total_pence),
        'exact_total_shillings': round(float(total_pence / 12), 6),
        'decimal_gbp': round(float(total_pence / 240), 6),
        'decimal_gbp_rounded': round(float(total_pence / 240), 2),
        'equivalence_reference': '1 pound (£) = 20 shillings (s) = 240 pence (d) = 960 farthings; 1 guinea = 21s (252d); 1 mark = 13s 4d (160d).',
    }


def _contextualize_uk(total_pence: float, year: int) -> dict[str, Any]:
    row = None
    for y0, y1, wage_d, work_days, era_name, note in UK_ERA_BENCHMARKS:
        if y0 <= year <= y1:
            row = (y0, y1, wage_d, work_days, era_name, note)
            break
    if row is None:
        if year < 1500:
            row = (1300, 1499, 4.0, 200, 'Late Medieval Britain', 'Unskilled laborer ~3d–5d/day (~£3–£4/yr); 13s 4d mark was a major sum')
        else:
            row = (1971, 2026, 2400.0, 250, 'Post-Decimal Britain (1971+)', 'UK decimalized on 15 Feb 1971 (£1 = 100p)')

    _, _, wage_d, work_days, era_name, note = row
    days_equiv = round(total_pence / wage_d, 1)
    years_equiv = round(days_equiv / work_days, 2)
    gbp = total_pence / 240.0

    if days_equiv < 5:
        tier = 'Petty cash / daily subsistence (few days of unskilled wages)'
    elif days_equiv < 40:
        tier = 'Minor household goods / weeks of laborer earnings (small debt or modest bequest)'
    elif days_equiv < 250:
        tier = 'Substantial portion of a working-class annual income (artisan tools, cow, or modest savings)'
    elif days_equiv < 1500:
        tier = 'Multi-year laborer wages (~1–5 years); typical modest artisan, cottager, or small tenant probate estate'
    elif days_equiv < 10000:
        tier = 'Prosperous yeoman, merchant, or professional personal estate / substantial freehold purchase'
    else:
        tier = 'Gentry, major merchant, or aristocratic wealth tier'

    return {
        'year': year,
        'era_label': era_name,
        'era_wage_benchmark': note,
        'benchmark_unskilled_daily_wage_pence': wage_d,
        'order_of_magnitude_laborer_days': days_equiv,
        'order_of_magnitude_laborer_work_years': years_equiv,
        'decimal_gbp_nominal': round(gbp, 2),
        'estate_and_social_tier': tier,
        'disclaimer': (
            'ORDER-OF-MAGNITUDE HISTORICAL CONTEXT ONLY — NOT AN EXACT MODERN CPI EQUIVALENT. '
            'Relative value varied sharply across regions, urban vs. rural wages, wartime inflation, and basket of goods.'
        ),
    }


def _contextualize_us(amount_usd: float, year: int) -> dict[str, Any]:
    row = None
    for y0, y1, wage_usd, work_days, era_name, note in US_ERA_BENCHMARKS:
        if y0 <= year <= y1:
            row = (y0, y1, wage_usd, work_days, era_name, note)
            break
    if row is None:
        if year < 1792:
            row = (1650, 1791, 0.65, 260, 'Colonial / Confederation Era', 'US Mint Coinage Act passed 1792; earlier colonies kept accounts in colonial £/s/d ($1 ≈ 6s–8s depending on colony)')
        else:
            row = (1980, 2026, 80.0, 250, 'Modern United States', 'Contemporary wage scale')

    _, _, wage_usd, work_days, era_name, note = row
    days_equiv = round(amount_usd / wage_usd, 1)
    years_equiv = round(days_equiv / work_days, 2)

    if days_equiv < 5:
        tier = 'Pocket cash / few days of day-labor wages'
    elif days_equiv < 40:
        tier = 'Weeks of laborer pay (household furnishings, livestock, or minor debt)'
    elif days_equiv < 250:
        tier = 'Months of laborer earnings (horse/wagon, small acreage, or substantial bequest)'
    elif days_equiv < 1500:
        tier = 'Multi-year laborer earnings (~1–5 years); typical small farmstead or artisan personal estate'
    elif days_equiv < 10000:
        tier = 'Substantial commercial farm, town lot, or merchant estate'
    else:
        tier = 'Major capitalist, planter, or industrial fortune'

    return {
        'year': year,
        'era_label': era_name,
        'era_wage_benchmark': note,
        'benchmark_unskilled_daily_wage_usd': wage_usd,
        'order_of_magnitude_laborer_days': days_equiv,
        'order_of_magnitude_laborer_work_years': years_equiv,
        'estate_and_social_tier': tier,
        'disclaimer': (
            'ORDER-OF-MAGNITUDE HISTORICAL CONTEXT ONLY — NOT AN EXACT MODERN CPI EQUIVALENT. '
            'Colonial/Civil War/Great Depression price swings and regional frontier differences strongly affect real value.'
        ),
    }


def cmd_currency_convert(args: argparse.Namespace) -> dict[str, Any]:
    parsed = parse_historical_currency(args.amount, region_hint=args.region)
    region = args.region or ('us' if parsed['system'] == 'us_decimal' else 'uk')

    context = None
    if args.year is not None:
        if parsed['system'] == 'us_decimal':
            context = _contextualize_us(parsed['amount_usd'], args.year)
        else:
            context = _contextualize_uk(float(parsed['exact_total_pence']), args.year)
    else:
        context = {
            'note': 'Pass --year YYYY (e.g. --year 1820) for order-of-magnitude laborer-wage & probate-tier context.',
        }

    return {
        'input': args.amount,
        'region': region,
        'parsed_currency': parsed,
        'historical_context': context,
    }


# =============================================================================
# CLI Entrypoint
# =============================================================================

def main() -> None:
    parser = argparse.ArgumentParser(
        description='Paleography, Historical Calendars & Historical Currency CLI (stdlib-only)'
    )
    sub = parser.add_subparsers(dest='command', required=True)

    # 1. convert-calendar
    p_cal = sub.add_parser(
        'convert-calendar',
        help='Convert dates across Gregorian, Julian, Quaker, French Republican & Hebrew calendars',
    )
    p_cal.add_argument(
        '--from',
        dest='from_cal',
        default='gregorian',
        choices=['gregorian', 'julian', 'quaker', 'republican', 'hebrew'],
        help='Source calendar system (default: gregorian)',
    )
    p_cal.add_argument(
        '--date',
        default='',
        help='Input date, e.g. "1731/32-02-11", "15th 11th mo 1742", "9 Thermidor An II", "5 Iyar 5708"',
    )
    p_cal.add_argument(
        '--hebrew-year',
        type=int,
        default=None,
        help='Optional Hebrew year (e.g. 5665) to return full Rosh Hashanah-to-Elul Gregorian civil span',
    )
    p_cal.add_argument(
        '--jurisdiction',
        default=None,
        choices=['england', 'scotland', 'catholic-europe', 'protestant-germany', 'sweden', 'russia', 'greece'],
        help='Optional historical jurisdiction for calendar transition rules & Lady Day notes',
    )
    p_cal.add_argument('--output', default=None, help='Optional UTF-8 JSON output file path')

    # 2. decode-archaic-term
    p_lex = sub.add_parser(
        'decode-archaic-term',
        help='Decode archaic causes of death, historic occupations, kinship/legal traps, Latin & court terms',
    )
    p_lex.add_argument('--term', default='', help='Term or abbreviation to search (e.g. "Dropsy", "Cordwainer", "7ber", "Relict")')
    p_lex.add_argument(
        '--category',
        default='all',
        choices=['death', 'occupation', 'kinship', 'latin', 'legal', 'all'],
        help='Filter by lexicon category (default: all)',
    )
    p_lex.add_argument('--limit', type=int, default=25, help='Maximum matches to return (default: 25)')
    p_lex.add_argument('--output', default=None, help='Optional UTF-8 JSON output file path')

    # 3. est-birth-window
    p_bw = sub.add_parser(
        'est-birth-window',
        help='Estimate exact birth window across census/vital records (w/ UK 1841 rounding & outlier detection)',
    )
    p_bw.add_argument(
        '--events',
        default='',
        help='JSON array of {"date": "YYYY-MM-DD", "type": "...", "age": NN} (or @file.json)',
    )
    p_bw.add_argument(
        '--event',
        action='append',
        default=[],
        help='Repeatable event spec: "YYYY-MM-DD:type:age=NN" (e.g. "1841-06-06:uk_census:age=25")',
    )
    p_bw.add_argument('--output', default=None, help='Optional UTF-8 JSON output file path')

    # 4. currency-convert
    p_cur = sub.add_parser(
        'currency-convert',
        help='Exact pre-decimal British £/s/d arithmetic + historical probate/wage contextualizer',
    )
    p_cur.add_argument('--amount', required=True, help='Amount string, e.g. "£45 12s 6d", "5 guineas", "3 marks", "$250"')
    p_cur.add_argument('--year', type=int, default=None, help='Historical year for wage & estate-tier context (e.g. 1820)')
    p_cur.add_argument('--region', default=None, choices=['uk', 'us'], help='Optional region override (uk or us)')
    p_cur.add_argument('--output', default=None, help='Optional UTF-8 JSON output file path')

    args = parser.parse_args()
    try:
        if args.command == 'convert-calendar':
            data = cmd_convert_calendar(args)
        elif args.command == 'decode-archaic-term':
            data = cmd_decode_archaic_term(args)
        elif args.command == 'est-birth-window':
            data = cmd_est_birth_window(args)
        elif args.command == 'currency-convert':
            data = cmd_currency_convert(args)
        else:
            raise ValueError(f'Unknown command {args.command}')
        write_output(data, args.output)
    except Exception as exc:
        print(f'Error: {exc}', file=sys.stderr)
        sys.exit(1)


if __name__ == '__main__':
    main()
