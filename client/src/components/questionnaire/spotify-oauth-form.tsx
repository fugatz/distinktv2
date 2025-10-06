import { useState, useImperativeHandle, forwardRef, useEffect } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { SiSpotify } from "react-icons/si";
import { CheckCircle, XCircle, Loader2, ExternalLink, AlertTriangle } from "lucide-react";
import { useFeatureFlag } from "@/hooks/use-feature-flag";
import { useToast } from "@/hooks/use-toast";

// Define connection status interface
interface SpotifyConnectionStatus {
  connected: boolean;
  connectionStatus: 'connected' | 'stored' | 'never';
  hasStoredProfile: boolean;
  username?: string;
  tokenExpiry?: string;
}

// Define props for the form
interface SpotifyOAuthFormProps {
  talentId: number;
  talentType?: 'director' | 'editor' | 'photographer' | 'creator';
  initialData: any | null;
  onSubmit?: () => void;
}

export const SpotifyOAuthForm = forwardRef<any, SpotifyOAuthFormProps>(({ talentId, talentType = 'director', initialData, onSubmit }, ref) => {
  const { toast } = useToast();
  const [isConnecting, setIsConnecting] = useState(false);
  const [showSuccessMessage, setShowSuccessMessage] = useState(false);
  const [showFailureMessage, setShowFailureMessage] = useState(false);
  const [failureMessage, setFailureMessage] = useState<string>('');

  // Check if the music matching feature is enabled
  const { isEnabled: musicMatchingEnabled, isLoading: featureLoading } = useFeatureFlag('music-matching');

  // Check for OAuth callback parameters in URL
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const spotifySuccess = urlParams.get('spotify_success');
    const spotifyError = urlParams.get('spotify_error');

    if (spotifySuccess) {
      setShowSuccessMessage(true);
      setShowFailureMessage(false);
      toast({
        title: "Spotify Connected!",
        description: "Your Spotify account has been successfully connected for music analysis.",
      });
      // Refresh connection status
      queryClient.invalidateQueries({ queryKey: ['/api/spotify/connection/status'] });
      // Clean URL
      window.history.replaceState({}, document.title, window.location.pathname);
    } else if (spotifyError) {
      setShowFailureMessage(true);
      setShowSuccessMessage(false);
      const errorMessages: Record<string, string> = {
        access_denied: "You denied access to Spotify. Music analysis features won't be available.",
        missing_params: "OAuth callback failed. Please try connecting again.",
        invalid_state: "Security validation failed. Please try connecting again.",
        token_exchange_failed: "Failed to exchange authorization code. Please try again.",
        callback_failed: "Connection process failed. Please try again."
      };
      const message = errorMessages[spotifyError] || "Failed to connect to Spotify. Please try again.";
      setFailureMessage(message);
      toast({
        title: "Spotify Connection Failed",
        description: message,
        variant: "destructive",
      });
      // Clean URL
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, [toast]);

  // Query for Spotify connection status
  const { data: connectionStatus, isLoading: statusLoading, refetch } = useQuery<SpotifyConnectionStatus>({
    queryKey: ['/api/spotify/connection/status'],
    enabled: musicMatchingEnabled && !featureLoading,
    retry: false,
  });

  // Mutation for initiating Spotify OAuth
  const connectMutation = useMutation({
    mutationFn: async () => {
      setIsConnecting(true);
      try {
        const response = await apiRequest("GET", "/api/spotify/auth/initiate");
        return response;
      } catch (error) {
        console.error("Error initiating Spotify auth:", error);
        throw error;
      } finally {
        setIsConnecting(false);
      }
    },
    onSuccess: (data) => {
      if (data.authUrl) {
        // Redirect to Spotify authorization
        window.location.href = data.authUrl;
      } else {
        throw new Error("No authorization URL received");
      }
    },
    onError: (error: Error) => {
      setShowFailureMessage(true);
      setFailureMessage(error.message || "Failed to initiate Spotify connection");
      toast({
        title: "Connection Failed",
        description: "Failed to start Spotify authorization process",
        variant: "destructive",
      });
    },
  });

  // Mutation for disconnecting Spotify
  const disconnectMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest("DELETE", "/api/spotify/connection");
    },
    onSuccess: () => {
      setShowSuccessMessage(false);
      setShowFailureMessage(false);
      toast({
        title: "Spotify Disconnected",
        description: "Your Spotify account has been disconnected.",
      });
      // Refresh connection status
      refetch();
    },
    onError: (error: Error) => {
      toast({
        title: "Disconnection Failed",
        description: error.message || "Failed to disconnect Spotify account",
        variant: "destructive",
      });
    },
  });

  // Handle form submission (for parent component)
  useImperativeHandle(ref, () => ({
    handleSubmit: () => {
      if (connectionStatus?.connected) {
        onSubmit?.();
        return Promise.resolve();
      }
      return Promise.reject(new Error("Spotify not connected"));
    }
  }));

  // Auto-trigger completion when connected or has stored profile
  useEffect(() => {
    if ((connectionStatus?.connectionStatus === 'connected' || connectionStatus?.connectionStatus === 'stored') && onSubmit) {
      // Small delay to ensure UI updates are complete
      setTimeout(() => {
        onSubmit();
      }, 1000);
    }
  }, [connectionStatus?.connectionStatus, onSubmit]);

  // Don't render if feature is disabled
  if (featureLoading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center p-6">
          <Loader2 className="h-6 w-6 animate-spin" />
        </CardContent>
      </Card>
    );
  }

  if (!musicMatchingEnabled) {
    return null;
  }

  const isConnected = connectionStatus?.connected;

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-3">
          <SiSpotify className="h-8 w-8 text-green-500" />
          <div>
            <CardTitle>Spotify Integration</CardTitle>
            <CardDescription>
              Connect your Spotify account to enhance project matching through music preferences
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-4">
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <h4 className="font-medium text-blue-900 mb-2">Why connect Spotify?</h4>
          <p className="text-sm text-blue-800">
            By sharing your Spotify username and allowing playlist analysis, our AI can better understand your music taste and match you with projects that align with your aesthetic sensibilities. Music is a powerful way to communicate creative vision.
          </p>
          <p className="text-xs text-blue-600 mt-2">
            We never access your private Spotify data without permission, and you can revoke access at any time.
          </p>
        </div>

        {/* Connection Status */}
        {statusLoading ? (
          <div className="flex items-center gap-2 text-sm">
            <Loader2 className="h-4 w-4 animate-spin" />
            Checking connection status...
          </div>
        ) : connectionStatus?.connectionStatus === 'connected' ? (
          <Alert className="border-green-200 bg-green-50">
            <CheckCircle className="h-4 w-4 text-green-600" />
            <AlertDescription className="text-green-800">
              <strong>Spotify Connected!</strong>
              {connectionStatus?.username && (
                <span className="block text-sm mt-1">
                  Connected as: {connectionStatus.username}
                </span>
              )}
              <span className="block text-xs mt-1 text-green-600">
                Active connection - can refresh music preferences
              </span>
            </AlertDescription>
          </Alert>
        ) : connectionStatus?.connectionStatus === 'stored' ? (
          <Alert className="border-blue-200 bg-blue-50">
            <CheckCircle className="h-4 w-4 text-blue-600" />
            <AlertDescription className="text-blue-800">
              <strong>Music Profile Available</strong>
              <span className="block text-sm mt-1">
                We have your music preferences stored for project matching
              </span>
              <span className="block text-xs mt-1 text-blue-600">
                Connection expired but profile data is active for matching
              </span>
            </AlertDescription>
          </Alert>
        ) : (
          <Alert className="border-orange-200 bg-orange-50">
            <AlertTriangle className="h-4 w-4 text-orange-600" />
            <AlertDescription className="text-orange-800">
              <strong>Spotify Not Connected</strong>
              <span className="block text-sm mt-1">
                Connect your account to enable music-based project matching
              </span>
            </AlertDescription>
          </Alert>
        )}

        {/* Success Message */}
        {showSuccessMessage && (
          <Alert className="border-green-200 bg-green-50">
            <CheckCircle className="h-4 w-4 text-green-600" />
            <AlertDescription className="text-green-800">
              Spotify Connection Successful! Your music preferences can now be analyzed for better project matching.
            </AlertDescription>
          </Alert>
        )}

        {/* Failure Message */}
        {showFailureMessage && (
          <Alert className="border-red-200 bg-red-50">
            <XCircle className="h-4 w-4 text-red-600" />
            <AlertDescription className="text-red-800">
              {failureMessage}
            </AlertDescription>
          </Alert>
        )}

        {/* Action Buttons */}
        <div className="flex gap-3">
          {connectionStatus?.connectionStatus === 'connected' ? (
            <Button
              onClick={() => disconnectMutation.mutate()}
              variant="outline"
              disabled={disconnectMutation.isPending}
              className="flex items-center gap-2"
            >
              {disconnectMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <XCircle className="h-4 w-4" />
              )}
              Disconnect Spotify
            </Button>
          ) : connectionStatus?.connectionStatus === 'stored' ? (
            <Button
              onClick={() => connectMutation.mutate()}
              variant="outline"
              disabled={isConnecting || connectMutation.isPending}
              className="flex items-center gap-2"
            >
              {isConnecting || connectMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ExternalLink className="h-4 w-4" />
              )}
              Refresh Connection
            </Button>
          ) : (
            <Button
              onClick={() => connectMutation.mutate()}
              disabled={isConnecting || connectMutation.isPending}
              className="flex items-center gap-2 bg-green-600 hover:bg-green-700"
            >
              {isConnecting || connectMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ExternalLink className="h-4 w-4" />
              )}
              Connect with Spotify
            </Button>
          )}
        </div>

        <p className="text-xs text-gray-600">
          By connecting Spotify, you'll be redirected to Spotify.com to authorize access to your playlists and listening history for music analysis.
        </p>
      </CardContent>
    </Card>
  );
});

SpotifyOAuthForm.displayName = "SpotifyOAuthForm";