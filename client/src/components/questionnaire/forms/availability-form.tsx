import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Checkbox } from "@/components/ui/checkbox";
import { QuestionnaireUserRole, FormSectionProps } from "@/types/questionnaire";
import { useToast } from "@/hooks/use-toast";

const availabilitySchema = z.object({
  currentAvailability: z.enum(["immediately", "2weeks", "1month", "3months", "not-available"]),
  preferredProjectLength: z.enum(["short", "medium", "long", "ongoing"]),
  willingToTravel: z.boolean(),
  travelRadius: z.string().optional(),
  dayRate: z.string().optional(),
  availabilityNotes: z.string().optional(),
});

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

  const form = useForm<AvailabilityFormData>({
    resolver: zodResolver(availabilitySchema),
    defaultValues: {
      currentAvailability: initialData?.currentAvailability || undefined,
      preferredProjectLength: initialData?.preferredProjectLength || undefined,
      willingToTravel: initialData?.willingToTravel || false,
      travelRadius: initialData?.travelRadius || "",
      dayRate: initialData?.dayRate || "",
      availabilityNotes: initialData?.availabilityNotes || "",
    },
  });

  // Reset form when initialData changes
  useEffect(() => {
    if (initialData) {
      form.reset({
        currentAvailability: initialData.currentAvailability || undefined,
        preferredProjectLength: initialData.preferredProjectLength || undefined,
        willingToTravel: initialData.willingToTravel || false,
        travelRadius: initialData.travelRadius || "",
        dayRate: initialData.dayRate || "",
        availabilityNotes: initialData.availabilityNotes || "",
      });
    }
  }, [initialData, form]);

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
      
      // apiRequest already handles the response parsing and error throwing
      const result = await apiRequest("POST", endpoint, { ...data });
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
            <FormField
              control={form.control}
              name="currentAvailability"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Current Availability *</FormLabel>
                  <FormDescription>
                    When are you available to start new projects?
                  </FormDescription>
                  <FormControl>
                    <RadioGroup
                      onValueChange={field.onChange}
                      value={field.value}
                      className="grid grid-cols-1 gap-3"
                    >
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="immediately" id="avail-immediately" />
                        <label htmlFor="avail-immediately">Immediately available</label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="2weeks" id="avail-2weeks" />
                        <label htmlFor="avail-2weeks">Available in 2 weeks</label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="1month" id="avail-1month" />
                        <label htmlFor="avail-1month">Available in 1 month</label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="3months" id="avail-3months" />
                        <label htmlFor="avail-3months">Available in 3+ months</label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="not-available" id="avail-not" />
                        <label htmlFor="avail-not">Not currently available</label>
                      </div>
                    </RadioGroup>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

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