import React from 'react';
import { useParams, Link } from 'wouter';
import { useQuery } from '@tanstack/react-query';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import { ExternalLink } from 'lucide-react';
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

const PortfolioItem = ({ item }: { item: DirectorPortfolioItem }) => (
  <div className="group cursor-pointer">
    <div className="aspect-video overflow-hidden bg-black">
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

const DirectorShowcase = () => {
  const { id } = useParams();
  const { toast } = useToast();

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

  return (
    <PageContainer>
      <div className="py-12">
        <div className="max-w-6xl mx-auto px-4">
          {/* Director Name as page title */}
          <h1 className="text-5xl md:text-6xl font-bold tracking-wider uppercase text-center mb-16">{director.name}</h1>
          
          {/* Featured Reel if available */}
          {director.reelUrl && (
            <div className="mb-16">
              <div className="aspect-video w-full overflow-hidden bg-black">
                <iframe
                  src={director.reelUrl.replace('vimeo.com', 'player.vimeo.com/video')}
                  className="w-full h-full"
                  frameBorder="0"
                  allow="autoplay; fullscreen; picture-in-picture"
                  allowFullScreen
                ></iframe>
              </div>
            </div>
          )}
          
          {/* Portfolio Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-12 mb-16">
            {portfolioItems.map((item) => (
              <PortfolioItem key={item.id} item={item} />
            ))}
          </div>
          
          {/* Bio and Specialties */}
          <div className="max-w-3xl mx-auto mb-16">
            {director.bio && (
              <div className="prose prose-lg mx-auto mb-10">
                <p className="text-lg leading-relaxed text-center">{director.bio}</p>
              </div>
            )}
            
            {director.tags && director.tags.length > 0 && (
              <div className="mt-10">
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