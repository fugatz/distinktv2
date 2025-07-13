import React, { useState } from "react";
import { useParams } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Play, ExternalLink, ArrowLeft, Calendar, Building2, User, Mail } from "lucide-react";
import { useLocation } from "wouter";
import { TalentContactForm } from "@/components/TalentContactForm";

interface DirectorProfile {
  id: number;
  userId: number;
  name: string;
  bio: string;
  location: string;
  experienceLevel: string;
  specialties: string[];
  dayRate: number;
  profileImageUrl?: string;
}

interface PortfolioItem {
  id: number;
  directorId: number;
  title: string;
  description: string;
  category: string;
  imageUrl?: string;
  videoUrl?: string;
  thumbnailUrl?: string;
  clientName?: string;
  year?: number;
  featured: boolean;
  createdAt: string;
  updatedAt: string;
}

const categoryDisplayNames: { [key: string]: string } = {
  'commercials': 'Commercials',
  'music_videos': 'Music Videos',
  'short_films': 'Short Films',
  'features': 'Feature Films',
  'documentaries': 'Documentaries',
  'branded_content': 'Branded Content',
  'social': 'Social Content',
  'stills': 'Photography',
  'other': 'Other Work'
};

const formatCategoryName = (category: string) => {
  return categoryDisplayNames[category] || category.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase());
};

