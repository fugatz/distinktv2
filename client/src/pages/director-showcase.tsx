import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'wouter';
import { useQuery } from '@tanstack/react-query';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { ExternalLink, Play, ExternalLinkIcon, Instagram, Mail, Phone, MapPin, FileVideo } from 'lucide-react';
import PageContainer from '@/components/layout/page-container';
import { getQueryFn } from '@/lib/queryClient';
import { PortfolioCategory } from '@shared/schema';

// Define the extended director profile type based on our API response
type DirectorProfile = {
  id: number;
  userId: number;
  name: string;
  email: string;
  bio: string | null;
  extendedBio: string | null;
  pressContent: string | null;
  contactInfo: string | null;
  location: string | null;
  website: string | null;
  reelUrl: string | null;
  photoUrl: string | null;
  experienceLevel: string | null;
  instagramUrl: string | null;
  phoneNumber: string | null;
  clients?: string[];
  portfolio: PortfolioItem[];
  tags: DirectorTag[];
};

type PortfolioItem = {
  id: number;
  title: string;
  description?: string;
  category: PortfolioCategory;
  imageUrl?: string;
  videoUrl?: string;
  thumbnailUrl?: string;
  clientName?: string;
  year?: number;
  featured?: boolean;
  sortOrder?: number;
};

type DirectorTag = {
  id: number;
  name: string;
  category: string;
  type: string;
};

// Helper to determine if an item's image/video is vertical format
const isVerticalFormat = (item: PortfolioItem): boolean => {
  // For real implementation, we'd check the actual dimensions or add a format flag to the schema
  // For now, using a simple logic check. This would typically be stored in the database.
  return item.title?.toLowerCase().includes('vertical') || 
         item.title?.toLowerCase().includes('social') || 
         item.title?.toLowerCase().includes('portrait') ||
         false;
};

