export const COUNTRY_LABELS: Record<string, string> = {
  US: "United States",
  NO: "Norway",
  GB: "England",
  DE: "Germany",
  NL: "Netherlands",
  IT: "Italy",
  PL: "Poland",
  SI: "Slovenia",
  HR: "Croatia",
  SE: "Sweden",
  DK: "Denmark",
  IE: "Ireland",
  FR: "France",
  BE: "Belgium",
  AT: "Austria",
  CH: "Switzerland",
  CA: "Canada",
  CZ: "Czechia",
  FI: "Finland",
};

export const COUNTRY_CENTROIDS: Record<
  string,
  { label: string; short: string; lat: number; lng: number }
> = {
  US: { label: "United States", short: "USA", lat: 41.2, lng: -94.5 },
  NO: { label: "Norway", short: "Norway", lat: 60.9, lng: 10.1 },
  NL: { label: "Netherlands", short: "Netherlands", lat: 52.8, lng: 5.7 },
  IT: { label: "Italy", short: "Italy", lat: 44.3, lng: 10.4 },
  DE: { label: "Germany", short: "Germany", lat: 52.6, lng: 8.6 },
  GB: { label: "England", short: "England", lat: 51.3, lng: 0.7 },
  SI: { label: "Slovenia", short: "Slovenia", lat: 45.95, lng: 14.55 },
  PL: { label: "Poland", short: "Poland", lat: 52.2, lng: 19.4 },
  HR: { label: "Croatia", short: "Croatia", lat: 45.8, lng: 16.0 },
  CA: { label: "Canada", short: "Canada", lat: 45.5, lng: -75.7 },
};

export function getCountryLabel(code: string): string {
  const norm = code.trim().toUpperCase();
  return COUNTRY_LABELS[norm] ?? norm;
}

const US_PLACE_PATTERN =
  /\b(united states|u\.s\.a\.?|usa|alabama|alaska|arizona|arkansas|california|colorado|connecticut|delaware|florida|georgia|hawaii|idaho|illinois|indiana|iowa|kansas|kentucky|louisiana|maine|maryland|massachusetts|michigan|minnesota|mississippi|missouri|montana|nebraska|nevada|new hampshire|new jersey|new mexico|new york|north carolina|north dakota|ohio|oklahoma|oregon|pennsylvania|rhode island|south carolina|south dakota|tennessee|texas|utah|vermont|virginia|washington|west virginia|wisconsin|wyoming|district of columbia|hibbing|duluth|moorhead|minneapolis|st\.?\s*paul|eden prairie|pipestone|edgerton|rockwall|dallas|ovilla|midlothian|waxahachie|maury county|ellis county|st\.?\s*louis county|clay county|ellis island|chicago|baltimore|fort leavenworth)\b/i;

const US_STATE_ABBREV_PATTERN =
  /,\s*(AL|AK|AZ|AR|CA|CO|CT|DE|FL|GA|HI|ID|IL|IN|IA|KS|KY|LA|ME|MD|MA|MI|MN|MS|MO|MT|NE|NV|NH|NJ|NM|NY|NC|ND|OH|OK|OR|PA|RI|SC|SD|TN|TX|UT|VT|VA|WA|WV|WI|WY|DC)\b/;

