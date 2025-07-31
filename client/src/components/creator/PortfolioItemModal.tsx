import React from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import {
  Heart,
  MessageCircle,
  Share2,
  Eye,
  TrendingUp,
  ExternalLink,
  Calendar,
  Tag,
  Edit,
  Trash2,
  Star,
  Play,
  BarChart3
} from 'lucide-react';
import { VideoPlayer } from '@/components/portfolio/VideoPlayer';

interface PortfolioItem {
  id: number;
  title: string;
  description?: string;
  contentUrl: string;
  thumbnailUrl?: string;
  embedCode?: string;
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
  collaboration?: {
    type: 'sponsored' | 'gifted' | 'partnership';
    fee?: number;
    deliverables?: string[];
  };
}

interface PortfolioItemModalProps {
  item: PortfolioItem | null;
  isOpen: boolean;
  onClose: () => void;
  isOwner: boolean;
  onEdit?: (item: PortfolioItem) => void;
  onDelete?: (itemId: number) => void;
}

const PLATFORM_COLORS = {
  tiktok: 'bg-black text-white',
  instagram: 'bg-gradient-to-br from-purple-600 to-pink-600 text-white',
  youtube: 'bg-red-600 text-white',
  twitter: 'bg-blue-500 text-white',
  linkedin: 'bg-blue-700 text-white',
  facebook: 'bg-blue-600 text-white',
};

const CONTENT_TYPE_COLORS = {
  sponsored: 'bg-green-100 text-green-800',
  organic: 'bg-blue-100 text-blue-800',
  campaign: 'bg-purple-100 text-purple-800',
  ugc: 'bg-orange-100 text-orange-800',
};

