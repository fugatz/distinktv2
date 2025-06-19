import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { MapPin, Users, Eye, Heart, Star } from 'lucide-react';
import { getInitials, formatCurrency } from '@/lib/utils';

interface CreatorCardProps {
  creator: {
    id: number;
    displayName: string;
    shortBio?: string;
    location?: string;
    profileImageUrl?: string;
    experienceLevel: 'micro' | 'emerging' | 'established' | 'top_tier';
    contentNiche?: string[];
    socialAccounts?: Array<{
      platform: string;
      username: string;
      followersCount: number;
      verified: boolean;
    }>;
    packages?: Array<{
      name: string;
      price: number;
      type: string;
    }>;
    portfolioItems?: Array<{
      title: string;
      thumbnailUrl?: string;
      platform: string;
    }>;
    engagementRate?: number;
    averageViews?: number;
  };
  onViewDetails: (creator: any) => void;
  onContact?: (creatorId: number) => void;
}

const experienceLevelColors = {
  micro: 'bg-green-100 text-green-800',
  emerging: 'bg-blue-100 text-blue-800',
  established: 'bg-purple-100 text-purple-800',
  top_tier: 'bg-gold-100 text-gold-800'
};

const experienceLevelLabels = {
  micro: 'Micro Creator',
  emerging: 'Emerging',
  established: 'Established',
  top_tier: 'Top Tier'
};

export function CreatorCard({ creator, onViewDetails, onContact }: CreatorCardProps) {
  const totalFollowers = creator.socialAccounts?.reduce((sum, account) => sum + account.followersCount, 0) || 0;
  const minPackagePrice = creator.packages?.reduce((min, pkg) => Math.min(min, pkg.price), Infinity) || 0;
  const primaryPlatform = creator.socialAccounts?.[0]?.platform;
  const isVerified = creator.socialAccounts?.some(account => account.verified);

  return (
    <Card className="group hover:shadow-lg transition-all duration-200 cursor-pointer" onClick={() => onViewDetails(creator)}>
      <CardContent className="p-0">
        {/* Header with Profile Image and Basic Info */}
        <div className="relative p-4 bg-gradient-to-r from-blue-50 to-purple-50">
          <div className="flex items-start space-x-3">
            <div className="relative">
              <Avatar className="h-16 w-16 border-2 border-white shadow-sm">
                <AvatarImage src={creator.profileImageUrl} alt={creator.displayName} />
                <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-600 text-white">
                  {getInitials(creator.displayName)}
                </AvatarFallback>
              </Avatar>
              {isVerified && (
                <div className="absolute -bottom-1 -right-1 bg-blue-500 rounded-full p-1">
                  <Star className="h-3 w-3 text-white fill-current" />
                </div>
              )}
            </div>
            
            <div className="flex-1 min-w-0">
              <div className="flex items-center space-x-2">
                <h3 className="font-semibold text-lg text-gray-900 truncate">
                  {creator.displayName}
                </h3>
                <Badge className={`text-xs ${experienceLevelColors[creator.experienceLevel]}`}>
                  {experienceLevelLabels[creator.experienceLevel]}
                </Badge>
              </div>
              
              {creator.location && (
                <div className="flex items-center text-sm text-gray-600 mt-1">
                  <MapPin className="h-4 w-4 mr-1" />
                  {creator.location}
                </div>
              )}
              
              {creator.shortBio && (
                <p className="text-sm text-gray-600 mt-2 line-clamp-2">
                  {creator.shortBio}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Stats and Metrics */}
        <div className="p-4 space-y-3">
          {/* Follower Count and Engagement */}
          <div className="flex items-center justify-between text-sm">
            <div className="flex items-center space-x-4">
              <div className="flex items-center text-gray-600">
                <Users className="h-4 w-4 mr-1" />
                <span className="font-medium">
                  {totalFollowers >= 1000000 
                    ? `${(totalFollowers / 1000000).toFixed(1)}M`
                    : totalFollowers >= 1000 
                    ? `${(totalFollowers / 1000).toFixed(1)}K`
                    : totalFollowers.toLocaleString()
                  }
                </span>
              </div>
              
              {creator.engagementRate && (
                <div className="flex items-center text-gray-600">
                  <Heart className="h-4 w-4 mr-1" />
                  <span>{(creator.engagementRate * 100).toFixed(1)}%</span>
                </div>
              )}
              
              {creator.averageViews && (
                <div className="flex items-center text-gray-600">
                  <Eye className="h-4 w-4 mr-1" />
                  <span>
                    {creator.averageViews >= 1000000 
                      ? `${(creator.averageViews / 1000000).toFixed(1)}M`
                      : creator.averageViews >= 1000 
                      ? `${(creator.averageViews / 1000).toFixed(1)}K`
                      : creator.averageViews.toLocaleString()
                    }
                  </span>
                </div>
              )}
            </div>
            
            {primaryPlatform && (
              <Badge variant="outline" className="text-xs">
                {primaryPlatform}
              </Badge>
            )}
          </div>

          {/* Content Niches */}
          {creator.contentNiche && creator.contentNiche.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {creator.contentNiche.slice(0, 3).map((niche, index) => (
                <Badge key={index} variant="secondary" className="text-xs">
                  {niche}
                </Badge>
              ))}
              {creator.contentNiche.length > 3 && (
                <Badge variant="outline" className="text-xs">
                  +{creator.contentNiche.length - 3} more
                </Badge>
              )}
            </div>
          )}

          {/* Pricing */}
          {minPackagePrice > 0 && (
            <div className="flex items-center justify-between pt-2 border-t">
              <span className="text-sm text-gray-600">Starting from</span>
              <span className="font-semibold text-green-600">
                {formatCurrency(minPackagePrice)}
              </span>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex space-x-2 pt-2">
            <Button 
              variant="outline" 
              size="sm" 
              className="flex-1"
              onClick={(e) => {
                e.stopPropagation();
                onViewDetails(creator);
              }}
            >
              View Profile
            </Button>
            {onContact && (
              <Button 
                size="sm" 
                className="flex-1"
                onClick={(e) => {
                  e.stopPropagation();
                  onContact(creator.id);
                }}
              >
                Contact
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}