export function inferCountryCode(
  place?: string | null,
  fallbackCountry?: string | null,
): string {
  if (place && place.trim().length > 0) {
    const trimmed = place.trim();
    const lower = trimmed.toLowerCase();

    // Always evaluate explicit U.S. place signals BEFORE any person-level fallback
    // (so immigrants born in Italy/Norway/Slovenia show the USA flag for Minnesota events).
    if (US_PLACE_PATTERN.test(lower) || US_STATE_ABBREV_PATTERN.test(trimmed)) {
      return "US";
    }
    // Check explicit country names first so regional substrings (e.g. Ostfriesland, Zwischenbergen) never misclassify.
    if (
      /\b(germany|deutschland|ostfriesland|prussia|hanover|hannover)\b/.test(
        lower,
      )
    ) {
      return "DE";
    }
    if (/\b(netherlands|holland)\b/.test(lower)) {
      return "NL";
    }
    if (/\b(norway|norge)\b/.test(lower)) {
      return "NO";
    }
    if (/\b(italy|italia)\b/.test(lower)) {
      return "IT";
    }
    if (/\b(england|united kingdom|uk|scotland|wales)\b/.test(lower)) {
      return "GB";
    }
    if (/\b(slovenia|carniola|yugoslavia)\b/.test(lower)) {
      return "SI";
    }
    if (/\b(poland|congress poland|russian poland|galicia)\b/.test(lower)) {
      return "PL";
    }
    if (
      /\b(hedmark|ringsaker|brøttum|telemark|tinn|oppland|innlandet|valdres|aurdal|toten|fåberg|lillehammer|akershus|nannestad|oslo|kristiania|bergen|ørsta|volda|hjørundfjord|møre og romsdal|sunnmøre|kviteseid|vrådal|fyresdal|jevnaker|vang)\b/.test(
        lower,
      )
    ) {
      return "NO";
    }
    if (
      /\b(friesland|groningen|zuid-holland|barendrecht|heerjansdam|dubbeldam|dordrecht|rotterdam|charlois|rhoon|franekeradeel|baarderadeel|menaldumadeel|wonseradeel|aengwirden|achtkarspelen|berlikum|leeuwarden|oldekerk|grootegast|huins|achlum|schettens|harlingen)\b/.test(
        lower,
      )
    ) {
      return "NL";
    }
    if (
      /\b(marche|cagli|sassoferrato|pesaro|urbino|ancona|piedmont|piemonte|torino|turin|robassomero|caselle|acquaviva|montanaro|canavese)\b/.test(
        lower,
      )
    ) {
      return "IT";
    }
    if (
      /\b(lower saxony|niedersachsen|hesse|hessen|datterode|oldenburg|marx|strackholt|reepsholt|aurich|wittmund|bavaria|friedeburg)\b/.test(
        lower,
      )
    ) {
      return "DE";
    }
    if (
      /\b(kent|biddenden|hothfield|bethersden|london|yorkshire|nottinghamshire|gedling|sussex|devon)\b/.test(
        lower,
      )
    ) {
      return "GB";
    }
    if (/\b(golo|ljubljana|laibach|rakitna|tomišelj)\b/.test(lower)) {
      return "SI";
    }
    if (/\b(warsaw|krakow)\b/.test(lower)) {
      return "PL";
    }
    if (/croatia|zagreb/.test(lower)) return "HR";
    if (/sweden|sverige/.test(lower)) return "SE";
    if (/denmark|danmark/.test(lower)) return "DK";
    if (/ireland/.test(lower)) return "IE";
    if (/france|paris/.test(lower)) return "FR";
    if (/belgium|antwerp/.test(lower)) return "BE";
    if (/canada|ontario|quebec|manitoba/.test(lower)) return "CA";
    if (/austria|vienna|wien/.test(lower)) return "AT";
    if (/switzerland/.test(lower)) return "CH";
  }

  if (fallbackCountry && fallbackCountry.trim().length > 0) {
    return fallbackCountry.trim().toUpperCase();
  }
  return "US";
}

const US_STATE_ABBR_TO_NAME: Record<string, string> = {
  AL: "Alabama",
  AK: "Alaska",
  AZ: "Arizona",
  AR: "Arkansas",
  CA: "California",
  CO: "Colorado",
  CT: "Connecticut",
  DE: "Delaware",
  FL: "Florida",
  GA: "Georgia",
  HI: "Hawaii",
  ID: "Idaho",
  IL: "Illinois",
  IN: "Indiana",
  IA: "Iowa",
  KS: "Kansas",
  KY: "Kentucky",
  LA: "Louisiana",
  ME: "Maine",
  MD: "Maryland",
  MA: "Massachusetts",
  MI: "Michigan",
  MN: "Minnesota",
  MS: "Mississippi",
  MO: "Missouri",
  MT: "Montana",
  NE: "Nebraska",
  NV: "Nevada",
  NH: "New Hampshire",
  NJ: "New Jersey",
  NM: "New Mexico",
  NY: "New York",
  NC: "North Carolina",
  ND: "North Dakota",
  OH: "Ohio",
  OK: "Oklahoma",
  OR: "Oregon",
  PA: "Pennsylvania",
  RI: "Rhode Island",
  SC: "South Carolina",
  SD: "South Dakota",
  TN: "Tennessee",
  TX: "Texas",
  UT: "Utah",
  VT: "Vermont",
  VA: "Virginia",
  WA: "Washington",
  WV: "West Virginia",
  WI: "Wisconsin",
  WY: "Wyoming",
  DC: "Washington, D.C.",
};

const US_STATE_NAME_SET = new Set(
  Object.values(US_STATE_ABBR_TO_NAME).map((s) => s.toLowerCase()),
);

