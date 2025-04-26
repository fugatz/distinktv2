import { useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Loader2 } from "lucide-react";
import { visualStyleOptions, influenceAspectOptions } from "./questionnaire-data";

// Define the form schema
const formSchema = z.object({
  directorId: z.number(),
  visualStyles: z.array(z.string()).min(1, "Please select at least one visual style"),
  influencingDirectors: z.array(z.string()).min(1, "Please enter at least one influencing director"),
  influenceAspects: z.array(z.string()).min(1, "Please select at least one influence aspect"),
});

type FormValues = z.infer<typeof formSchema>;

interface CreativeStyleFormProps {
  directorId: number;
  initialData?: any;
  onComplete: () => void;
}

export default function CreativeStyleForm({ directorId, initialData, onComplete }: CreativeStyleFormProps) {
  const [influencingDirectorInput, setInfluencingDirectorInput] = useState("");
  const [influencingDirectors, setInfluencingDirectors] = useState<string[]>(
    initialData?.influencingDirectors || []
  );

  // Form initialization
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      directorId,
      visualStyles: initialData?.visualStyles || [],
      influencingDirectors: initialData?.influencingDirectors || [],
      influenceAspects: initialData?.influenceAspects || [],
    },
  });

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

  // Add an influencing director
  const handleAddInfluencingDirector = () => {
    if (
      influencingDirectorInput.trim() !== "" &&
      !influencingDirectors.includes(influencingDirectorInput.trim())
    ) {
      const newDirectors = [...influencingDirectors, influencingDirectorInput.trim()];
      setInfluencingDirectors(newDirectors);
      form.setValue("influencingDirectors", newDirectors);
      setInfluencingDirectorInput("");
    }
  };

  // Remove an influencing director
  const handleRemoveInfluencingDirector = (director: string) => {
    const newDirectors = influencingDirectors.filter((d) => d !== director);
    setInfluencingDirectors(newDirectors);
    form.setValue("influencingDirectors", newDirectors);
  };

  // Handle form submission
  const onSubmit = (values: FormValues) => {
    mutation.mutate(values);
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <div className="space-y-4">
          <h3 className="text-lg font-medium">Creative Style & Influences</h3>
          <p className="text-sm text-muted-foreground">
            Tell us about your visual style and directorial influences so we can better match you with
            aligned projects.
          </p>

          {/* Visual Styles */}
          <FormField
            control={form.control}
            name="visualStyles"
            render={() => (
              <FormItem>
                <div className="mb-4">
                  <FormLabel className="text-base">Visual Styles</FormLabel>
                  <FormDescription>
                    Select the visual styles that best describe your work (select all that apply).
                  </FormDescription>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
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

          {/* Influencing Directors */}
          <div className="space-y-4">
            <FormItem>
              <FormLabel className="text-base">Influencing Directors</FormLabel>
              <FormDescription>
                Mention directors whose work has influenced your style or approach.
              </FormDescription>
              <div className="flex items-center space-x-2">
                <Input
                  value={influencingDirectorInput}
                  onChange={(e) => setInfluencingDirectorInput(e.target.value)}
                  placeholder="Enter director name"
                  className="flex-1"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleAddInfluencingDirector}
                >
                  Add
                </Button>
              </div>
              {influencingDirectors.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-3">
                  {influencingDirectors.map((director) => (
                    <div
                      key={director}
                      className="bg-secondary text-secondary-foreground px-3 py-1 rounded-full flex items-center gap-2"
                    >
                      {director}
                      <button
                        type="button"
                        onClick={() => handleRemoveInfluencingDirector(director)}
                        className="text-muted-foreground hover:text-foreground"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              )}
              {form.formState.errors.influencingDirectors && (
                <p className="text-sm font-medium text-destructive mt-2">
                  {form.formState.errors.influencingDirectors.message}
                </p>
              )}
            </FormItem>
          </div>

          {/* Influence Aspects */}
          <FormField
            control={form.control}
            name="influenceAspects"
            render={() => (
              <FormItem>
                <div className="mb-4">
                  <FormLabel className="text-base">Aspects of Influence</FormLabel>
                  <FormDescription>
                    Which aspects of their work have influenced you most? (select all that apply)
                  </FormDescription>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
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

        <div className="flex justify-end">
          <Button type="submit" disabled={mutation.isPending}>
            {mutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Save
          </Button>
        </div>
      </form>
    </Form>
  );
}