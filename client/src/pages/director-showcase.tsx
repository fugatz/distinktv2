import React, { useState } from 'react';
import { useParams, Link } from 'wouter';
import { useQuery } from '@tanstack/react-query';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import { ExternalLink, Play } from 'lucide-react';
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

// Helper to determine if an item's image/video is vertical format
const isVerticalFormat = (item: DirectorPortfolioItem): boolean => {
  // For real implementation, we'd check the actual dimensions or add a format flag to the schema
  // For now, using a simple logic check. This would typically be stored in the database.
  return item.title?.toLowerCase().includes('vertical') || 
         item.title?.toLowerCase().includes('social') || 
         item.title?.toLowerCase().includes('portrait') ||
         false;
};

const PortfolioItem = ({ item, onClick }: { item: DirectorPortfolioItem, onClick?: () => void }) => {
  const isVertical = isVerticalFormat(item);
  
  return (
    <div className="group cursor-pointer" onClick={onClick}>
      <div className={`overflow-hidden bg-black ${isVertical ? 'aspect-[9/16] md:aspect-[9/16]' : 'aspect-video'}`}>
        {item.imageUrl ? (
          <img 
            src={item.imageUrl} 
            alt={item.title} 
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" 
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gray-900">
          </div>
        )}
      </div>
      <div className="mt-3 text-center">
        <h3 className="uppercase tracking-wider text-sm font-medium">{item.title}</h3>
      </div>
    </div>
  );
};

