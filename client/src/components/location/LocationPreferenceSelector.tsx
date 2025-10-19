import React, { useState, useEffect, useCallback, useRef } from "react";
import { MapContainer, TileLayer, GeoJSON, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Globe,
  MapPin,
  Ban,
  Home,
  Info,
  AlertTriangle,
  Map,
} from "lucide-react";
import { cn } from "@/lib/utils";
// Lazy load the Natural Earth GeoJSON data to improve startup performance

// EU countries list for bulk selection
const EU_COUNTRIES = [
  "AT", "BE", "BG", "HR", "CY", "CZ", "DK", "EE", "FI", "FR", 
  "DE", "GR", "HU", "IE", "IT", "LV", "LT", "LU", "MT", "NL", 
  "PL", "PT", "RO", "SK", "SI", "ES", "SE"
];

// Country name to ISO code mapping for GeoJSON data
const countryNameToCode: { [key: string]: string } = {
  "USA": "US",
  "United States of America": "US",
  "Canada": "CA",
  "United Kingdom": "GB",
  "Great Britain": "GB",
  "England": "GB",
  "Germany": "DE",
  "France": "FR",
  "Italy": "IT",
  "Spain": "ES",
  "Netherlands": "NL",
  "Belgium": "BE",
  "Switzerland": "CH",
  "Austria": "AT",
  "Sweden": "SE",
  "Norway": "NO",
  "Denmark": "DK",
  "Finland": "FI",
  "Poland": "PL",
  "Czech Republic": "CZ",
  "Slovakia": "SK",
  "Hungary": "HU",
  "Romania": "RO",
  "Bulgaria": "BG",
  "Greece": "GR",
  "Portugal": "PT",
  "Ireland": "IE",
  "Iceland": "IS",
  "Luxembourg": "LU",
  "Malta": "MT",
  "Republic of Malta": "MT",
  "Cyprus": "CY",
  "Estonia": "EE",
  "Latvia": "LV",
  "Lithuania": "LT",
  "Slovenia": "SI",
  "Croatia": "HR",
  "Bosnia and Herzegovina": "BA",
  "Serbia": "RS",
  "Republic of Serbia": "RS",
  "Montenegro": "ME",
  "Albania": "AL",
  "Macedonia": "MK",
  "Russia": "RU",
  "Russian Federation": "RU",
  "Ukraine": "UA",
  "Belarus": "BY",
  "Moldova": "MD",
  "Georgia": "GE",
  "Armenia": "AM",
  "Azerbaijan": "AZ",
  "Turkey": "TR",
  "Kazakhstan": "KZ",
  "Uzbekistan": "UZ",
  "Turkmenistan": "TM",
  "Tajikistan": "TJ",
  "Kyrgyzstan": "KG",
  "Afghanistan": "AF",
  "Pakistan": "PK",
  "India": "IN",
  "Bangladesh": "BD",
  "Sri Lanka": "LK",
  "Nepal": "NP",
  "Bhutan": "BT",
  "Myanmar": "MM",
  "Thailand": "TH",
  "Laos": "LA",
  "Vietnam": "VN",
  "Cambodia": "KH",
  "Malaysia": "MY",
  "Singapore": "SG",
  "Indonesia": "ID",
  "Philippines": "PH",
  "Taiwan": "TW",
  "South Korea": "KR",
  "North Korea": "KP",
  "Japan": "JP",
  "China": "CN",
  "Mongolia": "MN",
  "Australia": "AU",
  "New Zealand": "NZ",
  "Papua New Guinea": "PG",
  "Fiji": "FJ",
  "Brazil": "BR",
  "Argentina": "AR",
  "Chile": "CL",
  "Peru": "PE",
  "Colombia": "CO",
  "Venezuela": "VE",
  "Ecuador": "EC",
  "Bolivia": "BO",
  "Uruguay": "UY",
  "Paraguay": "PY",
  "Guyana": "GY",
  "Suriname": "SR",
  "Mexico": "MX",
  "Guatemala": "GT",
  "Belize": "BZ",
  "El Salvador": "SV",
  "Honduras": "HN",
  "Nicaragua": "NI",
  "Costa Rica": "CR",
  "Panama": "PA",
  "Cuba": "CU",
  "Jamaica": "JM",
  "Haiti": "HT",
  "Dominican Republic": "DO",
  "Trinidad and Tobago": "TT",
  "Barbados": "BB",
  "Egypt": "EG",
  "Libya": "LY",
  "Sudan": "SD",
  "Algeria": "DZ",
  "Morocco": "MA",
  "Tunisia": "TN",
  "Ethiopia": "ET",
  "Kenya": "KE",
  "Uganda": "UG",
  "Tanzania": "TZ",
  "United Republic of Tanzania": "TZ",
  "Rwanda": "RW",
  "Burundi": "BI",
  "Somalia": "SO",
  "Djibouti": "DJ",
  "Eritrea": "ER",
  "South Sudan": "SS",
  "Chad": "TD",
  "Central African Republic": "CF",
  "Cameroon": "CM",
  "Nigeria": "NG",
  "Niger": "NE",
  "Mali": "ML",
  "Burkina Faso": "BF",
  "Senegal": "SN",
  "Mauritania": "MR",
  "Guinea": "GN",
  "Guinea-Bissau": "GW",
  "Sierra Leone": "SL",
  "Liberia": "LR",
  "Ivory Coast": "CI",
  "Ghana": "GH",
  "Togo": "TG",
  "Benin": "BJ",
  "Gabon": "GA",
  "Equatorial Guinea": "GQ",
  "Republic of the Congo": "CG",
  "Democratic Republic of the Congo": "CD",
  "Angola": "AO",
  "Zambia": "ZM",
  "Zimbabwe": "ZW",
  "Botswana": "BW",
  "Namibia": "NA",
  "South Africa": "ZA",
  "Lesotho": "LS",
  "Swaziland": "SZ",
  "Madagascar": "MG",
  "Mauritius": "MU",
  "Comoros": "KM",
  "Seychelles": "SC",
  "Cape Verde": "CV",
  "Iran": "IR",
  "Iraq": "IQ",
  "Syria": "SY",
  "Jordan": "JO",
  "Lebanon": "LB",
  "Israel": "IL",
  "Palestine": "PS",
  "West Bank": "PS",
  "Kuwait": "KW",
  "Saudi Arabia": "SA",
  "Yemen": "YE",
  "Oman": "OM",
  "United Arab Emirates": "AE",
  "Qatar": "QA",
  "Bahrain": "BH"
};

