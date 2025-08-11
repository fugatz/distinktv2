import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import { TikTokIntegration } from './tiktok-integration';
import { 
  MapPin, 
  Globe, 
  Users, 
  Star, 
  Clock,
  DollarSign,
  CheckCircle,
  ExternalLink,
  Mail,
  Phone
} from 'lucide-react';

interface CreatorProfile {
  id: number;
  userId: number;
  displayName: string;
  bio?: string;
  shortBio?: string;
  location?: string;
  website?: string;
  availableForWork: boolean;
  experienceLevel: 'micro' | 'emerging' | 'established' | 'top_tier';
  creatorType: 'content_creator' | 'influencer' | 'hybrid';
  primaryPlatform: 'tiktok' | 'youtube' | 'instagram' | 'multi_platform';
  contentNiche: string[];
  secondaryNiches: string[];
  totalFollowers: number;
  avgEngagementRate: string;
  turnaroundTime: '24-48h' | '3-5days' | '1week' | '2weeks';
  responseTime: 'instant' | 'same_day' | '24h' | '48h';
  baseContentRate?: number;
  minProjectBudget?: number;
  languages: string[];
  hasMediaKit: boolean;
  mediaKitUrl?: string;
  hasRateCard: boolean;
  rateCardUrl?: string;
  commercialExperience: boolean;
  completedBrandDeals: number;
  profileCompleteness: number;
  createdAt: string;
  updatedAt: string;
}

interface User {
  id: number;
  name: string;
  email: string;
  profileImageUrl?: string;
}

interface CreatorProfileDisplayProps {
  creatorId: number;
  showEditControls?: boolean;
  onEdit?: () => void;
}

