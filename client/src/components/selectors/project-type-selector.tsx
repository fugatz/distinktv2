import React from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { PROJECT_TYPES } from "@/lib/constants";

interface ProjectTypeSelectorProps {
  selectedTypes: string[];
  onChange: (values: string[]) => void;
}

export function ProjectTypeSelector({ selectedTypes, onChange }: ProjectTypeSelectorProps) {
  console.log("🔧 ProjectTypeSelector - selectedTypes received:", selectedTypes);
  console.log("🔧 ProjectTypeSelector - selectedTypes is array?", Array.isArray(selectedTypes));
  
  const handleCheckboxChange = (type: string, checked: boolean) => {
    if (checked) {
      onChange([...selectedTypes, type]);
    } else {
      onChange(selectedTypes.filter(item => item !== type));
    }
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
      {PROJECT_TYPES.map((type) => (
        <div key={type} className="flex items-start space-x-2">
          <Checkbox
            id={`project-type-${type}`}
            checked={selectedTypes.includes(type)}
            onCheckedChange={(checked) => 
              handleCheckboxChange(type, checked as boolean)
            }
          />
          <Label
            htmlFor={`project-type-${type}`}
            className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
          >
            {type}
          </Label>
        </div>
      ))}
    </div>
  );
}