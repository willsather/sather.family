#!/usr/bin/env python3
# Copyright 2026 Jacob Cuthbertson (@ItsCuthulhu)
# Licensed under the Apache License, Version 2.0 (see LICENSE and NOTICE).
#
# /// script
# requires-python = ">=3.10"
# dependencies = []
# ///
"""Stdlib-only CLI for Nordic & Scandinavian genealogy research.

Live HTTP-200 verified API subcommands:
  nb-no           Search National Library of Norway (api.nb.no) for digitized bygdebøker, newspapers & books
  riksarkivet-se  Search Swedish National Archives (data.riksarkivet.se CC0 Open Search API)
  libris-se       Search National Library of Sweden LIBRIS (libris.kb.se) for släktböcker & parish histories

Deterministic forensic subcommands:
  nordic-name-shift  Generate exact patronymic/matronymic shifts, orthographic/US variants & naming warnings
  route-nordic       Route Sweden, Norway, Denmark, Finland & Iceland primary archives and brick-wall traps
"""

import argparse
import fcntl
import json
import os
import re
import time
from urllib import error as urllib_error
from urllib import parse as urllib_parse
from urllib import request as urllib_request

LOCK_FILE = "/tmp/nordic_archives_ratelimit.lock"
MIN_INTERVAL = 1.0
USER_AGENT = "NordicGenealogySkill/1.0 (+https://github.com/ItIsCuthNotCup/genealogy-agent-skills)"

NB_ITEMS_URL = "https://api.nb.no/catalog/v1/items"
RIKSARKIVET_BASE = "https://data.riksarkivet.se/api/records"
LIBRIS_XSEARCH_URL = "https://libris.kb.se/xsearch"


def rate_limited_get_json(url: str, timeout: int = 25, retries: int = 3) -> dict:
    """Fetch JSON with cross-process 1 req/s file-locked rate limiting."""
    last_err: Exception | None = None
    for attempt in range(retries):
        with open(LOCK_FILE, "a+", encoding="utf-8") as lf:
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
                lf.write(f"{time.monotonic():.6f}")
                lf.flush()
            finally:
                fcntl.flock(lf, fcntl.LOCK_UN)

        req = urllib_request.Request(
            url,
            headers={
                "User-Agent": USER_AGENT,
                "Accept": "application/json",
            },
        )
        try:
            with urllib_request.urlopen(req, timeout=timeout) as resp:
                body = resp.read().decode("utf-8", errors="replace")
                return json.loads(body)
        except urllib_error.HTTPError as exc:
            last_err = exc
            if exc.code in (429, 500, 502, 503, 504) and attempt < retries - 1:
                time.sleep(2 ** attempt)
                continue
            raise SystemExit(f"HTTP {exc.code} from {url}: {exc.reason}")
        except urllib_error.URLError as exc:
            last_err = exc
            if attempt < retries - 1:
                time.sleep(2 ** attempt)
                continue
            raise SystemExit(f"Network error for {url}: {exc.reason}")
        except json.JSONDecodeError as exc:
            raise SystemExit(f"Invalid JSON returned by {url}: {exc}")
    raise SystemExit(f"Request failed for {url}: {last_err}")


def cmd_nb_no(args: argparse.Namespace) -> dict:
    size = max(1, min(50, args.limit))
    params: dict[str, str | int] = {"q": args.query, "size": size}
    if args.media_type:
        params["filter"] = f"mediatype:{args.media_type}"
    url = f"{NB_ITEMS_URL}?{urllib_parse.urlencode(params)}"
    data = rate_limited_get_json(url)

    page = data.get("page", {})
    items = data.get("_embedded", {}).get("items", [])
    records = []
    for item in items:
        meta = item.get("metadata", {})
        ids = meta.get("identifiers", {})
        geo = meta.get("geographic", {})
        origin = meta.get("originInfo", {})
        access = item.get("accessInfo", {})
        links = item.get("_links", {})
        urn = ids.get("urn")
        item_id = item.get("id")
        web_target = urn or item_id
        allowed_from = access.get("accessAllowedFrom", "UNKNOWN")
        records.append({
            "id": item_id,
            "urn": urn,
            "title": meta.get("title"),
            "creators": meta.get("creators", []),
            "issued": origin.get("issued"),
            "publisher": origin.get("publisher"),
            "county": geo.get("county"),
            "city": geo.get("city"),
            "geographics": meta.get("subject", {}).get("geographics", []),
            "media_types": meta.get("mediaTypes", []),
            "page_count": meta.get("pageCount"),
            "is_digital": access.get("isDigital"),
            "is_public_domain": access.get("isPublicDomain"),
            "access_allowed_from": allowed_from,
            "viewability": access.get("viewability"),
            "nb_url": f"https://www.nb.no/items/{web_target}" if web_target else None,
            "iiif_manifest": (links.get("presentation") or {}).get("href"),
            "access_note": (
                "Worldwide full-view (public domain)."
                if access.get("isPublicDomain") or allowed_from == "ALL"
                else "Bokhylla / Norwegian-IP scan access (bibliographic search is global; page scans require Norwegian IP or library access)."
            ),
        })

    return {
        "source": "National Library of Norway (Nasjonalbiblioteket)",
        "endpoint": url,
        "query": args.query,
        "media_type": args.media_type,
        "total_elements": page.get("totalElements", 0),
        "returned": len(records),
        "records": records,
    }


