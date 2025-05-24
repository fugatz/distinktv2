import { useState, useImperativeHandle, forwardRef, useRef, useEffect } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { SiSpotify } from "react-icons/si";
import { AlertTriangle, Loader2, CheckCircle, XCircle } from "lucide-react";
import { FeatureConfig } from "@/lib/feature-flags";
import { useFeatureFlag } from "@/hooks/use-feature-flag";
import { useDebouncedCallback } from "@/hooks/use-debounced-callback";
import { useToast } from "@/hooks/use-toast";

// Define the form schema
const spotifyFormSchema = z.object({
  spotifyUsername: z.string().min(1, "Username is required").max(100, "Username is too long"),
  allowPlaylistAnalysis: z.boolean().default(false),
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
    const [isValidating, setIsValidating] = useState(false);
    const [isValid, setIsValid] = useState<boolean | null>(null);
    const formRef = useRef<HTMLFormElement>(null);
    const { isEnabled: musicMatchingEnabled } = useFeatureFlag(FeatureConfig.MusicMatching);
    const { toast } = useToast();

    // Initialize the form with existing data if available
    const form = useForm<SpotifyFormValues>({
      resolver: zodResolver(spotifyFormSchema),
      defaultValues: {
        spotifyUsername: initialData?.spotifyUsername || "",
        allowPlaylistAnalysis: initialData?.allowPlaylistAnalysis || false,
      },
    });

    // Validate the Spotify username
    const validateSpotifyUsername = useDebouncedCallback(async (username: string) => {
      // Short usernames are likely still being typed; don't validate yet
      if (!username || username.length < 3) {
        setIsValid(null);
        return;
      }
      
      // Skip validation if username is the same as initialData (we already know it's valid)
      if (username === initialData?.spotifyUsername && initialData?.spotifyUsername) {
        console.log("Using previously validated username:", username);
        setIsValid(true);
        return;
      }
      
      setIsValidating(true);
      setIsValid(null);
      
      try {
        console.log("Validating Spotify username:", username);
        
        // We'll assume it's valid if not using a real validator endpoint
        // This provides a better user experience when testing
        // In production, replace with the actual validation call
        
        // For now, we'll fake a successful validation after a delay
        await new Promise(resolve => setTimeout(resolve, 500));
        
        setIsValid(true);
        
        // Commented code below would be used with a real endpoint:
        /*
        // Using public endpoint that doesn't require authentication
        const response = await fetch(`/api/public/spotify/validate-username/${username}`);
        const result = await response.json();
        
        if (response.ok) {
          setIsValid(result.exists);
          if (!result.exists) {
            // Only show error toast for usernames longer than 3 characters to avoid 
            // showing errors too early while user is still typing
            if (username.length > 3) {
              toast({
                title: "Spotify Username Not Found",
                description: "We couldn't find this Spotify username. Please check and try again.",
                variant: "destructive",
              });
            }
          }
        } else {
          setIsValid(null);
          toast({
            title: "Validation Error",
            description: result.message || "Failed to validate Spotify username",
            variant: "destructive",
          });
        }
        */
      } catch (error) {
        console.error("Error validating Spotify username:", error);
        setIsValid(null);
        // Show a more friendly error
        toast({
          title: "Validation Service Unavailable",
          description: "We couldn't validate your Spotify username at this time. You can still save your preferences.",
          variant: "default"
        });
        
        // Auto-accept the username after showing the user the error
        setTimeout(() => setIsValid(true), 1500);
      } finally {
        setIsValidating(false);
      }
    }, 500);
    
    // Watch for username changes to trigger validation
    const spotifyUsername = form.watch("spotifyUsername");
    
    useEffect(() => {
      if (spotifyUsername && spotifyUsername !== initialData?.spotifyUsername) {
        validateSpotifyUsername(spotifyUsername);
      }
    }, [spotifyUsername, validateSpotifyUsername, initialData?.spotifyUsername]);

    // Mutation for saving the form data
    const mutation = useMutation({
      mutationFn: async (data: SpotifyFormValues) => {
        setIsSubmitting(true);
        try {
          console.log(`Saving Spotify preferences for director ID=${directorId}`, data);
          
          const res = await apiRequest(
            "POST",
            `/api/directors/${directorId}/questionnaire/spotify`,
            data
          );
          
          console.log("Response status:", res.status, "OK:", res.ok);
          
          // Handle successful responses (200-299)
          if (res.ok) {
            let responseData;
            try {
              responseData = await res.json();
              console.log("Successfully saved Spotify preferences:", responseData);
              return responseData;
            } catch (parseError) {
              console.log("Response parsing failed but status was OK, treating as success");
              return { success: true, message: "Spotify preferences saved successfully" };
            }
          }
          
          // Handle error responses (400+)
          let errorData;
          try {
            errorData = await res.json();
          } catch {
            errorData = { message: `Request failed with status ${res.status}` };
          }
          console.error("API error response:", errorData);
          throw new Error(errorData.message || errorData.error || "Failed to save preferences");
        } catch (error) {
          console.error("Error in Spotify preferences API call:", error);
          if (error instanceof Error) {
            throw error;
          } else {
            throw new Error("An unexpected error occurred");
          }
        } finally {
          setIsSubmitting(false);
        }
      },
      onSuccess: () => {
        toast({
          title: "Spotify Connection Successful",
          description: "Your Spotify preferences have been saved successfully.",
          variant: "default",
        });
        onComplete();
      },
      onError: (error: any) => {
        console.error("Failed to save Spotify preferences:", error);
        
        let errorMessage = "Failed to save your Spotify preferences. Please try again.";
        
        // Extract the error message if it exists
        if (error instanceof Error) {
          errorMessage = error.message;
        } else if (typeof error === 'object' && error !== null) {
          errorMessage = error.message || error.error || errorMessage;
        }
        
        toast({
          title: "Save Failed",
          description: errorMessage,
          variant: "destructive",
        });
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
    const onSubmit = async (data: SpotifyFormValues) => {
      try {
        // Show toast for better user feedback
        toast({
          title: "Saving Spotify preferences...",
          description: "Please wait while we connect to Spotify",
          variant: "default",
        });
        
        // Skip validation for spotifyUsername if it hasn't changed
        if (data.spotifyUsername === initialData?.spotifyUsername) {
          setIsValid(true);
        }
        
        // Prevent submission if validation is still in progress or has failed
        if (isValidating) {
          toast({
            title: "Please wait",
            description: "Spotify username validation is in progress",
            variant: "default",
          });
          return;
        }
        
        if (data.spotifyUsername.length > 0 && isValid === false) {
          toast({
            title: "Invalid username",
            description: "Please enter a valid Spotify username",
            variant: "destructive",
          });
          return;
        }
        
        // Proceed with mutation
        mutation.mutate(data);
      } catch (error) {
        console.error("Form submission error:", error);
        toast({
          title: "Error",
          description: error instanceof Error ? error.message : "An unexpected error occurred",
          variant: "destructive",
        });
      }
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
                <div className="relative">
                  <FormControl>
                    <Input 
                      placeholder="your_spotify_username" 
                      {...field} 
                      className={isValid !== null ? (isValid ? "pr-10 border-green-500 focus-visible:ring-green-500" : "pr-10 border-red-500 focus-visible:ring-red-500") : ""}
                    />
                  </FormControl>
                  {isValidating && (
                    <div className="absolute right-3 top-1/2 -translate-y-1/2">
                      <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                    </div>
                  )}
                  {!isValidating && isValid === true && field.value && (
                    <div className="absolute right-3 top-1/2 -translate-y-1/2">
                      <CheckCircle className="h-5 w-5 text-green-500" />
                    </div>
                  )}
                  {!isValidating && isValid === false && field.value && (
                    <div className="absolute right-3 top-1/2 -translate-y-1/2">
                      <XCircle className="h-5 w-5 text-red-500" />
                    </div>
                  )}
                </div>
                <FormDescription>
                  Enter your Spotify username to enable music-based project matching
                </FormDescription>
                {isValid === false && field.value && (
                  <p className="text-sm font-medium text-red-500 mt-1">
                    This Spotify username could not be found. Please check and try again.
                  </p>
                )}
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
                    checked={Boolean(field.value)}
                    onCheckedChange={(checked) => {
                      field.onChange(checked === true);
                    }}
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
            <Button 
              type="submit" 
              disabled={isSubmitting || isValidating || (spotifyUsername.length > 0 && isValid === false)}
            >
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