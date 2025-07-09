// Geocoding service for converting city names to coordinates

interface GeocodingResult {
  lat: number;
  lng: number;
  displayName: string;
  country?: string;
}

// Cache for geocoding results to avoid repeated API calls
const geocodingCache = new Map<string, GeocodingResult>();

// Major cities fallback data
const MAJOR_CITIES: Record<string, GeocodingResult> = {
  "new york": { lat: 40.7128, lng: -74.0060, displayName: "New York, USA", country: "US" },
  "london": { lat: 51.5074, lng: -0.1278, displayName: "London, UK", country: "GB" },
  "tokyo": { lat: 35.6762, lng: 139.6503, displayName: "Tokyo, Japan", country: "JP" },
  "paris": { lat: 48.8566, lng: 2.3522, displayName: "Paris, France", country: "FR" },
  "los angeles": { lat: 34.0522, lng: -118.2437, displayName: "Los Angeles, USA", country: "US" },
  "shanghai": { lat: 31.2304, lng: 121.4737, displayName: "Shanghai, China", country: "CN" },
  "singapore": { lat: 1.3521, lng: 103.8198, displayName: "Singapore", country: "SG" },
  "sydney": { lat: -33.8688, lng: 151.2093, displayName: "Sydney, Australia", country: "AU" },
  "dubai": { lat: 25.2048, lng: 55.2708, displayName: "Dubai, UAE", country: "AE" },
  "toronto": { lat: 43.6532, lng: -79.3832, displayName: "Toronto, Canada", country: "CA" },
  "mumbai": { lat: 19.0760, lng: 72.8777, displayName: "Mumbai, India", country: "IN" },
  "berlin": { lat: 52.5200, lng: 13.4050, displayName: "Berlin, Germany", country: "DE" },
  "moscow": { lat: 55.7558, lng: 37.6173, displayName: "Moscow, Russia", country: "RU" },
  "sao paulo": { lat: -23.5505, lng: -46.6333, displayName: "São Paulo, Brazil", country: "BR" },
  "mexico city": { lat: 19.4326, lng: -99.1332, displayName: "Mexico City, Mexico", country: "MX" },
  "bangkok": { lat: 13.7563, lng: 100.5018, displayName: "Bangkok, Thailand", country: "TH" },
  "seoul": { lat: 37.5665, lng: 126.9780, displayName: "Seoul, South Korea", country: "KR" },
  "jakarta": { lat: -6.2088, lng: 106.8456, displayName: "Jakarta, Indonesia", country: "ID" },
  "cairo": { lat: 30.0444, lng: 31.2357, displayName: "Cairo, Egypt", country: "EG" },
  "istanbul": { lat: 41.0082, lng: 28.9784, displayName: "Istanbul, Turkey", country: "TR" },
  "miami": { lat: 25.7617, lng: -80.1918, displayName: "Miami, USA", country: "US" },
  "chicago": { lat: 41.8781, lng: -87.6298, displayName: "Chicago, USA", country: "US" },
  "atlanta": { lat: 33.7490, lng: -84.3880, displayName: "Atlanta, USA", country: "US" },
  "vancouver": { lat: 49.2827, lng: -123.1207, displayName: "Vancouver, Canada", country: "CA" },
  "san francisco": { lat: 37.7749, lng: -122.4194, displayName: "San Francisco, USA", country: "US" },
  "amsterdam": { lat: 52.3676, lng: 4.9041, displayName: "Amsterdam, Netherlands", country: "NL" },
  "rome": { lat: 41.9028, lng: 12.4964, displayName: "Rome, Italy", country: "IT" },
  "madrid": { lat: 40.4168, lng: -3.7038, displayName: "Madrid, Spain", country: "ES" },
  "melbourne": { lat: -37.8136, lng: 144.9631, displayName: "Melbourne, Australia", country: "AU" },
  "cape town": { lat: -33.9249, lng: 18.4241, displayName: "Cape Town, South Africa", country: "ZA" }
};

/**
 * Geocode a city name to coordinates using Nominatim API
 */
export async function geocodeCity(cityName: string): Promise<GeocodingResult | null> {
  if (!cityName || cityName.trim().length === 0) {
    return null;
  }

  const normalizedCity = cityName.toLowerCase().trim();

  // Check cache first
  if (geocodingCache.has(normalizedCity)) {
    return geocodingCache.get(normalizedCity)!;
  }

  // Check major cities fallback
  if (MAJOR_CITIES[normalizedCity]) {
    const result = MAJOR_CITIES[normalizedCity];
    geocodingCache.set(normalizedCity, result);
    return result;
  }

  try {
    // Use Nominatim API (free, no API key required)
    const response = await fetch(
      `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(cityName)}&format=json&limit=1&addressdetails=1`,
      {
        headers: {
          'User-Agent': 'Distinkt.co/1.0' // Required by Nominatim
        }
      }
    );

    if (!response.ok) {
      throw new Error('Geocoding request failed');
    }

    const data = await response.json();
    
    if (data && data.length > 0) {
      const result: GeocodingResult = {
        lat: parseFloat(data[0].lat),
        lng: parseFloat(data[0].lon),
        displayName: data[0].display_name,
        country: data[0].address?.country_code?.toUpperCase()
      };
      
      // Cache the result
      geocodingCache.set(normalizedCity, result);
      return result;
    }

    return null;
  } catch (error) {
    console.error('Geocoding error:', error);
    return null;
  }
}

/**
 * Batch geocode multiple cities
 */
