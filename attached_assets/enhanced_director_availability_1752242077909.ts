import { useEffect, useState, useMemo, useCallback } from "react";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { format, parseISO, isAfter, startOfDay, endOfDay, isSameDay } from "date-fns";
import { type DateRange } from "react-day-picker";
import { Calendar } from "@/components/ui/calendar";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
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
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  CalendarClock,
  Trash2,
  Calendar as CalendarIcon,
  AlertTriangle,
  X,
  Loader2,
  MapPin,
  ArrowLeft,
  Edit,
  Link as LinkIcon,
  Award,
  Plus,
  CheckCircle,
  Info,
} from "lucide-react";
import { getQueryFn, apiRequest } from "@/lib/queryClient";
import DirectorLayout from "@/components/director/layout";
import { useParams, useLocation, Link } from "wouter";
import { useAuth } from "@/lib/auth";
import { ROUTES } from "@/lib/constants";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { getInitials } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

// Constants
const DATE_FORMAT = "MMM d, yyyy";
const MAX_REASON_LENGTH = 500;
const CALENDAR_MODIFIERS = {
  unavailable: "unavailable",
  selected: "selected",
} as const;

const CALENDAR_STYLES = {
  unavailable: {
    backgroundColor: "rgba(239, 68, 68, 0.15)",
    color: "#ef4444",
    fontWeight: "bold",
    textDecoration: "line-through",
    opacity: 0.8,
  },
  selected: {
    backgroundColor: "rgba(59, 130, 246, 0.15)",
    color: "#3b82f6",
    fontWeight: "bold",
  },
} as const;

const ERROR_MESSAGES = {
  OVERLAP:
    "This date range overlaps with dates you've already marked as unavailable. Please select a different date range.",
  INVALID_RANGE: "Start date cannot be after end date",
  MISSING_DATES: "Please select both start and end dates",
  PAST_DATES: "Cannot select dates in the past",
  GENERIC_ADD: "Failed to add unavailable date range",
  GENERIC_UPDATE: "Failed to update unavailable date range",
  GENERIC_DELETE: "Failed to delete unavailable date range",
} as const;

// Enhanced interfaces
interface UnavailableDate {
  id: number;
  directorId: number;
  startDate: string;
  endDate: string;
  reason: string | null;
  createdAt: string;
  updatedAt: string;
}

interface NewUnavailableDate {
  startDate: string;
  endDate: string;
  reason?: string;
}

interface DirectorProfile {
  id: number;
  userId: number;
  name: string;
  location: string;
  profileImageUrl?: string;
  bio?: string;
  website?: string;
  availableForWork?: boolean;
  experienceLevel?: string;
}

interface DateRangeValidationResult {
  isValid: boolean;
  error?: string;
}

// Custom hooks for better organization
const useDirectorData = (directorId: number) => {
  const {
    data: director,
    isLoading: isLoadingDirector,
    error: directorError,
  } = useQuery<DirectorProfile>({
    queryKey: [`/api/directors/${directorId}`],
    enabled: !!directorId,
    staleTime: 5 * 60 * 1000, // 5 minutes
    retry: 2,
  });

  const {
    data: unavailableDates = [],
    isLoading: isLoadingDates,
    error: datesError,
  } = useQuery<UnavailableDate[]>({
    queryKey: [`/api/directors/${directorId}/unavailable-dates`],
    enabled: !!directorId,
    staleTime: 2 * 60 * 1000, // 2 minutes
    retry: 2,
  });

  return {
    director,
    unavailableDates,
    isLoading: isLoadingDirector || isLoadingDates,
    error: directorError || datesError,
  };
};

// Enhanced utility functions
const formatDateString = (dateString: string): string => {
  try {
    return format(parseISO(dateString), DATE_FORMAT);
  } catch {
    return dateString;
  }
};

const formatDateRange = (startDate: string, endDate: string): string => {
  const start = formatDateString(startDate);
  const end = formatDateString(endDate);
  
  if (start === end) {
    return start;
  }
  
  return `${start} - ${end}`;
};

