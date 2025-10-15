import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  ExternalLink, 
  Users, 
  Heart, 
  MessageCircle, 
  Share2, 
  Eye,
  RefreshCw,
  Unlink,
  AlertCircle,
  CheckCircle,
  Clock,
  TrendingUp,
  Plus,
  Download
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

interface TikTokConnectionStatus {
  connected: boolean;
  status: 'connected' | 'expired' | 'revoked' | 'error' | 'not_connected';
  needsRefresh: boolean;
  isExpired: boolean;
  lastUsed?: string;
  account?: {
    username: string;
    followers: number;
    isVerified: boolean;
    profileImage: string;
    lastSynced?: string;
  };
}

interface TikTokProfile {
  open_id: string;
  display_name: string;
  avatar_large_url: string;
  bio_description?: string;
  profile_deep_link: string;
  is_verified: boolean;
  follower_count: number;
  following_count: number;
  likes_count: number;
  video_count: number;
}

interface TikTokVideo {
  id: string;
  title: string;
  video_description: string;
  duration: number;
  cover_image_url: string;
  share_url: string;
  like_count: number;
  comment_count: number;
  share_count: number;
  view_count: number;
  create_time: number;
}

interface TikTokIntegrationProps {
  creatorId: number;
  onConnectionChange?: (connected: boolean) => void;
  onContentImported?: () => void;
}

