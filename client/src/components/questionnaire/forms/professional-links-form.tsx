import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { QuestionnaireUserRole, FormSectionProps } from "@/types/questionnaire";
import { useToast } from "@/hooks/use-toast";
import { X } from "lucide-react";
import { useFormState } from "../form-state-context";

interface Tag {
  id: number;
  name: string;
  category: string;
  type: string;
}

const professionalLinksSchema = z.object({
  website: z.string().url().optional().or(z.literal("")),
  instagram: z.string().optional(),
  tiktok: z.string().optional(),
  youtube: z.string().optional(),
  linkedin: z.string().optional(),
  notableBrands: z.string().optional(),
  awardsRecognition: z.string().optional(),
  selectedAwards: z.array(z.string()).optional(),
});

type ProfessionalLinksFormData = z.infer<typeof professionalLinksSchema>;

export default function ProfessionalLinksForm({ role, userId, directorId, editorId, photographerId, creatorId, initialData, onComplete }: FormSectionProps) {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Get form state context to persist data between tab switches
  const { getFormData, updateFormData } = useFormState();

  // Fetch award tags from database
  const { data: allTags = [], isLoading: tagsLoading } = useQuery({
    queryKey: ['/api/tags'],
    queryFn: () => apiRequest('GET', '/api/tags')
  });

  // Filter to get only Awards category tags (role-based filtering is handled by the API) and add "Other" option
  const awardTags = [
    ...allTags.filter((tag: Tag) => tag.category === 'Awards').map((tag: Tag) => tag.name),
    "Other"
  ];

  // Get persisted form data and merge with initial data
  const persistedData = getFormData('professionalLinks');
  const mergedData = { ...initialData, ...persistedData };

  const form = useForm<ProfessionalLinksFormData>({
    resolver: zodResolver(professionalLinksSchema),
    defaultValues: {
      website: mergedData?.website || "",
      instagram: mergedData?.instagram || "",
      tiktok: mergedData?.tiktok || "",
      youtube: mergedData?.youtube || "",
      linkedin: mergedData?.linkedin || "",
      notableBrands: mergedData?.notableBrands || "",
      awardsRecognition: mergedData?.awardsRecognition || "",
      selectedAwards: mergedData?.selectedAwards || [],
    },
  });

  // Reset form when initialData changes (for tab navigation repopulation)
  useEffect(() => {
    if (initialData) {
      const mergedData = { ...initialData, ...getFormData('professionalLinks') };
      form.reset({
        website: mergedData?.website || "",
        instagram: mergedData?.instagram || "",
        tiktok: mergedData?.tiktok || "",
        youtube: mergedData?.youtube || "",
        linkedin: mergedData?.linkedin || "",
        notableBrands: mergedData?.notableBrands || "",
        awardsRecognition: mergedData?.awardsRecognition || "",
        selectedAwards: mergedData?.selectedAwards || [],
      });
    }
  }, [initialData, getFormData, form]);

  // Watch form changes and persist to context
  const watchedValues = form.watch();
  useEffect(() => {
    updateFormData('professionalLinks', watchedValues);
  }, [watchedValues, updateFormData]);

  const selectedAwards = form.watch("selectedAwards") || [];

  const handleAwardToggle = (award: string) => {
    const currentAwards = form.getValues("selectedAwards") || [];
    const isSelected = currentAwards.includes(award);
    
    if (isSelected) {
      const newAwards = currentAwards.filter(a => a !== award);
      form.setValue("selectedAwards", newAwards);
      // Immediately persist to form context
      updateFormData('professionalLinks', { ...form.getValues(), selectedAwards: newAwards });
    } else {
      const newAwards = [...currentAwards, award];
      form.setValue("selectedAwards", newAwards);
      // Immediately persist to form context
      updateFormData('professionalLinks', { ...form.getValues(), selectedAwards: newAwards });
    }
  };

  const saveMutation = useMutation({
    mutationFn: async (data: ProfessionalLinksFormData) => {
      let endpoint;
      
      // Use role-specific endpoints with fallback to current user endpoints
      if (role === QuestionnaireUserRole.DIRECTOR) {
        endpoint = directorId 
          ? `/api/directors/${directorId}/questionnaire/professional-links`
          : `/api/directors/questionnaire/professional-links`;
      } else if (role === QuestionnaireUserRole.EDITOR) {
        endpoint = editorId 
          ? `/api/editors/${editorId}/questionnaire/professional-links`
          : `/api/editors/questionnaire/professional-links`;
      } else if (role === QuestionnaireUserRole.PHOTOGRAPHER) {
        endpoint = photographerId 
          ? `/api/photographers/${photographerId}/questionnaire/professional-links`
          : `/api/photographers/questionnaire/professional-links`;
      } else if (role === QuestionnaireUserRole.CREATOR) {
        endpoint = creatorId 
          ? `/api/creators/${creatorId}/questionnaire/professional-links`
          : `/api/creators/questionnaire/professional-links`;
      } else {
        endpoint = `/api/users/${userId}/questionnaire/professional-links`;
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
        title: "Professional links saved",
        description: "Your portfolio information has been updated",
      });
      onComplete();
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to save professional links",
        variant: "destructive",
      });
    },
  });

  const onSubmit = async (data: ProfessionalLinksFormData) => {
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
        <CardTitle>Professional Links & Portfolio</CardTitle>
        <CardDescription>
          Share your online presence and notable work
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <FormField
              control={form.control}
              name="website"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Personal Website/Portfolio</FormLabel>
                  <FormControl>
                    <Input placeholder="https://yourwebsite.com" {...field} />
                  </FormControl>
                  <FormDescription>
                    Your main portfolio or personal website
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="instagram"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Instagram</FormLabel>
                    <FormControl>
                      <Input placeholder="@username or full URL" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="linkedin"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>LinkedIn</FormLabel>
                    <FormControl>
                      <Input placeholder="LinkedIn profile URL" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {role === QuestionnaireUserRole.CREATOR && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="tiktok"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>TikTok</FormLabel>
                      <FormControl>
                        <Input placeholder="@username or full URL" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="youtube"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>YouTube</FormLabel>
                      <FormControl>
                        <Input placeholder="Channel URL" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            )}

            <FormField
              control={form.control}
              name="notableBrands"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Notable Brands/Clients</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="List significant brands or clients you've worked with..."
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>
                    Mention any well-known brands, agencies, or clients
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="space-y-4">
              <FormField
                control={form.control}
                name="selectedAwards"
                render={() => (
                  <FormItem>
                    <FormLabel>Awards & Recognition</FormLabel>
                    <FormDescription>
                      Select any awards, festivals, or industry recognition you've received
                    </FormDescription>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-2 mt-3">
                      {tagsLoading ? (
                        <div className="col-span-full text-center text-sm text-muted-foreground">
                          Loading award options...
                        </div>
                      ) : awardTags.length === 0 ? (
                        <div className="col-span-full text-center text-sm text-muted-foreground">
                          No award options available
                        </div>
                      ) : (
                        awardTags.map((award) => {
                          const isSelected = selectedAwards.includes(award);
                          return (
                            <Button
                              key={award}
                              type="button"
                              variant={isSelected ? "default" : "outline"}
                              size="sm"
                              className="justify-start text-left h-auto py-2 px-3"
                              onClick={() => handleAwardToggle(award)}
                            >
                              {award}
                              {isSelected && (
                                <X className="ml-2 h-3 w-3" />
                              )}
                            </Button>
                          );
                        })
                      )}
                    </div>
                    {selectedAwards.length > 0 && (
                      <div className="mt-3">
                        <p className="text-sm text-muted-foreground mb-2">Selected awards:</p>
                        <div className="flex flex-wrap gap-1">
                          {selectedAwards.map((award) => (
                            <Badge key={award} variant="secondary" className="text-xs">
                              {award}
                              <button
                                type="button"
                                onClick={() => handleAwardToggle(award)}
                                className="ml-1 hover:bg-red-500 hover:text-white rounded-full"
                              >
                                <X className="h-3 w-3" />
                              </button>
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="awardsRecognition"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Additional Awards & Recognition Details</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Provide more details about your awards, recognition, or other achievements..."
                        {...field}
                      />
                    </FormControl>
                    <FormDescription>
                      Include specific details, years, or any other awards not listed above
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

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