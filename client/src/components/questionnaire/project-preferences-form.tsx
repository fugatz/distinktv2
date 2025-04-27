import { useState, forwardRef, useImperativeHandle } from "react";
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
import { 
  Card, 
  CardContent
} from "@/components/ui/card";
import { Loader2, ChevronUp, ChevronDown } from "lucide-react";
import { 
  projectTypeOptions, 
  projectAvoidanceOptions, 
  productionScenarioOptions 
} from "./questionnaire-data";

// Define the form schema
const formSchema = z.object({
  directorId: z.number(),
  projectTypeRankings: z.record(z.string(), z.number()),
  projectTypesAvoid: z.array(z.string()),
  productionScenarios: z.array(z.string()).min(1, "Please select at least one production scenario"),
});

type FormValues = z.infer<typeof formSchema>;

// Define the ref interface
export interface ProjectPreferencesFormRef {
  submitForm: () => Promise<boolean>;
}

interface ProjectPreferencesFormProps {
  directorId: number;
  initialData?: any;
  onComplete: () => void;
}

// Use named function for forwardRef to help with debugging
const ProjectPreferencesForm = forwardRef<ProjectPreferencesFormRef, ProjectPreferencesFormProps>(
  function ProjectPreferencesForm(props, ref) {
    const { directorId, initialData, onComplete } = props;
    
    // Set up ranked project types
    const [projectTypeRankings, setProjectTypeRankings] = useState<Record<string, number>>(() => {
      if (initialData?.projectTypeRankings) {
        return initialData.projectTypeRankings;
      }
      
      // Initialize with default rankings
      const defaultRankings: Record<string, number> = {};
      projectTypeOptions.forEach((type, index) => {
        defaultRankings[type] = index + 1;
      });
      return defaultRankings;
    });

    // Form initialization
    const form = useForm<FormValues>({
      resolver: zodResolver(formSchema),
      defaultValues: {
        directorId,
        projectTypeRankings: initialData?.projectTypeRankings || {},
        projectTypesAvoid: initialData?.projectTypesAvoid || [],
        productionScenarios: initialData?.productionScenarios || [],
      },
    });

    // Submit mutation
    const mutation = useMutation({
      mutationFn: async (values: FormValues) => {
        const res = await apiRequest(
          "POST",
          `/api/directors/${directorId}/questionnaire/project-preferences`,
          values
        );
        return res.json();
      },
      onSuccess: () => {
        onComplete();
      },
    });

    // Expose submitForm method via ref
    useImperativeHandle(ref, () => ({
      submitForm: async () => {
        // Trigger form validation
        const isValid = await form.trigger();
        if (isValid) {
          // Get form values and submit
          const values = form.getValues();
          // Make sure to include the current rankings
          values.projectTypeRankings = projectTypeRankings;
          mutation.mutate(values);
        }
        return isValid;
      }
    }));

    // Reorder project types
    const moveProjectType = (type: string, direction: "up" | "down") => {
      const currentRank = projectTypeRankings[type];
      let swapType: string | null = null;
      let swapRank: number | null = null;
      
      // Find the type to swap ranks with
      Object.entries(projectTypeRankings).forEach(([key, rank]) => {
        if (direction === "up" && rank === currentRank - 1) {
          swapType = key;
          swapRank = rank;
        } else if (direction === "down" && rank === currentRank + 1) {
          swapType = key;
          swapRank = rank;
        }
      });
      
      if (swapType && swapRank !== null) {
        const newRankings = { ...projectTypeRankings };
        newRankings[type] = swapRank;
        newRankings[swapType] = currentRank;
        setProjectTypeRankings(newRankings);
        form.setValue("projectTypeRankings", newRankings);
      }
    };

    // Get sorted project types by ranking
    const sortedProjectTypes = Object.entries(projectTypeRankings)
      .sort(([, rankA], [, rankB]) => rankA - rankB)
      .map(([type]) => type);

    // Handle form submission
    const onSubmit = (values: FormValues) => {
      // Make sure to include the current rankings
      values.projectTypeRankings = projectTypeRankings;
      mutation.mutate(values);
    };

    return (
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <div className="space-y-4">
            <h3 className="text-lg font-medium">Project Preferences</h3>
            <p className="text-sm text-muted-foreground">
              Tell us about the types of projects you prefer to work on and which ones you'd rather avoid.
            </p>

            {/* Project Type Rankings */}
            <div className="space-y-4">
              <div className="mb-2">
                <FormLabel className="text-base">Project Type Preferences</FormLabel>
                <FormDescription>
                  Rank these project types by your preference (drag to reorder).
                </FormDescription>
              </div>

              <Card>
                <CardContent className="p-4">
                  <ul className="space-y-2">
                    {sortedProjectTypes.map((type) => (
                      <li
                        key={type}
                        className="flex items-center justify-between p-3 bg-muted rounded-md"
                      >
                        <span className="font-medium">{type}</span>
                        <div className="flex gap-2">
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            disabled={projectTypeRankings[type] === 1}
                            onClick={() => moveProjectType(type, "up")}
                          >
                            <ChevronUp className="h-4 w-4" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            disabled={projectTypeRankings[type] === sortedProjectTypes.length}
                            onClick={() => moveProjectType(type, "down")}
                          >
                            <ChevronDown className="h-4 w-4" />
                          </Button>
                        </div>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            </div>

            {/* Project Types to Avoid */}
            <FormField
              control={form.control}
              name="projectTypesAvoid"
              render={() => (
                <FormItem>
                  <div className="mb-4">
                    <FormLabel className="text-base">Project Types to Avoid</FormLabel>
                    <FormDescription>
                      Select project types you prefer to avoid (if any).
                    </FormDescription>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {projectAvoidanceOptions.map((type) => (
                      <FormField
                        key={type}
                        control={form.control}
                        name="projectTypesAvoid"
                        render={({ field }) => {
                          return (
                            <FormItem
                              key={type}
                              className="flex flex-row items-start space-x-3 space-y-0"
                            >
                              <FormControl>
                                <Checkbox
                                  checked={field.value?.includes(type)}
                                  onCheckedChange={(checked) => {
                                    return checked
                                      ? field.onChange([...field.value, type])
                                      : field.onChange(
                                          field.value?.filter((value) => value !== type)
                                        );
                                  }}
                                />
                              </FormControl>
                              <FormLabel className="font-normal cursor-pointer">
                                {type}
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

            {/* Production Scenarios */}
            <FormField
              control={form.control}
              name="productionScenarios"
              render={() => (
                <FormItem>
                  <div className="mb-4">
                    <FormLabel className="text-base">Production Scenarios</FormLabel>
                    <FormDescription>
                      Which production scenarios do you excel in? (select all that apply)
                    </FormDescription>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {productionScenarioOptions.map((scenario) => (
                      <FormField
                        key={scenario}
                        control={form.control}
                        name="productionScenarios"
                        render={({ field }) => {
                          return (
                            <FormItem
                              key={scenario}
                              className="flex flex-row items-start space-x-3 space-y-0"
                            >
                              <FormControl>
                                <Checkbox
                                  checked={field.value?.includes(scenario)}
                                  onCheckedChange={(checked) => {
                                    return checked
                                      ? field.onChange([...field.value, scenario])
                                      : field.onChange(
                                          field.value?.filter((value) => value !== scenario)
                                        );
                                  }}
                                />
                              </FormControl>
                              <FormLabel className="font-normal cursor-pointer">
                                {scenario}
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
);

export default ProjectPreferencesForm;