const validateDateRange = (
  dateRange: DateRange | undefined,
  existingDates: UnavailableDate[],
): DateRangeValidationResult => {
  if (!dateRange?.from || !dateRange?.to) {
    return { isValid: false, error: ERROR_MESSAGES.MISSING_DATES };
  }

  const { from: startDate, to: endDate } = dateRange;
  const today = startOfDay(new Date());

  // Check if dates are in the past
  if (startDate < today) {
    return { isValid: false, error: ERROR_MESSAGES.PAST_DATES };
  }

  if (startDate > endDate) {
    return { isValid: false, error: ERROR_MESSAGES.INVALID_RANGE };
  }

  // Enhanced overlap detection
  const hasOverlap = existingDates.some((date) => {
    const existingStart = startOfDay(new Date(date.startDate));
    const existingEnd = endOfDay(new Date(date.endDate));

    return (
      (startDate <= existingEnd && startDate >= existingStart) ||
      (endDate <= existingEnd && endDate >= existingStart) ||
      (startDate <= existingStart && endDate >= existingEnd)
    );
  });

  if (hasOverlap) {
    return { isValid: false, error: ERROR_MESSAGES.OVERLAP };
  }

  return { isValid: true };
};

const getErrorMessage = (error: Error, defaultMessage: string): string => {
  if (error.message.includes("overlaps")) {
    return ERROR_MESSAGES.OVERLAP;
  }
  if (error.message.includes("past")) {
    return ERROR_MESSAGES.PAST_DATES;
  }
  return `${defaultMessage}: ${error.message}`;
};

const getDaysBetween = (startDate: Date, endDate: Date): number => {
  const timeDiff = endDate.getTime() - startDate.getTime();
  return Math.ceil(timeDiff / (1000 * 3600 * 24)) + 1;
};

// Enhanced sub-components
interface DirectorHeaderProps {
  director: DirectorProfile;
  isOwnProfile: boolean;
  user: any;
  onEditProfile: () => void;
  onViewProfile: () => void;
  onContact: () => void;
}

const DirectorHeader = ({
  director,
  isOwnProfile,
  user,
  onEditProfile,
  onViewProfile,
  onContact,
}: DirectorHeaderProps) => (
  <div className="bg-white shadow overflow-hidden sm:rounded-lg mb-6">
    <div className="px-4 py-5 sm:px-6 flex flex-col md:flex-row md:items-center">
      <div className="flex items-center space-x-4 flex-grow">
        <Avatar className="h-16 w-16 ring-2 ring-gray-100">
          <AvatarImage src={director.profileImageUrl} alt={director.name} />
          <AvatarFallback className="text-lg font-semibold">
            {getInitials(director.name)}
          </AvatarFallback>
        </Avatar>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{director.name}</h1>
          <div className="flex items-center gap-3 text-gray-500 mt-1 flex-wrap">
            <div className="flex items-center">
              <MapPin className="h-4 w-4 mr-1" />
              <span>{director.location}</span>
            </div>
            {director.website && (
              <a
                href={director.website}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center text-primary hover:text-primary/80 transition-colors"
                aria-label={`Visit ${director.name}'s website`}
              >
                <LinkIcon className="h-4 w-4 mr-1" />
                Website
              </a>
            )}
            {director.availableForWork && (
              <Badge
                variant="secondary"
                className="bg-green-100 text-green-800"
              >
                <CheckCircle className="h-3 w-3 mr-1" />
                Available for work
              </Badge>
            )}
            {director.experienceLevel && (
              <span className="inline-flex items-center text-gray-500">
                <Award className="h-4 w-4 mr-1" />
                {director.experienceLevel}
              </span>
            )}
          </div>
        </div>
      </div>
      <div className="mt-4 md:mt-0 flex space-x-3">
        {isOwnProfile || (user && user.role === "admin") ? (
          <>
            <Button variant="outline" onClick={onEditProfile}>
              <Edit className="h-4 w-4 mr-2" /> Edit Profile
            </Button>
            <Button variant="outline" onClick={onViewProfile}>
              View Full Profile
            </Button>
          </>
        ) : (
          <Button onClick={onContact}>Contact</Button>
        )}
      </div>
    </div>

    <div className="border-t border-gray-200">
      <div className="px-4 py-3 sm:px-6">
        <nav className="flex space-x-6 text-sm font-medium" role="navigation" aria-label="Director profile navigation">
          <Link
            href={`/directors/${director.id}`}
            className="text-gray-500 hover:text-gray-900 px-1 py-2 transition-colors"
          >
            Profile
          </Link>
          <Link
            href={`/directors/${director.id}`}
            className="text-gray-500 hover:text-gray-900 px-1 py-2 transition-colors"
          >
            Portfolio
          </Link>
          <Link
            href={`/directors/${director.id}/availability`}
            className="text-primary border-b-2 border-primary px-1 py-2"
            aria-current="page"
          >
            Availability
          </Link>
        </nav>
      </div>
    </div>
  </div>
);

