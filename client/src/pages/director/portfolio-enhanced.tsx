import React from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { 
  Plus, 
  Edit2, 
  Trash2, 
  Eye, 
  EyeOff, 
  GripVertical,
  Settings,
  Upload,
  Star
} from 'lucide-react';
import { VideoPlayer } from '@/components/portfolio/VideoPlayer';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { AddPortfolioItemModal } from '@/components/director/AddPortfolioItemModal';
import { EditPortfolioItemModal } from '@/components/director/EditPortfolioItemModal';
import DirectorLayout from "@/components/director/layout";

interface PortfolioItem {
  id: number;
  title: string;
  description?: string | null;
  videoUrl?: string | null;
  thumbnailUrl?: string | null;
  imageUrl?: string | null;
  category: string;
  sortOrder?: number | null;
  featured?: boolean | null;
  isPublic?: boolean | null;
  clientName?: string | null;
  year?: number | null;
  creativeIntent?: string | null;
  technicalApproach?: string | null;
  creativeCategories?: string[] | null;
  visualStyles?: string[] | null;
  directorId: number;
  createdAt: Date;
  updatedAt: Date;
  displayOrder?: number;
}

function SortablePortfolioItem({ 
  item, 
  onEdit, 
  onDelete, 
  onToggleVisibility,
  onToggleFeatured 
}: { 
  item: PortfolioItem;
  onEdit: (item: PortfolioItem) => void;
  onDelete: (id: number) => void;
  onToggleVisibility: (id: number) => void;
  onToggleFeatured: (id: number) => void;
}) {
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
    >
      <CardContent className="p-0">
        <div className="flex">
          {/* Drag Handle */}
          <div
            {...attributes}
            {...listeners}
            className="flex items-center justify-center w-12 bg-gray-50 cursor-move hover:bg-gray-100"
          >
            <GripVertical className="h-5 w-5 text-gray-400" />
          </div>

          {/* Video Preview */}
          <div className="relative w-48 h-27 bg-black flex-shrink-0">
            {item.videoUrl && (
              <VideoPlayer
                url={item.videoUrl}
                className="w-full h-full"
                muted
                controls={false}
              />
            )}
            {item.imageUrl && !item.videoUrl && (
              <img 
                src={item.imageUrl} 
                alt={item.title} 
                className="w-full h-full object-cover" 
              />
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
                <div className="flex items-center gap-2 mt-2">
                  <span className="text-xs bg-gray-100 px-2 py-1 rounded">
                    {item.category}
                  </span>
                  <span className="text-xs text-gray-500">
                    {item.isPublic ? 'Public' : 'Private'}
                  </span>
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onToggleFeatured(item.id)}
                  title={item.featured ? "Remove from featured" : "Mark as featured"}
                >
                  <Star className={cn("h-4 w-4", item.featured && "fill-yellow-500 text-yellow-500")} />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onToggleVisibility(item.id)}
                >
                  {item.isPublic ? (
                    <Eye className="h-4 w-4" />
                  ) : (
                    <EyeOff className="h-4 w-4" />
                  )}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onEdit(item)}
                >
                  <Edit2 className="h-4 w-4" />
                </Button>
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

