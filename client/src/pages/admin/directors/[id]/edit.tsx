import React, { useState } from "react";
import { useParams } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import AdminLayout from "@/components/admin/layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, Save, User } from "lucide-react";
import { Link } from "wouter";
import { queryClient } from "@/lib/queryClient";

const directorProfileSchema = z.object({
  bio: z.string().optional(),
  location: z.string().optional(),
  website: z.string().url().optional().or(z.literal("")),
  availableForWork: z.boolean(),
  experienceLevel: z.string().optional(),
  portfolioUrls: z.array(z.string().url()).optional(),
});

type DirectorProfileForm = z.infer<typeof directorProfileSchema>;

interface DirectorProfile {
  id: number;
  userId: number;
  bio: string;
  location: string;
  website: string;
  availableForWork: boolean;
  experienceLevel: string;
  portfolioUrls: string[];
  photoUrl: string;
  userName: string;
  userEmail: string;
  portfolioCount: number;
  tags: string[];
  spotifyPlaylistId?: string;
  spotifyConnected: boolean;
  createdAt: string;
  updatedAt: string;
}

export default function AdminDirectorEdit() {
  const { id } = useParams<{ id: string }>();
  const { toast } = useToast();
  const [portfolioInput, setPortfolioInput] = useState("");

  const { data: director, isLoading } = useQuery<DirectorProfile>({
    queryKey: [`/api/users/${id}/director-profile`],
    enabled: !!id,
  });

  const form = useForm<DirectorProfileForm>({
    resolver: zodResolver(directorProfileSchema),
    defaultValues: {
      bio: director?.bio || "",
      location: director?.location || "",
      website: director?.website || "",
      availableForWork: director?.availableForWork || false,
      experienceLevel: director?.experienceLevel || "",
      portfolioUrls: director?.portfolioUrls || [],
    },
  });

  // Update form values when director data loads
  React.useEffect(() => {
    if (director) {
      form.reset({
        bio: director.bio || "",
        location: director.location || "",
        website: director.website || "",
        availableForWork: director.availableForWork,
        experienceLevel: director.experienceLevel || "",
        portfolioUrls: director.portfolioUrls || [],
      });
    }
  }, [director, form]);

  const updateDirectorMutation = useMutation({
    mutationFn: async (data: DirectorProfileForm) => {
      const response = await fetch(`/api/directors/${director?.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!response.ok) {
        throw new Error('Failed to update director profile');
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/users/${id}/director-profile`] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/directors/search"] });
      toast({
        title: "Success",
        description: "Director profile updated successfully",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: DirectorProfileForm) => {
    updateDirectorMutation.mutate(data);
  };

  const addPortfolioUrl = () => {
    if (portfolioInput.trim()) {
      const currentUrls = form.getValues('portfolioUrls') || [];
      form.setValue('portfolioUrls', [...currentUrls, portfolioInput.trim()]);
      setPortfolioInput("");
    }
  };

  const removePortfolioUrl = (index: number) => {
    const currentUrls = form.getValues('portfolioUrls') || [];
    form.setValue('portfolioUrls', currentUrls.filter((_, i) => i !== index));
  };

  if (isLoading) {
    return (
      <AdminLayout>
        <div className="space-y-6">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-200 rounded w-1/4 mb-4"></div>
            <div className="h-4 bg-gray-200 rounded w-1/2"></div>
          </div>
        </div>
      </AdminLayout>
    );
  }

  if (!director) {
    return (
      <AdminLayout>
        <div className="space-y-6">
          <div className="flex items-center space-x-4">
            <Link href="/admin/directors">
              <Button variant="outline" size="sm">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Directors
              </Button>
            </Link>
            <h1 className="text-3xl font-bold text-gray-900">Director Not Found</h1>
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
          <div className="flex items-center space-x-4">
            <Link href={`/admin/directors/${id}/view`}>
              <Button variant="outline" size="sm">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to View
              </Button>
            </Link>
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Edit {director.userName}</h1>
              <p className="text-gray-600">Modify director profile information</p>
            </div>
          </div>
        </div>

        {/* Profile Header */}
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center space-x-4">
              <Avatar className="h-16 w-16">
                <AvatarImage src={director.photoUrl} alt={director.userName} />
                <AvatarFallback>
                  {director.userName?.split(' ').map(n => n[0]).join('')}
                </AvatarFallback>
              </Avatar>
              <div>
                <h2 className="text-xl font-semibold">{director.userName}</h2>
                <p className="text-gray-600">{director.userEmail}</p>
                <p className="text-sm text-gray-500">User ID: {director.userId} | Profile ID: {director.id}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Edit Form */}
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Profile Information</CardTitle>
                <CardDescription>
                  Update the director's profile details and availability status.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <FormField
                  control={form.control}
                  name="bio"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Biography</FormLabel>
                      <FormControl>
                        <Textarea 
                          {...field} 
                          placeholder="Enter director's biography..."
                          rows={4}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="location"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Location</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="e.g., Los Angeles, CA" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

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
                            <SelectItem value="mid-level">Mid-Level</SelectItem>
                            <SelectItem value="established">Established</SelectItem>
                            <SelectItem value="veteran">Veteran</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="website"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Website</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="https://example.com" />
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
                          Set whether this director is currently available for new projects.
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
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Portfolio URLs</CardTitle>
                <CardDescription>
                  Manage external portfolio links for this director.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex space-x-2">
                  <Input
                    value={portfolioInput}
                    onChange={(e) => setPortfolioInput(e.target.value)}
                    placeholder="https://example.com/portfolio"
                    onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addPortfolioUrl())}
                  />
                  <Button type="button" variant="outline" onClick={addPortfolioUrl}>
                    Add URL
                  </Button>
                </div>

                {form.watch('portfolioUrls')?.length > 0 && (
                  <div className="space-y-2">
                    {form.watch('portfolioUrls')?.map((url, index) => (
                      <div key={index} className="flex items-center justify-between p-2 border rounded">
                        <span className="text-sm">{url}</span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => removePortfolioUrl(index)}
                        >
                          Remove
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <div className="flex justify-end space-x-2">
              <Link href={`/admin/directors/${id}/view`}>
                <Button variant="outline">Cancel</Button>
              </Link>
              <Button 
                type="submit" 
                disabled={updateDirectorMutation.isPending}
              >
                <Save className="w-4 h-4 mr-2" />
                {updateDirectorMutation.isPending ? "Saving..." : "Save Changes"}
              </Button>
            </div>
          </form>
        </Form>
      </div>
    </AdminLayout>
  );
}