interface UnavailableDateItemProps {
  date: UnavailableDate;
  onDelete: (date: UnavailableDate) => void;
  isDeleting: boolean;
}

const UnavailableDateItem = ({
  date,
  onDelete,
  isDeleting,
}: UnavailableDateItemProps) => {
  const dayCount = getDaysBetween(new Date(date.startDate), new Date(date.endDate));
  const isOngoing = useMemo(() => {
    const today = new Date();
    const start = new Date(date.startDate);
    const end = new Date(date.endDate);
    return start <= today && end >= today;
  }, [date.startDate, date.endDate]);

  return (
    <div className="flex items-center justify-between p-4 border rounded-lg hover:bg-accent/20 transition-all duration-200 group">
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2 flex-wrap">
          <CalendarIcon className="h-4 w-4 text-muted-foreground" />
          <span className="font-medium">
            {formatDateRange(date.startDate, date.endDate)}
          </span>
          <Badge variant="outline" className="text-xs">
            {dayCount} {dayCount === 1 ? 'day' : 'days'}
          </Badge>
          {isOngoing && (
            <Badge variant="destructive" className="text-xs">
              Ongoing
            </Badge>
          )}
        </div>
        {date.reason && (
          <p className="text-sm text-muted-foreground ml-6 max-w-lg">
            {date.reason}
          </p>
        )}
      </div>
      <Button
        variant="ghost"
        size="icon"
        onClick={() => onDelete(date)}
        disabled={isDeleting}
        className="opacity-0 group-hover:opacity-100 transition-opacity"
        aria-label={`Delete unavailable period from ${formatDateRange(date.startDate, date.endDate)}`}
      >
        {isDeleting ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Trash2 className="h-4 w-4 text-destructive/70 hover:text-destructive" />
        )}
      </Button>
    </div>
  );
};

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

interface DateRangePreviewProps {
  selectedDateRange: DateRange | undefined;
  unavailableDates: UnavailableDate[];
}

const DateRangePreview = ({ selectedDateRange, unavailableDates }: DateRangePreviewProps) => {
  const validation = useMemo(() => {
    return validateDateRange(selectedDateRange, unavailableDates);
  }, [selectedDateRange, unavailableDates]);

  if (!selectedDateRange?.from || !selectedDateRange?.to) {
    return null;
  }

  const dayCount = getDaysBetween(selectedDateRange.from, selectedDateRange.to);

  return (
    <div className={`p-3 rounded-lg border ${validation.isValid ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}`}>
      <div className="flex items-center gap-2">
        {validation.isValid ? (
          <CheckCircle className="h-4 w-4 text-green-600" />
        ) : (
          <AlertTriangle className="h-4 w-4 text-red-600" />
        )}
        <span className={`text-sm font-medium ${validation.isValid ? 'text-green-800' : 'text-red-800'}`}>
          {validation.isValid ? 'Valid date range selected' : 'Invalid date range'}
        </span>
      </div>
      <div className="mt-1 text-sm text-gray-600">
        {validation.isValid ? (
          <>
            <strong>{formatDateRange(selectedDateRange.from.toISOString().split('T')[0], selectedDateRange.to.toISOString().split('T')[0])}</strong>
            <span className="ml-2">({dayCount} {dayCount === 1 ? 'day' : 'days'})</span>
          </>
        ) : (
          validation.error
        )}
      </div>
    </div>
  );
};

