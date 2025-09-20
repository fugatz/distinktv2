import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Play, 
  Heart, 
  MessageCircle, 
  Share2, 
  Eye, 
  MoreVertical,
  Plus,
  Star,
  TrendingUp,
  ExternalLink,
  Edit,
  Trash2,
  BarChart
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { formatNumber } from '@/lib/utils';
import { PortfolioItemModal } from './PortfolioItemModal';
import { AddPortfolioItemModal } from './AddPortfolioItemModal';

interface PortfolioItem {
  id: number;
  title: string;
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
  description?: string;
}

interface PortfolioGridProps {
  items: PortfolioItem[];
  isOwner: boolean;
  onUpdate?: () => void;
  showAnalytics?: boolean;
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

export function PortfolioGrid({ items, isOwner, onUpdate, showAnalytics = true }: PortfolioGridProps) {
  const [selectedItem, setSelectedItem] = React.useState<PortfolioItem | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = React.useState(false);
  const [editingItem, setEditingItem] = React.useState<PortfolioItem | null>(null);

  const handleEdit = (item: PortfolioItem) => {
    setEditingItem(item);
    setIsAddModalOpen(true);
  };

  const handleDelete = async (itemId: number) => {
    if (!confirm('Are you sure you want to delete this portfolio item?')) return;
    
    try {
      const response = await fetch(`/api/creators/portfolio/${itemId}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      
      if (response.ok) {
        onUpdate?.();
      }
    } catch (error) {
      console.error('Failed to delete portfolio item:', error);
    }
  };

  const formatEngagement = (rate: string): string => {
    return `${parseFloat(rate || '0').toFixed(1)}%`;
  };

  const formatItemNumber = (num: number): string => {
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
    return num.toString();
  };

  const getEngagementRate = (item: PortfolioItem): number => {
    const totalEngagement = item.likes + item.comments + item.shares;
    return item.views > 0 ? (totalEngagement / item.views) * 100 : 0;
  };

  if (items.length === 0 && isOwner) {
    return (
      <div className="text-center py-12 border-2 border-dashed border-gray-200 rounded-lg">
        <div className="max-w-md mx-auto">
          <BarChart className="h-12 w-12 mx-auto text-gray-400 mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            No Portfolio Items Yet
          </h3>
          <p className="text-gray-500 mb-6">
            Start building your portfolio by adding your best content. Show brands what you can create for them.
          </p>
          <Button onClick={() => setIsAddModalOpen(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Add Your First Item
          </Button>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="space-y-6">
        {/* Add New Item Button (for owners) */}
        {isOwner && (
          <div className="flex justify-between items-center">
            <div>
              <h3 className="text-lg font-medium">Portfolio</h3>
              <p className="text-sm text-gray-500">
                {items.length} item{items.length !== 1 ? 's' : ''}
              </p>
            </div>
            <Button onClick={() => setIsAddModalOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Add Item
            </Button>
          </div>
        )}

        {/* Portfolio Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {items.map((item) => (
            <Card 
              key={item.id} 
              className="group hover:shadow-lg transition-shadow cursor-pointer"
              onClick={() => setSelectedItem(item)}
            >
              <div className="relative">
                {/* Content Preview */}
                <div className="aspect-square bg-gray-100 rounded-t-lg overflow-hidden relative">
                  {item.thumbnailUrl ? (
                    <img
                      src={item.thumbnailUrl}
                      alt={item.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Play className="h-12 w-12 text-gray-400" />
                    </div>
                  )}
                  
                  {/* Platform Badge */}
                  <Badge 
                    className={`absolute top-2 left-2 ${PLATFORM_COLORS[item.platform as keyof typeof PLATFORM_COLORS] || 'bg-gray-600 text-white'}`}
                  >
                    {item.platform}
                  </Badge>

                  {/* Featured Star */}
                  {item.featured && (
                    <Star className="absolute top-2 right-2 h-5 w-5 text-yellow-400 fill-current" />
                  )}

                  {/* Owner Actions */}
                  {isOwner && (
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="absolute top-2 right-2 h-8 w-8 p-0 bg-black/50 hover:bg-black/70 text-white opacity-0 group-hover:opacity-100 transition-opacity"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <MoreVertical className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={(e) => {
                          e.stopPropagation();
                          handleEdit(item);
                        }}>
                          <Edit className="h-4 w-4 mr-2" />
                          Edit
                        </DropdownMenuItem>
                        <DropdownMenuItem 
                          onClick={(e) => {
                            e.stopPropagation();
                            window.open(item.contentUrl, '_blank');
                          }}
                        >
                          <ExternalLink className="h-4 w-4 mr-2" />
                          View Original
                        </DropdownMenuItem>
                        <DropdownMenuItem 
                          className="text-red-600"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDelete(item.id);
                          }}
                        >
                          <Trash2 className="h-4 w-4 mr-2" />
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  )}
                </div>

                <CardContent className="p-4">
                  {/* Title and Content Type */}
                  <div className="flex items-start justify-between mb-2">
                    <h4 className="font-medium text-sm line-clamp-2 flex-1">
                      {item.title}
                    </h4>
                    <Badge 
                      variant="secondary" 
                      className={`ml-2 text-xs ${CONTENT_TYPE_COLORS[item.contentType as keyof typeof CONTENT_TYPE_COLORS] || 'bg-gray-100 text-gray-800'}`}
                    >
                      {item.contentType}
                    </Badge>
                  </div>

                  {/* Brand Name */}
                  {item.brandName && (
                    <p className="text-xs text-gray-500 mb-2">
                      for {item.brandName}
                    </p>
                  )}

                  {/* Categories */}
                  {item.contentCategories && item.contentCategories.length > 0 && (
                    <div className="flex flex-wrap gap-1 mb-3">
                      {item.contentCategories.slice(0, 2).map((category) => (
                        <Badge key={category} variant="outline" className="text-xs">
                          {category}
                        </Badge>
                      ))}
                      {item.contentCategories.length > 2 && (
                        <Badge variant="outline" className="text-xs">
                          +{item.contentCategories.length - 2}
                        </Badge>
                      )}
                    </div>
                  )}

                  {/* Analytics */}
                  {showAnalytics && (
                    <div className="grid grid-cols-2 gap-2 text-xs text-gray-600">
                      <div className="flex items-center">
                        <Eye className="h-3 w-3 mr-1" />
                        {formatNumber(item.views)}
                      </div>
                      <div className="flex items-center">
                        <TrendingUp className="h-3 w-3 mr-1" />
                        {getEngagementRate(item).toFixed(1)}%
                      </div>
                      <div className="flex items-center">
                        <Heart className="h-3 w-3 mr-1" />
                        {formatNumber(item.likes)}
                      </div>
                      <div className="flex items-center">
                        <MessageCircle className="h-3 w-3 mr-1" />
                        {formatNumber(item.comments)}
                      </div>
                    </div>
                  )}
                </CardContent>
              </div>
            </Card>
          ))}
        </div>
      </div>

      {/* Modals */}
      <PortfolioItemModal
        item={selectedItem}
        isOpen={!!selectedItem}
        onClose={() => setSelectedItem(null)}
        isOwner={isOwner}
        onEdit={handleEdit}
        onDelete={handleDelete}
      />

      <AddPortfolioItemModal
        isOpen={isAddModalOpen}
        onClose={() => {
          setIsAddModalOpen(false);
          setEditingItem(null);
        }}
        editingItem={editingItem}
        onSuccess={() => {
          setIsAddModalOpen(false);
          setEditingItem(null);
          onUpdate?.();
        }}
      />
    </>
  );
}