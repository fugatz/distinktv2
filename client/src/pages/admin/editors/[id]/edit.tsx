import React from "react";
import { useParams, useLocation } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { ArrowLeft, Save, X } from "lucide-react";
import { Link } from "wouter";

// Form validation schema
const editorEditSchema = z.object({
  name: z.string().min(1, "Name is required"),
  email: z.string().email("Invalid email address"),
  bio: z.string().optional(),
  location: z.string().optional(),
  website: z.union([z.string().url(), z.literal("")]).optional(),
  experienceLevel: z.enum(["emerging", "mid-level", "established", "veteran"]).optional(),
  availableForWork: z.boolean(),
  dayRate: z.number().min(0).optional(),
  editingStyle: z.string().optional(),
  softwareProficiency: z.array(z.string()).optional(),
  projectTypes: z.array(z.string()).optional(),
  technicalSpecialties: z.array(z.string()).optional(),
  portfolioUrls: z.array(z.string().url()).optional(),
  reelUrl: z.union([z.string().url(), z.literal("")]).optional(),
  remoteWorkCapable: z.boolean(),
  colorGradingCapable: z.boolean(),
  motionGraphicsCapable: z.boolean(),
  verified: z.boolean(),
  status: z.enum(["active", "inactive", "suspended", "archived"]),
});

type EditorEditForm = z.infer<typeof editorEditSchema>;

