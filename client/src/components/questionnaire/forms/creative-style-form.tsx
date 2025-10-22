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
import { QuestionnaireUserRole, VISUAL_STYLES, CONTENT_NICHES, EDITING_SOFTWARE, PHOTOGRAPHY_SPECIALTIES, FormSectionProps } from "@/types/questionnaire";
import { useToast } from "@/hooks/use-toast";

const creativeStyleSchema = z.object({
  visualStyles: z.array(z.string()).min(1, "Select at least one visual style"),
  influencingDirectors: z.array(z.string()).min(3),
  influenceAspects: z.array(z.string()).min(3, "Please select at least 3 influence aspects"),
  specialties: z.array(z.string()).optional(),
  softwareProficiency: z.array(z.string()).optional(),
  styleDescription: z.string().min(10, "Please provide a brief description"),
  influences: z.string().optional(),
});

type CreativeStyleFormData = z.infer<typeof creativeStyleSchema>;

export default function CreativeStyleForm({ role, userId, directorId, editorId, photographerId, creatorId, initialData, onComplete }: FormSectionProps) {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<CreativeStyleFormData>({
    resolver: zodResolver(creativeStyleSchema),
    defaultValues: {
      visualStyles: initialData?.visualStyles || [],
      influencingDirectors: initialData?.influencingDirectors || [],
      influenceAspects: initialData?.influenceAspects || [],
      specialties: initialData?.specialties || [],
      softwareProficiency: initialData?.softwareProficiency || [],
      styleDescription: initialData?.styleDescription || "",
      influences: initialData?.influences || "",
    },
  });

  // Reset form when initialData changes (for tab navigation repopulation)
  useEffect(() => {
    if (initialData) {
      form.reset({
        visualStyles: initialData?.visualStyles || [],
        influencingDirectors: initialData?.influencingDirectors || [],
        influenceAspects: initialData?.influenceAspects || [],
        specialties: initialData?.specialties || [],
        softwareProficiency: initialData?.softwareProficiency || [],
        styleDescription: initialData?.styleDescription || "",
        influences: initialData?.influences || "",
      });
    }
  }, [initialData, form]);

  const saveMutation = useMutation({
    mutationFn: async (data: CreativeStyleFormData) => {
      let endpoint;
      
      // Use role-specific endpoints with fallback to current user endpoints
      if (role === QuestionnaireUserRole.DIRECTOR) {
        endpoint = directorId 
          ? `/api/directors/${directorId}/questionnaire/creative-style`
          : `/api/directors/questionnaire/creative-style`;
      } else if (role === QuestionnaireUserRole.EDITOR) {
        endpoint = editorId 
          ? `/api/editors/${editorId}/questionnaire/creative-style`
          : `/api/editors/questionnaire/creative-style`;
      } else if (role === QuestionnaireUserRole.PHOTOGRAPHER) {
        endpoint = photographerId 
          ? `/api/photographers/${photographerId}/questionnaire/creative-style`
          : `/api/photographers/questionnaire/creative-style`;
      } else if (role === QuestionnaireUserRole.CREATOR) {
        endpoint = creatorId 
          ? `/api/creators/${creatorId}/questionnaire/creative-style`
          : `/api/creators/questionnaire/creative-style`;
      } else {
        endpoint = `/api/users/${userId}/questionnaire/creative-style`;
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
        title: "Creative style saved",
        description: "Your creative preferences have been updated",
      });
      onComplete();
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to save creative style",
        variant: "destructive",
      });
    },
  });

  const onSubmit = async (data: CreativeStyleFormData) => {
    setIsSubmitting(true);
    console.log('🔍 Creative Style Form - Form data being submitted:', JSON.stringify(data, null, 2));
    console.log('🔍 Creative Style Form - styleDescription value:', data.styleDescription);
    console.log('🔍 Creative Style Form - influences value:', data.influences);
    console.log('🔍 Creative Style Form - visualStyles value:', data.visualStyles);
    try {
      await saveMutation.mutateAsync(data);
    } finally {
      setIsSubmitting(false);
    }
  };

  const getStyleOptions = () => {
    const commonStyles = VISUAL_STYLES.common;
    const roleSpecificStyles = VISUAL_STYLES[role] || [];
    return [...commonStyles, ...roleSpecificStyles];
  };

  const getSpecialtyOptions = () => {
    switch (role) {
      case QuestionnaireUserRole.CREATOR:
        return CONTENT_NICHES;
      case QuestionnaireUserRole.EDITOR:
        return EDITING_SOFTWARE;
      case QuestionnaireUserRole.PHOTOGRAPHER:
        return PHOTOGRAPHY_SPECIALTIES;
      default:
        return [];
    }
  };

  const toggleSelection = (fieldName: keyof CreativeStyleFormData, value: string) => {
    const currentValues = form.getValues(fieldName) as string[];
    const newValues = currentValues.includes(value)
      ? currentValues.filter(v => v !== value)
      : [...currentValues, value];
    form.setValue(fieldName, newValues);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Creative Style & Approach</CardTitle>
        <CardDescription>
          Tell us about your creative style and artistic influences
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <FormField
              control={form.control}
              name="visualStyles"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Visual Styles *</FormLabel>
                  <FormDescription>
                    Select the visual styles that best describe your work (select multiple)
                  </FormDescription>
                  <FormControl>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                      {getStyleOptions().map((style) => {
                        const isSelected = field.value?.includes(style.id);
                        return (
                          <Badge
                            key={style.id}
                            variant={isSelected ? "default" : "outline"}
                            className="cursor-pointer justify-center p-2 text-center"
                            onClick={() => toggleSelection("visualStyles", style.id)}
                          >
                            {style.label}
                          </Badge>
                        );
                      })}
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {getSpecialtyOptions().length > 0 && (
              <FormField
                control={form.control}
                name="specialties"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      {role === QuestionnaireUserRole.CREATOR && "Content Niches"}
                      {role === QuestionnaireUserRole.EDITOR && "Software Proficiency"}
                      {role === QuestionnaireUserRole.PHOTOGRAPHER && "Photography Specialties"}
                    </FormLabel>
                    <FormDescription>
                      Select your areas of expertise
                    </FormDescription>
                    <FormControl>
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                        {getSpecialtyOptions().map((specialty) => {
                          const isSelected = field.value?.includes(specialty.id);
                          return (
                            <Badge
                              key={specialty.id}
                              variant={isSelected ? "default" : "outline"}
                              className="cursor-pointer justify-center p-2 text-center"
                              onClick={() => toggleSelection("specialties", specialty.id)}
                            >
                              {specialty.label}
                            </Badge>
                          );
                        })}
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            {/* Creative Influences */}
            <FormField
              control={form.control}
              name="influencingDirectors"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Creative Influences * (Select up to 3)</FormLabel>
                  <FormDescription>
                    Select up to 3 individuals who have influenced your creative style. These can include directors, artists, performers, designers, writers, or any creative talent whose work inspires you.
                  </FormDescription>
                  <FormControl>
                    <div className="space-y-2">
                      {Array.from({ length: 3 }, (_, index) => (
                        <input
                          key={index}
                          type="text"
                          placeholder={`Influence ${index + 1}`}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                          value={field.value[index] || ''}
                          onChange={(e) => {
                            const newDirectors = [...field.value];
                            newDirectors[index] = e.target.value;
                            field.onChange(newDirectors);
                          }}
                        />
                      ))}
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Influence Aspects */}
            <FormField
              control={form.control}
              name="influenceAspects"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Influence Aspects * (Select 3)</FormLabel>
                  <FormDescription>
                    Select 3 aspects that you draw inspiration from in other creative professionals' work
                  </FormDescription>
                  <FormControl>
                    <div className="grid grid-cols-2 gap-2">
                      {[
                        "Visual composition",
                        "Storytelling approach", 
                        "Working with actors",
                        "Editing style",
                        "Use of music/sound",
                        "Production design",
                        "Technical innovation",
                        "Conceptual thinking"
                      ].map((aspect) => (
                        <div key={aspect} className="flex items-center space-x-2">
                          <input
                            type="checkbox"
                            id={aspect}
                            checked={field.value.includes(aspect)}
                            onChange={(e) => {
                              if (e.target.checked) {
                                field.onChange([...field.value, aspect]);
                              } else {
                                field.onChange(field.value.filter(v => v !== aspect));
                              }
                            }}
                            className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                          />
                          <label htmlFor={aspect} className="text-sm font-medium">
                            {aspect}
                          </label>
                        </div>
                      ))}
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="styleDescription"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Style Description *</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Describe your creative style and approach in your own words..."
                      className="min-h-[100px]"
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>
                    Tell us about your unique creative approach and what sets your work apart
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="influences"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Creative Influences</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Who or what inspires your creative work? (directors, artists, brands, etc.)"
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>
                    Share your creative inspirations and influences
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