import React from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Star, 
  Edit2, 
  Trash2, 
  Eye, 
  EyeOff, 
  GripVertical,
  Play,
  Film
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { VideoPlayer } from '@/components/portfolio/VideoPlayer';

interface BasePortfolioItem {
  id: number;
  title: string;
  description?: string;
  featured: boolean;
  category?: string;
  year?: number;
  clientName?: string;
}

interface DirectorPortfolioItem extends BasePortfolioItem {
  videoUrl: string;
  thumbnailUrl?: string;
  isPublic?: boolean;
}

interface EditorPortfolioItem extends BasePortfolioItem {
  videoUrl: string;
  thumbnailUrl?: string;
  agencyName?: string;
  projectType?: string;
  directorName?: string;
  role?: string;
  softwareUsed?: string[];
}

interface PhotographerPortfolioItem extends BasePortfolioItem {
  imageUrl?: string;
  mediaUrls?: {
    primary: string;
    thumbnail?: string;
  };
}

interface CreatorPortfolioItem extends BasePortfolioItem {
  contentUrl?: string;
  thumbnailUrl?: string;
  platform?: string;
  engagementRate?: number;
}

type PortfolioItem = DirectorPortfolioItem | EditorPortfolioItem | PhotographerPortfolioItem | CreatorPortfolioItem;

interface SortablePortfolioItemProps {
  item: PortfolioItem;
  onToggleFeatured: (itemId: number, currentFeatured: boolean) => void;
  onDelete: (itemId: number) => void;
  talentType: 'director' | 'editor' | 'photographer' | 'creator';
  onEdit?: (item: PortfolioItem) => void;
  onToggleVisibility?: (itemId: number) => void;
}

