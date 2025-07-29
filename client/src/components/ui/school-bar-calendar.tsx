import { Calendar as BaseCalendar } from "@/components/ui/calendar";
import { cn } from "@/lib/utils";
import { format, parseISO } from "date-fns";
import { type DateRange as ReactDateRange } from "react-day-picker";

interface DateRange {
  id?: number;
  startDate: string;
  endDate: string;
  reason?: string;
}

interface SchoolBarCalendarProps {
  unavailableDates?: DateRange[];
  selectedRange?: ReactDateRange;
  onRangeSelect?: (range: ReactDateRange | undefined) => void;
  className?: string;
}

export function SchoolBarCalendar({
  className,
  unavailableDates = [],
  selectedRange,
  onRangeSelect,
}: SchoolBarCalendarProps) {
  // Create modifiers for existing unavailable dates (school bars)
  const unavailableModifiers: { [key: string]: Date[] } = {};
  const unavailableStyles: { [key: string]: React.CSSProperties } = {};

  // Process each unavailable date range to create continuous bar effects
  unavailableDates.forEach((dateRange, index) => {
    const startDate = parseISO(dateRange.startDate);
    const endDate = parseISO(dateRange.endDate);
    
    // Generate all dates in the range
    const dates: Date[] = [];
    let currentDate = startDate;
    
    while (currentDate <= endDate) {
      dates.push(new Date(currentDate));
      currentDate.setDate(currentDate.getDate() + 1);
    }
    
    const modifierKey = `unavailable-${index}`;
    unavailableModifiers[modifierKey] = dates;
    
    // Different colors for different ranges to create distinct bars
    const barColors = [
      { bg: '#fef2f2', color: '#dc2626', border: '#fca5a5' }, // Red
      { bg: '#fff7ed', color: '#ea580c', border: '#fdba74' }, // Orange  
      { bg: '#fef3c7', color: '#d97706', border: '#fcd34d' }, // Yellow
      { bg: '#f0f9ff', color: '#2563eb', border: '#93c5fd' }, // Blue
      { bg: '#f0fdf4', color: '#16a34a', border: '#86efac' }, // Green
      { bg: '#faf5ff', color: '#9333ea', border: '#c4b5fd' }, // Purple
    ];
    
    const colorIndex = index % barColors.length;
    const colors = barColors[colorIndex];
    
    unavailableStyles[modifierKey] = {
      backgroundColor: colors.bg,
      color: colors.color,
      fontWeight: '600',
      borderRadius: '0px',
      border: `2px solid ${colors.border}`,
      position: 'relative',
      overflow: 'visible',
    };
  });

  // Selected range styling (for new selections)
  const selectedDates: Date[] = [];
  if (selectedRange?.from && selectedRange?.to) {
    let currentDate = new Date(selectedRange.from);
    const endDate = selectedRange.to;
    
    while (currentDate <= endDate) {
      selectedDates.push(new Date(currentDate));
      currentDate.setDate(currentDate.getDate() + 1);
    }
  }

  const allModifiers = {
    ...unavailableModifiers,
    selected: selectedDates,
  };

  const allStyles = {
    ...unavailableStyles,
    selected: {
      backgroundColor: '#dbeafe',
      color: '#1e40af',
      fontWeight: '600',
      borderRadius: '0px',
      border: '2px solid #93c5fd',
      position: 'relative' as const,
    },
  };

  return (
    <div className="relative w-full school-bar-calendar-container">
      <style>
        {`
          .school-bar-calendar-container .rdp-day_selected {
            border-radius: 0px !important;
            margin: 0 !important;
          }
          
          .school-bar-calendar-container .rdp-day_range_start {
            border-top-left-radius: 6px !important;
            border-bottom-left-radius: 6px !important;
          }
          
          .school-bar-calendar-container .rdp-day_range_end {
            border-top-right-radius: 6px !important;
            border-bottom-right-radius: 6px !important;
          }
          
          .school-bar-calendar-container .rdp-day_range_middle {
            border-radius: 0px !important;
          }
          
          .school-bar-calendar-container .rdp-cell {
            padding: 0 !important;
          }
          
          .school-bar-calendar-container .rdp-day {
            width: 100% !important;
            height: 36px !important;
            margin: 0 !important;
          }
        `}
      </style>
      
      <BaseCalendar
        mode="range"
        selected={selectedRange}
        onSelect={onRangeSelect}
        className={cn("rounded-md border w-full", className)}
        modifiers={allModifiers}
        modifiersStyles={allStyles}
        disabled={{ before: new Date() }}
      />
      
      {/* Compact legend within calendar area */}
      <div className="flex items-center justify-center gap-4 mt-2 text-xs text-muted-foreground">
        <div className="flex items-center gap-1">
          <div 
            className="w-3 h-3 border border-red-300" 
            style={{ backgroundColor: '#fef2f2' }}
          />
          <span>Unavailable</span>
        </div>
        {selectedRange?.from && selectedRange?.to && (
          <div className="flex items-center gap-1 text-blue-600">
            <div 
              className="w-3 h-3 border border-blue-300" 
              style={{ backgroundColor: '#dbeafe' }}
            />
            <span>New: {format(selectedRange.from, 'MMM d')} - {format(selectedRange.to, 'MMM d')}</span>
          </div>
        )}
      </div>
    </div>
  );
}