export default function AdminEditorEdit() {
  const params = useParams();
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const editorId = params.id;

  // Fetch editor data
  const { data: editor, isLoading, error } = useQuery({
    queryKey: [`/api/admin/editors/${editorId}`],
  });

  // Form setup
  const form = useForm<EditorEditForm>({
    resolver: zodResolver(editorEditSchema),
    defaultValues: {
      name: "",
      email: "",
      bio: "",
      location: "",
      website: "",
      experienceLevel: "mid-level",
      availableForWork: true,
      dayRate: 0,
      editingStyle: "",
      softwareProficiency: [],
      projectTypes: [],
      technicalSpecialties: [],
      portfolioUrls: [],
      reelUrl: "",
      remoteWorkCapable: true,
      colorGradingCapable: false,
      motionGraphicsCapable: false,
      verified: false,
      status: "active",
    },
  });

  // Update form when editor data loads
  React.useEffect(() => {
    if (editor) {
      form.reset({
        name: editor.name || "",
        email: editor.email || "",
        bio: editor.bio || "",
        location: editor.location || "",
        website: editor.website || "",
        experienceLevel: editor.experienceLevel || "mid",
        availableForWork: editor.availableForWork ?? true,
        dayRate: editor.dayRate || 0,
        editingStyle: editor.editingStyle || "",
        softwareProficiency: Array.isArray(editor.softwareProficiency) 
          ? editor.softwareProficiency 
          : (typeof editor.softwareProficiency === 'string' 
              ? editor.softwareProficiency.split(',').filter(s => s.trim()) 
              : []),
        projectTypes: Array.isArray(editor.projectTypes) 
          ? editor.projectTypes 
          : (typeof editor.projectTypes === 'string' 
              ? editor.projectTypes.split(',').filter(s => s.trim()) 
              : []),
        technicalSpecialties: Array.isArray(editor.technicalSpecialties) 
          ? editor.technicalSpecialties 
          : (typeof editor.technicalSpecialties === 'string' 
              ? editor.technicalSpecialties.split(',').filter(s => s.trim()) 
              : []),
        portfolioUrls: Array.isArray(editor.portfolioUrls) 
          ? editor.portfolioUrls 
          : (typeof editor.portfolioUrls === 'string' 
              ? editor.portfolioUrls.split(',').filter(s => s.trim()) 
              : []),
        reelUrl: editor.reelUrl || "",
        remoteWorkCapable: editor.remoteWorkCapable ?? true,
        colorGradingCapable: editor.colorGradingCapable ?? false,
        motionGraphicsCapable: editor.motionGraphicsCapable ?? false,
        verified: editor.verified ?? false,
        status: editor.status || "active",
      });
    }
  }, [editor, form]);

  // Update mutation
  const updateMutation = useMutation({
    mutationFn: async (data: EditorEditForm) => {
      const response = await apiRequest("PUT", `/api/admin/editors/${editorId}`, data);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Editor updated successfully",
      });
      queryClient.invalidateQueries({ queryKey: [`/api/admin/editors/${editorId}`] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/editors"] });
      navigate(`/admin/editors/${editorId}`);
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update editor",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: EditorEditForm) => {
    console.log("Form submitted with data:", data);
    updateMutation.mutate(data);
  };

  // Debug form errors
  React.useEffect(() => {
    const errors = form.formState.errors;
    if (Object.keys(errors).length > 0) {
      console.log("Form validation errors:", errors);
    }
  }, [form.formState.errors]);

  if (isLoading) {
    return (
      <div className="container mx-auto p-6">
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-gray-200 rounded w-1/4"></div>
          <div className="h-96 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  if (error || !editor) {
    return (
      <div className="container mx-auto p-6">
        <div className="text-center py-12">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Editor Not Found</h2>
          <p className="text-gray-600 mb-6">The editor you're trying to edit doesn't exist.</p>
          <Link href="/admin/editors">
            <Button variant="outline">Back to Editors</Button>
          </Link>
        </div>
      </div>
    );
  }

  const softwareOptions = [
    "Avid Media Composer", "Adobe Premiere Pro", "Final Cut Pro", "DaVinci Resolve",
    "Adobe After Effects", "Motion", "Cinema 4D", "Nuke", "Houdini"
  ];

  const projectTypeOptions = [
    "Commercials", "Music Videos", "Short Films", "Features", "Documentaries",
    "Corporate Videos", "Social Media Content", "Web Series", "TV Shows"
  ];

  const specialtyOptions = [
    "Color Grading", "Motion Graphics", "VFX", "Sound Design", "Compositing",
    "3D Animation", "2D Animation", "Titles & Graphics", "Multi-cam Editing"
  ];

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <Link href={`/admin/editors/${editorId}`}>
            <Button variant="ghost" size="sm">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Editor
            </Button>
          </Link>
          <h1 className="text-3xl font-bold">Edit Editor</h1>
        </div>
      </div>

      {/* Edit Form */}
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
          {/* Basic Information */}
          <Card>
            <CardHeader>
              <CardTitle>Basic Information</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Name *</FormLabel>
                    <FormControl>
                      <Input placeholder="Editor name" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email *</FormLabel>
                    <FormControl>
                      <Input type="email" placeholder="editor@example.com" {...field} />
                    </FormControl>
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
                      <Input placeholder="City, Country" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="website"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Website</FormLabel>
                    <FormControl>
                      <Input placeholder="https://editor-portfolio.com" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="md:col-span-2">
                <FormField
                  control={form.control}
                  name="bio"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Bio</FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder="Brief professional biography..."
                          className="min-h-[100px]"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </CardContent>
          </Card>

          {/* Professional Information */}
          <Card>
            <CardHeader>
              <CardTitle>Professional Information</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <FormField
                control={form.control}
                name="experienceLevel"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Experience Level</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select experience level" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="emerging">Emerging</SelectItem>
                        <SelectItem value="mid-level">Mid-level</SelectItem>
                        <SelectItem value="established">Established</SelectItem>
                        <SelectItem value="veteran">Veteran</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="dayRate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Day Rate (USD)</FormLabel>
                    <FormControl>
                      <Input 
                        type="number" 
                        placeholder="1500"
                        {...field}
                        onChange={(e) => field.onChange(Number(e.target.value))}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="editingStyle"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Editing Style</FormLabel>
                    <FormControl>
                      <Input placeholder="Fast-paced, cinematic, documentary..." {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="reelUrl"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Reel URL</FormLabel>
                    <FormControl>
                      <Input placeholder="https://vimeo.com/reel" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          {/* Skills & Capabilities */}
          <Card>
            <CardHeader>
              <CardTitle>Skills & Capabilities</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Software Proficiency */}
              <div>
                <FormLabel>Software Proficiency</FormLabel>
                <div className="mt-2 grid grid-cols-2 md:grid-cols-3 gap-2">
                  {softwareOptions.map((software) => (
                    <label key={software} className="flex items-center space-x-2">
                      <input
                        type="checkbox"
                        checked={form.watch("softwareProficiency")?.includes(software) || false}
                        onChange={(e) => {
                          const current = form.getValues("softwareProficiency") || [];
                          if (e.target.checked) {
                            form.setValue("softwareProficiency", [...current, software]);
                          } else {
                            form.setValue("softwareProficiency", current.filter(s => s !== software));
                          }
                        }}
                        className="rounded"
                      />
                      <span className="text-sm">{software}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Project Types */}
              <div>
                <FormLabel>Project Types</FormLabel>
                <div className="mt-2 grid grid-cols-2 md:grid-cols-3 gap-2">
                  {projectTypeOptions.map((type) => (
                    <label key={type} className="flex items-center space-x-2">
                      <input
                        type="checkbox"
                        checked={form.watch("projectTypes")?.includes(type) || false}
                        onChange={(e) => {
                          const current = form.getValues("projectTypes") || [];
                          if (e.target.checked) {
                            form.setValue("projectTypes", [...current, type]);
                          } else {
                            form.setValue("projectTypes", current.filter(t => t !== type));
                          }
                        }}
                        className="rounded"
                      />
                      <span className="text-sm">{type}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Technical Specialties */}
              <div>
                <FormLabel>Technical Specialties</FormLabel>
                <div className="mt-2 grid grid-cols-2 md:grid-cols-3 gap-2">
                  {specialtyOptions.map((specialty) => (
                    <label key={specialty} className="flex items-center space-x-2">
                      <input
                        type="checkbox"
                        checked={form.watch("technicalSpecialties")?.includes(specialty) || false}
                        onChange={(e) => {
                          const current = form.getValues("technicalSpecialties") || [];
                          if (e.target.checked) {
                            form.setValue("technicalSpecialties", [...current, specialty]);
                          } else {
                            form.setValue("technicalSpecialties", current.filter(s => s !== specialty));
                          }
                        }}
                        className="rounded"
                      />
                      <span className="text-sm">{specialty}</span>
                    </label>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Availability & Preferences */}
          <Card>
            <CardHeader>
              <CardTitle>Availability & Preferences</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <FormField
                  control={form.control}
                  name="availableForWork"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                      <div className="space-y-0.5">
                        <FormLabel className="text-base">Available for Work</FormLabel>
                        <div className="text-sm text-muted-foreground">
                          Currently accepting new projects
                        </div>
                      </div>
                      <FormControl>
                        <Switch checked={field.value} onCheckedChange={field.onChange} />
                      </FormControl>
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="remoteWorkCapable"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                      <div className="space-y-0.5">
                        <FormLabel className="text-base">Remote Work Capable</FormLabel>
                        <div className="text-sm text-muted-foreground">
                          Can work remotely
                        </div>
                      </div>
                      <FormControl>
                        <Switch checked={field.value} onCheckedChange={field.onChange} />
                      </FormControl>
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="colorGradingCapable"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                      <div className="space-y-0.5">
                        <FormLabel className="text-base">Color Grading</FormLabel>
                        <div className="text-sm text-muted-foreground">
                          Offers color grading services
                        </div>
                      </div>
                      <FormControl>
                        <Switch checked={field.value} onCheckedChange={field.onChange} />
                      </FormControl>
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="motionGraphicsCapable"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                      <div className="space-y-0.5">
                        <FormLabel className="text-base">Motion Graphics</FormLabel>
                        <div className="text-sm text-muted-foreground">
                          Creates motion graphics
                        </div>
                      </div>
                      <FormControl>
                        <Switch checked={field.value} onCheckedChange={field.onChange} />
                      </FormControl>
                    </FormItem>
                  )}
                />
              </div>
            </CardContent>
          </Card>

          {/* Account Settings */}
          <Card>
            <CardHeader>
              <CardTitle>Account Settings</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <FormField
                  control={form.control}
                  name="status"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Account Status</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select status" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="active">Active</SelectItem>
                          <SelectItem value="inactive">Inactive</SelectItem>
                          <SelectItem value="suspended">Suspended</SelectItem>
                          <SelectItem value="archived">Archived</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="verified"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                      <div className="space-y-0.5">
                        <FormLabel className="text-base">Verified Editor</FormLabel>
                        <div className="text-sm text-muted-foreground">
                          Mark as verified editor
                        </div>
                      </div>
                      <FormControl>
                        <Switch checked={field.value} onCheckedChange={field.onChange} />
                      </FormControl>
                    </FormItem>
                  )}
                />
              </div>
            </CardContent>
          </Card>

          {/* Action Buttons */}
          <div className="flex justify-end space-x-4">
            <Link href={`/admin/editors/${editorId}`}>
              <Button variant="outline" type="button">
                <X className="h-4 w-4 mr-2" />
                Cancel
              </Button>
            </Link>
            <Button type="submit" disabled={updateMutation.isPending}>
              <Save className="h-4 w-4 mr-2" />
              {updateMutation.isPending ? "Saving..." : "Save Changes"}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}