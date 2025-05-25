import { useEffect, useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { format, parseISO } from "date-fns";
import { DayPicker, type DateRange } from "react-day-picker";
import { Calendar } from "@/components/ui/calendar";
import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardFooter, 
  CardHeader, 
  CardTitle 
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
  Award
} from "lucide-react";
import { getQueryFn, apiRequest } from "@/lib/queryClient";
import DirectorLayout from "@/components/director/layout";
import { useParams, useLocation, Link } from "wouter";
import { useAuth } from "@/components/auth-provider";
import { ROUTES } from "@/lib/constants";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { getInitials } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

// Interface for unavailable date data
interface UnavailableDate {
  id: number;
  directorId: number;
  startDate: string;
  endDate: string;
  reason: string | null;
  createdAt: string;
  updatedAt: string;
}

// Interface for new unavailable date data
interface NewUnavailableDate {
  startDate: string;
  endDate: string;
  reason?: string;
}

// Interface for director profile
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

export default function DirectorAvailability() {
  const { toast } = useToast();
  const { id } = useParams<{ id: string }>();
  const directorId = parseInt(id);
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [_location, setLocation] = useLocation();
  
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedDateRange, setSelectedDateRange] = useState<DateRange | undefined>();
  const [selectedUnavailableDate, setSelectedUnavailableDate] = useState<UnavailableDate | null>(null);
  const [reason, setReason] = useState("");

  // Fetch director profile data for header
  const { data: director, isLoading: isLoadingDirector } = useQuery<DirectorProfile>({
    queryKey: [`/api/directors/${directorId}`],
    enabled: !!directorId,
  });

  // Fetch unavailable dates for the director
  const { data: unavailableDates = [], isLoading, error } = useQuery<UnavailableDate[]>({
    queryKey: [`/api/directors/${directorId}/unavailable-dates`],
    // Using the default queryFn from queryClient settings
  });

  // Add a new unavailable date
  const addUnavailableDateMutation = useMutation({
    mutationFn: (data: NewUnavailableDate) => {
      return apiRequest<UnavailableDate>(
        "POST",
        `/api/directors/${directorId}/unavailable-dates`,
        data
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/directors/${directorId}/unavailable-dates`] });
      toast({
        title: "Success",
        description: "Unavailable date range added successfully",
      });
      setIsAddDialogOpen(false);
      setSelectedDateRange(undefined);
      setReason("");
    },
    onError: (error: Error) => {
      const errorMessage = error.message.includes("overlaps") 
        ? "This date range overlaps with dates you've already marked as unavailable. Please select a different date range."
        : `Failed to add unavailable date range: ${error.message}`;
      
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
    },
  });

  // Update an existing unavailable date
  const updateUnavailableDateMutation = useMutation({
    mutationFn: (data: UnavailableDate) => {
      return apiRequest<UnavailableDate>(
        "PATCH",
        `/api/directors/${directorId}/unavailable-dates/${data.id}`,
        {
          startDate: data.startDate,
          endDate: data.endDate,
          reason: data.reason,
        }
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/directors/${directorId}/unavailable-dates`] });
      toast({
        title: "Success",
        description: "Unavailable date range updated successfully",
      });
    },
    onError: (error: Error) => {
      const errorMessage = error.message.includes("overlaps") 
        ? "This date range overlaps with dates you've already marked as unavailable. Please select a different date range."
        : `Failed to update unavailable date range: ${error.message}`;
      
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
    },
  });

  // Delete an unavailable date
  const deleteUnavailableDateMutation = useMutation({
    mutationFn: (id: number) => {
      return apiRequest<void>(
        "DELETE",
        `/api/directors/${directorId}/unavailable-dates/${id}`
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/directors/${directorId}/unavailable-dates`] });
      toast({
        title: "Success",
        description: "Unavailable date range deleted successfully",
      });
      setIsDeleteDialogOpen(false);
      setSelectedUnavailableDate(null);
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: `Failed to delete unavailable date range: ${error.message}`,
        variant: "destructive",
      });
    },
  });

  // Handle form submission
  const handleAddUnavailableDate = () => {
    if (!selectedDateRange?.from || !selectedDateRange?.to) {
      toast({
        title: "Error",
        description: "Please select both start and end dates",
        variant: "destructive",
      });
      return;
    }
    
    const startDate = selectedDateRange.from;
    const endDate = selectedDateRange.to;
    
    // Validate that start date is not after end date
    if (startDate > endDate) {
      toast({
        title: "Error",
        description: "Start date cannot be after end date",
        variant: "destructive",
      });
      return;
    }
    
    // Check for overlapping dates on the client side before submitting
    const hasOverlap = unavailableDates.some(date => {
      const existingStart = new Date(date.startDate);
      const existingEnd = new Date(date.endDate);
      
      // Check if date ranges overlap
      return (
        (startDate <= existingEnd && startDate >= existingStart) ||
        (endDate <= existingEnd && endDate >= existingStart) ||
        (startDate <= existingStart && endDate >= existingEnd)
      );
    });
    
    if (hasOverlap) {
      toast({
        title: "Error",
        description: "This date range overlaps with dates you've already marked as unavailable. Please select a different date range.",
        variant: "destructive",
      });
      return;
    }

    addUnavailableDateMutation.mutate({
      startDate: selectedDateRange.from.toISOString().split('T')[0],
      endDate: selectedDateRange.to.toISOString().split('T')[0],
      reason: reason.trim() || undefined,
    });
  };

  // Handle date deletion
  const handleDeleteUnavailableDate = () => {
    if (selectedUnavailableDate) {
      deleteUnavailableDateMutation.mutate(selectedUnavailableDate.id);
    }
  };

  // Format date for display
  const formatDate = (dateString: string) => {
    return format(parseISO(dateString), "MMM d, yyyy");
  };

  // Filter out past dates - only show current and future unavailable dates
  const currentAndFutureUnavailableDates = unavailableDates.filter((date: UnavailableDate) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0); // Set to start of day for comparison
    const endDate = parseISO(date.endDate);
    return endDate >= today; // Show dates that end today or in the future
  });

  // Check if the current user is the owner of this director profile
  const isOwnProfile = user && director && user.id === director.userId;

  if (isLoading || isLoadingDirector) {
    return (
      <DirectorLayout>
        <div className="flex items-center justify-center h-[50vh]">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </DirectorLayout>
    );
  }

  if (error) {
    return (
      <DirectorLayout>
        <div className="flex flex-col items-center justify-center h-[50vh] gap-4">
          <AlertTriangle className="h-12 w-12 text-destructive" />
          <h3 className="text-xl font-semibold">Error loading availability data</h3>
          <p className="text-muted-foreground">
            {error instanceof Error ? error.message : "An unknown error occurred"}
          </p>
        </div>
      </DirectorLayout>
    );
  }

  return (
    <DirectorLayout>
      {director && (
        <div className="bg-white shadow overflow-hidden sm:rounded-lg mb-6">
          <div className="px-4 py-5 sm:px-6 flex flex-col md:flex-row md:items-center">
            <div className="flex items-center space-x-4 flex-grow">
              <Avatar className="h-16 w-16">
                <AvatarImage src={director.profileImageUrl} alt={director.name} />
                <AvatarFallback>{getInitials(director.name)}</AvatarFallback>
              </Avatar>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">{director.name}</h1>
                <div className="flex items-center gap-3 text-gray-500 mt-1">
                  <div className="flex items-center">
                    <MapPin className="h-4 w-4 mr-1" />
                    <span>{director.location}</span>
                  </div>
                  {director.website && (
                    <a
                      href={director.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center text-primary hover:text-primary/80"
                    >
                      <LinkIcon className="h-4 w-4 mr-1" />
                      Website
                    </a>
                  )}
                  {director.availableForWork && (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                      Available for work
                    </span>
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
              {isOwnProfile || (user && user.role === 'admin') ? (
                <>
                  <Button variant="outline" onClick={() => setLocation(ROUTES.DIRECTOR_PROFILE_EDIT)}>
                    <Edit className="h-4 w-4 mr-2" /> Edit Profile
                  </Button>
                  <Button variant="outline" onClick={() => setLocation(`/directors/${directorId}`)}>
                    View Full Profile
                  </Button>
                </>
              ) : (
                <Button onClick={() => toast({ title: "Contact" })}>
                  Contact
                </Button>
              )}
            </div>
          </div>
          
          <div className="border-t border-gray-200">
            <div className="px-4 py-3 sm:px-6">
              <div className="flex space-x-6 text-sm font-medium">
                <Link 
                  href={`/directors/${directorId}`} 
                  className="text-gray-500 hover:text-gray-900 px-1 py-2"
                >
                  Profile
                </Link>
                <Link 
                  href={`/directors/${directorId}`} 
                  className="text-gray-500 hover:text-gray-900 px-1 py-2"
                >
                  Portfolio
                </Link>
                <Link 
                  href={`/directors/${directorId}/availability`} 
                  className="text-primary border-b-2 border-primary px-1 py-2"
                >
                  Availability
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="container mx-auto">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h2 className="text-2xl font-bold">Manage Availability</h2>
            <p className="text-muted-foreground mt-1">
              Mark dates when you're not available for projects
            </p>
          </div>
          <Dialog 
            open={isAddDialogOpen} 
            onOpenChange={(open) => {
              setIsAddDialogOpen(open);
              // Reset form state when opening the dialog
              if (open) {
                setSelectedDateRange(undefined);
                setReason("");
              }
            }}>
            <DialogTrigger asChild>
              <Button className="gap-2">
                <CalendarClock size={16} />
                Add Unavailable Dates
              </Button>
            </DialogTrigger>
            <DialogContent>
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
                    onSelect={(range) => setSelectedDateRange(range)}
                    className="rounded-md border"
                    modifiers={{
                      unavailable: unavailableDates?.map(date => {
                        // Create an array of dates between start and end date
                        const start = new Date(date.startDate);
                        const end = new Date(date.endDate);
                        const datesBetween = [];
                        let currentDate = new Date(start);
                        
                        while (currentDate <= end) {
                          datesBetween.push(new Date(currentDate));
                          currentDate.setDate(currentDate.getDate() + 1);
                        }
                        
                        return datesBetween;
                      }).flat() || []
                    }}
                    modifiersStyles={{
                      unavailable: { 
                        backgroundColor: "rgba(239, 68, 68, 0.15)",
                        color: "#ef4444", 
                        fontWeight: "bold",
                        textDecoration: "line-through",
                        opacity: 0.8
                      }
                    }}
                  />
                  <div className="flex justify-center mt-2">
                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={() => setSelectedDateRange({ from: undefined, to: undefined })}
                      className="text-xs"
                      type="button"
                    >
                      <X className="h-3 w-3 mr-1" /> Clear Selection
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground mt-2 text-center">
                    <span className="inline-block w-3 h-3 bg-red-100 text-red-500 mr-1 rounded-sm border border-red-300" style={{backgroundColor: "rgba(239, 68, 68, 0.15)"}}></span>
                    Dates highlighted in red are already marked as unavailable and cannot be selected
                  </p>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="reason">Reason (Optional)</Label>
                  <Textarea
                    id="reason"
                    placeholder="Add details about your unavailability"
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                  />
                </div>
              </div>
              <DialogFooter>
                <DialogClose asChild>
                  <Button variant="outline">Cancel</Button>
                </DialogClose>
                <Button 
                  onClick={handleAddUnavailableDate}
                  disabled={!selectedDateRange?.from || !selectedDateRange?.to || addUnavailableDateMutation.isPending}
                >
                  {addUnavailableDateMutation.isPending ? (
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
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Your Unavailable Dates</CardTitle>
            <CardDescription>
              These are dates when you've marked yourself as unavailable
            </CardDescription>
          </CardHeader>
          <CardContent>
            {currentAndFutureUnavailableDates && currentAndFutureUnavailableDates.length > 0 ? (
              <div className="grid gap-4">
                {currentAndFutureUnavailableDates.map((date: UnavailableDate) => (
                  <div
                    key={date.id}
                    className="flex items-center justify-between p-4 border rounded-lg hover:bg-accent/20 transition-colors"
                  >
                    <div className="flex flex-col gap-1">
                      <div className="flex items-center gap-2">
                        <CalendarIcon className="h-4 w-4 text-muted-foreground" />
                        <span className="font-medium">
                          {formatDate(date.startDate)} - {formatDate(date.endDate)}
                        </span>
                      </div>
                      {date.reason && (
                        <p className="text-sm text-muted-foreground ml-6">
                          {date.reason}
                        </p>
                      )}
                    </div>
                    <AlertDialog open={isDeleteDialogOpen && selectedUnavailableDate?.id === date.id} onOpenChange={(open) => {
                      setIsDeleteDialogOpen(open);
                      if (!open) setSelectedUnavailableDate(null);
                    }}>
                      <AlertDialogTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setSelectedUnavailableDate(date)}
                        >
                          <Trash2 className="h-5 w-5 text-destructive/70 hover:text-destructive" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Delete Unavailable Date Range</AlertDialogTitle>
                          <AlertDialogDescription>
                            Are you sure you want to delete this unavailable date range? This action cannot be undone.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={handleDeleteUnavailableDate}
                            className="bg-destructive hover:bg-destructive/90"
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
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <CalendarClock className="mx-auto h-12 w-12 text-muted-foreground/70" />
                <h3 className="mt-4 text-lg font-medium">No unavailable dates</h3>
                <p className="mt-2 text-sm text-muted-foreground text-center mx-auto max-w-md">
                  You haven't marked any dates as unavailable yet. By default, you are 
                  considered available for all dates unless specifically marked as unavailable.
                </p>
              </div>
            )}
          </CardContent>
          <CardFooter>
            <div className="text-sm text-muted-foreground w-full">
              <p className="italic">
                <strong>Note:</strong> By default, you are considered available for all dates unless specifically marked as unavailable. 
                Date ranges cannot overlap with each other. If you need to modify a date range, delete it first and then add a new one.
              </p>
            </div>
          </CardFooter>
        </Card>
      </div>
    </DirectorLayout>
  );
}