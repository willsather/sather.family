#!/usr/bin/env python3
# Copyright 2026 Jacob Cuthbertson (@ItsCuthulhu)
# Licensed under the Apache License, Version 2.0 (see LICENSE and NOTICE).
#
# /// script
# requires-python = ">=3.10"
# dependencies = []
# ///
"""CLI for reverse-engineering Americanized/Ellis-Island/dialect surnames
and routing surname origins to primary European & North American archives.
"""

import argparse
import json
import re
import sys

# Verified phonetic, paleographic, and Ellis-Island/census drift rules by origin
ORIGIN_RULES = {
    'italian': {
        'notes': (
            'Pre-1861 Italy spoke regional languages (Neapolitan, Sicilian, Calabrian). '
            'Terminal vowels (-o/-a/-i/-e) drop or swap in US censuses and PA/NY indexes; '
            'intervocalic p/b, c/g, t/d, l/r, f/ph drift; articles (Di/De/La/Lo) merge or drop.'
        ),
        'substitutions': [
            (r'^(Di|De)\s+', ['Di ', 'De ', 'Di', 'De', '']),
            (r'politano$', ['politano', 'poletano', 'politan', 'politand', 'politans']),
            (r'^Napoletan\w*$', ['Napoletano', 'Napolitano', 'Neapolitan', 'Neopolitan', 'Nofalitany']),
            (r'^Napolitan\w*$', ['Napolitano', 'Napoletano', 'Neapolitan', 'Neopolitan', 'Nofalitany']),
            (r'^Ne[ao]politan\w*$', ['Napoletano', 'Napolitano', 'Neapolitan', 'Neopolitan']),
            (r'^Trapani\w*$', ['Trapani', 'Trappen', 'Trappan', 'Traffan', 'Trappano', 'Tropeano']),
            (r'^Trapp[ae]n\w*$', ['Trapani', 'Trappen', 'Trappan', 'Traffan', 'Trappano']),
            (r'^Franc(ia|o)\w*$', ['Francia', 'Franco', 'Francio', 'Fuonica', 'Frioce', 'France']),
            (r'^Papia$', ['Papia', 'Pasia', 'Pappia', 'Papi']),
            (r'^Calderar\w*$', ['Calderaro', 'Calderora', 'Calderaio', 'Calderar', 'Calderone']),
            (r'o$', ['o', 'a', 'i', 'e', '']),
            (r'i$', ['i', 'e', 'o', 'y', '']),
            (r'a$', ['a', 'e', 'o', '']),
            (r'pp', ['pp', 'p', 'ff']),
            (r'cc', ['cc', 'c', 'ch', 'k']),
            (r'zz', ['zz', 'z', 'ts', 's']),
            (r'gli', ['gli', 'li', 'll', 'ly']),
            (r'gn', ['gn', 'n', 'ni', 'ny']),
            (r'c([ei])', [r'c\1', r'ch\1', r's\1']),
        ],
        'archives': [
            'Archivio di Stato provincial portals (e.g., Salerno assa.cultura.gov.it, Cosenza postercosenza.cultura.gov.it, Messina asmessina.cultura.gov.it)',
            'ItalianParishRecords.org (public Google Drive civil & parish index spreadsheets)',
            'Portale Antenati (antenati.cultura.gov.it — Stato Civile 1809-1929)',
            'NARA Passenger Lists (T715 / PAS_IT) & US Naturalization Petitions (check pre-1865 renamed comuni & post-1920 carved-out comuni)',
            'US State Vital Indexes (e.g., PHMC Pennsylvania Birth 1906-1919 & Death 1906-1975 PDFs)',
        ],
    },
    'scots-ulster': {
        'notes': (
            'Lowland Scots and Ulster-Scots clerks alternated -th-/-l-/-lv- and inserted/dropped '
            'epenthetic vowels (Cuthbertson/Culbertson/Culvertson/Cutherbertson). '
            'Always search all spellings in the same parish and census.'
        ),
        'substitutions': [
            (r'Cuth?bert', ['Cuthbertson', 'Culbertson', 'Culvertson', 'Cutherbertson', 'Cudbertson', 'Cuthbertsone', 'Cudbertsoune']),
            (r'Culbert', ['Culbertson', 'Cuthbertson', 'Culvertson', 'Cutherbertson', 'Cudbertson']),
            (r'F[yi]ff?e?$', ['Fife', 'Fyfe', 'Fyffe', 'Fiffe']),
            (r'Nick?le|Nicholl?', ['Nickle', 'Nicholl', 'Nichole', 'Nicol', 'Nicoll', 'McNicholl', 'McNickle']),
            (r'Rea?d|Rie?d', ['Read', 'Reid', 'Ried', 'Reed']),
            (r'Corscad+en|Coscadden', ['Corscaden', 'Corscadden', 'Coscadden', 'Corsecadden', 'Corskadden']),
            (r'McGrath|Magrath', ['McGrath', 'Magrath', 'McGra', 'McGraw']),
            (r'Robb?$', ['Robb', 'Rob', 'Robe']),
            (r'^(Mc|Mac)', ['Mc', 'Mac', 'M\'', '']),
        ],
        'archives': [
            'PRONI Will Calendars & Will Books (apps.proni.gov.uk/WillsCalendar_IE/ — survived 1922 fire)',
            'PRONI 1912 Ulster Covenant & Valuation Revision Books (VAL/12/B)',
            'IGP-Web county church/burial/census transcripts (igp-web.com) & FailteRomhat (Griffith Valuation & 1796 Flaxgrowers)',
            'Scottish Record Society Commissariot Testaments (Glasgow CC9/7, Edinburgh, Ayr, St Andrews, Dumfries, Lauder)',
            '1608-1631 Ulster Plantation & Muster Rolls, 1641 Depositions (TCD), 1663-66 Hearth Money Rolls, 1740 Protestant Householders',
            'North American/Australian emigrant-sibling death & marriage certificates (name parents & mothers maiden names)',
        ],
    },
    'german': {
        'notes': (
            'German umlauts (ä/ö/ü) anglicize to ae/oe/ue or a/e/ee/i; -hausen -> -house; '
            'd/t, b/p, k/g, v/f/w interchange in Pennsylvania Dutch & Palatine registers.'
        ),
        'substitutions': [
            (r'Hübner|Huebner|Heebner', ['Hübner', 'Huebner', 'Heebner', 'Hubner', 'Hibner']),
            (r'Rittinghausen|Rittenhouse', ['Rittinghausen', 'Rittershausen', 'Rittenhouse', 'Rittenhuysen']),
            (r'Beideman|Beitenman', ['Beideman', 'Bideman', 'Beitenman', 'Beidemann', 'Biedermann']),
            (r'Häger|Hager', ['Häger', 'Haeger', 'Hager', 'Hagar']),
            (r'Jäckel|Yeakel', ['Jäckel', 'Jaeckel', 'Yeakel', 'Yaeckel', 'Jeckel']),
            (r'ä', ['ä', 'ae', 'a', 'e']),
            (r'ö', ['ö', 'oe', 'o', 'e']),
            (r'ü', ['ü', 'ue', 'u', 'ee', 'i']),
            (r'hausen$', ['hausen', 'house', 'huysen']),
            (r'mann$', ['mann', 'man']),
            (r'tz', ['tz', 'z', 'ts', 's']),
        ],
        'archives': [
            'Regional German Kirchenbücher (Archion, Matricula, FamilySearch Rhineland/Baden/Württemberg/Silesia/Hesse)',
            'Pennsylvania German Reformed, Lutheran & Schwenkfelder registers (Tohickon, Falkner Swamp, Trumbauersville, Brecht 1923)',
            'Strassburger & Hinke Pennsylvania German Pioneers (1727-1808 ship lists)',
            'Allgemeine Deutsche Biographie (Wikisource) & regional Ortssippenbücher / Ortsfamilienbücher',
        ],
    },
    'french': {
        'notes': (
            'Huguenot & Walloon surnames migrating via the Netherlands/England to NY/NJ/PA '
            'often gain trailing -e or phonetic r/d shifts (Bodin -> Bodine/Bordine; Le Conte -> Lecount).'
        ),
        'substitutions': [
            (r'Bodine?|Bordine', ['Bodin', 'Bodine', 'Bordine', 'Boudin', 'Baudin']),
            (r'^(Le|La|De|Du)\s*', ['Le ', 'La ', 'De ', 'Du ', 'Le', 'De', '']),
            (r'eau$', ['eau', 'eaux', 'o', 'ow']),
            (r'in$', ['in', 'ine', 'ein']),
        ],
        'archives': [
            'Archives Départementales (Charente-Maritime/Saintonge, Bas-Rhin, etc. — État Civil & registres protestants)',
            'Walloon & French Reformed church books in Leiden, Amsterdam, London (Threadneedle St), Staten Island, and Somerset Co., NJ',
            'New Jersey Archives Calendar of Wills (NJ Colonial Probate Files)',
        ],
    },
    'dutch': {
        'notes': (
            'Dutch patronymics (-sen/-sz/-dr) and locative prefixes (Van/Op den/Ter) fuse or anglicize in NY/NJ/PA.'
        ),
        'substitutions': [
            (r'Van\s+L(iew|eeuwen|ewe)', ['Van Liew', 'Van Lewe', 'Van Leeuwen', 'Van Lieuw', 'Van Lew']),
            (r'Op\s+den\s+Graeff', ['Op den Graeff', 'Updegraff', 'Updegrove', 'Opdengraeff']),
            (r'^(Van|Vander|Van der)\s+', ['Van ', 'Van der ', 'Vander ', 'Van', '']),
            (r'ij', ['ij', 'y', 'ei']),
            (r'oe', ['oe', 'oo', 'u']),
            (r'eeu', ['eeu', 'ew', 'iew']),
        ],
        'archives': [
            'OpenArchieven.nl & WieWasWie.nl (DTB doop/trouw/begraaf registers)',
            'Provincial portals (AlleGroningers, Zeeuws Archief, Gelders Archief, Noord-Hollands Archief)',
            'Dutch Reformed Church records of New Amsterdam, Brooklyn, Flatbush, Raritan & Readington (NJ)',
        ],
    },
    'jewish': {
        'notes': (
            'Fixed Ashkenazi surnames arrived late (Austria 1787, Pale 1804–1845, Poland 1821, Romania 1870s); '
            'spellings shift across Yiddish/Polish/Russian/German/Romanian (-wicz/-vitch/-ovici, -ski/-ska feminine, '
            'sz/sh/sch, cz/ch/tsch, w/v) and Libyan Judeo-Arabic/Italian (Guetta/Gheta, Haddad/Chadad, Halfon/Khalfon, '
            'Arbib/Harbib, Raccah/Rakah, Labi/Labì). Names were NOT changed by Ellis Island inspectors — trace '
            'ticket-office transliteration and post-arrival informal/formal changes via immigrant-name-change-forensics.'
        ),
        'substitutions': [
            (r'wicz$|witz$|vitch$|ovici$|ovich$', ['wicz', 'witz', 'vitch', 'vich', 'ovici', 'ovich', 'wits']),
            (r'sk[aiy]$|skiy$', ['ski', 'ska', 'sky', 'skiy']),
            (r'escu$|esco$', ['escu', 'esco', 'esku']),
            (r'sch|sh|sz', ['sch', 'sh', 'sz']),
            (r'cz|ch|tsch', ['cz', 'ch', 'tsch']),
            (r'stein$', ['stein', 'stine', 'steyn', 'shtein']),
            (r'berg$', ['berg', 'burg', 'bark']),
            (r'^(Gu|Gh)ett?a$', ['Guetta', 'Gheta', 'Ghetta', 'Gueta']),
            (r'^(Ch|Kh|H)add?ad$', ['Haddad', 'Chadad', 'Khadad', 'Hadad']),
            (r'^(Ch|Kh|H)alfon$', ['Halfon', 'Khalfon', 'Chalfon']),
            (r'^(H)?arbib$', ['Arbib', 'Harbib', 'Arbiv']),
            (r'^Ra(cc|k)ah$', ['Raccah', 'Rakah', 'Racca']),
            (r'^Lab[iì]$', ['Labi', 'Labì', 'Labbi']),
            (r'^Naho?um$|^Nacoum$', ['Nahum', 'Nahoum', 'Nacoum', 'Naum']),
            (r'v', ['v', 'w', 'f']),
        ],
        'archives': [
            'Routes to Roots Foundation (rtrfoundation.org — town survival inventory FIRST!)',
            'JRI-Poland Legacy Search (legacy.jri-poland.org — index only, pair with Szukaj w Archiwach / AGAD Fond 300)',
            'JewishGen Unified & Country DBs (Poland, Lithuania/LitvakSIG, Gesher Galicia, Romania/1942 Tabele Barbatilor, Hungary, JOWBR)',
            'Austria: DÖW Opferdatenbank (doew.at), ANNO Newspapers (anno.onb.ac.at), Lehmann Wiener Adressbuch (digital.wienbibliothek.at), IKG Wien (secure.ikg-wien.at)',
            'Libya & Italy: CDEC Digital Library (digital-library.cdec.it), JDC Archives (search.archives.jdc.org), Arolsen Archives (Giado & Bergen-Belsen), NLI CAHJP URO BEG files',
            'Yad Vashem (5M names; Pages of Testimony = memory, not death certificates) & Arolsen Archives (submit free inquiry if unindexed online)',
        ],
    },
    'hispanic': {
        'notes': (
            'Spanish dual surnames place paternal first and maternal second (Portuguese/Brazilian reverses them). '
            'US clerks frequently dropped the maternal surname, filed under the last token, or stripped accents (ñ/n, b/v, s/z/c, ll/y, j/g, h silent). '
            'Use latin-american-caribbean-and-hispanic-genealogy parse-dual-surname for full splitting.'
        ),
        'substitutions': [
            (r'ñ', ['ñ', 'n', 'ny', 'ni']),
            (r'ez$', ['ez', 'es', 'is']),
            (r'z$', ['z', 's']),
            (r'll', ['ll', 'y', 'l']),
            (r'v', ['v', 'b']),
            (r'b', ['b', 'v']),
            (r'^H', ['H', '']),
        ],
        'archives': [
            'FamilySearch Latin America & Spain Civil Registration & Catholic Parish Registers (4-grandparent baptisms & dispensas)',
            'NARA US–Mexico Border Crossings (1895–1964), CEMLA Argentina (browser), Museu da Imigração SP, Arquivo Nacional SIAN',
        ],
    },
    'portuguese-brazilian': {
        'notes': (
            'Pre-1943 Portuguese & Brazilian parish/cartório clerks used archaic orthography and wrote by ear: '
            '-aes/-ais (Moraes/Morais), -ao/-am/-an (Brandão/Brandam), -es/-ez/-is (Menezes/Meneses), '
            'ph/ff/f (Phelipe/Felipe), th/tt/ct/t (Mattos/Matos, Baptista/Batista), ss/ç/c/s/z (Souza/Sousa, Gonçalves/Gonsalves), '
            'll/l, rr/r, nn/n, mm/m, y/i (Sylva/Silva), v/w/u/b, and silent h. '
            'Remember Brazilian surname order typically places paternal LAST; also test with/without "de/da/dos/d\'". '
            'For full double-swap combinations & accent-free regexes, run latin-american-caribbean-and-hispanic-genealogy br-orthography.'
        ),
        'substitutions': [
            (r'aes$|ais$', ['aes', 'ais']),
            (r'ão$|ao$|am$|an$', ['ão', 'ao', 'am', 'an']),
            (r'es$|ez$', ['es', 'ez', 'is']),
            (r'^(de|da|dos|das)\s+', ['de ', 'da ', 'dos ', 'das ', "d'", '']),
            (r'ph|ff', ['f', 'ph', 'ff']),
            (r'th|tt|ct', ['t', 'th', 'tt', 'ct']),
            (r'ch', ['ch', 'x', 'c']),
            (r'qu', ['qu', 'cu', 'gu']),
            (r'ss|ç|c(?=[eiy])', ['s', 'z', 'ss', 'ç', 'c']),
            (r'(?<!s)[sz](?!s)', ['s', 'z', 'ss']),
            (r'll', ['l', 'll']),
            (r'rr', ['r', 'rr']),
            (r'nn', ['n', 'nn', 'm']),
            (r'mm', ['m', 'mm', 'n']),
            (r'y|i', ['i', 'y']),
            (r'v|w', ['v', 'w', 'u', 'b']),
            (r'^H', ['H', '']),
        ],
        'archives': [
            'Brazilian Cartórios (1889+/1874 — FamilySearch & registrocivil.org.br Inteiro Teor; decode 32-digit Matrícula first!)',
            'Hemeroteca Digital Brasileira (memoria.bn.gov.br/hdb/uf.aspx) & Diário Oficial da União (pesquisa.in.gov.br)',
            'Museu da Imigração SP, Arquivo Nacional SIAN, and state immigrant portals (SC/PR/ES/MG/BA)',
            'Projeto Resgate (resgate.bn.gov.br — Lisbon AHU colonial papers) & Portugal parish hubs (tombo.pt, digitarq.arquivos.pt, nosportugueses.pt)',
            'British Library Endangered Archives (eap.bl.uk — Brazilian cartórios & parishes)',
        ],
    },
    'slavic': {
        'notes': (
            'Slavic surnames inflect by gender (-ski/-ska, -ov/-ova, -ev/-eva, -ić/-ich, -ová Czech/Slovak) '
            'and transliterate inconsistently across Cyrillic, Polish, German, and English (cz/ch/tsch, sz/sh/sch, w/v, ł/l, ž/zh).'
        ),
        'substitutions': [
            (r'ov[aá]?$|off$|ow$', ['ov', 'ova', 'ová', 'off', 'ow']),
            (r'ev[aá]?$|eff$|ew$', ['ev', 'eva', 'evá', 'eff', 'ew']),
            (r'sk[iyía]$|skiy$', ['ski', 'ska', 'sky', 'ská', 'skiy', 'skaya']),
            (r'icz$|ich$|ić$|itsch$', ['icz', 'ich', 'ić', 'itsch', 'itch']),
            (r'cz|ch|tsch', ['cz', 'ch', 'tsch']),
            (r'sz|sh|sch', ['sz', 'sh', 'sch']),
        ],
        'archives': [
            'Szukaj w Archiwach / Geneteka (Poland), Ukrainian SBU / Polish IPN / Baltic State Archives',
            'Arolsen Archives (Ostarbeiter & DP files), International Memorial / OpenList, Pamyat Naroda',
        ],
    },
    'arabic-levantine': {
        'notes': (
            'Pre-1920 Mahjar manifests list Lebanon/Syria/Palestine as "Turkey" or "Syria". '
            'Prefixes (Al-/El-/Abou-/Abi-/Ben-/Ibn-) drop or fuse; western clerks often converted the father’s given name into the family surname.'
        ),
        'substitutions': [
            (r'^(Al|El|Abou|Abu|Abi|Ben|Ibn)[-\s]*', ['Al-', 'El-', 'Al ', 'El ', 'Abou ', 'Abu ', 'Abi ', '']),
            (r'kh', ['kh', 'ch', 'h', 'k']),
            (r'ou', ['ou', 'u', 'oo', 'o']),
            (r'ph', ['ph', 'f']),
            (r'q', ['q', 'k', 'c']),
        ],
        'archives': [
            'FamilySearch 4496121 & IGRA (Israel State Archives Ottoman Nüfus 1876–1917)',
            'UNRWA Palestine Refugee Archives (family requests), Maronite/Melkite/Orthodox parish registers, CEMLA & Museu da Imigração',
        ],
    },
    'armenian': {
        'notes': (
            'Armenian patronymic suffixes (-ian / -yan) were often shortened or dropped in immigration records; '
            'Western vs. Eastern Armenian pronunciation swaps p/b, t/d, k/g, ch/j (e.g., Bedrosian/Petrosyan, Garabedian/Karapetyan).'
        ),
        'substitutions': [
            (r'[iy]an$', ['ian', 'yan', 'ean', '']),
            (r'^Bedros|^Petros', ['Bedros', 'Petros']),
            (r'^Garabed|^Karapet', ['Garabed', 'Karapet']),
            (r'^Hovh?annes|^Ohannes', ['Hovhannes', 'Hovannes', 'Ohannes']),
            (r'dj', ['dj', 'j', 'ch']),
        ],
        'archives': [
            'Houshamadyan Open Digital Archive (houshamadyan.org — Ottoman Armenian villages)',
            'French OFPRA (Nansen Passports), Near East Relief orphan rolls, Ottoman Nüfus & NARA manifests ("Turkey in Asia")',
        ],
    },
}


