import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useLocation } from 'wouter';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuth } from '@/lib/auth';
import { useToast } from '@/hooks/use-toast';
import CreatorLayout from '@/components/creator/layout';
import AddPortfolioItemModal from '@/components/portfolio/AddPortfolioItemModal';
import { Plus, Video, Eye, Edit2, Trash2, TrendingUp } from 'lucide-react';
import { apiRequest } from '@/lib/queryClient';

interface CreatorProfile {
  id: number;
  userId: number;
  displayName?: string;
  bio?: string;
  contentNiches?: string[];
}

interface PortfolioItem {
  id: number;
  creatorId: number;
  title: string;
  description?: string;
  contentType: string;
  platform: string;
  platformId?: string;
  platformUrl?: string;
  thumbnailUrl?: string;
  views?: number;
  likes?: number;
  comments?: number;
  shares?: number;
  engagementRate?: string;
  publishedAt: string;
  featured: boolean;
  sponsored?: boolean;
  brandPartner?: string;
}

const platformDisplayNames: Record<string, string> = {
  'instagram': 'Instagram',
  'tiktok': 'TikTok',
  'youtube': 'YouTube',
  'twitter': 'Twitter/X',
  'facebook': 'Facebook',
  'linkedin': 'LinkedIn',
  'other': 'Other'
};

const contentTypeDisplayNames: Record<string, string> = {
  'video': 'Video',
  'image': 'Image',
  'carousel': 'Carousel',
  'reel': 'Reel',
  'story': 'Story',
  'post': 'Post',
  'article': 'Article',
  'other': 'Other'
};