export default function DirectorsPortfolio() {
  const { id } = useParams();
  const [, navigate] = useLocation();
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedItem, setSelectedItem] = useState<PortfolioItem | null>(null);

  const directorId = parseInt(id || "0");

  // Get director profile
  const { data: director, isLoading: directorLoading } = useQuery<DirectorProfile>({
    queryKey: [`/api/public/directors/${directorId}`],
    enabled: !!directorId,
  });

  // Get portfolio items
  const { data: portfolioItems = [], isLoading: portfolioLoading } = useQuery<PortfolioItem[]>({
    queryKey: [`/api/public/directors/${directorId}/portfolio`],
    enabled: !!directorId,
  });

  // Debug logging
  console.log('Portfolio debug:', {
    directorId,
    portfolioItems,
    portfolioItemsLength: portfolioItems.length,
    isLoading: portfolioLoading
  });

  if (directorLoading || portfolioLoading) {
    return (
      <div className="min-h-screen bg-gray-50 p-6">
        <div className="max-w-6xl mx-auto">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-300 rounded w-1/4 mb-6"></div>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-1">
                <div className="h-96 bg-gray-300 rounded"></div>
              </div>
              <div className="lg:col-span-2">
                <div className="space-y-4">
                  <div className="h-6 bg-gray-300 rounded w-3/4"></div>
                  <div className="h-4 bg-gray-300 rounded w-full"></div>
                  <div className="h-4 bg-gray-300 rounded w-5/6"></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!director) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Director Not Found</h1>
          <p className="text-gray-600 mb-6">The director profile you're looking for doesn't exist.</p>
          <Button onClick={() => navigate('/directors')}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Directors
          </Button>
        </div>
      </div>
    );
  }

  // Get unique categories from portfolio items
  const categories = ['all', ...Array.from(new Set(portfolioItems.map(item => item.category)))];
  
  // Filter portfolio items by category
  const filteredItems = selectedCategory === 'all' 
    ? portfolioItems 
    : portfolioItems.filter(item => item.category === selectedCategory);

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-6xl mx-auto p-6">
        {/* Header */}
        <div className="mb-8">
          <Button 
            variant="ghost" 
            onClick={() => navigate('/directors')}
            className="mb-4"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Directors
          </Button>
          
          <div className="flex flex-col lg:flex-row lg:items-start gap-6">
            {/* Director Info */}
            <div className="lg:w-1/3">
              <Card>
                <CardContent className="p-6">
                  {director.profileImageUrl && (
                    <div className="w-32 h-32 mx-auto mb-4 rounded-full overflow-hidden">
                      <img 
                        src={director.profileImageUrl} 
                        alt={director.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}
                  <div className="text-center">
                    <h1 className="text-2xl font-bold text-gray-900 mb-2">{director.name}</h1>
                    <div className="flex items-center justify-center text-gray-600 mb-2">
                      <User className="h-4 w-4 mr-1" />
                      {director.location}
                    </div>
                    <Badge variant="outline" className="mb-4">
                      {director.experienceLevel}
                    </Badge>
                    {director.bio && (
                      <p className="text-gray-600 text-sm leading-relaxed">
                        {director.bio}
                      </p>
                    )}
                    
                    {/* Contact Button */}
                    <div className="mt-4">
                      <TalentContactForm
                        talentId={director.id}
                        talentName={director.name}
                        talentType="director"
                      >
                        <Button className="w-full" variant="outline">
                          <Mail className="h-4 w-4 mr-2" />
                          Contact {director.name}
                        </Button>
                      </TalentContactForm>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Portfolio */}
            <div className="lg:w-2/3">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    Portfolio
                    <Badge variant="secondary" className="ml-2">
                      {portfolioItems.length} {portfolioItems.length === 1 ? 'item' : 'items'}
                    </Badge>
                  </CardTitle>
                  <CardDescription>
                    Creative work and projects by {director.name}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {/* Category Tabs */}
                  {categories.length > 1 && (
                    <Tabs value={selectedCategory} onValueChange={setSelectedCategory} className="mb-6">
                      <TabsList className="grid w-full grid-cols-4 lg:grid-cols-6">
                        {categories.slice(0, 6).map((category) => (
                          <TabsTrigger key={category} value={category} className="text-xs">
                            {category === 'all' ? 'All' : formatCategoryName(category)}
                          </TabsTrigger>
                        ))}
                      </TabsList>
                    </Tabs>
                  )}

                  {/* Portfolio Grid */}
                  {filteredItems.length === 0 ? (
                    <div className="text-center py-12">
                      <p className="text-gray-500 mb-4">No portfolio items found</p>
                      {selectedCategory !== 'all' && (
                        <Button 
                          variant="outline" 
                          onClick={() => setSelectedCategory('all')}
                        >
                          View All Items
                        </Button>
                      )}
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {filteredItems.map((item) => (
                        <Card key={item.id} className="overflow-hidden hover:shadow-lg transition-shadow cursor-pointer">
                          <div 
                            className="relative aspect-video bg-gray-100 overflow-hidden"
                            onClick={() => setSelectedItem(item)}
                          >
                            {item.thumbnailUrl || item.imageUrl ? (
                              <img 
                                src={item.thumbnailUrl || item.imageUrl} 
                                alt={item.title}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center">
                                <Play className="h-12 w-12 text-gray-400" />
                              </div>
                            )}
                            {item.videoUrl && (
                              <div className="absolute inset-0 flex items-center justify-center">
                                <div className="bg-black bg-opacity-50 rounded-full p-3">
                                  <Play className="h-6 w-6 text-white" />
                                </div>
                              </div>
                            )}
                            {item.featured && (
                              <Badge className="absolute top-2 right-2">
                                Featured
                              </Badge>
                            )}
                          </div>
                          <CardContent className="p-4">
                            <h3 className="font-semibold text-gray-900 mb-2">{item.title}</h3>
                            {item.description && (
                              <p className="text-sm text-gray-600 mb-3 line-clamp-2">
                                {item.description}
                              </p>
                            )}
                            <div className="flex items-center justify-between text-xs text-gray-500">
                              <div className="flex items-center space-x-4">
                                {item.clientName && (
                                  <div className="flex items-center">
                                    <Building2 className="h-3 w-3 mr-1" />
                                    {item.clientName}
                                  </div>
                                )}
                                {item.year && (
                                  <div className="flex items-center">
                                    <Calendar className="h-3 w-3 mr-1" />
                                    {item.year}
                                  </div>
                                )}
                              </div>
                              <Badge variant="outline" className="text-xs">
                                {formatCategoryName(item.category)}
                              </Badge>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </div>

        {/* Portfolio Item Modal */}
        {selectedItem && (
          <Dialog open={!!selectedItem} onOpenChange={() => setSelectedItem(null)}>
            <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>{selectedItem.title}</DialogTitle>
                <DialogDescription>
                  {formatCategoryName(selectedItem.category)} • {selectedItem.year || 'Date not specified'}
                </DialogDescription>
              </DialogHeader>
              
              <div className="space-y-6">
                {/* Media */}
                <div className="relative aspect-video bg-gray-100 rounded-lg overflow-hidden">
                  {selectedItem.videoUrl ? (
                    <iframe
                      src={selectedItem.videoUrl.includes('vimeo.com') 
                        ? selectedItem.videoUrl.replace('vimeo.com/', 'player.vimeo.com/video/')
                        : selectedItem.videoUrl
                      }
                      className="w-full h-full"
                      allowFullScreen
                    />
                  ) : selectedItem.imageUrl ? (
                    <img 
                      src={selectedItem.imageUrl} 
                      alt={selectedItem.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Play className="h-16 w-16 text-gray-400" />
                    </div>
                  )}
                </div>

                {/* Details */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <h4 className="font-semibold mb-2">Project Details</h4>
                    {selectedItem.description && (
                      <p className="text-gray-600 mb-4">{selectedItem.description}</p>
                    )}
                    <div className="space-y-2 text-sm">
                      {selectedItem.clientName && (
                        <div className="flex items-center">
                          <Building2 className="h-4 w-4 mr-2 text-gray-400" />
                          <span className="font-medium">Client:</span>
                          <span className="ml-2">{selectedItem.clientName}</span>
                        </div>
                      )}
                      {selectedItem.year && (
                        <div className="flex items-center">
                          <Calendar className="h-4 w-4 mr-2 text-gray-400" />
                          <span className="font-medium">Year:</span>
                          <span className="ml-2">{selectedItem.year}</span>
                        </div>
                      )}
                      <div className="flex items-center">
                        <span className="font-medium">Category:</span>
                        <Badge variant="outline" className="ml-2">
                          {formatCategoryName(selectedItem.category)}
                        </Badge>
                      </div>
                    </div>
                  </div>
                  
                  <div>
                    <h4 className="font-semibold mb-2">Actions</h4>
                    <div className="space-y-2">
                      {selectedItem.videoUrl && (
                        <Button variant="outline" size="sm" asChild className="w-full">
                          <a href={selectedItem.videoUrl} target="_blank" rel="noopener noreferrer">
                            <ExternalLink className="h-4 w-4 mr-2" />
                            View Original
                          </a>
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        )}
      </div>
    </div>
  );
}