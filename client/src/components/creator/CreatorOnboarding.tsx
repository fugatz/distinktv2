import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { CheckCircle, Instagram, Youtube, TiktokIcon as TikTok, Twitter, Linkedin, Globe, User, Camera, Video, Edit3, Palette } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

const creatorProfileSchema = z.object({
  displayName: z.string().min(2, "Display name must be at least 2 characters"),
  bio: z.string().min(50, "Bio must be at least 50 characters").max(500, "Bio must be less than 500 characters"),
  location: z.string().min(2, "Location is required"),
  website: z.string().url("Please enter a valid URL").optional().or(z.literal("")),
  experienceLevel: z.enum(["beginner", "intermediate", "advanced", "expert"]),
  primaryPlatform: z.enum(["instagram", "youtube", "tiktok", "twitter", "linkedin", "website", "other"]),
  contentNiche: z.array(z.string()).min(1, "Select at least one content niche"),
  availableForWork: z.boolean(),
  minBudget: z.number().min(0, "Minimum budget must be positive"),
  maxBudget: z.number().min(0, "Maximum budget must be positive"),
  workingHours: z.string(),
  timeZone: z.string(),
  communicationPreferences: z.array(z.string()),
  portfolioUrls: z.array(z.string().url("Please enter valid URLs")).optional(),
  specialSkills: z.array(z.string()).optional(),
  equipment: z.string().optional(),
  softwareExpertise: z.array(z.string()).optional(),
  languagesSpoken: z.array(z.string()).optional(),
  workRestrictions: z.string().optional()
}).refine((data) => data.maxBudget >= data.minBudget, {
  message: "Maximum budget must be greater than or equal to minimum budget",
  path: ["maxBudget"]
});

type CreatorProfileForm = z.infer<typeof creatorProfileSchema>;

const STEPS = [
  { id: 1, title: "Basic Information", description: "Tell us about yourself" },
  { id: 2, title: "Experience & Skills", description: "Your expertise and background" },
  { id: 3, title: "Work Preferences", description: "How you like to work" },
  { id: 4, title: "Social Accounts", description: "Connect your platforms" },
  { id: 5, title: "Review & Complete", description: "Finalize your profile" }
];

const CONTENT_NICHES = [
  "Fashion", "Beauty", "Lifestyle", "Travel", "Food", "Fitness", "Technology", 
  "Gaming", "Music", "Art", "Photography", "Education", "Business", "Health",
  "Parenting", "Pets", "Home", "DIY", "Comedy", "Entertainment", "Sports"
];

const COMMUNICATION_PREFERENCES = [
  "Email", "Phone", "Video Call", "Text Message", "Slack", "Discord", "WhatsApp"
];

const SPECIAL_SKILLS = [
  "Photography", "Videography", "Graphic Design", "Animation", "Copywriting",
  "Social Media Strategy", "SEO", "Analytics", "Influencer Marketing", "Brand Partnerships"
];

const SOFTWARE_EXPERTISE = [
  "Adobe Photoshop", "Adobe Lightroom", "Adobe Premiere Pro", "Adobe After Effects",
  "Final Cut Pro", "DaVinci Resolve", "Canva", "Figma", "Sketch", "Illustrator"
];

const LANGUAGES = [
  "English", "Spanish", "French", "German", "Italian", "Portuguese", "Chinese",
  "Japanese", "Korean", "Arabic", "Russian", "Hindi", "Dutch", "Swedish"
];

interface CreatorOnboardingProps {
  onComplete: () => void;
}