export default function CreatorPortfolio() {
  const { user } = useAuth();
  const [, navigate] = useLocation();
  const [selectedPlatform, setSelectedPlatform] = useState<string>('all');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const { toast } = useToast();

  // Get creator profile
  const { data: creatorData, isLoading: profileLoading } = useQuery({
    queryKey: [`/api/creators/user/${user?.id}`],
    enabled: !!user?.id && user.role === 'creator',
  });

  const creatorProfile = creatorData?.profile;

  // Get portfolio items
  const { data: portfolioResponse, isLoading: portfolioLoading, refetch } = useQuery({
    queryKey: [`/api/creators/${creatorProfile?.id}/portfolio`],
    enabled: !!creatorProfile?.id,
  });

  // Extract portfolio items from response - handle multiple response formats
  const portfolioItems: PortfolioItem[] = Array.isArray(portfolioResponse) ? portfolioResponse : 
                                          Array.isArray(portfolioResponse?.portfolioItems) ? portfolioResponse.portfolioItems : 
                                          Array.isArray(portfolioResponse?.items) ? portfolioResponse.items : 
                                          [];

  if (profileLoading || portfolioLoading) {
    return (
      <CreatorLayout title="Portfolio">
        <div className="space-y-6">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-300 rounded w-1/3 mb-4"></div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="h-64 bg-gray-300 rounded"></div>
              ))}
            </div>
          </div>
        </div>
      </CreatorLayout>
    );
  }

  if (!user || user.role !== 'creator') {
    return (
      <CreatorLayout title="Portfolio">
        <div className="text-center py-16">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Access Denied</h1>
          <p className="text-gray-600 mb-6">You need to be logged in as a creator to view this page.</p>
          <Button onClick={() => navigate('/login')}>
            Login
          </Button>
        </div>
      </CreatorLayout>
    );
  }

  if (!creatorProfile) {
    return (
      <CreatorLayout title="Portfolio">
        <div className="text-center py-16">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Profile Not Found</h1>
          <p className="text-gray-600 mb-6">Please complete your creator profile to view your portfolio.</p>
          <Button onClick={() => navigate('/creator/profile/edit')}>
            Complete Profile
          </Button>
        </div>
      </CreatorLayout>
    );
  }

  // Group portfolio items by platform
  const portfolioByPlatform = portfolioItems.reduce((acc, item) => {
    const platform = item.platform || 'other';
    if (!acc[platform]) {
      acc[platform] = [];
    }
    acc[platform].push(item);
    return acc;
  }, {} as Record<string, PortfolioItem[]>);

  // Get all platforms that have items
  const platformsWithItems = Object.keys(portfolioByPlatform).filter(
    platform => portfolioByPlatform[platform].length > 0
  );

  // Add 'all' as first option if there are multiple platforms
  const allPlatforms = platformsWithItems.length > 1 ? ['all', ...platformsWithItems] : platformsWithItems;

  // Filter portfolio items based on selected platform
  const filteredPortfolioItems = selectedPlatform === 'all' 
    ? portfolioItems 
    : portfolioItems.filter(item => item.platform === selectedPlatform);

  const handleDeleteItem = async (itemId: number) => {
    try {
      await apiRequest(`/api/creators/${creatorProfile.id}/portfolio/${itemId}`, {
        method: 'DELETE',
      });
      toast({
        title: 'Success',
        description: 'Portfolio item deleted successfully',
      });
      refetch();
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to delete portfolio item',
        variant: 'destructive',
      });
    }
  };

  const formatNumber = (num?: number): string => {
    if (!num) return '0';
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
    return num.toString();
  };

  return (
    <CreatorLayout title="Portfolio">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">My Portfolio</h1>
            <p className="text-muted-foreground mt-2">
              Showcase your best content and track performance
            </p>
          </div>
          <div className="flex items-center gap-4">
            <Link href={`/talent/creators/${creatorProfile.id}`}>
              <Button variant="outline">
                <Eye className="h-4 w-4 mr-2" />
                View Public Portfolio
              </Button>
            </Link>
            <Badge variant="outline" className="text-sm">
              {selectedPlatform === 'all' ? portfolioItems.length : filteredPortfolioItems.length} Item{(selectedPlatform === 'all' ? portfolioItems.length : filteredPortfolioItems.length) !== 1 ? 's' : ''}
            </Badge>
            <Button onClick={() => setIsAddModalOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Add Content
            </Button>
          </div>
        </div>

        {/* Platform Tabs */}
        {allPlatforms.length > 1 && (
          <Tabs value={selectedPlatform} onValueChange={setSelectedPlatform}>
            <TabsList>
              {allPlatforms.map((platform) => (
                <TabsTrigger key={platform} value={platform}>
                  {platformDisplayNames[platform] || platform}
                  {platform !== 'all' && (
                    <Badge variant="secondary" className="ml-2">
                      {portfolioByPlatform[platform].length}
                    </Badge>
                  )}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        )}

        {/* Portfolio Grid */}
        {filteredPortfolioItems.length === 0 ? (
          <Card>
            <CardContent className="py-16 text-center">
              <Video className="h-12 w-12 mx-auto mb-4 text-gray-400" />
              <h3 className="text-lg font-semibold mb-2">No portfolio items yet</h3>
              <p className="text-gray-600 mb-4">
                Start showcasing your content by adding your best work.
              </p>
              <Button onClick={() => setIsAddModalOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Add Your First Content
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredPortfolioItems.map((item) => (
              <Card key={item.id} className="overflow-hidden group hover:shadow-lg transition-shadow">
                <div className="relative aspect-video">
                  {item.thumbnailUrl ? (
                    <img
                      src={item.thumbnailUrl}
                      alt={item.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full bg-gray-200 flex items-center justify-center">
                      <Video className="h-12 w-12 text-gray-400" />
                    </div>
                  )}
                  {item.featured && (
                    <Badge className="absolute top-2 left-2">Featured</Badge>
                  )}
                  {item.sponsored && (
                    <Badge variant="secondary" className="absolute top-2 right-2">Sponsored</Badge>
                  )}
                  <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-50 transition-opacity flex items-center justify-center opacity-0 group-hover:opacity-100">
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => navigate(`/creator/portfolio/edit/${item.id}`)}
                      >
                        <Edit2 className="h-4 w-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => handleDeleteItem(item.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>
                <CardHeader>
                  <CardTitle className="text-lg line-clamp-1">{item.title}</CardTitle>
                  <CardDescription className="flex items-center justify-between">
                    <span>{platformDisplayNames[item.platform] || item.platform}</span>
                    {item.engagementRate && (
                      <span className="flex items-center text-green-600">
                        <TrendingUp className="h-3 w-3 mr-1" />
                        {item.engagementRate}% ER
                      </span>
                    )}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex justify-between text-sm text-gray-600">
                    <span>{formatNumber(item.views)} views</span>
                    <span>{formatNumber(item.likes)} likes</span>
                    <span>{formatNumber(item.comments)} comments</span>
                  </div>
                  {item.brandPartner && (
                    <p className="text-sm text-gray-600 mt-2">Partner: {item.brandPartner}</p>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Add Portfolio Item Modal */}
        {creatorProfile && (
          <AddPortfolioItemModal
            isOpen={isAddModalOpen}
            onClose={() => setIsAddModalOpen(false)}
            talentId={creatorProfile.id}
            talentType="creator"
            onSuccess={() => {
              refetch();
              setIsAddModalOpen(false);
            }}
          />
        )}
      </div>
    </CreatorLayout>
  );
}