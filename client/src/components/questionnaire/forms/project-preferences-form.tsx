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
import { Badge } from "@/components/ui/badge";
import { QuestionnaireUserRole, PROJECT_SCALES, FormSectionProps } from "@/types/questionnaire";
import { useToast } from "@/hooks/use-toast";

const projectPreferencesSchema = z.object({
  preferredProjectTypes: z.array(z.string()).min(1, "Select at least one project type"),
  preferredBudgetRanges: z.array(z.string()).min(1, "Select at least one budget range"),
  projectScales: z.array(z.string()).min(1, "Select at least one project scale"),
  industryPreferences: z.array(z.string()).optional(),
  projectGoals: z.string().min(10, "Please describe your project goals"),
  challengingProjects: z.string().optional(),
});

type ProjectPreferencesFormData = z.infer<typeof projectPreferencesSchema>;

export default function ProjectPreferencesForm({ role, userId, directorId, editorId, photographerId, creatorId, initialData, onComplete }: FormSectionProps) {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<ProjectPreferencesFormData>({
    resolver: zodResolver(projectPreferencesSchema),
    defaultValues: {
      preferredProjectTypes: initialData?.preferredProjectTypes || [],
      preferredBudgetRanges: initialData?.preferredBudgetRanges || [],
      projectScales: initialData?.projectScales || [],
      industryPreferences: initialData?.industryPreferences || [],
      projectGoals: initialData?.projectGoals || "",
      challengingProjects: initialData?.challengingProjects || "",
    },
  });

  // Reset form when initialData changes (for tab navigation repopulation)
  useEffect(() => {
    if (initialData) {
      form.reset({
        preferredProjectTypes: initialData?.preferredProjectTypes || [],
        preferredBudgetRanges: initialData?.preferredBudgetRanges || [],
        projectScales: initialData?.projectScales || [],
        industryPreferences: initialData?.industryPreferences || [],
        projectGoals: initialData?.projectGoals || "",
        challengingProjects: initialData?.challengingProjects || "",
      });
    }
  }, [initialData, form]);

  const saveMutation = useMutation({
    mutationFn: async (data: ProjectPreferencesFormData) => {
      let endpoint;
      
      // Use role-specific endpoints with fallback to current user endpoints
      if (role === QuestionnaireUserRole.DIRECTOR) {
        endpoint = directorId 
          ? `/api/directors/${directorId}/questionnaire/project-preferences`
          : `/api/directors/questionnaire/project-preferences`;
      } else if (role === QuestionnaireUserRole.EDITOR) {
        endpoint = editorId 
          ? `/api/editors/${editorId}/questionnaire/project-preferences`
          : `/api/editors/questionnaire/project-preferences`;
      } else if (role === QuestionnaireUserRole.PHOTOGRAPHER) {
        endpoint = photographerId 
          ? `/api/photographers/${photographerId}/questionnaire/project-preferences`
          : `/api/photographers/questionnaire/project-preferences`;
      } else if (role === QuestionnaireUserRole.CREATOR) {
        endpoint = creatorId 
          ? `/api/creators/${creatorId}/questionnaire/project-preferences`
          : `/api/creators/questionnaire/project-preferences`;
      } else {
        endpoint = `/api/users/${userId}/questionnaire/project-preferences`;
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
        title: "Project preferences saved",
        description: "Your project preferences have been updated",
      });
      onComplete();
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to save project preferences",
        variant: "destructive",
      });
    },
  });

  const onSubmit = async (data: ProjectPreferencesFormData) => {
    setIsSubmitting(true);
    try {
      await saveMutation.mutateAsync(data);
    } finally {
      setIsSubmitting(false);
    }
  };

  const getProjectTypes = () => {
    switch (role) {
      case QuestionnaireUserRole.CREATOR:
        return [
          { id: "ugc", label: "User-Generated Content" },
          { id: "brand-partnerships", label: "Brand Partnerships" },
          { id: "sponsored-content", label: "Sponsored Content" },
          { id: "product-reviews", label: "Product Reviews" },
          { id: "educational", label: "Educational Content" },
          { id: "entertainment", label: "Entertainment Content" },
        ];
      case QuestionnaireUserRole.PHOTOGRAPHER:
        return [
          { id: "commercial", label: "Commercial Photography" },
          { id: "fashion", label: "Fashion Photography" },
          { id: "product", label: "Product Photography" },
          { id: "lifestyle", label: "Lifestyle Photography" },
          { id: "food", label: "Food Photography" },
          { id: "event", label: "Event Photography" },
        ];
      case QuestionnaireUserRole.EDITOR:
        return [
          { id: "commercials", label: "TV Commercials" },
          { id: "social-content", label: "Social Media Content" },
          { id: "music-videos", label: "Music Videos" },
          { id: "documentaries", label: "Documentaries" },
          { id: "branded-content", label: "Branded Content" },
          { id: "web-series", label: "Web Series" },
        ];
      default:
        return [
          { id: "commercials", label: "TV Commercials" },
          { id: "branded-content", label: "Branded Content" },
          { id: "music-videos", label: "Music Videos" },
          { id: "documentaries", label: "Documentaries" },
          { id: "narrative", label: "Narrative Films" },
          { id: "social-content", label: "Social Media Content" },
        ];
    }
  };

  const getBudgetRanges = () => [
    { id: "micro", label: "Micro ($1K-$10K)" },
    { id: "small", label: "Small ($10K-$50K)" },
    { id: "medium", label: "Medium ($50K-$250K)" },
    { id: "large", label: "Large ($250K-$1M)" },
    { id: "enterprise", label: "Enterprise ($1M+)" },
  ];

  const getIndustries = () => [
    { id: "fashion", label: "Fashion & Beauty" },
    { id: "automotive", label: "Automotive" },
    { id: "tech", label: "Technology" },
    { id: "food", label: "Food & Beverage" },
    { id: "healthcare", label: "Healthcare" },
    { id: "finance", label: "Finance" },
    { id: "entertainment", label: "Entertainment" },
    { id: "gaming", label: "Gaming" },
    { id: "sports", label: "Sports & Fitness" },
    { id: "travel", label: "Travel & Tourism" },
    { id: "retail", label: "Retail" },
  ];

  const toggleSelection = (fieldName: keyof ProjectPreferencesFormData, value: string) => {
    const currentValues = form.getValues(fieldName) as string[];
    const newValues = currentValues.includes(value)
      ? currentValues.filter(v => v !== value)
      : [...currentValues, value];
    form.setValue(fieldName, newValues);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Project Preferences</CardTitle>
        <CardDescription>
          Tell us about the types of projects you're most interested in
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <FormField
              control={form.control}
              name="preferredProjectTypes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Preferred Project Types *</FormLabel>
                  <FormDescription>
                    Select the types of projects you're most interested in working on
                  </FormDescription>
                  <FormControl>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                      {getProjectTypes().map((type) => {
                        const isSelected = field.value?.includes(type.id);
                        return (
                          <Badge
                            key={type.id}
                            variant={isSelected ? "default" : "outline"}
                            className="cursor-pointer justify-center p-2 text-center"
                            onClick={() => toggleSelection("preferredProjectTypes", type.id)}
                          >
                            {type.label}
                          </Badge>
                        );
                      })}
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="preferredBudgetRanges"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Preferred Budget Ranges *</FormLabel>
                  <FormDescription>
                    Select the budget ranges you're comfortable working within
                  </FormDescription>
                  <FormControl>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                      {getBudgetRanges().map((range) => {
                        const isSelected = field.value?.includes(range.id);
                        return (
                          <Badge
                            key={range.id}
                            variant={isSelected ? "default" : "outline"}
                            className="cursor-pointer justify-center p-2 text-center"
                            onClick={() => toggleSelection("preferredBudgetRanges", range.id)}
                          >
                            {range.label}
                          </Badge>
                        );
                      })}
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="projectScales"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Project Scales *</FormLabel>
                  <FormDescription>
                    Select the scale of projects you're interested in
                  </FormDescription>
                  <FormControl>
                    <div className="grid grid-cols-2 md:grid-cols-2 gap-2">
                      {PROJECT_SCALES.map((scale) => {
                        const isSelected = field.value?.includes(scale.id);
                        return (
                          <Badge
                            key={scale.id}
                            variant={isSelected ? "default" : "outline"}
                            className="cursor-pointer justify-center p-2 text-center"
                            onClick={() => toggleSelection("projectScales", scale.id)}
                          >
                            {scale.label}
                          </Badge>
                        );
                      })}
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="industryPreferences"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Industry Preferences</FormLabel>
                  <FormDescription>
                    Select industries you have experience with or are interested in
                  </FormDescription>
                  <FormControl>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                      {getIndustries().map((industry) => {
                        const isSelected = field.value?.includes(industry.id);
                        return (
                          <Badge
                            key={industry.id}
                            variant={isSelected ? "default" : "outline"}
                            className="cursor-pointer justify-center p-2 text-center"
                            onClick={() => toggleSelection("industryPreferences", industry.id)}
                          >
                            {industry.label}
                          </Badge>
                        );
                      })}
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="projectGoals"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Project Goals *</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="What do you hope to achieve through the projects you work on?"
                      className="min-h-[100px]"
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>
                    Describe your goals and what success looks like for you
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="challengingProjects"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Challenging Projects</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Describe a challenging or rewarding project you've worked on..."
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>
                    Share an example of a project that pushed your creative boundaries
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