export function EnhancedDirectorPortfolio() {
  const { toast } = useToast();
  const [portfolioItems, setPortfolioItems] = React.useState<PortfolioItem[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [isAddModalOpen, setIsAddModalOpen] = React.useState(false);
  const [editingItem, setEditingItem] = React.useState<PortfolioItem | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  React.useEffect(() => {
    fetchPortfolioItems();
  }, []);

  const fetchPortfolioItems = async () => {
    try {
      const response = await fetch('/api/directors/portfolio');
      if (!response.ok) throw new Error('Failed to fetch portfolio items');
      const data = await response.json();
      setPortfolioItems(data.items || []);
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to load portfolio items",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleDragEnd = async (event: any) => {
    const { active, over } = event;

    if (active.id !== over.id) {
      const oldIndex = portfolioItems.findIndex((item) => item.id === active.id);
      const newIndex = portfolioItems.findIndex((item) => item.id === over.id);

      const newItems = arrayMove(portfolioItems, oldIndex, newIndex);
      setPortfolioItems(newItems);

      // Update order in backend
      try {
        await fetch('/api/directors/portfolio/reorder', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            items: newItems.map((item, index) => ({
              id: item.id,
              displayOrder: index
            }))
          })
        });
      } catch (error) {
        toast({
          title: "Error",
          description: "Failed to update order",
          variant: "destructive",
        });
        // Revert on error
        fetchPortfolioItems();
      }
    }
  };

  const handleToggleVisibility = async (id: number) => {
    try {
      await fetch(`/api/directors/portfolio/${id}/visibility`, {
        method: 'PATCH',
      });
      setPortfolioItems(items =>
        items.map(item =>
          item.id === id ? { ...item, isPublic: !item.isPublic } : item
        )
      );
      toast({
        title: "Success",
        description: "Visibility updated",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update visibility",
        variant: "destructive",
      });
    }
  };

  const handleToggleFeatured = async (id: number) => {
    try {
      await fetch(`/api/directors/portfolio/${id}/featured`, {
        method: 'PATCH',
      });
      setPortfolioItems(items =>
        items.map(item =>
          item.id === id ? { ...item, featured: !item.featured } : item
        )
      );
      toast({
        title: "Success",
        description: "Featured status updated",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update featured status",
        variant: "destructive",
      });
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this portfolio item?')) return;

    try {
      await fetch(`/api/directors/portfolio/${id}`, {
        method: 'DELETE',
      });
      setPortfolioItems(items => items.filter(item => item.id !== id));
      toast({
        title: "Success",
        description: "Portfolio item deleted",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to delete item",
        variant: "destructive",
      });
    }
  };

  return (
    <DirectorLayout>
      <div className="container mx-auto p-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold">My Portfolio</h1>
            <p className="text-gray-600 mt-2">
              Manage your portfolio content and control what appears on your public profile
            </p>
          </div>
          <Button onClick={() => setIsAddModalOpen(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Add New Item
          </Button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-4 gap-4 mb-8">
          <Card>
            <CardContent className="p-4">
              <div className="text-2xl font-bold">{portfolioItems.length}</div>
              <div className="text-sm text-gray-600">Total Items</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="text-2xl font-bold">
                {portfolioItems.filter(item => item.isPublic).length}
              </div>
              <div className="text-sm text-gray-600">Public</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="text-2xl font-bold">
                {portfolioItems.filter(item => item.featured).length}
              </div>
              <div className="text-sm text-gray-600">Featured</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <Button variant="outline" size="sm" className="w-full">
                <Settings className="h-4 w-4 mr-2" />
                Settings
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Portfolio Items */}
        {isLoading ? (
          <div className="text-center py-12">Loading...</div>
        ) : portfolioItems.length === 0 ? (
          <Card>
            <CardContent className="text-center py-12">
              <Upload className="h-12 w-12 mx-auto text-gray-400 mb-4" />
              <h3 className="text-lg font-semibold mb-2">No portfolio items yet</h3>
              <p className="text-gray-600 mb-4">
                Start building your portfolio by adding your best work
              </p>
              <Button onClick={() => setIsAddModalOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Add Your First Item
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
              items={portfolioItems.map(item => item.id)}
              strategy={verticalListSortingStrategy}
            >
              <div className="space-y-4">
                {portfolioItems.map((item) => (
                  <SortablePortfolioItem
                    key={item.id}
                    item={item}
                    onEdit={setEditingItem}
                    onDelete={handleDelete}
                    onToggleVisibility={handleToggleVisibility}
                    onToggleFeatured={handleToggleFeatured}
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>
        )}

        {/* Modals */}
        <AddPortfolioItemModal
          isOpen={isAddModalOpen}
          onClose={() => setIsAddModalOpen(false)}
          onSuccess={() => {
            fetchPortfolioItems();
            setIsAddModalOpen(false);
          }}
        />

        {editingItem && (
          <EditPortfolioItemModal
            item={editingItem}
            isOpen={!!editingItem}
            onClose={() => setEditingItem(null)}
            onSuccess={() => {
              fetchPortfolioItems();
              setEditingItem(null);
            }}
          />
        )}
      </div>
    </DirectorLayout>
  );
}

export default EnhancedDirectorPortfolio;