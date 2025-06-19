import React from 'react';
import { useLocation } from 'wouter';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Slider } from '@/components/ui/slider';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { 
  Search, 
  Filter, 
  Users, 
  TrendingUp, 
  DollarSign,
  MapPin,
  Globe,
  CheckCircle,
  Star,
  Eye,
  Heart,
  MessageCircle,
  ChevronRight
} from 'lucide-react';
import { apiRequest } from '@/lib/queryClient';
import { formatNumber } from '@/lib/utils';
import { useQuery } from '@tanstack/react-query';
import { CreatorCard } from '@/components/discovery/CreatorCard';
import { CreatorDetailModal } from '@/components/discovery/CreatorDetailModal';

interface SearchFilters {
  query?: string;
  platforms?: string[];
  contentNiches?: string[];
  experienceLevels?: string[];
  minFollowers?: number;
  maxFollowers?: number;
  minEngagementRate?: number;
  audienceGender?: string;
  audienceAgeRanges?: string[];
  audienceCountries?: string[];
  turnaroundTimes?: string[];
  languages?: string[];
  maxRate?: number;
  regions?: string[];
  remoteCapable?: boolean;
  sortBy: string;
  sortOrder: string;
}

const PLATFORMS = [
  { value: 'tiktok', label: 'TikTok' },
  { value: 'instagram', label: 'Instagram' },
  { value: 'youtube', label: 'YouTube' },
  { value: 'multi_platform', label: 'Multi-Platform' },
];

const CONTENT_NICHES = [
  'Beauty', 'Fashion', 'Lifestyle', 'Tech', 'Gaming',
  'Food', 'Travel', 'Fitness', 'Comedy', 'Education',
  'Finance', 'Parenting', 'Pets', 'Home & DIY', 'Art & Design'
];

const EXPERIENCE_LEVELS = [
  { value: 'micro', label: 'Micro (Under 10K)' },
  { value: 'emerging', label: 'Emerging (10K-100K)' },
  { value: 'established', label: 'Established (100K-1M)' },
  { value: 'top_tier', label: 'Top Tier (1M+)' },
];

const TURNAROUND_TIMES = [
  { value: '24-48h', label: '24-48 hours' },
  { value: '3-5days', label: '3-5 days' },
  { value: '1week', label: '1 week' },
  { value: '2weeks', label: '2 weeks' },
];

