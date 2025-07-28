import { useState, useEffect, forwardRef, useImperativeHandle } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Loader2 } from "lucide-react";
import {
  visualStyleOptions,
  visualInfluenceOptions,
  narrativeApproachOptions,
  colorPaletteOptions,
  influenceAspectOptions,
} from "./questionnaire-data";

// Define the form schema
const formSchema = z.object({
  directorId: z.number(),
  visualStyles: z.array(z.string()).min(1, "Please select at least one visual style"),
  visualInfluences: z.array(z.string()).min(1, "Please select at least one visual influence"),
  narrativeApproaches: z.array(z.string()).min(1, "Please select at least one narrative approach"),
  colorPalettes: z.array(z.string()).min(1, "Please select at least one color palette preference"),
  referenceLinks: z.string().optional(),
  // Required fields from database schema
  influencingDirectors: z.array(z.string()).min(1, "Please enter at least one influencing director"),
  influenceAspects: z.array(z.string()).min(1, "Please select at least one influence aspect"),
});

type FormValues = z.infer<typeof formSchema>;

interface CreativeStyleFormProps {
  directorId: number;
  initialData?: any;
  onComplete: () => void;
}

export interface CreativeStyleFormRef {
  submitForm: () => Promise<boolean>;
}

const CreativeStyleForm = forwardRef<CreativeStyleFormRef, CreativeStyleFormProps>(
  function CreativeStyleForm(props, ref) {
    const { directorId, initialData, onComplete } = props;
    
    // Debug initial data
    console.log("Creative Style initialData:", initialData);
    
    // Form initialization
    const form = useForm<FormValues>({
      resolver: zodResolver(formSchema),
      defaultValues: {
        directorId,
        visualStyles: initialData?.visualStyles || [],
        visualInfluences: initialData?.visualInfluences || [],
        narrativeApproaches: initialData?.narrativeApproaches || [],
        colorPalettes: initialData?.colorPalettes || [],
        referenceLinks: initialData?.referenceLinks || "",
        // Initialize the missing required fields
        influencingDirectors: initialData?.influencingDirectors || [],
        influenceAspects: initialData?.influenceAspects || [],
      },
    });

    // Reset form when initialData changes to ensure proper repopulation
    useEffect(() => {
      if (initialData) {
        form.reset({
          directorId,
          visualStyles: initialData?.visualStyles || [],
          visualInfluences: initialData?.visualInfluences || [],
          narrativeApproaches: initialData?.narrativeApproaches || [],
          colorPalettes: initialData?.colorPalettes || [],
          referenceLinks: initialData?.referenceLinks || "",
          influencingDirectors: initialData?.influencingDirectors || [],
          influenceAspects: initialData?.influenceAspects || [],
        });
      }
    }, [initialData, form, directorId]);

    // Submit mutation
    const mutation = useMutation({
      mutationFn: async (values: FormValues) => {
        const res = await apiRequest(
          "POST",
          `/api/directors/${directorId}/questionnaire/creative-style`,
          values
        );
        return res.json();
      },
      onSuccess: () => {
        onComplete();
      },
    });

    // Handle form submission
    const onSubmit = (values: FormValues) => {
      mutation.mutate(values);
    };
    
    // Expose the submitForm method via ref
    useImperativeHandle(ref, () => ({
      submitForm: async () => {
        const isValid = await form.trigger();
        if (isValid) {
          const values = form.getValues();
          mutation.mutate(values);
          return true;
        }
        return false;
      }
    }));

    return (
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <div className="space-y-6">
            {/* Visual Styles */}
            <FormField
              control={form.control}
              name="visualStyles"
              render={() => (
                <FormItem>
                  <div className="mb-4">
                    <FormLabel className="text-base">Visual Styles</FormLabel>
                    <FormDescription>
                      Select the visual styles that best represent your work (select all that apply).
                    </FormDescription>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {visualStyleOptions.map((style) => (
                      <FormField
                        key={style}
                        control={form.control}
                        name="visualStyles"
                        render={({ field }) => {
                          return (
                            <FormItem
                              key={style}
                              className="flex flex-row items-start space-x-3 space-y-0"
                            >
                              <FormControl>
                                <Checkbox
                                  checked={field.value?.includes(style)}
                                  onCheckedChange={(checked) => {
                                    return checked
                                      ? field.onChange([...field.value, style])
                                      : field.onChange(
                                          field.value?.filter((value) => value !== style)
                                        );
                                  }}
                                />
                              </FormControl>
                              <FormLabel className="font-normal cursor-pointer">
                                {style}
                              </FormLabel>
                            </FormItem>
                          );
                        }}
                      />
                    ))}
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Visual Influences */}
            <FormField
              control={form.control}
              name="visualInfluences"
              render={() => (
                <FormItem>
                  <div className="mb-4">
                    <FormLabel className="text-base">Visual Influences</FormLabel>
                    <FormDescription>
                      What sources influence your visual direction? (select all that apply)
                    </FormDescription>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {visualInfluenceOptions.map((influence) => (
                      <FormField
                        key={influence}
                        control={form.control}
                        name="visualInfluences"
                        render={({ field }) => {
                          return (
                            <FormItem
                              key={influence}
                              className="flex flex-row items-start space-x-3 space-y-0"
                            >
                              <FormControl>
                                <Checkbox
                                  checked={field.value?.includes(influence)}
                                  onCheckedChange={(checked) => {
                                    return checked
                                      ? field.onChange([...field.value, influence])
                                      : field.onChange(
                                          field.value?.filter((value) => value !== influence)
                                        );
                                  }}
                                />
                              </FormControl>
                              <FormLabel className="font-normal cursor-pointer">
                                {influence}
                              </FormLabel>
                            </FormItem>
                          );
                        }}
                      />
                    ))}
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Narrative Approaches */}
            <FormField
              control={form.control}
              name="narrativeApproaches"
              render={() => (
                <FormItem>
                  <div className="mb-4">
                    <FormLabel className="text-base">Narrative Approaches</FormLabel>
                    <FormDescription>
                      How do you approach storytelling in your work? (select all that apply)
                    </FormDescription>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {narrativeApproachOptions.map((approach) => (
                      <FormField
                        key={approach}
                        control={form.control}
                        name="narrativeApproaches"
                        render={({ field }) => {
                          return (
                            <FormItem
                              key={approach}
                              className="flex flex-row items-start space-x-3 space-y-0"
                            >
                              <FormControl>
                                <Checkbox
                                  checked={field.value?.includes(approach)}
                                  onCheckedChange={(checked) => {
                                    return checked
                                      ? field.onChange([...field.value, approach])
                                      : field.onChange(
                                          field.value?.filter((value) => value !== approach)
                                        );
                                  }}
                                />
                              </FormControl>
                              <FormLabel className="font-normal cursor-pointer">
                                {approach}
                              </FormLabel>
                            </FormItem>
                          );
                        }}
                      />
                    ))}
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Color Palettes */}
            <FormField
              control={form.control}
              name="colorPalettes"
              render={() => (
                <FormItem>
                  <div className="mb-4">
                    <FormLabel className="text-base">Color Palette Preferences</FormLabel>
                    <FormDescription>
                      What color approaches do you prefer in your work? (select all that apply)
                    </FormDescription>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {colorPaletteOptions.map((palette) => (
                      <FormField
                        key={palette}
                        control={form.control}
                        name="colorPalettes"
                        render={({ field }) => {
                          return (
                            <FormItem
                              key={palette}
                              className="flex flex-row items-start space-x-3 space-y-0"
                            >
                              <FormControl>
                                <Checkbox
                                  checked={field.value?.includes(palette)}
                                  onCheckedChange={(checked) => {
                                    return checked
                                      ? field.onChange([...field.value, palette])
                                      : field.onChange(
                                          field.value?.filter((value) => value !== palette)
                                        );
                                  }}
                                />
                              </FormControl>
                              <FormLabel className="font-normal cursor-pointer">
                                {palette}
                              </FormLabel>
                            </FormItem>
                          );
                        }}
                      />
                    ))}
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Reference Links */}
            <FormField
              control={form.control}
              name="referenceLinks"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Reference Links</FormLabel>
                  <FormDescription>
                    Share links to external influences or mood boards (optional). Separate multiple links with commas.
                  </FormDescription>
                  <FormControl>
                    <Textarea
                      placeholder="https://example.com/reference1, https://example.com/reference2"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            {/* Creative Influences */}
            <FormField
              control={form.control}
              name="influencingDirectors"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Creative Influences</FormLabel>
                  <FormDescription>
                    List creative professionals whose work has influenced your style. These can include directors, artists, performers, designers, writers, or any creative talent. Separate names with commas.
                  </FormDescription>
                  <FormControl>
                    <Textarea
                      placeholder="Stanley Kubrick, Wes Anderson, Vivian Maier, David Carson, Maya Angelou"
                      value={field.value.join(", ")}
                      onChange={(e) => {
                        // Store the raw text value directly to allow typing with spaces
                        const value = e.target.value;
                        
                        // Only split by commas when submitting
                        if (value.includes(",")) {
                          field.onChange(
                            value.split(",").map(item => item.trim()).filter(Boolean)
                          );
                        } else {
                          // When no commas, treat as a single name or a name being typed
                          field.onChange(value ? [value] : []);
                        }
                      }}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            {/* Influence Aspects */}
            <FormField
              control={form.control}
              name="influenceAspects"
              render={() => (
                <FormItem>
                  <div className="mb-4">
                    <FormLabel className="text-base">Influence Aspects</FormLabel>
                    <FormDescription>
                      Which aspects of other creative professionals' work has most influenced you? (select all that apply)
                    </FormDescription>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {influenceAspectOptions.map((aspect) => (
                      <FormField
                        key={aspect}
                        control={form.control}
                        name="influenceAspects"
                        render={({ field }) => {
                          return (
                            <FormItem
                              key={aspect}
                              className="flex flex-row items-start space-x-3 space-y-0"
                            >
                              <FormControl>
                                <Checkbox
                                  checked={field.value?.includes(aspect)}
                                  onCheckedChange={(checked) => {
                                    return checked
                                      ? field.onChange([...field.value, aspect])
                                      : field.onChange(
                                          field.value?.filter((value) => value !== aspect)
                                        );
                                  }}
                                />
                              </FormControl>
                              <FormLabel className="font-normal cursor-pointer">
                                {aspect}
                              </FormLabel>
                            </FormItem>
                          );
                        }}
                      />
                    ))}
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          {/* Removed Save button - using parent component navigation */}
        </form>
      </Form>
    );
  }
);

export default CreativeStyleForm;