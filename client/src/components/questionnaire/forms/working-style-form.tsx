import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Checkbox } from "@/components/ui/checkbox";
import { QuestionnaireUserRole, FormSectionProps } from "@/types/questionnaire";
import { useToast } from "@/hooks/use-toast";

const workingStyleSchema = z.object({
  communicationStyle: z.enum(["frequent-updates", "milestone-check-ins", "minimal-contact", "flexible"]),
  feedbackPreference: z.enum(["immediate", "consolidated", "scheduled", "as-needed"]),
  teamCollaboration: z.array(z.string()).optional(),
  workingHours: z.string().optional(),
  timeZone: z.string().optional(),
  remoteWork: z.boolean().optional(),
  creativeFreedom: z.enum(["high-autonomy", "collaborative", "directed", "varies-by-project"]).optional(),
  additionalNotes: z.string().optional(),
});

type WorkingStyleFormData = z.infer<typeof workingStyleSchema>;

const COLLABORATION_STYLES = [
  { id: "solo-focused", label: "I prefer working independently", description: "I do my best work when given space and autonomy" },
  { id: "small-teams", label: "Small collaborative teams", description: "I thrive in intimate, focused team environments" },
  { id: "large-teams", label: "Large production teams", description: "I'm comfortable working with many stakeholders" },
  { id: "client-direct", label: "Direct client collaboration", description: "I enjoy working closely with clients throughout the process" },
  { id: "producer-mediated", label: "Producer-mediated workflows", description: "I prefer having a producer manage client relationships" },
];

