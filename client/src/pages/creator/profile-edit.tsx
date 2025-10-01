import { useState, useEffect } from "react";
import { useParams, useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { queryClient } from "@/lib/queryClient";
import { LocationPreferenceSelector } from "@/components/location/LocationPreferenceSelector";
import MultiSelectFormField from "@/components/ui/multi-select-field";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import CreatorLayout from '@/components/creator/layout';
import type { CreatorProfile } from "@shared/schema";
import { ChangeEmailForm } from '@/components/auth/change-email-form';
import { ChangePasswordForm } from '@/components/auth/change-password-form';

const creatorProfileSchema = z.object({
  displayName: z.string().min(2, "Display name must be at least 2 characters"),
  bio: z.string().optional(),
  shortBio: z.string().max(150, "Short bio must be 150 characters or less").optional(),
  location: z.string().optional(),
  website: z.string().url().optional().or(z.literal("")),
  availableForWork: z.boolean(),
  experienceLevel: z.enum(["emerging", "mid-level", "established", "veteran"]),
  creatorType: z.enum(["content_creator", "influencer", "hybrid"]),
  primaryPlatform: z.enum(["tiktok", "youtube", "instagram", "multi_platform"]),
  contentNiche: z.array(z.string()).min(1, "Select at least one content niche"),
  secondaryNiches: z.array(z.string()).optional(),
  turnaroundTime: z.enum(["24-48h", "3-5days", "1week", "2weeks"]),
  responseTime: z.enum(["instant", "same_day", "24h", "48h"]),
  preferredBrands: z.array(z.string()).optional(),
  avoidBrands: z.array(z.string()).optional(),
  languages: z.array(z.string()).min(1, "Select at least one language"),
  captionLanguages: z.array(z.string()).min(1, "Select at least one caption language"),
  baseContentRate: z.number().min(0).optional(),
  preferredDealStructure: z.enum(["per_post", "package", "campaign", "flexible"]),
  minProjectBudget: z.number().min(0).optional(),
  travelWillingness: z.enum(["local_only", "regional", "national", "international"]),
  remoteContentCapable: z.boolean(),
  commercialExperience: z.boolean(),
  traditionalMediaInterest: z.boolean(),
  
  // Location preference fields
  locationStrategy: z.enum(["anywhere", "inclusive", "exclusive", "home_base_only"]),
  preferredCountries: z.array(z.string()).optional(),
  excludedCountries: z.array(z.string()).optional(),
  homeBaseCountry: z.string().optional(),
  homeBaseCity: z.string().optional(),
  homeBaseLat: z.number().optional(),
  homeBaseLng: z.number().optional(),
  maxTravelDistance: z.number().optional(),
  remoteWorkAvailable: z.boolean(),
  locationNotes: z.string().optional(),
});

type CreatorProfileForm = z.infer<typeof creatorProfileSchema>;

const contentNiches = [
  "Fashion", "Beauty", "Lifestyle", "Travel", "Food", "Fitness",
  "Tech", "Gaming", "Music", "Comedy", "Education", "DIY",
  "Home & Garden", "Parenting", "Business", "Finance", "Art",
  "Photography", "Sports", "Entertainment", "Health & Wellness"
];

const languages = [
  "English", "Spanish", "French", "German", "Italian", "Portuguese",
  "Russian", "Japanese", "Korean", "Chinese", "Arabic", "Hindi",
  "Dutch", "Swedish", "Polish", "Turkish", "Indonesian", "Vietnamese"
];

export default function CreatorProfileEdit() {
  const { id } = useParams<{ id: string }>();
  const [, navigate] = useLocation();
  const { toast } = useToast();

  const { data: profile, isLoading, error } = useQuery<CreatorProfile>({
    queryKey: ["/api/creator/profile/current"],
    enabled: true, // Always try to fetch
    retry: 2,
  });

  const form = useForm<CreatorProfileForm>({
    resolver: zodResolver(creatorProfileSchema),
    defaultValues: {
      displayName: "",
      bio: "",
      shortBio: "",
      location: "",
      website: "",
      availableForWork: true,
      experienceLevel: "emerging",
      creatorType: "content_creator",
      primaryPlatform: "multi_platform",
      contentNiche: [],
      secondaryNiches: [],
      turnaroundTime: "3-5days",
      responseTime: "24h",
      preferredBrands: [],
      avoidBrands: [],
      languages: ["English"],
      captionLanguages: ["English"],
      baseContentRate: 0,
      preferredDealStructure: "flexible",
      minProjectBudget: 0,
      travelWillingness: "local_only",
      remoteContentCapable: true,
      commercialExperience: false,
      traditionalMediaInterest: false,
      locationStrategy: "anywhere",
      preferredCountries: [],
      excludedCountries: [],
      homeBaseCountry: "",
      homeBaseCity: "",
      remoteWorkAvailable: false,
      locationNotes: "",
    },
  });

  useEffect(() => {
    if (profile) {
      form.reset({
        displayName: profile.displayName || "",
        bio: profile.bio || "",
        shortBio: profile.shortBio || "",
        location: profile.location || "",
        website: profile.website || "",
        availableForWork: profile.availableForWork ?? true,
        experienceLevel: profile.experienceLevel || "emerging",
        creatorType: profile.creatorType || "content_creator",
        primaryPlatform: profile.primaryPlatform || "multi_platform",
        contentNiche: profile.contentNiche || [],
        secondaryNiches: profile.secondaryNiches || [],
        turnaroundTime: profile.turnaroundTime || "3-5days",
        responseTime: profile.responseTime || "24h",
        preferredBrands: profile.preferredBrands || [],
        avoidBrands: profile.avoidBrands || [],
        languages: profile.languages || ["English"],
        captionLanguages: profile.captionLanguages || ["English"],
        baseContentRate: profile.baseContentRate ? profile.baseContentRate / 100 : 0,
        preferredDealStructure: profile.preferredDealStructure || "flexible",
        minProjectBudget: profile.minProjectBudget ? profile.minProjectBudget / 100 : 0,
        travelWillingness: profile.travelWillingness || "local_only",
        remoteContentCapable: profile.remoteContentCapable ?? true,
        commercialExperience: profile.commercialExperience ?? false,
        traditionalMediaInterest: profile.traditionalMediaInterest ?? false,
        locationStrategy: profile.locationStrategy || "anywhere",
        preferredCountries: profile.preferredCountries || [],
        excludedCountries: profile.excludedCountries || [],
        homeBaseCountry: profile.homeBaseCountry || "",
        homeBaseCity: profile.homeBaseCity || "",
        homeBaseLat: profile.homeBaseLat || undefined,
        homeBaseLng: profile.homeBaseLng || undefined,
        maxTravelDistance: profile.maxTravelDistance || undefined,
        remoteWorkAvailable: profile.remoteWorkAvailable ?? false,
        locationNotes: profile.locationNotes || "",
      });
    }
  }, [profile, form]);

  const updateMutation = useMutation({
    mutationFn: async (data: CreatorProfileForm) => {
      if (!profile?.id) {
        throw new Error("Profile ID not found");
      }
      
      const response = await fetch(`/api/creators/${profile.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          ...data,
          baseContentRate: data.baseContentRate ? Math.round(data.baseContentRate * 100) : undefined,
          minProjectBudget: data.minProjectBudget ? Math.round(data.minProjectBudget * 100) : undefined,
        }),
      });

      if (!response.ok) {
        const error = await response.text();
        throw new Error(error || "Failed to update profile");
      }

      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Profile updated",
        description: "Your profile has been successfully updated.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/creator/profile/current"] });
      navigate("/creator/dashboard");
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update profile",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: CreatorProfileForm) => {
    updateMutation.mutate(data);
  };

  if (isLoading) {
    return (
      <CreatorLayout title="Edit Profile">
        <div className="flex items-center justify-center min-h-96">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto mb-4"></div>
            <p>Loading profile...</p>
          </div>
        </div>
      </CreatorLayout>
    );
  }

  if (error) {
    return (
      <CreatorLayout title="Edit Profile">
        <div className="flex items-center justify-center min-h-96">
          <div className="text-center">
            <p className="text-red-500 mb-4">Failed to load profile</p>
            <p className="text-sm text-muted-foreground">{error.message}</p>
          </div>
        </div>
      </CreatorLayout>
    );
  }

  if (!profile) {
    return (
      <CreatorLayout title="Edit Profile">
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-2">Creator profile not found</h2>
          <Button onClick={() => navigate("/creator/dashboard")}>Back to Dashboard</Button>
        </div>
      </CreatorLayout>
    );
  }

  return (
    <CreatorLayout title="Edit Profile">
      <div className="space-y-6">
        <div className="mb-6">
          <h1 className="text-3xl font-bold">Edit Creator Profile</h1>
          <p className="text-muted-foreground">
            Update your profile information and preferences
          </p>
        </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <Tabs defaultValue="basic" className="w-full">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="basic">Basic Info</TabsTrigger>
              <TabsTrigger value="content">Content</TabsTrigger>
              <TabsTrigger value="location">Location</TabsTrigger>
              <TabsTrigger value="preferences">Preferences</TabsTrigger>
            </TabsList>

            <TabsContent value="basic" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Basic Information</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <FormField
                    control={form.control}
                    name="displayName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Display Name</FormLabel>
                        <FormControl>
                          <Input {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="shortBio"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Short Bio</FormLabel>
                        <FormControl>
                          <Textarea
                            {...field}
                            maxLength={150}
                            placeholder="Brief description for your profile card (150 chars max)"
                          />
                        </FormControl>
                        <FormDescription>
                          {field.value?.length || 0}/150 characters
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="bio"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Full Bio</FormLabel>
                        <FormControl>
                          <Textarea
                            {...field}
                            rows={4}
                            placeholder="Tell us more about yourself and your content"
                          />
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
                          <Input {...field} placeholder="City, Country" />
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
                          <Input {...field} type="url" placeholder="https://..." />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="availableForWork"
                    render={({ field }) => (
                      <FormItem className="flex items-center justify-between">
                        <div>
                          <FormLabel>Available for Work</FormLabel>
                          <FormDescription>
                            Let brands know if you're open to new collaborations
                          </FormDescription>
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
            </TabsContent>

            <TabsContent value="content" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Content & Platform Details</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <FormField
                    control={form.control}
                    name="experienceLevel"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Experience Level</FormLabel>
                        <Select
                          onValueChange={field.onChange}
                          defaultValue={field.value}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="emerging">Emerging (0-2 years)</SelectItem>
                            <SelectItem value="mid-level">Mid-Level (3-7 years)</SelectItem>
                            <SelectItem value="established">Established (8-15 years)</SelectItem>
                            <SelectItem value="veteran">Veteran (15+ years)</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="creatorType"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Creator Type</FormLabel>
                        <Select
                          onValueChange={field.onChange}
                          defaultValue={field.value}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="content_creator">Content Creator</SelectItem>
                            <SelectItem value="influencer">Influencer</SelectItem>
                            <SelectItem value="hybrid">Hybrid</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="primaryPlatform"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Primary Platform</FormLabel>
                        <Select
                          onValueChange={field.onChange}
                          defaultValue={field.value}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="tiktok">TikTok</SelectItem>
                            <SelectItem value="youtube">YouTube</SelectItem>
                            <SelectItem value="instagram">Instagram</SelectItem>
                            <SelectItem value="multi_platform">Multi-Platform</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="contentNiche"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Primary Content Niches</FormLabel>
                        <FormControl>
                          <MultiSelectFormField
                            options={contentNiches}
                            value={field.value}
                            onChange={field.onChange}
                            placeholder="Select your main content niches"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="secondaryNiches"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Secondary Niches (Optional)</FormLabel>
                        <FormControl>
                          <MultiSelectFormField
                            options={contentNiches}
                            value={field.value || []}
                            onChange={field.onChange}
                            placeholder="Select any secondary niches"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="languages"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Languages</FormLabel>
                        <FormControl>
                          <MultiSelectFormField
                            options={languages}
                            value={field.value}
                            onChange={field.onChange}
                            placeholder="Select languages you speak"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="captionLanguages"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Caption Languages</FormLabel>
                        <FormControl>
                          <MultiSelectFormField
                            options={languages}
                            value={field.value}
                            onChange={field.onChange}
                            placeholder="Select languages for captions"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="location" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Location Preferences</CardTitle>
                </CardHeader>
                <CardContent>
                  <LocationPreferenceSelector
                    strategy={form.watch("locationStrategy") as "anywhere" | "inclusive" | "exclusive" | "home_base_only"}
                    preferredCountries={form.watch("preferredCountries") || []}
                    excludedCountries={form.watch("excludedCountries") || []}
                    homeBaseCountry={form.watch("homeBaseCountry") || ""}
                    homeBaseCity={form.watch("homeBaseCity") || ""}
                    maxTravelDistance={form.watch("maxTravelDistance") || 500}
                    remoteWorkAvailable={form.watch("remoteWorkAvailable")}
                    talentType="creator"
                    onStrategyChange={(value) => form.setValue("locationStrategy", value as "anywhere" | "inclusive" | "exclusive" | "home_base_only")}
                    onCountriesChange={(preferred, excluded) => {
                      form.setValue("preferredCountries", preferred);
                      form.setValue("excludedCountries", excluded);
                    }}
                    onHomeBaseChange={(country, city) => {
                      form.setValue("homeBaseCountry", country);
                      form.setValue("homeBaseCity", city);
                    }}
                    onMaxTravelDistanceChange={(value) => form.setValue("maxTravelDistance", value)}
                    onRemoteWorkChange={(value) => form.setValue("remoteWorkAvailable", value)}
                  />
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="preferences" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Work Preferences</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <FormField
                    control={form.control}
                    name="turnaroundTime"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Typical Turnaround Time</FormLabel>
                        <Select
                          onValueChange={field.onChange}
                          defaultValue={field.value}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="24-48h">24-48 hours</SelectItem>
                            <SelectItem value="3-5days">3-5 days</SelectItem>
                            <SelectItem value="1week">1 week</SelectItem>
                            <SelectItem value="2weeks">2 weeks</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="responseTime"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Response Time</FormLabel>
                        <Select
                          onValueChange={field.onChange}
                          defaultValue={field.value}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="instant">Instant</SelectItem>
                            <SelectItem value="same_day">Same Day</SelectItem>
                            <SelectItem value="24h">24 hours</SelectItem>
                            <SelectItem value="48h">48 hours</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="preferredDealStructure"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Preferred Deal Structure</FormLabel>
                        <Select
                          onValueChange={field.onChange}
                          defaultValue={field.value}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="per_post">Per Post</SelectItem>
                            <SelectItem value="package">Package Deal</SelectItem>
                            <SelectItem value="campaign">Campaign Based</SelectItem>
                            <SelectItem value="flexible">Flexible</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="baseContentRate"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Base Content Rate ($)</FormLabel>
                        <FormControl>
                          <Input
                            {...field}
                            type="number"
                            onChange={(e) => field.onChange(parseFloat(e.target.value))}
                            placeholder="Starting price per piece"
                          />
                        </FormControl>
                        <FormDescription>
                          Your starting price per content piece
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="minProjectBudget"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Minimum Project Budget ($)</FormLabel>
                        <FormControl>
                          <Input
                            {...field}
                            type="number"
                            onChange={(e) => field.onChange(parseFloat(e.target.value))}
                            placeholder="Minimum project size"
                          />
                        </FormControl>
                        <FormDescription>
                          The minimum budget for projects you'll consider
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="travelWillingness"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Travel Willingness</FormLabel>
                        <Select
                          onValueChange={field.onChange}
                          defaultValue={field.value}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="local_only">Local Only</SelectItem>
                            <SelectItem value="regional">Regional</SelectItem>
                            <SelectItem value="national">National</SelectItem>
                            <SelectItem value="international">International</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="remoteContentCapable"
                    render={({ field }) => (
                      <FormItem className="flex items-center justify-between">
                        <div>
                          <FormLabel>Remote Content Capable</FormLabel>
                          <FormDescription>
                            Can you create content remotely?
                          </FormDescription>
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
                    name="commercialExperience"
                    render={({ field }) => (
                      <FormItem className="flex items-center justify-between">
                        <div>
                          <FormLabel>Commercial Experience</FormLabel>
                          <FormDescription>
                            Have you worked on commercial projects before?
                          </FormDescription>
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
                    name="traditionalMediaInterest"
                    render={({ field }) => (
                      <FormItem className="flex items-center justify-between">
                        <div>
                          <FormLabel>Traditional Media Interest</FormLabel>
                          <FormDescription>
                            Interested in traditional media opportunities?
                          </FormDescription>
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
            </TabsContent>
          </Tabs>

          <div className="flex gap-4 justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={() => navigate("/creator/dashboard")}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={updateMutation.isPending}>
              {updateMutation.isPending ? "Saving..." : "Save Changes"}
            </Button>
          </div>
        </form>
      </Form>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Security Settings</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid md:grid-cols-2 gap-6">
            <ChangeEmailForm />
            <ChangePasswordForm />
          </div>
        </CardContent>
      </Card>
      </div>
    </CreatorLayout>
  );
}