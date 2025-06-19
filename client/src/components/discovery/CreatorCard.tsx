import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  Users, 
  TrendingUp, 
  MapPin,
  CheckCircle,
  Star,
  Eye
} from 'lucide-react';
import { formatNumber } from '@/lib/utils';

interface CreatorCardProps {
  creator: any;
  onClick: () => void;
}

export function CreatorCard({ creator, onClick }: CreatorCardProps) {
  const primaryPlatform = creator.socialAccounts?.[0];
  const totalFollowers = creator.socialAccounts?.reduce((sum: number, account: any) => 
    sum + (account.followersCount || 0), 0) || 0;
  
  const avgEngagement = creator.socialAccounts?.length > 0 
    ? creator.socialAccounts.reduce((sum: number, account: any) => 
        sum + (account.engagementRate || 0), 0) / creator.socialAccounts.length
    : 0;

  return (
    <Card className="group cursor-pointer hover:shadow-lg transition-all duration-200" onClick={onClick}>
      <CardContent className="p-0">
        {/* Profile Header */}
        <div className="relative p-4 bg-gradient-to-r from-blue-500 to-purple-600 text-white">
          <div className="flex items-center space-x-3">
            <div className="w-12 h-12 rounded-full bg-white/20 flex items-center justify-center text-lg font-bold">
              {creator.displayName?.charAt(0) || 'C'}
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="font-semibold truncate">{creator.displayName}</h3>
              <p className="text-sm opacity-90 truncate">{creator.shortBio}</p>
            </div>
            {creator.verifiedStatus && (
              <CheckCircle className="h-5 w-5 text-blue-200" />
            )}
          </div>
        </div>

        {/* Content Body */}
        <div className="p-4 space-y-4">
          {/* Platform Badges */}
          <div className="flex flex-wrap gap-1">
            {creator.socialAccounts?.slice(0, 3).map((account: any, index: number) => (
              <Badge key={index} variant="secondary" className="text-xs">
                {account.platform}
              </Badge>
            ))}
            {creator.socialAccounts?.length > 3 && (
              <Badge variant="outline" className="text-xs">
                +{creator.socialAccounts.length - 3}
              </Badge>
            )}
          </div>

          {/* Key Metrics */}
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="flex items-center space-x-1">
              <Users className="h-4 w-4 text-gray-400" />
              <span className="font-medium">{formatNumber(totalFollowers)}</span>
            </div>
            <div className="flex items-center space-x-1">
              <TrendingUp className="h-4 w-4 text-gray-400" />
              <span className="font-medium">{avgEngagement.toFixed(1)}%</span>
            </div>
            {creator.location && (
              <div className="flex items-center space-x-1 col-span-2">
                <MapPin className="h-4 w-4 text-gray-400" />
                <span className="text-gray-600 truncate">{creator.location}</span>
              </div>
            )}
          </div>

          {/* Content Niches */}
          {creator.contentNiche && (
            <div className="flex flex-wrap gap-1">
              {creator.contentNiche.slice(0, 2).map((niche: string, index: number) => (
                <Badge key={index} variant="outline" className="text-xs">
                  {niche}
                </Badge>
              ))}
              {creator.contentNiche.length > 2 && (
                <Badge variant="outline" className="text-xs">
                  +{creator.contentNiche.length - 2}
                </Badge>
              )}
            </div>
          )}

          {/* Portfolio Preview */}
          {creator.portfolioItems?.length > 0 && (
            <div className="grid grid-cols-3 gap-1">
              {creator.portfolioItems.slice(0, 3).map((item: any, index: number) => (
                <div key={index} className="relative aspect-square rounded overflow-hidden bg-gray-100">
                  {item.thumbnailUrl ? (
                    <img
                      src={item.thumbnailUrl}
                      alt={item.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full bg-gray-200 flex items-center justify-center">
                      <Eye className="h-4 w-4 text-gray-400" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors" />
                </div>
              ))}
            </div>
          )}

          {/* Experience Level & Availability */}
          <div className="flex items-center justify-between pt-2">
            <Badge 
              variant={creator.experienceLevel === 'top_tier' ? 'default' : 'secondary'}
              className="text-xs"
            >
              {creator.experienceLevel?.replace('_', ' ').toUpperCase()}
            </Badge>
            {creator.availableForWork && (
              <div className="flex items-center space-x-1 text-green-600">
                <div className="w-2 h-2 rounded-full bg-green-500" />
                <span className="text-xs font-medium">Available</span>
              </div>
            )}
          </div>

          {/* Action Button */}
          <Button 
            className="w-full mt-4" 
            variant="outline"
            onClick={(e) => {
              e.stopPropagation();
              onClick();
            }}
          >
            View Profile
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}