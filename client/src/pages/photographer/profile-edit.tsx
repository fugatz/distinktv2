import React, { useEffect } from 'react';
import { useAuth } from '@/lib/auth';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useRoute, useLocation } from 'wouter';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { motion } from 'framer-motion';
import { 
  Camera, 
  ArrowLeft, 
  Save, 
  User, 
  MapPin, 
  Globe, 
  DollarSign,
  Star,
  Briefcase,
  Tags,
  ExternalLink
} from 'lucide-react';
import PhotographerLayout from '@/components/photographer/layout';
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
import { ChangeEmailForm } from '@/components/auth/change-email-form';
import { ChangePasswordForm } from '@/components/auth/change-password-form';

const photographerEditSchema = z.object({
  name: z.string().min(1, "Name is required"),
  email: z.string().email("Invalid email address"),
  bio: z.string().optional(),
  location: z.string().min(1, "Location is required"),
  specialty: z.union([z.string(), z.array(z.string())]).optional(),
  experienceLevel: z.string().optional(),
  website: z.string().url().optional().or(z.literal("")),
  portfolioWebsite: z.string().url().optional().or(z.literal("")),
  dayRate: z.string().optional(),
  availableForWork: z.boolean(),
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

  // Fetch current photographer profile (like directors do)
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
      location: "",
      specialty: "",
      experienceLevel: "",
      website: "",
      portfolioWebsite: "",
      dayRate: "",
      availableForWork: true,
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
    if (photographerProfile && user) {
      console.log('🔍 Populating form with photographer profile:', photographerProfile);
      form.reset({
        name: user.name || "",
        email: user.email || "",
        bio: photographerProfile.bio || "",
        location: photographerProfile.location || "",
        specialty: Array.isArray(photographerProfile.specialty) ? (photographerProfile.specialty.length > 0 ? photographerProfile.specialty[0] : "") : (photographerProfile.specialty || ""),
        experienceLevel: photographerProfile.experienceLevel || "",
        website: photographerProfile.website || "",
        portfolioWebsite: photographerProfile.portfolioWebsite || "",
        dayRate: photographerProfile.dayRate?.toString() || "",
        availableForWork: photographerProfile.availableForWork ?? true,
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
    }
  }, [photographerProfile, user, form]);

  const updateMutation = useMutation({
    mutationFn: async (data: PhotographerEditForm) => {
      console.log('🔍 Making API request with data:', {
        ...data,
        dayRate: data.dayRate ? parseFloat(data.dayRate) : null,
      });
      const response = await apiRequest("PATCH", `/api/photographer/profile/current`, {
        ...data,
        dayRate: data.dayRate ? parseFloat(data.dayRate) : null,
      });
      console.log('🔍 API response:', response);
      return response; // apiRequest now returns parsed JSON directly
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Profile updated successfully",
      });
      queryClient.invalidateQueries({ queryKey: [`/api/photographer/profile/current`] });
      queryClient.invalidateQueries({ queryKey: [`/api/photographers/profile/${user?.id}`] });
      navigate(`/photographer/dashboard`);
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update profile",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: PhotographerEditForm) => {
    console.log('🔍 Form submitted with data:', data);
    console.log('🔍 Current user:', user);
    console.log('🔍 Mutation starting...');
    updateMutation.mutate(data);
  };

  if (isLoading) {
    return (
      <PhotographerLayout title="Edit Profile">
        <div className="flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-gray-900 mx-auto"></div>
            <p className="mt-4 text-gray-600 font-medium">Loading profile...</p>
          </div>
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
                Update your photography profile information
              </p>
            </div>
            <Button 
              variant="outline"
              onClick={() => navigate("/photographer/dashboard")}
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
                <Camera className="w-5 h-5 mr-2" />
                Profile Information
              </CardTitle>
              <CardDescription>
                Update your professional photography profile details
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
                            placeholder="City, State/Country" 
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
                        <FormLabel>Professional Bio</FormLabel>
                        <FormControl>
                          <Textarea 
                            placeholder="Tell us about your photography style, experience, and what makes you unique..."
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
                      name="specialty"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="flex items-center">
                            <Star className="w-4 h-4 mr-2" />
                            Specialty
                          </FormLabel>
                          <Select onValueChange={field.onChange} value={field.value || ""}>
                            <FormControl>
                              <SelectTrigger className="border-gray-300 focus:border-[#6A8D8D]">
                                <SelectValue placeholder="Select your specialty" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {SPECIALTIES.map((specialty) => (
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

                    <FormField
                      control={form.control}
                      name="experienceLevel"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="flex items-center">
                            <Briefcase className="w-4 h-4 mr-2" />
                            Experience Level
                          </FormLabel>
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger className="border-gray-300 focus:border-[#6A8D8D]">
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
                  </div>

                  {/* Websites and Rates */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <FormField
                      control={form.control}
                      name="website"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="flex items-center">
                            <Globe className="w-4 h-4 mr-2" />
                            Website
                          </FormLabel>
                          <FormControl>
                            <Input 
                              placeholder="https://yourwebsite.com" 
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
                      name="portfolioWebsite"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Portfolio Website</FormLabel>
                          <FormControl>
                            <Input 
                              placeholder="https://portfolio.com" 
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
                              placeholder="1500" 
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
                      talentType="photographer"
                    />
                  </div>

                  {/* Tags Information Card */}
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
                    <div className="flex items-start space-x-3">
                      <Tags className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0" />
                      <div className="flex-1">
                        <h3 className="text-sm font-medium text-blue-900 mb-1">
                          Looking for Tags & Specialties?
                        </h3>
                        <p className="text-sm text-blue-700 mb-2">
                          Tags help our AI system match you with the right projects. They're managed separately from your profile.
                        </p>
                        <button
                          type="button"
                          onClick={() => navigate("/photographer/tags")}
                          className="inline-flex items-center text-sm font-medium text-blue-600 hover:text-blue-500"
                        >
                          Manage Tags & Specialties
                          <ExternalLink className="w-4 h-4 ml-1" />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Submit Button */}
                  <div className="flex justify-end space-x-4 pt-6">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => navigate("/photographer/dashboard")}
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

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="mt-6"
          >
            <Card>
              <CardHeader>
                <CardTitle>Security Settings</CardTitle>
                <CardDescription>Manage your account security, email, and password</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid md:grid-cols-2 gap-6">
                  <ChangeEmailForm />
                  <ChangePasswordForm />
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </motion.div>
      </div>
    </PhotographerLayout>
  );
}