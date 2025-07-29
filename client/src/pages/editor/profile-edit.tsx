import React, { useEffect } from 'react';
import { useAuth } from '@/lib/auth';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useRoute, useLocation } from 'wouter';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { motion } from 'framer-motion';
import { 
  Scissors, 
  ArrowLeft, 
  Save, 
  User, 
  MapPin, 
  Globe, 
  DollarSign,
  Monitor,
  Briefcase
} from 'lucide-react';
import EditorLayout from '@/components/editor/layout';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useToast } from '@/hooks/use-toast';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { LocationPreferenceSelector } from '@/components/location/LocationPreferenceSelector';

const editorEditSchema = z.object({
  name: z.string().min(1, "Name is required"),
  email: z.string().email("Invalid email address"),
  bio: z.string().optional(),
  location: z.string().min(1, "Location is required"),
  specialties: z.array(z.string()).optional(),
  experienceLevel: z.string().optional(),
  website: z.string().url().optional().or(z.literal("")),
  dayRate: z.string().optional(),
  availableForWork: z.boolean(),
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
      location: "",
      specialties: [],
      experienceLevel: "",
      website: "",
      dayRate: "",
      availableForWork: true,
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
    if (editorProfile) {
      form.reset({
        name: editorProfile.name || "",
        email: editorProfile.email || "",
        bio: editorProfile.bio || "",
        location: editorProfile.location || "",
        specialties: editorProfile.specialties || [],
        experienceLevel: editorProfile.experienceLevel || "",
        website: editorProfile.website || "",
        dayRate: editorProfile.dayRate?.toString() || "",
        availableForWork: editorProfile.availableForWork ?? true,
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
    }
  }, [editorProfile, form]);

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
      navigate(`/editor/dashboard`);
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update profile",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: EditorEditForm) => {
    console.log('🔍 Form submission data:', data);
    console.log('🔍 Form errors:', form.formState.errors);
    updateMutation.mutate(data);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#E8F4F8] to-[#D1E7DD] flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-[#6A8D8D] mx-auto"></div>
          <p className="mt-4 text-[#6A8D8D] font-medium">Loading profile...</p>
        </div>
      </div>
    );
  }

  if (!editorProfile) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#E8F4F8] to-[#D1E7DD] flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-2 text-[#2C5530]">Profile Not Found</h2>
          <p className="text-[#6A8D8D] mb-4">The profile you're trying to edit doesn't exist.</p>
          <Button onClick={() => navigate("/editor/dashboard")}>
            Back to Dashboard
          </Button>
        </div>
      </div>
    );
  }

  return (
    <EditorLayout title="Edit Profile">
      <div className="space-y-6">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">
                Edit Profile
              </h1>
              <p className="text-gray-600 text-lg">
                Update your editor profile information
              </p>
            </div>
            <Button 
              variant="outline"
              onClick={() => navigate("/editor/dashboard")}
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Dashboard
            </Button>
          </div>
        </motion.div>

        {/* Edit Form */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center text-[#2C5530]">
                <Scissors className="w-5 h-5 mr-2" />
                Profile Information
              </CardTitle>
              <CardDescription>
                Update your professional editor profile details
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                  {/* Basic Information */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <FormField
                      control={form.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="flex items-center">
                            <User className="w-4 h-4 mr-2" />
                            Full Name
                          </FormLabel>
                          <FormControl>
                            <Input 
                              placeholder="Your full name" 
                              {...field}
                              className="border-gray-300 focus:border-[#6A8D8D]"
                            />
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
                            <Input 
                              placeholder="your@email.com" 
                              type="email"
                              {...field}
                              className="border-gray-300 focus:border-[#6A8D8D]"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  {/* Location */}
                  <FormField
                    control={form.control}
                    name="location"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="flex items-center">
                          <MapPin className="w-4 h-4 mr-2" />
                          Location
                        </FormLabel>
                        <FormControl>
                          <Input 
                            placeholder="City, Country" 
                            {...field}
                            className="border-gray-300 focus:border-[#6A8D8D]"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {/* Bio */}
                  <FormField
                    control={form.control}
                    name="bio"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Bio</FormLabel>
                        <FormControl>
                          <Textarea 
                            placeholder="Tell us about your editing experience and style..." 
                            className="min-h-[120px] border-gray-300 focus:border-[#6A8D8D]"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {/* Professional Details */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <FormField
                      control={form.control}
                      name="experienceLevel"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Experience Level</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger className="border-gray-300">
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

                    <FormField
                      control={form.control}
                      name="editingStyle"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Editing Style</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger className="border-gray-300">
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
                  </div>

                  {/* Capabilities */}
                  <div className="space-y-4">
                    <h3 className="text-lg font-semibold text-[#2C5530]">Capabilities</h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <FormField
                        control={form.control}
                        name="colorGradingCapable"
                        render={({ field }) => (
                          <FormItem className="flex flex-row items-center justify-between rounded-lg border border-gray-300 p-4">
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
                          <FormItem className="flex flex-row items-center justify-between rounded-lg border border-gray-300 p-4">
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
                          <FormItem className="flex flex-row items-center justify-between rounded-lg border border-gray-300 p-4">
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

                  {/* Website and Hardware */}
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
                              className="border-gray-300 focus:border-[#6A8D8D]"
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
                              className="border-gray-300 focus:border-[#6A8D8D]"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  {/* Day Rate and Availability */}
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
                              className="border-gray-300 focus:border-[#6A8D8D]"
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
                        <FormItem className="flex flex-row items-center justify-between rounded-lg border border-gray-300 p-4">
                          <div className="space-y-0.5">
                            <FormLabel className="text-base">
                              Available for Work
                            </FormLabel>
                            <div className="text-sm text-muted-foreground">
                              Show your profile to potential clients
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
                  </div>

                  {/* Remote Capable */}
                  <FormField
                    control={form.control}
                    name="remoteCapable"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center justify-between rounded-lg border border-gray-300 p-4">
                        <div className="space-y-0.5">
                          <FormLabel className="text-base">
                            Remote Capable
                          </FormLabel>
                          <div className="text-sm text-muted-foreground">
                            Can work remotely on projects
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

                  {/* Location Preferences */}
                  <div className="space-y-4">
                    <h3 className="text-lg font-semibold text-[#2C5530]">Location Preferences</h3>
                    <LocationPreferenceSelector
                      strategy={form.watch("locationStrategy") || "anywhere"}
                      preferredCountries={form.watch("preferredCountries") || []}
                      excludedCountries={form.watch("excludedCountries") || []}
                      homeBaseCountry={form.watch("homeBaseCountry") || ""}
                      homeBaseCity={form.watch("homeBaseCity") || ""}
                      maxTravelDistance={form.watch("maxTravelDistance") || 500}
                      remoteWorkAvailable={form.watch("remoteCapable") || false}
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
                      onRemoteWorkChange={(available) => form.setValue("remoteCapable", available)}
                      talentType="editor"
                    />
                  </div>

                  {/* Submit Button */}
                  <div className="flex justify-end space-x-4 pt-6">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => navigate("/editor/dashboard")}
                      className="border-gray-300 text-gray-700 hover:bg-gray-50"
                    >
                      Cancel
                    </Button>
                    <Button 
                      type="submit" 
                      disabled={updateMutation.isPending}
                      className="bg-[#6A8D8D] hover:bg-[#5A7D7D] text-white"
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
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </EditorLayout>
  );
}