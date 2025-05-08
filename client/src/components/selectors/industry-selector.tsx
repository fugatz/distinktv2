import { useState } from "react";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface IndustrySelectorProps {
  value: string;
  onValueChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
}

// List of industries commonly used in commercial production
const industries = [
  { value: "advertising", label: "Advertising & Marketing" },
  { value: "automotive", label: "Automotive" },
  { value: "beauty", label: "Beauty & Personal Care" },
  { value: "consumer_goods", label: "Consumer Goods" },
  { value: "education", label: "Education" },
  { value: "entertainment", label: "Entertainment & Media" },
  { value: "fashion", label: "Fashion & Apparel" },
  { value: "financial", label: "Financial Services" },
  { value: "food_beverage", label: "Food & Beverage" },
  { value: "gaming", label: "Gaming" },
  { value: "government", label: "Government & Public Sector" },
  { value: "healthcare", label: "Healthcare & Pharmaceuticals" },
  { value: "hospitality", label: "Hospitality & Tourism" },
  { value: "insurance", label: "Insurance" },
  { value: "luxury", label: "Luxury Goods" },
  { value: "non_profit", label: "Non-Profit & Charity" },
  { value: "real_estate", label: "Real Estate & Construction" },
  { value: "retail", label: "Retail & E-commerce" },
  { value: "sports", label: "Sports" },
  { value: "technology", label: "Technology & Software" },
  { value: "telecommunications", label: "Telecommunications" },
  { value: "travel", label: "Travel" },
  { value: "utilities", label: "Utilities & Energy" },
  { value: "other", label: "Other" },
];

export function IndustrySelector({
  value,
  onValueChange,
  placeholder = "Select an industry",
  disabled = false,
}: IndustrySelectorProps) {
  // Find the label for the current value
  const getIndustryLabel = (value: string) => {
    const industry = industries.find((i) => i.value === value);
    return industry ? industry.label : "";
  };

  return (
    <Select
      value={value}
      onValueChange={onValueChange}
      disabled={disabled}
    >
      <SelectTrigger className="w-full">
        <SelectValue placeholder={placeholder}>
          {value ? getIndustryLabel(value) : placeholder}
        </SelectValue>
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          <SelectLabel>Industries</SelectLabel>
          {industries.map((industry) => (
            <SelectItem key={industry.value} value={industry.value}>
              {industry.label}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}