// Fix for Leaflet marker icons in React - IMPORTANT for default markers
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png",
  iconUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png",
  shadowUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png",
});

// Error Boundary component for map errors
interface ErrorBoundaryState {
  hasError: boolean;
  error: any;
}

interface ErrorBoundaryProps {
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: any): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: any, errorInfo: any) {
    console.error("🚨 Map Error Boundary caught error:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        this.props.fallback || <div>Something went wrong with the map.</div>
      );
    }

    return this.props.children;
  }
}

// Map error fallback component
function MapError() {
  return (
    <div className="h-full w-full flex items-center justify-center bg-muted/50 rounded-lg">
      <div className="text-center space-y-2">
        <AlertTriangle className="h-8 w-8 text-muted-foreground mx-auto" />
        <p className="text-sm text-muted-foreground">
          Map temporarily unavailable
        </p>
        <p className="text-xs text-muted-foreground">
          You can still select countries from the list below
        </p>
      </div>
    </div>
  );
}

// Component to invalidate map size when dialog opens
function MapInvalidator({ isOpen }: { isOpen: boolean }) {
  const map = useMap();
  useEffect(() => {
    if (isOpen) {
      // Small delay to ensure dialog is fully rendered before invalidating size
      setTimeout(() => {
        map.invalidateSize();
        console.log("🗺️ Map size invalidated.");
      }, 100);
    }
  }, [isOpen, map]);
  return null;
}