export function CreatorDiscovery() {
  const [location, setLocation] = useLocation();
  const urlParams = new URLSearchParams(location.split('?')[1] || '');
  
  const [creators, setCreators] = React.useState<any[]>([]);
  const [isLoading, setIsLoading] = React.useState(false);
  const [totalResults, setTotalResults] = React.useState(0);
  const [selectedCreator, setSelectedCreator] = React.useState<any>(null);
  
  const [filters, setFilters] = React.useState<SearchFilters>({
    query: urlParams.get('q') || '',
    platforms: urlParams.getAll('platform'),
    contentNiches: urlParams.getAll('niche'),
    experienceLevels: urlParams.getAll('level'),
    sortBy: urlParams.get('sortBy') || 'relevance',
    sortOrder: urlParams.get('sortOrder') || 'desc',
  });

  const [tempFilters, setTempFilters] = React.useState(filters);
  const [isFilterOpen, setIsFilterOpen] = React.useState(false);

  React.useEffect(() => {
    searchCreators();
  }, [filters]);

  const searchCreators = async () => {
    setIsLoading(true);
    try {
      const response = await fetch('/api/creators/discovery/search', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({
          ...filters,
          limit: 20,
          offset: 0,
        }),
      });
      
      if (!response.ok) {
        throw new Error('Failed to fetch creators');
      }
      
      const data = await response.json();
      setCreators(data.creators || []);
      setTotalResults(data.total || 0);
    } catch (error) {
      console.error('Failed to search creators:', error);
      setCreators([]);
      setTotalResults(0);
    } finally {
      setIsLoading(false);
    }
  };

  const applyFilters = () => {
    setFilters(tempFilters);
    setIsFilterOpen(false);
    
    // Update URL params
    const params = new URLSearchParams();
    if (tempFilters.query) params.set('q', tempFilters.query);
    tempFilters.platforms?.forEach(p => params.append('platform', p));
    tempFilters.contentNiches?.forEach(n => params.append('niche', n));
    tempFilters.experienceLevels?.forEach(l => params.append('level', l));
    params.set('sortBy', tempFilters.sortBy);
    params.set('sortOrder', tempFilters.sortOrder);
    
    setLocation(`/projects/creator-discovery?${params.toString()}`);
  };

  const resetFilters = () => {
    const defaultFilters: SearchFilters = {
      query: '',
      sortBy: 'relevance',
      sortOrder: 'desc',
    };
    setTempFilters(defaultFilters);
    setFilters(defaultFilters);
    setLocation('/projects/creator-discovery');
  };

  const activeFilterCount = [
    filters.platforms?.length || 0,
    filters.contentNiches?.length || 0,
    filters.experienceLevels?.length || 0,
    filters.minFollowers ? 1 : 0,
    filters.maxRate ? 1 : 0,
  ].reduce((sum, count) => sum + count, 0);

  return (
    <div className="max-w-7xl mx-auto p-6">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Discover Creators</h1>
        <p className="text-gray-600">
          Find the perfect creators for your brand campaigns
        </p>
      </div>

      {/* Search Bar */}
      <div className="flex gap-4 mb-6">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
          <Input
            placeholder="Search by name, niche, or keyword..."
            value={filters.query}
            onChange={(e) => setFilters({ ...filters, query: e.target.value })}
            className="pl-10"
          />
        </div>
        
        <Sheet open={isFilterOpen} onOpenChange={setIsFilterOpen}>
          <SheetTrigger asChild>
            <Button variant="outline">
              <Filter className="h-4 w-4 mr-2" />
              Filters
              {activeFilterCount > 0 && (
                <Badge variant="secondary" className="ml-2">
                  {activeFilterCount}
                </Badge>
              )}
            </Button>
          </SheetTrigger>
          <SheetContent className="w-[400px] overflow-y-auto">
            <SheetHeader>
              <SheetTitle>Filter Creators</SheetTitle>
              <SheetDescription>
                Refine your search to find the perfect match
              </SheetDescription>
            </SheetHeader>
            
            <div className="space-y-6 mt-6">
              {/* Platforms */}
              <div>
                <Label>Platforms</Label>
                <div className="grid grid-cols-2 gap-2 mt-2">
                  {PLATFORMS.map(platform => (
                    <label
                      key={platform.value}
                      className="flex items-center space-x-2 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={tempFilters.platforms?.includes(platform.value) || false}
                        onChange={(e) => {
                          const platforms = tempFilters.platforms || [];
                          if (e.target.checked) {
                            setTempFilters({
                              ...tempFilters,
                              platforms: [...platforms, platform.value],
                            });
                          } else {
                            setTempFilters({
                              ...tempFilters,
                              platforms: platforms.filter(p => p !== platform.value),
                            });
                          }
                        }}
                        className="rounded"
                      />
                      <span className="text-sm">{platform.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Content Niches */}
              <div>
                <Label>Content Niches</Label>
                <div className="grid grid-cols-2 gap-2 mt-2">
                  {CONTENT_NICHES.map(niche => (
                    <label
                      key={niche}
                      className="flex items-center space-x-2 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={tempFilters.contentNiches?.includes(niche) || false}
                        onChange={(e) => {
                          const niches = tempFilters.contentNiches || [];
                          if (e.target.checked) {
                            setTempFilters({
                              ...tempFilters,
                              contentNiches: [...niches, niche],
                            });
                          } else {
                            setTempFilters({
                              ...tempFilters,
                              contentNiches: niches.filter(n => n !== niche),
                            });
                          }
                        }}
                        className="rounded"
                      />
                      <span className="text-sm">{niche}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Experience Level */}
              <div>
                <Label>Experience Level</Label>
                <div className="space-y-2 mt-2">
                  {EXPERIENCE_LEVELS.map(level => (
                    <label
                      key={level.value}
                      className="flex items-center space-x-2 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={tempFilters.experienceLevels?.includes(level.value) || false}
                        onChange={(e) => {
                          const levels = tempFilters.experienceLevels || [];
                          if (e.target.checked) {
                            setTempFilters({
                              ...tempFilters,
                              experienceLevels: [...levels, level.value],
                            });
                          } else {
                            setTempFilters({
                              ...tempFilters,
                              experienceLevels: levels.filter(l => l !== level.value),
                            });
                          }
                        }}
                        className="rounded"
                      />
                      <span className="text-sm">{level.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Follower Range */}
              <div>
                <Label>Follower Range</Label>
                <div className="grid grid-cols-2 gap-3 mt-2">
                  <div>
                    <Input
                      type="number"
                      placeholder="Min"
                      value={tempFilters.minFollowers || ''}
                      onChange={(e) => setTempFilters({
                        ...tempFilters,
                        minFollowers: e.target.value ? parseInt(e.target.value) : undefined,
                      })}
                    />
                  </div>
                  <div>
                    <Input
                      type="number"
                      placeholder="Max"
                      value={tempFilters.maxFollowers || ''}
                      onChange={(e) => setTempFilters({
                        ...tempFilters,
                        maxFollowers: e.target.value ? parseInt(e.target.value) : undefined,
                      })}
                    />
                  </div>
                </div>
              </div>

              {/* Engagement Rate */}
              <div>
                <Label>Minimum Engagement Rate</Label>
                <div className="flex items-center space-x-3 mt-2">
                  <Slider
                    value={[tempFilters.minEngagementRate || 0]}
                    onValueChange={([value]) => setTempFilters({
                      ...tempFilters,
                      minEngagementRate: value,
                    })}
                    max={10}
                    step={0.5}
                    className="flex-1"
                  />
                  <span className="text-sm font-medium w-12">
                    {tempFilters.minEngagementRate || 0}%
                  </span>
                </div>
              </div>

              {/* Budget */}
              <div>
                <Label htmlFor="maxRate">Maximum Rate ($)</Label>
                <Input
                  id="maxRate"
                  type="number"
                  placeholder="Enter max budget per post"
                  value={tempFilters.maxRate || ''}
                  onChange={(e) => setTempFilters({
                    ...tempFilters,
                    maxRate: e.target.value ? parseInt(e.target.value) : undefined,
                  })}
                />
              </div>

              {/* Remote Capable */}
              <div>
                <label className="flex items-center space-x-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={tempFilters.remoteCapable || false}
                    onChange={(e) => setTempFilters({
                      ...tempFilters,
                      remoteCapable: e.target.checked,
                    })}
                    className="rounded"
                  />
                  <span className="text-sm">Remote content creation capable</span>
                </label>
              </div>

              {/* Actions */}
              <div className="flex gap-3 pt-6">
                <Button onClick={applyFilters} className="flex-1">
                  Apply Filters
                </Button>
                <Button onClick={resetFilters} variant="outline">
                  Reset
                </Button>
              </div>
            </div>
          </SheetContent>
        </Sheet>
      </div>

      {/* Sort Options */}
      <div className="flex items-center justify-between mb-6">
        <p className="text-sm text-gray-600">
          {totalResults} creators found
        </p>
        
        <div className="flex items-center space-x-3">
          <Label htmlFor="sortBy" className="text-sm">Sort by:</Label>
          <Select
            value={filters.sortBy}
            onValueChange={(value) => setFilters({ ...filters, sortBy: value })}
          >
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="relevance">Relevance</SelectItem>
              <SelectItem value="followers">Followers</SelectItem>
              <SelectItem value="engagement">Engagement Rate</SelectItem>
              <SelectItem value="recent">Recently Active</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Results */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="animate-pulse">
              <div className="bg-gray-200 rounded-lg aspect-square mb-4"></div>
              <div className="space-y-2">
                <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                <div className="h-3 bg-gray-200 rounded w-1/2"></div>
              </div>
            </div>
          ))}
        </div>
      ) : creators.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {creators.map((creator) => (
            <CreatorCard
              key={creator.id}
              creator={creator}
              onClick={() => setSelectedCreator(creator)}
            />
          ))}
        </div>
      ) : (
        <Card className="py-12">
          <CardContent className="text-center">
            <Users className="h-12 w-12 mx-auto mb-4 text-gray-400" />
            <h3 className="text-lg font-medium mb-2">No creators found</h3>
            <p className="text-gray-600 mb-4">
              Try adjusting your search criteria or browse all creators
            </p>
            <Button onClick={resetFilters} variant="outline">
              Clear Filters
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Creator Detail Modal */}
      {selectedCreator && (
        <CreatorDetailModal
          creator={selectedCreator}
          isOpen={!!selectedCreator}
          onClose={() => setSelectedCreator(null)}
        />
      )}
    </div>
  );
}

export default CreatorDiscovery;