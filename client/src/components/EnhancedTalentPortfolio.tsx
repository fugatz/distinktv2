import React, { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import ContactForm from './portfolio/ContactForm';
import { TikTokIntegration } from './creator/tiktok-integration';

// Type definitions
interface EnhancedDirectorPortfolioItem {
  id: number;
  title: string;
  description?: string;
  imageUrl?: string;
  videoUrl?: string;
  year?: string;
  client?: string;
  hasVideo?: boolean;
  engagementMetrics?: {
    views?: number;
    likes?: number;
    shares?: number;
  };
}

interface EnhancedCreatorPortfolioItem {
  id: number;
  title: string;
  description?: string;
  imageUrl?: string;
  videoUrl?: string;
  platform?: string;
  formattedEngagementRate?: string;
  platformIcon?: string;
}

interface EditorPortfolioItem {
  id: number;
  title: string;
  description?: string;
  imageUrl?: string;
  videoUrl?: string;
  software?: string;
  genre?: string;
}

interface PhotographerPortfolioItem {
  id: number;
  title: string;
  description?: string;
  imageUrl?: string;
  category?: string;
  equipment?: string;
}

interface BaseTalentData {
  id: number;
  name: string;
  talentType: 'director' | 'creator' | 'editor' | 'photographer';
  bio?: string;
  extendedBio?: string;
  pressContent?: string;
  contactInfo?: string;
  website?: string;
  photoUrl?: string;
}

interface DirectorData extends BaseTalentData {
  talentType: 'director';
  profile: any;
  portfolioItems: EnhancedDirectorPortfolioItem[];
}

interface CreatorData extends BaseTalentData {
  talentType: 'creator';
  profile: any;
  portfolioItems: EnhancedCreatorPortfolioItem[];
  filterFacets?: {
    categories: Array<{ value: string; count: number }>;
    platforms: Array<{ value: string; count: number }>;
    niches: Array<{ value: string; count: number }>;
  };
  analytics?: {
    totalViews: number;
    totalEngagement: number;
    avgEngagementRate: number;
  };
}

interface EditorData extends BaseTalentData {
  talentType: 'editor';
  profile: any;
  portfolioItems: EditorPortfolioItem[];
}

interface PhotographerData extends BaseTalentData {
  talentType: 'photographer';
  profile: any;
  portfolioItems: PhotographerPortfolioItem[];
}

type TalentData = DirectorData | CreatorData | EditorData | PhotographerData;

interface EnhancedTalentPortfolioProps {
  talentId: number;
  talentType: 'director' | 'creator' | 'editor' | 'photographer';
  className?: string;
}

// Robust helper to convert unknown input to string array (per debugging guide)
const toStringArray = (v: unknown): string[] => {
  if (!v) return [];
  const arr = Array.isArray(v) ? v : typeof v === 'object' ? Object.values(v as any) : [v];
  return arr
    .map((x) => (typeof x === 'string' ? x : (x && typeof x === 'object' && 'value' in x ? (x as any).value : String(x))))
    .filter((s): s is string => !!s && typeof s === 'string');
};

// Safe text helper - ensures any value is rendered as a string
const safeText = (v: any): string => {
  if (typeof v === 'string') return v;
  if (Array.isArray(v)) return v.join(', ');
  if (v != null) return String(v);
  return '';
};

// Validate URL is safe for iframe src
const isSafeUrl = (s: any): boolean => {
  if (typeof s !== 'string') return false;
  try {
    const url = new URL(s);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
};

const EnhancedTalentPortfolio: React.FC<EnhancedTalentPortfolioProps> = ({
  talentId,
  talentType,
  className = ''
}) => {
  console.log('🚀 EnhancedTalentPortfolio mounting:', { talentId, talentType });
  
  const [selectedVideo, setSelectedVideo] = useState<any>(null);
  const [selectedImageIndex, setSelectedImageIndex] = useState<number | null>(null);
  const [imageGallery, setImageGallery] = useState<any[]>([]);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [activeSection, setActiveSection] = useState<'portfolio' | 'bio' | 'contact'>('portfolio');
  const [isContactModalOpen, setIsContactModalOpen] = useState(false);

  // Query for talent data - explicit queryFn to prevent runtime errors
  const url = `/api/public/${talentType}s/${talentId}/portfolio`;
  const { data: rawApiResponse, isLoading, error } = useQuery<any>({
    queryKey: [url],
    queryFn: async () => {
      const r = await fetch(url, { credentials: "same-origin" });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return r.json();
    },
    enabled: !!talentId && !!talentType
  });

  // 🎯 SIMPLIFIED: No useMemo - React Query already caches the data
  // Process rawApiResponse directly without memo (React Query already caches it)
  let talentData: any = null;
  let categories: string[] = ['All'];
  let platforms: string[] = [];
  let niches: string[] = [];

  if (rawApiResponse) {
    // Extract portfolio items
    let portfolioItems = rawApiResponse.portfolioItems || (Array.isArray(rawApiResponse) ? rawApiResponse : []);
    
    // Transform portfolio items
    const transformedItems = (Array.isArray(portfolioItems) ? portfolioItems : []).map((item: any) => ({
      ...item,
      videoUrl: item.contentUrl || item.videoUrl,
      embedUrl: item.embedCode || item.embedUrl,
      embedCode: item.embedCode,
      platform: item.platform
    }));
    
    // Build talent data object
    talentData = {
      id: rawApiResponse.id,
      name: rawApiResponse.name,
      talentType: rawApiResponse.talentType,
      photoUrl: rawApiResponse.photoUrl,
      bio: rawApiResponse.bio,
      website: rawApiResponse.website,
      portfolioItems: transformedItems,
      extendedBio: rawApiResponse.extendedBio,
      email: rawApiResponse.email,
      phone: rawApiResponse.phone,
      location: rawApiResponse.location,
      reelUrl: rawApiResponse.reelUrl,
      platformOrder: rawApiResponse.platformOrder
    };
    
    // Extract filter facets if they exist
    if (rawApiResponse.filterFacets) {
      if (rawApiResponse.filterFacets.categories) {
        const cats = toStringArray(rawApiResponse.filterFacets.categories);
        categories = ['All', ...cats];
      }
      if (rawApiResponse.filterFacets.platforms) {
        platforms = toStringArray(rawApiResponse.filterFacets.platforms);
      }
      if (rawApiResponse.filterFacets.niches) {
        niches = toStringArray(rawApiResponse.filterFacets.niches);
      }
    }
  }

  // Debug: Log public portfolio image data
  React.useEffect(() => {
    if (talentData) {
      console.log('🔍 Public Portfolio Image Debug:', {
        talentId: talentData.id,
        talentType: talentData.talentType,
        name: talentData.name,
        photoUrl: talentData.photoUrl,
        apiEndpoint: `/api/public/${talentType}s/${talentId}/portfolio`,
        timestamp: Date.now()
      });
    }
  }, [talentData?.id, talentData?.photoUrl, talentType, talentId]); // 🔥 FIX: Depend on primitives only

  // Keyboard navigation for image gallery
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (selectedImageIndex === null) return;

      if (e.key === 'ArrowLeft' && selectedImageIndex > 0) {
        setSelectedImageIndex(selectedImageIndex - 1);
      } else if (e.key === 'ArrowRight' && selectedImageIndex < imageGallery.length - 1) {
        setSelectedImageIndex(selectedImageIndex + 1);
      } else if (e.key === 'Escape') {
        setSelectedImageIndex(null);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [selectedImageIndex, imageGallery.length]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-gray-900"></div>
          <p className="mt-4 text-gray-600">Loading portfolio...</p>
        </div>
      </div>
    );
  }

  if (error || !talentData) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600">Portfolio not found</p>
        </div>
      </div>
    );
  }

  // 🎯 SIMPLIFIED: Direct filtering without useMemo - React Query already caches the data
  const portfolioItems = talentData?.portfolioItems || [];
  
  // Category-only filtering
  const filteredItems = portfolioItems.filter((item: any) => {
    // Category filter only
    const categoryMatch = selectedCategory === 'All' || 
      (item.category || item.portfolioCategory || 'Uncategorized') === selectedCategory;
    
    return categoryMatch;
  });

  // Group items by platform for creators
  let itemsByPlatform: any = null;
  if (talentType === 'creator') {
    const grouped: Record<string, any[]> = {};
    filteredItems.forEach((item: any) => {
      const platform = (item.platform || 'other').toLowerCase();
      if (!grouped[platform]) {
        grouped[platform] = [];
      }
      grouped[platform].push(item);
    });

    // Sort platforms according to platformOrder if available
    const platformOrder = talentData?.platformOrder || [];
    const orderedPlatforms = platformOrder
      .map((p: string) => p.toLowerCase())
      .filter((p: string) => grouped[p]); // Only include platforms that have items
    
    // Add any remaining platforms not in the order
    const remainingPlatforms = Object.keys(grouped)
      .filter((p) => !orderedPlatforms.includes(p))
      .sort();
    
    const finalOrder = [...orderedPlatforms, ...remainingPlatforms];
    
    itemsByPlatform = {
      grouped,
      order: finalOrder
    };
  }

  // ... rest of the component remains the same ...
  // (The JSX rendering code from line 320 onwards)
  
  // Get role label
  const roleLabel = talentType ? talentType.toUpperCase() : '';

  // Build category counts for navigation
  const categoryCounts: Record<string, number> = {};
  portfolioItems.forEach((item: any) => {
    const cat = item.category || item.portfolioCategory || 'Uncategorized';
    categoryCounts[cat] = (categoryCounts[cat] || 0) + 1;
  });

  // Build navigation items
  const navItems = [
    { label: `ALL (${portfolioItems.length})`, value: 'All', type: 'filter' as const },
    ...Object.keys(categoryCounts).map(cat => ({
      label: `${cat.toUpperCase().replace(/-/g, '-')} (${categoryCounts[cat]})`,
      value: cat,
      type: 'filter' as const
    })),
    { label: 'BIO', value: 'bio', type: 'section' as const },
    { label: 'CONTACT', value: 'contact', type: 'section' as const }
  ];

  return (
    <>
    <div className={`min-h-screen bg-white ${className}`}>
      {/* Centered Hero Header */}
      <div className="bg-white py-12 text-center">
        <h1 className="text-4xl md:text-5xl font-light tracking-widest text-gray-900 mb-2">
          {safeText(talentData.name).toUpperCase()}
        </h1>
        <p className="text-sm tracking-widest text-gray-600">{roleLabel}</p>
      </div>

      {/* Horizontal Text Navigation */}
      <div className="bg-white border-b sticky top-0 z-10">
        <div className="container mx-auto px-4">
          <nav className="flex justify-center items-center gap-8 py-4 flex-wrap">
            {navItems.map((item) => (
              <button
                key={item.value}
                onClick={() => {
                  if (item.type === 'filter') {
                    setSelectedCategory(item.value);
                    setActiveSection('portfolio');
                  } else if (item.value === 'bio') {
                    setActiveSection('bio');
                  } else if (item.value === 'contact') {
                    setIsContactModalOpen(true);
                    setActiveSection('portfolio');
                  }
                }}
                className={`text-sm tracking-wide transition-colors ${
                  (item.type === 'filter' && selectedCategory === item.value && activeSection === 'portfolio') ||
                  (item.type === 'section' && activeSection === item.value)
                    ? 'text-gray-900 font-medium border-b-2 border-gray-900 pb-1'
                    : 'text-gray-500 hover:text-gray-900'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>
        </div>
      </div>

      {/* Portfolio Section */}
      {activeSection === 'portfolio' && (
        <div className="container mx-auto px-4 py-12">
          {filteredItems.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-gray-600">No items found</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-12">
              {filteredItems.map((item: any) => (
                <div
                  key={item.id}
                  className="cursor-pointer group"
                  onClick={() => {
                    if (item.videoUrl || item.embedUrl) {
                      setSelectedVideo(item);
                    } else if (item.imageUrl) {
                      const allImages = filteredItems.filter((i: any) => i.imageUrl);
                      setImageGallery(allImages);
                      setSelectedImageIndex(allImages.findIndex((i: any) => i.id === item.id));
                    }
                  }}
                >
                  {/* Thumbnail */}
                  <div className="relative aspect-video bg-gray-900 overflow-hidden">
                    {item.imageUrl || item.thumbnailUrl ? (
                      <img
                        src={item.imageUrl || item.thumbnailUrl}
                        alt={item.title}
                        className="w-full h-full object-cover group-hover:opacity-90 transition-opacity"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-white text-sm">
                        Video
                      </div>
                    )}
                    {(item.videoUrl || item.embedUrl) && (
                      <div className="absolute inset-0 flex items-center justify-center">
                        <div className="text-white text-sm font-light tracking-widest">
                          Video
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Title - centered below thumbnail */}
                  <h3 className="text-center text-sm text-gray-700 mt-4 px-2">
                    {safeText(item.title)}
                  </h3>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Bio Section */}
      {activeSection === 'bio' && (
        <div className="container mx-auto px-4 py-12 max-w-3xl">
          <div className="text-center mb-8">
            {talentData.photoUrl && (
              <div className="flex justify-center mb-6">
                <div className="w-32 h-32 rounded-full overflow-hidden">
                  <img
                    src={talentData.photoUrl}
                    alt={`${safeText(talentData.name)}`}
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            )}
            <h2 className="text-3xl font-light tracking-wide mb-4">{safeText(talentData.name)}</h2>
          </div>
          
          {talentData.bio && (
            <div className="prose prose-lg mx-auto text-gray-700 mb-8">
              <p className="text-center leading-relaxed">{safeText(talentData.bio)}</p>
            </div>
          )}
          
          {talentData.extendedBio && (
            <div className="prose prose-lg mx-auto text-gray-600 mt-8">
              <p className="leading-relaxed">{safeText(talentData.extendedBio)}</p>
            </div>
          )}

          {talentData.website && (
            <div className="text-center mt-8">
              <a
                href={talentData.website}
                target="_blank"
                rel="noopener noreferrer"
                className="text-gray-600 hover:text-gray-900 underline"
              >
                {talentData.website}
              </a>
            </div>
          )}
        </div>
      )}

    </div>

    {/* Video Modal */}
    {selectedVideo && (
      <div className="fixed inset-0 bg-black bg-opacity-90 flex items-center justify-center z-50 p-4">
        <div className="relative max-w-4xl w-full">
          <button
            onClick={() => setSelectedVideo(null)}
            className="absolute -top-10 right-0 text-white hover:text-gray-300"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
          
          {/* TikTok videos - use embedded player with fallback */}
          {selectedVideo.platform === 'tiktok' || selectedVideo.videoUrl?.includes('tiktok.com') ? (
            <div className="flex flex-col items-center gap-4">
              <div className="w-full max-w-md mx-auto" style={{ aspectRatio: '9/16' }}>
                {(() => {
                  // Only use iframe src when it's a valid URL, not HTML embedCode
                  const tikTokSrc =
                    typeof selectedVideo.embedUrl === 'string' && /^https?:\/\//.test(selectedVideo.embedUrl)
                      ? selectedVideo.embedUrl
                      : (typeof selectedVideo.videoUrl === 'string' ? selectedVideo.videoUrl : undefined);
                  
                  return tikTokSrc ? (
                    <iframe
                      src={tikTokSrc}
                      className="w-full h-full rounded-lg"
                      allowFullScreen
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      sandbox="allow-same-origin allow-scripts allow-popups allow-forms allow-presentation"
                      referrerPolicy="no-referrer-when-downgrade"
                    />
                  ) : (
                    <div className="flex items-center justify-center h-full bg-gray-900 text-white text-sm p-4">
                      This TikTok can't be embedded here. Use "Open on TikTok" below.
                    </div>
                  );
                })()}
              </div>
              <div className="text-center">
                <p className="text-gray-400 text-sm mb-3">Having trouble viewing? TikTok embed may not work on all domains.</p>
                <button
                  onClick={() => {
                    window.open(selectedVideo.videoUrl, '_blank', 'noopener,noreferrer');
                  }}
                  className="bg-white text-black px-6 py-2 rounded-full font-semibold hover:bg-gray-200 transition-colors text-sm"
                >
                  Open on TikTok
                </button>
              </div>
            </div>
          ) : selectedVideo.videoUrl?.includes('vimeo.com') ? (
            /* Vimeo embed */
            <div className="aspect-video bg-black">
              <iframe
                src={selectedVideo.videoUrl.replace('vimeo.com/', 'player.vimeo.com/video/')}
                className="w-full h-full"
                allowFullScreen
              />
            </div>
          ) : selectedVideo.videoUrl?.includes('youtube.com') || selectedVideo.videoUrl?.includes('youtu.be') ? (
            /* YouTube embed */
            <div className="aspect-video bg-black">
              <iframe
                src={selectedVideo.videoUrl.replace('watch?v=', 'embed/').replace('youtu.be/', 'youtube.com/embed/')}
                className="w-full h-full"
                allowFullScreen
              />
            </div>
          ) : (
            /* Generic video embed */
            <div className="aspect-video bg-black">
              <iframe
                src={selectedVideo.videoUrl}
                className="w-full h-full"
                allowFullScreen
              />
            </div>
          )}
        </div>
      </div>
    )}
    {/* Image Gallery Modal */}
    {selectedImageIndex !== null && imageGallery.length > 0 && (
      <div className="fixed inset-0 bg-black bg-opacity-90 flex items-center justify-center z-50">
        <div className="relative max-w-4xl w-full h-full flex items-center justify-center p-4">
          {/* Close Button */}
          <button
            onClick={() => setSelectedImageIndex(null)}
            className="absolute top-4 right-4 text-white hover:text-gray-300 z-10"
          >
            <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>

          {/* Previous Button */}
          {selectedImageIndex > 0 && (
            <button
              onClick={() => setSelectedImageIndex(selectedImageIndex - 1)}
              className="absolute left-4 top-1/2 transform -translate-y-1/2 text-white hover:text-gray-300"
            >
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </button>
          )}

          {/* Next Button */}
          {selectedImageIndex < imageGallery.length - 1 && (
            <button
              onClick={() => setSelectedImageIndex(selectedImageIndex + 1)}
              className="absolute right-4 top-1/2 transform -translate-y-1/2 text-white hover:text-gray-300"
            >
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </button>
          )}

          {/* Image */}
          {(() => {
            const currentItem = imageGallery[selectedImageIndex];
            const imageSrc = currentItem?.imageUrl || 
                             currentItem?.mediaUrls?.primary || 
                             currentItem?.mediaUrls?.thumbnail;
            console.log('Current item in modal:', currentItem);
            console.log('Image src:', imageSrc);
            
            return (
              <img
                src={imageSrc}
                alt={currentItem?.title}
                className="max-w-full max-h-full object-contain"
                onError={(e) => {
                  console.error('Image failed to load:', imageSrc);
                }}
              />
            );
          })()}

          {/* Image Info */}
          <div className="absolute bottom-4 left-4 text-white">
            <h3 className="text-lg font-medium">{imageGallery[selectedImageIndex]?.title}</h3>
            <p className="text-sm opacity-80">
              {selectedImageIndex + 1} of {imageGallery.length}
            </p>
          </div>
        </div>
      </div>
    )}
    {/* Contact Modal */}
    {isContactModalOpen && (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-lg max-w-md w-full max-h-[90vh] overflow-y-auto">
          <div className="p-6">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-semibold">Contact {safeText(talentData.name)}</h2>
              <button
                onClick={() => setIsContactModalOpen(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <ContactForm
              talentId={talentId}
              talentName={talentData.name}
              talentType={talentType}
              onClose={() => setIsContactModalOpen(false)}
            />
          </div>
        </div>
      </div>
    )}
  </>
  );
};

export default EnhancedTalentPortfolio;
