import React, { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { useQuery, useMutation, QueryClient } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { CalendarIcon, UserCircle, Plus, X, Link2 } from "lucide-react";
import { format } from "date-fns";

import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { TagSelector } from "@/components/tags/tag-selector";
import { useTags, type Tag } from "@/hooks/use-tags";

// Extend the insertProjectSchema with validation rules
const projectFormSchema = z.object({
  clientId: z.coerce.number({
    required_error: "Please select a client",
  }),
  title: z.string().min(3, {
    message: "Title must be at least 3 characters",
  }),
  description: z.string().min(10, {
    message: "Description must be at least 10 characters",
  }),
  brief: z.string().optional(),
  creativeLinks: z.array(z.string().url({ message: "Please enter valid URLs" })).optional(),
  budgetMin: z.coerce.number().nullable().optional(),
  budgetMax: z.coerce.number().nullable().optional(),
  projectType: z.string().nullable().optional(),
  location: z.string().nullable().optional(),
  buildRequired: z.boolean().default(false),
  prelightDays: z.coerce.number().nullable().optional(),
  fullProductionBid: z.boolean().default(false),
  awardDate: z.date().nullable().optional(),
  deadline: z.date().nullable().optional(),
  status: z.enum(["draft", "matching", "shortlisting", "selection", "completed", "cancelled"], {
    required_error: "Please select a project status",
  }),
  // Team member requirements
  needsDirectors: z.boolean().default(true),
  needsCreators: z.boolean().default(false),
  needsPhotographers: z.boolean().default(false),
  needsEditors: z.boolean().default(false),
});

type ProjectFormValues = z.infer<typeof projectFormSchema>;

interface ProjectFormProps {
  initialData?: any;
  onSuccess?: () => void;
  onCancel?: () => void;
}

export default function ProjectForm({ initialData, onSuccess, onCancel }: ProjectFormProps) {
  const { toast } = useToast();
  const [newLink, setNewLink] = useState("");
  const [projectTags, setProjectTags] = useState<Tag[]>([]);
  
  // Fetch all users (for client selection)
  const { data: users } = useQuery({
    queryKey: ["/api/admin/users"],
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
  
  // Filter users to get clients
  const clients = users?.filter((user: any) => user.role === "client") || [];
  
  // Get client profiles for more detailed information
  const { data: clientProfilesData } = useQuery({
    queryKey: ["/api/admin/client-profiles"],
    staleTime: 1000 * 60 * 5, // 5 minutes
    enabled: true, // Always fetch client profiles
  });
  
  // Ensure clientProfiles is always an array
  const clientProfiles = Array.isArray(clientProfilesData) ? clientProfilesData : [];
  
  // Default form values
  const defaultValues: Partial<ProjectFormValues> = {
    clientId: undefined,
    title: "",
    description: "",
    brief: "",
    creativeLinks: [],
    budgetMin: null,
    budgetMax: null,
    projectType: null,
    location: null,
    buildRequired: false,
    prelightDays: null,
    fullProductionBid: false,
    awardDate: null,
    deadline: null,
    status: "draft",
    // Team member requirements - Directors enabled by default
    needsDirectors: true,
    needsCreators: false,
    needsPhotographers: false,
    needsEditors: false,
  };
  
  // Initialize form
  const form = useForm<ProjectFormValues>({
    resolver: zodResolver(projectFormSchema),
    defaultValues,
  });
  
  // Fetch project tags when editing an existing project
  React.useEffect(() => {
    const fetchProjectTags = async () => {
      if (initialData) {
        const project = Array.isArray(initialData) ? initialData[0] : initialData;
        if (project?.id) {
          try {
            const response = await fetch(`/api/projects/${project.id}/tags`);
            if (response.ok) {
              const tags = await response.json();
              setProjectTags(tags || []);
            }
          } catch (error) {
            console.log('Could not fetch project tags:', error);
          }
        }
      }
    };
    
    fetchProjectTags();
  }, [initialData]);

  // Update form when initialData changes
  React.useEffect(() => {
    if (initialData) {
      // Check if initialData is an array or a single object
      const project = Array.isArray(initialData) ? initialData[0] : initialData;
      
      if (project) {
        // No longer needed - removed console.log to clean up console output
        form.reset({
          clientId: project.clientId,
          title: project.title,
          description: project.description,
          brief: project.brief || "",
          creativeLinks: project.creativeLinks || [],
          budgetMin: project.budgetMin,
          budgetMax: project.budgetMax,
          projectType: project.projectType,
          location: project.location || null,
          buildRequired: project.buildRequired || false,
          prelightDays: project.prelightDays || null,
          fullProductionBid: project.fullProductionBid || false,
          awardDate: project.awardDate ? new Date(project.awardDate) : null,
          deadline: project.deadline ? new Date(project.deadline) : null,
          status: project.status,
          // Team member requirements
          needsDirectors: project.needsDirectors ?? true,
          needsCreators: project.needsCreators ?? false,
          needsPhotographers: project.needsPhotographers ?? false,
          needsEditors: project.needsEditors ?? false,
        });
      }
    }
  }, [initialData, form]);
  
  // Create or update project mutation
  const mutation = useMutation({
    mutationFn: async (values: ProjectFormValues) => {
      // Handle different shapes of initialData (array or object)
      const projectData = Array.isArray(initialData) ? initialData[0] : initialData;
      const projectId = projectData?.id;
      
      const url = projectId
        ? `/api/admin/projects/${projectId}`
        : "/api/admin/projects";
      const method = projectId ? "PATCH" : "POST";
      
      const response = await apiRequest(method, url, values);
      return response;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/projects"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/stats"] });
      
      toast({
        title: initialData ? "Project updated" : "Project created",
        description: initialData
          ? "The project has been updated successfully"
          : "New project has been created successfully",
      });
      
      if (onSuccess) onSuccess();
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to save project. Please try again.",
        variant: "destructive",
      });
    },
  });
  
  // Form submission handler
  function onSubmit(values: ProjectFormValues) {
    mutation.mutate(values);
  }
  
  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        {initialData ? (
          // Display client info as read-only when editing a project
          <FormField
            control={form.control}
            name="clientId"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Client</FormLabel>
                <div className="bg-muted p-4 rounded-md border border-border">
                  <div className="flex items-start">
                    <div className="bg-primary/10 p-2 rounded-full mr-3">
                      <UserCircle className="h-7 w-7 text-primary" />
                    </div>
                    <div className="flex-1">
                      {/* Display client from project data with enhanced information */}
                      {(() => {
                        // Get the client ID from the project data directly
                        const projectData = Array.isArray(initialData) ? initialData[0] : initialData;
                        const clientId = projectData?.clientId;
                        
                        // Find the client profile for this project
                        // Note: client profile ID should match the clientId in the project
                        // If not found by ID, we'll also check if any profile matches the project's clientId
                        const clientProfile = clientProfiles.find((c: any) => 
                          c.id === clientId || 
                          (c.userId && clients?.some((client: any) => client.id === clientId && client.id === c.userId))
                        );
                        
                        // As fallback, try to find in users list
                        const client = clients?.find((c: any) => c.id === clientId);
                        
                        if (clientProfile) {
                          // Find matching user for the client profile
                          const user = clients?.find((c: any) => c.id === clientProfile.userId);
                          
                          return (
                            <>
                              <h3 className="font-semibold text-lg">{clientProfile.companyName || clientProfile.name}</h3>
                              <div className="grid gap-2 mt-2">
                                <div className="flex items-center text-sm">
                                  <span className="font-medium mr-2">Contact:</span>
                                  <span>{user ? user.name : clientProfile.name}</span>
                                  <span className="text-muted-foreground ml-2">({user ? user.email : 'No email'})</span>
                                </div>
                                {clientProfile.industry && (
                                  <div className="flex items-center text-sm">
                                    <span className="font-medium mr-2">Industry:</span>
                                    <span className="px-2 py-1 rounded-full bg-primary/10 text-primary text-xs">
                                      {clientProfile.industry}
                                    </span>
                                  </div>
                                )}
                                {clientProfile.companySize && (
                                  <div className="flex items-center text-sm">
                                    <span className="font-medium mr-2">Company size:</span>
                                    <span>{clientProfile.companySize}</span>
                                  </div>
                                )}
                                {clientProfile.website && (
                                  <div className="flex items-center text-sm">
                                    <span className="font-medium mr-2">Website:</span>
                                    <a 
                                      href={clientProfile.website} 
                                      target="_blank" 
                                      rel="noopener noreferrer" 
                                      className="text-primary hover:underline"
                                    >
                                      {clientProfile.website}
                                    </a>
                                  </div>
                                )}
                              </div>
                            </>
                          );
                        } else if (client) {
                          return (
                            <>
                              <h3 className="font-semibold text-lg">{client.name}</h3>
                              <div className="text-sm text-muted-foreground mt-1">
                                <div>Email: {client.email}</div>
                                <div className="mt-2">
                                  <div className="text-amber-600 text-xs font-medium">
                                    Note: This user doesn't have a complete client profile
                                  </div>
                                </div>
                              </div>
                            </>
                          );
                        } else {
                          return (
                            <>
                              <h3 className="font-semibold text-lg">Unknown Client (ID: {clientId})</h3>
                              <div className="text-sm text-muted-foreground mt-2">
                                <div className="bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 p-2 rounded text-xs">
                                  This client information is not available in the current system. The client may have been removed or the ID doesn't match any current records.
                                </div>
                              </div>
                            </>
                          );
                        }
                      })()}
                    </div>
                  </div>
                </div>
                <FormDescription>
                  Project is assigned to this client and cannot be reassigned
                </FormDescription>
              </FormItem>
            )}
          />
        ) : (
          // Allow client selection when creating a new project
          <FormField
            control={form.control}
            name="clientId"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Client</FormLabel>
                <Select
                  disabled={mutation.isPending}
                  onValueChange={(value) => {
                    const clientId = parseInt(value);
                    field.onChange(clientId);
                  }}
                  value={field.value?.toString()}
                >
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select a client" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {clients?.filter((client: any) => client.role === "client").map((client: any) => {
                      // Find matching client profile to get company info
                      const clientProfile = clientProfiles.find((cp: any) => cp.userId === client.id);
                      return (
                        <SelectItem key={client.id} value={client.id.toString()}>
                          {clientProfile ? 
                            `${clientProfile.companyName || client.name} (${client.name} - ${clientProfile.industry || 'No industry'})` : 
                            `${client.name} (${client.email})`
                          }
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
                <FormDescription>
                  Select a client user account for this project
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
        )}
        
        <FormField
          control={form.control}
          name="title"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Project Title</FormLabel>
              <FormControl>
                <Input
                  disabled={mutation.isPending}
                  placeholder="Enter project title"
                  {...field}
                />
              </FormControl>
              <FormDescription>
                A clear and descriptive title for the project
              </FormDescription>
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
                  disabled={mutation.isPending}
                  placeholder="Enter project description"
                  className="min-h-[100px]"
                  {...field}
                />
              </FormControl>
              <FormDescription>
                Detailed description of the project requirements
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        
        <FormField
          control={form.control}
          name="brief"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Project Brief</FormLabel>
              <FormControl>
                <Textarea
                  disabled={mutation.isPending}
                  placeholder="Paste or enter the full project brief here (including format, creative references, budget details, timeline, etc.)"
                  className="min-h-[200px] font-mono text-sm"
                  {...field}
                />
              </FormControl>
              <FormDescription>
                The complete project brief provided by the client. This will be used by AI and curators for director matching.
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        
        <FormField
          control={form.control}
          name="creativeLinks"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Creative Reference Links</FormLabel>
              <Card>
                <CardContent className="p-4 space-y-4">
                  <div className="flex flex-wrap gap-2">
                    {field.value?.map((link, index) => (
                      <Badge 
                        key={index} 
                        variant="secondary" 
                        className="flex items-center gap-1 px-3 py-1.5"
                      >
                        <Link2 className="h-3.5 w-3.5" />
                        <span className="text-xs max-w-[300px] truncate">{link}</span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-5 w-5 p-0 rounded-full"
                          onClick={() => {
                            const updatedLinks = [...field.value];
                            updatedLinks.splice(index, 1);
                            field.onChange(updatedLinks);
                          }}
                        >
                          <X className="h-3 w-3" />
                        </Button>
                      </Badge>
                    ))}
                  </div>
                  <div className="flex items-center gap-2">
                    <Input
                      disabled={mutation.isPending}
                      placeholder="Add creative reference URL"
                      className="flex-1"
                      value={newLink}
                      onChange={(e) => setNewLink(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && newLink) {
                          e.preventDefault();
                          const isValidUrl = newLink.match(/^(http|https):\/\/[^ "]+$/);
                          
                          if (isValidUrl) {
                            const updatedLinks = [...(field.value || []), newLink];
                            field.onChange(updatedLinks);
                            setNewLink("");
                          } else {
                            toast({
                              title: "Invalid URL",
                              description: "Please enter a valid URL starting with http:// or https://",
                              variant: "destructive",
                            });
                          }
                        }
                      }}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={!newLink || mutation.isPending}
                      onClick={() => {
                        const isValidUrl = newLink.match(/^(http|https):\/\/[^ "]+$/);
                        
                        if (isValidUrl) {
                          const updatedLinks = [...(field.value || []), newLink];
                          field.onChange(updatedLinks);
                          setNewLink("");
                        } else {
                          toast({
                            title: "Invalid URL",
                            description: "Please enter a valid URL starting with http:// or https://",
                            variant: "destructive",
                          });
                        }
                      }}
                    >
                      <Plus className="h-4 w-4 mr-1" />
                      Add
                    </Button>
                  </div>
                </CardContent>
              </Card>
              <FormDescription>
                Add links to creative references, mood boards, or visual inspiration for the project
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <FormField
            control={form.control}
            name="budgetMin"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Minimum Budget</FormLabel>
                <FormControl>
                  <Input
                    disabled={mutation.isPending}
                    type="number"
                    placeholder="Min budget (USD)"
                    {...field}
                    value={field.value === null ? "" : field.value}
                    onChange={(e) => {
                      const value = e.target.value === "" ? null : parseInt(e.target.value);
                      field.onChange(value);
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
                    disabled={mutation.isPending}
                    type="number"
                    placeholder="Max budget (USD)"
                    {...field}
                    value={field.value === null ? "" : field.value}
                    onChange={(e) => {
                      const value = e.target.value === "" ? null : parseInt(e.target.value);
                      field.onChange(value);
                    }}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <FormField
            control={form.control}
            name="projectType"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Project Type</FormLabel>
                <Select
                  disabled={mutation.isPending}
                  onValueChange={(value) => field.onChange(value === "none" ? null : value)}
                  value={field.value || "none"}
                >
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select type" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="none">Not specified</SelectItem>
                    <SelectItem value="Commercial">Commercial</SelectItem>
                    <SelectItem value="Documentary">Documentary</SelectItem>
                    <SelectItem value="Fashion">Fashion</SelectItem>
                    <SelectItem value="Corporate">Corporate</SelectItem>
                    <SelectItem value="Music Video">Music Video</SelectItem>
                    <SelectItem value="Social Media">Social Media</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="location"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Location</FormLabel>
                <FormControl>
                  <Input
                    disabled={mutation.isPending}
                    placeholder="Enter shoot location"
                    {...field}
                    value={field.value || ""}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          
          <FormField
            control={form.control}
            name="deadline"
            render={({ field }) => (
              <FormItem className="flex flex-col">
                <FormLabel>Deadline</FormLabel>
                <Popover>
                  <PopoverTrigger asChild>
                    <FormControl>
                      <Button
                        variant={"outline"}
                        className={`w-full pl-3 text-left font-normal ${
                          !field.value ? "text-muted-foreground" : ""
                        }`}
                        disabled={mutation.isPending}
                      >
                        {field.value ? (
                          format(field.value, "PPP")
                        ) : (
                          <span>Pick a date</span>
                        )}
                        <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                      </Button>
                    </FormControl>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={field.value || undefined}
                      onSelect={field.onChange}
                      disabled={(date) => date < new Date()}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
                <FormDescription>
                  The deadline for project completion
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <FormField
            control={form.control}
            name="buildRequired"
            render={({ field }) => (
              <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                <FormControl>
                  <input
                    type="checkbox"
                    className="h-4 w-4 mt-1 rounded border-gray-300 text-primary focus:ring-primary"
                    checked={field.value}
                    onChange={field.onChange}
                    disabled={mutation.isPending}
                  />
                </FormControl>
                <div className="space-y-1 leading-none">
                  <FormLabel>Build Required</FormLabel>
                  <FormDescription>
                    Check if the project requires set building
                  </FormDescription>
                </div>
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="fullProductionBid"
            render={({ field }) => (
              <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                <FormControl>
                  <input
                    type="checkbox"
                    className="h-4 w-4 mt-1 rounded border-gray-300 text-primary focus:ring-primary"
                    checked={field.value}
                    onChange={field.onChange}
                    disabled={mutation.isPending}
                  />
                </FormControl>
                <div className="space-y-1 leading-none">
                  <FormLabel>Full Production Bid</FormLabel>
                  <FormDescription>
                    Check if you would like to bid the entire production
                  </FormDescription>
                </div>
              </FormItem>
            )}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <FormField
            control={form.control}
            name="prelightDays"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Prelight Days</FormLabel>
                <FormControl>
                  <Input
                    type="number"
                    disabled={mutation.isPending}
                    placeholder="Enter number of prelight days"
                    {...field}
                    value={field.value === null ? "" : field.value}
                    onChange={e => field.onChange(e.target.value === "" ? null : parseInt(e.target.value))}
                  />
                </FormControl>
                <FormDescription>
                  Number of days required for prelight setup
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="awardDate"
            render={({ field }) => (
              <FormItem className="flex flex-col">
                <FormLabel>Award Date</FormLabel>
                <Popover>
                  <PopoverTrigger asChild>
                    <FormControl>
                      <Button
                        variant={"outline"}
                        className={`w-full pl-3 text-left font-normal ${
                          !field.value ? "text-muted-foreground" : ""
                        }`}
                        disabled={mutation.isPending}
                      >
                        {field.value ? (
                          format(field.value, "PPP")
                        ) : (
                          <span>Pick a date</span>
                        )}
                        <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                      </Button>
                    </FormControl>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={field.value || undefined}
                      onSelect={field.onChange}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
                <FormDescription>
                  The date when the project will be awarded
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        
        <FormField
          control={form.control}
          name="status"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Project Status</FormLabel>
              <Select
                disabled={mutation.isPending}
                onValueChange={field.onChange}
                value={field.value}
              >
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Select status" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="draft">Draft</SelectItem>
                  <SelectItem value="matching">Matching</SelectItem>
                  <SelectItem value="shortlisting">Shortlisting</SelectItem>
                  <SelectItem value="selection">Selection</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                </SelectContent>
              </Select>
              <FormDescription>
                Current status of the project
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        {/* Team Member Requirements Section */}
        <Card>
          <CardHeader>
            <CardTitle>Team Member Requirements</CardTitle>
            <p className="text-sm text-muted-foreground">
              Select which types of talent you need for this project. This determines which talent tabs will appear in the matching interface.
            </p>
          </CardHeader>
          <CardContent className="space-y-4">
            <FormField
              control={form.control}
              name="needsDirectors"
              render={({ field }) => (
                <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                  <FormControl>
                    <Checkbox
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                  <div className="space-y-1 leading-none">
                    <FormLabel>
                      Directors
                    </FormLabel>
                    <FormDescription>
                      Need directors for commercials, music videos, or narrative content
                    </FormDescription>
                  </div>
                </FormItem>
              )}
            />
            
            <FormField
              control={form.control}
              name="needsCreators"
              render={({ field }) => (
                <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                  <FormControl>
                    <Checkbox
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                  <div className="space-y-1 leading-none">
                    <FormLabel>
                      Creators
                    </FormLabel>
                    <FormDescription>
                      Need content creators, influencers, or social media talent
                    </FormDescription>
                  </div>
                </FormItem>
              )}
            />
            
            <FormField
              control={form.control}
              name="needsPhotographers"
              render={({ field }) => (
                <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                  <FormControl>
                    <Checkbox
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                  <div className="space-y-1 leading-none">
                    <FormLabel>
                      Photographers
                    </FormLabel>
                    <FormDescription>
                      Need photographers for stills, behind-the-scenes, or campaign photography
                    </FormDescription>
                  </div>
                </FormItem>
              )}
            />
            
            <FormField
              control={form.control}
              name="needsEditors"
              render={({ field }) => (
                <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                  <FormControl>
                    <Checkbox
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                  <div className="space-y-1 leading-none">
                    <FormLabel>
                      Editors
                    </FormLabel>
                    <FormDescription>
                      Need editors for post-production, color grading, or motion graphics
                    </FormDescription>
                  </div>
                </FormItem>
              )}
            />
          </CardContent>
        </Card>

        {/* Project Tags Section */}
        <Card>
          <CardHeader>
            <CardTitle>Project Tags</CardTitle>
            <p className="text-sm text-muted-foreground">
              Add tags to help categorize this project for better AI matching and organization.
              Tags help the system understand the project's style, industry, creative requirements, and other characteristics.
            </p>
          </CardHeader>
          <CardContent>
            <TagSelector
              entityId={Array.isArray(initialData) ? initialData[0]?.id || 0 : initialData?.id || 0}
              entityType="project"
              selectedTags={projectTags}
              onTagsChange={setProjectTags}
              canAddCuratorTags={true}
              allowCustomTags={true}
            />
          </CardContent>
        </Card>
        
        {/* Increased top margin and made the button area sticky to bottom with a background */}
        <div className="flex justify-end gap-4 mt-12 sticky bottom-0 pt-6 pb-6 bg-white dark:bg-gray-950 border-t">
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            disabled={mutation.isPending}
            size="lg"
          >
            Cancel
          </Button>
          <Button 
            type="submit" 
            disabled={mutation.isPending}
            size="lg"
            className="px-8"
          >
            {mutation.isPending ? "Saving..." : initialData ? "Update Project" : "Create Project"}
          </Button>
        </div>
      </form>
    </Form>
  );
}