export default function WorkingStyleForm({ role, userId, directorId, editorId, photographerId, creatorId, initialData, onComplete }: FormSectionProps) {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<WorkingStyleFormData>({
    resolver: zodResolver(workingStyleSchema),
    defaultValues: {
      communicationStyle: initialData?.communicationStyle || undefined,
      feedbackPreference: initialData?.feedbackPreference || undefined,
      teamCollaboration: initialData?.teamCollaboration || [],
      workingHours: initialData?.workingHours || "",
      timeZone: initialData?.timeZone || "",
      remoteWork: initialData?.remoteWork || false,
      creativeFreedom: initialData?.creativeFreedom || undefined,
      additionalNotes: initialData?.additionalNotes || "",
    },
  });

  // Reset form when initialData changes (for form repopulation)
  useEffect(() => {
    if (initialData) {
      form.reset({
        communicationStyle: initialData.communicationStyle || undefined,
        feedbackPreference: initialData.feedbackPreference || undefined,
        teamCollaboration: initialData.teamCollaboration || [],
        workingHours: initialData.workingHours || "",
        timeZone: initialData.timeZone || "",
        remoteWork: initialData.remoteWork || false,
        creativeFreedom: initialData.creativeFreedom || undefined,
        additionalNotes: initialData.additionalNotes || "",
      });
    }
  }, [initialData, form]);

  const saveMutation = useMutation({
    mutationFn: async (data: WorkingStyleFormData) => {
      let endpoint;
      
      // Use role-specific endpoints with fallback to current user endpoints
      if (role === QuestionnaireUserRole.DIRECTOR) {
        endpoint = directorId 
          ? `/api/directors/${directorId}/questionnaire/working-style`
          : `/api/directors/questionnaire/working-style`;
      } else if (role === QuestionnaireUserRole.EDITOR) {
        endpoint = editorId 
          ? `/api/editors/${editorId}/questionnaire/working-style`
          : `/api/editors/questionnaire/working-style`;
      } else if (role === QuestionnaireUserRole.PHOTOGRAPHER) {
        endpoint = photographerId 
          ? `/api/photographers/${photographerId}/questionnaire/working-style`
          : `/api/photographers/questionnaire/working-style`;
      } else if (role === QuestionnaireUserRole.CREATOR) {
        endpoint = creatorId 
          ? `/api/creators/${creatorId}/questionnaire/working-style`
          : `/api/creators/questionnaire/working-style`;
      } else {
        endpoint = `/api/users/${userId}/questionnaire/working-style`;
      }
        
      // apiRequest already handles the response parsing and error throwing
      const result = await apiRequest("POST", endpoint, { ...data, role });
      return result;
    },
    onSuccess: () => {
      // Invalidate questionnaire data cache to refresh the form data
      queryClient.invalidateQueries({ 
        queryKey: [`/api/questionnaire`, userId, role] 
      });
      
      toast({
        title: "Working style saved",
        description: "Your collaboration preferences have been updated",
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

  const watchedCollaboration = form.watch("teamCollaboration") || [];

  const toggleCollaborationStyle = (styleId: string) => {
    const currentStyles = form.getValues("teamCollaboration") || [];
    const newStyles = currentStyles.includes(styleId)
      ? currentStyles.filter(s => s !== styleId)
      : [...currentStyles, styleId];
    form.setValue("teamCollaboration", newStyles);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Working Style & Collaboration</CardTitle>
        <CardDescription>
          Help us understand how you prefer to work and collaborate with teams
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
                  <FormLabel>Communication Preference *</FormLabel>
                  <FormDescription>
                    How do you prefer to communicate during projects?
                  </FormDescription>
                  <FormControl>
                    <RadioGroup
                      onValueChange={field.onChange}
                      value={field.value}
                      className="grid grid-cols-1 gap-3"
                    >
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="frequent-updates" id="comm-frequent" />
                        <label htmlFor="comm-frequent">Frequent updates and check-ins</label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="milestone-check-ins" id="comm-milestone" />
                        <label htmlFor="comm-milestone">Milestone-based check-ins</label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="minimal-contact" id="comm-minimal" />
                        <label htmlFor="comm-minimal">Minimal contact, final review</label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="flexible" id="comm-flexible" />
                        <label htmlFor="comm-flexible">Flexible based on project needs</label>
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
                    How do you prefer to receive feedback and notes?
                  </FormDescription>
                  <FormControl>
                    <RadioGroup
                      onValueChange={field.onChange}
                      value={field.value}
                      className="grid grid-cols-1 gap-3"
                    >
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="immediate" id="feedback-immediate" />
                        <label htmlFor="feedback-immediate">Immediate feedback as issues arise</label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="consolidated" id="feedback-consolidated" />
                        <label htmlFor="feedback-consolidated">Consolidated feedback sessions</label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="scheduled" id="feedback-scheduled" />
                        <label htmlFor="feedback-scheduled">Scheduled review meetings</label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="as-needed" id="feedback-as-needed" />
                        <label htmlFor="feedback-as-needed">As needed basis</label>
                      </div>
                    </RadioGroup>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="teamCollaboration"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Team Collaboration Preferences</FormLabel>
                  <FormDescription>
                    Select the collaboration styles that work best for you
                  </FormDescription>
                  <FormControl>
                    <div className="space-y-3">
                      {COLLABORATION_STYLES.map((style) => (
                        <div key={style.id} className="flex items-start space-x-3">
                          <Checkbox
                            checked={watchedCollaboration.includes(style.id)}
                            onCheckedChange={() => toggleCollaborationStyle(style.id)}
                          />
                          <div className="grid gap-1.5 leading-none">
                            <label className="font-medium cursor-pointer">
                              {style.label}
                            </label>
                            <p className="text-sm text-muted-foreground">
                              {style.description}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <FormField
                control={form.control}
                name="workingHours"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Preferred Working Hours</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="e.g., 9 AM - 6 PM EST, flexible evenings, weekend availability..."
                        {...field}
                      />
                    </FormControl>
                    <FormDescription>
                      Your typical working hours and availability
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="timeZone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Primary Time Zone</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="e.g., Eastern Standard Time (EST), Pacific Time (PST)..."
                        {...field}
                      />
                    </FormControl>
                    <FormDescription>
                      Your primary time zone for scheduling
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="remoteWork"
              render={({ field }) => (
                <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                  <FormControl>
                    <Checkbox
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                  <div className="space-y-1 leading-none">
                    <FormLabel>Comfortable with remote work</FormLabel>
                    <FormDescription>
                      Check if you're comfortable collaborating remotely
                    </FormDescription>
                  </div>
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="creativeFreedom"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Creative Freedom Preference</FormLabel>
                  <FormDescription>
                    How do you prefer to approach creative direction?
                  </FormDescription>
                  <FormControl>
                    <RadioGroup
                      onValueChange={field.onChange}
                      value={field.value}
                      className="grid grid-cols-1 gap-3"
                    >
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="high-autonomy" id="freedom-high" />
                        <label htmlFor="freedom-high">High creative autonomy</label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="collaborative" id="freedom-collaborative" />
                        <label htmlFor="freedom-collaborative">Collaborative creative development</label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="directed" id="freedom-directed" />
                        <label htmlFor="freedom-directed">Prefer clear creative direction</label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="varies-by-project" id="freedom-varies" />
                        <label htmlFor="freedom-varies">Varies by project type</label>
                      </div>
                    </RadioGroup>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="additionalNotes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Additional Working Style Notes</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Any other preferences about how you like to work, collaborate, or manage projects..."
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>
                    Share any other important details about your working style
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="flex justify-end pt-4">
              <Button 
                type="submit" 
                disabled={isSubmitting || saveMutation.isPending}
                variant="outline"
              >
                {isSubmitting || saveMutation.isPending ? "Saving..." : "Save"}
              </Button>
            </div>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}