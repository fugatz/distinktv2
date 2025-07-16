import React, { useState, useEffect, useCallback } from 'react';
import { MapContainer, TileLayer, GeoJSON } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Slider } from '@/components/ui/slider';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Globe, MapPin, Ban, Home, Info, AlertTriangle, Map } from 'lucide-react';
import { cn } from '@/lib/utils';

// Error Boundary component for map errors
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('🚨 Map Error Boundary caught error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback || <div>Something went wrong with the map.</div>;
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

// Fix for Leaflet marker icons in React
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

export interface LocationPreferenceSelectorProps {
  strategy: 'anywhere' | 'inclusive' | 'exclusive' | 'home_base_only';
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
  talentType?: 'director' | 'photographer' | 'editor' | 'creator';
}

interface CountryData {
  code: string;
  name: string;
}

// Sample countries data - in production, this would come from an API
const COUNTRIES: CountryData[] = [
  { code: 'US', name: 'United States' },
  { code: 'GB', name: 'United Kingdom' },
  { code: 'CA', name: 'Canada' },
  { code: 'AU', name: 'Australia' },
  { code: 'DE', name: 'Germany' },
  { code: 'FR', name: 'France' },
  { code: 'JP', name: 'Japan' },
  { code: 'BR', name: 'Brazil' },
  { code: 'IN', name: 'India' },
  { code: 'CN', name: 'China' },
  // Add more countries as needed
];

export function LocationPreferenceSelector({
  strategy,
  preferredCountries,
  excludedCountries,
  homeBaseCountry,
  homeBaseCity,
  maxTravelDistance = 500,
  remoteWorkAvailable,
  onStrategyChange,
  onCountriesChange,
  onHomeBaseChange,
  onMaxTravelDistanceChange,
  onRemoteWorkChange,
  className,
  talentType = 'director',
}: LocationPreferenceSelectorProps) {
  const [geoJsonData, setGeoJsonData] = useState<any>(null);
  const [mapKey, setMapKey] = useState(0);
  const [isMapModalOpen, setIsMapModalOpen] = useState(false);

  // Debug logging for props
  useEffect(() => {
    console.log('🔍 LocationPreferenceSelector props:', {
      strategy,
      homeBaseCountry,
      homeBaseCity,
      onHomeBaseChange: typeof onHomeBaseChange,
      onStrategyChange: typeof onStrategyChange,
      onCountriesChange: typeof onCountriesChange,
    });
  }, [strategy, homeBaseCountry, homeBaseCity, onHomeBaseChange, onStrategyChange, onCountriesChange]);

  // Load GeoJSON data for world map
  useEffect(() => {
    console.log('🗺️ Loading GeoJSON data...');
    fetch('https://raw.githubusercontent.com/holtzy/D3-graph-gallery/master/DATA/world.geojson')
      .then((response) => {
        console.log('🗺️ GeoJSON response:', response.status);
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        return response.json();
      })
      .then((data) => {
        console.log('🗺️ GeoJSON data loaded successfully:', data?.features?.length, 'features');
        setGeoJsonData(data);
      })
      .catch((error) => {
        console.error('🚨 Error loading GeoJSON:', error);
        setGeoJsonData(null);
      });
  }, []);

  const handleCountryClick = useCallback((countryCode: string) => {
    if (strategy === 'inclusive') {
      const newPreferred = preferredCountries.includes(countryCode)
        ? preferredCountries.filter(c => c !== countryCode)
        : [...preferredCountries, countryCode];
      onCountriesChange(newPreferred, excludedCountries);
    } else if (strategy === 'exclusive') {
      const newExcluded = excludedCountries.includes(countryCode)
        ? excludedCountries.filter(c => c !== countryCode)
        : [...excludedCountries, countryCode];
      onCountriesChange(preferredCountries, newExcluded);
    }
  }, [strategy, preferredCountries, excludedCountries, onCountriesChange]);

  const getCountryStyle = useCallback((feature: any) => {
    const countryCode = feature.properties.ISO_A2;
    
    if (strategy === 'anywhere') {
      return {
        fillColor: '#22c55e',
        weight: 1,
        opacity: 0.7,
        color: 'white',
        fillOpacity: 0.5,
      };
    } else if (strategy === 'inclusive') {
      return {
        fillColor: preferredCountries.includes(countryCode) ? '#22c55e' : '#e5e7eb',
        weight: preferredCountries.includes(countryCode) ? 2 : 1,
        opacity: 0.7,
        color: preferredCountries.includes(countryCode) ? '#15803d' : 'white',
        fillOpacity: preferredCountries.includes(countryCode) ? 0.7 : 0.3,
      };
    } else if (strategy === 'exclusive') {
      return {
        fillColor: excludedCountries.includes(countryCode) ? '#ef4444' : '#22c55e',
        weight: excludedCountries.includes(countryCode) ? 2 : 1,
        opacity: 0.7,
        color: excludedCountries.includes(countryCode) ? '#991b1b' : 'white',
        fillOpacity: excludedCountries.includes(countryCode) ? 0.7 : 0.5,
      };
    } else {
      // home_base_only
      return {
        fillColor: countryCode === homeBaseCountry ? '#3b82f6' : '#e5e7eb',
        weight: countryCode === homeBaseCountry ? 3 : 1,
        opacity: 0.7,
        color: countryCode === homeBaseCountry ? '#1e3a8a' : 'white',
        fillOpacity: countryCode === homeBaseCountry ? 0.7 : 0.3,
      };
    }
  }, [strategy, preferredCountries, excludedCountries, homeBaseCountry]);

  const onEachCountry = useCallback((feature: any, layer: L.Layer) => {
    const countryName = feature.properties.ADMIN || feature.properties.NAME;
    const countryCode = feature.properties.ISO_A2;
    
    layer.bindTooltip(countryName, { permanent: false, direction: 'top' });
    
    if (strategy === 'inclusive' || strategy === 'exclusive') {
      (layer as any).on({
        click: () => handleCountryClick(countryCode),
        mouseover: (e: any) => {
          e.target.setStyle({
            weight: 3,
            opacity: 1,
          });
        },
        mouseout: (e: any) => {
          e.target.setStyle(getCountryStyle(feature));
        },
      });
    }
  }, [strategy, handleCountryClick, getCountryStyle]);

  // Force map re-render when strategy changes
  useEffect(() => {
    setMapKey(prev => prev + 1);
  }, [strategy]);

  const getWorkLocationPrompt = () => {
    switch (talentType) {
      case 'photographer':
        return 'Where do you shoot?';
      case 'editor':
        return 'Where do you edit?';
      case 'creator':
        return 'Where do you create content?';
      default:
        return 'Where can you work?';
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
                onChange={(e) => onHomeBaseChange(homeBaseCountry, e.target.value)}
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
          <RadioGroup value={strategy} onValueChange={onStrategyChange}>
            <div className="space-y-3">
              <div className="flex items-start space-x-3">
                <RadioGroupItem value="anywhere" id="anywhere" />
                <Label htmlFor="anywhere" className="cursor-pointer space-y-1">
                  <div className="flex items-center gap-2 font-medium">
                    <Globe className="h-4 w-4" />
                    Anywhere in the world
                  </div>
                  <p className="text-sm text-muted-foreground">
                    I can work in any country (subject to visa requirements)
                  </p>
                </Label>
              </div>

              <div className="flex items-start space-x-3">
                <RadioGroupItem value="inclusive" id="inclusive" />
                <Label htmlFor="inclusive" className="cursor-pointer space-y-1">
                  <div className="flex items-center gap-2 font-medium">
                    <MapPin className="h-4 w-4" />
                    Only in specific countries
                  </div>
                  <p className="text-sm text-muted-foreground">
                    I prefer to work in selected countries only
                  </p>
                </Label>
              </div>

              <div className="flex items-start space-x-3">
                <RadioGroupItem value="exclusive" id="exclusive" />
                <Label htmlFor="exclusive" className="cursor-pointer space-y-1">
                  <div className="flex items-center gap-2 font-medium">
                    <Ban className="h-4 w-4" />
                    Anywhere except certain countries
                  </div>
                  <p className="text-sm text-muted-foreground">
                    I can work anywhere except specific countries
                  </p>
                </Label>
              </div>

              <div className="flex items-start space-x-3">
                <RadioGroupItem value="home_base_only" id="home_base_only" />
                <Label htmlFor="home_base_only" className="cursor-pointer space-y-1">
                  <div className="flex items-center gap-2 font-medium">
                    <Home className="h-4 w-4" />
                    Only within my home base region
                  </div>
                  <p className="text-sm text-muted-foreground">
                    I prefer to work within a certain distance from home
                  </p>
                </Label>
              </div>
            </div>
          </RadioGroup>
        </CardContent>
      </Card>

      {/* Country Selection for inclusive/exclusive strategies */}
      {(strategy === 'inclusive' || strategy === 'exclusive') && (
        <Card>
          <CardHeader>
            <CardTitle>
              {strategy === 'inclusive' ? 'Select countries where you can work' : 'Select countries to exclude'}
            </CardTitle>
            <CardDescription>
              {strategy === 'inclusive' 
                ? `Selected: ${preferredCountries.length} countries`
                : `Excluded: ${excludedCountries.length} countries`}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {/* Map Button */}
              <div className="flex justify-center">
                <Dialog open={isMapModalOpen} onOpenChange={setIsMapModalOpen}>
                  <DialogTrigger asChild>
                    <Button variant="outline" size="sm" className="flex items-center gap-2">
                      <Map className="h-4 w-4" />
                      Open World Map
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-4xl w-full max-h-[80vh]">
                    <DialogHeader>
                      <DialogTitle>
                        {strategy === 'inclusive' ? 'Click countries where you can work' : 'Click countries to exclude'}
                      </DialogTitle>
                    </DialogHeader>
                    <div className="h-[500px] w-full rounded-lg overflow-hidden border">
                      <ErrorBoundary fallback={<MapError />}>
                        <MapContainer
                          key={mapKey}
                          center={[20, 0]}
                          zoom={2}
                          style={{ height: '100%', width: '100%' }}
                          scrollWheelZoom={true}
                        >
                          <TileLayer
                            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                          />
                          {geoJsonData && (
                            <GeoJSON
                              data={geoJsonData}
                              style={getCountryStyle}
                              onEachFeature={onEachCountry}
                            />
                          )}
                        </MapContainer>
                      </ErrorBoundary>
                    </div>
                  </DialogContent>
                </Dialog>
              </div>

              {/* Country List */}
              <div>
                <Alert>
                  <Info className="h-4 w-4" />
                  <AlertDescription>
                    Use the world map above or select from the list below
                  </AlertDescription>
                </Alert>
                
                <div className="mt-4 grid grid-cols-3 gap-2">
                  {COUNTRIES.map((country) => {
                    const isSelected = strategy === 'inclusive' 
                      ? preferredCountries.includes(country.code)
                      : excludedCountries.includes(country.code);
                    
                    return (
                      <Button
                        key={country.code}
                        variant={isSelected ? (strategy === 'inclusive' ? 'default' : 'destructive') : 'outline'}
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
      {strategy === 'home_base_only' && (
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
                  <span className="text-sm font-medium">{maxTravelDistance} km</span>
                </div>
                <Slider
                  value={[maxTravelDistance]}
                  onValueChange={([value]) => onMaxTravelDistanceChange?.(value)}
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
          <CardDescription>
            Do you offer remote work services?
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center space-x-2">
            <Checkbox
              id="remote-work"
              checked={remoteWorkAvailable}
              onCheckedChange={(checked) => onRemoteWorkChange(checked as boolean)}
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