def cmd_riksarkivet_se(args: argparse.Namespace) -> dict:
    limit = max(1, min(50, args.limit))
    mode = args.mode
    params: dict[str, str | int] = {"limit": limit}

    if mode == "general":
        endpoint_base = RIKSARKIVET_BASE
        if args.text:
            params["text"] = args.text
        if args.name:
            params["name"] = args.name
        if args.place:
            params["place"] = args.place
        if args.digitised_only:
            params["only_digitised_materials"] = "true"
        if not any(k in params for k in ("text", "name", "place")):
            raise SystemExit("General mode requires at least one of --text, --name, or --place.")
    elif mode == "births":
        endpoint_base = f"{RIKSARKIVET_BASE}/birthrecords"
        fn = args.first_name or args.name
        if fn:
            params["first_name"] = fn
        if args.fathers_name:
            params["fathers_name"] = args.fathers_name
        if args.mothers_name:
            params["mothers_name"] = args.mothers_name
        if args.place:
            params["place"] = args.place
        if not any(k in params for k in ("first_name", "fathers_name", "mothers_name", "place")):
            raise SystemExit("Births mode requires at least one of --first-name/--name, --fathers-name, --mothers-name, or --place.")
    elif mode == "marriages":
        endpoint_base = f"{RIKSARKIVET_BASE}/marriagerecords"
        if args.grooms_name:
            params["grooms_name"] = args.grooms_name
        if args.brides_name:
            params["brides_name"] = args.brides_name
        if args.place:
            params["parish"] = args.place
        if not any(k in params for k in ("grooms_name", "brides_name", "parish")):
            raise SystemExit("Marriages mode requires at least one of --grooms-name, --brides-name, or --place.")
    elif mode == "deeds":
        endpoint_base = f"{RIKSARKIVET_BASE}/indexoftitledeeds"
        if args.property_name:
            params["property_name"] = args.property_name
        if args.place:
            params["parish"] = args.place
        if not any(k in params for k in ("property_name", "parish")):
            raise SystemExit("Deeds mode requires at least one of --property-name or --place.")
    else:
        raise SystemExit(f"Unsupported mode: {mode}")

    if args.year_min is not None:
        params["year_min"] = args.year_min
    if args.year_max is not None:
        params["year_max"] = args.year_max

    url = f"{endpoint_base}?{urllib_parse.urlencode(params)}"
    data = rate_limited_get_json(url)

    records = []
    for item in data.get("items", []):
        meta = item.get("metadata", {})
        links = item.get("_links", {})
        entry: dict = {
            "id": item.get("id"),
            "object_type": item.get("objectType"),
            "type": item.get("type"),
            "caption": item.get("caption"),
            "metadata": meta,
            "api_url": links.get("self"),
            "sok_url": links.get("html") or (f"https://sok.riksarkivet.se/arkiv/{item.get('id')}" if item.get("objectType") == "RecordSet" and item.get("id") else None),
        }
        records.append(entry)

    return {
        "source": "Swedish National Archives (Riksarkivet Open Search API, CC0 1.0)",
        "mode": mode,
        "endpoint": url,
        "total_hits": data.get("totalHits", 0),
        "returned": len(records),
        "records": records,
    }


def cmd_libris_se(args: argparse.Namespace) -> dict:
    n = max(1, min(50, args.limit))
    params = {"query": args.query, "format": "json", "n": n}
    url = f"{LIBRIS_XSEARCH_URL}?{urllib_parse.urlencode(params)}"
    data = rate_limited_get_json(url)
    xs = data.get("xsearch", {})
    raw_list = xs.get("list", [])
    records = []
    for row in raw_list:
        records.append({
            "identifier": row.get("identifier"),
            "title": row.get("title"),
            "creator": row.get("creator"),
            "type": row.get("type"),
            "publisher": row.get("publisher"),
            "date": row.get("date"),
            "language": row.get("language"),
            "isbn": row.get("isbn"),
            "free_online_urls": row.get("free", []),
        })
    return {
        "source": "National Library of Sweden (LIBRIS Xsearch API)",
        "endpoint": url,
        "query": args.query,
        "total_records": xs.get("records", 0),
        "returned": len(records),
        "records": records,
    }


def _genitive_stem(given: str, country: str) -> list[tuple[str, bool]]:
    """Return list of (stem, already_genitive_vowel_or_r) pairs."""
    g = given.strip()
    if not g:
        return []
    gl = g.lower()
    stems: list[tuple[str, bool]] = []

    if country == "iceland":
        if gl.endswith("ur"):
            base = g[:-2]
            stems.append((base, False))
            stems.append((base + "ar", True))
        elif gl.endswith("i"):
            stems.append((g[:-1] + "a", True))
        elif gl.endswith(("s", "x", "z")):
            stems.append((g, True))
        else:
            stems.append((g, False))
        return list(dict.fromkeys(stems))

    # Mainland Nordic (Sweden, Norway, Denmark, Finland)
    if gl == "ole":
        return [("Ol", False), ("Ole", False)]
    if gl in ("olof", "olav", "olaf"):
        return [(g, False), ("Ol", False)]
    if gl in ("per", "pehr", "peder", "petter"):
        return [(g, False)]
    if gl.endswith(("s", "x", "z")):
        stems.append((g, True))
    elif gl.endswith("e") and country in ("norway", "denmark"):
        stems.append((g, False))
        stems.append((g[:-1], False))
    else:
        stems.append((g, False))
    return list(dict.fromkeys(stems))


def _apply_patronymic_suffix(
    stems: list[tuple[str, bool]],
    suffix_with_s: str,
    suffix_no_s: str,
) -> list[str]:
    out = []
    for st, skip_s in stems:
        if skip_s or st.lower().endswith(("s", "x", "z")):
            out.append(st + suffix_no_s)
        else:
            out.append(st + suffix_with_s)
    return list(dict.fromkeys(out))


