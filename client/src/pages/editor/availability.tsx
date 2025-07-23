import React, { useState, useMemo, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Calendar } from "@/components/ui/calendar";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { CalendarClock, Plus, Trash2, Edit } from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useAuth } from "@/lib/auth";
import { format, parseISO, startOfDay, isAfter, isSameDay } from "date-fns";
import { DateRange } from "react-day-picker";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import EditorLayout from "@/components/editor/layout";

// Types
interface UnavailableDate {
  id: number;
  startDate: string;
  endDate: string;
  reason?: string;
  editorId: number;
}

interface NewUnavailableDate {
  startDate: string;
  endDate: string;
  reason?: string;
}

interface EditorProfile {
  id: number;
  userId: number;
  bio: string;
  name: string;
  email: string;
  location: string;
  website?: string;
  specialties: string[];
  experienceLevel: string;
}

// Custom hooks
function useEditorData(editorId: number) {
  // Get editor profile with user data
  const { data: editorProfile, isLoading: isLoadingProfile, error: profileError } = useQuery({
    queryKey: [`/api/editors/${editorId}`],
    enabled: !!editorId,
  });

  // Get unavailable dates
  const { data: unavailableDates = [], isLoading: isLoadingDates, error: datesError } = useQuery({
    queryKey: [`/api/editors/${editorId}/unavailable-dates`],
    enabled: !!editorId,
  });

  return {
    editor: editorProfile as EditorProfile | undefined,
    unavailableDates: unavailableDates as UnavailableDate[],
    isLoading: isLoadingProfile || isLoadingDates,
    error: profileError || datesError,
  };
}

// Constants
const DATE_FORMAT = "MMM d, yyyy";
const MAX_REASON_LENGTH = 500;

const ERROR_MESSAGES = {
  OVERLAP: "This date range overlaps with dates you've already marked as unavailable. Please select a different date range.",
  INVALID_RANGE: "Start date cannot be after end date",
  MISSING_DATES: "Please select both start and end dates",
  GENERIC_ADD: "Failed to add unavailable date range",
  GENERIC_DELETE: "Failed to delete unavailable date range",
} as const;

// Helper functions
function getErrorMessage(error: Error, fallback: string): string {
  if (error.message.includes("overlap")) {
    return ERROR_MESSAGES.OVERLAP;
  }
  return error.message || fallback;
}

function checkDateRangeOverlap(
  newRange: DateRange,
  existingDates: UnavailableDate[]
): boolean {
  if (!newRange.from || !newRange.to) return false;

  const newStart = startOfDay(newRange.from);
  const newEnd = startOfDay(newRange.to);

  return existingDates.some((existingDate) => {
    const existingStart = startOfDay(parseISO(existingDate.startDate));
    const existingEnd = startOfDay(parseISO(existingDate.endDate));

    // Check if ranges overlap
    return newStart <= existingEnd && newEnd >= existingStart;
  });
}

// Components
interface EditorHeaderProps {
  editor: EditorProfile;
  totalUnavailableDays: number;
}

function EditorHeader({ editor, totalUnavailableDays }: EditorHeaderProps) {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Availability Calendar</h1>
        <p className="text-muted-foreground">
          Manage your unavailable dates to help clients plan their projects effectively
        </p>
      </div>
      
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Editor Profile</CardTitle>
            <Edit className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{editor.name}</div>
            <p className="text-xs text-muted-foreground">{editor.location}</p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Specialties</CardTitle>
            <CalendarClock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{editor.specialties?.length || 0}</div>
            <p className="text-xs text-muted-foreground">editing specialties</p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Unavailable Days</CardTitle>
            <CalendarClock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalUnavailableDays}</div>
            <p className="text-xs text-muted-foreground">days marked unavailable</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

interface UnavailableDateCardProps {
  unavailableDate: UnavailableDate;
  onDelete: (id: number) => void;
}

