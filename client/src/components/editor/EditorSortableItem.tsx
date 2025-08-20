import React from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { VideoPlayer } from '@/components/portfolio/VideoPlayer';
import { 
  GripVertical, 
  Star, 
  Edit2, 
  Trash2,
  Film
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface EditorPortfolioItem {
  id: number;
  title: string;
  description?: string;
  videoUrl: string;
  thumbnailUrl?: string;
  category: string;
  displayOrder: number;
  featured: boolean;
  clientName?: string;
  agencyName?: string;
  year?: number;
  directorName?: string;
  role?: string;
}

interface EditorSortableItemProps {
  item: EditorPortfolioItem;
  onToggleFeatured: (itemId: number, currentFeatured: boolean) => void;
  onDelete: (itemId: number) => void;
  onEdit?: (item: EditorPortfolioItem) => void;
}

export function EditorSortableItem({ 
  item, 
  onToggleFeatured,
  onDelete,
  onEdit
}: EditorSortableItemProps) {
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

  return (
    <Card
      ref={setNodeRef}
      style={style}
      className="overflow-hidden"
      {...attributes}
    >
      <CardContent className="p-0">
        <div className="flex">
          {/* Drag Handle */}
          <div
            {...listeners}
            className="flex items-center justify-center w-12 bg-gray-50 cursor-move hover:bg-gray-100"
            style={{ touchAction: 'none' }}
            onMouseDown={() => console.log('🐛 MOUSE DOWN on drag handle')}
            onPointerDown={() => console.log('🐛 POINTER DOWN on drag handle')}
          >
            <GripVertical className="h-5 w-5 text-gray-400" />
          </div>

          {/* Video Preview */}
          <div 
            className="relative w-48 h-27 bg-black flex-shrink-0"
            style={{ pointerEvents: isDragging ? 'none' : 'auto' }}
          >
            {item.videoUrl ? (
              <VideoPlayer
                url={item.videoUrl}
                className="w-full h-full"
                muted
                controls={false}
              />
            ) : item.thumbnailUrl ? (
              <img
                src={item.thumbnailUrl}
                alt={item.title}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-gray-800">
                <Film className="h-12 w-12 text-gray-400" />
              </div>
            )}
            {item.featured && (
              <div className="absolute top-2 left-2 bg-yellow-500 text-white text-xs px-2 py-1 rounded">
                Featured
              </div>
            )}
          </div>

          {/* Content */}
          <div className="flex-1 p-4">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-semibold text-lg">{item.title}</h3>
                <p className="text-sm text-gray-600 mt-1">{item.description}</p>
                <div className="flex items-center gap-2 mt-2 flex-wrap">
                  <span className="text-xs bg-gray-100 px-2 py-1 rounded">
                    {item.category}
                  </span>
                  {item.clientName && (
                    <span className="text-xs bg-blue-100 px-2 py-1 rounded">
                      {item.clientName}
                    </span>
                  )}
                  {item.year && (
                    <span className="text-xs text-gray-500">
                      {item.year}
                    </span>
                  )}
                  {item.directorName && (
                    <span className="text-xs bg-green-100 px-2 py-1 rounded">
                      Dir: {item.directorName}
                    </span>
                  )}
                  {item.agencyName && (
                    <span className="text-xs bg-purple-100 px-2 py-1 rounded">
                      {item.agencyName}
                    </span>
                  )}
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onToggleFeatured(item.id, item.featured)}
                  title={item.featured ? "Remove from featured" : "Mark as featured"}
                >
                  <Star className={cn("h-4 w-4", item.featured && "fill-yellow-500 text-yellow-500")} />
                </Button>
                {onEdit && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => onEdit(item)}
                  >
                    <Edit2 className="h-4 w-4" />
                  </Button>
                )}
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onDelete(item.id)}
                  className="text-red-600 hover:text-red-700"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}