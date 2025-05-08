import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const industries = [
  "Advertising",
  "Aerospace",
  "Agriculture",
  "Apparel & Fashion",
  "Architecture",
  "Automotive",
  "Banking",
  "Biotechnology",
  "Broadcasting",
  "Construction",
  "Consulting",
  "Consumer Goods",
  "Education",
  "Electronics",
  "Energy & Utilities",
  "Entertainment",
  "Financial Services",
  "Food & Beverage",
  "Gaming",
  "Government",
  "Healthcare",
  "Hospitality",
  "Information Technology",
  "Insurance",
  "Legal Services",
  "Manufacturing",
  "Marketing & Advertising",
  "Media Production",
  "Music",
  "Non-profit",
  "Pharmaceuticals",
  "Real Estate",
  "Retail",
  "Sports",
  "Technology",
  "Telecommunications",
  "Transportation",
  "Travel & Tourism",
  "Other"
];

interface IndustrySelectorProps {
  value: string;
  onValueChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
}

export function IndustrySelector({
  value,
  onValueChange,
  placeholder = "Select industry",
  disabled = false
}: IndustrySelectorProps) {
  return (
    <Select
      value={value}
      onValueChange={onValueChange}
      disabled={disabled}
    >
      <SelectTrigger>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {industries.map((industry) => (
          <SelectItem key={industry} value={industry}>
            {industry}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}