function UnavailableDateCard({ unavailableDate, onDelete }: UnavailableDateCardProps) {
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  
  const startDate = parseISO(unavailableDate.startDate);
  const endDate = parseISO(unavailableDate.endDate);
  const isMultiDay = !isSameDay(startDate, endDate);
  const isPast = isAfter(new Date(), endDate);

  const handleDelete = useCallback(() => {
    onDelete(unavailableDate.id);
    setShowDeleteDialog(false);
  }, [unavailableDate.id, onDelete]);

  return (
    <>
      <Card className={`transition-all duration-200 hover:shadow-md ${isPast ? 'opacity-75' : ''}`}>
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-2">
                <Badge variant={isPast ? "secondary" : "default"}>
                  {isPast ? "Past" : "Upcoming"}
                </Badge>
                {isMultiDay && (
                  <Badge variant="outline">
                    {Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)) + 1} days
                  </Badge>
                )}
              </div>
              
              <div className="space-y-1">
                <p className="font-medium">
                  {isMultiDay 
                    ? `${format(startDate, DATE_FORMAT)} - ${format(endDate, DATE_FORMAT)}`
                    : format(startDate, DATE_FORMAT)
                  }
                </p>
                {unavailableDate.reason && (
                  <p className="text-sm text-muted-foreground">{unavailableDate.reason}</p>
                )}
              </div>
            </div>
            
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowDeleteDialog(true)}
              className="text-destructive hover:text-destructive hover:bg-destructive/10"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </CardContent>
      </Card>

      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Unavailable Date</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this unavailable date range? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleDelete}
              className="bg-destructive hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

interface AddUnavailableDateDialogProps {
  editorId: number;
  existingDates: UnavailableDate[];
  onSuccess: () => void;
}

