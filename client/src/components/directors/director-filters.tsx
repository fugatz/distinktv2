import { useState } from "react";
import { Filter } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { INDUSTRY_OPTIONS, STYLE_OPTIONS, EXPERIENCE_LEVELS, BUDGET_RANGES } from "@/lib/constants";

export interface FiltersState {
  style: string[];
  industry: string[];
  experience: string;
  budgetMin: number;
  budgetMax: number | null;
}

interface DirectorFiltersProps {
  onApplyFilters: (filters: FiltersState) => void;
  initialFilters?: Partial<FiltersState>;
}

export function DirectorFilters({ onApplyFilters, initialFilters = {} }: DirectorFiltersProps) {
  const [filters, setFilters] = useState<FiltersState>({
    style: initialFilters.style || [],
    industry: initialFilters.industry || [],
    experience: initialFilters.experience || "any",
    budgetMin: initialFilters.budgetMin || BUDGET_RANGES[2].min,
    budgetMax: initialFilters.budgetMax || BUDGET_RANGES[2].max,
  });

  const [isMobileOpen, setIsMobileOpen] = useState(false);

  const handleCheckboxChange = (category: "style" | "industry", value: string) => {
    setFilters((prevFilters) => {
      const currentValues = prevFilters[category];
      return {
        ...prevFilters,
        [category]: currentValues.includes(value)
          ? currentValues.filter((item) => item !== value)
          : [...currentValues, value],
      };
    });
  };

  const handleExperienceChange = (value: string) => {
    setFilters((prevFilters) => ({
      ...prevFilters,
      experience: value,
    }));
  };

  const handleBudgetChange = (type: "min" | "max", value: string) => {
    const numValue = parseInt(value, 10);
    setFilters((prevFilters) => ({
      ...prevFilters,
      [type === "min" ? "budgetMin" : "budgetMax"]: type === "max" && value === "500000+" ? null : numValue,
    }));
  };

  const handleApplyFilters = () => {
    onApplyFilters(filters);
    setIsMobileOpen(false);
  };

  const renderStyleFilters = () => (
    <div>
      <h3 className="text-sm font-medium text-gray-700 mb-2">Style</h3>
      <div className="space-y-2">
        {STYLE_OPTIONS.map((style) => (
          <div key={style} className="flex items-center">
            <Checkbox
              id={`style-${style.toLowerCase()}`}
              checked={filters.style.includes(style)}
              onCheckedChange={() => handleCheckboxChange("style", style)}
              className="text-primary"
            />
            <Label
              htmlFor={`style-${style.toLowerCase()}`}
              className="ml-2 block text-sm text-gray-700"
            >
              {style}
            </Label>
          </div>
        ))}
      </div>
    </div>
  );

  const renderIndustryFilters = () => (
    <div>
      <h3 className="text-sm font-medium text-gray-700 mb-2">Industry</h3>
      <div className="space-y-2">
        {INDUSTRY_OPTIONS.map((industry) => (
          <div key={industry} className="flex items-center">
            <Checkbox
              id={`industry-${industry.toLowerCase().replace(/\s+/g, "-")}`}
              checked={filters.industry.includes(industry)}
              onCheckedChange={() => handleCheckboxChange("industry", industry)}
              className="text-primary"
            />
            <Label
              htmlFor={`industry-${industry.toLowerCase().replace(/\s+/g, "-")}`}
              className="ml-2 block text-sm text-gray-700"
            >
              {industry}
            </Label>
          </div>
        ))}
      </div>
    </div>
  );

  const renderExperienceFilters = () => (
    <div>
      <h3 className="text-sm font-medium text-gray-700 mb-2">Experience Level</h3>
      <RadioGroup value={filters.experience} onValueChange={handleExperienceChange}>
        {EXPERIENCE_LEVELS.map((level) => (
          <div key={level.id} className="flex items-center">
            <RadioGroupItem id={`exp-${level.id}`} value={level.id} className="text-primary" />
            <Label htmlFor={`exp-${level.id}`} className="ml-2 block text-sm text-gray-700">
              {level.label}
            </Label>
          </div>
        ))}
      </RadioGroup>
    </div>
  );

  const renderBudgetFilters = () => (
    <div>
      <h3 className="text-sm font-medium text-gray-700 mb-2">Budget Range</h3>
      <div className="space-y-4">
        <div>
          <Label htmlFor="min-budget" className="block text-xs text-gray-500">
            Minimum
          </Label>
          <Select
            value={filters.budgetMin.toString()}
            onValueChange={(value) => handleBudgetChange("min", value)}
          >
            <SelectTrigger id="min-budget" className="mt-1 w-full">
              <SelectValue placeholder="Select minimum budget" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="10000">$10,000</SelectItem>
              <SelectItem value="25000">$25,000</SelectItem>
              <SelectItem value="50000">$50,000</SelectItem>
              <SelectItem value="100000">$100,000</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label htmlFor="max-budget" className="block text-xs text-gray-500">
            Maximum
          </Label>
          <Select
            value={filters.budgetMax === null ? "500000+" : filters.budgetMax.toString()}
            onValueChange={(value) => handleBudgetChange("max", value)}
          >
            <SelectTrigger id="max-budget" className="mt-1 w-full">
              <SelectValue placeholder="Select maximum budget" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="50000">$50,000</SelectItem>
              <SelectItem value="100000">$100,000</SelectItem>
              <SelectItem value="250000">$250,000</SelectItem>
              <SelectItem value="500000">$500,000</SelectItem>
              <SelectItem value="500000+">$500,000+</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
    </div>
  );

  const renderFilterContents = () => (
    <div className="space-y-6">
      {renderStyleFilters()}
      {renderIndustryFilters()}
      {renderExperienceFilters()}
      {renderBudgetFilters()}
      <div className="pt-2">
        <Button
          onClick={handleApplyFilters}
          className="w-full flex justify-center"
        >
          Apply Filters
        </Button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop filters */}
      <div className="hidden lg:block lg:col-span-3">
        <div className="bg-white shadow rounded-lg p-6 sticky top-6">
          <h2 className="text-lg font-medium text-gray-900 mb-4">Filter Directors</h2>
          {renderFilterContents()}
        </div>
      </div>

      {/* Mobile filter button */}
      <div className="lg:hidden mb-4">
        <Sheet open={isMobileOpen} onOpenChange={setIsMobileOpen}>
          <SheetTrigger asChild>
            <Button variant="outline" className="w-full sm:w-auto flex items-center justify-center">
              <Filter className="h-5 w-5 mr-2" />
              Filters
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-[300px] sm:w-[400px]">
            <h2 className="text-lg font-medium text-gray-900 mb-4">Filter Directors</h2>
            <div className="overflow-y-auto h-[calc(100vh-120px)] pr-4">
              {renderFilterContents()}
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </>
  );
}
