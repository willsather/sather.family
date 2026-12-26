// Country flag SVGs sourced from Vercel Geist (geistcn-assets/src/flags).
// Preserves exact 3:2 Geist viewBox & crispness with zero runtime dependencies.
"use client";

import type { JSX } from "react";

interface FlagDef {
  viewBox: string;
  render: () => JSX.Element;
}

const FLAGS: Record<string, FlagDef> = {
  NO: {
    viewBox: "0 0 513 342",
    render: () => (
      <g>
        <rect width="513" height="342" y="0" fill="#ba0c2f" />
        <polygon
          fill="#FFFFFF"
          points="513,211 202.6,211 202.6,342 184,342 141.3,342 122.7,342 122.7,211 0,211 0,192.4 0,149.6 0,131
	122.7,131 122.7,0 141.3,0 184,0 202.6,0 202.6,131 513,131 513,149.6 513,192.4 "
        />
        <polygon
          fill="#00205b"
          points="513,149.6 513,192.4 184,192.4 184,342 141.3,342 141.3,192.4 0,192.4 0,149.6 141.3,149.6 141.3,0
	184,0 184,149.6 "
        />
      </g>
    ),
  },
  US: {
    viewBox: "0 0 513 342",
    render: () => (
      <g>
        <rect width="513" height="342" y="0" fill="#FFFFFF" />
        <g fill="#D80027">
          <rect width="513" height="26.3" y="0" />
          <rect width="513" height="26.3" y="52.6" />
          <rect width="513" height="26.3" y="105.2" />
          <rect width="513" height="26.3" y="157.8" />
          <rect width="513" height="26.3" y="210.5" />
          <rect width="513" height="26.3" y="263.1" />
          <rect width="513" height="26.3" y="315.7" />
        </g>
        <rect width="256.5" height="184.1" fill="#2E52B2" />
        <g fill="#FFFFFF">
          <polygon
            points="47.8,138.9 43.8,126.1 39.4,138.9 26.2,138.9 36.9,146.6 32.9,159.4 43.8,151.5 54.4,159.4
		50.3,146.6 61.2,138.9 	"
          />
          <polygon
            points="104.1,138.9 100,126.1 95.8,138.9 82.6,138.9 93.3,146.6 89.3,159.4 100,151.5 110.8,159.4
		106.8,146.6 117.5,138.9 	"
          />
          <polygon
            points="160.6,138.9 156.3,126.1 152.3,138.9 138.8,138.9 149.8,146.6 145.6,159.4 156.3,151.5 167.3,159.4
		163.1,146.6 173.8,138.9 	"
          />
          <polygon
            points="216.8,138.9 212.8,126.1 208.6,138.9 195.3,138.9 206.1,146.6 202.1,159.4 212.8,151.5 223.6,159.4
		219.3,146.6 230.3,138.9 	"
          />
          <polygon
            points="100,75.3 95.8,88.1 82.6,88.1 93.3,96 89.3,108.6 100,100.8 110.8,108.6 106.8,96 117.5,88.1
		104.1,88.1 	"
          />
          <polygon
            points="43.8,75.3 39.4,88.1 26.2,88.1 36.9,96 32.9,108.6 43.8,100.8 54.4,108.6 50.3,96 61.2,88.1
		47.8,88.1 	"
          />
          <polygon
            points="156.3,75.3 152.3,88.1 138.8,88.1 149.8,96 145.6,108.6 156.3,100.8 167.3,108.6 163.1,96 173.8,88.1
		160.6,88.1 	"
          />
          <polygon
            points="212.8,75.3 208.6,88.1 195.3,88.1 206.1,96 202.1,108.6 212.8,100.8 223.6,108.6 219.3,96 230.3,88.1
		216.8,88.1 	"
          />
          <polygon
            points="43.8,24.7 39.4,37.3 26.2,37.3 36.9,45.2 32.9,57.9 43.8,50 54.4,57.9 50.3,45.2 61.2,37.3 47.8,37.3
			"
          />
          <polygon
            points="100,24.7 95.8,37.3 82.6,37.3 93.3,45.2 89.3,57.9 100,50 110.8,57.9 106.8,45.2 117.5,37.3
		104.1,37.3 	"
          />
          <polygon
            points="156.3,24.7 152.3,37.3 138.8,37.3 149.8,45.2 145.6,57.9 156.3,50 167.3,57.9 163.1,45.2 173.8,37.3
		160.6,37.3 	"
          />
          <polygon
            points="212.8,24.7 208.6,37.3 195.3,37.3 206.1,45.2 202.1,57.9 212.8,50 223.6,57.9 219.3,45.2 230.3,37.3
		216.8,37.3 	"
          />
        </g>
      </g>
    ),
  },
  NL: {
    viewBox: "0 0 513 342",
    render: () => (
      <g>
        <rect width="513" height="114" y="114" fill="#FFFFFF" />
        <rect width="513" height="114" y="0" fill="#cd1f2a" />
        <rect width="513" height="114" y="228" fill="#1d4185" />
      </g>
    ),
  },
  IT: {
    viewBox: "0 0 513 342",
    render: () => (
      <g>
        <polygon
          fill="#F4F5F0"
          points="342,0 170.7,0 0,0 0,341.3 170.7,341.3 342,341.3 512,341.3 512,0 "
        />
        <rect width="171" height="342" y="0" fill="#008C45" />
        <rect width="171" height="342" x="342" y="0" fill="#CD212A" />
      </g>
    ),
  },
  DE: {
    viewBox: "0 0 513 342",
    render: () => (
      <g>
        <rect width="513" height="342" y="0" fill="#D80027" />
        <rect width="513" height="114" y="0" fill="#000" />
        <rect width="513" height="114" y="228" fill="#FFDA44" />
      </g>
    ),
  },
  PL: {
    viewBox: "0 0 513 342",
    render: () => (
      <g>
        <rect width="513" height="342" y="0" fill="#FFFFFF" />
        <rect width="513" height="171" y="171" fill="#dc143c" />
      </g>
    ),
  },
  SI: {
    viewBox: "0 0 240 160",
    render: () => (
      <g>
        <path fill="#FF0D0B" d="M0 0h240v160H0z" />
        <path fill="#0E55BD" d="M0 0h240v106.7H0z" />
        <path fill="#FFFFFF" d="M0 0h240v53.3H0z" />
        <path
          fill="#0E55BD"
          d="M99.5 30.8a47.7 47.7 0 0 0-38.8 0C58.5 59.5 65.1 75.6 80 79.5c14.9-3.9 21.5-20 19.5-48.7"
        />
        <g fill="#FFFF00">
          <polygon
            points="82,37.1 80.5,37.2 80,35.9 79.5,37.2 78,37.1 78.8,38.3 78,39.5 79.5,39.3 80,40.5 80.5,39.3 82,39.5
		81.2,38.3 	"
          />
          <polygon
            points="76.5,29.7 75.1,29.9 74.5,28.5 73.9,29.9 72.5,29.7 73.3,30.9 72.5,32.1 73.9,32 74.5,33.3 75.1,32
		76.5,32.1 75.7,30.9 	"
          />
          <polygon
            points="87.5,29.7 86.1,29.9 85.5,28.5 84.9,29.9 83.5,29.7 84.3,30.9 83.5,32.1 84.9,32 85.5,33.3 86.1,32
		87.5,32.1 86.7,30.9 	"
          />
        </g>
        <path
          fill="#FFFFFF"
          d="m87.9 48.7-3.1 4.1-4.7-9.3-4.7 9.3-3.1-4.1-7.9 10.4c0 .5.1.9.3 1.5 2.1 7.6 8 13.7 15.5 16.3a24.3 24.3 0 0 0 15.5-16.3c.1-.4.3-.9.3-1.5z"
        />
        <path
          fill="#0E55BD"
          d="M64.5 60.5a5.18 5.18 0 0 0 7.6 3.1c1.6-.9 3.6-.9 5.2 0s3.6.9 5.2 0 3.6-.9 5.2 0c2.5 1.5 5.7.5 7.1-1.9.3-.4.4-.8.5-1.2l.3.1v3.9c-.9 0-1.9.3-2.7.7-1.6.9-3.6.9-5.2 0s-3.6-.9-5.2 0-3.6.9-5.2 0-3.6-.9-5.2 0-3.6.9-5.2 0a6 6 0 0 0-2.7-.7v-3.9"
        />
        <path
          fill="#0E55BD"
          d="M64.5 63.6a5.18 5.18 0 0 0 7.6 3.1c1.6-.9 3.6-.9 5.2 0s3.6.9 5.2 0 3.6-.9 5.2 0c2.5 1.5 5.7.5 7.1-1.9.3-.4.4-.8.5-1.2l.3.1v3.9c-.9 0-1.9.3-2.7.7-1.6.9-3.6.9-5.2 0s-3.6-.9-5.2 0-3.6.9-5.2 0-3.6-.9-5.2 0-3.6.9-5.2 0a6 6 0 0 0-2.7-.7v-3.9"
        />
        <path
          fill="#FF0D0B"
          d="m99.5 30.8-1.6 24.8A25.9 25.9 0 0 1 80 78.5a25.8 25.8 0 0 1-17.9-22.9l-1.6-24.8c-.5.3-.9.4-1.5.7l1.5 24.1C61.3 66.9 69.1 76.7 80 80a27.2 27.2 0 0 0 19.3-24.4l1.5-24.1c-.4-.3-.9-.6-1.3-.7"
        />
      </g>
    ),
  },
  GB: {
    viewBox: "0 0 513 342",
    render: () => (
      <g>
        <g fill="#FFFFFF">
          <path d="M0 0h513v341.3H0z" />
          <path d="M311.7 230 513 341.3v-31.5L369.3 230z" />
          <path d="M200.3 111.3 0 0v31.5l143.7 79.8z" />
        </g>
        <g fill="#012169">
          <path d="M393.8 230 513 295.7V230zm-82.1 0L513 341.3v-31.5L369.3 230zm146.9 111.3-147-81.7v81.7z" />
          <path d="M90.3 230 0 280.2V230zm110 14.2v97.2H25.5z" />
          <path d="M118.2 111.3 0 45.6v65.7zm82.1 0L0 0v31.5l143.7 79.8zM53.4 0l147 81.7V0z" />
          <path d="M421.7 111.3 513 61.1v50.2zm-110-14.2V0h174.9z" />
        </g>
        <g fill="#c8102e">
          <path d="M288 0h-64v138.7H0v64h224v138.7h64V202.7h224v-64H288z" />
          <path d="M311.7 230 513 341.3v-31.5L369.3 230z" />
          <path d="M143.7 230 0 309.9v31.5L200.3 230z" />
          <path d="M200.3 111.3 0 0v31.5l143.7 79.8z" />
          <path d="M368.3 111.3 513 31.5V0L311.7 111.3z" />
        </g>
      </g>
    ),
  },
  SE: {
    viewBox: "0 0 513 342",
    render: () => (
      <g>
        <rect width="513" height="342" fill="#004F8E" />
        <polygon
          fill="#F6C500"
          points="192.4,0.3 128.2,0.3 128.2,139.1 0,139.1 0,203.2 128.2,203.2 128.2,342 192.4,342 192.4,203.2
	513,203.2 513,139.1 192.4,139.1 "
        />
      </g>
    ),
  },
  DK: {
    viewBox: "0 0 513 342",
    render: () => (
      <g>
        <rect width="513" height="342" fill="#c60c30" />
        <polygon
          fill="#FFFFFF"
          points="190,0 130,0 130,140 0,140 0,200 130,200 130,342 190,342 190,200 513,200 513,140
	190,140 "
        />
      </g>
    ),
  },
  IE: {
    viewBox: "0 0 513 342",
    render: () => (
      <g>
        <rect width="513" height="342" y="0" fill="#FFFFFF" />
        <rect width="171" height="342" y="0" fill="#6DA544" />
        <rect width="171" height="342" x="342" y="0" fill="#FF9811" />
      </g>
    ),
  },
  FR: {
    viewBox: "0 0 513 342",
    render: () => (
      <g>
        <rect width="513" height="342" y="0" fill="#FFFFFF" />
        <rect width="171" height="342" y="0" fill="#00318A" />
        <rect width="171" height="342" x="342" y="0" fill="#D80027" />
      </g>
    ),
  },
  BE: {
    viewBox: "0 0 513 342",
    render: () => (
      <g>
        <rect width="513" height="342" y="0" fill="#fdda25" />
        <rect width="171" height="342" y="0" fill="#000" />
        <rect width="171" height="342" x="342" y="0" fill="#ef3340" />
      </g>
    ),
  },
  AT: {
    viewBox: "0 0 513 342",
    render: () => (
      <g>
        <rect width="513" height="114" y="114" fill="#FFFFFF" />
        <rect width="513" height="114" y="0" fill="#D80027" />
        <rect width="513" height="114" y="228" fill="#D80027" />
      </g>
    ),
  },
  CH: {
    viewBox: "0 0 768 512",
    render: () => (
      <g>
        <path fill="#FF0000" d="M0 0h768v512H0z" />
        <path
          fill="#FFFFFF"
          d="M336 96h96v112h112v96H432v112h-96V304H224v-96h112z"
        />
      </g>
    ),
  },
  CA: {
    viewBox: "0 0 513 342",
    render: () => (
      <g>
        <rect width="513" height="342" y="0" fill="#FFFFFF" />
        <g fill="#ff0000">
          <rect width="142" height="342" y="0" />
          <rect width="142" height="342" x="371" y="0" />
          <polygon
            points="306.5,206 356.9,180.8 331.7,168.2 331.7,143 281.3,168.2 306.5,117.8 281.3,117.8 256.1,80
		230.9,117.8 205.7,117.8 230.9,168.2 180.5,143 180.5,168.2 155.3,180.8 205.7,206 193.1,231.2 243.5,231.2 243.5,269 268.7,269
		268.7,231.2 319.1,231.2 	"
          />
        </g>
      </g>
    ),
  },
  CZ: {
    viewBox: "0 0 513 342",
    render: () => (
      <g>
        <rect width="513" height="342" y="0" fill="#11457e" />
        <polygon fill="#d7141a" points="513,171 513,342 0,342 256.5,171 " />
        <polygon fill="#FFFFFF" points="513,0 513,171 256.5,171 0,0 " />
      </g>
    ),
  },
  FI: {
    viewBox: "0 0 513 342",
    render: () => (
      <g>
        <rect width="513" height="342" y="0" fill="#FFFFFF" />
        <polygon
          fill="#2E52B2"
          points="513,129.3 513,212 203.7,212 203.7,342 121,342 121,212 0,212 0,129.3 121,129.3 121,0 203.7,0
	203.7,129.3 "
        />
      </g>
    ),
  },
  HR: {
    viewBox: "0 0 513 342",
    render: () => (
      <g>
        <rect width="513" height="342" fill="#FFFFFF" />
        <rect width="513" height="114" fill="#D80027" />
        <rect width="513" height="114" y="228" fill="#0052B4" />
        <g fill="#338AF3">
          <polygon points="309.3,113.2 309.3,69.2 326.8,54.8 344.5,69.2 344.5,113.2 	" />
          <polygon points="203.7,113.2 203.7,69.2 186.4,54.8 168.5,69.2 168.5,113.2 	" />
          <polygon points="238.9,113.2 238.9,69.2 256.5,54.8 274.1,69.2 274.1,113.2 	" />
        </g>
        <g fill="#0052B4">
          <polygon points="309.3,113.2 274.1,113.2 274.1,69.2 291.6,54.8 309.3,69.2 " />
          <polygon points="238.9,113.2 203.7,113.2 203.7,69.2 221.2,54.8 238.9,69.2 " />
        </g>
        <path
          fill="#FFFFFF"
          stroke="#D80027"
          strokeWidth="1"
          d="M168.5 113.2v101.9c0 24.3 14.4 46.2 35.4 59.4 21.3 13.4 42.1 14.7 52.6 14.7s31.4-1.7 52.6-14.8c21-13 35.4-35.1 35.4-59.3V113.2z"
        />
        <g fill="#D80027">
          <rect width="35.2" height="35.2" x="168.5" y="113.2" />
          <rect width="35.2" height="35.2" x="238.9" y="113.2" />
          <rect width="35.2" height="35.2" x="309.3" y="113.2" />
          <rect width="35.2" height="35.2" x="203.7" y="148.4" />
          <rect width="35.2" height="35.2" x="274.1" y="148.4" />
          <rect width="35.2" height="35.2" x="168.5" y="183.6" />
          <rect width="35.2" height="35.2" x="203.7" y="218.8" />
          <rect width="35.2" height="35.2" x="238.9" y="183.6" />
          <rect width="35.2" height="35.2" x="309.3" y="183.6" />
          <rect width="35.2" height="35.2" x="274.1" y="218.8" />
          <path d="M309.3 274.3c8.6-5.4 16.2-12.3 22-20.3h-22z" />
          <path d="M181.7 254c5.8 8 13.3 14.9 22 20.4V254z" />
          <path d="M238.9 254v33.7c7.2 1.2 13.3 1.5 17.6 1.5s10.4-.3 17.6-1.6V254z" />
        </g>
      </g>
    ),
  },
  EU: {
    viewBox: "0 0 810 540",
    render: () => (
      <g>
        <path fill="#039" d="M0 0h810v540H0z" />
        <path
          fill="#FC0"
          d="m404.95 59.87 6.74 20.71h21.89L415.95 93.4l6.64 20.73-17.64-12.8-17.63 12.8 6.73-20.72-17.63-12.82h21.8zm-90 24 6.74 20.71h21.89l-17.63 12.82 6.64 20.73-17.64-12.8-17.63 12.8 6.73-20.72-17.63-12.82h21.8zm-66 66 6.74 20.71h21.89l-17.63 12.81 6.64 20.75-17.64-12.82-17.63 12.82 6.73-20.73-17.63-12.82h21.8zm-24 90 6.74 20.71h21.89l-17.63 12.82 6.64 20.74-17.64-12.82-17.63 12.82 6.73-20.73-17.63-12.82h21.8zm24 90 6.74 20.71h21.89l-17.63 12.82 6.64 20.74-17.64-12.82-17.63 12.82 6.73-20.73-17.63-12.82h21.8zm66 66 6.74 20.71h21.89l-17.63 12.82 6.64 20.74-17.64-12.82-17.63 12.82 6.73-20.73-17.63-12.82h21.8zm180-312 6.74 20.71h21.89l-17.63 12.82 6.63 20.74-17.63-12.82-17.63 12.82 6.73-20.73-17.63-12.82h21.8zm66 66 6.74 20.71h21.89l-17.63 12.81 6.63 20.75-17.63-12.82-17.63 12.82 6.73-20.73-17.63-12.82h21.8zm24 90 6.74 20.71h21.89l-17.63 12.82 6.63 20.74-17.63-12.82-17.63 12.82 6.73-20.73-17.63-12.82h21.8zm-24 90 6.74 20.71h21.89l-17.63 12.82 6.63 20.74-17.63-12.82-17.63 12.82 6.73-20.73-17.63-12.82h21.8zm-156 90 6.74 20.71h21.89l-17.63 12.82 6.64 20.74-17.64-12.82-17.63 12.82 6.73-20.73-17.63-12.82h21.8zm90-24 6.74 20.71h21.89l-17.63 12.81 6.64 20.74-17.64-12.8-17.63 12.8 6.73-20.73-17.63-12.8h21.8z"
        />
      </g>
    ),
  },
};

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

export function CountryFlag({
  code,
  size = 16,
  className = "",
  label,
}: {
  code: string;
  size?: number;
  className?: string;
  label?: string;
}) {
  const normalized = code === "US_COLONIAL" ? "US" : code.toUpperCase();
  const def = FLAGS[normalized];

  if (!def) {
    return (
      <span
        aria-hidden="true"
        style={{ width: Math.round(size * 1.5), height: size }}
        className={`inline-flex shrink-0 items-center justify-center rounded-[2px] bg-parchment-200 font-mono text-[8px] text-ink-muted ring-1 ring-ink/10 ${className}`}
      >
        ?
      </span>
    );
  }

  return (
    <svg
      viewBox={def.viewBox}
      width={Math.round(size * 1.5)}
      height={size}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={!label}
      className={`inline-block shrink-0 rounded-[2px] ring-1 ring-ink/10 ${className}`}
    >
      {def.render()}
    </svg>
  );
}