function normalizeUsStateToken(token: string): string | null {
  const cleaned = token
    .replace(/\s*\([^)]*\)\s*/g, "")
    .replace(/\.$/, "")
    .trim();
  const upper = cleaned.toUpperCase();
  if (US_STATE_ABBR_TO_NAME[upper]) return US_STATE_ABBR_TO_NAME[upper];
  if (US_STATE_NAME_SET.has(cleaned.toLowerCase())) {
    return (
      Object.values(US_STATE_ABBR_TO_NAME).find(
        (s) => s.toLowerCase() === cleaned.toLowerCase(),
      ) ?? cleaned
    );
  }
  return null;
}

function normalizeCountryToken(token: string): string | null {
  const lower = token.toLowerCase().trim();
  if (
    /^(united states|usa|u\.s\.a\.|u\.s\.|british colonial america)$/.test(
      lower,
    )
  ) {
    return "United States";
  }
  if (/^(norway|norge)$/.test(lower)) return "Norway";
  if (/^(netherlands|nederland|holland)$/.test(lower)) return "Netherlands";
  if (/^(germany|deutschland|preußen|preussen|prussia|hannover)$/.test(lower)) {
    return "Germany";
  }
  if (/^(italy|italia)$/.test(lower)) return "Italy";
  if (/^(england|scotland|wales)$/.test(lower)) {
    return token.trim().replace(/^./, (c) => c.toUpperCase());
  }
  if (/^(united kingdom|great britain|uk)$/.test(lower)) {
    return "United Kingdom";
  }
  if (/slovenia/.test(lower)) return "Slovenia";
  if (/^(poland|polska)$/.test(lower)) return "Poland";
  if (/^(sweden|sverige)$/.test(lower)) return "Sweden";
  if (/^(denmark|danmark)$/.test(lower)) return "Denmark";
  if (/^(ireland)$/.test(lower)) return "Ireland";
  if (/^(canada)$/.test(lower)) return "Canada";
  if (/^(france)$/.test(lower)) return "France";
  if (/^(austria)$/.test(lower)) return "Austria";
  if (/^(switzerland)$/.test(lower)) return "Switzerland";
  if (/^(belgium)$/.test(lower)) return "Belgium";
  if (/^(croatia)$/.test(lower)) return "Croatia";
  return null;
}

function cleanPlacePart(raw: string): string {
  return raw
    .replace(
      /\s*\((?:probable|likely|provisional|now [^)]+|formerly [^)]+|born [^)]+|or [^)]+)\)\s*/gi,
      " ",
    )
    .replace(/^of\s+/i, "")
    .replace(/\s+#\d+\b/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function isStreetAddress(part: string): boolean {
  return /^\d+\s+/.test(part);
}

function isCountyLike(part: string): boolean {
  return (
    /\b(county|parish|co\.|twp\.?)\b/i.test(part) && !/\btownship\b/i.test(part)
  );
}

function formatSinglePlace(raw: string): string {
  // Handle parenthetical modern clarifications like "Yohogania County, Virginia (now Allegheny County, PA)"
  const stripped = raw
    .replace(/\s*\(now [^)]+\)/gi, "")
    .replace(/\s*\(probable\)/gi, "")
    .replace(/\s*\(provisional[^)]*\)/gi, "")
    .trim();

  const rawParts = stripped
    .split(",")
    .map(cleanPlacePart)
    .filter((p) => p.length > 0);

  if (rawParts.length === 0) return raw.trim();
  if (rawParts.length === 1) {
    return (
      normalizeUsStateToken(rawParts[0]) ??
      normalizeCountryToken(rawParts[0]) ??
      rawParts[0]
    );
  }

  // Detect US location
  const lastCountry = normalizeCountryToken(rawParts[rawParts.length - 1]);
  const working =
    lastCountry === "United States" ? rawParts.slice(0, -1) : [...rawParts];

  if (working.length === 0) return "United States";

  const stateName = normalizeUsStateToken(working[working.length - 1]);
  if (stateName) {
    const beforeState = working.slice(0, -1).filter((p) => !isStreetAddress(p));
    if (beforeState.length === 0) {
      return stateName;
    }
    if (beforeState.length === 1) {
      return `${beforeState[0]}, ${stateName}`;
    }
    // Both locality (city/town/township/institution) and county exist -> omit county!
    const nonCounty = beforeState.filter(
      (p) => !/\b(county|parish|co\.)\b/i.test(p),
    );
    // If the first part is a cemetery/church/hospital and the second is a city, prefer the city
    const venueRx =
      /\b(cemetery|church|hospital|memorial|funeral|station|fort|camp)\b/i;
    let locality = nonCounty[0] ?? beforeState[0];
    if (nonCounty.length >= 2 && venueRx.test(nonCounty[0])) {
      locality = nonCounty[1];
    }
    // Avoid duplicating state name or bare county when locality equals county
    if (locality.toLowerCase() === stateName.toLowerCase()) {
      return stateName;
    }
    // If 2+ non-county parts remain (e.g. ["Bedford", "Tarrant"] where "Tarrant" is bare county),
    // always keep the first (the city/town) and drop the county.
    return `${locality}, ${stateName}`;
  }

  // Non-US location: simplify to "Town, Country" (or "Country" if only country)
  const country = normalizeCountryToken(rawParts[rawParts.length - 1]);
  if (country) {
    let body = rawParts.slice(0, -1).filter((p) => !isStreetAddress(p));
    // Collapse "Kent, England, United Kingdom" -> "Kent, England"
    if (
      country === "United Kingdom" &&
      body.length >= 1 &&
      /^(england|scotland|wales)$/i.test(body[body.length - 1])
    ) {
      const nation = body[body.length - 1];
      const rest = body.slice(0, -1);
      if (rest.length === 0) return nation;
      return `${rest[0]}, ${nation}`;
    }
    // Remove duplicate country tokens (e.g., "Hannover, Preußen, Deutschland")
    body = body.filter(
      (p) => normalizeCountryToken(p)?.toLowerCase() !== country.toLowerCase(),
    );
    if (body.length === 0) return country;
    // Drop redundant county/district/province between town and country
    const nonCounty = body.filter((p) => !isCountyLike(p));
    const locality = nonCounty[0] ?? body[0];
    if (locality.toLowerCase() === country.toLowerCase()) return country;
    return `${locality}, ${country}`;
  }

  // Fallback for non-standard 3+ segment strings: keep first and last
  if (rawParts.length >= 3) {
    return `${rawParts[0]}, ${rawParts[rawParts.length - 1]}`;
  }
  return rawParts.join(", ");
}

