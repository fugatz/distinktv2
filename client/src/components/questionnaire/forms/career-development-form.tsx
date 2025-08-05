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
import { QuestionnaireUserRole, FormSectionProps } from "@/types/questionnaire";
import { useToast } from "@/hooks/use-toast";

const careerDevelopmentSchema = z.object({
  careerGoals: z.string().min(10, "Please describe your career goals"),
  skillsToImprove: z.string().optional(),
  dreamProjects: z.string().optional(),
  networkingInterests: z.enum(["very-interested", "somewhat-interested", "not-interested"]).optional(),
  mentorshipInterests: z.enum(["seeking-mentor", "offering-mentorship", "both", "neither"]).optional(),
});

type CareerDevelopmentFormData = z.infer<typeof careerDevelopmentSchema>;

export default function CareerDevelopmentForm({ role, userId, directorId, editorId, photographerId, creatorId, initialData, onComplete }: FormSectionProps) {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<CareerDevelopmentFormData>({
    resolver: zodResolver(careerDevelopmentSchema),
    defaultValues: {
      careerGoals: initialData?.careerGoals || "",
      skillsToImprove: initialData?.skillsToImprove || "",
      dreamProjects: initialData?.dreamProjects || "",
      networkingInterests: initialData?.networkingInterests || undefined,
      mentorshipInterests: initialData?.mentorshipInterests || undefined,
    },
  });

  // Reset form when initialData changes (for form repopulation)
  useEffect(() => {
    if (initialData) {
      console.log("🔍 CareerDevelopmentForm - Resetting form with initialData:", initialData);
      form.reset({
        careerGoals: initialData.careerGoals || "",
        skillsToImprove: initialData.skillsToImprove || "",
        dreamProjects: initialData.dreamProjects || "",
        networkingInterests: initialData.networkingInterests || undefined,
        mentorshipInterests: initialData.mentorshipInterests || undefined,
      });
    }
  }, [initialData, form]);

  const saveMutation = useMutation({
    mutationFn: async (data: CareerDevelopmentFormData) => {
      let endpoint;
      
      // Use role-specific endpoints with fallback to current user endpoints
      if (role === QuestionnaireUserRole.DIRECTOR) {
        endpoint = directorId 
          ? `/api/directors/${directorId}/questionnaire/career-development`
          : `/api/directors/questionnaire/career-development`;
      } else if (role === QuestionnaireUserRole.EDITOR) {
        endpoint = editorId 
          ? `/api/editors/${editorId}/questionnaire/career-development`
          : `/api/editors/questionnaire/career-development`;
      } else if (role === QuestionnaireUserRole.PHOTOGRAPHER) {
        endpoint = photographerId 
          ? `/api/photographers/${photographerId}/questionnaire/career-development`
          : `/api/photographers/questionnaire/career-development`;
      } else if (role === QuestionnaireUserRole.CREATOR) {
        endpoint = creatorId 
          ? `/api/creators/${creatorId}/questionnaire/career-development`
          : `/api/creators/questionnaire/career-development`;
      } else {
        endpoint = `/api/users/${userId}/questionnaire/career-development`;
      }
        
      // apiRequest already handles the response parsing and error throwing
      const result = await apiRequest("POST", endpoint, { ...data, role });
      return result;
    },
    onSuccess: () => {
      // Invalidate questionnaire cache to trigger refetch
      queryClient.invalidateQueries({
        queryKey: [`/api/questionnaire`, userId, role]
      });
      
      toast({
        title: "Career development saved",
        description: "Your career goals have been updated",
      });
      onComplete();
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to save career development",
        variant: "destructive",
      });
    },
  });

  const onSubmit = async (data: CareerDevelopmentFormData) => {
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
        <CardTitle>Career Development & Goals</CardTitle>
        <CardDescription>
          Tell us about your career aspirations and professional development interests
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <FormField
              control={form.control}
              name="careerGoals"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Career Goals *</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Where do you see your career heading? What are your professional aspirations?"
                      className="min-h-[100px]"
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>
                    Share your short-term and long-term career objectives
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="skillsToImprove"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Skills to Develop</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="What skills would you like to improve or learn? Any new technologies or techniques you're interested in?"
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>
                    Areas where you'd like to grow professionally
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="dreamProjects"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Dream Projects</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Describe your dream project or the type of work you'd love to be involved in..."
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>
                    What projects would really excite and challenge you?
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="networkingInterests"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Interest in Networking</FormLabel>
                  <FormDescription>
                    How interested are you in connecting with other professionals?
                  </FormDescription>
                  <FormControl>
                    <RadioGroup
                      onValueChange={field.onChange}
                      value={field.value}
                      className="grid grid-cols-1 gap-3"
                    >
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="very-interested" id="network-very" />
                        <label htmlFor="network-very">Very interested - I love meeting new people</label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="somewhat-interested" id="network-somewhat" />
                        <label htmlFor="network-somewhat">Somewhat interested - Open to connections</label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="not-interested" id="network-not" />
                        <label htmlFor="network-not">Not particularly interested</label>
                      </div>
                    </RadioGroup>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="mentorshipInterests"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Mentorship Interests</FormLabel>
                  <FormDescription>
                    Are you interested in mentorship opportunities?
                  </FormDescription>
                  <FormControl>
                    <RadioGroup
                      onValueChange={field.onChange}
                      value={field.value}
                      className="grid grid-cols-1 gap-3"
                    >
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="seeking-mentor" id="mentor-seeking" />
                        <label htmlFor="mentor-seeking">Looking for a mentor</label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="offering-mentorship" id="mentor-offering" />
                        <label htmlFor="mentor-offering">Interested in mentoring others</label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="both" id="mentor-both" />
                        <label htmlFor="mentor-both">Both - seeking and offering mentorship</label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="neither" id="mentor-neither" />
                        <label htmlFor="mentor-neither">Not interested in mentorship at this time</label>
                      </div>
                    </RadioGroup>
                  </FormControl>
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