const DirectorShowcase = () => {
  const { id } = useParams();
  const { toast } = useToast();
  const [activeVideoIndex, setActiveVideoIndex] = useState<number | null>(null);

  const {
    data: director,
    isLoading,
    error,
  } = useQuery<DirectorProfile>({
    queryKey: [`/api/directors/${id}`],
    queryFn: getQueryFn({ on401: 'returnNull' }),
  });

  if (isLoading) {
    return (
      <PageContainer>
        <div className="py-12">
          <div className="max-w-6xl mx-auto px-4">
            <Skeleton className="h-20 w-3/4 mx-auto mb-12" />
            <div className="grid grid-cols-2 gap-6">
              <Skeleton className="aspect-video w-full" />
              <Skeleton className="aspect-video w-full" />
              <Skeleton className="aspect-video w-full" />
              <Skeleton className="aspect-video w-full" />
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

  // Create portfolio items
  const portfolioItems = director.portfolio || [];
  
  // Hero video thumbnails - Using existing portfolio items or adding placeholders when needed
  const heroItems = [...portfolioItems];
  if (heroItems.length < 5) {
    // Fill with placeholder items
    const placeholderCount = 5 - heroItems.length;
    for (let i = 0; i < placeholderCount; i++) {
      heroItems.push({
        id: 1000 + i,
        title: `Project ${i+1}`,
        imageUrl: director.profileImageUrl || undefined
      });
    }
  }

  return (
    <PageContainer>
      <div className="py-12">
        <div className="max-w-6xl mx-auto px-4">
          {/* Director Name and Brief Bio */}
          <div className="text-center mb-16">
            <h1 className="text-5xl md:text-6xl font-bold tracking-wider uppercase mb-6">{director.name}</h1>
            {director.location && (
              <p className="text-muted-foreground text-sm uppercase tracking-wider mb-4">{director.location}</p>
            )}
            {director.bio && (
              <div className="max-w-2xl mx-auto">
                <p className="text-base leading-relaxed">{director.bio.split('.')[0]}.</p>
              </div>
            )}
          </div>
          
          {/* Hero Section with Image Grid and Video */}
          <div className="mb-20">
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-4">
              {heroItems.slice(0, 6).map((item, index) => {
                const isVertical = isVerticalFormat(item);
                return (
                  <div 
                    key={item.id}
                    onClick={() => setActiveVideoIndex(index)}
                    className={`${isVertical ? 'aspect-[9/16]' : 'aspect-video'} 
                                bg-black overflow-hidden relative cursor-pointer group
                                ${isVertical ? 'col-span-1' : 'col-span-1 md:col-span-1'}`}
                  >
                    {item.imageUrl ? (
                      <>
                        <img 
                          src={item.imageUrl} 
                          alt={item.title} 
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                        <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                          <Play className="w-8 h-8 md:w-12 md:h-12 text-white" />
                        </div>
                      </>
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-gray-900 group-hover:bg-gray-800 transition-colors">
                        <Play className="w-8 h-8 md:w-10 md:h-10 text-white/30 group-hover:text-white/50 transition-colors" />
                      </div>
                    )}
                    <div className="absolute bottom-0 left-0 right-0 p-1 md:p-2 bg-gradient-to-t from-black/80 to-black/0">
                      <p className="text-white text-[10px] md:text-xs text-center uppercase tracking-wider">{item.title}</p>
                    </div>
                  </div>
                );
              })}
            </div>
            
            {activeVideoIndex !== null ? (
              <div className={`${isVerticalFormat(heroItems[activeVideoIndex]) ? 'mx-auto max-w-sm' : 'w-full'} overflow-hidden bg-black`}>
                <div className={isVerticalFormat(heroItems[activeVideoIndex]) ? 'aspect-[9/16]' : 'aspect-video'}>
                  <iframe
                    src={(heroItems[activeVideoIndex]?.videoUrl || director.reelUrl || '').replace('vimeo.com', 'player.vimeo.com/video')}
                    className="w-full h-full"
                    frameBorder="0"
                    allow="autoplay; fullscreen; picture-in-picture"
                    allowFullScreen
                  ></iframe>
                </div>
              </div>
            ) : director.reelUrl ? (
              <div className={`${isVerticalFormat(portfolioItems[0]) ? 'mx-auto max-w-sm' : 'w-full'} overflow-hidden bg-black`}>
                <div className={isVerticalFormat(portfolioItems[0]) ? 'aspect-[9/16]' : 'aspect-video'}>
                  <iframe
                    src={director.reelUrl.replace('vimeo.com', 'player.vimeo.com/video')}
                    className="w-full h-full"
                    frameBorder="0"
                    allow="autoplay; fullscreen; picture-in-picture"
                    allowFullScreen
                  ></iframe>
                </div>
              </div>
            ) : (
              <div className="aspect-video w-full flex items-center justify-center bg-gray-900">
                <p className="text-white/50">Select a video to play</p>
              </div>
            )}
          </div>
          
          {/* Portfolio Grid - Additional Works */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-x-8 gap-y-12 mb-16">
            {portfolioItems.slice(6).map((item) => {
              const isVertical = isVerticalFormat(item);
              return (
                <div key={item.id} className={isVertical ? 'col-span-1' : 'col-span-1 md:col-span-2'}>
                  <PortfolioItem 
                    item={item} 
                    onClick={() => {
                      // Find the index in the original array
                      const idx = portfolioItems.findIndex(p => p.id === item.id);
                      if (idx >= 0) {
                        setActiveVideoIndex(idx);
                        // Scroll to player
                        window.scrollTo({
                          top: 0,
                          behavior: 'smooth'
                        });
                      }
                    }}
                  />
                </div>
              );
            })}
          </div>
          
          {/* Specialties */}
          <div className="max-w-3xl mx-auto mb-16">
            {director.tags && director.tags.length > 0 && (
              <div>
                <h3 className="text-sm uppercase tracking-wide text-muted-foreground text-center mb-4">Specialties</h3>
                <div className="flex flex-wrap justify-center gap-2">
                  {director.tags.map((tag) => (
                    <Badge key={tag.id} variant="secondary" className="text-xs">
                      {tag.name}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </div>
          
          {/* Contact */}
          <div className="text-center max-w-xl mx-auto mb-20">
            <h2 className="text-2xl font-medium mb-6">Work with {director.name}</h2>
            <p className="text-muted-foreground mb-8">
              For booking inquiries or more information about {director.name}'s work, 
              please contact our representation team.
            </p>
            
            <div className="space-y-6">
              <div>
                <Button size="lg" className="min-w-[200px]">Contact for Booking</Button>
              </div>
              
              {director.website && (
                <p className="text-sm">
                  <a 
                    href={director.website} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="text-muted-foreground hover:text-foreground transition-colors flex items-center justify-center"
                  >
                    Visit Director's Website
                    <ExternalLink className="h-3 w-3 ml-1" />
                  </a>
                </p>
              )}
              
              {director.location && (
                <p className="text-sm text-muted-foreground">Based in {director.location}</p>
              )}
            </div>
          </div>
          
          {/* Back to Directors Link */}
          <div className="text-center">
            <Link href="/">
              <a className="text-sm text-muted-foreground hover:text-foreground transition-colors inline-block">
                ← Back to All Directors
              </a>
            </Link>
          </div>
        </div>
      </div>
    </PageContainer>
  );
};

export default DirectorShowcase;