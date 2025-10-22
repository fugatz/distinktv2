import { useState, useEffect, useRef } from 'react';
import { useAuth } from '@/lib/auth';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useLocation } from 'wouter';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { 
  Camera, 
  Save, 
  User, 
  Globe, 
  DollarSign,
  Upload,
  Loader2
} from 'lucide-react';
import PhotographerLayout from '@/components/photographer/layout';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useToast } from '@/hooks/use-toast';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { LocationPreferenceSelector } from '@/components/location/LocationPreferenceSelector';
import { SpotifyOAuthForm } from '@/components/questionnaire/spotify-oauth-form';
import { ChangeEmailForm } from '@/components/auth/change-email-form';
import { ChangePasswordForm } from '@/components/auth/change-password-form';
import { CountryCitizenshipSelector } from '@/components/form/CountryCitizenshipSelector';

const photographerEditSchema = z.object({
  name: z.string().min(1, "Name is required"),
  email: z.string().email("Invalid email address"),
  bio: z.string().optional(),
  specialty: z.union([z.string(), z.array(z.string())]).optional(),
  experienceLevel: z.string().optional(),
  website: z.string().url().optional().or(z.literal("")),
  portfolioWebsite: z.string().url().optional().or(z.literal("")),
  dayRate: z.string().optional(),
  availableForWork: z.boolean(),
  nationality: z.string().optional(),
  phoneNumber: z.string().optional(),
  gender: z.string().optional(),
  immigrationStatus: z.array(z.string()).optional().default([]),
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
});

type PhotographerEditForm = z.infer<typeof photographerEditSchema>;

const EXPERIENCE_LEVELS = [
  { value: "emerging", label: "Emerging (0-2 years)" },
  { value: "mid-level", label: "Mid-Level (3-7 years)" },
  { value: "established", label: "Established (8-15 years)" },
  { value: "veteran", label: "Veteran (15+ years)" },
];

const SPECIALTIES = [
  { value: "portrait", label: "Portrait Photography" },
  { value: "wedding", label: "Wedding Photography" },
  { value: "commercial", label: "Commercial Photography" },
  { value: "fashion", label: "Fashion Photography" },
  { value: "product", label: "Product Photography" },
  { value: "event", label: "Event Photography" },
  { value: "landscape", label: "Landscape Photography" },
  { value: "street", label: "Street Photography" },
  { value: "documentary", label: "Documentary Photography" },
  { value: "food", label: "Food Photography" },
];

