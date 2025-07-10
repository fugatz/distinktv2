import React, { useState, useEffect } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Link, useLocation } from 'wouter';
import { 
  Plus, 
  Eye, 
  Edit2, 
  Trash2, 
  Star,
  GripVertical,
  Film,
  Play
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';
import { queryClient } from '@/lib/queryClient';
import { apiRequest } from '@/lib/queryClient';
import EditorLayout from '@/components/editor/layout';
import AddPortfolioItemModal from '@/components/portfolio/AddPortfolioItemModal';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  rectSortingStrategy,
} from '@dnd-kit/sortable';
import {
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

interface EditorPortfolioItem {
  id: number;
  editorProfileId: number;
  title: string;
  description?: string;
  videoUrl: string;
  thumbnailUrl?: string;
  projectType: string;
  clientName?: string;
  software: string[];
  duration?: string;
  year?: number;
  featured: boolean;
  displayOrder: number;
  createdAt: string;
  updatedAt: string;
}

interface SortablePortfolioItemProps {
  item: EditorPortfolioItem;
  onDelete: (id: number) => void;
  onToggleFeatured: (id: number, featured: boolean) => void;
}

function SortablePortfolioItem({ item, onDelete, onToggleFeatured }: SortablePortfolioItemProps) {
  const [, navigate] = useLocation();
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
    <div ref={setNodeRef} style={style} {...attributes} {...listeners}>
      <Card className="overflow-hidden group hover:shadow-lg transition-shadow cursor-move">
        <div className="relative aspect-video">
          {item.thumbnailUrl ? (
            <img
              src={item.thumbnailUrl}
              alt={item.title}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center">
              <Film className="h-12 w-12 text-white opacity-80" />
            </div>
          )}
          {item.featured && (
            <Badge className="absolute top-2 left-2">Featured</Badge>
          )}
          
          {/* Video indicator */}
          <div className="absolute bottom-2 left-2 bg-black/80 text-white px-2 py-1 rounded-md flex items-center gap-1">
            <Play className="h-3 w-3" />
            <span className="text-xs font-medium">VIDEO</span>
          </div>
          
          {/* Drag Handle Indicator */}
          <div className="absolute top-2 right-2 bg-white/90 rounded p-2 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
            <GripVertical className="h-5 w-5 text-gray-700" />
          </div>
          
          <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-50 transition-opacity flex items-center justify-center opacity-0 group-hover:opacity-100 pointer-events-none">
            <div className="flex gap-2 pointer-events-auto">
              <Button
                size="sm"
                variant={item.featured ? "default" : "secondary"}
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleFeatured(item.id, !item.featured);
                }}
                title={item.featured ? "Remove from featured" : "Mark as featured"}
              >
                <Star className={`h-4 w-4 ${item.featured ? 'fill-current' : ''}`} />
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onClick={(e) => {
                  e.stopPropagation();
                  navigate(`/editor/portfolio/edit/${item.id}`);
                }}
              >
                <Edit2 className="h-4 w-4" />
              </Button>
              <Button
                size="sm"
                variant="destructive"
                onClick={(e) => {
                  e.stopPropagation();
                  if (confirm('Are you sure you want to delete this item?')) {
                    onDelete(item.id);
                  }
                }}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
        
        <CardContent className="p-4">
          <h3 className="font-semibold text-lg line-clamp-1 mb-1">{item.title}</h3>
          {item.clientName && (
            <p className="text-sm text-muted-foreground mb-2">{item.clientName}</p>
          )}
          {item.description && (
            <p className="text-sm text-muted-foreground line-clamp-2 mb-2">
              {item.description}
            </p>
          )}
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <span>{item.projectType}</span>
            {item.year && <span>{item.year}</span>}
          </div>
          {item.software && item.software.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1">
              {item.software.slice(0, 3).map((soft, idx) => (
                <Badge key={idx} variant="secondary" className="text-xs">
                  {soft}
                </Badge>
              ))}
              {item.software.length > 3 && (
                <Badge variant="secondary" className="text-xs">
                  +{item.software.length - 3}
                </Badge>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default function EditorPortfolio() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [, navigate] = useLocation();
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [selectedType, setSelectedType] = useState<string>('all');
  const [sortedItems, setSortedItems] = useState<EditorPortfolioItem[]>([]);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  // Fetch editor profile
  const { data: editorData } = useQuery({
    queryKey: [`/api/editors/user/${user?.id}`],
    enabled: !!user?.id && user.role === 'editor',
  });

  const editorProfile = editorData?.profile;

  // Fetch portfolio items
  const { 
    data: portfolioItems = [], 
    isLoading, 
    refetch 
  } = useQuery({
    queryKey: [`/api/editors/${editorProfile?.id}/portfolio`],
    enabled: !!editorProfile?.id,
  });

  // Update sortedItems when portfolioItems changes
  useEffect(() => {
    if (portfolioItems && portfolioItems.length > 0) {
      setSortedItems([...portfolioItems].sort((a, b) => a.displayOrder - b.displayOrder));
    }
  }, [portfolioItems]);

  // Get unique project types for filtering
  const projectTypes = Array.from(new Set(portfolioItems.map((item: EditorPortfolioItem) => item.projectType)));
  const allTypes = projectTypes.length > 1 ? ['all', ...projectTypes] : projectTypes;

  // Filter sorted items based on selected type
  const filteredPortfolioItems = selectedType === 'all' 
    ? sortedItems 
    : sortedItems.filter(item => item.projectType === selectedType);

  // Reorder mutation
  const reorderMutation = useMutation({
    mutationFn: async (items: { id: number; displayOrder: number }[]) => {
      return apiRequest('POST', `/api/editors/${editorProfile?.id}/portfolio/reorder`, {
        items
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/editors/${editorProfile?.id}/portfolio`] });
      toast({
        title: 'Success',
        description: 'Portfolio order updated',
      });
    },
    onError: () => {
      toast({
        title: 'Error',
        description: 'Failed to update portfolio order',
        variant: 'destructive',
      });
    },
  });

  // Toggle featured mutation
  const toggleFeaturedMutation = useMutation({
    mutationFn: async ({ itemId, featured }: { itemId: number; featured: boolean }) => {
      return apiRequest('PATCH', `/api/editors/${editorProfile?.id}/portfolio/${itemId}/featured`, {
        featured
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/editors/${editorProfile?.id}/portfolio`] });
      toast({
        title: 'Success',
        description: 'Featured status updated',
      });
    },
    onError: () => {
      toast({
        title: 'Error',
        description: 'Failed to update featured status',
        variant: 'destructive',
      });
    },
  });

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (active.id !== over?.id && over) {
      setSortedItems((items) => {
        const oldIndex = items.findIndex((item) => item.id === active.id);
        const newIndex = items.findIndex((item) => item.id === over.id);
        
        const newItems = arrayMove(items, oldIndex, newIndex);
        
        // Update display order for all items
        const reorderedItems = newItems.map((item, index) => ({
          id: item.id,
          displayOrder: index
        }));
        
        // Send reorder request
        reorderMutation.mutate(reorderedItems);
        
        return newItems.map((item, index) => ({
          ...item,
          displayOrder: index
        }));
      });
    }
  };

  const handleDeleteItem = async (itemId: number) => {
    try {
      await apiRequest('DELETE', `/api/editors/${editorProfile.id}/portfolio/${itemId}`);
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

  const handleToggleFeatured = (itemId: number, featured: boolean) => {
    toggleFeaturedMutation.mutate({ itemId, featured });
  };

  return (
    <EditorLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">My Portfolio</h1>
            <p className="text-muted-foreground mt-2">
              Manage your editing portfolio and showcase your best work
            </p>
          </div>
          <div className="flex items-center gap-4">
            <Link href={`/portfolio/editor/${editorProfile?.id}`}>
              <Button variant="outline">
                <Eye className="h-4 w-4 mr-2" />
                View Public Portfolio
              </Button>
            </Link>
            <Badge variant="outline" className="text-sm">
              {selectedType === 'all' ? portfolioItems.length : filteredPortfolioItems.length} Edit{(selectedType === 'all' ? portfolioItems.length : filteredPortfolioItems.length) !== 1 ? 's' : ''}
            </Badge>
            <Button onClick={() => setIsAddModalOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Add Edit
            </Button>
          </div>
        </div>

        {/* Type Filter Tabs */}
        {allTypes.length > 1 && (
          <div className="flex gap-2 flex-wrap">
            {allTypes.map((type) => (
              <Button
                key={type}
                variant={selectedType === type ? "default" : "outline"}
                size="sm"
                onClick={() => setSelectedType(type)}
              >
                {type === 'all' ? 'All Types' : type}
              </Button>
            ))}
          </div>
        )}

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
              <Card key={i} className="h-64 animate-pulse">
                <div className="h-full bg-muted" />
              </Card>
            ))}
          </div>
        ) : portfolioItems.length === 0 ? (
          <Card className="p-12 text-center">
            <CardContent>
              <h2 className="text-2xl font-semibold mb-2">No edits yet</h2>
              <p className="text-muted-foreground mb-6">
                Start building your portfolio by adding your best editing work
              </p>
              <Button onClick={() => setIsAddModalOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Add Your First Edit
              </Button>
            </CardContent>
          </Card>
        ) : (
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={filteredPortfolioItems.map(item => item.id)}
              strategy={rectSortingStrategy}
            >
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredPortfolioItems.map((item) => (
                  <SortablePortfolioItem
                    key={item.id}
                    item={item}
                    onDelete={handleDeleteItem}
                    onToggleFeatured={handleToggleFeatured}
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>
        )}

        <AddPortfolioItemModal
          isOpen={isAddModalOpen}
          onClose={() => setIsAddModalOpen(false)}
          talentType="editor"
          talentId={editorProfile?.id || 0}
          onSuccess={() => {
            setIsAddModalOpen(false);
            refetch();
          }}
        />
      </div>
    </EditorLayout>
  );
}