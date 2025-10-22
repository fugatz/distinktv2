import { useState, useEffect, useRef } from 'react';
import { useAuth } from '@/lib/auth';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useRoute, useLocation } from 'wouter';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { 
  Scissors, 
  ArrowLeft, 
  Save, 
  User, 
  MapPin, 
  Globe, 
  DollarSign,
  Monitor,
  Briefcase,
  Upload,
  Loader2
} from 'lucide-react';
import EditorLayout from '@/components/editor/layout';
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
import { ChangePasswordForm } from '@/components/auth/change-password-form';
import { ChangeEmailForm } from '@/components/auth/change-email-form';
import { CountryCitizenshipSelector } from '@/components/form/CountryCitizenshipSelector';

const editorEditSchema = z.object({
  name: z.string().min(1, "Name is required"),
  email: z.string().email("Invalid email address"),
  bio: z.string().optional(),
  specialties: z.array(z.string()).optional(),
  experienceLevel: z.string().optional(),
  website: z.string().url().optional().or(z.literal("")),
  dayRate: z.string().optional(),
  availableForWork: z.boolean(),
  nationality: z.string().optional(),
  phoneNumber: z.string().optional(),
  gender: z.string().optional(),
  immigrationStatus: z.array(z.string()).optional().default([]),
  // Editor-specific fields
  editingStyle: z.string().optional(),
  softwareProficiency: z.object({}).optional(),
  colorGradingCapable: z.boolean().optional(),
  motionGraphicsCapable: z.boolean().optional(),
  soundDesignCapable: z.boolean().optional(),
  hardwareSetup: z.string().optional(),
  remoteCapable: z.boolean().optional(),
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

type EditorEditForm = z.infer<typeof editorEditSchema>;

const EXPERIENCE_LEVELS = [
  { value: "emerging", label: "Emerging (0-2 years)" },
  { value: "mid-level", label: "Mid-Level (3-5 years)" },
  { value: "established", label: "Established (6-10 years)" },
  { value: "veteran", label: "Veteran (10+ years)" },
];

const SPECIALTIES = [
  { value: "narrative", label: "Narrative" },
  { value: "commercial", label: "Commercial" },
  { value: "music_video", label: "Music Video" },
  { value: "documentary", label: "Documentary" },
  { value: "corporate", label: "Corporate" },
  { value: "social_media", label: "Social Media" },
  { value: "animation", label: "Animation" },
  { value: "vfx", label: "VFX" },
];

const EDITING_STYLES = [
  { value: "fast_paced", label: "Fast-Paced" },
  { value: "narrative_driven", label: "Narrative-Driven" },
  { value: "experimental", label: "Experimental" },
  { value: "documentary_style", label: "Documentary Style" },
  { value: "minimalist", label: "Minimalist" },
  { value: "cinematic", label: "Cinematic" },
];

export default function EditorProfileEdit() {
  const { user } = useAuth();
  const [, params] = useRoute("/editor/profile/:id/edit");
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("basic");
  const [profilePhotoUrl, setProfilePhotoUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  
  // Track if form has been initialized to prevent repeated resets (closes popovers!)
  const formInitialized = useRef(false);
  
  const editorId = params?.id || "";
  
  if (!editorId) {
    return (
      <EditorLayout title="Edit Profile">
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-2 text-gray-900">Profile Not Found</h2>
          <p className="text-gray-600 mb-4">No editor ID provided.</p>
          <Button onClick={() => navigate("/editor/dashboard")}>
            Back to Dashboard
          </Button>
        </div>
      </EditorLayout>
    );
  }

  // Fetch editor profile
  const { data: editorProfile, isLoading } = useQuery<any>({
    queryKey: [`/api/editors/${editorId}`],
    enabled: !!editorId,
  });

  const form = useForm<EditorEditForm>({
    resolver: zodResolver(editorEditSchema),
    defaultValues: {
      name: "",
      email: "",
      bio: "",
      specialties: [],
      experienceLevel: "",
      website: "",
      dayRate: "",
      availableForWork: true,
      nationality: "",
      phoneNumber: "",
      gender: "",
      immigrationStatus: [],
      editingStyle: "",
      softwareProficiency: {},
      colorGradingCapable: false,
      motionGraphicsCapable: false,
      soundDesignCapable: false,
      hardwareSetup: "",
      remoteCapable: true,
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
    if (editorProfile && !formInitialized.current) {
      formInitialized.current = true;
      
      // Backward compatibility: convert comma-separated string to array AND strip JSON artifacts
      const immigrationStatus = (() => {
        const raw = editorProfile.immigrationStatus;
        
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
        name: editorProfile.name || "",
        email: editorProfile.email || "",
        bio: editorProfile.bio || "",
        specialties: editorProfile.specialties || [],
        experienceLevel: editorProfile.experienceLevel || "",
        website: editorProfile.website || "",
        dayRate: editorProfile.dayRate?.toString() || "",
        availableForWork: editorProfile.availableForWork ?? true,
        nationality: editorProfile.nationality || "",
        phoneNumber: editorProfile.phoneNumber || "",
        gender: editorProfile.gender || "",
        immigrationStatus,
        editingStyle: editorProfile.editingStyle || "",
        softwareProficiency: editorProfile.softwareProficiency || {},
        colorGradingCapable: editorProfile.colorGradingCapable || false,
        motionGraphicsCapable: editorProfile.motionGraphicsCapable || false,
        soundDesignCapable: editorProfile.soundDesignCapable || false,
        hardwareSetup: editorProfile.hardwareSetup || "",
        remoteCapable: editorProfile.remoteCapable ?? true,
        // Location preference fields with proper null handling
        locationStrategy: editorProfile.locationStrategy || "anywhere",
        preferredCountries: Array.isArray(editorProfile.preferredCountries) ? editorProfile.preferredCountries : [],
        excludedCountries: Array.isArray(editorProfile.excludedCountries) ? editorProfile.excludedCountries : [],
        homeBaseCountry: editorProfile.homeBaseCountry || "",
        homeBaseCity: editorProfile.homeBaseCity || "",
        homeBaseLat: editorProfile.homeBaseLat || undefined,
        homeBaseLng: editorProfile.homeBaseLng || undefined,
        maxTravelDistance: editorProfile.maxTravelDistance || 500,
        remoteWorkAvailable: editorProfile.remoteWorkAvailable || false,
        locationNotes: editorProfile.locationNotes || "",
      });
      setProfilePhotoUrl(editorProfile.photoUrl || null);
    }
  }, [editorProfile]); // Removed 'form' to prevent unnecessary re-renders

  const updateMutation = useMutation({
    mutationFn: async (data: EditorEditForm) => {
      const response = await apiRequest("PATCH", `/api/editors/${editorId}`, {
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
      // Invalidate all related queries
      queryClient.invalidateQueries({ queryKey: [`/api/editors/${editorId}`] });
      queryClient.invalidateQueries({ queryKey: [`/api/editors/user/${user?.id}`] });
      queryClient.invalidateQueries({ queryKey: ['/api/me'] });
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
    if (!file) return;

    setUploading(true);
    const formData = new FormData();
    formData.append('file', file);
    formData.append('category', 'editor_photo');

    try {
      const response = await fetch(`/api/editors/${editorId}/photo`, {
        method: 'POST',
        body: formData,
        credentials: 'include',
      });

      if (!response.ok) throw new Error('Upload failed');

      const data = await response.json();
      setProfilePhotoUrl(data.photoUrl);
      queryClient.invalidateQueries({ queryKey: [`/api/editors/${editorId}`] });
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

  const onSubmit = (data: EditorEditForm) => {
    updateMutation.mutate(data);
  };

  if (isLoading) {
    return (
      <EditorLayout title="Edit Profile">
        <div className="flex justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </EditorLayout>
    );
  }

  if (!editorProfile) {
    return (
      <EditorLayout title="Edit Profile">
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-2 text-gray-900">Profile Not Found</h2>
          <p className="text-gray-600 mb-4">The profile you're trying to edit doesn't exist.</p>
          <Button onClick={() => navigate("/editor/dashboard")}>
            Back to Dashboard
          </Button>
        </div>
      </EditorLayout>
    );
  }

  return (
    <EditorLayout title="Edit Profile">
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
                            placeholder="Tell us about your editing experience and style..."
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
                    name="editingStyle"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Editing Style</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select editing style" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {EDITING_STYLES.map(style => (
                              <SelectItem key={style.value} value={style.value}>
                                {style.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {/* Capabilities */}
                  <div className="space-y-4">
                    <h3 className="text-lg font-semibold">Capabilities</h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <FormField
                        control={form.control}
                        name="colorGradingCapable"
                        render={({ field }) => (
                          <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                            <div className="space-y-0.5">
                              <FormLabel className="text-base">
                                Color Grading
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

                      <FormField
                        control={form.control}
                        name="motionGraphicsCapable"
                        render={({ field }) => (
                          <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                            <div className="space-y-0.5">
                              <FormLabel className="text-base">
                                Motion Graphics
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

                      <FormField
                        control={form.control}
                        name="soundDesignCapable"
                        render={({ field }) => (
                          <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                            <div className="space-y-0.5">
                              <FormLabel className="text-base">
                                Sound Design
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
                    </div>
                  </div>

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
                      name="hardwareSetup"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="flex items-center">
                            <Monitor className="w-4 h-4 mr-2" />
                            Hardware Setup
                          </FormLabel>
                          <FormControl>
                            <Input 
                              placeholder="e.g., Mac Studio M2, Dual 4K displays" 
                              {...field}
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
                      name="dayRate"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="flex items-center">
                            <DollarSign className="w-4 h-4 mr-2" />
                            Day Rate (USD)
                          </FormLabel>
                          <FormControl>
                            <Input 
                              placeholder="800" 
                              type="number"
                              {...field}
                            />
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
                  </div>

                  <FormField
                    control={form.control}
                    name="remoteCapable"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                        <div className="space-y-0.5">
                          <FormLabel className="text-base">
                            Remote Capable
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
                <CardContent className="space-y-6">
                  <LocationPreferenceSelector
                    strategy={form.watch("locationStrategy") || "anywhere"}
                    preferredCountries={form.watch("preferredCountries") || []}
                    excludedCountries={form.watch("excludedCountries") || []}
                    homeBaseCountry={form.watch("homeBaseCountry") || ""}
                    homeBaseCity={form.watch("homeBaseCity") || ""}
                    maxTravelDistance={form.watch("maxTravelDistance") || 500}
                    remoteWorkAvailable={form.watch("remoteCapable") || false}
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
                    onRemoteWorkChange={(available) => form.setValue("remoteCapable", available)}
                    talentType="editor"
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
                <CardContent className="space-y-6">
                  <SpotifyOAuthForm 
                    talentId={parseInt(editorId)}
                    talentType="editor"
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
    </EditorLayout>
  );
}
