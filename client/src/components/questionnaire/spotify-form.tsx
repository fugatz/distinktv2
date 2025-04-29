import { useState, useImperativeHandle, forwardRef, useRef } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "../../lib/queryClient";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from "../../components/ui/form";
import { Input } from "../../components/ui/input";
import { Checkbox } from "../../components/ui/checkbox";
import { Button } from "../../components/ui/button";
import { SiSpotify } from "react-icons/si";
import { AlertTriangle, Loader2 } from "lucide-react";
import { FeatureConfig } from "../../lib/feature-flags";
import { useFeatureFlag } from "../../hooks/use-feature-flag";

// Define the form schema
const spotifyFormSchema = z.object({
  spotifyUsername: z.string().min(1, "Username is required").max(100, "Username is too long"),
  allowPlaylistAnalysis: z.boolean().default(false).optional(),
});

// Define the form values type
type SpotifyFormValues = z.infer<typeof spotifyFormSchema>;

// Define props for the form
interface SpotifyFormProps {
  directorId: number;
  initialData: any | null;
  onComplete: () => void;
}

// Define ref type for external form submission
export interface SpotifyFormRef {
  requestSubmit: () => void;
  submitForm: () => Promise<boolean>;
}

const SpotifyForm = forwardRef<SpotifyFormRef, SpotifyFormProps>(
  ({ directorId, initialData, onComplete }, ref) => {
    const [isSubmitting, setIsSubmitting] = useState(false);
    const formRef = useRef<HTMLFormElement>(null);
    const { isEnabled: musicMatchingEnabled } = useFeatureFlag(FeatureConfig.MusicMatching);

    // Initialize the form with existing data if available
    const form = useForm<SpotifyFormValues>({
      resolver: zodResolver(spotifyFormSchema),
      defaultValues: {
        spotifyUsername: initialData?.spotifyUsername || "",
        allowPlaylistAnalysis: initialData?.allowPlaylistAnalysis || false,
      },
    });

    // Mutation for saving the form data
    const mutation = useMutation({
      mutationFn: async (data: SpotifyFormValues) => {
        setIsSubmitting(true);
        try {
          const res = await apiRequest(
            "POST",
            `/api/directors/${directorId}/music-preferences`,
            data
          );
          return await res.json();
        } finally {
          setIsSubmitting(false);
        }
      },
      onSuccess: () => {
        onComplete();
      },
      onError: (error) => {
        console.error("Failed to save Spotify preferences:", error);
      },
    });

    // Expose methods to parent component via ref
    useImperativeHandle(ref, () => ({
      requestSubmit: () => {
        formRef.current?.requestSubmit();
      },
      submitForm: async () => {
        const valid = await form.trigger();
        if (valid) {
          await mutation.mutateAsync(form.getValues());
          return true;
        }
        return false;
      },
    }));

    // Handle form submission
    const onSubmit = (data: SpotifyFormValues) => {
      mutation.mutate(data);
    };

    // If the feature is disabled, show a message
    if (!musicMatchingEnabled) {
      return (
        <div className="flex flex-col items-center justify-center py-8 space-y-4 text-center">
          <AlertTriangle className="h-12 w-12 text-amber-500" />
          <h3 className="text-xl font-semibold">Music Matching Not Available</h3>
          <p className="text-muted-foreground max-w-md">
            This feature is not currently active. You can skip this section and
            complete your profile without it. This feature will be available soon.
          </p>
          <Button onClick={onComplete} className="mt-4">
            Skip This Section
          </Button>
        </div>
      );
    }

    return (
      <Form {...form}>
        <form ref={formRef} onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <div className="flex items-center gap-3 mb-6">
            <SiSpotify className="h-8 w-8 text-green-500" />
            <div>
              <h3 className="text-lg font-semibold">Spotify Integration</h3>
              <p className="text-muted-foreground">
                Connect your Spotify account to enhance project matching through music preferences
              </p>
            </div>
          </div>

          <div className="bg-slate-50 p-4 rounded-lg border border-slate-200 mb-6">
            <p className="text-sm mb-2">
              <strong>Why connect Spotify?</strong>
            </p>
            <p className="text-sm text-slate-700 mb-4">
              By sharing your Spotify username and allowing playlist analysis, our AI can better understand your music taste and match you with projects that align with your aesthetic sensibilities. Music is a powerful way to communicate creative vision.
            </p>
            <p className="text-xs text-slate-500">
              We never access your private Spotify data without permission, and you can revoke access at any time.
            </p>
          </div>

          <FormField
            control={form.control}
            name="spotifyUsername"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Spotify Username</FormLabel>
                <FormControl>
                  <Input 
                    placeholder="your_spotify_username" 
                    {...field} 
                  />
                </FormControl>
                <FormDescription>
                  Enter your Spotify username to enable music-based project matching
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="allowPlaylistAnalysis"
            render={({ field }) => (
              <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                <FormControl>
                  <Checkbox
                    checked={field.value}
                    onCheckedChange={field.onChange}
                  />
                </FormControl>
                <div className="space-y-1 leading-none">
                  <FormLabel>Allow Playlist Analysis</FormLabel>
                  <FormDescription>
                    Permit our AI to analyze your public playlists for better creative matching. This helps us understand your musical preferences and aesthetic sensibilities.
                  </FormDescription>
                </div>
              </FormItem>
            )}
          />

          <div className="flex justify-end pt-4">
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Save Spotify Preferences
            </Button>
          </div>
        </form>
      </Form>
    );
  }
);

SpotifyForm.displayName = "SpotifyForm";

export default SpotifyForm;