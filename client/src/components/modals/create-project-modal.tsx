import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { insertProjectSchema } from "@shared/schema";
import { API_ROUTES, PROJECT_TYPES, ROUTES } from "@/lib/constants";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { ProjectTypeSelector } from "@/components/selectors/project-type-selector";

// Extend the insert schema with validation
const createProjectSchema = insertProjectSchema.extend({
  title: z.string().min(3, "Title must be at least 3 characters"),
  description: z.string().min(10, "Description must be at least 10 characters"),
  budgetMin: z.number().min(1000, "Minimum budget must be at least $1,000").optional(),
  budgetMax: z.number().min(1000, "Maximum budget must be at least $1,000")
    .refine(val => val === undefined || val === null || (val >= (Number(z.getContextData('budgetMin')) || 0)), {
      message: "Maximum budget must be greater than minimum budget",
    }).optional(),
  projectType: z.array(z.string()).min(1, "Please select at least one project type"),
  deadline: z.string().optional(),
  tags: z.array(z.number()).min(1, "Please select at least one tag").optional(),
});

type CreateProjectFormValues = z.infer<typeof createProjectSchema>;

interface CreateProjectModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function CreateProjectModal({ isOpen, onClose, onSuccess }: CreateProjectModalProps) {
  const { toast } = useToast();
  
  // Fetch available tags
  const { data: tags = [] } = useQuery({
    queryKey: [API_ROUTES.TAGS],
    enabled: isOpen,
  });

  const [selectedTags, setSelectedTags] = useState<number[]>([]);

  const form = useForm<CreateProjectFormValues>({
    resolver: zodResolver(createProjectSchema),
    defaultValues: {
      title: "",
      description: "",
      projectType: undefined,
      tags: [],
    },
    context: {}, // For budget validation
  });

  // Handle budget min change to update context for max validation
  const handleBudgetMinChange = (value: string) => {
    const numValue = value ? parseInt(value, 10) : undefined;
    form.setValue("budgetMin", numValue);
    form.getValues();
  };

  // Create project mutation
  const createProject = useMutation({
    mutationFn: async (data: CreateProjectFormValues) => {
      return apiRequest("POST", API_ROUTES.PROJECTS, data);
    },
    onSuccess: () => {
      toast({
        title: "Project created",
        description: "Your project has been created successfully.",
      });
      onSuccess();
      onClose();
      form.reset();
      setSelectedTags([]);
    },
    onError: (error) => {
      // Check if this is a client profile error
      if (error.message?.includes("Client profile not found")) {
        toast({
          title: "Profile Required",
          description: "You need to create a client profile before creating projects. Redirecting...",
          variant: "destructive",
        });
        
        // Properly close the modal first
        onClose();
        
        // Redirect to client profile creation page after a brief delay
        setTimeout(() => {
          window.location.href = '/client-profile-create';
        }, 1500);
      } else {
        toast({
          title: "Error creating project",
          description: error.message,
          variant: "destructive",
        });
      }
    },
  });

  const handleTagToggle = (tagId: number) => {
    setSelectedTags((current) => {
      const updated = current.includes(tagId)
        ? current.filter((id) => id !== tagId)
        : [...current, tagId];
      
      form.setValue("tags", updated);
      return updated;
    });
  };

  const onSubmit = (data: CreateProjectFormValues) => {
    createProject.mutate({
      ...data,
      clientId: 1, // This would come from the authenticated user's client profile
      status: "draft",
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-xl">Create New Project</DialogTitle>
        </DialogHeader>
        
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Project Title</FormLabel>
                  <FormControl>
                    <Input placeholder="Enter project title" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Project Description</FormLabel>
                  <FormControl>
                    <Textarea 
                      placeholder="Describe your project in detail"
                      className="min-h-[100px]"
                      {...field} 
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="budgetMin"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Minimum Budget</FormLabel>
                    <FormControl>
                      <Input 
                        type="number" 
                        placeholder="e.g. 50000"
                        {...field}
                        onChange={(e) => {
                          field.onChange(e);
                          handleBudgetMinChange(e.target.value);
                        }}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="budgetMax"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Maximum Budget</FormLabel>
                    <FormControl>
                      <Input 
                        type="number" 
                        placeholder="e.g. 100000"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            
            <FormField
              control={form.control}
              name="projectType"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Project Type</FormLabel>
                  <Select 
                    onValueChange={field.onChange}
                    defaultValue={field.value}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select project type" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {PROJECT_TYPES.map((type) => (
                        <SelectItem key={type} value={type}>
                          {type}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <FormField
              control={form.control}
              name="deadline"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Deadline</FormLabel>
                  <FormControl>
                    <Input type="date" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <FormField
              control={form.control}
              name="tags"
              render={() => (
                <FormItem>
                  <FormLabel>Project Tags</FormLabel>
                  <div className="border rounded-md p-4">
                    <div className="grid grid-cols-2 gap-2">
                      {tags.map((tag: any) => (
                        <div key={tag.id} className="flex items-center space-x-2">
                          <Checkbox
                            id={`tag-${tag.id}`}
                            checked={selectedTags.includes(tag.id)}
                            onCheckedChange={() => handleTagToggle(tag.id)}
                          />
                          <label
                            htmlFor={`tag-${tag.id}`}
                            className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                          >
                            {tag.name}
                          </label>
                        </div>
                      ))}
                    </div>
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <DialogFooter>
              <Button type="button" variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit" disabled={createProject.isPending}>
                {createProject.isPending ? "Creating..." : "Create Project"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
