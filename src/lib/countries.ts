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
