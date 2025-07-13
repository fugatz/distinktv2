import React from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useRoute, useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import AdminLayout from "@/components/admin/layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Save, ArrowLeft } from "lucide-react";
import { EXPERIENCE_LEVELS } from "@/lib/constants";

const photographerEditSchema = z.object({
  name: z.string().min(1, "Name is required"),
  email: z.string().email("Invalid email address"),
  location: z.string().min(1, "Location is required"),
  specialization: z.string().optional(),
  bio: z.string().optional(),
  website: z.string().url().optional().or(z.literal("")),
  experienceLevel: z.string().optional(),
  availableForWork: z.boolean(),
  verified: z.boolean(),
  status: z.enum(["active", "inactive", "suspended", "archived"]),
});

type PhotographerEditForm = z.infer<typeof photographerEditSchema>;

export default function AdminPhotographerEdit() {
  const [, params] = useRoute("/admin/photographers/:id/edit");
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const photographerId = params?.id;

  // Fetch photographer data
  const { data: photographer, isLoading } = useQuery({
    queryKey: [`/api/admin/photographers/${photographerId}`],
    enabled: !!photographerId
  });

  const form = useForm<PhotographerEditForm>({
    resolver: zodResolver(photographerEditSchema),
    defaultValues: {
      name: "",
      email: "",
      location: "",
      specialization: "",
      bio: "",
      website: "",
      experienceLevel: "",
      availableForWork: true,
      verified: false,
      status: "active",
    },
  });

  // Update form when data loads
  React.useEffect(() => {
    if (photographer) {
      console.log('🔥 CLIENT: Loading photographer data into form:', photographer);
      
      // Handle specialization array conversion
      const specialization = Array.isArray(photographer.specialization) 
        ? photographer.specialization[0] || "" 
        : photographer.specialization || "";
      
      const formData = {
        name: photographer.name || "",
        email: photographer.email || "",
        location: photographer.location || "",
        specialization: specialization,
        bio: photographer.bio || "",
        website: photographer.website || "",
        experienceLevel: photographer.experienceLevel || "",
        availableForWork: photographer.availableForWork ?? true,
        verified: photographer.verified ?? false,
        status: photographer.status || "active",
      };
      
      console.log('🔥 CLIENT: Form data being set:', formData);
      form.reset(formData);
    }
  }, [photographer, form]);

  const updateMutation = useMutation({
    mutationFn: async (data: PhotographerEditForm) => {
      console.log('🔥 CLIENT: Starting mutation with data:', data);
      console.log('🔥 CLIENT: Making PUT request to:', `/api/admin/photographers/${photographerId}`);
      
      try {
        const result = await apiRequest("PUT", `/api/admin/photographers/${photographerId}`, data);
        console.log('🔥 CLIENT: Mutation successful, received:', result);
        return result;
      } catch (error) {
        console.error('🔥 CLIENT: Mutation failed with error:', error);
        throw error;
      }
    },
    onSuccess: (data) => {
      console.log('🔥 CLIENT: onSuccess triggered with data:', data);
      toast({
        title: "Success",
        description: "Photographer profile updated successfully",
      });
      queryClient.invalidateQueries({ queryKey: [`/api/admin/photographers/${photographerId}`] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/photographers"] });
      navigate(`/admin/photographers/${photographerId}`);
    },
    onError: (error: Error) => {
      console.error('🔥 CLIENT: onError triggered with error:', error);
      console.error('🔥 CLIENT: Error message:', error.message);
      toast({
        title: "Error",
        description: error.message || "Failed to update photographer profile",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: PhotographerEditForm) => {
    console.log('🔥 CLIENT: Form submitted with data:', data);
    console.log('🔥 CLIENT: Photographer ID:', photographerId);
    updateMutation.mutate(data);
  };

  if (isLoading) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
            <p>Loading photographer details...</p>
          </div>
        </div>
      </AdminLayout>
    );
  }

  if (!photographer) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center">
            <h2 className="text-2xl font-bold mb-2">Photographer Not Found</h2>
            <p className="text-muted-foreground mb-4">The photographer you're trying to edit doesn't exist.</p>
            <Button onClick={() => navigate("/admin/photographers")}>
              Back to Photographers
            </Button>
          </div>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Edit Photographer</h1>
            <p className="text-muted-foreground">
              Update photographer profile information
            </p>
          </div>
          <Button 
            variant="outline"
            onClick={() => navigate(`/admin/photographers/${photographerId}`)}
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Cancel
          </Button>
        </div>

        {/* Edit Form */}
        <Form {...form}>
          <form onSubmit={(e) => {
            console.log('🔥 CLIENT: Form onSubmit event triggered');
            console.log('🔥 CLIENT: Form validation state:', form.formState.isValid);
            console.log('🔥 CLIENT: Form errors:', form.formState.errors);
            console.log('🔥 CLIENT: Form values:', form.getValues());
            return form.handleSubmit(onSubmit)(e);
          }} className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Basic Information */}
              <Card>
                <CardHeader>
                  <CardTitle>Basic Information</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Full Name</FormLabel>
                        <FormControl>
                          <Input placeholder="Enter photographer name" {...field} />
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
                        <FormLabel>Email Address</FormLabel>
                        <FormControl>
                          <Input type="email" placeholder="Enter email address" {...field} />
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
                          <Input placeholder="Enter location" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="specialization"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Specialization</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select specialization" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="Portrait">Portrait</SelectItem>
                            <SelectItem value="Commercial">Commercial</SelectItem>
                            <SelectItem value="Fashion">Fashion</SelectItem>
                            <SelectItem value="Product">Product</SelectItem>
                            <SelectItem value="Event">Event</SelectItem>
                            <SelectItem value="Wedding">Wedding</SelectItem>
                            <SelectItem value="Landscape">Landscape</SelectItem>
                            <SelectItem value="Street">Street</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>

              {/* Professional Details */}
              <Card>
                <CardHeader>
                  <CardTitle>Professional Details</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <FormField
                    control={form.control}
                    name="experienceLevel"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Experience Level</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select experience level" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {EXPERIENCE_LEVELS.map((level) => (
                              <SelectItem key={level.value} value={level.value}>
                                {level.label}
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
                    name="website"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Website</FormLabel>
                        <FormControl>
                          <Input placeholder="https://example.com" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="availableForWork"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                        <div className="space-y-0.5">
                          <FormLabel className="text-base">Available for Work</FormLabel>
                          <div className="text-sm text-muted-foreground">
                            Whether this photographer is currently accepting new projects
                          </div>
                        </div>
                        <FormControl>
                          <Switch
                            checked={field.value}
                            onCheckedChange={field.onChange}
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="verified"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                        <div className="space-y-0.5">
                          <FormLabel className="text-base">Verified</FormLabel>
                          <div className="text-sm text-muted-foreground">
                            Mark this photographer as verified
                          </div>
                        </div>
                        <FormControl>
                          <Switch
                            checked={field.value}
                            onCheckedChange={field.onChange}
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="status"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Account Status</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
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
                </CardContent>
              </Card>
            </div>

            {/* Biography */}
            <Card>
              <CardHeader>
                <CardTitle>Biography</CardTitle>
              </CardHeader>
              <CardContent>
                <FormField
                  control={form.control}
                  name="bio"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Professional Biography</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Enter photographer's professional biography..."
                          className="min-h-[120px]"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>

            {/* Submit Button */}
            <div className="flex justify-end space-x-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => navigate(`/admin/photographers/${photographerId}`)}
              >
                Cancel
              </Button>
              <Button 
                type="submit" 
                disabled={updateMutation.isPending}
              >
                {updateMutation.isPending ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4 mr-2" />
                    Save Changes
                  </>
                )}
              </Button>
            </div>
          </form>
        </Form>
      </div>
    </AdminLayout>
  );
}