def _finnish_genitive(given: str) -> str:
    g = given.strip()
    gl = g.lower()
    specials = {
        "matti": "Matin",
        "mikko": "Mikon",
        "pekka": "Pekan",
        "jukka": "Jukan",
        "juho": "Juhon",
        "heikki": "Heikin",
        "erkki": "Erkin",
        "antti": "Antin",
        "paavo": "Paavon",
        "ville": "Villen",
        "kalle": "Kallen",
        "lauri": "Laurin",
        "martti": "Martin",
        "jaakko": "Jaakon",
        "tuomas": "Tuomaan",
        "johannes": "Johanneksen",
    }
    if gl in specials:
        return specials[gl]
    if gl.endswith("i"):
        return g[:-1] + "in"
    if gl.endswith("s"):
        return g[:-1] + "ksen"
    return g + "n"


def _nordic_orthographic_variants(name: str) -> list[str]:
    """Generate deterministic Nordic orthographic and Americanization variants."""
    n = name.strip()
    if not n:
        return []
    variants: list[str] = [n]

    def add(s: str) -> None:
        if s and s not in variants:
            variants.append(s)

    # 1. Diacritic / ligature expansions
    char_maps = [
        {
            "å": "aa", "Å": "Aa",
            "ä": "ae", "Ä": "Ae",
            "æ": "ae", "Æ": "Ae",
            "ö": "oe", "Ö": "Oe",
            "ø": "oe", "Ø": "Oe",
        },
        {
            "å": "a", "Å": "A",
            "ä": "a", "Ä": "A",
            "æ": "a", "Æ": "A",
            "ö": "o", "Ö": "O",
            "ø": "o", "Ø": "O",
        },
        {
            "å": "o", "Å": "O",
            "ä": "e", "Ä": "E",
            "æ": "e", "Æ": "E",
            "ö": "e", "Ö": "E",
            "ø": "e", "Ø": "E",
        },
    ]
    for cmap in char_maps:
        transformed = "".join(cmap.get(ch, ch) for ch in n)
        add(transformed)

    # 2. Classic Nordic <-> American consonant & spelling shifts over current seed list
    seeds = list(variants)
    regex_rules = [
        (r"aa", "a"),
        (r"Aa", "A"),
        (r"qv", "kv"),
        (r"Qv", "Kv"),
        (r"qv", "qu"),
        (r"Qv", "Qu"),
        (r"kv", "qv"),
        (r"Kv", "Qv"),
        (r"ck", "k"),
        (r"th", "t"),
        (r"Th", "T"),
        (r"^J", "Y"),
        (r"^j", "y"),
        (r"^K", "C"),
        (r"^C", "K"),
        (r"v", "w"),
        (r"V", "W"),
        (r"w", "v"),
        (r"W", "V"),
        (r"gaard$", "gard"),
        (r"gård$", "gard"),
        (r"qvist$", "quist"),
        (r"kvist$", "quist"),
        (r"berg$", "burg"),
        (r"sson$", "son"),
        (r"ssen$", "sen"),
        (r"dt$", "t"),
        (r"dsen$", "tsen"),
        (r"dersen$", "tersen"),
    ]
    for base in seeds:
        for pat, rep in regex_rules:
            cand = re.sub(pat, rep, base)
            add(cand)
        # Double-consonant simplification (e.g. Bakken -> Baken, Mattsson -> Matson)
        simplified = re.sub(r"([bcdfghjklmnpqrstvwxz])\1", r"\1", base, flags=re.IGNORECASE)
        add(simplified)
        # Also test ASCII-folded + double-consonant simplification
        ascii_only = "".join({"å": "a", "Å": "A", "ä": "a", "Ä": "A", "æ": "ae", "Æ": "Ae", "ö": "o", "Ö": "O", "ø": "o", "Ø": "O"}.get(c, c) for c in base)
        add(ascii_only)
        add(re.sub(r"([bcdfghjklmnpqrstvwxz])\1", r"\1", ascii_only, flags=re.IGNORECASE))

    return variants


