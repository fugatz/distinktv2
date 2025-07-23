import React, { useState } from "react";
import { useAuth } from "@/lib/auth";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Calendar, Plus, Trash2, CalendarDays } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Badge } from "@/components/ui/badge";
import { format, parseISO, differenceInDays } from "date-fns";
import { Calendar as CalendarComponent } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { CalendarIcon } from "lucide-react";
import { DateRange } from "react-day-picker";
import { apiRequest } from "@/lib/queryClient";

// Form schema for adding unavailable dates
const unavailableDateSchema = z.object({
  startDate: z.string().min(1, "Start date is required"),
  endDate: z.string().min(1, "End date is required"),
  reason: z.string().min(1, "Reason is required").max(500, "Reason must be less than 500 characters"),
}).refine((data) => {
  const start = new Date(data.startDate);
  const end = new Date(data.endDate);
  return start <= end;
}, {
  message: "End date must be after or equal to start date",
  path: ["endDate"],
});

type UnavailableDateForm = z.infer<typeof unavailableDateSchema>;

interface UnavailableDate {
  id: number;
  editorId: number;
  startDate: string;
  endDate: string;
  reason: string;
  createdAt: string;
  updatedAt: string;
}

export default function EditorAvailability() {
  const { toast } = useToast();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  // Get editor ID from current user
  const { data: editorProfile } = useQuery({
    queryKey: [`/api/editors/user/${user?.id}`],
    enabled: !!user && user.role === "editor",
  });

  const editorId = editorProfile?.id;

  // State management
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [selectedDateRange, setSelectedDateRange] = useState<DateRange | undefined>();

  // Form setup
  const form = useForm<UnavailableDateForm>({
    resolver: zodResolver(unavailableDateSchema),
    defaultValues: {
      startDate: "",
      endDate: "",
      reason: "",
    },
  });

  // Fetch unavailable dates
  const { data: unavailableDates = [], isLoading } = useQuery({
    queryKey: [`/api/editors/${editorId}/unavailable-dates`],
    enabled: !!editorId,
  });

  // Add unavailable date mutation
  const addUnavailableDateMutation = useMutation({
    mutationFn: async (data: UnavailableDateForm) => {
      return apiRequest("POST", `/api/editors/${editorId}/unavailable-dates`, data);
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Unavailable dates added successfully",
      });
      queryClient.invalidateQueries({ queryKey: [`/api/editors/${editorId}/unavailable-dates`] });
      setIsAddDialogOpen(false);
      form.reset();
      setSelectedDateRange(undefined);
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to add unavailable dates",
        variant: "destructive",
      });
    },
  });

  // Delete unavailable date mutation
  const deleteUnavailableDateMutation = useMutation({
    mutationFn: async (dateId: number) => {
      return apiRequest("DELETE", `/api/editors/${editorId}/unavailable-dates/${dateId}`);
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Unavailable date deleted successfully",
      });
      queryClient.invalidateQueries({ queryKey: [`/api/editors/${editorId}/unavailable-dates`] });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete unavailable date",
        variant: "destructive",
      });
    },
  });

  // Handle date range selection
  const handleDateRangeSelect = (range: DateRange | undefined) => {
    setSelectedDateRange(range);
    if (range?.from) {
      form.setValue("startDate", format(range.from, "yyyy-MM-dd"));
    }
    if (range?.to) {
      form.setValue("endDate", format(range.to, "yyyy-MM-dd"));
    } else if (range?.from) {
      // If only start date is selected, set end date to same
      form.setValue("endDate", format(range.from, "yyyy-MM-dd"));
    }
  };

  // Handle form submission
  const onSubmit = (data: UnavailableDateForm) => {
    addUnavailableDateMutation.mutate(data);
  };

  // Handle delete
  const handleDelete = (dateId: number) => {
    deleteUnavailableDateMutation.mutate(dateId);
  };

  // Calculate total unavailable days
  const totalUnavailableDays = unavailableDates.reduce((total: number, date: UnavailableDate) => {
    const start = parseISO(date.startDate);
    const end = parseISO(date.endDate);
    return total + differenceInDays(end, start) + 1;
  }, 0);

  if (!user || user.role !== "editor") {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-muted-foreground">Access denied. Editor role required.</p>
      </div>
    );
  }

  if (!editorId) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-muted-foreground">Editor profile not found.</p>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <CalendarDays className="h-8 w-8 text-primary" />
          <div>
            <h1 className="text-3xl font-bold">Availability Management</h1>
            <p className="text-muted-foreground">
              Manage your unavailable dates to help clients plan projects
            </p>
          </div>
        </div>
        
        <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
          <DialogTrigger asChild>
            <Button className="flex items-center space-x-2">
              <Plus className="h-4 w-4" />
              <span>Add Unavailable Dates</span>
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Add Unavailable Dates</DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                {/* Date Range Picker */}
                <div className="space-y-2">
                  <label className="text-sm font-medium">Select Date Range</label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className={cn(
                          "w-full justify-start text-left font-normal",
                          !selectedDateRange && "text-muted-foreground"
                        )}
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {selectedDateRange?.from ? (
                          selectedDateRange.to ? (
                            <>
                              {format(selectedDateRange.from, "LLL dd, y")} -{" "}
                              {format(selectedDateRange.to, "LLL dd, y")}
                            </>
                          ) : (
                            format(selectedDateRange.from, "LLL dd, y")
                          )
                        ) : (
                          <span>Pick date range</span>
                        )}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <CalendarComponent
                        initialFocus
                        mode="range"
                        defaultMonth={selectedDateRange?.from}
                        selected={selectedDateRange}
                        onSelect={handleDateRangeSelect}
                        numberOfMonths={2}
                      />
                    </PopoverContent>
                  </Popover>
                </div>

                {/* Hidden form fields that get updated by date picker */}
                <FormField
                  control={form.control}
                  name="startDate"
                  render={({ field }) => (
                    <FormItem className="hidden">
                      <FormControl>
                        <Input type="date" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="endDate"
                  render={({ field }) => (
                    <FormItem className="hidden">
                      <FormControl>
                        <Input type="date" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="reason"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Reason</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="e.g., Personal vacation, Another project, Family commitment..."
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="flex justify-end space-x-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setIsAddDialogOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button 
                    type="submit" 
                    disabled={addUnavailableDateMutation.isPending}
                  >
                    {addUnavailableDateMutation.isPending ? "Adding..." : "Add Dates"}
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Total Unavailable Periods
            </CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{unavailableDates.length}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Total Unavailable Days
            </CardTitle>
            <CalendarDays className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalUnavailableDays}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Upcoming Conflicts
            </CardTitle>
            <CalendarDays className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {unavailableDates.filter((date: UnavailableDate) => 
                new Date(date.startDate) > new Date()
              ).length}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Unavailable Dates List */}
      <Card>
        <CardHeader>
          <CardTitle>Your Unavailable Dates</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <div className="text-muted-foreground">Loading...</div>
            </div>
          ) : unavailableDates.length === 0 ? (
            <div className="text-center py-8">
              <CalendarDays className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-medium mb-2">No unavailable dates set</h3>
              <p className="text-muted-foreground mb-4">
                Add your unavailable dates to help clients plan projects around your schedule.
              </p>
              <Button onClick={() => setIsAddDialogOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Add Your First Unavailable Period
              </Button>
            </div>
          ) : (
            <div className="space-y-3">
              {unavailableDates.map((date: UnavailableDate) => {
                const startDate = parseISO(date.startDate);
                const endDate = parseISO(date.endDate);
                const duration = differenceInDays(endDate, startDate) + 1;
                const isUpcoming = startDate > new Date();
                const isPast = endDate < new Date();

                return (
                  <div
                    key={date.id}
                    className="flex items-center justify-between p-4 border rounded-lg"
                  >
                    <div className="flex-1">
                      <div className="flex items-center space-x-3">
                        <div>
                          <p className="font-medium">
                            {format(startDate, "MMM dd, yyyy")} - {format(endDate, "MMM dd, yyyy")}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            {duration} day{duration !== 1 ? 's' : ''} • {date.reason}
                          </p>
                        </div>
                        <div className="flex space-x-2">
                          {isUpcoming && (
                            <Badge variant="default">Upcoming</Badge>
                          )}
                          {isPast && (
                            <Badge variant="secondary">Past</Badge>
                          )}
                          {!isUpcoming && !isPast && (
                            <Badge variant="destructive">Current</Badge>
                          )}
                        </div>
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDelete(date.id)}
                      disabled={deleteUnavailableDateMutation.isPending}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}