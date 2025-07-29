import React, { useState, useMemo, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { SchoolBarCalendar } from "@/components/ui/school-bar-calendar";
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
import CreatorLayout from "@/components/creator/layout";

// Types
interface UnavailableDate {
  id: number;
  startDate: string;
  endDate: string;
  reason?: string;
  creatorId: number;
}

interface NewUnavailableDate {
  startDate: string;
  endDate: string;
  reason?: string;
}

interface CreatorProfile {
  id: number;
  userId: number;
  bio: string;
  name: string;
  email: string;
  location: string;
  website?: string;
  specialty: string;
  experienceLevel: string;
  availableForWork: boolean;
}

// Custom hooks
function useCreatorData(creatorId: number) {
  // Get creator profile with user data
  const { data: creatorProfile, isLoading: isLoadingProfile, error: profileError } = useQuery({
    queryKey: [`/api/creators/${creatorId}`],
    enabled: !!creatorId,
  });

  // Get unavailable dates
  const { data: unavailableDates = [], isLoading: isLoadingDates, error: datesError } = useQuery({
    queryKey: [`/api/creators/${creatorId}/unavailable-dates`],
    enabled: !!creatorId,
  });

  return {
    creator: creatorProfile as CreatorProfile | undefined,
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
interface CreatorHeaderProps {
  creator: CreatorProfile;
  isOwnProfile: boolean;
}

function CreatorHeader({ creator, isOwnProfile }: CreatorHeaderProps) {
  return (
    <Card className="mb-6">
      <CardContent className="p-6">
        <div className="flex items-center space-x-4">
          <div className="h-16 w-16 bg-blue-100 rounded-full flex items-center justify-center">
            <Edit className="h-8 w-8 text-blue-600" />
          </div>
          <div className="flex-1">
            <h1 className="text-2xl font-bold">{creator.name}</h1>
            <p className="text-muted-foreground">{creator.location}</p>
            <div className="flex items-center gap-2 mt-2">
              <Badge variant={creator.availableForWork ? "default" : "secondary"}>
                {creator.availableForWork ? "Available for Work" : "Not Available"}
              </Badge>
              <Badge variant="outline">{creator.specialty}</Badge>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

interface EmptyStateProps {
  onAddDates: () => void;
}

const EmptyState = ({ onAddDates }: EmptyStateProps) => (
  <div className="text-center py-12">
    <CalendarClock className="mx-auto h-12 w-12 text-muted-foreground/70" />
    <h3 className="mt-4 text-lg font-medium">No unavailable dates</h3>
    <p className="mt-2 text-sm text-muted-foreground text-center mx-auto max-w-md">
      You haven't marked any dates as unavailable yet. By default, you are
      considered available for all dates unless specifically marked as
      unavailable.
    </p>
    <Button onClick={onAddDates} className="mt-4 gap-2" variant="outline">
      <Plus className="h-4 w-4" />
      Add Your First Unavailable Dates
    </Button>
  </div>
);

// Main component
export default function CreatorAvailability() {
  const { toast } = useToast();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  // Get creator ID from current user
  const { data: creatorProfile } = useQuery({
    queryKey: [`/api/creators/user/${user?.id}`],
    enabled: !!user && user.role === "creator",
  });

  const creatorId = (creatorProfile as any)?.profile?.creator_profiles?.id;

  // State management
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [selectedDateRange, setSelectedDateRange] = useState<DateRange | undefined>();
  const [selectedUnavailableDate, setSelectedUnavailableDate] = useState<UnavailableDate | null>(null);
  const [reason, setReason] = useState("");

  // Data fetching
  const { creator, unavailableDates, isLoading, error } = useCreatorData(creatorId);

  // Computed values
  const currentAndFutureUnavailableDates = useMemo(() => {
    const today = startOfDay(new Date());
    return unavailableDates.filter((date: UnavailableDate) => {
      const endDate = parseISO(date.endDate);
      return isAfter(endDate, today) || isSameDay(endDate, today);
    });
  }, [unavailableDates]);

  const isOwnProfile = useMemo(() => {
    return user && creator && user.id === creator.userId;
  }, [user, creator]);

  // Mutations
  const addUnavailableDateMutation = useMutation({
    mutationFn: async (data: NewUnavailableDate) => {
      return apiRequest("POST", `/api/creators/${creatorId}/unavailable-dates`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/creators/${creatorId}/unavailable-dates`] });
      setIsAddDialogOpen(false);
      setSelectedDateRange(undefined);
      setReason("");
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

  const deleteUnavailableDateMutation = useMutation({
    mutationFn: async (dateId: number) => {
      return apiRequest("DELETE", `/api/creators/${creatorId}/unavailable-dates/${dateId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/creators/${creatorId}/unavailable-dates`] });
      setSelectedUnavailableDate(null);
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

  // Event handlers
  const resetForm = useCallback(() => {
    setSelectedDateRange(undefined);
    setReason("");
  }, []);

  const handleDialogOpenChange = useCallback(
    (open: boolean) => {
      setIsAddDialogOpen(open);
      if (open) {
        resetForm();
      }
    },
    [resetForm],
  );

  const handleSubmit = useCallback(() => {
    if (!selectedDateRange?.from || !selectedDateRange?.to) {
      toast({
        title: "Error",
        description: ERROR_MESSAGES.MISSING_DATES,
        variant: "destructive",
      });
      return;
    }

    if (selectedDateRange.from > selectedDateRange.to) {
      toast({
        title: "Error",
        description: ERROR_MESSAGES.INVALID_RANGE,
        variant: "destructive",
      });
      return;
    }

    // Check for overlaps
    if (checkDateRangeOverlap(selectedDateRange, unavailableDates)) {
      toast({
        title: "Error",
        description: ERROR_MESSAGES.OVERLAP,
        variant: "destructive",
      });
      return;
    }

    const startDate = selectedDateRange.from;
    const endDate = selectedDateRange.to;

    addUnavailableDateMutation.mutate({
      startDate: startDate.toISOString().split("T")[0],
      endDate: endDate.toISOString().split("T")[0],
      reason: reason.trim() || undefined,
    });
  }, [selectedDateRange, unavailableDates, reason, toast, addUnavailableDateMutation]);

  const handleDeleteUnavailableDate = useCallback((date: UnavailableDate) => {
    setSelectedUnavailableDate(date);
  }, []);

  const confirmDelete = useCallback(() => {
    if (selectedUnavailableDate) {
      deleteUnavailableDateMutation.mutate(selectedUnavailableDate.id);
    }
  }, [selectedUnavailableDate, deleteUnavailableDateMutation]);

  // Render loading state
  if (isLoading) {
    return (
      <CreatorLayout>
        <div className="animate-pulse space-y-6">
          <div className="bg-white shadow rounded-lg p-6">
            <div className="flex items-center space-x-4">
              <div className="h-16 w-16 bg-gray-200 rounded-full"></div>
              <div className="space-y-2">
                <div className="h-6 bg-gray-200 rounded w-48"></div>
                <div className="h-4 bg-gray-200 rounded w-32"></div>
              </div>
            </div>
          </div>
          <div className="bg-white shadow rounded-lg p-6 h-96"></div>
        </div>
      </CreatorLayout>
    );
  }

  if (error) {
    return (
      <CreatorLayout>
        <div className="text-center py-12">
          <p className="text-red-600">Error loading availability data</p>
        </div>
      </CreatorLayout>
    );
  }

  if (!creatorId) {
    return (
      <CreatorLayout>
        <div className="text-center py-12">
          <p className="text-muted-foreground">Creator profile not found</p>
        </div>
      </CreatorLayout>
    );
  }

  return (
    <CreatorLayout>
      {creator && (
        <CreatorHeader
          creator={creator}
          isOwnProfile={isOwnProfile}
        />
      )}

      <div className="container mx-auto">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h2 className="text-2xl font-bold">Manage Availability</h2>
            <p className="text-muted-foreground mt-1">
              Mark dates when you're not available for content creation projects
            </p>
          </div>

          {isOwnProfile && (
            <Dialog open={isAddDialogOpen} onOpenChange={handleDialogOpenChange}>
              <DialogTrigger asChild>
                <Button className="gap-2">
                  <CalendarClock size={16} />
                  Add Unavailable Dates
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle>Add Unavailable Date Range</DialogTitle>
                  <DialogDescription>
                    Select dates when you won't be available for content creation work
                  </DialogDescription>
                </DialogHeader>

                <div className="space-y-6">
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div>
                      <Label className="text-base font-medium">Select Date Range</Label>
                      <SchoolBarCalendar
                        unavailableDates={unavailableDates}
                        selectedRange={selectedDateRange}
                        onRangeSelect={setSelectedDateRange}
                        className="w-full"
                      />
                    </div>

                    <div className="space-y-4">
                      <div>
                        <Label htmlFor="reason">Reason (Optional)</Label>
                        <Textarea
                          id="reason"
                          placeholder="e.g., Personal vacation, family commitment..."
                          value={reason}
                          onChange={(e) => setReason(e.target.value)}
                          maxLength={MAX_REASON_LENGTH}
                          className="mt-2"
                        />
                        <p className="text-sm text-muted-foreground mt-1">
                          {reason.length}/{MAX_REASON_LENGTH} characters
                        </p>
                      </div>

                      {selectedDateRange?.from && selectedDateRange?.to && (
                        <div className="p-4 bg-blue-50 rounded-lg">
                          <h4 className="font-medium text-blue-900 mb-2">
                            Selected Date Range
                          </h4>
                          <p className="text-blue-800">
                            {format(selectedDateRange.from, DATE_FORMAT)} -{" "}
                            {format(selectedDateRange.to, DATE_FORMAT)}
                          </p>
                          {reason && (
                            <p className="text-sm text-blue-700 mt-1">
                              Reason: {reason}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex justify-end space-x-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setIsAddDialogOpen(false)}
                    >
                      Cancel
                    </Button>
                    <Button
                      type="button"
                      onClick={handleSubmit}
                      disabled={
                        !selectedDateRange?.from ||
                        !selectedDateRange?.to ||
                        addUnavailableDateMutation.isPending
                      }
                    >
                      {addUnavailableDateMutation.isPending ? "Adding..." : "Add Dates"}
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Calendar View */}
          <Card>
            <CardHeader>
              <CardTitle>Calendar View</CardTitle>
            </CardHeader>
            <CardContent>
              <SchoolBarCalendar
                unavailableDates={unavailableDates}
                selectedRange={undefined}
                onRangeSelect={() => {}}
                className="w-full"
              />
              <p className="text-sm text-muted-foreground mt-4">
                Colored bars show unavailable periods
              </p>
            </CardContent>
          </Card>

          {/* Unavailable Dates List */}
          <Card>
            <CardHeader>
              <CardTitle>Unavailable Dates</CardTitle>
            </CardHeader>
            <CardContent>
              {currentAndFutureUnavailableDates.length === 0 ? (
                <EmptyState onAddDates={() => setIsAddDialogOpen(true)} />
              ) : (
                <div className="space-y-3">
                  {currentAndFutureUnavailableDates.map((date) => (
                    <div
                      key={date.id}
                      className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                    >
                      <div className="flex-1">
                        <p className="font-medium">
                          {format(parseISO(date.startDate), DATE_FORMAT)} -{" "}
                          {format(parseISO(date.endDate), DATE_FORMAT)}
                        </p>
                        {date.reason && (
                          <p className="text-sm text-muted-foreground">
                            {date.reason}
                          </p>
                        )}
                      </div>
                      {isOwnProfile && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDeleteUnavailableDate(date)}
                          className="text-red-600 hover:text-red-700"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Delete Confirmation Dialog */}
        <AlertDialog
          open={!!selectedUnavailableDate}
          onOpenChange={() => setSelectedUnavailableDate(null)}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete Unavailable Date Range</AlertDialogTitle>
              <AlertDialogDescription>
                Are you sure you want to delete this unavailable date range? This
                action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={confirmDelete}
                disabled={deleteUnavailableDateMutation.isPending}
              >
                {deleteUnavailableDateMutation.isPending ? "Deleting..." : "Delete"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </CreatorLayout>
  );
}