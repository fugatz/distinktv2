import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { QuestionnaireUserRole, FormSectionProps } from "@/types/questionnaire";
import { useToast } from "@/hooks/use-toast";

const workingStyleSchema = z.object({
  communicationStyle: z.enum(["frequent", "moderate", "minimal"]),
  feedbackPreference: z.enum(["detailed", "high-level", "minimal"]),
  workingHours: z.enum(["standard", "flexible", "evenings", "weekends"]),
  collaborationStyle: z.string().min(10, "Please describe your collaboration style"),
  workEnvironment: z.string().optional(),
});

type WorkingStyleFormData = z.infer<typeof workingStyleSchema>;

export default function WorkingStyleForm({ role, userId, directorId, initialData, onComplete }: FormSectionProps) {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<WorkingStyleFormData>({
    resolver: zodResolver(workingStyleSchema),
    defaultValues: {
      communicationStyle: initialData?.communicationStyle || undefined,
      feedbackPreference: initialData?.feedbackPreference || undefined,
      workingHours: initialData?.workingHours || undefined,
      collaborationStyle: initialData?.collaborationStyle || "",
      workEnvironment: initialData?.workEnvironment || "",
    },
  });

  const saveMutation = useMutation({
    mutationFn: async (data: WorkingStyleFormData) => {
      const endpoint = role === QuestionnaireUserRole.DIRECTOR && directorId
        ? `/api/directors/${directorId}/questionnaire/working-style`
        : `/api/users/${userId}/questionnaire/working-style`;
        
      const res = await apiRequest("POST", endpoint, { ...data, role });
      if (!res.ok) throw new Error("Failed to save working style");
      return await res.json();
    },
    onSuccess: () => {
      toast({
        title: "Working style saved",
        description: "Your working preferences have been updated",
      });
      onComplete();
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to save working style",
        variant: "destructive",
      });
    },
  });

  const onSubmit = async (data: WorkingStyleFormData) => {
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
        <CardTitle>Working Style & Preferences</CardTitle>
        <CardDescription>
          Help us understand how you like to work and collaborate
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <FormField
              control={form.control}
              name="communicationStyle"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Communication Style *</FormLabel>
                  <FormDescription>
                    How often do you prefer to communicate during projects?
                  </FormDescription>
                  <FormControl>
                    <RadioGroup
                      onValueChange={field.onChange}
                      value={field.value}
                      className="grid grid-cols-1 gap-3"
                    >
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="frequent" id="comm-frequent" />
                        <label htmlFor="comm-frequent" className="flex-1">
                          <strong>Frequent</strong> - Regular check-ins and updates throughout the project
                        </label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="moderate" id="comm-moderate" />
                        <label htmlFor="comm-moderate" className="flex-1">
                          <strong>Moderate</strong> - Key milestone updates and when needed
                        </label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="minimal" id="comm-minimal" />
                        <label htmlFor="comm-minimal" className="flex-1">
                          <strong>Minimal</strong> - Prefer to work independently with periodic updates
                        </label>
                      </div>
                    </RadioGroup>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="feedbackPreference"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Feedback Preference *</FormLabel>
                  <FormDescription>
                    What type of feedback helps you work most effectively?
                  </FormDescription>
                  <FormControl>
                    <RadioGroup
                      onValueChange={field.onChange}
                      value={field.value}
                      className="grid grid-cols-1 gap-3"
                    >
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="detailed" id="feedback-detailed" />
                        <label htmlFor="feedback-detailed" className="flex-1">
                          <strong>Detailed</strong> - Specific, actionable feedback with examples
                        </label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="high-level" id="feedback-high-level" />
                        <label htmlFor="feedback-high-level" className="flex-1">
                          <strong>High-level</strong> - General direction and key points
                        </label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="minimal" id="feedback-minimal" />
                        <label htmlFor="feedback-minimal" className="flex-1">
                          <strong>Minimal</strong> - Brief notes and essential changes only
                        </label>
                      </div>
                    </RadioGroup>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="workingHours"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Working Hours Preference *</FormLabel>
                  <FormDescription>
                    When do you typically prefer to work on projects?
                  </FormDescription>
                  <FormControl>
                    <RadioGroup
                      onValueChange={field.onChange}
                      value={field.value}
                      className="grid grid-cols-1 gap-3"
                    >
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="standard" id="hours-standard" />
                        <label htmlFor="hours-standard" className="flex-1">
                          <strong>Standard business hours</strong> (9 AM - 6 PM)
                        </label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="flexible" id="hours-flexible" />
                        <label htmlFor="hours-flexible" className="flex-1">
                          <strong>Flexible</strong> - Available various times throughout the day
                        </label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="evenings" id="hours-evenings" />
                        <label htmlFor="hours-evenings" className="flex-1">
                          <strong>Evenings/nights</strong> - Prefer working after traditional hours
                        </label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="weekends" id="hours-weekends" />
                        <label htmlFor="hours-weekends" className="flex-1">
                          <strong>Weekends</strong> - Available for weekend work when needed
                        </label>
                      </div>
                    </RadioGroup>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="collaborationStyle"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Collaboration Style *</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Describe how you like to work with clients, teams, and other creatives..."
                      className="min-h-[100px]"
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>
                    Tell us about your approach to teamwork and collaboration
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="workEnvironment"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Ideal Work Environment</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Describe your ideal working conditions, tools, or environment..."
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>
                    Share what helps you do your best work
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