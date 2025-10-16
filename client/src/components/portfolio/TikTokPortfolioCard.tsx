import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useToast } from '@/hooks/use-toast';
import { 
  ExternalLink, 
  Users, 
  Heart, 
  RefreshCw,
  Unlink,
  AlertCircle,
  Video,
  Eye
} from 'lucide-react';
import { SiTiktok } from 'react-icons/si';

type TikTokUser = {
  open_id: string;
  display_name?: string;
  avatar_url?: string;
  avatar_large_url?: string;
  profile_deep_link?: string;
  follower_count?: number;
  following_count?: number;
  likes_count?: number;
  video_count?: number;
  is_verified?: boolean;
};

type TikTokVideo = {
  id: string;
  cover_image_url?: string;
  embed_link?: string;
  share_url?: string;
  title?: string;
  video_description?: string;
  duration?: number;
  view_count?: number;
  like_count?: number;
  comment_count?: number;
  share_count?: number;
};

export default function TikTokPortfolioCard() {
  const [loading, setLoading] = useState(true);
  const [creatorId, setCreatorId] = useState<number | null>(null);
  const [user, setUser] = useState<TikTokUser | null>(null);
  const [videos, setVideos] = useState<TikTokVideo[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [cursor, setCursor] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  const formatNumber = (num?: number): string => {
    if (!num) return '0';
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
    return num.toString();
  };

  // Fetch creator profile to get creatorId
  async function fetchCreatorProfile() {
    try {
      const r = await fetch('/api/creator/profile/current');
      if (!r.ok) throw new Error('Failed to fetch creator profile');
      const data = await r.json();
      return data.id;
    } catch (e: any) {
      console.error('[TikTok Portfolio] Failed to get creator ID:', e);
      throw e;
    }
  }

  async function fetchProfile(id: number) {
    setLoading(true);
    setError(null);
    try {
      const r = await fetch(`/api/tiktok/profile/${id}`);
      if (!r.ok) {
        if (r.status === 404 || r.status === 401) {
          setUser(null);
          setLoading(false);
          return;
        }
        throw new Error(`Failed to fetch profile (${r.status})`);
      }
      const j = await r.json();
      setUser(j.profile || j.user || j);
    } catch (e: any) {
      console.error('[TikTok Portfolio] Profile fetch error:', e);
      setError(e.message);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }

  async function fetchVideos(id: number, c = 0) {
    try {
      const r = await fetch(`/api/tiktok/videos/${id}?cursor=${c}`);
      if (!r.ok) {
        if (r.status === 404 || r.status === 401) {
          setVideos([]);
          return;
        }
        throw new Error(`Failed to fetch videos (${r.status})`);
      }
      const j = await r.json();
      setVideos(j.videos || []);
      setHasMore(!!j.has_more);
      setCursor(j.cursor || 0);
    } catch (e: any) {
      console.error('[TikTok Portfolio] Videos fetch error:', e);
      setError(e.message);
    }
  }

  useEffect(() => {
    fetchCreatorProfile().then((id) => {
      setCreatorId(id);
      fetchProfile(id).then(() => {
        fetchVideos(id, 0);
      });
    }).catch((e) => {
      setError('Failed to load creator profile');
      setLoading(false);
    });
  }, []);

  const handleConnect = () => {
    window.location.href = '/api/tiktok/oauth/start';
  };

  const handleRefresh = async () => {
    if (!creatorId) return;
    try {
      await fetch(`/api/tiktok/refresh/${creatorId}`, { method: 'POST' });
      await fetchProfile(creatorId);
      await fetchVideos(creatorId, 0);
      toast({
        title: "Refreshed",
        description: "TikTok data has been refreshed",
      });
    } catch (e: any) {
      toast({
        title: "Refresh failed",
        description: e.message,
        variant: "destructive",
      });
    }
  };

  const handleDisconnect = async () => {
    if (!creatorId) return;
    if (!confirm('Are you sure you want to disconnect your TikTok account?')) return;
    
    try {
      await fetch(`/api/tiktok/disconnect/${creatorId}`, { method: 'DELETE' });
      setUser(null);
      setVideos([]);
      toast({
        title: "Disconnected",
        description: "TikTok account has been disconnected",
      });
    } catch (e: any) {
      toast({
        title: "Disconnect failed",
        description: e.message,
        variant: "destructive",
      });
    }
  };

  return (
    <Card data-testid="card-tiktok-integration">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-black dark:bg-white rounded-lg">
              <SiTiktok className="h-5 w-5 text-white dark:text-black" />
            </div>
            <div>
              <CardTitle>TikTok Integration</CardTitle>
              <CardDescription>Display your TikTok profile and videos</CardDescription>
            </div>
          </div>
          <div className="flex gap-2">
            {user ? (
              <>
                <Button 
                  onClick={handleRefresh} 
                  variant="outline" 
                  size="sm"
                  data-testid="button-refresh-tiktok"
                >
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Refresh
                </Button>
                <Button 
                  onClick={handleDisconnect} 
                  variant="outline" 
                  size="sm"
                  data-testid="button-disconnect-tiktok"
                >
                  <Unlink className="h-4 w-4 mr-2" />
                  Disconnect
                </Button>
              </>
            ) : (
              <Button 
                onClick={handleConnect} 
                size="sm"
                data-testid="button-connect-tiktok"
              >
                Connect TikTok
              </Button>
            )}
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-6">
        {loading && (
          <div className="text-center py-8 text-sm text-muted-foreground">
            Loading TikTok data...
          </div>
        )}

        {error && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {!loading && !user && !error && (
          <div className="text-center py-8">
            <SiTiktok className="h-12 w-12 mx-auto mb-4 opacity-30" />
            <p className="text-sm text-muted-foreground mb-4">
              Connect your TikTok account to display your profile and recent videos on your Distinkt portfolio.
            </p>
            <Button onClick={handleConnect} data-testid="button-connect-tiktok-empty">
              Connect TikTok Account
            </Button>
          </div>
        )}

        {user && (
          <>
            {/* Profile Section */}
            <div className="flex items-start gap-4 p-4 border rounded-lg bg-muted/30">
              <img 
                src={user.avatar_large_url || user.avatar_url || '/placeholder-avatar.png'} 
                alt={user.display_name || 'TikTok User'} 
                className="h-16 w-16 rounded-full object-cover border-2"
                data-testid="img-tiktok-avatar"
              />
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <h3 className="font-semibold text-lg" data-testid="text-tiktok-display-name">
                    {user.display_name || 'TikTok User'}
                  </h3>
                  {user.is_verified && (
                    <Badge variant="secondary" className="bg-blue-100 text-blue-700">
                      Verified
                    </Badge>
                  )}
                </div>
                {user.profile_deep_link && (
                  <a 
                    className="text-sm text-primary hover:underline flex items-center gap-1 mt-1" 
                    href={user.profile_deep_link} 
                    target="_blank" 
                    rel="noreferrer"
                    data-testid="link-tiktok-profile"
                  >
                    View on TikTok <ExternalLink className="h-3 w-3" />
                  </a>
                )}
                
                {/* Stats Grid */}
                <div className="grid grid-cols-4 gap-4 mt-4">
                  <div className="text-center">
                    <div className="font-bold text-lg" data-testid="text-tiktok-followers">
                      {formatNumber(user.follower_count)}
                    </div>
                    <div className="text-xs text-muted-foreground flex items-center justify-center gap-1">
                      <Users className="h-3 w-3" />
                      Followers
                    </div>
                  </div>
                  <div className="text-center">
                    <div className="font-bold text-lg" data-testid="text-tiktok-following">
                      {formatNumber(user.following_count)}
                    </div>
                    <div className="text-xs text-muted-foreground">Following</div>
                  </div>
                  <div className="text-center">
                    <div className="font-bold text-lg" data-testid="text-tiktok-likes">
                      {formatNumber(user.likes_count)}
                    </div>
                    <div className="text-xs text-muted-foreground flex items-center justify-center gap-1">
                      <Heart className="h-3 w-3" />
                      Likes
                    </div>
                  </div>
                  <div className="text-center">
                    <div className="font-bold text-lg" data-testid="text-tiktok-videos">
                      {formatNumber(user.video_count)}
                    </div>
                    <div className="text-xs text-muted-foreground flex items-center justify-center gap-1">
                      <Video className="h-3 w-3" />
                      Videos
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Videos Section */}
            {videos?.length > 0 && (
              <div className="space-y-4">
                <h4 className="font-semibold">Recent Videos</h4>
                <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
                  {videos.map((v) => (
                    <a 
                      key={v.id} 
                      href={v.share_url || v.embed_link || '#'} 
                      target="_blank" 
                      rel="noreferrer" 
                      className="group relative rounded-lg overflow-hidden border hover:border-primary transition-colors"
                      data-testid={`link-tiktok-video-${v.id}`}
                    >
                      <div className="relative aspect-[9/16] w-full">
                        <img 
                          src={v.cover_image_url} 
                          alt={v.title || v.video_description || 'TikTok Video'} 
                          className="w-full h-full object-cover"
                        />
                        {v.view_count !== undefined && (
                          <div className="absolute top-2 right-2 bg-black/70 text-white px-2 py-1 rounded text-xs flex items-center gap-1">
                            <Eye className="h-3 w-3" />
                            {formatNumber(v.view_count)}
                          </div>
                        )}
                      </div>
                      <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-3">
                        <p className="text-xs text-white line-clamp-2">
                          {v.title || v.video_description || 'Video'}
                        </p>
                        {(v.like_count !== undefined || v.comment_count !== undefined) && (
                          <div className="flex items-center gap-3 mt-1 text-xs text-white/80">
                            {v.like_count !== undefined && (
                              <span className="flex items-center gap-1">
                                <Heart className="h-3 w-3" />
                                {formatNumber(v.like_count)}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    </a>
                  ))}
                </div>
                
                {hasMore && creatorId && (
                  <div className="text-center">
                    <Button 
                      onClick={() => fetchVideos(creatorId, cursor)} 
                      variant="outline" 
                      size="sm"
                      data-testid="button-load-more-videos"
                    >
                      Load More Videos
                    </Button>
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
