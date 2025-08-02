import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { ROUTES, API_ROUTES } from "@/lib/constants";

import { customUrlValidation } from "@/lib/validation-utils";



import DirectorLayout from "@/components/director/layout";
import { SpotifyOAuthForm } from "@/components/questionnaire/spotify-oauth-form";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { Loader2, Save, ArrowLeft, PlusCircle, X, Edit, FileVideo, Image as ImageIcon, Download, Music, Upload, User } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { ChangePasswordForm } from "@/components/auth/change-password-form";
import { LocationPreferenceSelector } from "@/components/location/LocationPreferenceSelector";

// Define the form schema
const directProfileSchema = z.object({
  bio: z.string().optional(),
  location: z.string().optional(),
  website: customUrlValidation("Please enter a valid website domain"),
  availableForWork: z.boolean().optional(),
  experienceLevel: z.string().optional(),
  reelUrl: customUrlValidation("Please enter a valid URL for your reel"),
  gender: z.string().optional(),
  nationality: z.string().optional(),
  territories: z.array(z.string()).optional(),
  dayRate: z.coerce.number().optional(),
  instagramUrl: customUrlValidation("Please enter a valid Instagram URL"),
  snapchatUrl: customUrlValidation("Please enter a valid Snapchat URL"),
  phoneNumber: z.string().optional(),
  immigrationStatus: z.string().optional(),
  // Location preference fields
  locationStrategy: z.enum(["anywhere", "inclusive", "exclusive", "home_base_only"]).optional(),
  preferredCountries: z.array(z.string()).optional(),
  excludedCountries: z.array(z.string()).optional(),
  homeBaseCountry: z.string().optional(),
  homeBaseCity: z.string().optional(),
  homeBaseLat: z.number().optional(),
  homeBaseLng: z.number().optional(),
  maxTravelDistance: z.number().optional(),
  remoteWorkAvailable: z.boolean().optional(),
  locationNotes: z.string().optional(),
  // Spotify fields
  spotifyUsername: z.string().optional().or(z.literal("")),
  allowPlaylistAnalysis: z.boolean().optional(),
  // Reel metadata fields
  reelVisualStyle: z.string().optional(),
  reelTheme: z.string().optional(),
  reelMood: z.string().optional(),
  reelPacing: z.string().optional(),
  reelColorPalette: z.string().optional(),
  reelLighting: z.string().optional(),
  reelCamerawork: z.string().optional(),
  reelNarrativeElements: z.string().optional(),
  reelSoundDesign: z.string().optional(),
});

type DirectorProfileFormValues = z.infer<typeof directProfileSchema>;

// Define a type for the tag
type Tag = {
  id: number;
  name: string;
  category: string;
};



// Define a type for the director profile
type DirectorProfileType = { 
  id: number;
  bio?: string;
  location?: string;
  website?: string;
  availableForWork?: boolean;
  experienceLevel?: string;
  reelUrl?: string;
  reelThumbnailUrl?: string;
  photoUrl?: string;
  gender?: string;
  nationality?: string;
  territories?: string[];
  dayRate?: number;
  instagramUrl?: string;
  snapchatUrl?: string;
  phoneNumber?: string;
  immigrationStatus?: string;

  // Location preference fields
  locationStrategy?: "anywhere" | "inclusive" | "exclusive" | "home_base_only";
  preferredCountries?: string[];
  excludedCountries?: string[];
  homeBaseCountry?: string;
  homeBaseCity?: string;
  homeBaseLat?: number;
  homeBaseLng?: number;
  maxTravelDistance?: number;
  remoteWorkAvailable?: boolean;
  locationNotes?: string;
  // Spotify-related fields
  spotifyUsername?: string;
  allowPlaylistAnalysis?: boolean;
  // Reel metadata fields
  reelVisualStyle?: string;
  reelTheme?: string;
  reelMood?: string;
  reelPacing?: string;
  reelColorPalette?: string;
  reelLighting?: string;
  reelCamerawork?: string;
  reelNarrativeElements?: string;
  reelSoundDesign?: string;
};