const PortfolioItem = ({ item, onClick }: { item: PortfolioItem, onClick?: () => void }) => {
  const isVertical = isVerticalFormat(item);
  
  // Special debug for Le Segarda 2
  if (item.title?.includes("Le Segarda 2") || item.title?.includes("Segarda")) {
    console.warn("FOUND LE SEGARDA 2:", {
      id: item.id,
      title: item.title,
      imageUrl: item.imageUrl ? `[${typeof item.imageUrl}] ${item.imageUrl}` : "undefined",
      thumbnailUrl: item.thumbnailUrl ? `[${typeof item.thumbnailUrl}] ${item.thumbnailUrl}` : "undefined",
      videoUrl: item.videoUrl ? `[${typeof item.videoUrl}] ${item.videoUrl}` : "undefined",
      clientName: item.clientName,
      category: item.category
    });
  }
  
  // Immediately log item info for debugging
  console.log(`ITEM DATA - Portfolio item ${item.id} - ${item.title}:`, {
    thumbnailUrl: item.thumbnailUrl,
    imageUrl: item.imageUrl,
    videoUrl: item.videoUrl,
    category: item.category
  });
  
  // Determine the image source with proper fallback
  const getThumbnailSource = () => {
    // Special case for Le Segarda 2 which has known issues
    if (item.title?.includes("Le Segarda 2") || item.title?.includes("Segarda")) {
      console.warn(`Applying special fix for Le Segarda 2 (${item.id})`);
      
      // Try to find any image URL to use
      if (item.thumbnailUrl && item.thumbnailUrl.trim() !== '') {
        return item.thumbnailUrl;
      }
      if (item.imageUrl && item.imageUrl.trim() !== '') {
        return item.imageUrl;
      }
      
      // If no image URL is found at all, handle by providing a hardcoded placeholder
      // that indicates it's a static item and encourages the user to fix it
      return "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='100%25' height='100%25' viewBox='0 0 24 24' fill='none' stroke='white' stroke-width='1' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect width='18' height='18' x='3' y='3' rx='2' ry='2' fill='%23333'%3E%3C/rect%3E%3Ctext x='12' y='12' font-family='system-ui' font-size='2' fill='white' text-anchor='middle'%3ELe Segarda 2%3C/text%3E%3C/svg%3E";
    }
    
    // First try the thumbnailUrl if it exists and is not empty
    if (item.thumbnailUrl && item.thumbnailUrl.trim() !== '') {
      console.log(`Using thumbnailUrl for item ${item.id}: ${item.thumbnailUrl}`);
      return item.thumbnailUrl;
    }
    
    // Then try the imageUrl if it exists and is not empty
    if (item.imageUrl && item.imageUrl.trim() !== '') {
      console.log(`Using imageUrl for item ${item.id}: ${item.imageUrl}`);
      return item.imageUrl;
    }
    
    // For Vimeo URLs, try a fallback to vumbnail.com if no thumbnails are available
    if (item.videoUrl && item.videoUrl.includes('vimeo.com')) {
      const vimeoId = item.videoUrl.split('/').pop();
      if (vimeoId) {
        const fallbackUrl = `https://vumbnail.com/${vimeoId}.jpg`;
        console.log(`Using vumbnail fallback for item ${item.id}: ${fallbackUrl}`);
        return fallbackUrl;
      }
    }
    
    // Default to null if no valid images are found
    console.log(`No valid image source found for item ${item.id}`);
    return null;
  };
  
  const thumbnailSource = getThumbnailSource();
  const hasValidImage = !!thumbnailSource;
  
  return (
    <div className="group cursor-pointer" onClick={onClick}>
      <div className={`relative overflow-hidden bg-black ${isVertical ? 'aspect-[9/16] md:aspect-[9/16]' : 'aspect-video'}`}>
        {hasValidImage ? (
          <img 
            src={thumbnailSource} 
            alt={item.title}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" 
            onError={(e) => {
              console.error("Image failed to load:", thumbnailSource);
              
              // Special case for Le Segarda 2 with known issues
              if (item.title?.includes("Le Segarda 2") || item.title?.includes("Segarda")) {
                console.warn(`Image error: Providing fixed fallback for Le Segarda 2 (${item.id})`);
                
                // Use a custom placeholder for Le Segarda 2
                e.currentTarget.src = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='100%25' height='100%25' viewBox='0 0 800 450' fill='none'%3E%3Crect width='800' height='450' fill='%23333'/%3E%3Ctext x='400' y='200' font-family='Arial, sans-serif' font-size='32' font-weight='bold' fill='white' text-anchor='middle'%3ELe Segarda 2%3C/text%3E%3Ctext x='400' y='250' font-family='Arial, sans-serif' font-size='20' fill='white' text-anchor='middle'%3EStatic Image%3C/text%3E%3C/svg%3E";
                
                // Set appropriate styling
                e.currentTarget.classList.add("bg-gray-800");
                e.currentTarget.classList.remove("object-cover");
                return;
              }
              
              // For Vimeo videos, try a different fallback if the primary method fails
              if (item.videoUrl && item.videoUrl.includes('vimeo.com')) {
                const vimeoId = item.videoUrl.split('/').pop();
                if (vimeoId) {
                  // Try alternative source if first one fails
                  const alternativeUrl = `https://vumbnail.com/${vimeoId}_large.jpg`;
                  console.log(`Trying alternative vumbnail URL: ${alternativeUrl}`);
                  
                  // Only set if it's different from the current source
                  if (e.currentTarget.src !== alternativeUrl) {
                    e.currentTarget.src = alternativeUrl;
                    return; // Exit early, let the new source load
                  }
                }
              }
              
              // If we get here, all fallbacks have failed
              // Set default placeholder SVG
              e.currentTarget.src = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='100' height='100' viewBox='0 0 24 24' fill='none' stroke='grey' stroke-width='1' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect width='18' height='18' x='3' y='3' rx='2' ry='2'%3E%3C/rect%3E%3Ccircle cx='9' cy='9' r='2'%3E%3C/circle%3E%3Cpath d='m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21'%3E%3C/path%3E%3C/svg%3E";
              
              // Also update styling to make the placeholder more obvious
              e.currentTarget.classList.add("p-8", "bg-gray-800");
              e.currentTarget.classList.remove("object-cover");
            }}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gray-900">
            {/* Placeholder when no image/thumbnail URL is available */}
            {item.videoUrl ? (
              <div className="flex flex-col items-center justify-center text-gray-600">
                <FileVideo className="h-16 w-16 mb-2" />
                <span className="text-xs">Video thumbnail unavailable</span>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center text-gray-600">
                <FileVideo className="h-16 w-16 mb-2" />
                <span className="text-xs">No media available</span>
              </div>
            )}
          </div>
        )}
        {item.videoUrl && (
          <div className="absolute inset-0 bg-black/20 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
            <Play className="w-8 h-8 md:w-12 md:h-12 text-white" />
          </div>
        )}
        
        {/* Category Badge */}
        {item.category && (
          <div className="absolute top-2 left-2">
            <Badge variant="secondary" className="bg-black/70 text-white border-none text-xs">
              {item.category === 'music_videos' ? 'Music Video' : 
               item.category.charAt(0).toUpperCase() + item.category.slice(1).replace(/_/g, ' ')}
            </Badge>
          </div>
        )}
      </div>
      <div className="mt-3">
        <h3 className="uppercase tracking-wider text-sm font-medium">{item.title}</h3>
        {item.clientName && (
          <p className="text-xs text-muted-foreground mt-1">
            {item.clientName} {item.year ? `• ${item.year}` : ''}
          </p>
        )}
      </div>
    </div>
  );
};