// Main component with enhanced error boundary
export default function DirectorAvailability() {
  const { toast } = useToast();
  const { id } = useParams<{ id: string }>();
  const directorId = parseInt(id);
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [_location, setLocation] = useLocation();

  // Enhanced state management
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [selectedDateRange, setSelectedDateRange] = useState<DateRange | undefined>();
  const [selectedUnavailableDate, setSelectedUnavailableDate] = useState<UnavailableDate | null>(null);
  const [reason, setReason] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Data fetching with error handling
  const { director, unavailableDates, isLoading, error } = useDirectorData(directorId);

  // Enhanced computed values
  const currentAndFutureUnavailableDates = useMemo(() => {
    const today = startOfDay(new Date());
    return unavailableDates
      .filter((date: UnavailableDate) => {
        const endDate = parseISO(date.endDate);
        return isAfter(endDate, today) || isSameDay(endDate, today);
      })
      .sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime());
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
    return user && director && user.id === director.userId;
  }, [user, director]);

  const totalUnavailableDays = useMemo(() => {
    return currentAndFutureUnavailableDates.reduce((total, date) => {
      return total + getDaysBetween(new Date(date.startDate), new Date(date.endDate));
    }, 0);
  }, [currentAndFutureUnavailableDates]);

  // Enhanced event handlers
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

  const handleEditProfile = useCallback(() => {
    setLocation(ROUTES.DIRECTOR_PROFILE_EDIT);
  }, [setLocation]);

  const handleViewProfile = useCallback(() => {
    setLocation(`/directors/${directorId}`);
  }, [setLocation, directorId]);

  const handleContact = useCallback(() => {
    toast({ title: "Contact feature coming soon" });
  }, [toast]);

  // Enhanced keyboard navigation
  const handleKeyDown = useCallback((event: React.KeyboardEvent) => {
    if (event.key === 'Escape') {
      setIsAddDialogOpen(false);
      setSelectedUnavailableDate(null);
    }
  }, []);

  // Enhanced mutations with optimistic updates
  const addUnavailableDateMutation = useMutation({
    mutationFn: async (data: NewUnavailableDate) => {
      setIsSubmitting(true);
      try {
        return await apiRequest<UnavailableDate>(
          "POST",
          `/api/directors/${directorId}/unavailable-dates`,
          data,
        );
      } finally {
        setIsSubmitting(false);
      }
    },
    onSuccess: (newDate) => {
      // Optimistic update
      queryClient.setQueryData(
        [`/api/directors/${directorId}/unavailable-dates`],
        (old: UnavailableDate[] = []) => [...old, newDate]
      );
      
      queryClient.invalidateQueries({
        queryKey: [`/api/directors/${directorId}/unavailable-dates`],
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
    mutationFn: async (id: number) => {
      return await apiRequest<void>(
        "DELETE",
        `/api/directors/${directorId}/unavailable-dates/${id}`,
      );
    },
    onMutate: async (deletedId) => {
      // Optimistic update
      await queryClient.cancelQueries({
        queryKey: [`/api/directors/${directorId}/unavailable-dates`],
      });

      const previousDates = queryClient.getQueryData<UnavailableDate[]>(
        [`/api/directors/${directorId}/unavailable-dates`]
      );

      queryClient.setQueryData(
        [`/api/directors/${directorId}/unavailable-dates`],
        (old: UnavailableDate[] = []) => old.filter(date => date.id !== deletedId)
      );

      return { previousDates };
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Unavailable date range deleted successfully",
      });
      setSelectedUnavailableDate(null);
    },
    onError: (error: Error, deletedId, context) => {
      // Revert optimistic update
      if (context?.previousDates) {
        queryClient.setQueryData(
          [`/api/directors/${directorId}/unavailable-dates`],
          context.previousDates
        );
      }
      
      toast({
        title: "Error",
        description: getErrorMessage(error, ERROR_MESSAGES.GENERIC_DELETE),
        variant: "destructive",
      });
    },
    onSettled: () => {
      queryClient.invalidateQueries({
        queryKey: [`/api/directors/${directorId}/unavailable-dates`],
      });
    },
  });

  // Enhanced form submission handlers
  const handleAddUnavailableDate = useCallback(() => {
    const validation = validateDateRange(selectedDateRange, unavailableDates);

    if (!validation.isValid) {
      toast({
        title: "Error",
        description: validation.error,
        variant: "destructive",
      });
      return;
    }

    const { from: startDate, to: endDate } = selectedDateRange!;

    addUnavailableDateMutation.mutate({
      startDate: startDate.toISOString().split("T")[0],
      endDate: endDate.toISOString().split("T")[0],
      reason: reason.trim() || undefined,
    });
  }, [
    selectedDateRange,
    unavailableDates,
    reason,
    toast,
    addUnavailableDateMutation,
  ]);

  const handleDeleteUnavailableDate = useCallback((date: UnavailableDate) => {
    setSelectedUnavailableDate(date);
  }, []);

  const confirmDelete = useCallback(() => {
    if (selectedUnavailableDate) {
      deleteUnavailableDateMutation.mutate(selectedUnavailableDate.id);
    }
  }, [selectedUnavailableDate, deleteUnavailableDateMutation]);

  // Enhanced error handling
  useEffect(() => {
    if (error) {
      console.error('Director availability error:', error);
    }
  }, [error]);

  // Render loading state with skeleton
  if (isLoading) {
    return (
      <DirectorLayout>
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
      </DirectorLayout>
    );
  }

  // Enhanced error state
  if (error) {
    return (
      <DirectorLayout>
        <div className="flex flex-col items-center justify-center h-[50vh] gap-4">
          <AlertTriangle className="h-12 w-12 text-destructive" />
          <h3 className="text-xl font-semibold">
            Error loading availability data
          </h3>
          <p className="text-muted-foreground text-center max-w-md">
            {error instanceof Error
              ? error.message
              : "An unknown error occurred"}
          </p>
          <div className="flex gap-2">
            <Button onClick={() => window.location.reload()} variant="outline">
              Try Again
            </Button>
            <Button onClick={() => setLocation(`/directors/${directorId}`)} variant="ghost">
              Go Back
            </Button>
          </div>
        </div>
      </DirectorLayout>
    );
  }

  // Render unauthorized state
  if (director && !isOwnProfile && user?.role !== "admin") {
    return (
      <DirectorLayout>
        <div className="flex flex-col items-center justify-center h-[50vh] gap-4">
          <Info className="h-12 w-12 text-muted-foreground" />
          <h3 className="text-xl font-semibold">Access Restricted</h3>
          <p className="text-muted-foreground text-center max-w-md">
            You can only view and manage your own availability calendar.
          </p>
          <Button onClick={() => setLocation(`/directors/${directorId}`)} variant="outline">
            View Public Profile
          </Button>
        </div>
      </DirectorLayout>
    );
  }

  return (
    <DirectorLayout>
      <div onKeyDown={handleKeyDown}>
        {director && (
          <DirectorHeader
            director={director}
            isOwnProfile={isOwnProfile}
            user={user}
            onEditProfile={handleEditProfile}
            onViewProfile={handleViewProfile}
            onContact={handleContact}
          />
        )}

        <div className="container mx-auto">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h2 className="text-2xl font-bold">Manage Availability</h2>
              <p className="text-muted-foreground mt-1">
                Mark dates when you're not available for projects
                {totalUnavailableDays > 0 && (
                  <span className="ml-2 text-primary font-medium">
                    • {totalUnavailableDays} {totalUnavailableDays === 1 ? 'day' : 'days'} marked unavailable
                  </span>
                )}
              </p>
            </div>

            {(isOwnProfile || user?.role === "admin") && (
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
                      Select dates when you won't be available for project work
                    </DialogDescription>
                  </DialogHeader>

                  <div className="space-y-4 py-4">
                    <div className="flex flex-col items-center justify-center border rounded-lg p-4">
                      <Calendar
                        mode="range"
                        selected={selectedDateRange}
                        onSelect={setSelectedDateRange}
                        className="rounded-md border"
                        modifiers={{
                          [CALENDAR_MODIFIERS.unavailable]: unavailableDateObjects,
                        }}
                        modifiersStyles={CALENDAR_STYLES}
                        disabled={{ before: new Date() }}
                        aria-label="Select unavailable date range"
                      />

                      <div className="flex justify-center mt-4 space-x-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setSelectedDateRange(undefined)}
                          type="button"
                        >
                          <X className="h-3 w-3 mr-1" /> Clear Selection
                        </Button>
                      </div>

                      <div className="flex items-center gap-2 mt-2 text-xs text-muted-foreground">
                        <div
                          className="w-3 h-3 rounded-sm border border-red-300"
                          style={{ backgroundColor: "rgba(239, 68, 68, 0.15)" }}
                        />
                        <span>Already marked as unavailable</span>
                      </div>
                    </div>

                    <DateRangePreview
                      selectedDateRange={selectedDateRange}
                      unavailableDates={unavailableDates}
                    />

                    <div className="grid gap-2">
                      <Label htmlFor="reason">Reason (Optional)</Label>
                      <Textarea
                        id="reason"
                        placeholder="Add details about your unavailability (e.g., vacation, personal project, etc.)"
                        value={reason}
                        onChange={(e) =>
                          setReason(e.target.value.slice(0, MAX_REASON_LENGTH))
                        }
                        className="resize-none"
                        rows={3}
                        aria-describedby="reason-help"
                      />
                      <div className="text-xs text-muted-foreground text-right" id="reason-help">
                        {reason.length}/{MAX_REASON_LENGTH} characters
                      </div>
                    </div>
                  </div>

                  <DialogFooter>
                    <DialogClose asChild>
                      <Button variant="outline" disabled={isSubmitting}>
                        Cancel
                      </Button>
                    </DialogClose>
                    <Button
                      onClick={handleAddUnavailableDate}
                      disabled={
                        !selectedDateRange?.from ||
                        !selectedDateRange?.to ||
                        addUnavailableDateMutation.isPending ||
                        isSubmitting
                      }
                    >
                      {addUnavailableDateMutation.isPending || isSubmitting ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Saving...
                        </>
                      ) : (
                        "Save Dates"
                      )}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            )}
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Your Unavailable Dates</CardTitle>
              <CardDescription>
                These are dates when you've marked yourself as unavailable for
                project work
              </CardDescription>
            </CardHeader>

            <CardContent>
              {currentAndFutureUnavailableDates.length > 0 ? (
                <div className="grid gap-3">
                  {currentAndFutureUnavailableDates.map(
                    (date: UnavailableDate) => (
                      <UnavailableDateItem
                        key={date.id}
                        date={date}
                        onDelete={handleDeleteUnavailableDate}
                        isDeleting={
                          deleteUnavailableDateMutation.isPending &&
                          selectedUnavailableDate?.id === date.id
                        }
                      />
                    ),
                  )}
                </div>
              ) : (
                <EmptyState onAddDates={() => setIsAddDialogOpen(true)} />
              )}
            </CardContent>

            {currentAndFutureUnavailableDates.length > 0 && (
              <CardFooter>
                <div className="text-sm text-muted-foreground w-full">
                  <p className="italic">
                    <strong>Note:</strong> By default, you are considered
                    available for all dates unless specifically marked as
                    unavailable. Date ranges cannot overlap with each other. Past
                    dates are automatically hidden from this list.
                  </p>
                </div>
              </CardFooter>
            )}
          </Card>

          {/* Enhanced delete confirmation dialog */}
          <AlertDialog
            open={!!selectedUnavailableDate}
            onOpenChange={(open) => !open && setSelectedUnavailableDate(null)}
          >
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete Unavailable Date Range</AlertDialogTitle>
                <AlertDialogDescription>
                  Are you sure you want to delete this unavailable date range?
                  This action cannot be undone.
                  {selectedUnavailableDate && (
                    <div className="mt-3 p-3 bg-gray-50 rounded text-sm">
                      <div className="font-medium">
                        {formatDateRange(selectedUnavailableDate.startDate, selectedUnavailableDate.endDate)}
                      </div>
                      <div className="text-xs text-muted-foreground mt-1">
                        {getDaysBetween(new Date(selectedUnavailableDate.startDate), new Date(selectedUnavailableDate.endDate))} {getDaysBetween(new Date(selectedUnavailableDate.startDate), new Date(selectedUnavailableDate.endDate)) === 1 ? 'day' : 'days'}
                      </div>
                      {selectedUnavailableDate.reason && (
                        <div className="text-muted-foreground mt-2">
                          {selectedUnavailableDate.reason}
                        </div>
                      )}
                    </div>
                  )}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel disabled={deleteUnavailableDateMutation.isPending}>
                  Cancel
                </AlertDialogCancel>
                <AlertDialogAction
                  onClick={confirmDelete}
                  className="bg-destructive hover:bg-destructive/90"
                  disabled={deleteUnavailableDateMutation.isPending}
                >
                  {deleteUnavailableDateMutation.isPending ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Deleting...
                    </>
                  ) : (
                    "Delete"
                  )}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>
    </DirectorLayout>
  );
}