export default function PhotographerProfileEdit() {
  const { user } = useAuth();
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("basic");
  const [profilePhotoUrl, setProfilePhotoUrl] = useState<string | null>(null);
  
  // Track if form has been initialized to prevent repeated resets (closes popovers!)
  const formInitialized = useRef(false);
  const [uploading, setUploading] = useState(false);

  // Fetch current photographer profile
  const { data: photographerProfile, isLoading } = useQuery<any>({
    queryKey: [`/api/photographer/profile/current`],
    enabled: !!user && user.role === 'photographer',
  });

  const form = useForm<PhotographerEditForm>({
    resolver: zodResolver(photographerEditSchema),
    defaultValues: {
      name: "",
      email: "",
      bio: "",
      specialty: "",
      experienceLevel: "",
      website: "",
      portfolioWebsite: "",
      dayRate: "",
      availableForWork: true,
      nationality: "",
      phoneNumber: "",
      gender: "",
      immigrationStatus: [],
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
    },
  });

  // Update form when data loads
  useEffect(() => {
    // Guard form.reset to only run ONCE to prevent closing popovers and clearing selections
    if (photographerProfile && user && !formInitialized.current) {
      formInitialized.current = true;
      
      // Backward compatibility: convert comma-separated string to array AND strip JSON artifacts
      const immigrationStatus = (() => {
        const raw = photographerProfile.immigrationStatus;
        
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
        name: user.name || "",
        email: user.email || "",
        bio: photographerProfile.bio || "",
        specialty: Array.isArray(photographerProfile.specialty) ? (photographerProfile.specialty.length > 0 ? photographerProfile.specialty[0] : "") : (photographerProfile.specialty || ""),
        experienceLevel: photographerProfile.experienceLevel || "",
        website: photographerProfile.website || "",
        portfolioWebsite: photographerProfile.portfolioWebsite || "",
        dayRate: photographerProfile.dayRate?.toString() || "",
        availableForWork: photographerProfile.availableForWork ?? true,
        nationality: photographerProfile.nationality || "",
        phoneNumber: photographerProfile.phoneNumber || "",
        gender: photographerProfile.gender || "",
        immigrationStatus,
        // Location preference fields
        locationStrategy: photographerProfile.locationStrategy || "anywhere",
        preferredCountries: photographerProfile.preferredCountries || [],
        excludedCountries: photographerProfile.excludedCountries || [],
        homeBaseCountry: photographerProfile.homeBaseCountry || "",
        homeBaseCity: photographerProfile.homeBaseCity || "",
        homeBaseLat: photographerProfile.homeBaseLat || undefined,
        homeBaseLng: photographerProfile.homeBaseLng || undefined,
        maxTravelDistance: photographerProfile.maxTravelDistance || 500,
        remoteWorkAvailable: photographerProfile.remoteWorkAvailable || false,
        locationNotes: photographerProfile.locationNotes || "",
      });
      setProfilePhotoUrl(photographerProfile.photoUrl || null);
    }
  }, [photographerProfile, user]); // Removed 'form' to prevent unnecessary re-renders

  const updateMutation = useMutation({
    mutationFn: async (data: PhotographerEditForm) => {
      const response = await apiRequest("PATCH", `/api/photographer/profile/current`, {
        ...data,
        dayRate: data.dayRate ? parseFloat(data.dayRate) : null,
      });
      return response;
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Profile updated successfully",
      });
      queryClient.invalidateQueries({ queryKey: [`/api/photographer/profile/current`] });
      queryClient.invalidateQueries({ queryKey: [`/api/photographers/profile/${user?.id}`] });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update profile",
        variant: "destructive",
      });
    },
  });

  const handleProfilePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !photographerProfile?.id) return;

    setUploading(true);
    const formData = new FormData();
    formData.append('file', file);
    formData.append('category', 'photographer_photo');

    try {
      const response = await fetch(`/api/photographers/${photographerProfile.id}/photo`, {
        method: 'POST',
        body: formData,
        credentials: 'include',
      });

      if (!response.ok) throw new Error('Upload failed');

      const data = await response.json();
      setProfilePhotoUrl(data.photoUrl);
      queryClient.invalidateQueries({ queryKey: [`/api/photographer/profile/current`] });
      toast({
        title: "Success",
        description: "Profile photo updated successfully",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to upload photo",
        variant: "destructive",
      });
    } finally {
      setUploading(false);
    }
  };

  const onSubmit = (data: PhotographerEditForm) => {
    updateMutation.mutate(data);
  };

  if (isLoading) {
    return (
      <PhotographerLayout title="Edit Profile">
        <div className="flex justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </PhotographerLayout>
    );
  }

  if (!photographerProfile) {
    return (
      <PhotographerLayout title="Edit Profile">
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-2 text-gray-900">Profile Not Found</h2>
          <p className="text-gray-600 mb-4">The profile you're trying to edit doesn't exist.</p>
          <Button onClick={() => navigate("/photographer/dashboard")}>
            Back to Dashboard
          </Button>
        </div>
      </PhotographerLayout>
    );
  }

  return (
    <PhotographerLayout title="Edit Profile">
      <div className="container mx-auto px-4 py-4 max-w-4xl">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="mb-4">
            <TabsTrigger value="basic">Basic Information</TabsTrigger>
            <TabsTrigger value="location">Location Preferences</TabsTrigger>
            <TabsTrigger value="spotify">Spotify</TabsTrigger>
            <TabsTrigger value="security">Security</TabsTrigger>
          </TabsList>

          <Form {...form}>
            <TabsContent value="basic">
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle>Basic Information</CardTitle>
                  <CardDescription>
                    Update your basic profile information.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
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
                            placeholder="Tell clients about your photography style and experience..."
                            className="min-h-32"
                            {...field}
                          />
                        </FormControl>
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
                            <Input placeholder="e.g. Portuguese" {...field} />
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
                            <Input placeholder="e.g. +44 7860 914 909" {...field} />
                          </FormControl>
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
                                <SelectValue placeholder="Select experience level" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {EXPERIENCE_LEVELS.map(level => (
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
                  </div>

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

                  <Separator className="my-6" />

                  <FormField
                    control={form.control}
                    name="specialty"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Photography Specialty</FormLabel>
                        <Select 
                          onValueChange={field.onChange} 
                          value={typeof field.value === 'string' ? field.value : ''}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select specialty" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {SPECIALTIES.map(specialty => (
                              <SelectItem key={specialty.value} value={specialty.value}>
                                {specialty.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <FormField
                      control={form.control}
                      name="website"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="flex items-center">
                            <Globe className="w-4 h-4 mr-2" />
                            Website/Portfolio
                          </FormLabel>
                          <FormControl>
                            <Input 
                              placeholder="https://yourwebsite.com" 
                              type="url"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="dayRate"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="flex items-center">
                            <DollarSign className="w-4 h-4 mr-2" />
                            Day Rate (USD)
                          </FormLabel>
                          <FormControl>
                            <Input 
                              placeholder="1200" 
                              type="number"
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
                    name="availableForWork"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                        <div className="space-y-0.5">
                          <FormLabel className="text-base">
                            Available for Work
                          </FormLabel>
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
                    onMaxTravelDistanceChange={(distance) => form.setValue("maxTravelDistance", distance)}
                    onRemoteWorkChange={(available) => form.setValue("remoteWorkAvailable", available)}
                    talentType="photographer"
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
                    talentId={photographerProfile?.id || 0}
                    talentType="photographer"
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
    </PhotographerLayout>
  );
}
