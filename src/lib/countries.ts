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

export function inferCountryCode(
  place?: string | null,
  fallbackCountry?: string | null,
): string {
  if (fallbackCountry && fallbackCountry.trim().length > 0) {
    return fallbackCountry.trim().toUpperCase();
  }
  if (!place) return "US";
  const lower = place.toLowerCase();
  if (
    /norway|norge|hedmark|ringsaker|brøttum|telemark|tinn|oppland|innlandet|valdres|aurdal|toten|fåberg|lillehammer|akershus|nannestad|oslo|kristiania|bergen|ørsta|volda|hjørundfjord|møre og romsdal|sunnmøre/.test(
      lower,
    )
  ) {
    return "NO";
  }
  if (
    /netherlands|holland|friesland|groningen|zuid-holland|barendrecht|heerjansdam|franekeradeel|baarderadeel|menaldumadeel|wonseradeel|aengwirden|achtkarspelen|berlikum|leeuwarden|oldekerk|grootegast|huins/.test(
      lower,
    )
  ) {
    return "NL";
  }
  if (
    /italy|italia|marche|cagli|sassoferrato|pesaro|urbino|ancona|piedmont|piemonte|torino|turin|robassomero|caselle|acquaviva/.test(
      lower,
    )
  ) {
    return "IT";
  }
  if (
    /germany|deutschland|ostfriesland|lower saxony|niedersachsen|hannover|hesse|hessen|oldenburg|marx|strackholt|reepsholt|aurich|wittmund|prussia|bavaria/.test(
      lower,
    )
  ) {
    return "DE";
  }
  if (
    /england|united kingdom|uk\b|kent\b|biddenden|hothfield|bethersden|london|yorkshire|sussex|devon|scotland|wales/.test(
      lower,
    )
  ) {
    return "GB";
  }
  if (/slovenia|carniola|golo\b|ljubljana|laibach|yugoslavia/.test(lower)) {
    return "SI";
  }
  if (/poland|warsaw|krakow|galicia|russian poland/.test(lower)) {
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
  return "US";
}