COUNTRY_NAME_WARNINGS = {
    "sweden": {
        "surname_law": "1901 Surname Law (Släktnamnsförordningen) — standardized hereditary family names; before ~1901 rural Swedes primarily used patronymics that changed every generation.",
        "traps": [
            "Patronymic generation shift: Anders Johansson's son Karl is Karl Andersson, and Karl's son Johan is Johan Karlsson!",
            "Soldatnamn (soldier names under Indelningsverket, ~1682–1901): names like Käck, Svärd, Ståhl, Lång, Rask were tied to the soldier's croft (soldattorp), NOT biological bloodlines! Two unrelated men serving consecutively at the same croft took the same soldatnamn, and civilian siblings kept their patronymic.",
            "Husförhörslängder often list BOTH patronymic and soldatnamn/gård; search Swedish parish books by given name + birth date + parish, not just surname.",
        ],
    },
    "norway": {
        "surname_law": "1923 Surname Law (Lov om personnavn) — mandated fixed hereditary surnames for all Norwegians.",
        "traps": [
            "Gårdsnavn (farm name) is an ADDRESS, NOT a hereditary surname! Whenever a tenant/husmann family moved to a new farm or plass, their farm name changed in church and census records.",
            "US/Canadian emigration split: siblings from the same Norwegian couple often adopted DIFFERENT surnames in America — one took the father's patronymic (Olsen), one took their own patronymic (Hansen), one took the birth farm (Bakken), and one took the last farm before sailing!",
            "Dano-Norwegian orthography before 1907/1917 used -sen / -datter and aa (for å), while Nynorsk/modern records may show -sson / -dotter and å.",
        ],
    },
    "denmark": {
        "surname_law": "1828 Royal Decree on Fixed Surnames (gradually enforced in rural parishes through 1856/1904) — froze patronymics like Jensen, Nielsen, Hansen, Pedersen into permanent hereditary family names.",
        "traps": [
            "High patronymic homonymy: Jensen/Nielsen/Hansen/Pedersen account for a huge share of Denmark's population — lock parish (sogn), district (herred), and county (amt) first.",
            "Pre-1828/1856 rural births still shifted patronymics every generation; watch -datter -> -sen transition when daughters took their father's frozen -sen name.",
            "Sønderjylland (North Schleswig) was under Prussian/German administration 1864–1920 — civil registration (Standesämter) was kept in German!",
        ],
    },
    "finland": {
        "surname_law": "1920 Surname Act (Sukunimilaki) & 1906/1935 mass Fennicization movements (converting Swedish names like Lindholm/Söderström into Finnish nature surnames).",
        "traps": [
            "WEST vs. EAST FINLAND DIVIDE: Western Finland used Swedish-style patronymics (-sson/-sdotter) and shifting farm names (talonnimi), whereas Eastern Finland (Savonia & Karelia) had hereditary family surnames (-nen, and early female -tar/-tär) as early as the 1500s–1600s!",
            "SWEDISH CHURCH-BOOK TRAP: Pre-1900 Finnish parish registers (rippikirjat/syntyneet) were kept in Swedish even in purely Finnish-speaking parishes — Juho was recorded as Johan, Heikki as Henrik, Matti as Matts, Liisa as Lisa!",
            "Check HisKi/Astia under BOTH the Swedish church-book spelling and the modern Finnish form.",
        ],
    },
    "iceland": {
        "surname_law": "1925 & 1996 Personal Names Acts — prohibit adopting new hereditary surnames; Iceland retains the living patronymic (and matronymic) system.",
        "traps": [
            "NEVER alphabetize or search Icelanders primarily by patronymic (-sson/-sdóttir); all Icelandic directories (Manntal, Íslendingabók) index by FIRST GIVEN NAME!",
            "Matronymics (using the mother's given name + -son/-dóttir) are legally valid and appear historically as well as in modern records.",
            "Icelandic characters þ/Þ (th), ð/Ð (d/dh), æ/Æ (ae), ö/Ö (o/oe), and acute vowels (á, é, í, ó, ú, ý) are stripped or transliterated in North American immigration records.",
        ],
    },
}


def cmd_nordic_name_shift(args: argparse.Namespace) -> dict:
    country = args.country.lower()
    father = args.father_given.strip()
    mother = (args.mother_given or "").strip()
    farm = (args.farm_name or "").strip()
    soldier = (args.soldier_name or "").strip()

    f_stems = _genitive_stem(father, country)
    male_patronymics: list[str] = []
    female_patronymics: list[str] = []

    if country == "sweden":
        male_patronymics = _apply_patronymic_suffix(f_stems, "sson", "son") + _apply_patronymic_suffix(f_stems, "son", "son")
        female_patronymics = _apply_patronymic_suffix(f_stems, "sdotter", "dotter") + _apply_patronymic_suffix(f_stems, "dotter", "dotter") + _apply_patronymic_suffix(f_stems, "sdr", "dr")
    elif country == "norway":
        male_patronymics = _apply_patronymic_suffix(f_stems, "sen", "sen") + _apply_patronymic_suffix(f_stems, "søn", "søn") + _apply_patronymic_suffix(f_stems, "sson", "son")
        female_patronymics = _apply_patronymic_suffix(f_stems, "sdatter", "datter") + _apply_patronymic_suffix(f_stems, "datter", "datter") + _apply_patronymic_suffix(f_stems, "sdtr", "dtr")
    elif country == "denmark":
        male_patronymics = _apply_patronymic_suffix(f_stems, "sen", "sen") + _apply_patronymic_suffix(f_stems, "søn", "søn")
        female_patronymics = _apply_patronymic_suffix(f_stems, "sdatter", "datter") + _apply_patronymic_suffix(f_stems, "datter", "datter")
    elif country == "finland":
        fi_gen = _finnish_genitive(father)
        male_patronymics = (
            _apply_patronymic_suffix(f_stems, "sson", "son")
            + _apply_patronymic_suffix(f_stems, "son", "son")
            + [f"{fi_gen}poika"]
        )
        female_patronymics = (
            _apply_patronymic_suffix(f_stems, "sdotter", "dotter")
            + _apply_patronymic_suffix(f_stems, "dotter", "dotter")
            + [f"{fi_gen}tytär"]
        )
    elif country == "iceland":
        male_patronymics = _apply_patronymic_suffix(f_stems, "sson", "son") + _apply_patronymic_suffix(f_stems, "son", "son")
        female_patronymics = _apply_patronymic_suffix(f_stems, "sdóttir", "dóttir") + _apply_patronymic_suffix(f_stems, "dóttir", "dóttir")

    male_patronymics = list(dict.fromkeys(male_patronymics))
    female_patronymics = list(dict.fromkeys(female_patronymics))

    matronymics: dict[str, list[str]] = {"male": [], "female": []}
    if mother:
        ml = mother.lower()
        if country == "iceland":
            m_stem = mother[:-1] + "u" if ml.endswith("a") else (mother if ml.endswith(("s", "x", "z")) else mother + "ar")
            matronymics["male"] = [f"{m_stem}son"]
            matronymics["female"] = [f"{m_stem}dóttir"]
        elif country == "sweden":
            matronymics["male"] = [f"{mother}son" if ml.endswith(("s", "x", "z")) else f"{mother}sson"]
            matronymics["female"] = [f"{mother}dotter" if ml.endswith(("s", "x", "z")) else f"{mother}sdotter"]
        elif country in ("norway", "denmark"):
            matronymics["male"] = [f"{mother}sen"]
            matronymics["female"] = [f"{mother}datter" if ml.endswith(("s", "x", "z")) else f"{mother}sdatter"]
        elif country == "finland":
            fi_m = _finnish_genitive(mother)
            matronymics["male"] = [f"{mother}son" if ml.endswith(("s", "x", "z")) else f"{mother}sson", f"{fi_m}poika"]
            matronymics["female"] = [f"{mother}dotter" if ml.endswith(("s", "x", "z")) else f"{mother}sdotter", f"{fi_m}tytär"]

    orthographic_variants: dict[str, list[str]] = {
        "father_given": _nordic_orthographic_variants(father),
        "male_patronymics": [],
        "female_patronymics": [],
    }
    for p in male_patronymics:
        for v in _nordic_orthographic_variants(p):
            if v not in orthographic_variants["male_patronymics"]:
                orthographic_variants["male_patronymics"].append(v)
    for p in female_patronymics:
        for v in _nordic_orthographic_variants(p):
            if v not in orthographic_variants["female_patronymics"]:
                orthographic_variants["female_patronymics"].append(v)
    if mother:
        orthographic_variants["mother_given"] = _nordic_orthographic_variants(mother)
    if farm:
        orthographic_variants["farm_name"] = _nordic_orthographic_variants(farm)
    if soldier:
        orthographic_variants["soldier_name"] = _nordic_orthographic_variants(soldier)

    us_immigrant_candidates = []
    us_immigrant_candidates.extend(orthographic_variants["male_patronymics"][:6])
    if farm:
        us_immigrant_candidates.extend(orthographic_variants["farm_name"][:4])
    if soldier:
        us_immigrant_candidates.extend(orthographic_variants["soldier_name"][:4])

    warnings = list(COUNTRY_NAME_WARNINGS[country]["traps"])
    if farm:
        warnings.append(
            f"Farm name '{farm}' supplied: treat as a geographic residence marker (gårdsnavn/torp/talo). "
            "Verify whether the family moved farms (changing the name) or froze it on emigration/surname-law adoption."
        )
    if soldier:
        warnings.append(
            f"Soldier name '{soldier}' supplied: verify regimental muster roll (Generalmönsterrullor) and croft number (soldattorp) "
            "before assuming two men with '{soldier}' are father/son or brothers!"
        )

    return {
        "country": country,
        "inputs": {
            "father_given": father,
            "mother_given": mother or None,
            "farm_name": farm or None,
            "soldier_name": soldier or None,
        },
        "surname_law": COUNTRY_NAME_WARNINGS[country]["surname_law"],
        "children_patronymics": {
            "male": male_patronymics,
            "female": female_patronymics,
            "next_generation_reminder": (
                f"Each son's own children will NOT keep '{male_patronymics[0]}' in pre-surname-law records — "
                "they will carry the SON's given name + -sson/-sen/-poika/-son!"
            ),
        },
        "matronymic_possibilities": matronymics if mother else None,
        "orthographic_and_americanization_variants": orthographic_variants,
        "likely_emigrant_surnames_to_search": list(dict.fromkeys(us_immigrant_candidates)),
        "warnings": warnings,
    }


