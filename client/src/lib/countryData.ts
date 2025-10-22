// Country data management for interactive world map

export interface CountryProperties {
  NAME: string;
  ISO_A2: string;
  ISO_A3: string;
}

export interface CountryFeature {
  type: "Feature";
  properties: CountryProperties;
  geometry: any; // GeoJSON geometry
}

export interface CountryCollection {
  type: "FeatureCollection";
  features: CountryFeature[];
}

// Country ISO code mapping for consistent naming
export const ISO_TO_NAME: Record<string, string> = {
  // Americas
  US: "United States",
  CA: "Canada",
  MX: "Mexico",
  BR: "Brazil",
  AR: "Argentina",
  CL: "Chile",
  CO: "Colombia",
  PE: "Peru",
  VE: "Venezuela",
  EC: "Ecuador",
  BO: "Bolivia",
  PY: "Paraguay",
  UY: "Uruguay",
  GY: "Guyana",
  SR: "Suriname",
  GF: "French Guiana",
  
  // Europe
  GB: "United Kingdom",
  FR: "France",
  DE: "Germany",
  IT: "Italy",
  ES: "Spain",
  PT: "Portugal",
  NL: "Netherlands",
  BE: "Belgium",
  LU: "Luxembourg",
  CH: "Switzerland",
  AT: "Austria",
  CZ: "Czech Republic",
  SK: "Slovakia",
  HU: "Hungary",
  PL: "Poland",
  RO: "Romania",
  BG: "Bulgaria",
  GR: "Greece",
  TR: "Turkey",
  SE: "Sweden",
  NO: "Norway",
  DK: "Denmark",
  FI: "Finland",
  IS: "Iceland",
  IE: "Ireland",
  UA: "Ukraine",
  BY: "Belarus",
  RU: "Russia",
  EE: "Estonia",
  LV: "Latvia",
  LT: "Lithuania",
  MD: "Moldova",
  AL: "Albania",
  MK: "North Macedonia",
  RS: "Serbia",
  ME: "Montenegro",
  HR: "Croatia",
  SI: "Slovenia",
  BA: "Bosnia and Herzegovina",
  MT: "Malta",
  CY: "Cyprus",
  
  // Asia
  CN: "China",
  JP: "Japan",
  KR: "South Korea",
  KP: "North Korea",
  IN: "India",
  PK: "Pakistan",
  BD: "Bangladesh",
  LK: "Sri Lanka",
  NP: "Nepal",
  BT: "Bhutan",
  MM: "Myanmar",
  TH: "Thailand",
  VN: "Vietnam",
  LA: "Laos",
  KH: "Cambodia",
  MY: "Malaysia",
  SG: "Singapore",
  ID: "Indonesia",
  PH: "Philippines",
  TW: "Taiwan",
  MN: "Mongolia",
  KZ: "Kazakhstan",
  UZ: "Uzbekistan",
  TM: "Turkmenistan",
  KG: "Kyrgyzstan",
  TJ: "Tajikistan",
  AF: "Afghanistan",
  IR: "Iran",
  IQ: "Iraq",
  SA: "Saudi Arabia",
  AE: "United Arab Emirates",
  QA: "Qatar",
  KW: "Kuwait",
  BH: "Bahrain",
  OM: "Oman",
  YE: "Yemen",
  JO: "Jordan",
  LB: "Lebanon",
  SY: "Syria",
  IL: "Israel",
  PS: "Palestine",
  GE: "Georgia",
  AM: "Armenia",
  AZ: "Azerbaijan",
  
  // Africa
  EG: "Egypt",
  LY: "Libya",
  TN: "Tunisia",
  DZ: "Algeria",
  MA: "Morocco",
  SD: "Sudan",
  SS: "South Sudan",
  ET: "Ethiopia",
  ER: "Eritrea",
  DJ: "Djibouti",
  SO: "Somalia",
  KE: "Kenya",
  UG: "Uganda",
  RW: "Rwanda",
  BI: "Burundi",
  TZ: "Tanzania",
  MW: "Malawi",
  MZ: "Mozambique",
  ZM: "Zambia",
  ZW: "Zimbabwe",
  BW: "Botswana",
  NA: "Namibia",
  ZA: "South Africa",
  LS: "Lesotho",
  SZ: "Eswatini",
  AO: "Angola",
  CD: "Democratic Republic of Congo",
  CG: "Republic of Congo",
  GA: "Gabon",
  GQ: "Equatorial Guinea",
  CM: "Cameroon",
  CF: "Central African Republic",
  TD: "Chad",
  NG: "Nigeria",
  NE: "Niger",
  BF: "Burkina Faso",
  ML: "Mali",
  MR: "Mauritania",
  SN: "Senegal",
  GM: "Gambia",
  GW: "Guinea-Bissau",
  GN: "Guinea",
  SL: "Sierra Leone",
  LR: "Liberia",
  CI: "Côte d'Ivoire",
  GH: "Ghana",
  TG: "Togo",
  BJ: "Benin",
  CV: "Cape Verde",
  ST: "São Tomé and Príncipe",
  SC: "Seychelles",
  MU: "Mauritius",
  MG: "Madagascar",
  KM: "Comoros",
  
  // Oceania
  AU: "Australia",
  NZ: "New Zealand",
  PG: "Papua New Guinea",
  FJ: "Fiji",
  SB: "Solomon Islands",
  VU: "Vanuatu",
  NC: "New Caledonia",
  PF: "French Polynesia",
  WS: "Samoa",
  TO: "Tonga",
  KI: "Kiribati",
  PW: "Palau",
  MH: "Marshall Islands",
  FM: "Micronesia",
  NR: "Nauru",
  TV: "Tuvalu",
  
  // Caribbean
  CU: "Cuba",
  HT: "Haiti",
  DO: "Dominican Republic",
  JM: "Jamaica",
  PR: "Puerto Rico",
  TT: "Trinidad and Tobago",
  BB: "Barbados",
  BS: "Bahamas",
  BZ: "Belize",
  GT: "Guatemala",
  SV: "El Salvador",
  HN: "Honduras",
  NI: "Nicaragua",
  CR: "Costa Rica",
  PA: "Panama"
};