export function SortablePortfolioItem({ 
  item, 
  onToggleFeatured,
  onDelete,
  talentType,
  onEdit,
  onToggleVisibility
}: SortablePortfolioItemProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: item.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  const getMediaUrl = () => {
    if (talentType === 'director' || talentType === 'editor') {
      return (item as DirectorPortfolioItem | EditorPortfolioItem).videoUrl;
    }
    if (talentType === 'photographer') {
      const photoItem = item as PhotographerPortfolioItem;
      return photoItem.mediaUrls?.primary || photoItem.imageUrl;
    }
    if (talentType === 'creator') {
      return (item as CreatorPortfolioItem).contentUrl;
    }
    return '';
  };

  const getThumbnailUrl = () => {
    if (talentType === 'director' || talentType === 'editor') {
      return (item as DirectorPortfolioItem | EditorPortfolioItem).thumbnailUrl;
    }
    if (talentType === 'photographer') {
      const photoItem = item as PhotographerPortfolioItem;
      return photoItem.mediaUrls?.thumbnail || photoItem.mediaUrls?.primary || photoItem.imageUrl;
    }
    if (talentType === 'creator') {
      return (item as CreatorPortfolioItem).thumbnailUrl;
    }
    return '';
  };

  const renderMedia = () => {
    const mediaUrl = getMediaUrl();
    const thumbnailUrl = getThumbnailUrl();

    if (talentType === 'director' || talentType === 'editor') {
      return (
        <div className="relative aspect-video bg-black">
          {mediaUrl ? (
            <VideoPlayer
              url={mediaUrl}
              className="w-full h-full"
              muted
              controls={false}
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-gray-800 to-gray-900 flex items-center justify-center">
              <Film className="h-12 w-12 text-gray-400" />
            </div>
          )}
          {item.featured && (
            <Badge className="absolute top-2 left-2">Featured</Badge>
          )}
        </div>
      );
    }

    if (talentType === 'photographer') {
      return (
        <div className="relative aspect-video">
          {thumbnailUrl ? (
            <img
              src={thumbnailUrl}
              alt={item.title}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center">
              <Eye className="h-12 w-12 text-white opacity-80" />
            </div>
          )}
          {item.featured && (
            <Badge className="absolute top-2 left-2">Featured</Badge>
          )}
        </div>
      );
    }

    if (talentType === 'creator') {
      const creatorItem = item as CreatorPortfolioItem;
      return (
        <div className="relative aspect-video">
          {thumbnailUrl ? (
            <img
              src={thumbnailUrl}
              alt={item.title}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
              <Play className="h-12 w-12 text-white opacity-80" />
            </div>
          )}
          {item.featured && (
            <Badge className="absolute top-2 left-2">Featured</Badge>
          )}
          {creatorItem.platform && (
            <Badge variant="secondary" className="absolute bottom-2 left-2">
              {creatorItem.platform}
            </Badge>
          )}
        </div>
      );
    }

    return null;
  };

  const renderMetadata = () => {
    const metadata: React.ReactNode[] = [];

    if (item.category) {
      metadata.push(
        <Badge key="category" variant="secondary" className="text-xs">
          {item.category}
        </Badge>
      );
    }

    if (item.clientName) {
      metadata.push(
        <Badge key="client" variant="outline" className="text-xs">
          {item.clientName}
        </Badge>
      );
    }

    if (talentType === 'editor') {
      const editorItem = item as EditorPortfolioItem;
      if (editorItem.agencyName) {
        metadata.push(
          <Badge key="agency" variant="outline" className="text-xs">
            {editorItem.agencyName}
          </Badge>
        );
      }
      if (editorItem.directorName) {
        metadata.push(
          <Badge key="director" variant="outline" className="text-xs">
            Dir: {editorItem.directorName}
          </Badge>
        );
      }
      if (editorItem.role && editorItem.role !== 'editor') {
        metadata.push(
          <Badge key="role" variant="outline" className="text-xs">
            {editorItem.role}
          </Badge>
        );
      }
    }

    if (talentType === 'creator') {
      const creatorItem = item as CreatorPortfolioItem;
      if (creatorItem.engagementRate) {
        metadata.push(
          <Badge key="engagement" variant="outline" className="text-xs">
            {(creatorItem.engagementRate * 100).toFixed(1)}% engagement
          </Badge>
        );
      }
    }

    if (item.year) {
      metadata.push(
        <Badge key="year" variant="outline" className="text-xs">
          {item.year}
        </Badge>
      );
    }

    return metadata;
  };

  return (
    <div ref={setNodeRef} style={style} {...attributes} {...listeners}>
      <Card className="overflow-hidden group hover:shadow-lg transition-shadow cursor-move">
        {renderMedia()}
        
        {/* Drag Handle Indicator */}
        <div className="absolute top-2 right-2 bg-white/95 rounded-md p-1.5 opacity-70 group-hover:opacity-100 transition-opacity pointer-events-none shadow-sm">
          <GripVertical className="h-4 w-4 text-gray-600" />
        </div>
        
        {/* Hover Actions */}
        <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-50 transition-opacity flex items-center justify-center opacity-0 group-hover:opacity-100 pointer-events-none">
          <div className="flex gap-2 pointer-events-auto">
            <Button
              size="sm"
              variant={item.featured ? "default" : "secondary"}
              onClick={(e) => {
                e.stopPropagation();
                onToggleFeatured(item.id, item.featured);
              }}
              title={item.featured ? "Remove from featured" : "Mark as featured"}
            >
              <Star className={`h-4 w-4 ${item.featured ? 'fill-current' : ''}`} />
            </Button>

            {onToggleVisibility && (
              <Button
                size="sm"
                variant="secondary"
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleVisibility(item.id);
                }}
                title="Toggle visibility"
              >
                {(item as DirectorPortfolioItem).isPublic !== false ? (
                  <Eye className="h-4 w-4" />
                ) : (
                  <EyeOff className="h-4 w-4" />
                )}
              </Button>
            )}

            {onEdit && (
              <Button
                size="sm"
                variant="secondary"
                onClick={(e) => {
                  e.stopPropagation();
                  onEdit(item);
                }}
                title="Edit item"
              >
                <Edit2 className="h-4 w-4" />
              </Button>
            )}

            <Button
              size="sm"
              variant="destructive"
              onClick={(e) => {
                e.stopPropagation();
                if (confirm('Are you sure you want to delete this item?')) {
                  onDelete(item.id);
                }
              }}
              title="Delete item"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
        
        <CardContent className="p-4">
          <h3 className="font-semibold text-lg line-clamp-1">{item.title}</h3>
          {item.description && (
            <p className="text-sm text-gray-600 mt-1 line-clamp-2">{item.description}</p>
          )}
          <div className="flex items-center gap-2 mt-2 flex-wrap">
            {renderMetadata()}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}