function AddUnavailableDateDialog({ editorId, existingDates, onSuccess }: AddUnavailableDateDialogProps) {
  const [open, setOpen] = useState(false);
  const [selectedRange, setSelectedRange] = useState<DateRange | undefined>();
  const [reason, setReason] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const addUnavailableDateMutation = useMutation({
    mutationFn: async (data: NewUnavailableDate) => {
      return apiRequest('POST', `/api/editors/${editorId}/unavailable-dates`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/editors/${editorId}/unavailable-dates`] });
      onSuccess();
      handleClose();
      toast({
        title: "Success",
        description: "Unavailable date range added successfully",
      });
    },
    onError: (error: Error) => {
      const errorMessage = getErrorMessage(error, ERROR_MESSAGES.GENERIC_ADD);
      toast({
        variant: "destructive",
        title: "Error",
        description: errorMessage,
      });
    },
  });

  const handleClose = useCallback(() => {
    setOpen(false);
    setSelectedRange(undefined);
    setReason("");
    setValidationError(null);
  }, []);

  const handleSubmit = useCallback(() => {
    setValidationError(null);

    // Validation
    if (!selectedRange?.from || !selectedRange?.to) {
      setValidationError(ERROR_MESSAGES.MISSING_DATES);
      return;
    }

    if (isAfter(selectedRange.from, selectedRange.to)) {
      setValidationError(ERROR_MESSAGES.INVALID_RANGE);
      return;
    }

    // Check for overlaps
    if (checkDateRangeOverlap(selectedRange, existingDates)) {
      setValidationError(ERROR_MESSAGES.OVERLAP);
      return;
    }

    const data: NewUnavailableDate = {
      startDate: selectedRange.from.toISOString().split('T')[0],
      endDate: selectedRange.to.toISOString().split('T')[0],
      reason: reason.trim() || undefined,
    };

    addUnavailableDateMutation.mutate(data);
  }, [selectedRange, reason, existingDates, addUnavailableDateMutation]);

  const disabledDates = useMemo(() => {
    const disabled: Date[] = [];
    existingDates.forEach((date) => {
      const start = parseISO(date.startDate);
      const end = parseISO(date.endDate);
      const current = new Date(start);
      
      while (current <= end) {
        disabled.push(new Date(current));
        current.setDate(current.getDate() + 1);
      }
    });
    return disabled;
  }, [existingDates]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="gap-2">
          <Plus className="h-4 w-4" />
          Add Unavailable Dates
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Add Unavailable Dates</DialogTitle>
          <DialogDescription>
            Select the date range when you'll be unavailable for editing projects
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Select Date Range</Label>
            <Calendar
              mode="range"
              selected={selectedRange}
              onSelect={setSelectedRange}
              disabled={(date) => {
                // Disable past dates and already unavailable dates
                const today = startOfDay(new Date());
                if (date < today) return true;
                return disabledDates.some(disabledDate => 
                  isSameDay(date, disabledDate)
                );
              }}
              numberOfMonths={1}
              className="rounded-md border"
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="reason">Reason (Optional)</Label>
            <Textarea
              id="reason"
              placeholder="e.g., On vacation, Working on another project..."
              value={reason}
              onChange={(e) => setReason(e.target.value.slice(0, MAX_REASON_LENGTH))}
              maxLength={MAX_REASON_LENGTH}
              rows={3}
            />
            <p className="text-xs text-muted-foreground">
              {reason.length}/{MAX_REASON_LENGTH} characters
            </p>
          </div>
          
          {validationError && (
            <div className="text-sm text-destructive bg-destructive/10 p-3 rounded-md">
              {validationError}
            </div>
          )}
          
          <div className="flex gap-2 pt-4">
            <Button 
              variant="outline" 
              onClick={handleClose}
              className="flex-1"
            >
              Cancel
            </Button>
            <Button 
              onClick={handleSubmit}
              disabled={addUnavailableDateMutation.isPending}
              className="flex-1"
            >
              {addUnavailableDateMutation.isPending ? "Adding..." : "Add Dates"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default function EditorAvailabilityPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Get editor profile data first
  const { data: editorData } = useQuery({
    queryKey: [`/api/editors/user/${user?.id}`],
    enabled: !!user?.id && user.role === "editor",
  });

  const editorId = (editorData as any)?.id;
  
  // Get editor data and unavailable dates
  const { editor, unavailableDates, isLoading, error } = useEditorData(editorId);

  const deleteUnavailableDateMutation = useMutation({
    mutationFn: async (dateId: number) => {
      return apiRequest('DELETE', `/api/editors/${editorId}/unavailable-dates/${dateId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/editors/${editorId}/unavailable-dates`] });
      toast({
        title: "Success",
        description: "Unavailable date range deleted successfully",
      });
    },
    onError: (error: Error) => {
      const errorMessage = getErrorMessage(error, ERROR_MESSAGES.GENERIC_DELETE);
      toast({
        variant: "destructive",
        title: "Error",
        description: errorMessage,
      });
    },
  });

  const handleDeleteUnavailableDate = useCallback((dateId: number) => {
    deleteUnavailableDateMutation.mutate(dateId);
  }, [deleteUnavailableDateMutation]);

  const totalUnavailableDays = useMemo(() => {
    return unavailableDates.reduce((total, date) => {
      const start = parseISO(date.startDate);
      const end = parseISO(date.endDate);
      const days = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;
      return total + days;
    }, 0);
  }, [unavailableDates]);

  const sortedDates = useMemo(() => {
    return [...unavailableDates].sort((a, b) => 
      new Date(a.startDate).getTime() - new Date(b.startDate).getTime()
    );
  }, [unavailableDates]);

  if (isLoading) {
    return (
      <EditorLayout>
        <div className="space-y-6">
          <div className="space-y-4">
            <div className="h-8 bg-muted rounded w-1/3" />
            <div className="h-4 bg-muted rounded w-2/3" />
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-24 bg-muted rounded" />
            ))}
          </div>
          <div className="h-64 bg-muted rounded" />
        </div>
      </EditorLayout>
    );
  }

  if (error || !editor) {
    return (
      <EditorLayout>
        <div className="space-y-6">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Availability Calendar</h1>
            <p className="text-muted-foreground">Manage your unavailable dates</p>
          </div>
          <Card>
            <CardContent className="text-center py-12">
              <p className="text-muted-foreground">
                {error ? "Failed to load editor data" : "Editor profile not found"}
              </p>
            </CardContent>
          </Card>
        </div>
      </EditorLayout>
    );
  }

  return (
    <EditorLayout>
      <div className="space-y-6">
        <EditorHeader editor={editor} totalUnavailableDays={totalUnavailableDays} />
        
        <div className="flex justify-between items-center">
          <h2 className="text-xl font-semibold">Unavailable Dates</h2>
          <AddUnavailableDateDialog
            editorId={editorId}
            existingDates={unavailableDates}
            onSuccess={() => {}}
          />
        </div>
        
        {sortedDates.length === 0 ? (
          <Card>
            <CardContent className="text-center py-12">
              <CalendarClock className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">No unavailable dates set</h3>
              <p className="text-muted-foreground mb-4">
                You haven't marked any dates as unavailable yet. Add your vacation days, 
                booked projects, or other commitments to help clients plan accordingly.
              </p>
              <AddUnavailableDateDialog
                editorId={editorId}
                existingDates={unavailableDates}
                onSuccess={() => {}}
              />
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4">
            {sortedDates.map((unavailableDate) => (
              <UnavailableDateCard
                key={unavailableDate.id}
                unavailableDate={unavailableDate}
                onDelete={handleDeleteUnavailableDate}
              />
            ))}
          </div>
        )}
      </div>
    </EditorLayout>
  );
}