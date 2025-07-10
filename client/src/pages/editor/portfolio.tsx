import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useLocation } from 'wouter';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/lib/auth';
import { useToast } from '@/hooks/use-toast';
import EditorLayout from '@/components/editor/layout';
import AddPortfolioItemModal from '@/components/portfolio/AddPortfolioItemModal';
import { Plus, Film, Eye, Edit2, Trash2, Play } from 'lucide-react';
import { apiRequest } from '@/lib/queryClient';

interface EditorProfile {
  id: number;
  userId: number;
  bio?: string;
  specialty?: string[];
  experience?: string;
}

interface PortfolioItem {
  id: number;
  editorId: number;
  title: string;
  description?: string;
  category?: string;
  clientName?: string;
  year?: number;
  mediaUrls: {
    primary: string;
    thumbnail: string;
    gallery?: string[];
  };
  software?: string[];
  featured: boolean;
  displayOrder: number;
  createdAt: string;
}

const categoryDisplayNames: Record<string, string> = {
  'commercial': 'Commercial',
  'music_video': 'Music Video',
  'feature': 'Feature Film',
  'documentary': 'Documentary',
  'short_film': 'Short Film',
  'social_content': 'Social Content',
  'other': 'Other'
};

export default function EditorPortfolio() {
  const { user } = useAuth();
  const [, navigate] = useLocation();
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const { toast } = useToast();

  // Get editor profile
  const { data: editorData, isLoading: profileLoading } = useQuery({
    queryKey: [`/api/editors/user/${user?.id}`],
    enabled: !!user?.id && user.role === 'editor',
  });

  const editorProfile = editorData?.profile;

  // Get portfolio items
  const { data: portfolioResponse, isLoading: portfolioLoading, refetch } = useQuery({
    queryKey: [`/api/editors/${editorProfile?.id}/portfolio`],
    enabled: !!editorProfile?.id,
  });

  // Extract portfolio items from response
  const portfolioItems = Array.isArray(portfolioResponse) ? portfolioResponse : 
                         Array.isArray(portfolioResponse?.portfolioItems) ? portfolioResponse.portfolioItems : 
                         [];

  if (profileLoading || portfolioLoading) {
    return (
      <EditorLayout>
        <div className="space-y-6">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-300 rounded w-1/3 mb-4"></div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="h-64 bg-gray-300 rounded"></div>
              ))}
            </div>
          </div>
        </div>
      </EditorLayout>
    );
  }

  if (!user || user.role !== 'editor') {
    return (
      <EditorLayout>
        <div className="text-center py-16">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Access Denied</h1>
          <p className="text-gray-600">You need to be logged in as an editor to access this page.</p>
        </div>
      </EditorLayout>
    );
  }

  if (!editorProfile) {
    return (
      <EditorLayout>
        <div className="text-center py-16">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Profile Not Found</h1>
          <p className="text-gray-600">Please complete your editor profile setup.</p>
        </div>
      </EditorLayout>
    );
  }

  // Filter portfolio items by category
  const filteredItems = selectedCategory === 'all' 
    ? portfolioItems 
    : portfolioItems.filter(item => item.category === selectedCategory);

  // Get unique categories from portfolio items
  const categories = Array.from(new Set(portfolioItems.map(item => item.category).filter(Boolean)));

  const handleDeleteItem = async (itemId: number) => {
    if (!confirm('Are you sure you want to delete this portfolio item?')) return;
    
    try {
      await apiRequest(`/api/editors/${editorProfile.id}/portfolio/${itemId}`, {
        method: 'DELETE'
      });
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

  return (
    <EditorLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">My Portfolio</h1>
            <p className="text-gray-600 mt-1">
              Manage your editing portfolio and showcase your work
            </p>
          </div>
          <Button onClick={() => setIsAddModalOpen(true)} className="flex items-center gap-2">
            <Plus className="h-4 w-4" />
            Add Portfolio Item
          </Button>
        </div>

        {/* Category Filter */}
        {categories.length > 0 && (
          <div className="flex flex-wrap gap-2">
            <Button
              variant={selectedCategory === 'all' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setSelectedCategory('all')}
            >
              All ({portfolioItems.length})
            </Button>
            {categories.map(category => (
              <Button
                key={category}
                variant={selectedCategory === category ? 'default' : 'outline'}
                size="sm"
                onClick={() => setSelectedCategory(category)}
              >
                {categoryDisplayNames[category] || category} ({portfolioItems.filter(item => item.category === category).length})
              </Button>
            ))}
          </div>
        )}

        {/* Portfolio Grid */}
        {filteredItems.length === 0 ? (
          <div className="text-center py-16">
            <Film className="h-16 w-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-900 mb-2">
              {selectedCategory === 'all' ? 'No portfolio items yet' : `No ${categoryDisplayNames[selectedCategory] || selectedCategory} items`}
            </h3>
            <p className="text-gray-600 mb-6">
              {selectedCategory === 'all' 
                ? 'Start building your portfolio by adding your first editing project'
                : `Add editing projects in the ${categoryDisplayNames[selectedCategory] || selectedCategory} category`
              }
            </p>
            <Button onClick={() => setIsAddModalOpen(true)} className="flex items-center gap-2">
              <Plus className="h-4 w-4" />
              Add Portfolio Item
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredItems.map((item) => (
              <Card key={item.id} className="group hover:shadow-lg transition-shadow">
                <CardHeader className="p-0">
                  <div className="relative aspect-video bg-gray-100 rounded-t-lg overflow-hidden">
                    {item.mediaUrls?.primary ? (
                      <div className="relative w-full h-full">
                        {item.mediaUrls.primary.includes('vimeo.com') || item.mediaUrls.primary.includes('youtube.com') ? (
                          <div className="w-full h-full bg-black flex items-center justify-center">
                            <Play className="h-12 w-12 text-white opacity-70" />
                          </div>
                        ) : (
                          <video
                            src={item.mediaUrls.primary}
                            className="w-full h-full object-cover"
                            controls={false}
                            muted
                          />
                        )}
                        <div className="absolute top-2 right-2 bg-black/50 text-white px-2 py-1 rounded text-xs">
                          VIDEO
                        </div>
                      </div>
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Film className="h-12 w-12 text-gray-400" />
                      </div>
                    )}
                    {item.featured && (
                      <Badge className="absolute top-2 left-2 bg-yellow-500 text-white">
                        Featured
                      </Badge>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="p-4">
                  <div className="flex justify-between items-start mb-2">
                    <h3 className="font-semibold text-gray-900 line-clamp-1">{item.title}</h3>
                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => navigate(`/editor/portfolio/edit/${item.id}`)}
                      >
                        <Edit2 className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDeleteItem(item.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                  
                  {item.description && (
                    <p className="text-sm text-gray-600 line-clamp-2 mb-3">{item.description}</p>
                  )}
                  
                  <div className="flex flex-wrap gap-2 mb-3">
                    {item.category && (
                      <Badge variant="secondary" className="text-xs">
                        {categoryDisplayNames[item.category] || item.category}
                      </Badge>
                    )}
                    {item.software && item.software.map((software, idx) => (
                      <Badge key={idx} variant="outline" className="text-xs">
                        {software}
                      </Badge>
                    ))}
                  </div>
                  
                  <div className="flex justify-between items-center text-sm text-gray-500">
                    <span>{item.clientName || 'Personal Project'}</span>
                    <span>{item.year || new Date(item.createdAt).getFullYear()}</span>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Add Portfolio Item Modal */}
      <AddPortfolioItemModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        talentId={editorProfile.id}
        talentType="editor"
        onSuccess={() => {
          setIsAddModalOpen(false);
          refetch();
        }}
      />
    </EditorLayout>
  );
}