export interface LocationPreferenceSelectorProps {
  strategy: "anywhere" | "inclusive" | "exclusive" | "home_base_only";
  preferredCountries: string[];
  excludedCountries: string[];
  homeBaseCountry: string;
  homeBaseCity: string;
  maxTravelDistance?: number;
  remoteWorkAvailable: boolean;
  onStrategyChange: (strategy: string) => void;
  onCountriesChange: (preferred: string[], excluded: string[]) => void;
  onHomeBaseChange: (country: string, city: string) => void;
  onMaxTravelDistanceChange?: (distance: number) => void;
  onRemoteWorkChange: (available: boolean) => void;
  className?: string;
  talentType?: "director" | "photographer" | "editor" | "creator";
}

interface CountryData {
  code: string;
  name: string;
}

// Sample countries data - alphabetically sorted by country name
const COUNTRIES: CountryData[] = [
  { code: "AR", name: "Argentina" },
  { code: "AU", name: "Australia" },
  { code: "AT", name: "Austria" },
  { code: "BE", name: "Belgium" },
  { code: "BR", name: "Brazil" },
  { code: "CA", name: "Canada" },
  { code: "CL", name: "Chile" },
  { code: "CN", name: "China" },
  { code: "CO", name: "Colombia" },
  { code: "CY", name: "Cyprus" },
  { code: "CZ", name: "Czech Republic" },
  { code: "DK", name: "Denmark" },
  { code: "EG", name: "Egypt" },
  { code: "EE", name: "Estonia" },
  { code: "FI", name: "Finland" },
  { code: "FR", name: "France" },
  { code: "DE", name: "Germany" },
  { code: "GR", name: "Greece" },
  { code: "HK", name: "Hong Kong" },
  { code: "HU", name: "Hungary" },
  { code: "IS", name: "Iceland" },
  { code: "IN", name: "India" },
  { code: "ID", name: "Indonesia" },
  { code: "IE", name: "Ireland" },
  { code: "IL", name: "Israel" },
  { code: "IT", name: "Italy" },
  { code: "JP", name: "Japan" },
  { code: "LV", name: "Latvia" },
  { code: "LT", name: "Lithuania" },
  { code: "LU", name: "Luxembourg" },
  { code: "MY", name: "Malaysia" },
  { code: "MT", name: "Malta" },
  { code: "MX", name: "Mexico" },
  { code: "MA", name: "Morocco" },
  { code: "NL", name: "Netherlands" },
  { code: "NZ", name: "New Zealand" },
  { code: "NG", name: "Nigeria" },
  { code: "NO", name: "Norway" },
  { code: "PE", name: "Peru" },
  { code: "PH", name: "Philippines" },
  { code: "PL", name: "Poland" },
  { code: "PT", name: "Portugal" },
  { code: "QA", name: "Qatar" },
  { code: "RO", name: "Romania" },
  { code: "RU", name: "Russia" },
  { code: "SA", name: "Saudi Arabia" },
  { code: "RS", name: "Serbia" },
  { code: "SG", name: "Singapore" },
  { code: "SK", name: "Slovakia" },
  { code: "ZA", name: "South Africa" },
  { code: "KR", name: "South Korea" },
  { code: "ES", name: "Spain" },
  { code: "SE", name: "Sweden" },
  { code: "CH", name: "Switzerland" },
  { code: "TW", name: "Taiwan" },
  { code: "TH", name: "Thailand" },
  { code: "TR", name: "Türkiye" },
  { code: "UA", name: "Ukraine" },
  { code: "AE", name: "United Arab Emirates" },
  { code: "GB", name: "United Kingdom" },
  { code: "US", name: "United States" },
  { code: "VN", name: "Vietnam" },
];