// Reverse mapping for name to ISO code
export const NAME_TO_ISO: Record<string, string> = Object.entries(ISO_TO_NAME).reduce(
  (acc, [iso, name]) => {
    acc[name.toLowerCase()] = iso;
    return acc;
  },
  {} as Record<string, string>
);

// Country name variations and aliases
const COUNTRY_ALIASES: Record<string, string> = {
  "usa": "US",
  "united states of america": "US",
  "america": "US",
  "uk": "GB",
  "england": "GB",
  "scotland": "GB",
  "wales": "GB",
  "northern ireland": "GB",
  "britain": "GB",
  "great britain": "GB",
  "holland": "NL",
  "the netherlands": "NL",
  "uae": "AE",
  "emirates": "AE",
  "russia": "RU",
  "russian federation": "RU",
  "south korea": "KR",
  "republic of korea": "KR",
  "north korea": "KP",
  "democratic people's republic of korea": "KP",
  "vietnam": "VN",
  "viet nam": "VN",
  "czech republic": "CZ",
  "czechia": "CZ",
  "ivory coast": "CI",
  "democratic republic of the congo": "CD",
  "drc": "CD",
  "congo-kinshasa": "CD",
  "republic of the congo": "CG",
  "congo-brazzaville": "CG",
  "macedonia": "MK",
  "burma": "MM",
  "swaziland": "SZ",
  "republic of georgia": "GE",
  "georgia (country)": "GE"
};

// Cached country GeoJSON data
let cachedCountryData: CountryCollection | null = null;

/**
 * Load country GeoJSON data from CDN
 */
export async function loadCountryData(): Promise<CountryCollection> {
  if (cachedCountryData) {
    return cachedCountryData;
  }

  try {
    // Using simplified world countries GeoJSON from CDN
    const response = await fetch(
      'https://raw.githubusercontent.com/datasets/geo-countries/master/data/countries.geojson'
    );
    
    if (!response.ok) {
      throw new Error('Failed to load country data');
    }

    const data = await response.json();
    cachedCountryData = data;
    return data;
  } catch (error) {
    console.error('Error loading country data:', error);
    // Return empty collection as fallback
    return {
      type: "FeatureCollection",
      features: []
    };
  }
}

/**
 * Get ISO code from country name (handles variations)
 */
export function getISOFromName(countryName: string): string | null {
  const normalized = countryName.toLowerCase().trim();
  
  // Check direct mapping
  if (NAME_TO_ISO[normalized]) {
    return NAME_TO_ISO[normalized];
  }
  
  // Check aliases
  if (COUNTRY_ALIASES[normalized]) {
    return COUNTRY_ALIASES[normalized];
  }
  
  // Try partial matching for common cases
  for (const [name, iso] of Object.entries(ISO_TO_NAME)) {
    if (name.toLowerCase().includes(normalized) || normalized.includes(name.toLowerCase())) {
      return iso;
    }
  }
  
  return null;
}

/**
 * Get country name from ISO code
 */
export function getNameFromISO(isoCode: string): string {
  return ISO_TO_NAME[isoCode.toUpperCase()] || isoCode;
}

/**
 * Validate if a country code exists
 */
export function isValidCountryCode(code: string): boolean {
  return ISO_TO_NAME.hasOwnProperty(code.toUpperCase());
}

/**
 * Get all country codes
 */
export function getAllCountryCodes(): string[] {
  return Object.keys(ISO_TO_NAME);
}

/**
 * Get all country names
 */
export function getAllCountryNames(): string[] {
  return Object.values(ISO_TO_NAME);
}

/**
 * Search countries by partial name match
 */
export function searchCountries(query: string): Array<{ code: string; name: string }> {
  const normalized = query.toLowerCase().trim();
  
  if (!normalized) {
    return [];
  }
  
  const results: Array<{ code: string; name: string }> = [];
  
  // Search through country names
  for (const [code, name] of Object.entries(ISO_TO_NAME)) {
    if (name.toLowerCase().includes(normalized)) {
      results.push({ code, name });
    }
  }
  
  // Sort by relevance (exact match first, then by name length)
  results.sort((a, b) => {
    const aExact = a.name.toLowerCase() === normalized;
    const bExact = b.name.toLowerCase() === normalized;
    
    if (aExact && !bExact) return -1;
    if (!aExact && bExact) return 1;
    
    return a.name.length - b.name.length;
  });
  
  return results;
}