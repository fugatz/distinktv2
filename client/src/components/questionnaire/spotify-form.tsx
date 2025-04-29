import { useState, forwardRef, useImperativeHandle } from 'react';
import { z } from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/components/ui/button';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { Checkbox } from '@/components/ui/checkbox';
import { useMutation } from '@tanstack/react-query';
import { queryClient } from '@/lib/queryClient';
import { apiRequest } from '@/lib/queryClient';
import { CheckCircle, Music } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Loader2 } from 'lucide-react';

// Define schema for form validation
const spotifyFormSchema = z.object({
  spotifyUsername: z.string().min(1, "Spotify username is required"),
  allowPlaylistAccess: z.boolean(),
  allowPlaylistAnalysis: z.boolean(),
});

// Define type for form values
type SpotifyFormValues = z.infer<typeof spotifyFormSchema>;

// Define props for the form component
interface SpotifyFormProps {
  directorId: number;
  initialData: any | null;
  onComplete: () => void;
}

// Create ref interface for imperative handle
export interface SpotifyFormRef {
  requestSubmit: () => void;
}

const SpotifyForm = forwardRef<SpotifyFormRef, SpotifyFormProps>(
  ({ directorId, initialData, onComplete }, ref) => {
    const { toast } = useToast();
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isConnected, setIsConnected] = useState(initialData?.spotifyConnected || false);

    // Initialize form with initial data
    const form = useForm<SpotifyFormValues>({
      resolver: zodResolver(spotifyFormSchema),
      defaultValues: {
        spotifyUsername: initialData?.spotifyUserId || '',
        allowPlaylistAccess: initialData?.allowDataCollection || false,
        allowPlaylistAnalysis: initialData?.shareMusicProfile || false,
      },
    });

    // Define mutation for saving data
    const { mutate: saveMusicPreferences } = useMutation({
      mutationFn: async (data: SpotifyFormValues) => {
        setIsSubmitting(true);
        const response = await apiRequest(
          'POST',
          `/api/music/director/${directorId}/preferences`,
          {
            spotifyUserId: data.spotifyUsername,
            allowDataCollection: data.allowPlaylistAccess,
            shareMusicProfile: data.allowPlaylistAnalysis,
            // Set the following values to default if not already set
            genres: initialData?.genres || [],
            artists: initialData?.artists || [],
            tracks: initialData?.tracks || [],
          }
        );
        
        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.error || 'Failed to save Spotify preferences');
        }
        
        return response.json();
      },
      onSuccess: (data) => {
        toast({
          title: 'Spotify Preferences Saved',
          description: 'Your Spotify information has been successfully saved.',
        });
        setIsConnected(true);
        onComplete();
        queryClient.invalidateQueries({
          queryKey: ['/api/directors', directorId, 'questionnaire'],
        });
      },
      onError: (error) => {
        toast({
          title: 'Error',
          description: error instanceof Error ? error.message : 'Failed to save Spotify preferences',
          variant: 'destructive',
        });
      },
      onSettled: () => {
        setIsSubmitting(false);
      },
    });

    // Function to handle form submission
    const onSubmit = (data: SpotifyFormValues) => {
      saveMusicPreferences(data);
    };

    // Expose submit method to parent via ref
    useImperativeHandle(ref, () => ({
      requestSubmit: () => form.handleSubmit(onSubmit)(),
    }));

    return (
      <div className="space-y-6">
        {isConnected && (
          <Alert className="bg-green-50 border-green-200">
            <CheckCircle className="h-4 w-4 text-green-600" />
            <AlertTitle>Spotify Connected</AlertTitle>
            <AlertDescription>
              Your Spotify account is connected. We'll use your music preferences to help match you with projects that align with your creative style.
            </AlertDescription>
          </Alert>
        )}

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <FormField
              control={form.control}
              name="spotifyUsername"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Spotify Username</FormLabel>
                  <FormControl>
                    <Input placeholder="Your Spotify username" {...field} />
                  </FormControl>
                  <FormDescription>
                    Enter your Spotify username so we can understand your musical tastes.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="allowPlaylistAccess"
              render={({ field }) => (
                <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                  <FormControl>
                    <Checkbox
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                  <div className="space-y-1 leading-none">
                    <FormLabel>
                      Allow Access to Recently Played Playlists
                    </FormLabel>
                    <FormDescription>
                      This helps us understand your music preferences to better match you with projects that align with your creative style.
                    </FormDescription>
                  </div>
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
                    <FormLabel>
                      Allow AI Analysis of Music Data
                    </FormLabel>
                    <FormDescription>
                      Our AI will analyze your music preferences to make better matches with client projects. No personal data will be shared with clients.
                    </FormDescription>
                  </div>
                </FormItem>
              )}
            />

            <div className="flex justify-end">
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  'Save Spotify Preferences'
                )}
              </Button>
            </div>
          </form>
        </Form>
      </div>
    );
  }
);

SpotifyForm.displayName = 'SpotifyForm';

export default SpotifyForm;