/**
 * Condenses verbose archival place strings for UI display:
 * - U.S.: `City, State` OR `County, State` OR `State` (never both city and county).
 * - International: `Town, Country` OR `Country`.
 * Raw full place strings remain untouched in GEDCOM / Postgres / edit forms.
 */
export function formatShortPlace(place: string | null | undefined): string {
  if (!place) return "";
  const trimmed = place.trim();
  if (!trimmed) return "";

  if (trimmed.includes("→")) {
    return trimmed
      .split("→")
      .map((seg) => formatSinglePlace(seg.trim()))
      .filter(Boolean)
      .join(" → ");
  }
  return formatSinglePlace(trimmed);
}

/**
 * Formats a cemetery / burial place concisely without repeating counties or
 * raw "rural" prefixes:
 *   "Maple Hill Cemetery, Hibbing, St. Louis County, Minnesota"
 *     -> "Maple Hill Cemetery in Hibbing, Minnesota"
 *   "Concordia Cemetery (Sect 8, Ln B3, Lot 8), Glyndon, Clay County, Minnesota"
 *     -> "Concordia Cemetery (Sect 8, Ln B3, Lot 8) in Glyndon, Minnesota"
 */
export function formatBurialPlace(
  burialPlace: string | null | undefined,
): string {
  if (!burialPlace) return "";
  const trimmed = burialPlace.trim();
  if (!trimmed) return "";

  // Split respecting parentheses so "(Sect 8, Ln B3, Lot 8)" stays intact inside the cemetery part
  const parts: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < trimmed.length; i += 1) {
    const ch = trimmed[i];
    if (ch === "(") depth += 1;
    else if (ch === ")" && depth > 0) depth -= 1;
    else if (ch === "," && depth === 0) {
      parts.push(trimmed.slice(start, i).trim());
      start = i + 1;
    }
  }
  parts.push(trimmed.slice(start).trim());

  const cleanParts = parts.filter(Boolean);
  if (cleanParts.length <= 1) return trimmed;

  const cemeteryRx =
    /\b(cemetery|graveyard|churchyard|memorial gardens?|memorial park|burial|mausoleum|kirke|kirkegård|columbarium|crematorium)\b/i;

  if (cemeteryRx.test(cleanParts[0])) {
    const cemeteryName = cleanParts[0];
    const locRaw = cleanParts
      .slice(1)
      .map((p) => p.replace(/^rural\s+/i, "").trim())
      .filter(Boolean)
      .join(", ");
    const shortLoc = formatShortPlace(locRaw);
    if (!shortLoc) return cemeteryName;
    if (cemeteryName.toLowerCase().includes(shortLoc.toLowerCase())) {
      return cemeteryName;
    }
    return `${cemeteryName} in ${shortLoc}`;
  }

  return formatShortPlace(trimmed);
}
