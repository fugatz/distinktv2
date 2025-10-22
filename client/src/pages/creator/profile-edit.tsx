import { useState, useEffect, useRef } from "react";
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
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { Loader2, Save, User, Upload, CheckCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { queryClient } from "@/lib/queryClient";
import { LocationPreferenceSelector } from "@/components/location/LocationPreferenceSelector";
import { SpotifyOAuthForm } from "@/components/questionnaire/spotify-oauth-form";
import { ChangeEmailForm } from '@/components/auth/change-email-form';
import { ChangePasswordForm } from '@/components/auth/change-password-form';
import MultiSelectFormField from "@/components/ui/multi-select-field";
import CreatorLayout from '@/components/creator/layout';
import { TikTokIntegration } from '@/components/creator/tiktok-integration';
import { YouTubeIntegration } from '@/components/creator/youtube-integration';
import { CountryCitizenshipSelector } from '@/components/form/CountryCitizenshipSelector';
import type { CreatorProfile } from "@shared/schema";

const creatorProfileSchema = z.object({
  displayName: z.string().min(2, "Display name must be at least 2 characters"),
  bio: z.string().optional(),
  shortBio: z.string().max(150, "Short bio must be 150 characters or less").optional(),
  location: z.string().optional(),
  website: z.string().url().optional().or(z.literal("")),
  availableForWork: z.boolean(),
  nationality: z.string().optional(),
  phoneNumber: z.string().optional(),
  gender: z.string().optional(),
  immigrationStatus: z.array(z.string()).optional().default([]),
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
  const [activeTab, setActiveTab] = useState("basic");
  const [profilePhotoUrl, setProfilePhotoUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  
  // Track if form has been initialized to prevent repeated resets (closes popovers!)
  const formInitialized = useRef(false);

  const { data: profile, isLoading, error } = useQuery<CreatorProfile>({
    queryKey: ["/api/creator/profile/current"],
    enabled: true,
    retry: 2,
  });

  const { data: currentUser } = useQuery<{ id: number; email: string; profileImageUrl?: string | null }>({
    queryKey: ["/api/me"],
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
      nationality: "",
      phoneNumber: "",
      gender: "",
      immigrationStatus: [],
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
    // Guard form.reset to only run ONCE to prevent closing popovers and clearing selections
    if (profile && !formInitialized.current) {
      formInitialized.current = true;
      
      // Backward compatibility: convert comma-separated string to array AND strip JSON artifacts
      const immigrationStatus = (() => {
        const raw = profile.immigrationStatus;
        
        // Helper function to clean malformed JSON values
        const cleanValue = (val: string): string | null => {
          if (!val || typeof val !== 'string') return null;
          
          // Strip JSON artifacts: quotes, braces, brackets, backslashes
          let cleaned = val
            .replace(/^["'{}\[\]]+|["'{}\[\]]+$/g, '') // Remove leading/trailing quotes, braces, brackets
            .replace(/\\"/g, '"') // Unescape quotes
            .replace(/\\\\/g, '') // Remove escaped backslashes
            .replace(/^"+|"+$/g, '') // Remove any remaining leading/trailing quotes
            .trim();
          
          return cleaned.length > 0 ? cleaned : null;
        };
        
        if (Array.isArray(raw)) {
          return raw.map(v => cleanValue(String(v))).filter((v): v is string => v !== null);
        }
        if (typeof raw === "string" && raw.length > 0) {
          return raw.split(",").map(c => cleanValue(c.trim())).filter((v): v is string => v !== null);
        }
        return [];
      })();
      
      form.reset({
        displayName: profile.displayName || "",
        bio: profile.bio || "",
        shortBio: profile.shortBio || "",
        location: profile.location || "",
        website: profile.website || "",
        availableForWork: profile.availableForWork ?? true,
        nationality: profile.nationality || "",
        phoneNumber: profile.phoneNumber || "",
        gender: profile.gender || "",
        immigrationStatus,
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
  }, [profile]); // Removed 'form' to prevent unnecessary re-renders

  // Set profile photo from user's profileImageUrl with fallback to creator photoUrl
  useEffect(() => {
    if (currentUser?.profileImageUrl || profile?.photoUrl) {
      // Prioritize user's profileImageUrl over creator photoUrl
      const imageUrl = currentUser?.profileImageUrl || profile?.photoUrl;
      setProfilePhotoUrl(imageUrl || null);
    }
  }, [currentUser?.profileImageUrl, profile?.photoUrl]);

  const updateMutation = useMutation({
    mutationFn: async (data: CreatorProfileForm) => {
      if (!profile?.id) throw new Error("No profile ID");
      const res = await fetch(`/api/creators/${profile.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          ...data,
          baseContentRate: data.baseContentRate ? Math.round(data.baseContentRate * 100) : null,
          minProjectBudget: data.minProjectBudget ? Math.round(data.minProjectBudget * 100) : null,
        }),
      });
      if (!res.ok) throw new Error("Update failed");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/creator/profile/current"] });
      toast({
        title: "Profile updated",
        description: "Your changes have been saved",
      });
    },
    onError: (err: Error) => {
      toast({
        variant: "destructive",
        title: "Update failed",
        description: err.message,
      });
    },
  });

  const handleProfilePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !profile?.id) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast({
        title: "Error",
        description: "Please select an image file",
        variant: "destructive",
      });
      return;
    }

    // Validate file size (5MB max)
    if (file.size > 5 * 1024 * 1024) {
      toast({
        title: "Error",
        description: "Image must be less than 5MB",
        variant: "destructive",
      });
      return;
    }

    setUploading(true);
    const formData = new FormData();
    formData.append('photo', file);
    formData.append('category', 'creator_photo');

    try {
      const response = await fetch(`/api/creators/${profile.id}/photo`, {
        method: 'POST',
        body: formData,
        credentials: 'include',
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ message: 'Upload failed' }));
        throw new Error(errorData.message || 'Upload failed');
      }

      const data = await response.json();
      setProfilePhotoUrl(data.photoUrl);
      queryClient.invalidateQueries({ queryKey: ["/api/creator/profile/current"] });
      toast({
        title: "Success",
        description: "Profile photo updated successfully",
      });
    } catch (error) {
      console.error('Photo upload error:', error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to upload photo",
        variant: "destructive",
      });
    } finally {
      setUploading(false);
      // Reset file input
      if (e.target) {
        e.target.value = '';
      }
    }
  };

  const onSubmit = (data: CreatorProfileForm) => {
    updateMutation.mutate(data);
  };

  if (isLoading) {
    return (
      <CreatorLayout title="Edit Profile">
        <div className="flex justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </CreatorLayout>
    );
  }

  if (error) {
    return (
      <CreatorLayout title="Edit Profile">
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-2">Error Loading Profile</h2>
          <p className="text-sm text-muted-foreground">{error.message}</p>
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
      <div className="container mx-auto px-4 py-4 max-w-4xl">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="mb-4">
            <TabsTrigger value="basic">Basic Information</TabsTrigger>
            <TabsTrigger value="location">Location Preferences</TabsTrigger>
            <TabsTrigger value="integrations">Integrations</TabsTrigger>
            <TabsTrigger value="spotify">Spotify</TabsTrigger>
            <TabsTrigger value="security">Security</TabsTrigger>
          </TabsList>

          <Form {...form}>
            <TabsContent value="basic">
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle>Basic Information</CardTitle>
                  <CardDescription>
                    Update your basic profile information and creator details.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Profile Photo */}
                  <div className="mb-6">
                    <h3 className="text-lg font-medium mb-4">Profile Photo</h3>
                    <div className="flex items-center space-x-6">
                      <div className="flex-shrink-0">
                        {profilePhotoUrl ? (
                          <img 
                            src={profilePhotoUrl} 
                            alt="Profile photo" 
                            className="w-24 h-24 rounded-full object-cover"
                          />
                        ) : (
                          <div className="w-24 h-24 bg-gray-200 rounded-full flex items-center justify-center">
                            <User className="h-8 w-8 text-gray-400" />
                          </div>
                        )}
                      </div>
                      <div className="flex-1">
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleProfilePhotoUpload}
                          className="hidden"
                          id="photo-upload"
                        />
                        <label
                          htmlFor="photo-upload"
                          className={`cursor-pointer inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 ${uploading ? 'opacity-50 cursor-not-allowed' : ''}`}
                        >
                          {uploading ? (
                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          ) : (
                            <Upload className="w-4 h-4 mr-2" />
                          )}
                          {uploading ? 'Uploading...' : 'Upload Photo'}
                        </label>
                      </div>
                    </div>
                  </div>
                  <Separator className="my-6" />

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
                    name="bio"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Biography</FormLabel>
                        <FormControl>
                          <Textarea {...field} rows={4} placeholder="Tell us about yourself and your content" className="min-h-32" />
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
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue />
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

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <FormField
                      control={form.control}
                      name="nationality"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Nationality</FormLabel>
                          <FormControl>
                            <Input {...field} placeholder="e.g., American, British" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="phoneNumber"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Phone Number</FormLabel>
                          <FormControl>
                            <Input {...field} placeholder="+1 234 567 8900" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="gender"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Gender</FormLabel>
                          <FormControl>
                            <Input {...field} placeholder="e.g., Male, Female, Non-binary" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="immigrationStatus"
                      render={({ field }) => {
                        // Normalize field value to ensure it's always an array of plain strings
                        const normalizedValue = Array.isArray(field.value)
                          ? field.value.map(v => typeof v === 'string' ? v : String(v)).filter(Boolean)
                          : [];
                        
                        return (
                          <FormItem className="relative z-50">
                            <FormLabel>Country of Citizenship</FormLabel>
                            <CountryCitizenshipSelector
                              value={normalizedValue}
                              onChange={(value: string[]) => {
                                console.log('🔄 Form field onChange received:', value);
                                // Ensure we're only storing plain strings
                                const cleanValue = value.map(v => typeof v === 'string' ? v : String(v)).filter(Boolean);
                                field.onChange(cleanValue);
                              }}
                              placeholder="Select countries where you are a citizen..."
                            />
                            <FormDescription>
                              Select all countries where you are a citizen. This information helps match you with projects based on regional work eligibility.
                            </FormDescription>
                            <FormMessage />
                          </FormItem>
                        );
                      }}
                    />
                  </div>

                  <Separator className="my-6" />

                  {/* Creator-specific fields */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <FormField
                      control={form.control}
                      name="creatorType"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Creator Type</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value}>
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
                          <Select onValueChange={field.onChange} value={field.value}>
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
                  </div>

                  <FormField
                    control={form.control}
                    name="contentNiche"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Content Niche (Select all that apply)</FormLabel>
                        <FormControl>
                          <div className="grid grid-cols-3 gap-2">
                            {contentNiches.map((niche) => {
                              const isSelected = field.value?.includes(niche);
                              return (
                                <button
                                  key={niche}
                                  type="button"
                                  onClick={() => {
                                    const currentValue = field.value || [];
                                    const newValue = isSelected
                                      ? currentValue.filter((n) => n !== niche)
                                      : [...currentValue, niche];
                                    field.onChange(newValue);
                                  }}
                                  className={`p-2 text-sm rounded-md border transition-colors ${
                                    isSelected
                                      ? "bg-gray-900 text-white border-gray-900"
                                      : "bg-white text-gray-700 border-gray-200 hover:border-gray-400"
                                  }`}
                                  data-testid={`niche-${niche.toLowerCase().replace(/\s+/g, '-')}`}
                                >
                                  {isSelected && (
                                    <CheckCircle className="h-3 w-3 inline mr-1" />
                                  )}
                                  {niche}
                                </button>
                              );
                            })}
                          </div>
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
                        </div>
                        <FormControl>
                          <Switch checked={field.value} onCheckedChange={field.onChange} />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                </CardContent>
                <CardFooter className="flex justify-end">
                  <Button
                    type="submit"
                    onClick={form.handleSubmit(onSubmit)}
                    disabled={updateMutation.isPending}
                  >
                    {updateMutation.isPending ? (
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    ) : (
                      <Save className="h-4 w-4 mr-2" />
                    )}
                    Save Changes
                  </Button>
                </CardFooter>
              </Card>
            </TabsContent>

            <TabsContent value="location">
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle>Location Preferences</CardTitle>
                  <CardDescription>
                    Configure where you're available to work and your travel preferences.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <LocationPreferenceSelector
                    strategy={form.watch("locationStrategy") || "anywhere"}
                    preferredCountries={form.watch("preferredCountries") || []}
                    excludedCountries={form.watch("excludedCountries") || []}
                    homeBaseCountry={form.watch("homeBaseCountry") || ""}
                    homeBaseCity={form.watch("homeBaseCity") || ""}
                    maxTravelDistance={form.watch("maxTravelDistance") || 500}
                    remoteWorkAvailable={form.watch("remoteWorkAvailable") || false}
                    onStrategyChange={(strategy) => form.setValue("locationStrategy", strategy as any, { shouldDirty: true, shouldTouch: true, shouldValidate: true })}
                    onCountriesChange={(preferred, excluded) => {
                      form.setValue("preferredCountries", preferred, { shouldDirty: true, shouldTouch: true, shouldValidate: true });
                      form.setValue("excludedCountries", excluded, { shouldDirty: true, shouldTouch: true, shouldValidate: true });
                    }}
                    onHomeBaseChange={(country, city) => {
                      form.setValue("homeBaseCountry", country, { shouldDirty: true, shouldTouch: true, shouldValidate: true });
                      form.setValue("homeBaseCity", city, { shouldDirty: true, shouldTouch: true, shouldValidate: true });
                    }}
                    onMaxTravelDistanceChange={(distance) => form.setValue("maxTravelDistance", distance, { shouldDirty: true, shouldTouch: true, shouldValidate: true })}
                    onRemoteWorkChange={(available) => form.setValue("remoteWorkAvailable", available, { shouldDirty: true, shouldTouch: true, shouldValidate: true })}
                    talentType="creator"
                  />
                </CardContent>
                <CardFooter className="flex justify-end">
                  <Button
                    type="submit"
                    onClick={form.handleSubmit(onSubmit)}
                    disabled={updateMutation.isPending}
                  >
                    {updateMutation.isPending ? (
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    ) : (
                      <Save className="h-4 w-4 mr-2" />
                    )}
                    Save Changes
                  </Button>
                </CardFooter>
              </Card>
            </TabsContent>

            <TabsContent value="integrations">
              <div className="space-y-6">
                {/* TikTok Integration - Available to all creators */}
                <TikTokIntegration 
                  creatorId={profile?.id || 0}
                  onConnectionChange={() => {
                    queryClient.invalidateQueries({ queryKey: ["/api/creator/profile/current"] });
                  }}
                />
                
                {/* YouTube Integration - Available to all creators */}
                <YouTubeIntegration 
                  creatorId={profile?.id || 0}
                />
              </div>
            </TabsContent>

            <TabsContent value="spotify">
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle>Spotify Integration</CardTitle>
                  <CardDescription>
                    Connect your Spotify account for music-based project matching.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <SpotifyOAuthForm 
                    talentId={profile?.id || 0}
                    talentType="creator"
                    initialData={null}
                    onSubmit={() => {}}
                  />
                </CardContent>
                <CardFooter className="flex justify-end">
                  <Button
                    type="submit"
                    onClick={form.handleSubmit(onSubmit)}
                    disabled={updateMutation.isPending}
                  >
                    {updateMutation.isPending ? (
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    ) : (
                      <Save className="h-4 w-4 mr-2" />
                    )}
                    Save Changes
                  </Button>
                </CardFooter>
              </Card>
            </TabsContent>
          </Form>

          <TabsContent value="security">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle>Security Settings</CardTitle>
                <CardDescription>
                  Manage your account security, email, and password
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid md:grid-cols-2 gap-6">
                  <ChangeEmailForm />
                  <ChangePasswordForm />
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </CreatorLayout>
  );
}
