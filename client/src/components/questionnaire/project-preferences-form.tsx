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
import { Loader2, GripVertical } from "lucide-react";
import { 
  projectTypeOptions, 
  projectAvoidanceOptions, 
  productionScenarioOptions 
} from "./questionnaire-data";
import { DragDropContext, Droppable, Draggable, DropResult } from "react-beautiful-dnd";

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

    // Get sorted project types by ranking
    const sortedProjectTypes = Object.entries(projectTypeRankings)
      .sort(([, rankA], [, rankB]) => rankA - rankB)
      .map(([type]) => type);
      
    // Handle drag end for reordering
    const handleDragEnd = (result: DropResult) => {
      const { destination, source } = result;
      
      // If dropped outside the list or at the same position
      if (!destination || destination.index === source.index) {
        return;
      }
      
      // Create a new array of sorted project types
      const newOrderedTypes = Array.from(sortedProjectTypes);
      // Remove the dragged item
      const [removed] = newOrderedTypes.splice(source.index, 1);
      // Insert at the new position
      newOrderedTypes.splice(destination.index, 0, removed);
      
      // Create a new rankings object based on the new order
      const newRankings: Record<string, number> = {};
      newOrderedTypes.forEach((type, index) => {
        newRankings[type] = index + 1;
      });
      
      // Update state and form
      setProjectTypeRankings(newRankings);
      form.setValue("projectTypeRankings", newRankings);
    };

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
                  <DragDropContext onDragEnd={handleDragEnd}>
                    <Droppable droppableId="project-types">
                      {(provided) => (
                        <ul 
                          className="space-y-2"
                          {...provided.droppableProps}
                          ref={provided.innerRef}
                        >
                          {sortedProjectTypes.map((type, index) => (
                            <Draggable key={type} draggableId={type} index={index}>
                              {(provided, snapshot) => (
                                <li
                                  ref={provided.innerRef}
                                  {...provided.draggableProps}
                                  className={`flex items-center justify-between p-3 rounded-md ${
                                    snapshot.isDragging 
                                      ? "bg-accent" 
                                      : "bg-muted"
                                  }`}
                                >
                                  <div className="flex items-center space-x-3">
                                    <div
                                      {...provided.dragHandleProps}
                                      className="cursor-grab touch-manipulation"
                                    >
                                      <GripVertical className="h-5 w-5 text-muted-foreground" />
                                    </div>
                                    <span className="font-medium">
                                      {type}
                                    </span>
                                  </div>
                                  <div className="text-sm text-muted-foreground">
                                    #{projectTypeRankings[type]}
                                  </div>
                                </li>
                              )}
                            </Draggable>
                          ))}
                          {provided.placeholder}
                        </ul>
                      )}
                    </Droppable>
                  </DragDropContext>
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

          {/* Removed Save button - using parent component navigation */}
        </form>
      </Form>
    );
  }
);

export default ProjectPreferencesForm;