NORDIC_ROUTES = {
    "sweden": {
        "country": "Sweden (Sverige)",
        "surname_cutoff": "1901 Surname Law (Släktnamnsförordningen); patronymics & soldatnamn before ~1901.",
        "primary_portals": [
            {
                "name": "Riksarkivet Digitala forskarsalen & Open Search API (sok.riksarkivet.se / data.riksarkivet.se)",
                "url": "https://sok.riksarkivet.se/",
                "status": "VERIFIED",
                "notes": "100% free high-resolution parish scans + CC0 Open Search API (use `riksarkivet-se` subcommand!).",
            },
            {
                "name": "LIBRIS National Library Catalog (libris.kb.se/xsearch)",
                "url": "https://libris.kb.se/",
                "status": "VERIFIED",
                "notes": "Free API for Swedish släktböcker (family genealogies), herdaminnen (clergy bios), and local histories (use `libris-se`).",
            },
            {
                "name": "ArkivDigital (arkivdigital.se)",
                "url": "https://www.arkivdigital.se/",
                "status": "DOCUMENTED",
                "notes": "Subscription portal with high-res color scans and nationwide 'Befolkningen i Sverige 1800–1947' index.",
            },
            {
                "name": "EMIWEB / Emihamn (Swedish Emigration Archives)",
                "url": "https://www.emiweb.eu/",
                "status": "DOCUMENTED",
                "notes": "Police emigration passenger lists (Gothenburg, Malmö, Stockholm, Kalmar, Norrköping) & Swedish-American church books.",
            },
        ],
        "key_record_classes": [
            {"record": "Husförhörslängder (Household Examination Books, ~1686–1894) & Församlingsböcker (1895+)", "why": "World's best continuous annual population trail: lists entire household, birthdates/parishes, literacy, smallpox vaccination, move-in/move-out dates & exact cross-referenced page/parish!"},
            {"record": "Flyttningslängder (Moving-In Inflyttningslängder & Moving-Out Utflyttningslängder)", "why": "Explicitly bridges parish-to-parish migration and emigration to North America ('till Amerika')."},
            {"record": "Födelse-, Vigsel- och Dödböcker (Birth, Marriage & Death Registers)", "why": "Primary vital dates; always verify against the Husförhörslängd household page."},
            {"record": "Bouppteckningar (Estate Inventories / Probate)", "why": "Lists surviving spouse, all living children, married daughters' husbands, and minor children's guardians — breaks brick walls where parish books burned!"},
            {"record": "Generalmönsterrullor (Military Muster Rolls)", "why": "Identifies Indelningsverket soldiers' birthplaces, service dates, and why a soldatnamn was assigned to a specific croft."},
        ],
        "era_guidance": {
            "pre-1800": "Trace backward via Husförhörslängder (starting late 1600s/1700s), Bouppteckningar, Mantalslängder (tax rolls), and Dombok (district court protocols).",
            "1800-1900": "Chain Husförhörslängd -> Flyttningslängd -> Birth book; expect patronymics and soldatnamn.",
            "1900-present": "Församlingsböcker, Sveriges dödbok, 1901 Surname Law stabilization, and Riksarkivet 70-year privacy boundary.",
            "emigration": "Check Utflyttningslängd ('Amerika') + Gothenburg/Malmö police passenger lists + Swedish-American Lutheran (Augustana) church records.",
        },
    },
    "norway": {
        "country": "Norway (Norge)",
        "surname_cutoff": "1923 Surname Law (Lov om personnavn); patronymic + changing gårdsnavn (farm address) before 1923.",
        "primary_portals": [
            {
                "name": "Digitalarkivet (Arkivverket / National Archives of Norway)",
                "url": "https://www.digitalarkivet.no/",
                "status": "VERIFIED",
                "notes": "100% free open portal: national censuses, Ministerialbøker, Klokkerbøker, Skifteprotokoller, Emigrantprotokoller.",
            },
            {
                "name": "National Library of Norway API (api.nb.no / nb.no)",
                "url": "https://www.nb.no/",
                "status": "VERIFIED",
                "notes": "Full-text search across ~15,000+ digitized bygdebøker (local farm histories) & newspapers (use `nb-no` subcommand; watch NORWAY-IP Bokhylla flag!).",
            },
        ],
        "key_record_classes": [
            {"record": "National Censuses (Folketellinger: 1801, 1865, 1875, 1891, 1900, 1910, 1920)", "why": "Free on Digitalarkivet (plus 1701 male census & 1664–1666 vicar/bailiff rolls). 1910 & 1920 include exact birthdates and birth parishes!"},
            {"record": "Ministerialbøker (Minister's Parish Book) & Klokkerbøker (Clerk's Duplicate)", "why": "Duplicate parallel church registers — if the Ministerialbok burned or is faded, check the Klokkerbok!"},
            {"record": "Bygdebøker (Local Farm & Family Histories via nb.no)", "why": "Farm-by-farm genealogies reconstructing multi-century tenant/owner chains (verify every claim against original Digitalarkivet church/probate scans!)."},
            {"record": "Skifteprotokoller (Probate Registers) & Emigrantprotokoller", "why": "Skifte names all heirs and husbands; police emigrant protocols (Oslo/Kristiania, Bergen, Trondheim, Stavanger, Kristiansand) give exact farm, age, destination, and ship."},
        ],
        "era_guidance": {
            "pre-1800": "Bridge 1801 Census -> 1700s Ministerialbøker -> Skifteprotokoller (probate) -> 1701 Census / 1664–1666 rolls -> Tingbøker (court books).",
            "1800-1900": "Use 1865/1875/1891/1900 censuses + Ministerialbok/Klokkerbok + Bygdebøker for farm changes.",
            "1900-present": "1910 & 1920 Censuses (100-year privacy release), 1923 Surname Law locks family surnames.",
            "emigration": "Search Digitalarkivet Emigrantprotokoller AND remember siblings often adopted different surnames (patronymic vs. birth farm vs. last farm).",
        },
    },
    "denmark": {
        "country": "Denmark (Danmark)",
        "surname_cutoff": "1828 Royal Decree on Fixed Surnames (rural enforcement 1828–1856/1904).",
        "primary_portals": [
            {
                "name": "Rigsarkivet / Arkivalieronline (sa.dk / arkivalieronline.rigsarkivet.dk)",
                "url": "https://arkivalieronline.rigsarkivet.dk/",
                "status": "DOCUMENTED",
                "notes": "100% free high-res scans of Kirkebøger (parish books), Folketællinger (censuses), Lægdsruller (military rolls), and Skifteprotokoller (timed out from sandbox; verify in browser).",
            },
            {
                "name": "Dansk Demografisk Database (ddd.dda.dk / Rigsarkivet)",
                "url": "https://www.ddd.dda.dk/",
                "status": "DOCUMENTED",
                "notes": "Volunteer-transcribed Danish census & emigration indexes (some legacy HTTP 406/header quirks; pair with Link-Lives / Rigsarkivet).",
            },
            {
                "name": "Københavns Stadsarkiv — Politiets Registerblade (kbharkiv.dk)",
                "url": "https://kbharkiv.dk/",
                "status": "DOCUMENTED",
                "notes": "Copenhagen police registration cards (1890–1923) tracking every resident's address moves, birthplace, spouse, and children (HTTP 202 challenge to scripts; use interactively).",
            },
        ],
        "key_record_classes": [
            {"record": "Kirkebøger (Parish Registers, organized by Amt -> Herred -> Sogn)", "why": "Births/baptisms, confirmations (name parents & vaccination), marriages, burials, and tilgangs-/afgangslister (arrivals/departures, ~1814–1875)."},
            {"record": "Folketællinger (Censuses: 1787, 1801, 1834, 1840, 1845, 1850, 1855, 1860, 1870, 1880, 1890, 1901, 1906, 1911, 1916, 1921, 1925, 1930, 1940)", "why": "Frequent national censuses giving exact parish of birth (from 1845 onward!)."},
            {"record": "Lægdsruller (Military Levying/Conscription Rolls, 1789–1930s)", "why": "Tracks rural males from birth to age ~38 across every parish move (exact serial numbers link rolls!)."},
            {"record": "Politiets Registerblade (Copenhagen 1890–1923) & Københavns Udskrivningsarkiver", "why": "Solves big-city Copenhagen disappearance cases."},
        ],
        "era_guidance": {
            "pre-1800": "1787 & 1801 Censuses + Kirkebøger + Skifteprotokoller (estate probate) & Fæsteprotokoller (tenant farm leases).",
            "1800-1900": "Chain 1834–1890 Censuses + Lægdsruller (men) + Tilgangs-/Afgangslister; watch 1864–1920 German civil Standesämter in Sønderjylland!",
            "1900-present": "1901–1940 Censuses + Politiets Registerblade (Copenhagen) + 1904 Name Act.",
            "emigration": "Copenhagen Police Emigration Registers (Udvandrerprotokoller, 1868–1940) on Rigsarkivet / DDD.",
        },
    },
    "finland": {
        "country": "Finland (Suomi / Finland)",
        "surname_cutoff": "1920 Surname Act (Sukunimilaki); East Finland (Savonia/Karelia) hereditary -nen surnames since 1500s vs. West Finland patronymics/farm names.",
        "primary_portals": [
            {
                "name": "Kansallisarkisto Astia (National Archives of Finland)",
                "url": "https://astia.narc.fi/uusiastia/",
                "status": "VERIFIED",
                "notes": "Free high-res church books (rippikirjat, syntyneet), henkikirjat (poll tax), military rolls, and Karelian evacuee archives.",
            },
            {
                "name": "HisKi — Genealogical Society of Finland Parish Index",
                "url": "https://hiski.genealogia.fi/hiski?en",
                "status": "DOCUMENTED",
                "notes": "Free volunteer index of Finnish baptisms, marriages, and burials (Cloudflare-gated to automated scripts — use interactively in browser!).",
            },
            {
                "name": "Finna.fi (Finnish Archives, Libraries & Museums Portal)",
                "url": "https://www.finna.fi/",
                "status": "DOCUMENTED",
                "notes": "National aggregator for Finnish photos, newspapers, & archival items (api.finna.fi is Cloudflare-gated — use interactively in browser!).",
            },
            {
                "name": "SSHY / FFHA (Finland's Family History Association)",
                "url": "https://www.sukuhistoria.fi/",
                "status": "DOCUMENTED",
                "notes": "Digitized parish books & member-area modern church books + Katiha (Karelia Database).",
            },
        ],
        "key_record_classes": [
            {"record": "Rippikirjat / Kommunionböcker (Communion / Household Books)", "why": "Finnish equivalent of Swedish Husförhörslängder — follows whole families across farms/villages with birthdates and move notes."},
            {"record": "Henkikirjat / Mantalslängder (Annual Poll Tax Lists)", "why": "Covers gaps where parish books burned or were lost in wars."},
            {"record": "1939–1944 Karelian Evacuee Records (Siirtokarjalaisten tie & Katiha / Kansallisarkisto Mikkeli)", "why": "Essential for ~407,000–420,000 Finns displaced from ceded Karelia/Ladoga/Petsamo during the Winter & Continuation Wars; parish books of ceded parishes are held at Mikkeli / digitized in Astia."},
        ],
        "era_guidance": {
            "pre-1800": "Swedish-period church books (in Swedish!), Henkikirjat, and SAY (Suomen asutuksen yleisluettelo, 1539–1809 settlement index).",
            "1800-1900": "HisKi (search Swedish spellings: Johan/Juho, Henrik/Heikki, Matts/Matti!) -> verify in Astia Rippikirjat scans.",
            "1900-present": "1906/1935 mass Fennicization of surnames, 1920 Surname Act, and 1939–1944 Karelian evacuee archives.",
            "emigration": "Migration Institute of Finland (Siirtolaisuusinstituutti) passport & passenger lists (Hanko/Turku -> Hull -> North America).",
        },
    },
    "iceland": {
        "country": "Iceland (Ísland)",
        "surname_cutoff": "Living patronymic/matronymic system (1925 & 1996 Name Laws prohibit new hereditary surnames).",
        "primary_portals": [
            {
                "name": "Manntalsvefur — National Archives of Iceland Censuses (manntal.is)",
                "url": "https://manntal.is/",
                "status": "VERIFIED",
                "notes": "Free searchable national censuses including 1703 (world's first complete nominal national census!) through 1920.",
            },
            {
                "name": "Íslendingabók (Book of Icelanders)",
                "url": "https://www.islendingabok.is/",
                "status": "DOCUMENTED",
                "notes": "Comprehensive Icelandic genealogy database (restricted to users with an Icelandic Kennitala national ID).",
            },
            {
                "name": "Tímarit.is (National and University Library of Iceland)",
                "url": "https://timarit.is/",
                "status": "DOCUMENTED",
                "notes": "Free digitized Icelandic newspapers & minningargreinar obituaries (blocks automated script scraping with HTTP 403 — browse directly).",
            },
        ],
        "key_record_classes": [
            {"record": "1703 Census (Manntalið 1703)", "why": "World's oldest surviving complete nominal national census — records every inhabitant by given name, patronymic, age, role, and farm!"},
            {"record": "Manntöl (1801, 1816, 1835–1920 Censuses) & Kirkjubækur (Parish Books)", "why": "Continuous nationwide coverage across every sýsla (county) and hreppur/sókn (parish)."},
            {"record": "Minningargreinar (Newspaper Memorial Obituaries via Tímarit.is / Morgunblaðið)", "why": "Icelandic obituaries routinely list full multi-generation descendants and parents."},
        ],
        "era_guidance": {
            "pre-1800": "1703 Census -> 1729/1762/1785 partial censuses -> Kirkjubækur & Jarðabók Árna Magnússonar og Páls Vídalíns.",
            "1800-1900": "Chain 1801, 1816, 1835–1890 Manntal censuses + Kirkjubækur (index by FIRST GIVEN NAME!).",
            "1900-present": "1901, 1910, 1920 Manntal + Tímarit.is obituaries + Íslendingabók (via Icelandic relatives/Kennitala).",
            "emigration": "Vesturfaraskrá (1870–1914 Western Icelandic emigrants to Manitoba/North Dakota/Utah/Saskatchewan).",
        },
    },
}


