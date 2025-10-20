import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { apiRequest, queryClient } from '@/lib/queryClient';
import {
  Video,
  CheckCircle2,
  Circle,
  Play,
  Eye,
  Heart,
  MessageCircle,
  Share2,
  Loader2,
  RefreshCw,
  Plus,
  Tag,
  X
} from 'lucide-react';
import { SiTiktok, SiYoutube, SiVimeo } from 'react-icons/si';
import AddPortfolioItemModal from './AddPortfolioItemModal';
import { useAuth } from '@/hooks/useAuth';
import { CONTENT_NICHES } from '@/types/questionnaire';

interface SyncedContent {
  id: number;
  platform: 'tiktok' | 'youtube' | 'vimeo' | 'instagram' | 'snapchat';
  platformContentId: string;
  title: string;
  description?: string;
  contentType: string;
  contentUrl: string;
  thumbnailUrl?: string;
  coverImageUrl?: string;
  views: number;
  likes: number;
  comments: number;
  shares: number;
  duration?: number;
  publishedAt?: string;
  isCurated: boolean;
}

export default function PlatformContentSelector() {
  const { toast } = useToast();
  const { user } = useAuth();
  const [selectedPlatform, setSelectedPlatform] = useState<string>('all');
  const [selectedItems, setSelectedItems] = useState<Set<number>>(new Set());
  const [selectedNiches, setSelectedNiches] = useState<string[]>([]);
  const [isAddVimeoModalOpen, setIsAddVimeoModalOpen] = useState(false);

  // Fetch creator profile for modal
  const { data: creatorProfile } = useQuery({
    queryKey: ['/api/creator/profile/current'],
    enabled: !!user && user.role === 'creator',
  });

  // Fetch synced content
  const { data: syncedContent = [], isLoading, refetch } = useQuery<SyncedContent[]>({
    queryKey: ['/api/portfolio/synced-content', selectedPlatform],
    queryFn: () => {
      const url = selectedPlatform === 'all' 
        ? '/api/portfolio/synced-content'
        : `/api/portfolio/synced-content?platform=${selectedPlatform}`;
      return apiRequest('GET', url);
    }
  });

  // Sync TikTok mutation
  const syncTikTokMutation = useMutation({
    mutationFn: () => apiRequest('POST', '/api/portfolio/sync/tiktok'),
    onSuccess: () => {
      toast({ title: 'Success', description: 'TikTok content synced' });
      queryClient.invalidateQueries({ queryKey: ['/api/portfolio/synced-content'] });
    },
    onError: () => {
      toast({ title: 'Error', description: 'Failed to sync TikTok content', variant: 'destructive' });
    }
  });

  // Sync YouTube mutation
  const syncYouTubeMutation = useMutation({
    mutationFn: () => apiRequest('POST', '/api/youtube/oauth/sync?maxResults=50'),
    onSuccess: (data: any) => {
      const count = data?.syncedCount || 0;
      toast({ 
        title: 'Success', 
        description: `Synced ${count} YouTube videos to your portfolio` 
      });
      queryClient.invalidateQueries({ queryKey: ['/api/portfolio/synced-content'] });
    },
    onError: (error: any) => {
      const message = error?.message || 'Failed to sync YouTube content';
      toast({ 
        title: 'Error', 
        description: message, 
        variant: 'destructive' 
      });
    }
  });

  // Select/deselect content mutation
  const selectMutation = useMutation({
    mutationFn: ({ syncedContentIds, contentTags }: { syncedContentIds: number[], contentTags?: string[] }) => 
      apiRequest('POST', '/api/portfolio/select', { syncedContentIds, contentTags }),
    onSuccess: () => {
      toast({ title: 'Success', description: 'Content added to portfolio' });
      queryClient.invalidateQueries({ queryKey: ['/api/portfolio/synced-content'] });
      queryClient.invalidateQueries({ queryKey: ['/api/creators'] });
      setSelectedItems(new Set());
      setSelectedNiches([]);
    },
    onError: () => {
      toast({ title: 'Error', description: 'Failed to add content', variant: 'destructive' });
    }
  });

  const deselectMutation = useMutation({
    mutationFn: (syncedContentIds: number[]) => 
      apiRequest('POST', '/api/portfolio/deselect', { syncedContentIds }),
    onSuccess: () => {
      toast({ title: 'Success', description: 'Content removed from portfolio' });
      queryClient.invalidateQueries({ queryKey: ['/api/portfolio/synced-content'] });
      queryClient.invalidateQueries({ queryKey: ['/api/creators'] });
      setSelectedItems(new Set());
    },
    onError: () => {
      toast({ title: 'Error', description: 'Failed to remove content', variant: 'destructive' });
    }
  });

  const handleToggleItem = (itemId: number) => {
    setSelectedItems(prev => {
      const newSet = new Set(prev);
      if (newSet.has(itemId)) {
        newSet.delete(itemId);
      } else {
        newSet.add(itemId);
      }
      return newSet;
    });
  };

  const handleSelectAll = () => {
    if (selectedItems.size === syncedContent.length) {
      setSelectedItems(new Set());
    } else {
      setSelectedItems(new Set(syncedContent.map(item => item.id)));
    }
  };

  const handleAddToPortfolio = () => {
    const itemsToAdd = syncedContent.filter(item => 
      selectedItems.has(item.id) && !item.isCurated
    );
    if (itemsToAdd.length > 0) {
      selectMutation.mutate({ 
        syncedContentIds: itemsToAdd.map(item => item.id),
        contentTags: selectedNiches.length > 0 ? selectedNiches : undefined
      });
    }
  };

  const handleAddNiche = (niche: string) => {
    if (!selectedNiches.includes(niche)) {
      setSelectedNiches([...selectedNiches, niche]);
    }
  };

  const handleRemoveNiche = (niche: string) => {
    setSelectedNiches(selectedNiches.filter(n => n !== niche));
  };

  const handleRemoveFromPortfolio = () => {
    const itemsToRemove = syncedContent.filter(item => 
      selectedItems.has(item.id) && item.isCurated
    );
    if (itemsToRemove.length > 0) {
      deselectMutation.mutate(itemsToRemove.map(item => item.id));
    }
  };

  const formatNumber = (num: number): string => {
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
    return num.toString();
  };

  const formatDuration = (seconds?: number): string => {
    if (!seconds) return '0:00';
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const getPlatformIcon = (platform: string) => {
    switch (platform.toLowerCase()) {
      case 'tiktok': return <SiTiktok className="h-4 w-4" />;
      case 'youtube': return <SiYoutube className="h-4 w-4" />;
      case 'vimeo': return <SiVimeo className="h-4 w-4" />;
      default: return <Video className="h-4 w-4" />;
    }
  };

  const getPlatformColor = (platform: string) => {
    const colors: Record<string, string> = {
      'tiktok': 'bg-black text-white',
      'youtube': 'bg-red-600 text-white',
      'vimeo': 'bg-blue-500 text-white',
    };
    return colors[platform.toLowerCase()] || 'bg-gray-600 text-white';
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-12">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header with actions */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold">Platform Content</h3>
          <p className="text-sm text-muted-foreground">
            Select content from your integrations to add to your portfolio
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => syncTikTokMutation.mutate()}
            disabled={syncTikTokMutation.isPending}
            data-testid="button-sync-tiktok"
          >
            {syncTikTokMutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin mr-2" />
            ) : (
              <RefreshCw className="h-4 w-4 mr-2" />
            )}
            Sync TikTok
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => syncYouTubeMutation.mutate()}
            disabled={syncYouTubeMutation.isPending}
            data-testid="button-sync-youtube"
          >
            {syncYouTubeMutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin mr-2" />
            ) : (
              <RefreshCw className="h-4 w-4 mr-2" />
            )}
            Sync YouTube
          </Button>
        </div>
      </div>

      {/* Platform filter tabs */}
      <Tabs value={selectedPlatform} onValueChange={setSelectedPlatform}>
        <TabsList>
          <TabsTrigger value="all" data-testid="tab-all">All Platforms</TabsTrigger>
          <TabsTrigger value="tiktok" data-testid="tab-tiktok">
            <SiTiktok className="h-4 w-4 mr-2" />
            TikTok
          </TabsTrigger>
          <TabsTrigger value="youtube" data-testid="tab-youtube">
            <SiYoutube className="h-4 w-4 mr-2" />
            YouTube
          </TabsTrigger>
          <TabsTrigger value="vimeo" data-testid="tab-vimeo">
            <SiVimeo className="h-4 w-4 mr-2" />
            Vimeo
          </TabsTrigger>
        </TabsList>

        <TabsContent value={selectedPlatform} className="space-y-4">
          {/* Bulk actions */}
          {syncedContent.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between p-4 bg-muted rounded-lg">
                <div className="flex items-center gap-4">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleSelectAll}
                    data-testid="button-select-all"
                  >
                    {selectedItems.size === syncedContent.length ? 'Deselect All' : 'Select All'}
                  </Button>
                  <span className="text-sm text-muted-foreground">
                    {selectedItems.size} selected
                  </span>
                </div>
                {selectedItems.size > 0 && (
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      onClick={handleAddToPortfolio}
                      disabled={selectMutation.isPending}
                      data-testid="button-add-selected"
                    >
                      {selectMutation.isPending ? (
                        <Loader2 className="h-4 w-4 animate-spin mr-2" />
                      ) : (
                        <CheckCircle2 className="h-4 w-4 mr-2" />
                      )}
                      Add to Portfolio
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleRemoveFromPortfolio}
                      disabled={deselectMutation.isPending}
                      data-testid="button-remove-selected"
                    >
                      {deselectMutation.isPending ? (
                        <Loader2 className="h-4 w-4 animate-spin mr-2" />
                      ) : (
                        <Circle className="h-4 w-4 mr-2" />
                      )}
                      Remove from Portfolio
                    </Button>
                  </div>
                )}
              </div>
              
              {/* Niche Tagging */}
              {selectedItems.size > 0 && (
                <div className="p-4 bg-muted/50 rounded-lg border-2 border-dashed border-muted-foreground/20">
                  <div className="flex flex-col gap-3">
                    <div className="flex items-center gap-2">
                      <Tag className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm font-medium">Tag Content Niches (Optional)</span>
                      <span className="text-xs text-muted-foreground">
                        Help clients find your content by category
                      </span>
                    </div>
                    
                    <div className="flex flex-wrap items-center gap-2">
                      {/* Niche selector */}
                      <Select onValueChange={handleAddNiche}>
                        <SelectTrigger className="w-48" data-testid="select-niche">
                          <SelectValue placeholder="Add a niche..." />
                        </SelectTrigger>
                        <SelectContent>
                          {CONTENT_NICHES.filter(n => !selectedNiches.includes(n)).map(niche => (
                            <SelectItem key={niche} value={niche}>
                              {niche}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      
                      {/* Selected niches as badges */}
                      {selectedNiches.map(niche => (
                        <Badge 
                          key={niche} 
                          variant="secondary" 
                          className="gap-1"
                          data-testid={`badge-niche-${niche}`}
                        >
                          {niche}
                          <button
                            onClick={() => handleRemoveNiche(niche)}
                            className="ml-1 hover:bg-muted-foreground/20 rounded-full p-0.5"
                            data-testid={`button-remove-niche-${niche}`}
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </Badge>
                      ))}
                      
                      {selectedNiches.length === 0 && (
                        <span className="text-xs text-muted-foreground italic">
                          No niches selected - content will be untagged
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Content grid */}
          {syncedContent.length === 0 ? (
            <div className="text-center py-12">
              <Video className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="font-semibold mb-2">No content found</h3>
              <p className="text-sm text-muted-foreground mb-4">
                {selectedPlatform === 'vimeo' 
                  ? 'Add Vimeo videos manually by clicking the button below'
                  : 'Connect a platform or sync your content to get started'
                }
              </p>
              {selectedPlatform === 'vimeo' && (
                <Button 
                  onClick={() => setIsAddVimeoModalOpen(true)}
                  data-testid="button-add-vimeo"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add Vimeo Video
                </Button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {syncedContent.map((item) => (
                <Card
                  key={item.id}
                  className={`group cursor-pointer transition-all ${
                    selectedItems.has(item.id) ? 'ring-2 ring-primary' : ''
                  }`}
                  onClick={() => handleToggleItem(item.id)}
                  data-testid={`content-card-${item.id}`}
                >
                  <CardContent className="p-0">
                    {/* Thumbnail with checkbox overlay */}
                    <div className="relative">
                      {item.thumbnailUrl || item.coverImageUrl ? (
                        <img
                          src={item.thumbnailUrl || item.coverImageUrl}
                          alt={item.title}
                          className="w-full h-48 object-cover rounded-t-lg"
                        />
                      ) : (
                        <div className="w-full h-48 bg-muted flex items-center justify-center rounded-t-lg">
                          <Video className="h-12 w-12 text-muted-foreground" />
                        </div>
                      )}
                      
                      {/* Checkbox - ALWAYS VISIBLE */}
                      <div 
                        className="absolute top-3 left-3 bg-white dark:bg-gray-800 rounded p-2 shadow-lg border-2 border-gray-300 hover:border-primary transition-all cursor-pointer z-10"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleToggleItem(item.id);
                        }}
                      >
                        <Checkbox
                          checked={selectedItems.has(item.id)}
                          onCheckedChange={() => handleToggleItem(item.id)}
                          data-testid={`checkbox-${item.id}`}
                          className="h-6 w-6"
                        />
                      </div>

                      {/* Curated badge */}
                      {item.isCurated && (
                        <div className="absolute top-2 right-2">
                          <Badge className="bg-green-600 text-white">
                            <CheckCircle2 className="h-3 w-3 mr-1" />
                            In Portfolio
                          </Badge>
                        </div>
                      )}

                      {/* Platform badge */}
                      <div className="absolute bottom-2 left-2">
                        <Badge className={getPlatformColor(item.platform)}>
                          <span className="flex items-center gap-1">
                            {getPlatformIcon(item.platform)}
                            {item.platform}
                          </span>
                        </Badge>
                      </div>

                      {/* Duration */}
                      {item.duration && (
                        <div className="absolute bottom-2 right-2">
                          <Badge variant="secondary">
                            <Play className="h-3 w-3 mr-1" />
                            {formatDuration(item.duration)}
                          </Badge>
                        </div>
                      )}
                    </div>

                    {/* Content info */}
                    <div className="p-4">
                      <h4 className="font-semibold line-clamp-2 mb-2" data-testid={`text-title-${item.id}`}>
                        {item.title}
                      </h4>
                      
                      {/* Stats */}
                      <div className="flex items-center gap-4 text-sm text-muted-foreground">
                        <div className="flex items-center gap-1">
                          <Eye className="h-3 w-3" />
                          {formatNumber(item.views)}
                        </div>
                        <div className="flex items-center gap-1">
                          <Heart className="h-3 w-3" />
                          {formatNumber(item.likes)}
                        </div>
                        <div className="flex items-center gap-1">
                          <MessageCircle className="h-3 w-3" />
                          {formatNumber(item.comments)}
                        </div>
                        {item.shares > 0 && (
                          <div className="flex items-center gap-1">
                            <Share2 className="h-3 w-3" />
                            {formatNumber(item.shares)}
                          </div>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Vimeo Add Modal */}
      {creatorProfile?.id && (
        <AddPortfolioItemModal
          isOpen={isAddVimeoModalOpen}
          onClose={() => setIsAddVimeoModalOpen(false)}
          talentId={creatorProfile.id}
          talentType="creator"
          onSuccess={() => {
            setIsAddVimeoModalOpen(false);
            queryClient.invalidateQueries({ queryKey: ['/api/portfolio/synced-content'] });
            queryClient.invalidateQueries({ queryKey: ['/api/creators'] });
          }}
        />
      )}
    </div>
  );
}
