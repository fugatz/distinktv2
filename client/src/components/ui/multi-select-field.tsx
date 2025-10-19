import * as React from "react";
import { Check, ChevronsUpDown, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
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
import { Badge } from "@/components/ui/badge";

interface MultiSelectFormFieldProps {
  options: string[];
  value: string[];
  onChange: (value: string[]) => void;
  placeholder?: string;
  disabled?: boolean;
}

export default function MultiSelectFormField({
  options,
  value,
  onChange,
  placeholder = "Select options...",
  disabled = false,
}: MultiSelectFormFieldProps) {
  const [open, setOpen] = React.useState(false);
  const selectingRef = React.useRef(false);

  const handleRemove = (option: string) => {
    onChange(value.filter((item) => item !== option));
  };

  // Prevent popover from closing during multi-select
  const handleOpenChange = (newOpen: boolean) => {
    if (selectingRef.current) {
      // Don't close while selecting
      selectingRef.current = false;
      return;
    }
    setOpen(newOpen);
  };

  return (
    <div className="space-y-2">
      <Popover open={open} onOpenChange={handleOpenChange} modal={false}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            role="combobox"
            aria-expanded={open}
            className="w-full justify-between"
            disabled={disabled}
            data-testid="multiselect-trigger"
          >
            <span className="truncate">
              {value && value.length > 0
                ? `${value.length} selected`
                : placeholder}
            </span>
            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0">
          <Command>
            <CommandInput placeholder="Search options..." />
            <CommandEmpty>No option found.</CommandEmpty>
            <CommandGroup className="max-h-64 overflow-auto">
              {options.map((option) => {
                const isSelected = value?.includes(option);
                return (
                  <CommandItem
                    key={option}
                    value={option}
                    onMouseDown={(e) => {
                      e.preventDefault();
                    }}
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      
                      // Mark that we're selecting (prevents popover close)
                      selectingRef.current = true;
                      
                      // Toggle selection
                      const newValue = value || [];
                      const updatedValue = isSelected
                        ? newValue.filter((item) => item !== option)
                        : [...newValue, option];
                      onChange(updatedValue);
                      
                      // Reset the ref after a short delay
                      setTimeout(() => {
                        selectingRef.current = false;
                      }, 100);
                    }}
                    data-testid={`option-${option.toLowerCase().replace(/\s+/g, '-')}`}
                  >
                    <Check
                      className={cn(
                        "mr-2 h-4 w-4",
                        isSelected ? "opacity-100" : "opacity-0"
                      )}
                    />
                    {option}
                  </CommandItem>
                );
              })}
            </CommandGroup>
          </Command>
        </PopoverContent>
      </Popover>

      {value && value.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {value.map((item) => (
            <Badge
              key={item}
              variant="secondary"
              className="cursor-pointer"
              onClick={() => handleRemove(item)}
            >
              {item}
              <X className="ml-1 h-3 w-3" />
            </Badge>
          ))}
        </div>
      )}
    </div>
  );
}