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
import { useAuth } from '@/lib/auth';
import { useQuery } from '@tanstack/react-query';
// Using local PortfolioItem interface to match component needs
interface PortfolioItem {
  id: number;
  title: string;
  description?: string | null;
  videoUrl: string;
  thumbnailUrl?: string | null;
  imageUrl?: string | null;
  category: string;
  sortOrder?: number | null;
  displayOrder?: number | null;
  featured?: boolean | null;
  isPublic?: boolean | null;
  clientName?: string | null;
  year?: number | null;
  directorId: number;
  createdAt: Date;
  updatedAt: Date;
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
          <div
            {...attributes}
            {...listeners}
            className="flex items-center justify-center w-12 bg-gray-50 cursor-move hover:bg-gray-100"
          >
            <GripVertical className="h-5 w-5 text-gray-400" />
          </div>

          <div className="relative w-48 h-27 bg-black flex-shrink-0">
            <VideoPlayer
              url={item.videoUrl || ''}
              className="w-full h-full"
              muted
              controls={false}
            />
            {item.featured && (
              <div className="absolute top-2 left-2 bg-yellow-500 text-white text-xs px-2 py-1 rounded">
                Featured
              </div>
            )}
          </div>

          <div className="flex-1 p-4">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-semibold text-lg">{item.title}</h3>
                <p className="text-sm text-gray-600 mt-1">{item.description || ''}</p>
                <div className="flex items-center gap-2 mt-2">
                  <span className="text-xs bg-gray-100 px-2 py-1 rounded">
                    {item.category}
                  </span>
                  <span className="text-xs text-gray-500">
                    {item.isPublic ? 'Public' : 'Private'}
                  </span>
                </div>
              </div>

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
  const { user } = useAuth();
  const [portfolioItems, setPortfolioItems] = React.useState<PortfolioItem[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [isAddModalOpen, setIsAddModalOpen] = React.useState(false);
  const [editingItem, setEditingItem] = React.useState<PortfolioItem | null>(null);

  // Get director profile to get the correct director ID
  const { data: directorProfile } = useQuery({
    queryKey: ['/api/directors/profile/current'],
    enabled: !!user && user.role === 'director',
  });

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  // Fetch portfolio items
  const fetchPortfolioItems = async () => {
    if (!directorProfile?.id) {
      setIsLoading(false);
      return;
    }
    
    try {
      const response = await fetch(`/api/directors/${directorProfile.id}/portfolio`, {
        credentials: 'include'
      });
      if (response.ok) {
        const data = await response.json();
        setPortfolioItems(data || []);
      }
    } catch (error) {
      console.error('Error fetching portfolio items:', error);
      toast({
        title: "Error",
        description: "Failed to load portfolio items",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  React.useEffect(() => {
    if (directorProfile?.id) {
      fetchPortfolioItems();
    }
  }, [directorProfile?.id]);

  const handleDragEnd = async (event: any) => {
    const { active, over } = event;

    if (active.id !== over.id) {
      const oldIndex = portfolioItems.findIndex(item => item.id === active.id);
      const newIndex = portfolioItems.findIndex(item => item.id === over.id);
      
      const newItems = arrayMove(portfolioItems, oldIndex, newIndex);
      setPortfolioItems(newItems);

      // Update sort order on server
      try {
        if (!directorProfile?.id) return;
        
        await fetch(`/api/directors/${directorProfile.id}/portfolio/reorder`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          credentials: 'include',
          body: JSON.stringify({
            items: newItems.map((item, index) => ({
              id: item.id,
              displayOrder: index
            }))
          }),
        });
        
        toast({
          title: "Success",
          description: "Portfolio order updated",
        });
      } catch (error) {
        console.error('Error updating order:', error);
        toast({
          title: "Error",
          description: "Failed to update portfolio order",
          variant: "destructive",
        });
        // Revert on error
        fetchPortfolioItems();
      }
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this portfolio item?')) {
      return;
    }

    try {
      if (!directorProfile?.id) return;
      
      const response = await fetch(`/api/directors/${directorProfile.id}/portfolio/${id}`, {
        method: 'DELETE',
        credentials: 'include'
      });

      if (response.ok) {
        setPortfolioItems(items => items.filter(item => item.id !== id));
        toast({
          title: "Success",
          description: "Portfolio item deleted",
        });
      } else {
        throw new Error('Failed to delete');
      }
    } catch (error) {
      console.error('Error deleting portfolio item:', error);
      toast({
        title: "Error",
        description: "Failed to delete portfolio item",
        variant: "destructive",
      });
    }
  };

  const handleToggleVisibility = async (id: number) => {
    try {
      if (!directorProfile?.id) return;
      
      const response = await fetch(`/api/directors/${directorProfile.id}/portfolio/${id}/visibility`, {
        method: 'PATCH',
        credentials: 'include'
      });

      if (response.ok) {
        const updatedItem = await response.json();
        setPortfolioItems(items => 
          items.map(item => 
            item.id === id ? { ...item, isPublic: updatedItem.isPublic } : item
          )
        );
        toast({
          title: "Success",
          description: `Portfolio item is now ${updatedItem.isPublic ? 'public' : 'private'}`,
        });
      } else {
        throw new Error('Failed to toggle visibility');
      }
    } catch (error) {
      console.error('Error toggling visibility:', error);
      toast({
        title: "Error",
        description: "Failed to update visibility",
        variant: "destructive",
      });
    }
  };

  const handleToggleFeatured = async (id: number) => {
    try {
      if (!directorProfile?.id) return;
      
      const response = await fetch(`/api/directors/${directorProfile.id}/portfolio/${id}/featured`, {
        method: 'PATCH',
        credentials: 'include'
      });

      if (response.ok) {
        const updatedItem = await response.json();
        setPortfolioItems(items => 
          items.map(item => 
            item.id === id ? { ...item, featured: updatedItem.featured } : item
          )
        );
        toast({
          title: "Success",
          description: `Portfolio item ${updatedItem.featured ? 'marked as featured' : 'removed from featured'}`,
        });
      } else {
        throw new Error('Failed to toggle featured status');
      }
    } catch (error) {
      console.error('Error toggling featured status:', error);
      toast({
        title: "Error",
        description: "Failed to update featured status",
        variant: "destructive",
      });
    }
  };

  const handleItemAdded = (newItem: any) => {
    // Refresh from server to ensure data persistence after restart
    fetchPortfolioItems();
    setIsAddModalOpen(false);
    toast({
      title: "Success",
      description: "Portfolio item added successfully",
    });
  };

  const handleItemUpdated = (updatedItem: any) => {
    setPortfolioItems(items => 
      items.map(item => 
        item.id === updatedItem.id ? updatedItem : item
      )
    );
    setEditingItem(null);
    toast({
      title: "Success",
      description: "Portfolio item updated successfully",
    });
  };

  if (isLoading) {
    return (
      <DirectorLayout>
        <div className="container mx-auto px-4 py-8">
          <div className="flex items-center justify-center min-h-64">
            <div className="text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto"></div>
              <p className="mt-2 text-gray-600">Loading portfolio...</p>
            </div>
          </div>
        </div>
      </DirectorLayout>
    );
  }

  return (
    <DirectorLayout>
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold">My Portfolio</h1>
            <p className="text-gray-600 mt-2">
              Manage your portfolio items with drag-and-drop reordering
            </p>
          </div>
          <Button
            onClick={() => setIsAddModalOpen(true)}
            className="bg-blue-600 hover:bg-blue-700"
          >
            <Plus className="h-4 w-4 mr-2" />
            Add Portfolio Item
          </Button>
        </div>

        {portfolioItems.length === 0 ? (
          <div className="text-center py-12">
            <Upload className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-900 mb-2">
              No portfolio items yet
            </h3>
            <p className="text-gray-600 mb-6">
              Start building your portfolio by adding your first item
            </p>
            <Button
              onClick={() => setIsAddModalOpen(true)}
              className="bg-blue-600 hover:bg-blue-700"
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Your First Item
            </Button>
          </div>
        ) : (
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext items={portfolioItems.map(item => item.id)} strategy={verticalListSortingStrategy}>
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
          onItemAdded={handleItemAdded}
          directorId={directorProfile?.id}
        />

        {editingItem && (
          <EditPortfolioItemModal
            isOpen={true}
            onClose={() => setEditingItem(null)}
            item={editingItem}
            onSuccess={() => {
              setEditingItem(null);
              fetchPortfolioItems();
            }}
          />
        )}
      </div>
    </DirectorLayout>
  );
}

export default EnhancedDirectorPortfolio;