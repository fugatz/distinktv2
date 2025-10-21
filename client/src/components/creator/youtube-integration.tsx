import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useToast } from '@/hooks/use-toast';
import { SiYoutube } from 'react-icons/si';
import { 
  ExternalLink, 
  Users, 
  Eye,
  RefreshCw,
  Unlink,
  AlertCircle,
  CheckCircle,
  Clock,
  PlaySquare,
  Download
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

interface YouTubeConnectionStatus {
  connected: boolean;
  channelId?: string;
  channelTitle?: string;
  channelCustomUrl?: string;
  channelThumbnail?: string;
  connectedAt?: string;
  lastRefreshed?: string;
}

interface YouTubeIntegrationProps {
  creatorId: number;
  onConnectionChange?: (connected: boolean) => void;
}

export function YouTubeIntegration({ creatorId, onConnectionChange }: YouTubeIntegrationProps) {
  const [connectionStatus, setConnectionStatus] = useState<YouTubeConnectionStatus | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  // Check connection status on mount and handle OAuth callback
  useEffect(() => {
    checkConnectionStatus();
    
    // Check for OAuth callback parameters
    const params = new URLSearchParams(window.location.search);
    const ytSuccess = params.get('yt_success');
    const ytError = params.get('yt_error');
    
    if (ytSuccess === 'true') {
      console.log('✅ [YOUTUBE] OAuth callback success - connection established');
      setError(null);
      toast({
        title: "YouTube Connected",
        description: "Your YouTube channel has been successfully connected!",
      });
      
      // Refresh connection status to show new connection
      setTimeout(() => checkConnectionStatus(), 500);
      
      // Clean up URL parameters
      const url = new URL(window.location.href);
      url.searchParams.delete('yt_success');
      window.history.replaceState({}, '', url.pathname + url.search);
    } else if (ytError) {
      const description = params.get('desc') || 'Connection failed';
      console.error('❌ [YOUTUBE] OAuth callback error:', ytError);
      console.error('❌ [YOUTUBE] Error description:', description);
      setError(`YouTube connection failed: ${description}`);
      toast({
        title: "YouTube Connection Failed",
        description: description,
        variant: "destructive",
      });
      
      // Clean up URL parameters
      const url = new URL(window.location.href);
      url.searchParams.delete('yt_error');
      url.searchParams.delete('desc');
      window.history.replaceState({}, '', url.pathname + url.search);
    }
  }, [creatorId]);

  const checkConnectionStatus = async () => {
    try {
      console.log('[YOUTUBE] Checking connection status for creatorId:', creatorId);
      const response = await fetch('/api/youtube/oauth/status');
      const data = await response.json();
      console.log('[YOUTUBE] Status response:', data);
      
      if (response.ok) {
        console.log('[YOUTUBE] Setting connected status:', data.connected);
        setConnectionStatus(data);
        onConnectionChange?.(data.connected);
      } else {
        console.error('[YOUTUBE] Error response:', data.error);
        setError(data.error || 'Failed to check connection status');
      }
    } catch (err) {
      console.error('[YOUTUBE] Network error:', err);
      setError('Network error checking connection status');
    }
  };

  const handleConnect = () => {
    console.log('🔗 [YOUTUBE] Initiating OAuth flow');
    window.location.href = '/api/youtube/oauth/start';
  };

  const handleDisconnect = async () => {
    if (!confirm('Are you sure you want to disconnect your YouTube account? This will remove all synced videos from your portfolio.')) {
      return;
    }

    try {
      setLoading(true);
      setError(null);
      
      const response = await fetch('/api/youtube/oauth/disconnect', {
        method: 'POST'
      });
      
      const data = await response.json();
      
      if (response.ok) {
        setConnectionStatus(null);
        onConnectionChange?.(false);
        toast({
          title: "YouTube Disconnected",
          description: "Your YouTube channel has been disconnected.",
        });
      } else {
        setError(data.error || 'Failed to disconnect account');
        toast({
          title: "Disconnect Failed",
          description: data.error || 'Failed to disconnect account',
          variant: "destructive",
        });
      }
    } catch (err) {
      setError('Network error during disconnection');
      toast({
        title: "Network Error",
        description: "Failed to disconnect YouTube account",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleRefreshToken = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await fetch('/api/youtube/oauth/refresh', {
        method: 'POST'
      });
      
      const data = await response.json();
      
      if (response.ok) {
        await checkConnectionStatus();
        toast({
          title: "Token Refreshed",
          description: "Your YouTube access token has been refreshed.",
        });
      } else {
        setError(data.error || 'Failed to refresh token');
        toast({
          title: "Refresh Failed",
          description: data.error || 'Failed to refresh token. Please reconnect your account.',
          variant: "destructive",
        });
      }
    } catch (err) {
      setError('Network error during token refresh');
      toast({
        title: "Network Error",
        description: "Failed to refresh YouTube token",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSyncVideos = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await fetch('/api/youtube/oauth/sync?maxResults=50', {
        method: 'POST'
      });
      
      const data = await response.json();
      
      if (response.ok) {
        toast({
          title: "Videos Synced",
          description: `Successfully synced ${data.syncedCount} videos from YouTube!`,
        });
      } else {
        setError(data.error || 'Failed to sync videos');
        toast({
          title: "Sync Failed",
          description: data.error || 'Failed to sync videos. Please try again.',
          variant: "destructive",
        });
      }
    } catch (err) {
      setError('Network error during video sync');
      toast({
        title: "Network Error",
        description: "Failed to sync YouTube videos",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-3">
          <div className="p-2 bg-red-600 rounded-lg">
            <SiYoutube className="h-5 w-5 text-white" />
          </div>
          <div className="flex-1">
            <CardTitle>YouTube Integration</CardTitle>
            <CardDescription>
              {connectionStatus?.connected 
                ? 'Connected and ready to sync' 
                : 'Connect your YouTube channel to import videos'}
            </CardDescription>
          </div>
          {connectionStatus?.connected && (
            <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
              <CheckCircle className="h-3 w-3 mr-1" />
              Connected
            </Badge>
          )}
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {error && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {!connectionStatus?.connected ? (
          <div className="space-y-4">
            <div className="space-y-3">
              <p className="text-sm text-muted-foreground">
                Connect your YouTube account to automatically import your videos with views, likes, and engagement metrics. You can then curate which videos appear in your portfolio.
              </p>

              <div className="bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
                <h4 className="font-medium text-blue-900 dark:text-blue-100 mb-2 flex items-center gap-2">
                  <CheckCircle className="h-4 w-4" />
                  What you can do:
                </h4>
                <ul className="text-sm text-blue-800 dark:text-blue-200 space-y-1 list-disc list-inside">
                  <li>Auto-sync all your YouTube videos</li>
                  <li>Import views, likes, and comments</li>
                  <li>Select which videos to showcase</li>
                  <li>Display video thumbnails and titles</li>
                  <li>Drag-and-drop to reorder portfolio items</li>
                </ul>
              </div>
            </div>

            <Button 
              onClick={handleConnect}
              className="w-full bg-red-600 hover:bg-red-700"
              disabled={loading}
              data-testid="button-connect-youtube"
            >
              <SiYoutube className="h-4 w-4 mr-2" />
              Connect YouTube Channel
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Channel Info */}
            <div className="flex items-center gap-3 p-3 bg-muted rounded-lg">
              <Avatar className="h-12 w-12">
                <AvatarImage src={connectionStatus.channelThumbnail} />
                <AvatarFallback>
                  <SiYoutube className="h-6 w-6" />
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <p className="font-medium truncate">{connectionStatus.channelTitle}</p>
                {connectionStatus.channelCustomUrl && (
                  <p className="text-sm text-muted-foreground truncate">
                    youtube.com/{connectionStatus.channelCustomUrl}
                  </p>
                )}
                {connectionStatus.lastRefreshed && (
                  <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
                    <Clock className="h-3 w-3" />
                    Refreshed {formatDistanceToNow(new Date(connectionStatus.lastRefreshed), { addSuffix: true })}
                  </p>
                )}
              </div>
              {connectionStatus.channelCustomUrl && (
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => window.open(`https://www.youtube.com/${connectionStatus.channelCustomUrl}`, '_blank')}
                  data-testid="button-view-youtube-channel"
                >
                  <ExternalLink className="h-4 w-4" />
                </Button>
              )}
            </div>

            <Separator />

            {/* Action Buttons */}
            <div className="space-y-2">
              <Button 
                onClick={handleSyncVideos}
                className="w-full"
                disabled={loading}
                data-testid="button-sync-youtube-videos"
              >
                {loading ? (
                  <>
                    <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                    Syncing Videos...
                  </>
                ) : (
                  <>
                    <Download className="h-4 w-4 mr-2" />
                    Sync YouTube Videos
                  </>
                )}
              </Button>

              <div className="flex gap-2">
                <Button 
                  onClick={handleRefreshToken}
                  variant="outline"
                  className="flex-1"
                  disabled={loading}
                  data-testid="button-refresh-youtube-token"
                >
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Refresh Token
                </Button>

                <Button 
                  onClick={handleDisconnect}
                  variant="outline"
                  className="flex-1 text-destructive hover:text-destructive"
                  disabled={loading}
                  data-testid="button-disconnect-youtube"
                >
                  <Unlink className="h-4 w-4 mr-2" />
                  Disconnect
                </Button>
              </div>
            </div>

            <Alert>
              <PlaySquare className="h-4 w-4" />
              <AlertDescription className="text-sm">
                After syncing, go to your <strong>Portfolio</strong> page → <strong>"Add Content"</strong> tab to select which videos to showcase.
              </AlertDescription>
            </Alert>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
