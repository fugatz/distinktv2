import React, { useState } from 'react';
import { useParams } from 'wouter';
import { useQuery } from '@tanstack/react-query';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import { Mail, MapPin, Award, Play, Instagram, ExternalLink, Calendar, ArrowRight, Download } from 'lucide-react';
import PageContainer from '@/components/layout/page-container';
import { getQueryFn } from '@/lib/queryClient';

// Define the director profile type based on our API response
type DirectorProfile = {
  id: number;
  userId: number;
  name: string;
  email: string;
  bio: string | null;
  location: string | null;
  website: string | null;
  reelUrl: string | null;
  profileImageUrl: string | null;
  experienceLevel: string | null;
  instagramUrl: string | null;
  clients?: string[];
  portfolio: DirectorPortfolioItem[];
  tags: DirectorTag[];
};

type DirectorPortfolioItem = {
  id: number;
  title: string;
  description?: string;
  imageUrl?: string;
  videoUrl?: string;
  clientName?: string;
  year?: number;
};

type DirectorTag = {
  id: number;
  name: string;
  category: string;
  type: string;
};

const DirectorShowcase = () => {
  const { id } = useParams();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState('portfolio');

  const {
    data: director,
    isLoading,
    error,
  } = useQuery<DirectorProfile>({
    queryKey: [`/api/directors/${id}`],
    queryFn: getQueryFn({}),
  });

  if (isLoading) {
    return (
      <PageContainer>
        <div className="py-12">
          <div className="max-w-6xl mx-auto px-4">
            <div className="flex flex-col md:flex-row gap-8">
              <div className="w-full md:w-1/3">
                <Skeleton className="h-64 w-full rounded-xl" />
                <Skeleton className="h-8 w-3/4 mt-4" />
                <Skeleton className="h-4 w-1/2 mt-2" />
                <Skeleton className="h-4 w-5/6 mt-2" />
                <Skeleton className="h-4 w-2/3 mt-2" />
              </div>
              <div className="w-full md:w-2/3">
                <Skeleton className="h-12 w-2/3" />
                <Skeleton className="h-4 w-full mt-4" />
                <Skeleton className="h-4 w-full mt-2" />
                <Skeleton className="h-4 w-3/4 mt-2" />
                <div className="grid grid-cols-2 gap-4 mt-6">
                  <Skeleton className="h-32 w-full rounded-lg" />
                  <Skeleton className="h-32 w-full rounded-lg" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </PageContainer>
    );
  }

  if (error || !director) {
    toast({
      title: 'Error',
      description: 'Could not load director profile. Please try again later.',
      variant: 'destructive',
    });
    return (
      <PageContainer>
        <div className="py-12 text-center">
          <h1 className="text-2xl font-bold">Failed to load director profile</h1>
          <p className="mt-2 text-muted-foreground">
            {error instanceof Error ? error.message : 'An unknown error occurred'}
          </p>
        </div>
      </PageContainer>
    );
  }

  // Group tags by category
  const tagsByCategory: Record<string, DirectorTag[]> = director.tags.reduce(
    (acc: Record<string, DirectorTag[]>, tag: DirectorTag) => {
      const category = tag.category.toLowerCase();
      if (!acc[category]) {
        acc[category] = [];
      }
      acc[category].push(tag);
      return acc;
    },
    {}
  );

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase();
  };

  return (
    <PageContainer>
      <div className="py-12">
        <div className="max-w-6xl mx-auto px-4">
          {/* Hero section */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-16">
            {/* Left column - Profile Photo & Contact */}
            <div className="space-y-6">
              <div className="aspect-square w-full overflow-hidden rounded-xl bg-muted flex items-center justify-center relative group">
                {director.profileImageUrl ? (
                  <Avatar className="w-full h-full rounded-xl">
                    <AvatarImage src={director.profileImageUrl} alt={director.name} className="object-cover" />
                    <AvatarFallback className="text-5xl">{getInitials(director.name)}</AvatarFallback>
                  </Avatar>
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-muted rounded-xl">
                    <span className="text-6xl font-semibold text-muted-foreground">{getInitials(director.name)}</span>
                  </div>
                )}
              </div>

              <div>
                <h1 className="text-3xl font-bold">{director.name}</h1>
                {director.location && (
                  <div className="flex items-center mt-2 text-muted-foreground">
                    <MapPin className="h-4 w-4 mr-1" />
                    <span>{director.location}</span>
                  </div>
                )}
              </div>

              <div className="space-y-3">
                {tagsByCategory.style && (
                  <div>
                    <h3 className="text-sm font-medium text-muted-foreground mb-2">Visual Style</h3>
                    <div className="flex flex-wrap gap-2">
                      {tagsByCategory.style.map((tag) => (
                        <Badge key={tag.id} variant="secondary">
                          {tag.name}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                {tagsByCategory.industry && (
                  <div>
                    <h3 className="text-sm font-medium text-muted-foreground mb-2">Industry Experience</h3>
                    <div className="flex flex-wrap gap-2">
                      {tagsByCategory.industry.map((tag) => (
                        <Badge key={tag.id} variant="secondary">
                          {tag.name}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <Button className="w-full" size="lg">
                  <Mail className="h-4 w-4 mr-2" />
                  Contact for Booking
                </Button>
                <Button variant="outline" className="w-full">
                  <Download className="h-4 w-4 mr-2" />
                  Download Press Kit
                </Button>
              </div>

              {/* Links and social media */}
              <div className="space-y-3">
                {director.website && (
                  <a
                    href={director.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center text-sm hover:underline text-muted-foreground hover:text-foreground"
                  >
                    <ExternalLink className="h-4 w-4 mr-2" />
                    Portfolio Website
                  </a>
                )}
                {director.instagramUrl && (
                  <a
                    href={director.instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center text-sm hover:underline text-muted-foreground hover:text-foreground"
                  >
                    <Instagram className="h-4 w-4 mr-2" />
                    Instagram
                  </a>
                )}
              </div>
            </div>

            {/* Right column - Main Content */}
            <div className="md:col-span-2">
              {director.reelUrl && (
                <div className="mb-8">
                  <div className="aspect-video w-full rounded-xl overflow-hidden bg-black relative group">
                    <iframe
                      src={director.reelUrl.replace('vimeo.com', 'player.vimeo.com/video')}
                      className="absolute inset-0 w-full h-full"
                      frameBorder="0"
                      allow="autoplay; fullscreen; picture-in-picture"
                      allowFullScreen
                    ></iframe>
                  </div>
                </div>
              )}

              {/* Biography */}
              <div className="mt-8">
                <h2 className="text-2xl font-bold mb-4">About {director.name}</h2>
                <div className="prose prose-sm max-w-none">
                  {director.bio ? (
                    <p>{director.bio}</p>
                  ) : (
                    <p className="text-muted-foreground italic">Biography information not available.</p>
                  )}
                </div>

                {director.experienceLevel && (
                  <div className="flex items-center mt-4 px-4 py-3 bg-muted rounded-lg">
                    <Award className="h-5 w-5 text-primary mr-2" />
                    <span className="font-medium">{director.experienceLevel} Director</span>
                  </div>
                )}
              </div>

              {/* Portfolio Tabs */}
              <div className="mt-12">
                <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                  <TabsList className="w-full grid grid-cols-3 mb-8">
                    <TabsTrigger value="portfolio">Portfolio</TabsTrigger>
                    <TabsTrigger value="featured">Featured Work</TabsTrigger>
                    <TabsTrigger value="clients">Clients</TabsTrigger>
                  </TabsList>

                  <TabsContent value="portfolio" className="space-y-6">
                    {director.portfolio && director.portfolio.length > 0 ? (
                      <div className="grid grid-cols-2 gap-6">
                        {director.portfolio.map((item: DirectorPortfolioItem) => (
                          <div key={item.id} className="group cursor-pointer">
                            <div className="aspect-video rounded-lg overflow-hidden bg-muted">
                              {item.imageUrl ? (
                                <img
                                  src={item.imageUrl}
                                  alt={item.title}
                                  className="w-full h-full object-cover transition-all group-hover:scale-105"
                                />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center">
                                  <Play className="h-12 w-12 text-muted-foreground/50" />
                                </div>
                              )}
                            </div>
                            <h3 className="font-medium mt-3">{item.title}</h3>
                            {item.clientName && (
                              <p className="text-sm text-muted-foreground">
                                {item.clientName} {item.year && <span>• {item.year}</span>}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-12">
                        <p className="text-muted-foreground">No portfolio items available.</p>
                      </div>
                    )}
                  </TabsContent>

                  <TabsContent value="featured" className="space-y-8">
                    {director.portfolio && director.portfolio.length > 0 ? (
                      <div className="space-y-12">
                        {director.portfolio.slice(0, 2).map((item: DirectorPortfolioItem) => (
                          <div key={item.id} className="space-y-4">
                            <div className="aspect-video rounded-lg overflow-hidden bg-muted">
                              {item.imageUrl ? (
                                <img src={item.imageUrl} alt={item.title} className="w-full h-full object-cover" />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center">
                                  <Play className="h-16 w-16 text-muted-foreground/50" />
                                </div>
                              )}
                            </div>
                            <div>
                              <h3 className="text-xl font-bold">{item.title}</h3>
                              {item.clientName && (
                                <p className="text-sm text-muted-foreground">
                                  {item.clientName} {item.year && <span>• {item.year}</span>}
                                </p>
                              )}
                              {item.description && <p className="mt-2">{item.description}</p>}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-12">
                        <p className="text-muted-foreground">No featured works available.</p>
                      </div>
                    )}
                  </TabsContent>

                  <TabsContent value="clients">
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                      {director.clients ? (
                        director.clients.map((client: string, index: number) => (
                          <div key={index} className="bg-muted rounded-md p-4 text-center">
                            <span className="font-medium">{client}</span>
                          </div>
                        ))
                      ) : (
                        <div className="col-span-3 text-center py-12">
                          <p className="text-muted-foreground">No client information available.</p>
                        </div>
                      )}
                    </div>
                  </TabsContent>
                </Tabs>
              </div>
            </div>
          </div>

          {/* Call to action */}
          <div className="mt-20 text-center">
            <h2 className="text-2xl font-bold">Ready to work with {director.name}?</h2>
            <p className="mt-2 text-muted-foreground max-w-xl mx-auto">
              Start your project today and bring your vision to life with one of our exceptional directors.
            </p>
            <div className="mt-6 flex flex-col sm:flex-row justify-center gap-4">
              <Button size="lg" className="font-medium">
                Contact for Booking
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
              <Button variant="outline" size="lg">
                View All Directors
              </Button>
            </div>
          </div>
        </div>
      </div>
    </PageContainer>
  );
};

export default DirectorShowcase;