export function CreatorOnboarding({ onComplete }: CreatorOnboardingProps) {
  const [currentStep, setCurrentStep] = useState(1);
  const [socialAccounts, setSocialAccounts] = useState<Array<{
    platform: string;
    username: string;
    url: string;
    followers: number;
    verified: boolean;
  }>>([]);
  
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<CreatorProfileForm>({
    resolver: zodResolver(creatorProfileSchema),
    defaultValues: {
      displayName: "",
      bio: "",
      location: "",
      website: "",
      experienceLevel: "intermediate",
      primaryPlatform: "instagram",
      contentNiche: [],
      availableForWork: true,
      minBudget: 500,
      maxBudget: 5000,
      workingHours: "9am-5pm",
      timeZone: "UTC",
      communicationPreferences: ["Email"],
      portfolioUrls: [],
      specialSkills: [],
      softwareExpertise: [],
      languagesSpoken: ["English"],
      equipment: "",
      workRestrictions: ""
    }
  });

  const createProfileMutation = useMutation({
    mutationFn: (data: CreatorProfileForm) => apiRequest("/api/creators/profile", {
      method: "POST",
      body: JSON.stringify(data)
    }),
    onSuccess: () => {
      toast({
        title: "Profile Created",
        description: "Your creator profile has been successfully created!"
      });
      queryClient.invalidateQueries({ queryKey: ["/api/creators/profile"] });
      onComplete();
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to create profile. Please try again.",
        variant: "destructive"
      });
    }
  });

  const addSocialAccountMutation = useMutation({
    mutationFn: (account: any) => apiRequest("/api/creators/social-accounts", {
      method: "POST",
      body: JSON.stringify(account)
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/creators/social-accounts"] });
    }
  });

  const handleNextStep = () => {
    if (currentStep < STEPS.length) {
      setCurrentStep(currentStep + 1);
    }
  };

  const handlePrevStep = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const onSubmit = async (data: CreatorProfileForm) => {
    await createProfileMutation.mutateAsync(data);
    
    for (const account of socialAccounts) {
      await addSocialAccountMutation.mutateAsync(account);
    }
  };

  const addSocialAccount = () => {
    setSocialAccounts([...socialAccounts, {
      platform: "instagram",
      username: "",
      url: "",
      followers: 0,
      verified: false
    }]);
  };

  const updateSocialAccount = (index: number, field: string, value: any) => {
    const updated = [...socialAccounts];
    updated[index] = { ...updated[index], [field]: value };
    setSocialAccounts(updated);
  };

  const removeSocialAccount = (index: number) => {
    setSocialAccounts(socialAccounts.filter((_, i) => i !== index));
  };

  const progress = (currentStep / STEPS.length) * 100;

  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-3xl font-bold">Welcome to Distinkt Creator Network</h1>
          <Badge variant="secondary">Step {currentStep} of {STEPS.length}</Badge>
        </div>
        <Progress value={progress} className="mb-4" />
        <div className="flex justify-between text-sm text-muted-foreground">
          {STEPS.map((step) => (
            <div key={step.id} className={`flex items-center ${currentStep >= step.id ? 'text-primary' : ''}`}>
              {currentStep > step.id ? (
                <CheckCircle className="h-4 w-4 mr-1" />
              ) : (
                <div className={`h-4 w-4 rounded-full border-2 mr-1 ${currentStep >= step.id ? 'bg-primary border-primary' : 'border-muted-foreground'}`} />
              )}
              <span className="hidden sm:inline">{step.title}</span>
            </div>
          ))}
        </div>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          {currentStep === 1 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <User className="h-5 w-5" />
                  Basic Information
                </CardTitle>
                <CardDescription>
                  Let's start with the basics about you and your creative work
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="displayName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Display Name</FormLabel>
                        <FormControl>
                          <Input placeholder="Your creative name" {...field} />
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
                </div>

                <FormField
                  control={form.control}
                  name="bio"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Bio</FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder="Tell us about yourself, your creative style, and what makes you unique..."
                          className="min-h-[100px]"
                          {...field}
                        />
                      </FormControl>
                      <FormDescription>
                        Write a compelling bio that showcases your personality and expertise (50-500 characters)
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="website"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Website (Optional)</FormLabel>
                        <FormControl>
                          <Input placeholder="https://yourwebsite.com" {...field} />
                        </FormControl>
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
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select your main platform" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="instagram">Instagram</SelectItem>
                            <SelectItem value="youtube">YouTube</SelectItem>
                            <SelectItem value="tiktok">TikTok</SelectItem>
                            <SelectItem value="twitter">Twitter</SelectItem>
                            <SelectItem value="linkedin">LinkedIn</SelectItem>
                            <SelectItem value="website">Website</SelectItem>
                            <SelectItem value="other">Other</SelectItem>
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
                      <FormLabel>Content Niches</FormLabel>
                      <FormDescription>
                        Select the areas you create content in (select multiple)
                      </FormDescription>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                        {CONTENT_NICHES.map((niche) => (
                          <div key={niche} className="flex items-center space-x-2">
                            <Checkbox
                              id={niche}
                              checked={field.value?.includes(niche)}
                              onCheckedChange={(checked) => {
                                if (checked) {
                                  field.onChange([...field.value, niche]);
                                } else {
                                  field.onChange(field.value.filter((item) => item !== niche));
                                }
                              }}
                            />
                            <label htmlFor={niche} className="text-sm">{niche}</label>
                          </div>
                        ))}
                      </div>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>
          )}

          {currentStep === 2 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Palette className="h-5 w-5" />
                  Experience & Skills
                </CardTitle>
                <CardDescription>
                  Tell us about your experience level and creative skills
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <FormField
                  control={form.control}
                  name="experienceLevel"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Experience Level</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select your experience level" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="beginner">Beginner (0-1 years)</SelectItem>
                          <SelectItem value="intermediate">Intermediate (2-4 years)</SelectItem>
                          <SelectItem value="advanced">Advanced (5-8 years)</SelectItem>
                          <SelectItem value="expert">Expert (9+ years)</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="specialSkills"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Special Skills</FormLabel>
                      <FormDescription>
                        Select your key creative skills (optional)
                      </FormDescription>
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                        {SPECIAL_SKILLS.map((skill) => (
                          <div key={skill} className="flex items-center space-x-2">
                            <Checkbox
                              id={skill}
                              checked={field.value?.includes(skill)}
                              onCheckedChange={(checked) => {
                                if (checked) {
                                  field.onChange([...(field.value || []), skill]);
                                } else {
                                  field.onChange((field.value || []).filter((item) => item !== skill));
                                }
                              }}
                            />
                            <label htmlFor={skill} className="text-sm">{skill}</label>
                          </div>
                        ))}
                      </div>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="softwareExpertise"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Software Expertise</FormLabel>
                      <FormDescription>
                        Select the software you're proficient with (optional)
                      </FormDescription>
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                        {SOFTWARE_EXPERTISE.map((software) => (
                          <div key={software} className="flex items-center space-x-2">
                            <Checkbox
                              id={software}
                              checked={field.value?.includes(software)}
                              onCheckedChange={(checked) => {
                                if (checked) {
                                  field.onChange([...(field.value || []), software]);
                                } else {
                                  field.onChange((field.value || []).filter((item) => item !== software));
                                }
                              }}
                            />
                            <label htmlFor={software} className="text-sm">{software}</label>
                          </div>
                        ))}
                      </div>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="equipment"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Equipment (Optional)</FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder="List your cameras, lighting, audio equipment, etc."
                          {...field}
                        />
                      </FormControl>
                      <FormDescription>
                        Describe the equipment you have access to for content creation
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="languagesSpoken"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Languages Spoken</FormLabel>
                      <FormDescription>
                        Select all languages you can work in
                      </FormDescription>
                      <div className="grid grid-cols-3 md:grid-cols-4 gap-2">
                        {LANGUAGES.map((language) => (
                          <div key={language} className="flex items-center space-x-2">
                            <Checkbox
                              id={language}
                              checked={field.value?.includes(language)}
                              onCheckedChange={(checked) => {
                                if (checked) {
                                  field.onChange([...(field.value || []), language]);
                                } else {
                                  field.onChange((field.value || []).filter((item) => item !== language));
                                }
                              }}
                            />
                            <label htmlFor={language} className="text-sm">{language}</label>
                          </div>
                        ))}
                      </div>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>
          )}

          {currentStep === 3 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Camera className="h-5 w-5" />
                  Work Preferences
                </CardTitle>
                <CardDescription>
                  Let us know how you prefer to work and your availability
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="availableForWork"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                        <div className="space-y-0.5">
                          <FormLabel className="text-base">Available for Work</FormLabel>
                          <FormDescription>
                            Are you currently accepting new projects?
                          </FormDescription>
                        </div>
                        <FormControl>
                          <Checkbox
                            checked={field.value}
                            onCheckedChange={field.onChange}
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="minBudget"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Minimum Budget ($)</FormLabel>
                        <FormControl>
                          <Input 
                            type="number" 
                            placeholder="500"
                            {...field}
                            onChange={(e) => field.onChange(Number(e.target.value))}
                          />
                        </FormControl>
                        <FormDescription>
                          Minimum project budget you'll accept
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="maxBudget"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Maximum Budget ($)</FormLabel>
                        <FormControl>
                          <Input 
                            type="number" 
                            placeholder="5000"
                            {...field}
                            onChange={(e) => field.onChange(Number(e.target.value))}
                          />
                        </FormControl>
                        <FormDescription>
                          Maximum project budget you typically work with
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="workingHours"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Working Hours</FormLabel>
                        <FormControl>
                          <Input placeholder="9am-5pm" {...field} />
                        </FormControl>
                        <FormDescription>
                          Your typical working hours
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="timeZone"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Time Zone</FormLabel>
                        <FormControl>
                          <Input placeholder="UTC, EST, PST, etc." {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="communicationPreferences"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Communication Preferences</FormLabel>
                      <FormDescription>
                        How do you prefer to communicate with clients?
                      </FormDescription>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                        {COMMUNICATION_PREFERENCES.map((method) => (
                          <div key={method} className="flex items-center space-x-2">
                            <Checkbox
                              id={method}
                              checked={field.value?.includes(method)}
                              onCheckedChange={(checked) => {
                                if (checked) {
                                  field.onChange([...field.value, method]);
                                } else {
                                  field.onChange(field.value.filter((item) => item !== method));
                                }
                              }}
                            />
                            <label htmlFor={method} className="text-sm">{method}</label>
                          </div>
                        ))}
                      </div>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="workRestrictions"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Work Restrictions (Optional)</FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder="Any industries, content types, or work restrictions we should know about..."
                          {...field}
                        />
                      </FormControl>
                      <FormDescription>
                        Let us know if there are any types of work you prefer not to do
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>
          )}

          {currentStep === 4 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Globe className="h-5 w-5" />
                  Social Media Accounts
                </CardTitle>
                <CardDescription>
                  Connect your social media accounts to showcase your reach and engagement
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {socialAccounts.map((account, index) => (
                  <div key={index} className="border rounded-lg p-4 space-y-4">
                    <div className="flex justify-between items-center">
                      <h4 className="text-sm font-medium">Social Account #{index + 1}</h4>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => removeSocialAccount(index)}
                      >
                        Remove
                      </Button>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="text-sm font-medium">Platform</label>
                        <Select
                          value={account.platform}
                          onValueChange={(value) => updateSocialAccount(index, 'platform', value)}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="instagram">Instagram</SelectItem>
                            <SelectItem value="youtube">YouTube</SelectItem>
                            <SelectItem value="tiktok">TikTok</SelectItem>
                            <SelectItem value="twitter">Twitter</SelectItem>
                            <SelectItem value="linkedin">LinkedIn</SelectItem>
                            <SelectItem value="other">Other</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <label className="text-sm font-medium">Username</label>
                        <Input
                          placeholder="@username"
                          value={account.username}
                          onChange={(e) => updateSocialAccount(index, 'username', e.target.value)}
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium">Profile URL</label>
                        <Input
                          placeholder="https://..."
                          value={account.url}
                          onChange={(e) => updateSocialAccount(index, 'url', e.target.value)}
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium">Followers</label>
                        <Input
                          type="number"
                          placeholder="0"
                          value={account.followers}
                          onChange={(e) => updateSocialAccount(index, 'followers', Number(e.target.value))}
                        />
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id={`verified-${index}`}
                        checked={account.verified}
                        onCheckedChange={(checked) => updateSocialAccount(index, 'verified', checked)}
                      />
                      <label htmlFor={`verified-${index}`} className="text-sm">Verified Account</label>
                    </div>
                  </div>
                ))}

                <Button
                  type="button"
                  variant="outline"
                  onClick={addSocialAccount}
                  className="w-full"
                >
                  Add Social Media Account
                </Button>
              </CardContent>
            </Card>
          )}

          {currentStep === 5 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CheckCircle className="h-5 w-5" />
                  Review & Complete
                </CardTitle>
                <CardDescription>
                  Review your profile information before completing your registration
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <h4 className="font-medium mb-2">Basic Information</h4>
                    <div className="space-y-1 text-sm text-muted-foreground">
                      <p>Name: {form.watch("displayName")}</p>
                      <p>Location: {form.watch("location")}</p>
                      <p>Primary Platform: {form.watch("primaryPlatform")}</p>
                      <p>Experience: {form.watch("experienceLevel")}</p>
                    </div>
                  </div>
                  <div>
                    <h4 className="font-medium mb-2">Work Preferences</h4>
                    <div className="space-y-1 text-sm text-muted-foreground">
                      <p>Available: {form.watch("availableForWork") ? "Yes" : "No"}</p>
                      <p>Budget Range: ${form.watch("minBudget")} - ${form.watch("maxBudget")}</p>
                      <p>Working Hours: {form.watch("workingHours")}</p>
                      <p>Time Zone: {form.watch("timeZone")}</p>
                    </div>
                  </div>
                </div>

                <Separator />

                <div>
                  <h4 className="font-medium mb-2">Content Niches</h4>
                  <div className="flex flex-wrap gap-2">
                    {form.watch("contentNiche").map((niche) => (
                      <Badge key={niche} variant="secondary">{niche}</Badge>
                    ))}
                  </div>
                </div>

                <div>
                  <h4 className="font-medium mb-2">Social Media Accounts</h4>
                  <div className="space-y-2">
                    {socialAccounts.map((account, index) => (
                      <div key={index} className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Badge variant="outline">{account.platform}</Badge>
                        <span>{account.username}</span>
                        <span>({account.followers.toLocaleString()} followers)</span>
                        {account.verified && <Badge variant="secondary">Verified</Badge>}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="p-4 border rounded-lg bg-muted/50">
                  <p className="text-sm text-muted-foreground">
                    By completing your profile, you agree to our Terms of Service and Privacy Policy. 
                    Your profile will be reviewed and activated within 24-48 hours.
                  </p>
                </div>
              </CardContent>
            </Card>
          )}

          <div className="flex justify-between">
            <Button
              type="button"
              variant="outline"
              onClick={handlePrevStep}
              disabled={currentStep === 1}
            >
              Previous
            </Button>
            {currentStep < STEPS.length ? (
              <Button type="button" onClick={handleNextStep}>
                Next
              </Button>
            ) : (
              <Button 
                type="submit" 
                disabled={createProfileMutation.isPending}
              >
                {createProfileMutation.isPending ? "Creating Profile..." : "Complete Profile"}
              </Button>
            )}
          </div>
        </form>
      </Form>
    </div>
  );
}