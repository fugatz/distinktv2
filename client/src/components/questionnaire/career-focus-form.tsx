import { useState, useEffect } from "react";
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
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Card, CardContent } from "@/components/ui/card";
import { Loader2 } from "lucide-react";
import { careerFocusOptions, projectScaleOptions } from "./questionnaire-data";

// Define the form schema
const formSchema = z.object({
  directorId: z.number(),
  developmentAreas: z.array(z.string()).min(1, "Please select at least one development area"),
  projectScalePreference: z.string({ required_error: "Please select a project scale preference" }),
});

type FormValues = z.infer<typeof formSchema>;

interface CareerFocusFormProps {
  directorId: number;
  initialData?: any;
  onComplete: () => void;
}

export default function CareerFocusForm({
  directorId,
  initialData,
  onComplete,
}: CareerFocusFormProps) {
  // Form initialization
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      directorId,
      developmentAreas: initialData?.developmentAreas || [],
      projectScalePreference: initialData?.projectScalePreference || "",
    },
  });

  // Reset form when initialData changes (for form repopulation)
  useEffect(() => {
    if (initialData) {
      form.reset({
        directorId,
        developmentAreas: initialData.developmentAreas || [],
        projectScalePreference: initialData.projectScalePreference || "",
      });
    }
  }, [initialData, form, directorId]);

  // Submit mutation
  const mutation = useMutation({
    mutationFn: async (values: FormValues) => {
      const res = await apiRequest(
        "POST",
        `/api/directors/${directorId}/questionnaire/career-focus`,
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

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <div className="space-y-6">
          <h3 className="text-lg font-medium">Career Focus</h3>
          <p className="text-sm text-muted-foreground">
            Tell us about your career goals and project scale preferences so we can match you with
            appropriate opportunities.
          </p>

          {/* Development Areas */}
          <FormField
            control={form.control}
            name="developmentAreas"
            render={() => (
              <FormItem>
                <div className="mb-4">
                  <FormLabel className="text-base">Development Goals</FormLabel>
                  <FormDescription>
                    Which areas are you currently focusing on developing in your career? (select all that apply)
                  </FormDescription>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {careerFocusOptions.map((area) => (
                    <FormField
                      key={area}
                      control={form.control}
                      name="developmentAreas"
                      render={({ field }) => {
                        return (
                          <FormItem
                            key={area}
                            className="flex flex-row items-start space-x-3 space-y-0"
                          >
                            <FormControl>
                              <Checkbox
                                checked={field.value?.includes(area)}
                                onCheckedChange={(checked) => {
                                  return checked
                                    ? field.onChange([...field.value, area])
                                    : field.onChange(
                                        field.value?.filter((value) => value !== area)
                                      );
                                }}
                              />
                            </FormControl>
                            <FormLabel className="font-normal cursor-pointer">
                              {area}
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

          {/* Project Scale Preference */}
          <FormField
            control={form.control}
            name="projectScalePreference"
            render={({ field }) => (
              <FormItem className="space-y-3">
                <FormLabel className="text-base">Project Scale Preference</FormLabel>
                <FormDescription>
                  What scale of projects are you most interested in working on?
                </FormDescription>
                <FormControl>
                  <RadioGroup
                    onValueChange={field.onChange}
                    defaultValue={field.value}
                    className="space-y-3"
                  >
                    {projectScaleOptions.map((scale) => (
                      <Card key={scale} className={field.value === scale ? "border-primary" : ""}>
                        <CardContent className="p-4">
                          <FormItem className="flex items-center space-x-3 space-y-0">
                            <FormControl>
                              <RadioGroupItem value={scale} />
                            </FormControl>
                            <FormLabel className="font-normal cursor-pointer">{scale}</FormLabel>
                          </FormItem>
                        </CardContent>
                      </Card>
                    ))}
                  </RadioGroup>
                </FormControl>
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