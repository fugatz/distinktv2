import { useState } from "react";
import { Check, ChevronsUpDown, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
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
  const [open, setOpen] = useState(false);
  
  // Get all country names and sort alphabetically
  const countries = getAllCountryNames().sort((a, b) => a.localeCompare(b));
  
  // Ensure value is always an array
  const selectedCountries = Array.isArray(value) ? value : [];
  
  const handleCountryToggle = (country: string) => {
    const updated = selectedCountries.includes(country)
      ? selectedCountries.filter(c => c !== country)
      : [...selectedCountries, country];
    
    console.log('🌍 CountryCitizenshipSelector onChange:', { country, updated, wasSelected: selectedCountries.includes(country) });
    onChange(updated);
  };
  
  const handleRemoveCountry = (country: string) => {
    const updated = selectedCountries.filter(c => c !== country);
    console.log('🗑️ Removing country:', { country, updated });
    onChange(updated);
  };
  
  const handleOpenChange = (isOpen: boolean) => {
    console.log('🔄 Popover open state changed:', isOpen);
    setOpen(isOpen);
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
              data-testid={`badge-citizenship-${country.toLowerCase().replace(/\s+/g, '-')}`}
            >
              {country}
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  handleRemoveCountry(country);
                }}
                className="ml-1 hover:text-destructive rounded-sm p-0.5 hover:bg-muted"
                data-testid={`button-remove-${country.toLowerCase().replace(/\s+/g, '-')}`}
              >
                <X className="h-3 w-3" />
              </button>
            </Badge>
          ))}
        </div>
      )}
      
      {/* Country selector dropdown */}
      <Popover open={open} onOpenChange={handleOpenChange} modal={false}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            role="combobox"
            aria-expanded={open}
            className="w-full justify-between"
            type="button"
            data-testid="button-citizenship-selector"
            onClick={() => {
              console.log('🖱️ Trigger clicked, current open state:', open);
            }}
          >
            {selectedCountries.length === 0 
              ? placeholder
              : `${selectedCountries.length} ${selectedCountries.length === 1 ? 'country' : 'countries'} selected`}
            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent 
          className="w-[var(--radix-popover-trigger-width)] p-0 !z-[1000]"
          align="start"
          sideOffset={4}
          side="bottom"
          avoidCollisions={true}
        >
          <Command>
            <CommandInput placeholder="Search countries..." />
            <CommandEmpty>No country found.</CommandEmpty>
            <CommandGroup className="max-h-64 overflow-auto">
              {countries.map((country) => (
                <CommandItem
                  key={country}
                  value={country}
                  onSelect={(selectedValue) => {
                    // Use the parameter from onSelect, not the closure variable
                    // This ensures we get the exact value from Radix Command
                    console.log('🎯 CommandItem onSelect:', { parameter: selectedValue, closure: country });
                    handleCountryToggle(selectedValue || country);
                    // Keep dropdown open for multi-select
                  }}
                  data-testid={`option-${country.toLowerCase().replace(/\s+/g, '-')}`}
                >
                  <Check
                    className={cn(
                      "mr-2 h-4 w-4",
                      selectedCountries.includes(country) ? "opacity-100" : "opacity-0"
                    )}
                  />
                  {country}
                </CommandItem>
              ))}
            </CommandGroup>
          </Command>
        </PopoverContent>
      </Popover>
    </div>
  );
}
