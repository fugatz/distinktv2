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
import PhotographerLayout from "@/components/photographer/layout";

// Types
interface UnavailableDate {
  id: number;
  startDate: string;
  endDate: string;
  reason?: string;
  photographerId: number;
}

interface NewUnavailableDate {
  startDate: string;
  endDate: string;
  reason?: string;
}

interface PhotographerProfile {
  id: number;
  userId: number;
  bio: string;
  name: string;
  email: string;
  location: string;
  website?: string;
  specialty: string[];
  experienceLevel: string;
  dayRate: number;
}

// Custom hooks
function usePhotographerData(photographerId: number) {
  // Get photographer profile with user data
  const { data: photographerProfile, isLoading: isLoadingProfile, error: profileError } = useQuery({
    queryKey: [`/api/photographers/${photographerId}`],
    enabled: !!photographerId,
  });

  // Get unavailable dates
  const { data: unavailableDates = [], isLoading: isLoadingDates, error: datesError } = useQuery({
    queryKey: [`/api/photographers/${photographerId}/unavailable-dates`],
    enabled: !!photographerId,
  });

  return {
    photographer: photographerProfile as PhotographerProfile | undefined,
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
interface PhotographerHeaderProps {
  photographer: PhotographerProfile;
  isOwnProfile: boolean;
}

const PhotographerHeader = ({ photographer, isOwnProfile }: PhotographerHeaderProps) => (
  <Card className="mb-6">
    <CardHeader>
      <div className="flex items-center space-x-4">
        <div className="h-16 w-16 rounded-full bg-gradient-to-br from-green-400 to-blue-500 flex items-center justify-center">
          <span className="text-2xl font-bold text-white">
            {photographer.name?.charAt(0)?.toUpperCase() || "P"}
          </span>
        </div>
        <div className="flex-1">
          <CardTitle className="text-2xl">{photographer.name}</CardTitle>
          <p className="text-muted-foreground">{photographer.location}</p>
          <div className="flex flex-wrap gap-2 mt-2">
            {photographer.specialty?.map((spec, index) => (
              <Badge key={index} variant="secondary">
                {spec}
              </Badge>
            ))}
          </div>
        </div>
      </div>
    </CardHeader>
  </Card>
);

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
export default function PhotographerAvailability() {
  const { toast } = useToast();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  // Get photographer ID from current user
  const { data: photographerProfile } = useQuery({
    queryKey: [`/api/photographers/user/${user?.id}`],
    enabled: !!user && user.role === "photographer",
  });

  const photographerId = (photographerProfile as any)?.profile?.photographer_profiles?.id;

  // State management
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [selectedDateRange, setSelectedDateRange] = useState<DateRange | undefined>();
  const [selectedUnavailableDate, setSelectedUnavailableDate] = useState<UnavailableDate | null>(null);
  const [reason, setReason] = useState("");

  // Data fetching
  const { photographer, unavailableDates, isLoading, error } = usePhotographerData(photographerId);

  // Computed values
  const currentAndFutureUnavailableDates = useMemo(() => {
    const today = startOfDay(new Date());
    return unavailableDates.filter((date: UnavailableDate) => {
      const endDate = parseISO(date.endDate);
      return isAfter(endDate, today) || isSameDay(endDate, today);
    });
  }, [unavailableDates]);

  const unavailableDateObjects = useMemo(() => {
    return unavailableDates.flatMap((date) => {
      const start = new Date(date.startDate);
      const end = new Date(date.endDate);
      const datesBetween = [];
      let currentDate = new Date(start);

      while (currentDate <= end) {
        datesBetween.push(new Date(currentDate));
        currentDate.setDate(currentDate.getDate() + 1);
      }

      return datesBetween;
    });
  }, [unavailableDates]);

  const isOwnProfile = useMemo(() => {
    return user && photographer && user.id === photographer.userId;
  }, [user, photographer]);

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

  // Mutations
  const addUnavailableDateMutation = useMutation({
    mutationFn: (data: NewUnavailableDate) => {
      return apiRequest<UnavailableDate>(
        "POST",
        `/api/photographers/${photographerId}/unavailable-dates`,
        data,
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: [`/api/photographers/${photographerId}/unavailable-dates`],
      });
      toast({
        title: "Success",
        description: "Unavailable date range added successfully",
      });
      setIsAddDialogOpen(false);
      resetForm();
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: getErrorMessage(error, ERROR_MESSAGES.GENERIC_ADD),
        variant: "destructive",
      });
    },
  });

  const deleteUnavailableDateMutation = useMutation({
    mutationFn: (id: number) => {
      return apiRequest<void>(
        "DELETE",
        `/api/photographers/${photographerId}/unavailable-dates/${id}`,
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: [`/api/photographers/${photographerId}/unavailable-dates`],
      });
      toast({
        title: "Success",
        description: "Unavailable date range deleted successfully",
      });
      setSelectedUnavailableDate(null);
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: getErrorMessage(error, ERROR_MESSAGES.GENERIC_DELETE),
        variant: "destructive",
      });
    },
  });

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
      <PhotographerLayout>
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
      </PhotographerLayout>
    );
  }

  if (error) {
    return (
      <PhotographerLayout>
        <div className="text-center py-12">
          <p className="text-red-600">Error loading availability data</p>
        </div>
      </PhotographerLayout>
    );
  }

  if (!photographerId) {
    return (
      <PhotographerLayout>
        <div className="text-center py-12">
          <p className="text-muted-foreground">Photographer profile not found</p>
        </div>
      </PhotographerLayout>
    );
  }

  return (
    <PhotographerLayout>
      {photographer && (
        <PhotographerHeader
          photographer={photographer}
          isOwnProfile={isOwnProfile}
        />
      )}

      <div className="container mx-auto">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h2 className="text-2xl font-bold">Manage Availability</h2>
            <p className="text-muted-foreground mt-1">
              Mark dates when you're not available for photography projects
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
                    Select dates when you won't be available for photography work
                  </DialogDescription>
                </DialogHeader>

                <div className="space-y-6">
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div>
                      <Label className="text-base font-medium">Select Date Range</Label>
                      <Calendar
                        mode="range"
                        selected={selectedDateRange}
                        onSelect={setSelectedDateRange}
                        disabled={(date) => date < new Date()}
                        modifiers={{
                          unavailable: unavailableDateObjects,
                        }}
                        modifiersStyles={{
                          unavailable: {
                            backgroundColor: "#fee2e2",
                            color: "#991b1b",
                            fontWeight: "600",
                          },
                        }}
                        className="rounded-md border"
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
              <Calendar
                mode="multiple"
                selected={unavailableDateObjects}
                modifiers={{
                  unavailable: unavailableDateObjects,
                }}
                modifiersStyles={{
                  unavailable: {
                    backgroundColor: "#fee2e2",
                    color: "#991b1b",
                    fontWeight: "600",
                  },
                }}
                className="rounded-md border w-full"
              />
              <p className="text-sm text-muted-foreground mt-4">
                Red dates are marked as unavailable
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
                      className="flex items-center justify-between p-3 border rounded-lg"
                    >
                      <div className="flex-1">
                        <p className="font-medium">
                          {format(parseISO(date.startDate), DATE_FORMAT)}
                          {date.startDate !== date.endDate &&
                            ` - ${format(parseISO(date.endDate), DATE_FORMAT)}`}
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
    </PhotographerLayout>
  );
}