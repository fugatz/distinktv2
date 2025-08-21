import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Calendar } from "@/components/ui/calendar";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Checkbox } from "@/components/ui/checkbox";
import { QuestionnaireUserRole, FormSectionProps } from "@/types/questionnaire";
import { useToast } from "@/hooks/use-toast";
import { format, parseISO } from "date-fns";
import { type DateRange } from "react-day-picker";
import { CalendarIcon, Trash2, Plus, CalendarClock } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";

const availabilitySchema = z.object({
  preferredProjectLength: z.enum(["short", "medium", "long", "ongoing"]),
  willingToTravel: z.boolean(),
  travelRadius: z.string().optional(),
  dayRate: z.string().optional(),
  availabilityNotes: z.string().optional(),
  // Legacy field - ignore from server but keep in schema for backward compatibility
  currentAvailability: z.string().optional(),
});

interface UnavailableDate {
  id: number;
  startDate: string;
  endDate: string;
  reason?: string;
}

type AvailabilityFormData = z.infer<typeof availabilitySchema>;

export default function AvailabilityForm({ 
  role, 
  userId, 
  directorId, 
  editorId, 
  photographerId, 
  creatorId, 
  initialData, 
  onComplete 
}: FormSectionProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isSubmitting, setIsSubmitting] = useState(false);

  console.log('🔍 AvailabilityForm - initialData received:', initialData);

  const [selectedDateRange, setSelectedDateRange] = useState<DateRange | undefined>();
  const [reason, setReason] = useState("");
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);

  const form = useForm<AvailabilityFormData>({
    resolver: zodResolver(availabilitySchema),
    defaultValues: {
      preferredProjectLength: initialData?.preferredProjectLength || undefined,
      willingToTravel: initialData?.willingToTravel || false,
      travelRadius: initialData?.travelRadius || "",
      dayRate: initialData?.dayRate || "",
      availabilityNotes: initialData?.availabilityNotes || "",
      // Ignore currentAvailability from server - we use calendar system now
      currentAvailability: undefined,
    },
  });

  // Get talent ID for unavailable dates API
  const getTalentId = () => {
    if (role === QuestionnaireUserRole.DIRECTOR && directorId) return directorId;
    if (role === QuestionnaireUserRole.EDITOR && editorId) return editorId;
    if (role === QuestionnaireUserRole.PHOTOGRAPHER && photographerId) return photographerId;
    if (role === QuestionnaireUserRole.CREATOR && creatorId) return creatorId;
    return null;
  };

  const talentId = getTalentId();
  const rolePlural = role === QuestionnaireUserRole.DIRECTOR ? 'directors' 
    : role === QuestionnaireUserRole.EDITOR ? 'editors'
    : role === QuestionnaireUserRole.PHOTOGRAPHER ? 'photographers' 
    : 'creators';

  // Fetch unavailable dates
  const { data: unavailableDates = [] } = useQuery<UnavailableDate[]>({
    queryKey: [`/api/${rolePlural}/${talentId}/unavailable-dates`],
    enabled: !!talentId,
  });

  // Reset form when initialData changes
  useEffect(() => {
    if (initialData) {
      form.reset({
        preferredProjectLength: initialData.preferredProjectLength || undefined,
        willingToTravel: initialData.willingToTravel || false,
        travelRadius: initialData.travelRadius || "",
        dayRate: initialData.dayRate || "",
        availabilityNotes: initialData.availabilityNotes || "",
        // Ignore currentAvailability from server - we use calendar system now
        currentAvailability: undefined,
      });
    }
  }, [initialData, form]);

  // Add unavailable dates mutation
  const addUnavailableDatesMutation = useMutation({
    mutationFn: async (data: { startDate: string; endDate: string; reason?: string }) => {
      const response = await fetch(`/api/${rolePlural}/${talentId}/unavailable-dates`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error('Failed to add unavailable dates');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/${rolePlural}/${talentId}/unavailable-dates`] });
      toast({
        title: 'Success',
        description: 'Unavailable dates added successfully',
      });
      setIsAddDialogOpen(false);
      setSelectedDateRange(undefined);
      setReason("");
    },
    onError: () => {
      toast({
        title: 'Error',
        description: 'Failed to add unavailable dates',
        variant: 'destructive',
      });
    },
  });

  // Delete unavailable dates mutation
  const deleteUnavailableDateMutation = useMutation({
    mutationFn: async (id: number) => {
      const response = await fetch(`/api/${rolePlural}/${talentId}/unavailable-dates/${id}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      if (!response.ok) throw new Error('Failed to delete unavailable dates');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/${rolePlural}/${talentId}/unavailable-dates`] });
      toast({
        title: 'Success',
        description: 'Unavailable dates removed successfully',
      });
    },
    onError: () => {
      toast({
        title: 'Error',
        description: 'Failed to remove unavailable dates',
        variant: 'destructive',
      });
    },
  });

  const handleAddUnavailableDates = () => {
    if (!selectedDateRange?.from || !selectedDateRange?.to) {
      toast({
        title: 'Error',
        description: 'Please select a date range',
        variant: 'destructive',
      });
      return;
    }

    addUnavailableDatesMutation.mutate({
      startDate: selectedDateRange.from.toISOString(),
      endDate: selectedDateRange.to.toISOString(),
      reason: reason || undefined,
    });
  };

  const formatDateRange = (startDate: string, endDate: string) => {
    const start = format(parseISO(startDate), 'MMM d, yyyy');
    const end = format(parseISO(endDate), 'MMM d, yyyy');
    return start === end ? start : `${start} - ${end}`;
  };

  const saveMutation = useMutation({
    mutationFn: async (data: AvailabilityFormData) => {
      let endpoint;
      
      // Use role-specific endpoints with fallback to current user endpoints
      if (role === QuestionnaireUserRole.DIRECTOR) {
        endpoint = directorId 
          ? `/api/directors/${directorId}/questionnaire/availability`
          : `/api/directors/questionnaire/availability`;
      } else if (role === QuestionnaireUserRole.EDITOR) {
        endpoint = editorId 
          ? `/api/editors/${editorId}/questionnaire/availability`
          : `/api/editors/questionnaire/availability`;
      } else if (role === QuestionnaireUserRole.PHOTOGRAPHER) {
        endpoint = photographerId 
          ? `/api/photographers/${photographerId}/questionnaire/availability`
          : `/api/photographers/questionnaire/availability`;
      } else if (role === QuestionnaireUserRole.CREATOR) {
        endpoint = creatorId 
          ? `/api/creators/${creatorId}/questionnaire/availability`
          : `/api/creators/questionnaire/availability`;
      } else {
        endpoint = `/api/users/${userId}/questionnaire/availability`;
      }
      
      // Remove legacy currentAvailability field before sending to server
      const { currentAvailability, ...cleanData } = data;
      
      // apiRequest already handles the response parsing and error throwing
      const result = await apiRequest("POST", endpoint, { ...cleanData });
      return result;
    },
    onSuccess: () => {
      // Invalidate questionnaire cache to refresh data
      queryClient.invalidateQueries({ queryKey: [`/api/questionnaire`] });
      
      toast({
        title: "Availability saved",
        description: "Your availability preferences have been updated",
      });
      onComplete();
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to save availability",
        variant: "destructive",
      });
    },
  });

  const onSubmit = async (data: AvailabilityFormData) => {
    setIsSubmitting(true);
    try {
      await saveMutation.mutateAsync(data);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Availability & Rates</CardTitle>
        <CardDescription>
          Tell us about your availability and project preferences
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            {/* Unavailable Dates Calendar Section */}
            <div className="space-y-4">
              <div>
                <FormLabel className="text-base font-medium">Availability Calendar</FormLabel>
                <FormDescription>
                  You are available for projects by default. Mark specific dates when you are unavailable.
                </FormDescription>
              </div>
              
              {/* Current unavailable dates list */}
              {unavailableDates.length > 0 ? (
                <div className="space-y-2">
                  <h4 className="text-sm font-medium">Unavailable Dates:</h4>
                  {unavailableDates.map((date) => (
                    <div key={date.id} className="flex items-center justify-between p-3 border rounded-lg">
                      <div>
                        <div className="flex items-center gap-2">
                          <CalendarIcon className="h-4 w-4 text-muted-foreground" />
                          <span className="font-medium">
                            {formatDateRange(date.startDate, date.endDate)}
                          </span>
                        </div>
                        {date.reason && (
                          <p className="text-sm text-muted-foreground ml-6">{date.reason}</p>
                        )}
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => deleteUnavailableDateMutation.mutate(date.id)}
                        disabled={deleteUnavailableDateMutation.isPending}
                      >
                        <Trash2 className="h-4 w-4 text-destructive/70" />
                      </Button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-6 border rounded-lg bg-muted/20">
                  <CalendarClock className="mx-auto h-8 w-8 text-muted-foreground/70 mb-2" />
                  <p className="text-sm text-muted-foreground">
                    No unavailable dates set. You are available for all dates.
                  </p>
                </div>
              )}
              
              {/* Add unavailable dates dialog */}
              <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
                <DialogTrigger asChild>
                  <Button variant="outline" className="gap-2">
                    <Plus className="h-4 w-4" />
                    Add Unavailable Dates
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-md">
                  <DialogHeader>
                    <DialogTitle>Add Unavailable Dates</DialogTitle>
                    <DialogDescription>
                      Select the date range when you will be unavailable for projects.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4">
                    <Calendar
                      mode="range"
                      selected={selectedDateRange}
                      onSelect={setSelectedDateRange}
                      className="rounded-md border"
                      disabled={(date) => date < new Date()}
                    />
                    <div>
                      <label htmlFor="reason" className="text-sm font-medium">
                        Reason (optional)
                      </label>
                      <Textarea
                        id="reason"
                        placeholder="e.g., Personal vacation, film shoot, etc."
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                        className="mt-1"
                      />
                    </div>
                  </div>
                  <DialogFooter>
                    <Button
                      variant="outline"
                      onClick={() => setIsAddDialogOpen(false)}
                    >
                      Cancel
                    </Button>
                    <Button
                      onClick={handleAddUnavailableDates}
                      disabled={!selectedDateRange?.from || !selectedDateRange?.to || addUnavailableDatesMutation.isPending}
                    >
                      {addUnavailableDatesMutation.isPending ? 'Adding...' : 'Add Dates'}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </div>

            <FormField
              control={form.control}
              name="preferredProjectLength"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Preferred Project Length *</FormLabel>
                  <FormDescription>
                    What project durations do you prefer?
                  </FormDescription>
                  <FormControl>
                    <RadioGroup
                      onValueChange={field.onChange}
                      value={field.value}
                      className="grid grid-cols-1 gap-3"
                    >
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="short" id="length-short" />
                        <label htmlFor="length-short">Short-term (1-7 days)</label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="medium" id="length-medium" />
                        <label htmlFor="length-medium">Medium-term (1-4 weeks)</label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="long" id="length-long" />
                        <label htmlFor="length-long">Long-term (1-6 months)</label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="ongoing" id="length-ongoing" />
                        <label htmlFor="length-ongoing">Ongoing relationships</label>
                      </div>
                    </RadioGroup>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <FormField
                control={form.control}
                name="willingToTravel"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                    <FormControl>
                      <Checkbox
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </FormControl>
                    <div className="space-y-1 leading-none">
                      <FormLabel>Willing to travel for projects</FormLabel>
                      <FormDescription>
                        Check if you're open to travel-based work
                      </FormDescription>
                    </div>
                  </FormItem>
                )}
              />

              {form.watch("willingToTravel") && (
                <FormField
                  control={form.control}
                  name="travelRadius"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Travel Radius</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g., 100 miles, domestic only, international" {...field} />
                      </FormControl>
                      <FormDescription>
                        How far are you willing to travel?
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}
            </div>

            <FormField
              control={form.control}
              name="dayRate"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Day Rate (Optional)</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g., $2,500/day" {...field} />
                  </FormControl>
                  <FormDescription>
                    Your typical day rate (this helps with project matching)
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="availabilityNotes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Additional Notes</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Any additional information about your availability, scheduling preferences, or restrictions..."
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>
                    Share any specific availability requirements or preferences
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="flex justify-end pt-4">
              <Button 
                type="submit" 
                disabled={isSubmitting || saveMutation.isPending}
              >
                {isSubmitting || saveMutation.isPending ? "Saving..." : "Save & Continue"}
              </Button>
            </div>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}