// Define tabs available in the director showcase
const TABS = {
  ALL: 'all',
  FEATURES: 'features',
  COMMERCIALS: 'commercials',
  MUSIC_VIDEOS: 'music_videos',
  SHORT_FILMS: 'short_films',
  DOCUMENTARIES: 'documentaries',
  SOCIAL: 'social',
  STILLS: 'stills',
  BIO: 'bio',
  PRESS: 'press',
  CONTACT: 'contact'
} as const;

type TabType = typeof TABS[keyof typeof TABS];

const DirectorShowcase = () => {
  const { id } = useParams();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState<TabType>('commercials');
  const [activeVideoUrl, setActiveVideoUrl] = useState<string | null>(null);

  const {
    data: director,
    isLoading,
    error,
  } = useQuery<DirectorProfile>({
    queryKey: [`/api/directors/${id}`],
    queryFn: getQueryFn({ on401: 'returnNull' }),
  });
  
  // Debug data once loaded
  useEffect(() => {
    if (director) {
      console.log("DIRECTOR SHOWCASE - Director data loaded:", director);
      console.log("DIRECTOR SHOWCASE - Portfolio items total:", director.portfolio.length);
      
      // Log the first few portfolio items to debug thumbnail URLs
      director.portfolio.slice(0, 3).forEach((item, index) => {
        console.log(`DIRECTOR SHOWCASE - Portfolio item ${index}:`, {
          id: item.id,
          title: item.title,
          category: item.category,
          imageUrl: item.imageUrl,
          thumbnailUrl: item.thumbnailUrl,
          videoUrl: item.videoUrl
        });
      });
    }
  }, [director]);

  if (isLoading) {
    return (
      <PageContainer>
        <div className="py-12">
          <div className="max-w-7xl mx-auto px-4">
            <Skeleton className="h-20 w-3/4 mx-auto mb-12" />
            <Skeleton className="h-10 w-full mx-auto mb-8" />
            <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
              <Skeleton className="aspect-video w-full" />
              <Skeleton className="aspect-video w-full" />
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

  // Group portfolio items by category
  const portfolioByCategory = director.portfolio.reduce((acc, item) => {
    const category = item.category || 'other';
    if (!acc[category]) {
      acc[category] = [];
    }
    acc[category].push(item);
    return acc;
  }, {} as Record<string, PortfolioItem[]>);
  
  // Sort each category by sortOrder or id
  Object.keys(portfolioByCategory).forEach(category => {
    portfolioByCategory[category].sort((a, b) => {
      if (a.sortOrder !== undefined && b.sortOrder !== undefined) {
        return a.sortOrder - b.sortOrder;
      }
      return a.id - b.id;
    });
  });
  
  // Get featured items for hero section
  const featuredItems = director.portfolio.filter(item => item.featured).slice(0, 6);
  
  // If not enough featured items, use items from commercials category first, then other categories
  let heroItems = [...featuredItems];
  if (heroItems.length < 1 && portfolioByCategory.commercials?.length > 0) {
    heroItems = portfolioByCategory.commercials.slice(0, 1);
  } else if (heroItems.length < 1 && Object.values(portfolioByCategory).some(items => items.length > 0)) {
    // Find first category with items
    for (const category of ['features', 'music_videos', 'short_films', 'documentaries', 'other'] as const) {
      if (portfolioByCategory[category]?.length > 0) {
        heroItems = portfolioByCategory[category].slice(0, 1);
        break;
      }
    }
  }

  // Set the player's active video URL if null (use first hero item or reel)
  if (activeVideoUrl === null) {
    if (heroItems.length > 0 && heroItems[0].videoUrl) {
      setActiveVideoUrl(heroItems[0].videoUrl);
    } else if (director.reelUrl) {
      setActiveVideoUrl(director.reelUrl);
    }
  }

  const handleItemClick = (videoUrl: string) => {
    setActiveVideoUrl(videoUrl);
    // Scroll to player if necessary
    const playerElement = document.getElementById('video-player');
    if (playerElement) {
      playerElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  // Function to render the content based on active tab
  const renderTabContent = () => {
    switch (activeTab) {
      case 'bio':
        return (
          <div className="prose prose-lg max-w-3xl mx-auto px-4 py-8">
            <h2 className="text-2xl font-semibold mb-4">Biography</h2>
            {director.extendedBio ? (
              <div className="whitespace-pre-line">{director.extendedBio}</div>
            ) : director.bio ? (
              <div className="whitespace-pre-line">{director.bio}</div>
            ) : (
              <p className="text-muted-foreground">No biography available.</p>
            )}
          </div>
        );
      
      case 'press':
        return (
          <div className="prose prose-lg max-w-3xl mx-auto px-4 py-8">
            <h2 className="text-2xl font-semibold mb-4">Press</h2>
            {director.pressContent ? (
              <div className="whitespace-pre-line">{director.pressContent}</div>
            ) : (
              <p className="text-muted-foreground">No press information available.</p>
            )}
          </div>
        );
      
      case 'contact':
        return (
          <div className="max-w-xl mx-auto px-4 py-8">
            <h2 className="text-2xl font-semibold mb-6 text-center">Contact This Director</h2>
            
            <div className="space-y-8">
              <div className="text-center mb-8">
                <p className="mb-4">To protect our directors' privacy, all communications must go through our platform.</p>
                <p className="mb-4">This ensures a seamless experience and helps us track project opportunities while building valuable relationships.</p>
                <div className="flex justify-center mt-6">
                  <Button className="bg-primary hover:bg-primary/90" size="lg">
                    <Mail className="mr-2 h-5 w-5" />
                    Contact via Distinkt.co
                  </Button>
                </div>
              </div>
              
              {director.instagramUrl && (
                <div className="flex justify-center">
                  <a 
                    href={director.instagramUrl} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors"
                  >
                    <Instagram size={18} />
                    <span>Instagram</span>
                  </a>
                </div>
              )}
              
              {director.location && (
                <div className="flex justify-center items-center gap-2 text-muted-foreground">
                  <MapPin size={18} />
                  <span>Based in {director.location}</span>
                </div>
              )}
              
              <div className="pt-4 text-center">
                <Button size="lg" className="min-w-[200px]">Contact for Representation</Button>
              </div>
            </div>
          </div>
        );
      
      default:
        // Portfolio categories (features, commercials, etc.)
        const items = portfolioByCategory[activeTab] || [];
        if (items.length === 0) {
          return (
            <div className="text-center py-16">
              <p className="text-muted-foreground">No {activeTab.replace('_', ' ')} available.</p>
            </div>
          );
        }
        
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 p-4">
            {items.map((item) => (
              <div key={item.id}>
                <PortfolioItem 
                  item={item} 
                  onClick={() => item.videoUrl && handleItemClick(item.videoUrl)}
                />
              </div>
            ))}
          </div>
        );
    }
  };

  // Helper functions for portfolio management
  const hasPortfolioItems = (category: string): boolean => {
    return (portfolioByCategory[category]?.length || 0) > 0;
  };

  const getPortfolioItemsByCategory = (category: string) => {
    return portfolioByCategory[category] || [];
  };
  
  // List of tabs that should be shown
  // First create portfolio category tabs (always include ALL if there are any portfolio items)
  const portfolioCategoryTabs: { id: TabType; label: string }[] = [
    ...(director.portfolio.length > 0 ? [{ id: 'all' as TabType, label: 'ALL' }] : []),
    { id: TABS.FEATURES, label: 'FEATURES' },
    { id: TABS.COMMERCIALS, label: 'COMMERCIALS' },
    { id: TABS.MUSIC_VIDEOS, label: 'MUSIC VIDEOS' },
    { id: TABS.SHORT_FILMS, label: 'SHORT FILMS' },
    { id: TABS.DOCUMENTARIES, label: 'DOCUMENTARIES' },
    { id: TABS.SOCIAL, label: 'SOCIAL' },
    { id: TABS.STILLS, label: 'STILLS' },
  ].filter(tab => tab.id === 'all' || hasPortfolioItems(tab.id));
  
  // Then add the non-portfolio tabs that should always be visible
  const visibleTabs: { id: TabType; label: string }[] = [
    ...portfolioCategoryTabs,
    { id: TABS.BIO, label: 'BIO' },
    { id: TABS.PRESS, label: 'PRESS' },
    { id: TABS.CONTACT, label: 'CONTACT' },
  ];

  return (
    <PageContainer className="bg-white">
      <div className="py-16">
        <div className="max-w-7xl mx-auto px-4">
          {/* Director Name */}
          <div className="text-center mb-12">
            <h1 className="text-5xl md:text-7xl font-bold tracking-wider uppercase">{director.name}</h1>
          </div>
          
          {/* Main Navigation */}
          <div className="mb-8 border-t border-b py-4">
            <div className="flex justify-center overflow-x-auto hide-scrollbar">
              <nav className="flex flex-wrap justify-center gap-x-6 gap-y-2 md:gap-x-12">
                {/* Render tabs in custom order: portfolio categories, then BIO/CONTACT after COMMERCIALS */}
                {portfolioCategoryTabs.map((tab) => (
                  <React.Fragment key={tab.id}>
                    <button
                      onClick={() => setActiveTab(tab.id)}
                      className={cn(
                        "uppercase tracking-wider text-sm font-medium py-1 border-b-2 border-transparent transition-colors whitespace-nowrap",
                        activeTab === tab.id
                          ? "border-black text-black"
                          : "text-gray-500 hover:text-gray-900 hover:border-gray-300"
                      )}
                    >
                      {tab.label}
                    </button>
                    
                    {/* Insert BIO and CONTACT after COMMERCIALS */}
                    {tab.id === TABS.COMMERCIALS && (
                      <>
                        <button
                          onClick={() => setActiveTab(TABS.BIO)}
                          className={cn(
                            "uppercase tracking-wider text-sm font-medium py-1 border-b-2 border-transparent transition-colors whitespace-nowrap",
                            activeTab === TABS.BIO
                              ? "border-black text-black"
                              : "text-gray-500 hover:text-gray-900 hover:border-gray-300"
                          )}
                        >
                          BIO
                        </button>
                        <button
                          onClick={() => setActiveTab(TABS.CONTACT)}
                          className={cn(
                            "uppercase tracking-wider text-sm font-medium py-1 border-b-2 border-transparent transition-colors whitespace-nowrap",
                            activeTab === TABS.CONTACT
                              ? "border-black text-black"
                              : "text-gray-500 hover:text-gray-900 hover:border-gray-300"
                          )}
                        >
                          CONTACT
                        </button>
                      </>
                    )}
                  </React.Fragment>
                ))}
                
                {/* PRESS tab at the end */}
                <button
                  onClick={() => setActiveTab(TABS.PRESS)}
                  className={cn(
                    "uppercase tracking-wider text-sm font-medium py-1 border-b-2 border-transparent transition-colors whitespace-nowrap",
                    activeTab === TABS.PRESS
                      ? "border-black text-black"
                      : "text-gray-500 hover:text-gray-900 hover:border-gray-300"
                  )}
                >
                  PRESS
                </button>
              </nav>
            </div>
          </div>
          
          {/* Hero Video */}
          {activeVideoUrl && (
            <div id="video-player" className="mb-16">
              <div className="overflow-hidden bg-black">
                <div className="aspect-video">
                  <iframe
                    src={activeVideoUrl.replace('vimeo.com', 'player.vimeo.com/video')}
                    className="w-full h-full"
                    frameBorder="0"
                    allow="autoplay; fullscreen; picture-in-picture"
                    allowFullScreen
                  ></iframe>
                </div>
              </div>
            </div>
          )}
          
          {/* Tab Content */}
          <div className="mb-16">
            {renderTabContent()}
          </div>
          
          {/* Back Link */}
          <div className="text-center">
            <Link href="/">
              <div className="text-sm text-muted-foreground hover:text-foreground transition-colors inline-block cursor-pointer">
                ← Back to Platform
              </div>
            </Link>
          </div>
        </div>
      </div>
    </PageContainer>
  );
};

export default DirectorShowcase;