export function LocationPreferenceSelector({
  strategy = "anywhere",
  preferredCountries = [],
  excludedCountries = [],
  homeBaseCountry = "",
  homeBaseCity = "",
  maxTravelDistance = 500,
  remoteWorkAvailable = false,
  onStrategyChange = () => {},
  onCountriesChange = () => {},
  onHomeBaseChange = () => {},
  onMaxTravelDistanceChange = () => {},
  onRemoteWorkChange = () => {},
  className,
  talentType = "director",
}: LocationPreferenceSelectorProps) {
  const [geoJsonData, setGeoJsonData] = useState<any>(null);
  const [isLoadingGeoJson, setIsLoadingGeoJson] = useState(false);
  const [mapKey, setMapKey] = useState(0); // Used to force remount of MapContainer
  const [isMapModalOpen, setIsMapModalOpen] = useState(false);
  const countrySelectionRef = useRef<HTMLDivElement>(null);

  // Debug logging for props
  useEffect(() => {
    console.log("🔍 LocationPreferenceSelector props:", {
      strategy,
      homeBaseCountry,
      homeBaseCity,
      preferredCountries,
      excludedCountries,
    });
  }, [
    strategy,
    homeBaseCountry,
    homeBaseCity,
    preferredCountries,
    excludedCountries,
  ]);

  // Lazy load GeoJSON data only when map is actually needed (when modal opens)
  const loadGeoJsonData = useCallback(async () => {
    if (geoJsonData || isLoadingGeoJson) return; // Already loaded or loading
    
    console.log("🗺️ Lazy loading GeoJSON data when map is needed...");
    setIsLoadingGeoJson(true);
    
    try {
      // Fetch GeoJSON data from public folder instead of importing at build time
      const response = await fetch("/data/countries.json");
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      const countryData = await response.json();
      console.log(
        "🗺️ GeoJSON data fetched from public folder:",
        countryData?.features?.length,
        "features",
      );
      setGeoJsonData(countryData);
    } catch (fetchError) {
      console.error("🚨 Error fetching GeoJSON data:", fetchError);
      // Create a simple fallback data structure if fetch fails
      const fallbackData = {
        type: "FeatureCollection",
        features: [], // Empty features array - will disable map but keep other functionality
      };
      console.log("🔄 Using empty fallback data - map will be disabled");
      setGeoJsonData(fallbackData);
    } finally {
      setIsLoadingGeoJson(false);
    }
  }, [geoJsonData, isLoadingGeoJson]);

  const handleCountryClick = useCallback(
    (countryCode: string) => {
      console.log("🖱️ Country clicked:", countryCode);

      if (
        !countryCode ||
        countryCode === "undefined" ||
        countryCode === "-99"
      ) {
        console.warn("⚠️ Invalid or unselectable country code:", countryCode);
        return;
      }

      if (strategy === "inclusive") {
        const newPreferred = preferredCountries.includes(countryCode)
          ? preferredCountries.filter((c) => c !== countryCode)
          : [...preferredCountries, countryCode];
        console.log("✅ New preferred countries:", newPreferred);
        onCountriesChange(newPreferred, excludedCountries);
      } else if (strategy === "exclusive") {
        const newExcluded = excludedCountries.includes(countryCode)
          ? excludedCountries.filter((c) => c !== countryCode)
          : [...excludedCountries, countryCode];
        console.log("❌ New excluded countries:", newExcluded);
        onCountriesChange(preferredCountries, newExcluded);
      }
    },
    [strategy, preferredCountries, excludedCountries, onCountriesChange],
  );

  const handleEUSelection = useCallback(() => {
    if (strategy === "inclusive") {
      // Add all EU countries to preferred list (avoiding duplicates)
      const newPreferred = Array.from(new Set([...preferredCountries, ...EU_COUNTRIES]));
      console.log("🇪🇺 Adding EU countries to preferred list:", newPreferred);
      onCountriesChange(newPreferred, excludedCountries);
    } else if (strategy === "exclusive") {
      // Remove all EU countries from excluded list
      const newExcluded = excludedCountries.filter(country => !EU_COUNTRIES.includes(country));
      console.log("🇪🇺 Removing EU countries from excluded list:", newExcluded);
      onCountriesChange(preferredCountries, newExcluded);
    }
  }, [strategy, preferredCountries, excludedCountries, onCountriesChange]);

  const getCountryStyle = useCallback(
    (feature: any) => {
      const countryName =
        feature.properties.NAME ||
        feature.properties.name ||
        feature.properties.ADMIN;
      
      // Enhanced country code resolution with multiple fallbacks including Natural Earth format
      let countryCode = 
        feature.properties.ISO_A2 || 
        feature.properties.iso_a2 ||
        feature.properties.ISO_A2_EH ||
        feature.properties["ISO3166-1-Alpha-2"] ||
        countryNameToCode[countryName] ||
        countryNameToCode[feature.properties.name] ||
        countryNameToCode[feature.properties.NAME] ||
        countryNameToCode[feature.properties.ADMIN];

      // Special handling for Malta - it's a small island that might have different naming
      if (countryName && countryName.toLowerCase().includes('malta')) {
        countryCode = 'MT';
      }

      if (
        !countryCode ||
        countryCode === "-99" ||
        countryCode === "undefined"
      ) {
        return {
          fillColor: "#e5e7eb", // Light grey for non-selectable or unknown
          weight: 1,
          opacity: 0.7,
          color: "white",
          fillOpacity: 0.3,
        };
      }

      if (strategy === "anywhere") {
        return {
          fillColor: "#22c55e", // Green for "anywhere"
          weight: 1,
          opacity: 0.7,
          color: "white",
          fillOpacity: 0.5,
        };
      } else if (strategy === "inclusive") {
        return {
          fillColor: preferredCountries.includes(countryCode)
            ? "#22c55e" // Green if preferred
            : "#e5e7eb", // Light grey if not preferred
          weight: preferredCountries.includes(countryCode) ? 2 : 1,
          opacity: 0.7,
          color: preferredCountries.includes(countryCode) ? "#15803d" : "white",
          fillOpacity: preferredCountries.includes(countryCode) ? 0.7 : 0.3,
        };
      } else if (strategy === "exclusive") {
        return {
          fillColor: excludedCountries.includes(countryCode)
            ? "#ef4444" // Red if excluded
            : "#22c55e", // Green if not excluded (i.e., selectable)
          weight: excludedCountries.includes(countryCode) ? 2 : 1,
          opacity: 0.7,
          color: excludedCountries.includes(countryCode) ? "#991b1b" : "white",
          fillOpacity: excludedCountries.includes(countryCode) ? 0.7 : 0.5,
        };
      } else {
        // home_base_only
        return {
          fillColor: countryCode === homeBaseCountry ? "#3b82f6" : "#e5e7eb", // Blue for home base, grey otherwise
          weight: countryCode === homeBaseCountry ? 3 : 1,
          opacity: 0.7,
          color: countryCode === homeBaseCountry ? "#1e3a8a" : "white",
          fillOpacity: countryCode === homeBaseCountry ? 0.7 : 0.3,
        };
      }
    },
    [strategy, preferredCountries, excludedCountries, homeBaseCountry],
  );

  const onEachCountry = useCallback(
    (feature: any, layer: L.Layer) => {
      const countryName =
        feature.properties.NAME ||
        feature.properties.name ||
        feature.properties.ADMIN;
      
      // Enhanced country code resolution with multiple fallbacks including Natural Earth format
      let countryCode = 
        feature.properties.ISO_A2 || 
        feature.properties.iso_a2 ||
        feature.properties.ISO_A2_EH ||
        feature.properties["ISO3166-1-Alpha-2"] ||
        countryNameToCode[countryName] ||
        countryNameToCode[feature.properties.name] ||
        countryNameToCode[feature.properties.NAME] ||
        countryNameToCode[feature.properties.ADMIN];

      // Special handling for Malta - it's a small island that might have different naming
      if (countryName && countryName.toLowerCase().includes('malta')) {
        countryCode = 'MT';
      }

      // Malta is now properly detected and clickable with Natural Earth data

      // Skip if no valid country code or if it's a known problematic code
      if (
        !countryCode ||
        countryCode === "-99" ||
        countryCode === "undefined"
      ) {
        // console.log("⚠️ Skipping country with invalid code:", countryName); // Optional: verbose logging
        return;
      }

      // Bind tooltip for all countries
      layer.bindTooltip(countryName || "Unknown", {
        permanent: false,
        direction: "top",
      });

      // Only add click events and hover styles for inclusive/exclusive strategies
      if (strategy === "inclusive" || strategy === "exclusive") {
        (layer as any).on({
          click: (e: any) => {
            L.DomEvent.stop(e);
            e.originalEvent?.stopPropagation();
            handleCountryClick(countryCode);
          },
          mouseover: (e: any) => {
            const layer = e.target;
            layer.setStyle({
              weight: 3,
              opacity: 1,
              fillOpacity: 0.8,
            });
            if (layer.bringToFront) {
              layer.bringToFront();
            }
          },
          mouseout: (e: any) => {
            const layer = e.target;
            // Reset style to original based on current strategy and selection
            layer.setStyle(getCountryStyle(feature));
          },
        });
        // Set cursor style to indicate clickability
        (layer as any).setStyle({ cursor: "pointer" });
      } else {
        // For 'anywhere' or 'home_base_only' strategies, ensure no pointer cursor
        (layer as any).setStyle({ cursor: "default" });
      }
    },
    [strategy, handleCountryClick, getCountryStyle],
  );

  // Force map re-render when strategy or selections change
  // This ensures onEachCountry and getCountryStyle are re-applied
  useEffect(() => {
    setMapKey((prev) => prev + 1);
  }, [strategy, preferredCountries.length, excludedCountries.length]);

  // Auto-scroll to country selection when inclusive/exclusive is selected
  useEffect(() => {
    if ((strategy === "inclusive" || strategy === "exclusive") && countrySelectionRef.current) {
      setTimeout(() => {
        countrySelectionRef.current?.scrollIntoView({ 
          behavior: "smooth", 
          block: "start" 
        });
      }, 100);
    }
  }, [strategy]);

  const getWorkLocationPrompt = () => {
    switch (talentType) {
      case "photographer":
        return "Where do you shoot?";
      case "editor":
        return "Where do you edit?";
      case "creator":
        return "Where do you create content?";
      default:
        return "Where can you work?";
    }
  };

  return (
    <div className={cn("space-y-6", className)}>
      {/* Step 1: Home Base */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Home className="h-5 w-5" />
            Where is your home base?
          </CardTitle>
          <CardDescription>
            This is required for contracts and distance calculations
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="home-country">Country</Label>
              <select
                id="home-country"
                value={homeBaseCountry}
                onChange={(e) => onHomeBaseChange(e.target.value, homeBaseCity)}
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              >
                <option value="">Select a country</option>
                {COUNTRIES.map((country) => (
                  <option key={country.code} value={country.code}>
                    {country.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="home-city">City</Label>
              <Input
                id="home-city"
                value={homeBaseCity}
                onChange={(e) =>
                  onHomeBaseChange(homeBaseCountry, e.target.value)
                }
                placeholder="Enter your city"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Step 2: Location Strategy */}
      <Card>
        <CardHeader>
          <CardTitle>{getWorkLocationPrompt()}</CardTitle>
        </CardHeader>
        <CardContent>
          <RadioGroup 
            value={strategy} 
            onValueChange={(value) => {
              console.log("🔧 RadioGroup onValueChange triggered:", value);
              onStrategyChange(value);
            }}
          >
            <div className="space-y-3">
              <div className="flex items-start space-x-3">
                <RadioGroupItem value="anywhere" id="anywhere" />
                <div className="space-y-1 flex-1 cursor-pointer" onClick={() => {
                  console.log("🔧 Direct click on anywhere option");
                  onStrategyChange("anywhere");
                }}>
                  <Label htmlFor="anywhere" className="cursor-pointer">
                    <div className="flex items-center gap-2 font-medium">
                      <Globe className="h-4 w-4" />
                      Anywhere in the world
                    </div>
                  </Label>
                  <p className="text-sm text-muted-foreground">
                    I can work in any country (subject to visa requirements)
                  </p>
                </div>
              </div>

              <div className="flex items-start space-x-3">
                <RadioGroupItem value="inclusive" id="inclusive" />
                <div className="space-y-1 flex-1 cursor-pointer" onClick={() => {
                  console.log("🔧 Direct click on inclusive option");
                  onStrategyChange("inclusive");
                }}>
                  <Label htmlFor="inclusive" className="cursor-pointer">
                    <div className="flex items-center gap-2 font-medium">
                      <MapPin className="h-4 w-4" />
                      Only in specific countries
                    </div>
                  </Label>
                  <p className="text-sm text-muted-foreground">
                    I prefer to work in selected countries only
                  </p>
                </div>
              </div>

              <div className="flex items-start space-x-3">
                <RadioGroupItem value="exclusive" id="exclusive" />
                <div className="space-y-1 flex-1 cursor-pointer" onClick={() => {
                  console.log("🔧 Direct click on exclusive option");
                  onStrategyChange("exclusive");
                }}>
                  <Label htmlFor="exclusive" className="cursor-pointer">
                    <div className="flex items-center gap-2 font-medium">
                      <Ban className="h-4 w-4" />
                      Anywhere except certain countries
                    </div>
                  </Label>
                  <p className="text-sm text-muted-foreground">
                    I can work anywhere except specific countries
                  </p>
                </div>
              </div>

              <div className="flex items-start space-x-3">
                <RadioGroupItem value="home_base_only" id="home_base_only" />
                <div className="space-y-1 flex-1 cursor-pointer" onClick={() => {
                  console.log("🔧 Direct click on home_base_only option");
                  onStrategyChange("home_base_only");
                }}>
                  <Label htmlFor="home_base_only" className="cursor-pointer">
                    <div className="flex items-center gap-2 font-medium">
                      <Home className="h-4 w-4" />
                      Only within my home base region
                    </div>
                  </Label>
                  <p className="text-sm text-muted-foreground">
                    I prefer to work within a certain distance from home
                  </p>
                </div>
              </div>
            </div>
          </RadioGroup>
        </CardContent>
      </Card>

      {/* Country Selection for inclusive/exclusive strategies */}
      {(strategy === "inclusive" || strategy === "exclusive") && (
        <Card ref={countrySelectionRef}>
          <CardHeader>
            <CardTitle>
              {strategy === "inclusive"
                ? "Select countries where you can work"
                : "Select countries to exclude"}
            </CardTitle>
            <CardDescription>
              {strategy === "inclusive"
                ? `Selected: ${preferredCountries.length} countries`
                : `Excluded: ${excludedCountries.length} countries`}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {/* Map Toggle Button and EU Button */}
              <div className="flex justify-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="flex items-center gap-2"
                  onClick={() => {
                    if (!isMapModalOpen) {
                      // Load GeoJSON data when map is first opened
                      loadGeoJsonData();
                    }
                    setIsMapModalOpen(!isMapModalOpen);
                  }}
                >
                  <Map className="h-4 w-4" />
                  {isMapModalOpen ? "Hide World Map" : "Show World Map"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="flex items-center gap-2 bg-blue-50 text-blue-700 hover:bg-blue-100"
                  onClick={handleEUSelection}
                >
                  🇪🇺 EU
                </Button>
              </div>

              {/* Collapsible Map Section */}
              {isMapModalOpen && (
                <div className="mt-4">
                  <div className="mb-2 text-sm font-medium text-center">
                    {strategy === "inclusive"
                      ? "Click countries where you can work"
                      : "Click countries to exclude"}
                  </div>
                  <div className="h-[400px] w-full rounded-lg overflow-hidden border bg-gray-50">
                    <ErrorBoundary fallback={<MapError />}>
                      {!isLoadingGeoJson && geoJsonData ? (
                        <MapContainer
                          key={mapKey}
                          center={[20, 0]}
                          zoom={2}
                          style={{ height: "100%", width: "100%" }}
                          scrollWheelZoom={true}
                          doubleClickZoom={true}
                          dragging={true}
                          touchZoom={true}
                          keyboard={true}
                          boxZoom={true}
                          worldCopyJump={false}
                          maxBounds={[[-90, -180], [90, 180]]}
                          maxBoundsViscosity={1.0}
                        >
                          <TileLayer
                            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                          />
                          <GeoJSON
                            data={geoJsonData}
                            style={getCountryStyle}
                            onEachFeature={onEachCountry}
                          />
                        </MapContainer>
                      ) : isLoadingGeoJson ? (
                        <div className="h-full w-full flex items-center justify-center">
                          <p className="text-muted-foreground">
                            Loading Natural Earth map data...
                          </p>
                        </div>
                      ) : (
                        <div className="h-full w-full flex items-center justify-center">
                          <p className="text-muted-foreground">
                            Click "Show World Map" to load interactive map
                          </p>
                        </div>
                      )}
                    </ErrorBoundary>
                  </div>
                </div>
              )}

              {/* Country List */}
              <div>
                <Alert>
                  <Info className="h-4 w-4" />
                  <AlertDescription>
                    Use the world map above or select from the list below
                  </AlertDescription>
                </Alert>

                <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 max-h-60 overflow-y-auto pr-2">
                  {" "}
                  {/* Added max-height and overflow */}
                  {COUNTRIES.map((country) => {
                    const isSelected =
                      strategy === "inclusive"
                        ? preferredCountries.includes(country.code)
                        : excludedCountries.includes(country.code);

                    return (
                      <Button
                        key={country.code}
                        type="button"
                        variant={
                          isSelected
                            ? strategy === "inclusive"
                              ? "default"
                              : "destructive"
                            : "outline"
                        }
                        size="sm"
                        onClick={() => handleCountryClick(country.code)}
                        className="justify-start"
                      >
                        {country.name}
                      </Button>
                    );
                  })}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Distance Slider for Home Base Only */}
      {strategy === "home_base_only" && (
        <Card>
          <CardHeader>
            <CardTitle>Maximum Travel Distance</CardTitle>
            <CardDescription>
              How far are you willing to travel from your home base?
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="space-y-2">
                <div className="flex justify-between">
                  <Label>Distance</Label>
                  <span className="text-sm font-medium">
                    {maxTravelDistance} km
                  </span>
                </div>
                <Slider
                  value={[maxTravelDistance]}
                  onValueChange={([value]) =>
                    onMaxTravelDistanceChange?.(value)
                  }
                  min={50}
                  max={2000}
                  step={50}
                  className="w-full"
                />
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>50 km</span>
                  <span>2000 km</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Step 3: Remote Work */}
      <Card>
        <CardHeader>
          <CardTitle>Remote Work Services</CardTitle>
          <CardDescription>Do you offer remote work services?</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center space-x-2">
            <Checkbox
              id="remote-work"
              checked={remoteWorkAvailable}
              onCheckedChange={(checked) =>
                onRemoteWorkChange(checked as boolean)
              }
            />
            <Label htmlFor="remote-work" className="cursor-pointer">
              Yes, I can work remotely when travel isn't possible
            </Label>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// Example usage component
export default function App() {
  const [strategy, setStrategy] = useState("anywhere");
  const [preferredCountries, setPreferredCountries] = useState<string[]>([]);
  const [excludedCountries, setExcludedCountries] = useState<string[]>([]);
  const [homeBaseCountry, setHomeBaseCountry] = useState("");
  const [homeBaseCity, setHomeBaseCity] = useState("");
  const [maxTravelDistance, setMaxTravelDistance] = useState(500);
  const [remoteWorkAvailable, setRemoteWorkAvailable] = useState(false);

  return (
    <div className="max-w-4xl mx-auto p-6">
      <h1 className="text-3xl font-bold mb-6">Location Preferences</h1>
      <LocationPreferenceSelector
        strategy={strategy as "anywhere" | "inclusive" | "exclusive" | "home_base_only"}
        preferredCountries={preferredCountries}
        excludedCountries={excludedCountries}
        homeBaseCountry={homeBaseCountry}
        homeBaseCity={homeBaseCity}
        maxTravelDistance={maxTravelDistance}
        remoteWorkAvailable={remoteWorkAvailable}
        onStrategyChange={setStrategy}
        onCountriesChange={(preferred, excluded) => {
          setPreferredCountries(preferred);
          setExcludedCountries(excluded);
        }}
        onHomeBaseChange={(country, city) => {
          setHomeBaseCountry(country);
          setHomeBaseCity(city);
        }}
        onMaxTravelDistanceChange={setMaxTravelDistance}
        onRemoteWorkChange={setRemoteWorkAvailable}
        talentType="photographer"
      />
    </div>
  );
}
