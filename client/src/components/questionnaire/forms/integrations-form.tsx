import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { QuestionnaireUserRole, FormSectionProps } from "@/types/questionnaire";
import { useToast } from "@/hooks/use-toast";

const integrationsSchema = z.object({
  socialPlatforms: z.array(z.string()).optional(),
  instagramHandle: z.string().optional(),
  tiktokHandle: z.string().optional(),
  youtubeChannel: z.string().optional(),
  twitterHandle: z.string().optional(),
  linkedinProfile: z.string().optional(),
  spotifyConnect: z.boolean().optional(),
  analyticsSharing: z.boolean().optional(),
});

type IntegrationsFormData = z.infer<typeof integrationsSchema>;

const SOCIAL_PLATFORMS = [
  { id: "instagram", label: "Instagram", description: "Connect your Instagram account for content analysis" },
  { id: "tiktok", label: "TikTok", description: "Connect your TikTok account for performance insights" },
  { id: "youtube", label: "YouTube", description: "Connect your YouTube channel for analytics" },
  { id: "twitter", label: "Twitter/X", description: "Connect your Twitter account for engagement metrics" },
  { id: "linkedin", label: "LinkedIn", description: "Connect your LinkedIn profile for professional networking" },
];

export default function IntegrationsForm({ role, userId, initialData, onComplete }: FormSectionProps) {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<IntegrationsFormData>({
    resolver: zodResolver(integrationsSchema),
    defaultValues: {
      socialPlatforms: initialData?.socialPlatforms || [],
      instagramHandle: initialData?.instagramHandle || "",
      tiktokHandle: initialData?.tiktokHandle || "",
      youtubeChannel: initialData?.youtubeChannel || "",
      twitterHandle: initialData?.twitterHandle || "",
      linkedinProfile: initialData?.linkedinProfile || "",
      spotifyConnect: initialData?.spotifyConnect || false,
      analyticsSharing: initialData?.analyticsSharing || false,
    },
  });

  // Reset form when initialData changes (for tab navigation repopulation)
  useEffect(() => {
    if (initialData) {
      form.reset({
        socialPlatforms: initialData?.socialPlatforms || [],
        instagramHandle: initialData?.instagramHandle || "",
        tiktokHandle: initialData?.tiktokHandle || "",
        youtubeChannel: initialData?.youtubeChannel || "",
        twitterHandle: initialData?.twitterHandle || "",
        linkedinProfile: initialData?.linkedinProfile || "",
        spotifyConnect: initialData?.spotifyConnect || false,
        analyticsSharing: initialData?.analyticsSharing || false,
      });
    }
  }, [initialData, form]);

  const saveMutation = useMutation({
    mutationFn: async (data: IntegrationsFormData) => {
      const endpoint = `/api/users/${userId}/questionnaire/integrations`;
      // apiRequest already handles the response parsing and error throwing
      const result = await apiRequest("POST", endpoint, { ...data, role });
      return result;
    },
    onSuccess: () => {
      // Invalidate questionnaire cache to trigger refetch
      queryClient.invalidateQueries({
        queryKey: [`/api/questionnaire`, userId, role]
      });
      
      toast({
        title: "Integrations saved",
        description: "Your platform connections have been updated",
      });
      onComplete();
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to save integrations",
        variant: "destructive",
      });
    },
  });

  const onSubmit = async (data: IntegrationsFormData) => {
    setIsSubmitting(true);
    try {
      await saveMutation.mutateAsync(data);
    } finally {
      setIsSubmitting(false);
    }
  };

  const watchedPlatforms = form.watch("socialPlatforms") || [];

  const togglePlatform = (platformId: string) => {
    const currentPlatforms = form.getValues("socialPlatforms") || [];
    const newPlatforms = currentPlatforms.includes(platformId)
      ? currentPlatforms.filter(p => p !== platformId)
      : [...currentPlatforms, platformId];
    form.setValue("socialPlatforms", newPlatforms);
  };

  // Only show this form for creators
  if (role !== QuestionnaireUserRole.CREATOR) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Platform Integrations</CardTitle>
          <CardDescription>
            Platform integrations are available for content creators
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <p className="text-muted-foreground">
              This section is specifically designed for content creators to connect their social media accounts and analytics platforms.
            </p>
            <Button 
              className="mt-4"
              onClick={onComplete}
            >
              Continue
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Platform Integrations</CardTitle>
        <CardDescription>
          Connect your social media accounts to provide better project matching and analytics
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <FormField
              control={form.control}
              name="socialPlatforms"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Social Media Platforms</FormLabel>
                  <FormDescription>
                    Select the platforms you'd like to connect for better project matching
                  </FormDescription>
                  <FormControl>
                    <div className="space-y-3">
                      {SOCIAL_PLATFORMS.map((platform) => (
                        <div key={platform.id} className="flex items-start space-x-3">
                          <Checkbox
                            checked={watchedPlatforms.includes(platform.id)}
                            onCheckedChange={() => togglePlatform(platform.id)}
                          />
                          <div className="grid gap-1.5 leading-none">
                            <label className="font-medium cursor-pointer">
                              {platform.label}
                            </label>
                            <p className="text-sm text-muted-foreground">
                              {platform.description}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Platform-specific handles */}
            {watchedPlatforms.includes("instagram") && (
              <FormField
                control={form.control}
                name="instagramHandle"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Instagram Handle</FormLabel>
                    <FormControl>
                      <Input placeholder="@yourusername" {...field} />
                    </FormControl>
                    <FormDescription>
                      Your Instagram username (including @)
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            {watchedPlatforms.includes("tiktok") && (
              <FormField
                control={form.control}
                name="tiktokHandle"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>TikTok Handle</FormLabel>
                    <FormControl>
                      <Input placeholder="@yourusername" {...field} />
                    </FormControl>
                    <FormDescription>
                      Your TikTok username (including @)
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            {watchedPlatforms.includes("youtube") && (
              <FormField
                control={form.control}
                name="youtubeChannel"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>YouTube Channel</FormLabel>
                    <FormControl>
                      <Input placeholder="Channel name or URL" {...field} />
                    </FormControl>
                    <FormDescription>
                      Your YouTube channel name or URL
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            {watchedPlatforms.includes("twitter") && (
              <FormField
                control={form.control}
                name="twitterHandle"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Twitter/X Handle</FormLabel>
                    <FormControl>
                      <Input placeholder="@yourusername" {...field} />
                    </FormControl>
                    <FormDescription>
                      Your Twitter/X username (including @)
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            {watchedPlatforms.includes("linkedin") && (
              <FormField
                control={form.control}
                name="linkedinProfile"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>LinkedIn Profile</FormLabel>
                    <FormControl>
                      <Input placeholder="LinkedIn profile URL" {...field} />
                    </FormControl>
                    <FormDescription>
                      Your LinkedIn profile URL
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            <div className="space-y-4 border-t pt-6">
              <FormField
                control={form.control}
                name="spotifyConnect"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                    <FormControl>
                      <Checkbox
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </FormControl>
                    <div className="space-y-1 leading-none">
                      <FormLabel>Connect Spotify for Music Preferences</FormLabel>
                      <FormDescription>
                        Allow us to analyze your music taste for better creative matching
                      </FormDescription>
                    </div>
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="analyticsSharing"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                    <FormControl>
                      <Checkbox
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </FormControl>
                    <div className="space-y-1 leading-none">
                      <FormLabel>Share Analytics Data</FormLabel>
                      <FormDescription>
                        Allow us to access anonymized performance data to improve matching algorithms
                      </FormDescription>
                    </div>
                  </FormItem>
                )}
              />
            </div>

            <div className="flex justify-end pt-4">
              <Button 
                type="submit" 
                disabled={isSubmitting || saveMutation.isPending}
              >
                {isSubmitting || saveMutation.isPending ? "Saving..." : "Save & Continue"}
              </Button>
            </div>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}