def cmd_route_nordic(args: argparse.Namespace) -> dict:
    c = args.country.lower()
    era = args.era
    if c == "all":
        routes = {}
        for k, v in NORDIC_ROUTES.items():
            entry = dict(v)
            if era != "all":
                entry["selected_era_guidance"] = {era: v["era_guidance"][era]}
            routes[k] = entry
        return {"country": "all", "era": era, "routes": routes}

    v = dict(NORDIC_ROUTES[c])
    if era != "all":
        v["selected_era_guidance"] = {era: v["era_guidance"][era]}
    return {"country": c, "era": era, "route": v}


def main() -> None:
    parser = argparse.ArgumentParser(description="Nordic & Scandinavian genealogy helper CLI")
    sub = parser.add_subparsers(dest="cmd", required=True)

    # 1. nb-no (live HTTP-200)
    p_nb = sub.add_parser("nb-no", help="Search National Library of Norway API (bygdebøker, newspapers, books)")
    p_nb.add_argument("--query", required=True, help="Search query (e.g., surname + bygdebok or parish/farm)")
    p_nb.add_argument("--media-type", default="", help="Optional filter: bøker, aviser, tidsskrift, foto, kart")
    p_nb.add_argument("--limit", type=int, default=10, help="Results per page (1-50, default 10)")
    p_nb.add_argument("--output", required=True, help="Output JSON path")

    # 2. riksarkivet-se (live HTTP-200)
    p_ra = sub.add_parser("riksarkivet-se", help="Search Swedish National Archives Open Search API (CC0 1.0)")
    p_ra.add_argument("--mode", default="general", choices=["general", "births", "marriages", "deeds"])
    p_ra.add_argument("--text", default="", help="General mode: full-text query")
    p_ra.add_argument("--name", default="", help="General/births mode: person name")
    p_ra.add_argument("--first-name", default="", help="Births mode: child's first name")
    p_ra.add_argument("--fathers-name", default="", help="Births mode: father's name")
    p_ra.add_argument("--mothers-name", default="", help="Births mode: mother's name")
    p_ra.add_argument("--grooms-name", default="", help="Marriages mode: groom's name")
    p_ra.add_argument("--brides-name", default="", help="Marriages mode: bride's name")
    p_ra.add_argument("--property-name", default="", help="Deeds mode: property/farm name")
    p_ra.add_argument("--place", "--parish", dest="place", default="", help="Place or parish name")
    p_ra.add_argument("--year-min", type=int, default=None, help="Minimum year")
    p_ra.add_argument("--year-max", type=int, default=None, help="Maximum year")
    p_ra.add_argument("--digitised-only", action="store_true", help="General mode: restrict to digitised materials")
    p_ra.add_argument("--limit", type=int, default=10, help="Max results (1-50, default 10)")
    p_ra.add_argument("--output", required=True, help="Output JSON path")

    # 3. libris-se (live HTTP-200)
    p_lib = sub.add_parser("libris-se", help="Search National Library of Sweden LIBRIS Xsearch API")
    p_lib.add_argument("--query", required=True, help="Search query (e.g., 'släktbok Andersson')")
    p_lib.add_argument("--limit", type=int, default=10, help="Max results (1-50, default 10)")
    p_lib.add_argument("--output", required=True, help="Output JSON path")

    # 4. nordic-name-shift (deterministic)
    p_ns = sub.add_parser("nordic-name-shift", help="Generate patronymics, orthographic/US variants & naming warnings")
    p_ns.add_argument("--father-given", required=True, help="Father's given name (e.g., Anders, Ole, Jón)")
    p_ns.add_argument("--mother-given", default="", help="Optional mother's given name")
    p_ns.add_argument("--farm-name", default="", help="Optional farm name (gårdsnavn / torp / talo)")
    p_ns.add_argument("--soldier-name", default="", help="Optional Swedish soldier name (soldatnamn)")
    p_ns.add_argument("--country", required=True, choices=["sweden", "norway", "denmark", "finland", "iceland"])
    p_ns.add_argument("--output", required=True, help="Output JSON path")

    # 5. route-nordic (deterministic)
    p_rt = sub.add_parser("route-nordic", help="Route primary archives & traps for Nordic countries")
    p_rt.add_argument("--country", required=True, choices=["sweden", "norway", "denmark", "finland", "iceland", "all"])
    p_rt.add_argument("--era", default="all", choices=["all", "pre-1800", "1800-1900", "1900-present", "emigration"])
    p_rt.add_argument("--output", required=True, help="Output JSON path")

    args = parser.parse_args()
    handlers = {
        "nb-no": cmd_nb_no,
        "riksarkivet-se": cmd_riksarkivet_se,
        "libris-se": cmd_libris_se,
        "nordic-name-shift": cmd_nordic_name_shift,
        "route-nordic": cmd_route_nordic,
    }
    result = handlers[args.cmd](args)
    out_dir = os.path.dirname(os.path.abspath(args.output))
    if out_dir:
        os.makedirs(out_dir, exist_ok=True)
    with open(args.output, "w", encoding="utf-8") as fh:
        json.dump(result, fh, ensure_ascii=False, indent=2)
    print(f"Wrote {args.output} ({args.cmd})")


if __name__ == "__main__":
    main()
