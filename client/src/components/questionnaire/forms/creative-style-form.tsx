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
import { Badge } from "@/components/ui/badge";
import { QuestionnaireUserRole, VISUAL_STYLES, CONTENT_NICHES, EDITING_SOFTWARE, PHOTOGRAPHY_SPECIALTIES, FormSectionProps } from "@/types/questionnaire";
import { useToast } from "@/hooks/use-toast";

const creativeStyleSchema = z.object({
  visualStyles: z.array(z.string()).min(1, "Select at least one visual style"),
  specialties: z.array(z.string()).optional(),
  softwareProficiency: z.array(z.string()).optional(),
  styleDescription: z.string().min(10, "Please provide a brief description"),
  influences: z.string().optional(),
});

type CreativeStyleFormData = z.infer<typeof creativeStyleSchema>;

export default function CreativeStyleForm({ role, userId, directorId, initialData, onComplete }: FormSectionProps) {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<CreativeStyleFormData>({
    resolver: zodResolver(creativeStyleSchema),
    defaultValues: {
      visualStyles: initialData?.visualStyles || [],
      specialties: initialData?.specialties || [],
      softwareProficiency: initialData?.softwareProficiency || [],
      styleDescription: initialData?.styleDescription || "",
      influences: initialData?.influences || "",
    },
  });

  const saveMutation = useMutation({
    mutationFn: async (data: CreativeStyleFormData) => {
      const endpoint = role === QuestionnaireUserRole.DIRECTOR && directorId
        ? `/api/directors/${directorId}/questionnaire/creative-style`
        : `/api/users/${userId}/questionnaire/creative-style`;
        
      const res = await apiRequest("POST", endpoint, { ...data, role });
      if (!res.ok) throw new Error("Failed to save creative style");
      return await res.json();
    },
    onSuccess: () => {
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