export async function geocodeCities(cityNames: string[]): Promise<Map<string, GeocodingResult>> {
  const results = new Map<string, GeocodingResult>();
  
  // Process in batches to avoid rate limiting
  const batchSize = 5;
  for (let i = 0; i < cityNames.length; i += batchSize) {
    const batch = cityNames.slice(i, i + batchSize);
    const promises = batch.map(city => geocodeCity(city));
    const batchResults = await Promise.all(promises);
    
    batch.forEach((city, index) => {
      const result = batchResults[index];
      if (result) {
        results.set(city, result);
      }
    });
    
    // Rate limiting delay (Nominatim allows 1 request per second)
    if (i + batchSize < cityNames.length) {
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
  }
  
  return results;
}

/**
 * Get country name from country code
 */
export function getCountryName(countryCode: string): string {
  // This would ideally use a proper country code library
  // For now, using a basic mapping
  const countryNames: Record<string, string> = {
    US: "United States",
    GB: "United Kingdom",
    JP: "Japan",
    FR: "France",
    DE: "Germany",
    IT: "Italy",
    ES: "Spain",
    CA: "Canada",
    AU: "Australia",
    CN: "China",
    IN: "India",
    BR: "Brazil",
    MX: "Mexico",
    RU: "Russia",
    KR: "South Korea",
    ID: "Indonesia",
    TR: "Turkey",
    SA: "Saudi Arabia",
    AE: "United Arab Emirates",
    EG: "Egypt",
    ZA: "South Africa",
    SG: "Singapore",
    TH: "Thailand",
    MY: "Malaysia",
    PH: "Philippines",
    VN: "Vietnam",
    NL: "Netherlands",
    BE: "Belgium",
    CH: "Switzerland",
    SE: "Sweden",
    NO: "Norway",
    DK: "Denmark",
    FI: "Finland",
    PL: "Poland",
    CZ: "Czech Republic",
    AT: "Austria",
    GR: "Greece",
    PT: "Portugal",
    IE: "Ireland",
    NZ: "New Zealand",
    AR: "Argentina",
    CL: "Chile",
    CO: "Colombia",
    PE: "Peru",
    VE: "Venezuela",
    EC: "Ecuador",
    UY: "Uruguay",
    PY: "Paraguay",
    BO: "Bolivia",
    PR: "Puerto Rico",
    DO: "Dominican Republic",
    GT: "Guatemala",
    CR: "Costa Rica",
    PA: "Panama",
    HN: "Honduras",
    SV: "El Salvador",
    NI: "Nicaragua",
    JM: "Jamaica",
    TT: "Trinidad and Tobago",
    CU: "Cuba",
    HT: "Haiti",
    IL: "Israel",
    JO: "Jordan",
    LB: "Lebanon",
    KW: "Kuwait",
    QA: "Qatar",
    OM: "Oman",
    BH: "Bahrain",
    PK: "Pakistan",
    BD: "Bangladesh",
    LK: "Sri Lanka",
    MM: "Myanmar",
    KH: "Cambodia",
    LA: "Laos",
    MN: "Mongolia",
    KZ: "Kazakhstan",
    UZ: "Uzbekistan",
    GE: "Georgia",
    AM: "Armenia",
    AZ: "Azerbaijan",
    BY: "Belarus",
    UA: "Ukraine",
    MD: "Moldova",
    LT: "Lithuania",
    LV: "Latvia",
    EE: "Estonia",
    BA: "Bosnia and Herzegovina",
    HR: "Croatia",
    RS: "Serbia",
    ME: "Montenegro",
    MK: "North Macedonia",
    AL: "Albania",
    BG: "Bulgaria",
    RO: "Romania",
    HU: "Hungary",
    SK: "Slovakia",
    SI: "Slovenia",
    MT: "Malta",
    CY: "Cyprus",
    IS: "Iceland",
    LU: "Luxembourg",
    MC: "Monaco",
    LI: "Liechtenstein",
    AD: "Andorra",
    VA: "Vatican City",
    SM: "San Marino",
    MA: "Morocco",
    DZ: "Algeria",
    TN: "Tunisia",
    LY: "Libya",
    SD: "Sudan",
    ET: "Ethiopia",
    KE: "Kenya",
    UG: "Uganda",
    TZ: "Tanzania",
    RW: "Rwanda",
    BI: "Burundi",
    MZ: "Mozambique",
    ZW: "Zimbabwe",
    BW: "Botswana",
    NA: "Namibia",
    ZM: "Zambia",
    MW: "Malawi",
    AO: "Angola",
    CD: "Democratic Republic of Congo",
    CG: "Republic of Congo",
    GA: "Gabon",
    CM: "Cameroon",
    NG: "Nigeria",
    GH: "Ghana",
    CI: "Côte d'Ivoire",
    SN: "Senegal",
    ML: "Mali",
    BF: "Burkina Faso",
    NE: "Niger",
    TD: "Chad",
    CF: "Central African Republic",
    GN: "Guinea",
    SL: "Sierra Leone",
    LR: "Liberia",
    TG: "Togo",
    BJ: "Benin",
    GQ: "Equatorial Guinea",
    GM: "Gambia",
    GW: "Guinea-Bissau",
    MR: "Mauritania",
    ST: "São Tomé and Príncipe",
    CV: "Cape Verde",
    SC: "Seychelles",
    MU: "Mauritius",
    KM: "Comoros",
    MG: "Madagascar"
  };

  return countryNames[countryCode] || countryCode;
}

/**
 * Clear the geocoding cache
 */
export function clearGeocodingCache(): void {
  geocodingCache.clear();
}