export function PortfolioItemModal({
  item,
  isOpen,
  onClose,
  isOwner,
  onEdit,
  onDelete
}: PortfolioItemModalProps) {
  if (!item) return null;

  // Debug: Log the item data structure
  React.useEffect(() => {
    if (item && item.platform === 'tiktok') {
      console.log('TikTok Portfolio Item Data:', {
        id: item.id,
        platform: item.platform,
        contentUrl: item.contentUrl,
        embedCode: item.embedCode ? 'Present (' + item.embedCode.length + ' chars)' : 'Missing',
        thumbnailUrl: item.thumbnailUrl ? 'Present' : 'Missing'
      });
    }
  }, [item]);

  const formatNumber = (num: number): string => {
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
    return num.toString();
  };

  const getEngagementRate = (): number => {
    const totalEngagement = item.likes + item.comments + item.shares;
    return item.views > 0 ? (totalEngagement / item.views) * 100 : 0;
  };

  const formatDate = (dateString: string): string => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle className="text-xl font-semibold pr-8">
              {item.title}
            </DialogTitle>
            {isOwner && (
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => onEdit?.(item)}
                >
                  <Edit className="h-4 w-4 mr-2" />
                  Edit
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="text-red-600 hover:text-red-700"
                  onClick={() => {
                    if (confirm('Are you sure you want to delete this item?')) {
                      onDelete?.(item.id);
                      onClose();
                    }
                  }}
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  Delete
                </Button>
              </div>
            )}
          </div>
        </DialogHeader>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Content Preview */}
          <div className="space-y-4">
            {/* Media Preview */}
            <div className="relative aspect-[9/16] bg-gray-100 rounded-lg overflow-hidden">
              {/* Debug TikTok data */}
              {item.platform === 'tiktok' && (
                <div className="absolute top-0 left-0 bg-red-500 text-white text-xs p-1 z-50">
                  Platform: {item.platform}, HasEmbed: {!!item.embedCode}, HasUrl: {!!item.contentUrl}
                </div>
              )}
              
              {/* Show embedded video if available (for TikTok, etc.) */}
              {item.platform === 'tiktok' && (item.embedCode || item.contentUrl) ? (
                <div className="w-full h-full">
                  <VideoPlayer 
                    url={item.contentUrl} 
                    embedCode={item.embedCode}
                    className="w-full h-full"
                  />
                </div>
              ) : item.thumbnailUrl ? (
                <img
                  src={item.thumbnailUrl}
                  alt={item.title}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <Play className="h-16 w-16 text-gray-400" />
                </div>
              )}
              
              {/* Overlay Badges */}
              <div className="absolute top-3 left-3 flex gap-2">
                <Badge 
                  className={PLATFORM_COLORS[item.platform as keyof typeof PLATFORM_COLORS] || 'bg-gray-600 text-white'}
                >
                  {item.platform}
                </Badge>
                {item.featured && (
                  <Badge className="bg-yellow-500 text-white">
                    <Star className="h-3 w-3 mr-1" />
                    Featured
                  </Badge>
                )}
              </div>

              <div className="absolute top-3 right-3">
                <Badge 
                  className={CONTENT_TYPE_COLORS[item.contentType as keyof typeof CONTENT_TYPE_COLORS] || 'bg-gray-100 text-gray-800'}
                >
                  {item.contentType}
                </Badge>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-2">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => window.open(item.contentUrl, '_blank')}
              >
                <ExternalLink className="h-4 w-4 mr-2" />
                View Original
              </Button>
              <Button variant="outline" size="icon">
                <BarChart3 className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Content Details */}
          <div className="space-y-6">
            {/* Basic Info */}
            <div className="space-y-3">
              {item.description && (
                <div>
                  <h4 className="font-medium text-sm text-gray-700 mb-1">Description</h4>
                  <p className="text-sm text-gray-600 leading-relaxed">
                    {item.description}
                  </p>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-gray-500">Published</span>
                  <div className="flex items-center mt-1">
                    <Calendar className="h-4 w-4 mr-1 text-gray-400" />
                    {formatDate(item.publishedAt)}
                  </div>
                </div>
                <div>
                  <span className="text-gray-500">Format</span>
                  <div className="font-medium mt-1">{item.format}</div>
                </div>
              </div>

              {item.brandName && (
                <div>
                  <span className="text-gray-500 text-sm">Brand Collaboration</span>
                  <div className="font-medium">{item.brandName}</div>
                </div>
              )}
            </div>

            <Separator />

            {/* Performance Metrics */}
            <div>
              <h4 className="font-medium mb-3 flex items-center">
                <BarChart3 className="h-4 w-4 mr-2" />
                Performance
              </h4>
              <div className="grid grid-cols-2 gap-4">
                <div className="text-center p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center justify-center mb-1">
                    <Eye className="h-4 w-4 mr-1 text-gray-600" />
                  </div>
                  <div className="font-bold text-lg">{formatNumber(item.views)}</div>
                  <div className="text-xs text-gray-500">Views</div>
                </div>
                <div className="text-center p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center justify-center mb-1">
                    <TrendingUp className="h-4 w-4 mr-1 text-gray-600" />
                  </div>
                  <div className="font-bold text-lg">{getEngagementRate().toFixed(1)}%</div>
                  <div className="text-xs text-gray-500">Engagement</div>
                </div>
                <div className="text-center p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center justify-center mb-1">
                    <Heart className="h-4 w-4 mr-1 text-gray-600" />
                  </div>
                  <div className="font-bold text-lg">{formatNumber(item.likes)}</div>
                  <div className="text-xs text-gray-500">Likes</div>
                </div>
                <div className="text-center p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center justify-center mb-1">
                    <MessageCircle className="h-4 w-4 mr-1 text-gray-600" />
                  </div>
                  <div className="font-bold text-lg">{formatNumber(item.comments)}</div>
                  <div className="text-xs text-gray-500">Comments</div>
                </div>
              </div>
            </div>

            <Separator />

            {/* Categories and Tags */}
            {(item.contentCategories?.length || item.hashtags?.length) && (
              <div className="space-y-3">
                {item.contentCategories && item.contentCategories.length > 0 && (
                  <div>
                    <h4 className="font-medium text-sm text-gray-700 mb-2 flex items-center">
                      <Tag className="h-4 w-4 mr-1" />
                      Categories
                    </h4>
                    <div className="flex flex-wrap gap-1">
                      {item.contentCategories.map((category) => (
                        <Badge key={category} variant="secondary" className="text-xs">
                          {category}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                {item.hashtags && item.hashtags.length > 0 && (
                  <div>
                    <h4 className="font-medium text-sm text-gray-700 mb-2">Hashtags</h4>
                    <div className="flex flex-wrap gap-1">
                      {item.hashtags.slice(0, 10).map((tag) => (
                        <Badge key={tag} variant="outline" className="text-xs">
                          #{tag}
                        </Badge>
                      ))}
                      {item.hashtags.length > 10 && (
                        <Badge variant="outline" className="text-xs">
                          +{item.hashtags.length - 10} more
                        </Badge>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Collaboration Details */}
            {item.collaboration && (
              <>
                <Separator />
                <div>
                  <h4 className="font-medium mb-3">Collaboration Details</h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-500">Type</span>
                      <Badge variant="outline">{item.collaboration.type}</Badge>
                    </div>
                    {item.collaboration.fee && (
                      <div className="flex justify-between">
                        <span className="text-gray-500">Fee</span>
                        <span className="font-medium">${item.collaboration.fee.toLocaleString()}</span>
                      </div>
                    )}
                    {item.collaboration.deliverables && (
                      <div>
                        <span className="text-gray-500">Deliverables</span>
                        <ul className="mt-1 space-y-1">
                          {item.collaboration.deliverables.map((deliverable, index) => (
                            <li key={index} className="text-xs text-gray-600">
                              • {deliverable}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}