import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { 
  BarChart3,
  TrendingUp,
  Eye,
  Heart,
  MessageCircle,
  Share2,
  Filter,
  Grid3X3,
  List,
  Star,
  Calendar,
  Target
} from 'lucide-react';
import { PortfolioGrid } from '@/components/creator/PortfolioGrid';
import { apiRequest } from '@/lib/queryClient';
import { useAuth } from '@/hooks/useAuth';
import CreatorLayout from '@/components/creator/layout';

interface PortfolioStats {
  totalItems: number;
  totalViews: number;
  totalEngagement: number;
  avgEngagementRate: number;
  featuredItems: number;
  sponsoredContent: number;
  topPerformingPlatform: string;
}

interface PortfolioItem {
  id: number;
  title: string;
  description?: string;
  contentUrl: string;
  thumbnailUrl?: string;
  platform: string;
  contentType: string;
  format: string;
  views: number;
  likes: number;
  comments: number;
  shares: number;
  engagementRate: string;
  brandName?: string;
  featured: boolean;
  publishedAt: string;
  contentCategories?: string[];
  hashtags?: string[];
  campaign?: string;
}

export function CreatorPortfolio() {
  const { user } = useAuth();
  const [sortBy, setSortBy] = React.useState('newest');
  const [filterPlatform, setFilterPlatform] = React.useState('all');
  const [filterType, setFilterType] = React.useState('all');
  const [viewMode, setViewMode] = React.useState<'grid' | 'list'>('grid');

  const { data: portfolioData, isLoading, refetch } = useQuery({
    queryKey: [`/api/creators/portfolio?sort=${sortBy}&platform=${filterPlatform}&type=${filterType}`],
    queryFn: () => apiRequest('GET', `/api/creators/portfolio?sort=${sortBy}&platform=${filterPlatform}&type=${filterType}`)
  });

  const { data: statsData } = useQuery({
    queryKey: ['/api/creators/portfolio/stats'],
    queryFn: () => apiRequest('GET', '/api/creators/portfolio/stats')
  });

  const portfolioItems: PortfolioItem[] = portfolioData?.items || [];
  const stats: PortfolioStats = statsData || {
    totalItems: 0,
    totalViews: 0,
    totalEngagement: 0,
    avgEngagementRate: 0,
    featuredItems: 0,
    sponsoredContent: 0,
    topPerformingPlatform: 'N/A'
  };

  const formatNumber = (num: number | undefined | null): string => {
    if (!num || isNaN(num)) return '0';
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
    return num.toString();
  };

  const filteredItems = portfolioItems.filter(item => {
    if (filterPlatform !== 'all' && item.platform !== filterPlatform) return false;
    if (filterType !== 'all' && item.contentType !== filterType) return false;
    return true;
  });

  const sortedItems = [...filteredItems].sort((a, b) => {
    switch (sortBy) {
      case 'newest':
        return new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime();
      case 'oldest':
        return new Date(a.publishedAt).getTime() - new Date(b.publishedAt).getTime();
      case 'most_viewed':
        return b.views - a.views;
      case 'most_engaged':
        return parseFloat(b.engagementRate) - parseFloat(a.engagementRate);
      case 'featured_first':
        return b.featured ? 1 : -1;
      default:
        return 0;
    }
  });

  if (isLoading) {
    return (
      <CreatorLayout title="Portfolio">
        <div className="max-w-7xl mx-auto p-6">
          <div className="animate-pulse space-y-6">
            <div className="h-8 bg-gray-200 rounded w-1/3"></div>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="h-32 bg-gray-200 rounded"></div>
              ))}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="h-64 bg-gray-200 rounded"></div>
              ))}
            </div>
          </div>
        </div>
      </CreatorLayout>
    );
  }

  return (
    <CreatorLayout title="Portfolio">
    <div className="max-w-7xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Portfolio</h1>
          <p className="text-gray-600 mt-1">
            Showcase your best content and track performance
          </p>
        </div>
      </div>

      {/* Portfolio Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Items</p>
                <p className="text-2xl font-bold">{stats.totalItems}</p>
              </div>
              <Grid3X3 className="h-8 w-8 text-gray-400" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Views</p>
                <p className="text-2xl font-bold">{formatNumber(stats.totalViews)}</p>
              </div>
              <Eye className="h-8 w-8 text-gray-400" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Avg. Engagement</p>
                <p className="text-2xl font-bold">{stats.avgEngagementRate.toFixed(1)}%</p>
              </div>
              <TrendingUp className="h-8 w-8 text-gray-400" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Featured Items</p>
                <p className="text-2xl font-bold">{stats.featuredItems}</p>
              </div>
              <Star className="h-8 w-8 text-gray-400" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Portfolio Content */}
      <Tabs defaultValue="portfolio" className="space-y-6">
        <TabsList>
          <TabsTrigger value="portfolio">Portfolio</TabsTrigger>
          <TabsTrigger value="analytics">Analytics</TabsTrigger>
          <TabsTrigger value="performance">Performance</TabsTrigger>
        </TabsList>

        <TabsContent value="portfolio" className="space-y-6">
          {/* Filters and Controls */}
          <Card>
            <CardContent className="p-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2">
                    <Filter className="h-4 w-4 text-gray-500" />
                    <span className="text-sm font-medium">Filters:</span>
                  </div>
                  
                  <Select value={filterPlatform} onValueChange={setFilterPlatform}>
                    <SelectTrigger className="w-32">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Platforms</SelectItem>
                      <SelectItem value="tiktok">TikTok</SelectItem>
                      <SelectItem value="instagram">Instagram</SelectItem>
                      <SelectItem value="youtube">YouTube</SelectItem>
                      <SelectItem value="twitter">Twitter</SelectItem>
                    </SelectContent>
                  </Select>

                  <Select value={filterType} onValueChange={setFilterType}>
                    <SelectTrigger className="w-32">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Types</SelectItem>
                      <SelectItem value="organic">Organic</SelectItem>
                      <SelectItem value="sponsored">Sponsored</SelectItem>
                      <SelectItem value="campaign">Campaign</SelectItem>
                      <SelectItem value="ugc">UGC</SelectItem>
                    </SelectContent>
                  </Select>

                  <Select value={sortBy} onValueChange={setSortBy}>
                    <SelectTrigger className="w-40">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="newest">Newest First</SelectItem>
                      <SelectItem value="oldest">Oldest First</SelectItem>
                      <SelectItem value="most_viewed">Most Viewed</SelectItem>
                      <SelectItem value="most_engaged">Most Engaged</SelectItem>
                      <SelectItem value="featured_first">Featured First</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    variant={viewMode === 'grid' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setViewMode('grid')}
                  >
                    <Grid3X3 className="h-4 w-4" />
                  </Button>
                  <Button
                    variant={viewMode === 'list' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setViewMode('list')}
                  >
                    <List className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Portfolio Grid */}
          <PortfolioGrid
            items={sortedItems}
            isOwner={true}
            onUpdate={refetch}
            showAnalytics={true}
          />
        </TabsContent>

        <TabsContent value="analytics" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Platform Performance */}
            <Card>
              <CardHeader>
                <CardTitle>Platform Performance</CardTitle>
                <CardDescription>
                  Content performance across different platforms
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {['TikTok', 'Instagram', 'YouTube', 'Twitter'].map((platform) => {
                    const platformItems = portfolioItems.filter(item => 
                      item.platform.toLowerCase() === platform.toLowerCase()
                    );
                    const avgEngagement = platformItems.length > 0 
                      ? platformItems.reduce((sum, item) => sum + parseFloat(item.engagementRate), 0) / platformItems.length
                      : 0;
                    
                    return (
                      <div key={platform} className="flex items-center justify-between p-3 border rounded-lg">
                        <div>
                          <p className="font-medium">{platform}</p>
                          <p className="text-sm text-gray-600">{platformItems.length} items</p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold">{avgEngagement.toFixed(1)}%</p>
                          <p className="text-xs text-gray-500">avg engagement</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>

            {/* Content Types */}
            <Card>
              <CardHeader>
                <CardTitle>Content Type Distribution</CardTitle>
                <CardDescription>
                  Breakdown of your content by type
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {['sponsored', 'organic', 'campaign', 'ugc'].map((type) => {
                    const typeItems = portfolioItems.filter(item => item.contentType === type);
                    const percentage = portfolioItems.length > 0 
                      ? (typeItems.length / portfolioItems.length) * 100 
                      : 0;
                    
                    return (
                      <div key={type} className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="capitalize font-medium">{type}</span>
                          <span className="text-sm text-gray-600">
                            {typeItems.length} ({percentage.toFixed(0)}%)
                          </span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2">
                          <div 
                            className="bg-blue-600 h-2 rounded-full" 
                            style={{ width: `${percentage}%` }}
                          ></div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="performance" className="space-y-6">
          {/* Top Performing Content */}
          <Card>
            <CardHeader>
              <CardTitle>Top Performing Content</CardTitle>
              <CardDescription>
                Your highest performing portfolio items
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {sortedItems
                  .sort((a, b) => parseFloat(b.engagementRate) - parseFloat(a.engagementRate))
                  .slice(0, 5)
                  .map((item, index) => (
                    <div key={item.id} className="flex items-center gap-4 p-4 border rounded-lg">
                      <div className="flex-shrink-0 w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                        <span className="text-sm font-bold text-blue-600">#{index + 1}</span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium truncate">{item.title}</p>
                        <div className="flex items-center gap-4 text-sm text-gray-600">
                          <span className="capitalize">{item.platform}</span>
                          <span>•</span>
                          <span>{formatNumber(item.views)} views</span>
                          <span>•</span>
                          <span>{parseFloat(item.engagementRate).toFixed(1)}% engagement</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant="secondary" className="capitalize">
                          {item.contentType}
                        </Badge>
                        {item.featured && (
                          <Star className="h-4 w-4 text-yellow-500 fill-current" />
                        )}
                      </div>
                    </div>
                  ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
    </CreatorLayout>
  );
}