export function CreatorProfileDisplay({ creatorId, showEditControls = false, onEdit }: CreatorProfileDisplayProps) {
  const [creator, setCreator] = useState<CreatorProfile | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tikTokConnected, setTikTokConnected] = useState(false);

  useEffect(() => {
    fetchCreatorProfile();
  }, [creatorId]);

  const fetchCreatorProfile = async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/creators/${creatorId}`);
      const data = await response.json();

      if (response.ok) {
        setCreator(data.creator);
        setUser(data.user);
      } else {
        setError(data.error || 'Failed to fetch creator profile');
      }
    } catch (err) {
      setError('Network error fetching creator profile');
    } finally {
      setLoading(false);
    }
  };

  const formatRate = (rate: number) => {
    if (rate >= 100000) {
      return `$${(rate / 100000).toFixed(0)}K`;
    } else if (rate >= 1000) {
      return `$${(rate / 100).toFixed(0)}`;
    }
    return `$${(rate / 100).toFixed(2)}`;
  };

  const formatFollowers = (count: number) => {
    if (count >= 1000000) {
      return `${(count / 1000000).toFixed(1)}M`;
    } else if (count >= 1000) {
      return `${(count / 1000).toFixed(1)}K`;
    }
    return count.toString();
  };

  const getExperienceLevelBadge = (level: string) => {
    const variants = {
      micro: 'secondary',
      emerging: 'outline',
      established: 'default',
      top_tier: 'destructive'
    } as const;
    
    const labels = {
      micro: 'Micro Influencer',
      emerging: 'Emerging Creator',
      established: 'Established Creator',
      top_tier: 'Top Tier Creator'
    };

    return (
      <Badge variant={variants[level as keyof typeof variants]}>
        {labels[level as keyof typeof labels]}
      </Badge>
    );
  };

  const getPlatformBadge = (platform: string) => {
    const colors = {
      tiktok: 'bg-black text-white',
      youtube: 'bg-red-500 text-white',
      instagram: 'bg-gradient-to-r from-purple-500 to-pink-500 text-white',
      multi_platform: 'bg-blue-500 text-white'
    };

    return (
      <Badge className={colors[platform as keyof typeof colors] || 'bg-gray-500 text-white'}>
        {platform.replace('_', ' ').toUpperCase()}
      </Badge>
    );
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Card>
          <CardContent className="p-6">
            <div className="animate-pulse space-y-4">
              <div className="flex items-center space-x-4">
                <div className="w-20 h-20 bg-gray-200 rounded-full"></div>
                <div className="space-y-2">
                  <div className="h-4 bg-gray-200 rounded w-48"></div>
                  <div className="h-3 bg-gray-200 rounded w-32"></div>
                </div>
              </div>
              <div className="space-y-2">
                <div className="h-3 bg-gray-200 rounded"></div>
                <div className="h-3 bg-gray-200 rounded w-3/4"></div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (error || !creator || !user) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="text-center text-red-500">
            {error || 'Creator profile not found'}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Card */}
      <Card>
        <CardHeader>
          <div className="flex items-start justify-between">
            <div className="flex items-center space-x-4">
              <Avatar className="h-20 w-20">
                <AvatarImage src={user.profileImageUrl} />
                <AvatarFallback>
                  {creator.displayName.substring(0, 2).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <h1 className="text-2xl font-bold">{creator.displayName}</h1>
                  {creator.availableForWork && (
                    <Badge variant="outline" className="text-green-600 border-green-600">
                      <CheckCircle className="h-3 w-3 mr-1" />
                      Available
                    </Badge>
                  )}
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  {getExperienceLevelBadge(creator.experienceLevel)}
                  {getPlatformBadge(creator.primaryPlatform)}
                  <Badge variant="secondary">{creator.creatorType.replace('_', ' ')}</Badge>
                </div>
                {creator.location && (
                  <div className="flex items-center gap-1 text-sm text-gray-600">
                    <MapPin className="h-4 w-4" />
                    {creator.location}
                  </div>
                )}
              </div>
            </div>
            {showEditControls && onEdit && (
              <Button onClick={onEdit} variant="outline">
                Edit Profile
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {creator.bio && (
            <p className="text-gray-700">{creator.bio}</p>
          )}
          
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center space-y-1">
              <div className="text-2xl font-bold">{formatFollowers(creator.totalFollowers)}</div>
              <div className="text-sm text-gray-500 flex items-center justify-center gap-1">
                <Users className="h-4 w-4" />
                Total Followers
              </div>
            </div>
            <div className="text-center space-y-1">
              <div className="text-2xl font-bold">{parseFloat(creator.avgEngagementRate).toFixed(1)}%</div>
              <div className="text-sm text-gray-500 flex items-center justify-center gap-1">
                <Star className="h-4 w-4" />
                Engagement
              </div>
            </div>
            <div className="text-center space-y-1">
              <div className="text-2xl font-bold">{creator.completedBrandDeals}</div>
              <div className="text-sm text-gray-500">Brand Deals</div>
            </div>
            <div className="text-center space-y-1">
              <div className="text-2xl font-bold">{creator.turnaroundTime}</div>
              <div className="text-sm text-gray-500 flex items-center justify-center gap-1">
                <Clock className="h-4 w-4" />
                Turnaround
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-4 pt-2">
            {creator.website && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => window.open(creator.website, '_blank')}
              >
                <Globe className="h-4 w-4 mr-2" />
                Website
              </Button>
            )}
            {creator.hasMediaKit && creator.mediaKitUrl && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => window.open(creator.mediaKitUrl, '_blank')}
              >
                <ExternalLink className="h-4 w-4 mr-2" />
                Media Kit
              </Button>
            )}
            {creator.hasRateCard && creator.rateCardUrl && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => window.open(creator.rateCardUrl, '_blank')}
              >
                <DollarSign className="h-4 w-4 mr-2" />
                Rate Card
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Content & Pricing Card */}
      <Card>
        <CardHeader>
          <CardTitle>Content & Pricing</CardTitle>
          <CardDescription>Content specialties and pricing information</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <h4 className="font-semibold mb-2">Content Niches</h4>
            <div className="flex flex-wrap gap-2">
              {creator.contentNiche.map((niche, index) => (
                <Badge key={index} variant="outline">
                  {niche}
                </Badge>
              ))}
              {creator.secondaryNiches.map((niche, index) => (
                <Badge key={`secondary-${index}`} variant="secondary">
                  {niche}
                </Badge>
              ))}
            </div>
          </div>

          <Separator />

          <div className="grid md:grid-cols-2 gap-4">
            {creator.baseContentRate && (
              <div>
                <h4 className="font-semibold mb-1">Base Content Rate</h4>
                <p className="text-lg font-bold text-green-600">
                  {formatRate(creator.baseContentRate)}
                </p>
              </div>
            )}
            {creator.minProjectBudget && (
              <div>
                <h4 className="font-semibold mb-1">Minimum Project Budget</h4>
                <p className="text-lg font-bold">
                  {formatRate(creator.minProjectBudget)}
                </p>
              </div>
            )}
          </div>

          <Separator />

          <div>
            <h4 className="font-semibold mb-2">Languages</h4>
            <div className="flex flex-wrap gap-2">
              {creator.languages.map((language, index) => (
                <Badge key={index} variant="outline">
                  {language}
                </Badge>
              ))}
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-4 pt-2">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-gray-500" />
              <span className="text-sm">Response time: {creator.responseTime}</span>
            </div>
            {creator.commercialExperience && (
              <div className="flex items-center gap-2">
                <CheckCircle className="h-4 w-4 text-green-500" />
                <span className="text-sm">Commercial experience</span>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* TikTok Integration */}
      {creator.primaryPlatform === 'tiktok' || creator.primaryPlatform === 'multi_platform' ? (
        <TikTokIntegration 
          creatorId={creator.id} 
          onConnectionChange={setTikTokConnected}
        />
      ) : null}

      {/* Contact Information Card */}
      <Card>
        <CardHeader>
          <CardTitle>Contact Information</CardTitle>
          <CardDescription>Professional contact details</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid md:grid-cols-2 gap-4">
            <div className="flex items-center gap-2">
              <Mail className="h-4 w-4 text-gray-500" />
              <span className="text-sm">{user.email}</span>
            </div>
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-gray-500" />
              <span className="text-sm">Responds within {creator.responseTime}</span>
            </div>
          </div>

          <div className="text-sm text-gray-500">
            Profile completeness: {creator.profileCompleteness}%
          </div>
        </CardContent>
      </Card>
    </div>
  );
}