def generate_wildcards(surname: str, variants: list[str]) -> list[str]:
    """Generate ?/* search-box wildcards preserving at least 3 fixed characters."""
    base = surname.strip()
    if len(base) < 4:
        return []
    wildcards = []
    # Single-letter ? wildcards at positions that vary across same-length variants
    same_len = [v for v in variants if len(v) == len(base) and v.lower() != base.lower()]
    for idx in range(1, len(base)):
        if any(v[idx].lower() != base[idx].lower() for v in same_len):
            wc = base[:idx] + '?' + base[idx + 1:]
            if len(re.sub(r'[?*]', '', wc)) >= 3 and wc not in wildcards:
                wildcards.append(wc)
    # Prefix * wildcard for ending/dual-surname drift (keep >= 4 anchored chars)
    if len(base) >= 5:
        stem = base[:max(4, len(base) - 2)] + '*'
        if stem not in wildcards:
            wildcards.append(stem)
    return wildcards[:8]


def generate_variants(surname: str, origin: str = 'auto') -> dict:
    clean = surname.strip()
    origins_to_use = list(ORIGIN_RULES.keys()) if origin == 'auto' else [origin]
    variants = {clean}

    for orig in origins_to_use:
        spec = ORIGIN_RULES.get(orig)
        if not spec:
            continue
        for pat, repls in spec['substitutions']:
            if re.search(pat, clean, re.I):
                for r in repls:
                    # Handle backreferences cleanly
                    try:
                        cand = re.sub(pat, r, clean, flags=re.I)
                    except re.error:
                        cand = r
                    cand = re.sub(r'\s+', ' ', cand).strip()
                    if cand:
                        variants.add(cand)

    # Generic consonant/vowel fuzz (double letters)
    if re.search(r'([bcdfghjklmnpqrstvwxz])\1', clean, re.I):
        variants.add(re.sub(r'([bcdfghjklmnpqrstvwxz])\1', r'\1', clean, flags=re.I))

    sorted_vars = sorted(variants, key=lambda x: (x.lower() != clean.lower(), len(x), x))
    regex_str = r'\b(' + '|'.join(re.escape(v) for v in sorted_vars) + r')\b'

    return {
        'input_surname': clean,
        'origin': origin,
        'variant_count': len(sorted_vars),
        'variants': sorted_vars,
        'wildcard_queries': generate_wildcards(clean, sorted_vars),
        'search_regex': regex_str,
        'boolean_query': ' OR '.join(f'"{v}"' for v in sorted_vars[:10]),
        'notes': [ORIGIN_RULES[o]['notes'] for o in origins_to_use if o in ORIGIN_RULES],
    }