export function TikTokIntegration({ creatorId, onConnectionChange, onContentImported }: TikTokIntegrationProps) {
  const [connectionStatus, setConnectionStatus] = useState<TikTokConnectionStatus | null>(null);
  const [profile, setProfile] = useState<TikTokProfile | null>(null);
  const [videos, setVideos] = useState<TikTokVideo[]>([]);
  const [loading, setLoading] = useState(false);
  const [importingVideos, setImportingVideos] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const [showVideos, setShowVideos] = useState(false);

  // Check connection status on mount and handle OAuth callback
  useEffect(() => {
    checkConnectionStatus();
    
    // Check for OAuth callback parameters
    const params = new URLSearchParams(window.location.search);
    const tiktokStatus = params.get('tiktok');
    
    if (tiktokStatus === 'success') {
      console.log('✅ [TIKTOK] OAuth callback success - connection established');
      setError(null);
      // Refresh connection status to show new connection
      setTimeout(() => checkConnectionStatus(), 500);
      
      // Clean up URL parameters
      const url = new URL(window.location.href);
      url.searchParams.delete('tiktok');
      window.history.replaceState({}, '', url.pathname + url.search);
    } else if (tiktokStatus === 'error') {
      const message = params.get('message') || 'Connection failed';
      console.error('❌ [TIKTOK] OAuth callback error:', message);
      console.error('❌ [TIKTOK] Full URL params:', Object.fromEntries(params.entries()));
      setError(`TikTok connection failed: ${message}`);
      
      // Clean up URL parameters
      const url = new URL(window.location.href);
      url.searchParams.delete('tiktok');
      url.searchParams.delete('message');
      window.history.replaceState({}, '', url.pathname + url.search);
    }
  }, [creatorId]);

  const checkConnectionStatus = async () => {
    try {
      const response = await fetch(`/api/tiktok/status/${creatorId}`);
      const data = await response.json();
      
      if (response.ok) {
        setConnectionStatus(data);
        onConnectionChange?.(data.connected);
        
        if (data.connected) {
          fetchProfile();
        }
      } else {
        setError(data.error || 'Failed to check connection status');
      }
    } catch (err) {
      setError('Network error checking connection status');
    }
  };

  const handleConnect = async () => {
    try {
      setLoading(true);
      setError(null);
      
      console.log('🔗 [TIKTOK] Initiating OAuth flow for creator:', creatorId);
      const response = await fetch(`/api/tiktok/auth/${creatorId}`);
      const data = await response.json();
      
      if (response.ok) {
        console.log('🔗 [TIKTOK] Auth URL received:', data.authUrl.substring(0, 100) + '...');
        console.log('🔗 [TIKTOK] Redirect URI:', data.redirectUri);
        console.log('🔗 [TIKTOK] Current domain:', window.location.hostname);
        
        // Store return URL in sessionStorage so we can come back after OAuth
        sessionStorage.setItem('tiktok_oauth_return_url', window.location.pathname);
        
        // Use full page redirect (recommended by TikTok for better cookie compatibility)
        window.location.href = data.authUrl;
        
        // OLD POPUP CODE (causes cookie issues):
        // const authWindow = window.open(
        //   data.authUrl, 
        //   'tiktok-auth', 
        //   'width=500,height=600,scrollbars=yes,resizable=yes'
        // );
        
        // Listen for postMessage from the OAuth callback (NOT USED with full redirect)
        const handleMessage = (event: MessageEvent) => {
          // Verify origin for security (in production, check specific origin)
          if (event.data.type === 'tiktok_oauth_success') {
            console.log('✅ TikTok OAuth success:', event.data);
            // Update connection status with received data
            checkConnectionStatus();
            setLoading(false);
            // Remove listener
            window.removeEventListener('message', handleMessage);
          } else if (event.data.type === 'tiktok_oauth_error') {
            console.error('❌ TikTok OAuth error:', event.data.error);
            setError(`TikTok connection failed: ${event.data.error}`);
            setLoading(false);
            // Remove listener
            window.removeEventListener('message', handleMessage);
          }
        };

        window.addEventListener('message', handleMessage);
        
        // Fallback: Also check if window closes without postMessage (user closes manually)
        const checkClosed = setInterval(() => {
          if (authWindow?.closed) {
            clearInterval(checkClosed);
            // Remove message listener if window was closed manually
            window.removeEventListener('message', handleMessage);
            // Recheck connection status after auth window closes
            setTimeout(() => {
              checkConnectionStatus();
              setLoading(false);
            }, 500);
          }
        }, 1000);
      } else {
        setError(data.error || 'Failed to generate authorization URL');
        setLoading(false);
      }
    } catch (err) {
      setError('Network error during authorization');
      setLoading(false);
    }
  };

  const handleDisconnect = async () => {
    if (!confirm('Are you sure you want to disconnect your TikTok account?')) {
      return;
    }

    try {
      setLoading(true);
      setError(null);
      
      const response = await fetch(`/api/tiktok/disconnect/${creatorId}`, {
        method: 'DELETE'
      });
      
      const data = await response.json();
      
      if (response.ok) {
        setConnectionStatus(null);
        setProfile(null);
        setVideos([]);
        setShowVideos(false);
        onConnectionChange?.(false);
      } else {
        setError(data.error || 'Failed to disconnect account');
      }
    } catch (err) {
      setError('Network error during disconnection');
    } finally {
      setLoading(false);
    }
  };

  const handleRefreshToken = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await fetch(`/api/tiktok/refresh/${creatorId}`, {
        method: 'POST'
      });
      
      const data = await response.json();
      
      if (response.ok) {
        await checkConnectionStatus();
      } else {
        if (data.needsReauth) {
          setError('Your TikTok authorization has expired. Please reconnect your account.');
        } else {
          setError(data.error || 'Failed to refresh token');
        }
      }
    } catch (err) {
      setError('Network error during token refresh');
    } finally {
      setLoading(false);
    }
  };

  const fetchProfile = async () => {
    try {
      const response = await fetch(`/api/tiktok/profile/${creatorId}`);
      const data = await response.json();
      
      if (response.ok) {
        setProfile(data.profile);
      } else {
        if (data.needsReauth) {
          setError('Your TikTok authorization has expired. Please reconnect your account.');
        } else {
          setError(data.error || 'Failed to fetch profile');
        }
      }
    } catch (err) {
      setError('Network error fetching profile');
    }
  };

  const fetchVideos = async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/tiktok/videos/${creatorId}?maxCount=12`);
      const data = await response.json();
      
      if (response.ok) {
        setVideos(data.videos || []);
        setShowVideos(true);
      } else {
        if (data.needsReauth) {
          setError('Your TikTok authorization has expired. Please reconnect your account.');
        } else {
          setError(data.error || 'Failed to fetch videos');
        }
      }
    } catch (err) {
      setError('Network error fetching videos');
    } finally {
      setLoading(false);
    }
  };

  const formatNumber = (num: number) => {
    if (num >= 1000000) {
      return `${(num / 1000000).toFixed(1)}M`;
    } else if (num >= 1000) {
      return `${(num / 1000).toFixed(1)}K`;
    }
    return num.toString();
  };

  const importVideoToPortfolio = async (video: TikTokVideo) => {
    setImportingVideos(prev => new Set(prev.add(video.id)));
    
    try {
      const portfolioData = {
        title: video.title || video.video_description || 'TikTok Video',
        description: video.video_description,
        contentUrl: video.share_url,
        thumbnailUrl: video.cover_image_url,
        platform: 'tiktok',
        contentType: 'organic',
        format: 'video',
        views: video.view_count,
        likes: video.like_count,
        comments: video.comment_count,
        shares: video.share_count,
        publishedAt: new Date(video.create_time * 1000).toISOString().split('T')[0],
        featured: false,
        contentCategories: ['video'],
        hashtags: [],
      };

      const response = await fetch('/api/creators/portfolio', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify(portfolioData),
      });

      if (response.ok) {
        onContentImported?.();
        setError('');
        // Show success message if you have a toast system
      } else {
        throw new Error('Failed to import video');
      }
    } catch (error) {
      setError('Failed to import video to portfolio');
    } finally {
      setImportingVideos(prev => {
        const newSet = new Set(prev);
        newSet.delete(video.id);
        return newSet;
      });
    }
  };

  const importAllVideos = async () => {
    if (videos.length === 0) return;
    
    setLoading(true);
    try {
      const importPromises = videos.map(video => importVideoToPortfolio(video));
      await Promise.all(importPromises);
      setError('');
    } catch (error) {
      setError('Failed to import some videos');
    } finally {
      setLoading(false);
    }
  };

  const getConnectionStatusIcon = () => {
    if (!connectionStatus) return <Clock className="h-4 w-4" />;
    
    switch (connectionStatus.status) {
      case 'connected':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'expired':
      case 'error':
        return <AlertCircle className="h-4 w-4 text-red-500" />;
      case 'not_connected':
        return <Clock className="h-4 w-4 text-gray-500" />;
      default:
        return <AlertCircle className="h-4 w-4 text-yellow-500" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Connection Status Card */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <CardTitle className="flex items-center gap-2">
                {getConnectionStatusIcon()}
                TikTok Integration
              </CardTitle>
              <CardDescription>
                Connect your TikTok account to showcase your content and metrics
              </CardDescription>
            </div>
            {connectionStatus?.connected && (
              <Button
                variant="outline"
                size="sm"
                onClick={handleDisconnect}
                disabled={loading}
              >
                <Unlink className="h-4 w-4 mr-2" />
                Disconnect
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {error && (
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {!connectionStatus?.connected ? (
            <div className="text-center py-8">
              <div className="max-w-md mx-auto space-y-4">
                <div className="text-gray-500">
                  Connect your TikTok account to display your latest content, follower count, and engagement metrics on your creator profile.
                </div>
                <Button 
                  onClick={handleConnect} 
                  disabled={loading}
                  className="w-full"
                >
                  {loading ? (
                    <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <ExternalLink className="h-4 w-4 mr-2" />
                  )}
                  Connect TikTok Account
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {connectionStatus.needsRefresh && (
                <Alert>
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription className="flex items-center justify-between">
                    Your TikTok token expires soon. Refresh to maintain connection.
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleRefreshToken}
                      disabled={loading}
                    >
                      <RefreshCw className="h-4 w-4 mr-2" />
                      Refresh
                    </Button>
                  </AlertDescription>
                </Alert>
              )}

              {connectionStatus.account && (
                <div className="flex items-center space-x-4 p-4 bg-gray-50 rounded-lg">
                  <Avatar className="h-16 w-16">
                    <AvatarImage src={connectionStatus.account.profileImage} />
                    <AvatarFallback>
                      {connectionStatus.account.username.substring(0, 2).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold">@{connectionStatus.account.username}</h3>
                      {connectionStatus.account.isVerified && (
                        <Badge variant="secondary" className="text-xs">
                          <CheckCircle className="h-3 w-3 mr-1" />
                          Verified
                        </Badge>
                      )}
                    </div>
                    <div className="flex items-center gap-4 text-sm text-gray-600 mt-1">
                      <span className="flex items-center gap-1">
                        <Users className="h-4 w-4" />
                        {formatNumber(connectionStatus.account.followers)} followers
                      </span>
                      {connectionStatus.account.lastSynced && (
                        <span className="text-xs">
                          Last synced {formatDistanceToNow(new Date(connectionStatus.account.lastSynced))} ago
                        </span>
                      )}
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={fetchVideos}
                    disabled={loading}
                  >
                    {loading ? (
                      <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                    ) : (
                      <Eye className="h-4 w-4 mr-2" />
                    )}
                    View Content
                  </Button>
                </div>
              )}

              <div className="flex items-center justify-between text-sm text-gray-500">
                <span>Status: {connectionStatus.status}</span>
                {connectionStatus.lastUsed && (
                  <span>
                    Last used {formatDistanceToNow(new Date(connectionStatus.lastUsed))} ago
                  </span>
                )}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Profile Details Card */}
      {profile && (
        <Card>
          <CardHeader>
            <CardTitle>TikTok Profile</CardTitle>
            <CardDescription>Your TikTok account information and statistics</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              <div className="flex items-start space-x-4">
                <Avatar className="h-20 w-20">
                  <AvatarImage src={profile.avatar_large_url} />
                  <AvatarFallback>
                    {profile.display_name.substring(0, 2).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 space-y-2">
                  <div className="flex items-center gap-2">
                    <h3 className="text-xl font-semibold">@{profile.display_name}</h3>
                    {profile.is_verified && (
                      <Badge variant="secondary">
                        <CheckCircle className="h-3 w-3 mr-1" />
                        Verified
                      </Badge>
                    )}
                  </div>
                  {profile.bio_description && (
                    <p className="text-gray-600">{profile.bio_description}</p>
                  )}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => window.open(profile.profile_deep_link, '_blank')}
                  >
                    <ExternalLink className="h-4 w-4 mr-2" />
                    View on TikTok
                  </Button>
                </div>
              </div>

              <Separator />

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="text-center space-y-1">
                  <div className="text-2xl font-bold">{formatNumber(profile.follower_count)}</div>
                  <div className="text-sm text-gray-500 flex items-center justify-center gap-1">
                    <Users className="h-4 w-4" />
                    Followers
                  </div>
                </div>
                <div className="text-center space-y-1">
                  <div className="text-2xl font-bold">{formatNumber(profile.following_count)}</div>
                  <div className="text-sm text-gray-500">Following</div>
                </div>
                <div className="text-center space-y-1">
                  <div className="text-2xl font-bold">{formatNumber(profile.likes_count)}</div>
                  <div className="text-sm text-gray-500 flex items-center justify-center gap-1">
                    <Heart className="h-4 w-4" />
                    Likes
                  </div>
                </div>
                <div className="text-center space-y-1">
                  <div className="text-2xl font-bold">{profile.video_count}</div>
                  <div className="text-sm text-gray-500">Videos</div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Recent Videos */}
      {showVideos && videos.length > 0 && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Recent TikTok Videos</CardTitle>
                <CardDescription>Your latest TikTok content and performance</CardDescription>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="default"
                  size="sm"
                  onClick={importAllVideos}
                  disabled={loading || videos.length === 0}
                >
                  {loading ? (
                    <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <Download className="h-4 w-4 mr-2" />
                  )}
                  Import All to Portfolio
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowVideos(false)}
                >
                  Hide Videos
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {videos.map((video) => (
                <Card key={video.id} className="overflow-hidden">
                  <div className="aspect-video relative">
                    <img
                      src={video.cover_image_url}
                      alt={video.title}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-black bg-opacity-40 opacity-0 hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => window.open(video.share_url, '_blank')}
                      >
                        <ExternalLink className="h-4 w-4 mr-2" />
                        View on TikTok
                      </Button>
                      <Button
                        variant="default"
                        size="sm"
                        onClick={() => importVideoToPortfolio(video)}
                        disabled={importingVideos.has(video.id)}
                      >
                        {importingVideos.has(video.id) ? (
                          <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                        ) : (
                          <Plus className="h-4 w-4 mr-2" />
                        )}
                        Import
                      </Button>
                    </div>
                  </div>
                  <CardContent className="p-4">
                    <h4 className="font-medium text-sm line-clamp-2 mb-2">
                      {video.title || video.video_description}
                    </h4>
                    <div className="grid grid-cols-2 gap-2 text-xs text-gray-500">
                      <div className="flex items-center gap-1">
                        <Eye className="h-3 w-3" />
                        {formatNumber(video.view_count)}
                      </div>
                      <div className="flex items-center gap-1">
                        <Heart className="h-3 w-3" />
                        {formatNumber(video.like_count)}
                      </div>
                      <div className="flex items-center gap-1">
                        <MessageCircle className="h-3 w-3" />
                        {formatNumber(video.comment_count)}
                      </div>
                      <div className="flex items-center gap-1">
                        <Share2 className="h-3 w-3" />
                        {formatNumber(video.share_count)}
                      </div>
                    </div>
                    <div className="mt-2 text-xs text-gray-400">
                      {formatDistanceToNow(new Date(video.create_time * 1000))} ago
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}