export default function DirectorProfileEdit() {
  const { user, isLoading: authLoading } = useAuth();

  const [activeTab, setActiveTab] = useState("basic");
  const [_location, setLocation] = useLocation();
  const { toast } = useToast();
  

  const [reelThumbnailUrl, setReelThumbnailUrl] = useState<string | null>(null);
  const [profilePhotoUrl, setProfilePhotoUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  // Debug authentication state
  console.log("Authentication state:", { 
    user: user ? { id: user.id, role: user.role, email: user.email } : null,
    isAuthenticated: !!user,
    isDirector: user?.role === "director",
    authLoading
  });

  // Fetch the current user's director profile using the proper endpoint
  const {
    data: userDirectorProfile,
    isLoading: userProfileLoading,
    error: userProfileError,
  } = useQuery({
    queryKey: ["/api/director/profile/current"],
    queryFn: async () => {
      console.log("Making request to /api/director/profile/current");
      const res = await fetch("/api/director/profile/current", {
        method: "GET",
        credentials: "include",
      });
      
      if (!res.ok) {
        const errorText = await res.text();
        console.error("Director profile fetch failed:", res.status, errorText);
        throw new Error(`Failed to fetch director profile: ${res.status}`);
      }
      
      const data = await res.json();
      console.log("Director profile data received:", data);
      return data;
    },
      // FIXED: More robust auth check - avoid premature queries
    enabled: !authLoading && !!user?.id && user.role === "director",
  });
  
  // Now fetch the detailed director profile using the profile ID
  const {
    data: directorProfile,
    isLoading: profileLoading,
    error: profileError,
  } = useQuery({
    queryKey: [API_ROUTES.DIRECTOR(userDirectorProfile?.id || 0)],
    enabled: !!userDirectorProfile?.id,
  });
  
  // Create a typed version of directorProfile to satisfy TypeScript
  const typedDirectorProfile = directorProfile as DirectorProfileType | undefined;



  // Force cache invalidation on mount to ensure fresh data
  useEffect(() => {
    if (userDirectorProfile?.id) {
      queryClient.invalidateQueries({ queryKey: [API_ROUTES.DIRECTOR(userDirectorProfile.id)] });
    }
  }, [userDirectorProfile?.id]);



  // Set up form with default values from the director profile
  const form = useForm<DirectorProfileFormValues>({
    resolver: zodResolver(directProfileSchema),
    defaultValues: {
      bio: "",
      location: "",
      website: "",
      availableForWork: true,
      experienceLevel: "",
      reelUrl: "",
      gender: "",
      nationality: "",
      territories: [],
      dayRate: undefined,
      instagramUrl: "",
      snapchatUrl: "",
      phoneNumber: "",
      immigrationStatus: "",
      // Location preference fields
      locationStrategy: "anywhere" as const,
      preferredCountries: [],
      excludedCountries: [],
      homeBaseCountry: "",
      homeBaseCity: "",
      homeBaseLat: undefined,
      homeBaseLng: undefined,
      maxTravelDistance: 500,
      remoteWorkAvailable: false,
      locationNotes: "",
      // Spotify fields
      spotifyUsername: "",
      allowPlaylistAnalysis: false,
      // Reel metadata fields
      reelVisualStyle: "",
      reelTheme: "",
      reelMood: "",
      reelPacing: "",
      reelColorPalette: "",
      reelLighting: "",
      reelCamerawork: "",
      reelNarrativeElements: "",
      reelSoundDesign: "",
    },
  });

  // Initialize form values when director profile data is loaded
  // Initialize profile photo URL when profile data is loaded
  useEffect(() => {
    if (typedDirectorProfile && typedDirectorProfile.photoUrl) {
      console.log("🖼️ Setting profile photo URL from database:", typedDirectorProfile.photoUrl);
      setProfilePhotoUrl(typedDirectorProfile.photoUrl);
    }
  }, [typedDirectorProfile]);
  
  // FIXED: Handle 401 errors and redirect to login
  useEffect(() => {
    if (userProfileError && userProfileError.message.includes("401")) {
      console.log("🔓 401 error detected, redirecting to login");
      toast({
        title: "Session Expired", 
        description: "Please log in again to continue.",
        variant: "destructive",
      });
      setLocation(ROUTES.LOGIN);
    }
  }, [userProfileError, setLocation, toast]);
  
  // Handle profile photo upload
  const handleProfilePhotoUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    if (!event.target.files || event.target.files.length === 0) {
      console.warn("No files selected for upload");
      return;
    }
    
    const file = event.target.files[0];
    if (!file) return;
    
    // Validate file is an image
    if (!file.type.startsWith('image/')) {
      toast({
        title: "Invalid File Type",
        description: "Please upload an image file (JPG, PNG, etc.)",
        variant: "destructive",
      });
      return;
    }
    
    // Make sure we have a valid directorProfile with ID
    if (!typedDirectorProfile || !typedDirectorProfile.id) {
      toast({
        title: "Error",
        description: "Director profile not found. Please refresh and try again.",
        variant: "destructive",
      });
      return;
    }
    
    try {
      setUploading(true);
      
      // Create form data
      const formData = new FormData();
      formData.append('photo', file);
      
      // Upload the photo
      console.log(`🔄 [CLIENT] === STARTING CLIENT UPLOAD DEBUG ===`);
      console.log(`🔄 [CLIENT] File details:`);
      console.log(`🔄 [CLIENT] - Name: ${file.name}`);
      console.log(`🔄 [CLIENT] - Size: ${file.size} bytes`);
      console.log(`🔄 [CLIENT] - Type: ${file.type}`);
      console.log(`🔄 [CLIENT] - Last modified: ${new Date(file.lastModified)}`);
      console.log(`🔄 [CLIENT] - Director profile ID: ${typedDirectorProfile.id}`);
      console.log(`🔄 [CLIENT] - Upload URL: ${API_ROUTES.DIRECTOR_PHOTO_UPLOAD(typedDirectorProfile.id)}`);
      console.log(`🔄 [CLIENT] - FormData contents:`, Array.from(formData.entries()));
      
      const uploadResponse = await fetch(
        API_ROUTES.DIRECTOR_PHOTO_UPLOAD(typedDirectorProfile.id),
        {
          method: 'POST',
          credentials: 'include',
          body: formData,
        }
      );
      
      console.log(`📡 [CLIENT] Upload response received:`);
      console.log(`📡 [CLIENT] - Status: ${uploadResponse.status} ${uploadResponse.statusText}`);
      console.log(`📡 [CLIENT] - Headers:`, Object.fromEntries(uploadResponse.headers.entries()));
      
      if (!uploadResponse.ok) {
        const errorData = await uploadResponse.json();
        console.error('❌ [CLIENT] Upload failed:', errorData);
        throw new Error(errorData.message || "Failed to upload photo");
      }
      
      const responseData = await uploadResponse.json();
      console.log('✅ [CLIENT] Upload response data:', responseData);
      const { photoUrl } = responseData;
      console.log('✅ [CLIENT] Extracted photo URL:', photoUrl);
      console.log(`🔄 [CLIENT] === CLIENT UPLOAD DEBUG COMPLETE ===`);
      
      // Update the profile with the new photo URL
      setProfilePhotoUrl(photoUrl);
      
      // CRITICAL: Update the database with the new photo URL
      const updateResponse = await fetch(`/api/directors/${typedDirectorProfile.id}/photo`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json'
        },
        credentials: 'include',
        body: JSON.stringify({ photoUrl })
      });
      
      if (!updateResponse.ok) {
        throw new Error('Failed to update profile photo URL in database');
      }
      
      // Show success message and refresh queries
      toast({
        title: "Profile Photo Updated",
        description: "Your profile photo has been successfully updated.",
      });
      
      // Invalidate queries to reflect the updated photo
      await queryClient.invalidateQueries({ queryKey: ["/api/director/profile/current"] });
      await queryClient.invalidateQueries({ queryKey: ["/api/me"] });
      
      // Force refetch to get the latest data
      queryClient.refetchQueries({ queryKey: ["/api/director/profile/current"] });
      
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to upload photo",
        variant: "destructive",
      });
    } finally {
      setUploading(false);
    }
  };

  useEffect(() => {
    if (typedDirectorProfile) {
      form.reset({
        bio: typedDirectorProfile.bio || "",
        location: typedDirectorProfile.location || "",
        website: typedDirectorProfile.website || "",
        availableForWork: typedDirectorProfile.availableForWork !== undefined ? typedDirectorProfile.availableForWork : true,
        experienceLevel: typedDirectorProfile.experienceLevel || "",
        reelUrl: typedDirectorProfile.reelUrl || "",
        gender: typedDirectorProfile.gender || "",
        nationality: typedDirectorProfile.nationality || "",
        territories: typedDirectorProfile.territories || [],
        dayRate: typedDirectorProfile.dayRate || undefined,
        instagramUrl: typedDirectorProfile.instagramUrl || "",
        snapchatUrl: typedDirectorProfile.snapchatUrl || "",
        phoneNumber: typedDirectorProfile.phoneNumber || "",
        immigrationStatus: typedDirectorProfile.immigrationStatus || "",
        // Location preference fields
        locationStrategy: typedDirectorProfile.locationStrategy || "anywhere",
        preferredCountries: typedDirectorProfile.preferredCountries || [],
        excludedCountries: typedDirectorProfile.excludedCountries || [],
        homeBaseCountry: typedDirectorProfile.homeBaseCountry || "",
        homeBaseCity: typedDirectorProfile.homeBaseCity || "",
        homeBaseLat: typedDirectorProfile.homeBaseLat || undefined,
        homeBaseLng: typedDirectorProfile.homeBaseLng || undefined,
        maxTravelDistance: typedDirectorProfile.maxTravelDistance || 500,
        remoteWorkAvailable: typedDirectorProfile.remoteWorkAvailable || false,
        locationNotes: typedDirectorProfile.locationNotes || "",
        // Spotify fields
        spotifyUsername: typedDirectorProfile.spotifyUsername || "",
        allowPlaylistAnalysis: typedDirectorProfile.allowPlaylistAnalysis || false,
        // Reel metadata fields
        reelVisualStyle: typedDirectorProfile.reelVisualStyle || "",
        reelTheme: typedDirectorProfile.reelTheme || "",
        reelMood: typedDirectorProfile.reelMood || "",
        reelPacing: typedDirectorProfile.reelPacing || "",
        reelColorPalette: typedDirectorProfile.reelColorPalette || "",
        reelLighting: typedDirectorProfile.reelLighting || "",
        reelCamerawork: typedDirectorProfile.reelCamerawork || "",
        reelNarrativeElements: typedDirectorProfile.reelNarrativeElements || "",
        reelSoundDesign: typedDirectorProfile.reelSoundDesign || "",
      });
      
      // Load reel thumbnail if available
      if (typedDirectorProfile.reelThumbnailUrl) {
        setReelThumbnailUrl(typedDirectorProfile.reelThumbnailUrl);
      }
      

    }
  }, [typedDirectorProfile, form]);





  // Update profile mutation
  const updateProfileMutation = useMutation({
    mutationFn: async (data: DirectorProfileFormValues) => {
      // Make sure we have a valid directorProfile with ID
      if (!typedDirectorProfile || !typedDirectorProfile.id) {
        throw new Error("Director profile not found. Please refresh and try again.");
      }
      
      return await apiRequest(
        "PATCH",
        API_ROUTES.DIRECTOR(typedDirectorProfile.id),
        data
      );
    },
    onSuccess: () => {
      toast({
        title: "Profile Updated",
        description: "Your profile has been successfully updated.",
      });
      // Invalidate both profile queries to ensure everything is updated
      queryClient.invalidateQueries({ queryKey: [API_ROUTES.DIRECTOR(userDirectorProfile?.id || 0)] });
      queryClient.invalidateQueries({ queryKey: [API_ROUTES.DIRECTOR_QUESTIONNAIRE(user?.id || 0)] });
      // FIXED: Refresh auth session after auth-affecting mutations
      queryClient.invalidateQueries({ queryKey: ["/api/me"] });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });
  
  // Update reel thumbnail mutation
  const updateReelThumbnailMutation = useMutation({
    mutationFn: async (thumbnailUrl: string) => {
      // Make sure we have a valid directorProfile with ID
      if (!typedDirectorProfile || !typedDirectorProfile.id) {
        throw new Error("Director profile not found. Please refresh and try again.");
      }
      
      const res = await apiRequest(
        "PATCH",
        API_ROUTES.DIRECTOR_REEL_THUMBNAIL(typedDirectorProfile.id),
        { reelThumbnailUrl: thumbnailUrl }
      );
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || "Failed to update reel thumbnail");
      }
      return await res.json();
    },
    onSuccess: () => {
      toast({
        title: "Thumbnail Saved",
        description: "Your reel thumbnail has been successfully saved.",
      });
      // Invalidate profile query to reflect the updated thumbnail
      queryClient.invalidateQueries({ queryKey: [API_ROUTES.DIRECTOR(userDirectorProfile?.id || 0)] });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });



  // Handle form submission
  const onSubmit = (data: DirectorProfileFormValues) => {
    console.log('🔍 Form submission data:', JSON.stringify(data, null, 2));
    console.log('🔍 Location preference fields being submitted:', {
      locationStrategy: data.locationStrategy,
      preferredCountries: data.preferredCountries,
      excludedCountries: data.excludedCountries,
      homeBaseCountry: data.homeBaseCountry,
      homeBaseCity: data.homeBaseCity,
      homeBaseLat: data.homeBaseLat,
      homeBaseLng: data.homeBaseLng,
      maxTravelDistance: data.maxTravelDistance,
      remoteWorkAvailable: data.remoteWorkAvailable,
      locationNotes: data.locationNotes,
    });
    updateProfileMutation.mutate(data);
  };



  // Define isLoading before using it
  const isLoading = userProfileLoading;

  if (isLoading || !user) {
    return (
      <DirectorLayout>
        <div className="flex justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </DirectorLayout>
    );
  }

  return (
    <DirectorLayout>
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        <div className="mb-8">
          <h1 className="text-3xl font-bold">Edit Profile</h1>
          <p className="text-muted-foreground mt-2">
            Update your profile information, location preferences, and account settings.
          </p>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="mb-6">
            <TabsTrigger value="basic">Basic Information</TabsTrigger>
            <TabsTrigger value="location">Location Preferences</TabsTrigger>
            <TabsTrigger value="spotify">Spotify</TabsTrigger>
            <TabsTrigger value="security">Security</TabsTrigger>
          </TabsList>

          <Form {...form}>
            <TabsContent value="basic">
              <Card>
                <CardHeader>
                  <CardTitle>Basic Information</CardTitle>
                  <CardDescription>
                    Update your basic profile information.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* Profile Photo Upload */}
                  <div className="mb-6">
                    <h3 className="text-lg font-medium mb-4">Profile Photo</h3>
                    <div className="flex items-center space-x-6">
                      <div className="flex-shrink-0">
                        {profilePhotoUrl ? (
                          <div className="relative">
                            <img 
                              src={profilePhotoUrl} 
                              alt="Profile photo" 
                              className="w-24 h-24 rounded-full object-cover"
                            />
                          </div>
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
                    name="bio"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Biography</FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder="Tell clients about yourself, your style, and your approach to directing..."
                            className="min-h-32"
                            {...field}
                          />
                        </FormControl>
                        <FormDescription>
                          A concise biography that highlights your unique directing style and approach.
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <FormField
                      control={form.control}
                      name="location"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Location</FormLabel>
                          <FormControl>
                            <Input placeholder="e.g. Los Angeles, CA" {...field} />
                          </FormControl>
                          <FormDescription>
                            Your primary location or base of operations.
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="nationality"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Nationality</FormLabel>
                          <FormControl>
                            <Input placeholder="e.g. United States" {...field} />
                          </FormControl>
                          <FormDescription>
                            Your country of origin.
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <FormField
                      control={form.control}
                      name="gender"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Gender</FormLabel>
                          <Select
                            onValueChange={field.onChange}
                            defaultValue={field.value}
                            value={field.value}
                          >
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select gender" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="male">Male</SelectItem>
                              <SelectItem value="female">Female</SelectItem>
                              <SelectItem value="non-binary">Non-binary</SelectItem>
                              <SelectItem value="prefer-not-to-say">Prefer not to say</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormDescription>
                            Optional information for diversity tracking.
                          </FormDescription>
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
                            <Input placeholder="e.g. +1 (555) 123-4567" {...field} />
                          </FormControl>
                          <FormDescription>
                            Your contact phone number.
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <FormField
                    control={form.control}
                    name="territories"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Territories</FormLabel>
                        <FormControl>
                          <Input 
                            placeholder="e.g. North America, Europe" 
                            value={Array.isArray(field.value) ? field.value.join(', ') : field.value || ''}
                            onChange={(e) => {
                              const value = e.target.value;
                              const territories = value.split(',').map(t => t.trim()).filter(Boolean);
                              field.onChange(territories);
                            }}
                          />
                        </FormControl>
                        <FormDescription>
                          The territories you're able to work in (comma-separated).
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="immigrationStatus"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Immigration Status</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g. US Citizen, EU Work Permit" {...field} />
                        </FormControl>
                        <FormDescription>
                          Your work authorization status for international projects.
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
                <CardFooter className="flex justify-end">
                  <Button
                    type="submit"
                    onClick={form.handleSubmit(onSubmit)}
                    disabled={updateProfileMutation.isPending}
                  >
                    {updateProfileMutation.isPending ? (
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
                <CardHeader>
                  <CardTitle>Location Preferences</CardTitle>
                  <CardDescription>
                    Configure where you're available to work and your travel preferences. This helps us match you with projects in suitable locations.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <LocationPreferenceSelector
                    strategy={form.watch("locationStrategy") || "anywhere"}
                    preferredCountries={form.watch("preferredCountries") || []}
                    excludedCountries={form.watch("excludedCountries") || []}
                    homeBaseCountry={form.watch("homeBaseCountry") || ""}
                    homeBaseCity={form.watch("homeBaseCity") || ""}
                    maxTravelDistance={form.watch("maxTravelDistance") || 500}
                    remoteWorkAvailable={form.watch("remoteWorkAvailable") || false}
                    onStrategyChange={(strategy) => form.setValue("locationStrategy", strategy as any)}
                    onCountriesChange={(preferred, excluded) => {
                      form.setValue("preferredCountries", preferred);
                      form.setValue("excludedCountries", excluded);
                    }}
                    onHomeBaseChange={(country, city) => {
                      form.setValue("homeBaseCountry", country);
                      form.setValue("homeBaseCity", city);
                    }}
                    onMaxTravelDistanceChange={(distance) => form.setValue("maxTravelDistance", distance)}
                    onRemoteWorkChange={(available) => form.setValue("remoteWorkAvailable", available)}
                    talentType="director"
                  />
                </CardContent>
                <CardFooter className="flex justify-end">
                  <Button
                    type="submit"
                    onClick={form.handleSubmit(onSubmit)}
                    disabled={updateProfileMutation.isPending}
                  >
                    {updateProfileMutation.isPending ? (
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    ) : (
                      <Save className="h-4 w-4 mr-2" />
                    )}
                    Save Changes
                  </Button>
                </CardFooter>
              </Card>
            </TabsContent>



            <TabsContent value="spotify">
              <Card>
                <CardHeader>
                  <CardTitle>Spotify Integration</CardTitle>
                  <CardDescription>
                    Connect your Spotify account for music-based project matching.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="h-10 w-10 rounded-full bg-green-500 flex items-center justify-center">
                      <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-white">
                        <path d="M9 18V5l12-2v13"></path>
                        <circle cx="6" cy="18" r="3"></circle>
                        <circle cx="18" cy="16" r="3"></circle>
                      </svg>
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold">Music-based Matching</h3>
                      <p className="text-sm text-muted-foreground">
                        Share your musical taste to enhance our AI-powered director matching
                      </p>
                    </div>
                  </div>

                  <SpotifyOAuthForm 
                    directorId={typedDirectorProfile?.id || 0}
                    initialData={null}
                    onSubmit={() => {}}
                  />
                </CardContent>
                <CardFooter className="flex justify-end">
                  <Button
                    type="submit"
                    onClick={form.handleSubmit(onSubmit)}
                    disabled={updateProfileMutation.isPending}
                  >
                    {updateProfileMutation.isPending ? (
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    ) : (
                      <Save className="h-4 w-4 mr-2" />
                    )}
                    Save Changes
                  </Button>
                </CardFooter>
              </Card>
            </TabsContent>

            <TabsContent value="security">
              <Card>
                <CardHeader>
                  <CardTitle>Security Settings</CardTitle>
                  <CardDescription>
                    Manage your account security and password
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex justify-center">
                    <ChangePasswordForm />
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Form>
        </Tabs>
      </div>
    </DirectorLayout>
  );
}