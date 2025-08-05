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
import { QuestionnaireUserRole, FormSectionProps } from "@/types/questionnaire";
import { useToast } from "@/hooks/use-toast";

const openEndedSchema = z.object({
  personalStory: z.string().min(10, "Please share your story"),
  uniqueQualities: z.string().min(10, "Please describe what makes you unique"),
  passionProjects: z.string().optional(),
  additionalInfo: z.string().optional(),
});

type OpenEndedFormData = z.infer<typeof openEndedSchema>;

export default function OpenEndedForm({ role, userId, directorId, editorId, photographerId, creatorId, initialData, onComplete }: FormSectionProps) {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<OpenEndedFormData>({
    resolver: zodResolver(openEndedSchema),
    defaultValues: {
      personalStory: initialData?.personalStory || "",
      uniqueQualities: initialData?.uniqueQualities || "",
      passionProjects: initialData?.passionProjects || "",
      additionalInfo: initialData?.additionalInfo || "",
    },
  });

  // Reset form when initialData changes - critical for tab repopulation
  useEffect(() => {
    if (initialData) {
      console.log("🔍 OpenEndedForm - Resetting form with initialData:", initialData);
      form.reset({
        personalStory: initialData.personalStory || "",
        uniqueQualities: initialData.uniqueQualities || "",
        passionProjects: initialData.passionProjects || "",
        additionalInfo: initialData.additionalInfo || "",
      });
    } else {
      console.log("🔍 OpenEndedForm - No initialData received");
    }
  }, [initialData, form]);

  const saveMutation = useMutation({
    mutationFn: async (data: OpenEndedFormData) => {
      let endpoint;
      
      // Use role-specific endpoints with fallback to current user endpoints
      if (role === QuestionnaireUserRole.DIRECTOR) {
        endpoint = directorId 
          ? `/api/directors/${directorId}/questionnaire/open-ended`
          : `/api/directors/questionnaire/open-ended`;
      } else if (role === QuestionnaireUserRole.EDITOR) {
        endpoint = editorId 
          ? `/api/editors/${editorId}/questionnaire/open-ended`
          : `/api/editors/questionnaire/open-ended`;
      } else if (role === QuestionnaireUserRole.PHOTOGRAPHER) {
        endpoint = photographerId 
          ? `/api/photographers/${photographerId}/questionnaire/open-ended`
          : `/api/photographers/questionnaire/open-ended`;
      } else if (role === QuestionnaireUserRole.CREATOR) {
        endpoint = creatorId 
          ? `/api/creators/${creatorId}/questionnaire/open-ended`
          : `/api/creators/questionnaire/open-ended`;
      } else {
        endpoint = `/api/users/${userId}/questionnaire/open-ended`;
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
        title: "Responses saved",
        description: "Your personal information has been updated",
      });
      onComplete();
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to save responses",
        variant: "destructive",
      });
    },
  });

  const onSubmit = async (data: OpenEndedFormData) => {
    setIsSubmitting(true);
    try {
      await saveMutation.mutateAsync(data);
    } finally {
      setIsSubmitting(false);
    }
  };

  const getRoleSpecificQuestions = () => {
    switch (role) {
      case QuestionnaireUserRole.CREATOR:
        return {
          storyLabel: "Your Creator Journey",
          storyPlaceholder: "Tell us about your journey as a content creator. How did you get started? What drives your content creation?",
          uniqueLabel: "What Makes Your Content Special",
          uniquePlaceholder: "What sets your content apart from other creators? What's your unique voice or perspective?",
        };
      case QuestionnaireUserRole.PHOTOGRAPHER:
        return {
          storyLabel: "Your Photography Journey",
          storyPlaceholder: "Tell us about your path in photography. What drew you to this field? What moments have shaped your career?",
          uniqueLabel: "Your Photographic Style",
          uniquePlaceholder: "What makes your photography distinctive? How would you describe your unique approach or vision?",
        };
      case QuestionnaireUserRole.EDITOR:
        return {
          storyLabel: "Your Editing Journey",
          storyPlaceholder: "Tell us about your path in editing. What drew you to post-production? How has your style evolved?",
          uniqueLabel: "Your Editorial Approach",
          uniquePlaceholder: "What makes your editing style distinctive? How do you approach storytelling through cuts and pacing?",
        };
      default:
        return {
          storyLabel: "Your Creative Journey",
          storyPlaceholder: "Tell us about your journey as a director. What moments have shaped your creative vision? What drives your storytelling?",
          uniqueLabel: "Your Directorial Voice",
          uniquePlaceholder: "What makes your directorial approach distinctive? How would you describe your unique creative voice?",
        };
    }
  };

  const questions = getRoleSpecificQuestions();

  return (
    <Card>
      <CardHeader>
        <CardTitle>About You</CardTitle>
        <CardDescription>
          Help us understand your unique perspective and creative journey
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <FormField
              control={form.control}
              name="personalStory"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{questions.storyLabel} *</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder={questions.storyPlaceholder}
                      className="min-h-[120px]"
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>
                    Share your background and what led you to this creative path
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="uniqueQualities"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{questions.uniqueLabel} *</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder={questions.uniquePlaceholder}
                      className="min-h-[120px]"
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>
                    What differentiates you from others in your field?
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="passionProjects"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Personal Projects & Interests</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Tell us about personal projects, side interests, or creative experiments you're passionate about..."
                      className="min-h-[100px]"
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>
                    Share projects that excite you outside of client work
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="additionalInfo"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Anything Else You'd Like Us to Know</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Is there anything else that would help us understand you better as a creative professional?"
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>
                    Any additional context that would help with project matching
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