def route_archives(surname: str, origin: str, region: str = '') -> dict:
    origins_to_use = list(ORIGIN_RULES.keys()) if origin == 'auto' else [origin]
    archives = []
    notes = []
    for o in origins_to_use:
        if o in ORIGIN_RULES:
            archives.extend(ORIGIN_RULES[o]['archives'])
            notes.append({o: ORIGIN_RULES[o]['notes']})
    return {
        'surname': surname,
        'origin': origin,
        'region': region,
        'recommended_variants': generate_variants(surname, origin)['variants'][:12],
        'archive_routing_order': [
            '1. Exhaust home-country (US/CA/AU) state/provincial vital indices, censuses, draft cards, and naturalization petitions first — including emigrant siblings.',
            '2. Reverse-engineer Americanized spellings and historical town name changes BEFORE querying overseas portals.',
            '3. Query provincial/diocesan military, probate, tax, and parish registries (these often survive where civil births are missing or offline).',
            '4. Tag every unconfirmed candidate honestly with A (Direct) / B (Probable) / C (Possible) / D (Unresolved) — never conflate regional surname context with direct father-to-son proof.',
        ],
        'target_archives': archives,
        'linguistic_notes': notes,
    }


def main():
    parser = argparse.ArgumentParser(
        description='Reverse-engineer Americanized/dialect surnames and route to primary archives.'
    )
    sub = parser.add_subparsers(dest='command', required=True)

    p_var = sub.add_parser('variants', help='Generate Americanized, Ellis-Island, and dialect surname variants')
    p_var.add_argument('--surname', required=True, help='Input surname (Americanized or original)')
    p_var.add_argument('--origin', default='auto', choices=['auto'] + list(ORIGIN_RULES.keys()), help='Linguistic/regional origin')
    p_var.add_argument('--output', required=True, help='Output JSON file path')

    p_route = sub.add_parser('route', help='Map surname origin to prioritized primary archives')
    p_route.add_argument('--surname', required=True, help='Target surname')
    p_route.add_argument('--origin', default='auto', choices=['auto'] + list(ORIGIN_RULES.keys()), help='Linguistic/regional origin')
    p_route.add_argument('--region', default='', help='Optional province/county/town hint')
    p_route.add_argument('--output', required=True, help='Output JSON file path')

    args = parser.parse_args()
    if args.command == 'variants':
        result = generate_variants(args.surname, args.origin)
    else:
        result = route_archives(args.surname, args.origin, args.region)

    with open(args.output, 'w', encoding='utf-8') as f:
        json.dump(result, f, indent=2, ensure_ascii=False)
    print(f'Success! Data written to: {args.output}')


if __name__ == '__main__':
    main()
