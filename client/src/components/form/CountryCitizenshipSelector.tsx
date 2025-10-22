import { useState } from "react";
import { ChevronDown, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";
import { getAllCountryNames } from "@/lib/countryData";

interface CountryCitizenshipSelectorProps {
  value: string[];
  onChange: (value: string[]) => void;
  placeholder?: string;
  className?: string;
}

export function CountryCitizenshipSelector({
  value,
  onChange,
  placeholder = "Select countries...",
  className,
}: CountryCitizenshipSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");

  // Get all country names and sort alphabetically
  const countries = getAllCountryNames().sort((a, b) => a.localeCompare(b));

  // Ensure value is always an array
  const selectedCountries = Array.isArray(value) ? value : [];

  const filteredCountries = countries.filter((country) =>
    country.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const toggleCountry = (country: string) => {
    const updated = selectedCountries.includes(country)
      ? selectedCountries.filter((c) => c !== country)
      : [...selectedCountries, country];
    onChange(updated);
  };

  const removeCountry = (country: string) => {
    const updated = selectedCountries.filter((c) => c !== country);
    onChange(updated);
  };

  return (
    <div className={cn("space-y-2", className)}>
      {/* Selected countries as badges */}
      {selectedCountries.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {selectedCountries.map((country) => (
            <Badge
              key={country}
              variant="secondary"
              className="pl-2 pr-1"
              data-testid={`badge-citizenship-${country.toLowerCase().replace(/\s+/g, "-")}`}
            >
              {country}
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  removeCountry(country);
                }}
                className="ml-1 hover:text-destructive rounded-sm p-0.5 hover:bg-muted"
                data-testid={`button-remove-${country.toLowerCase().replace(/\s+/g, "-")}`}
              >
                <X className="h-3 w-3" />
              </button>
            </Badge>
          ))}
        </div>
      )}

      {/* Dropdown container */}
      <div className="relative">
        {/* Dropdown Button */}
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          className="w-full bg-background border-2 border-input rounded-md px-3 py-2 text-left flex justify-between items-center hover:border-ring focus:outline-none focus:border-ring transition-colors"
          data-testid="button-citizenship-selector"
        >
          <span className="text-foreground">
            {selectedCountries.length === 0
              ? placeholder
              : `${selectedCountries.length} ${selectedCountries.length === 1 ? "country" : "countries"} selected`}
          </span>
          <ChevronDown
            className={cn(
              "h-4 w-4 text-muted-foreground transition-transform",
              isOpen && "rotate-180"
            )}
          />
        </button>

        {/* Dropdown Menu */}
        {isOpen && (
          <div className="absolute z-50 w-full mt-2 bg-background border-2 border-border rounded-md shadow-lg max-h-80 overflow-hidden">
            {/* Search Input */}
            <div className="p-3 border-b border-border">
              <Input
                type="text"
                placeholder="Search countries..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full"
              />
            </div>

            {/* Country List */}
            <div className="overflow-y-auto max-h-64">
              {filteredCountries.map((country) => (
                <label
                  key={country}
                  className="flex items-center px-4 py-2 hover:bg-accent cursor-pointer transition-colors"
                  data-testid={`option-${country.toLowerCase().replace(/\s+/g, "-")}`}
                >
                  <Checkbox
                    checked={selectedCountries.includes(country)}
                    onCheckedChange={() => toggleCountry(country)}
                    className="mr-3"
                  />
                  <span className="text-sm">{country}</span>
                </label>
              ))}
              {filteredCountries.length === 0 && (
                <div className="px-4 py-3 text-muted-foreground text-center text-sm">
                  No countries found
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
