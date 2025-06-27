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
import { SortablePortfolioItem } from '@/components/director/SortablePortfolioItem';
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

  // Fetch portfolio items
  const fetchPortfolioItems = async () => {
    try {
      const response = await fetch('/api/directors/portfolio', {
        credentials: 'include'
      });
      if (response.ok) {
        const data = await response.json();
        setPortfolioItems(data.portfolioItems || []);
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
    fetchPortfolioItems();
  }, []);

  const handleDragEnd = async (event: any) => {
    const { active, over } = event;

    if (active.id !== over.id) {
      const oldIndex = portfolioItems.findIndex(item => item.id === active.id);
      const newIndex = portfolioItems.findIndex(item => item.id === over.id);
      
      const newItems = arrayMove(portfolioItems, oldIndex, newIndex);
      setPortfolioItems(newItems);

      // Update sort order on server
      try {
        await fetch('/api/directors/portfolio/reorder', {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
          },
          credentials: 'include',
          body: JSON.stringify({
            itemIds: newItems.map(item => item.id)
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
      const response = await fetch(`/api/directors/portfolio/${id}`, {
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
      const response = await fetch(`/api/directors/portfolio/${id}/visibility`, {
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
      const response = await fetch(`/api/directors/portfolio/${id}/featured`, {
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
    setPortfolioItems(items => [...items, newItem]);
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
        />

        {editingItem && (
          <EditPortfolioItemModal
            isOpen={true}
            onClose={() => setEditingItem(null)}
            item={editingItem}
            onItemUpdated={handleItemUpdated}
          />
        )}
      </div>
    </DirectorLayout>
  );
}

export default EnhancedDirectorPortfolio;