import React, { useState, useEffect, useRef } from 'react';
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

// Helper to create stable string keys for objects
const stableStringify = (obj: any): string => {
  try {
    return JSON.stringify(obj) || 'null';
  } catch {
    return 'null';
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
  const [activeSection, setActiveSection] = useState('portfolio');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedPlatform, setSelectedPlatform] = useState<string | null>(null);
  const [selectedNiche, setSelectedNiche] = useState<string | null>(null);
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

  // 🔥 FIX: Serialize filterFacets to create stable dependency
  const filterFacetsKey = stableStringify(rawApiResponse?.filterFacets);
  const stableFilterFacets = React.useMemo(
    () => rawApiResponse?.filterFacets,
    [filterFacetsKey]
  );

  // 🔥 FIX: Serialize complex objects to create stable dependencies
  const portfolioItemsKey = stableStringify(rawApiResponse?.portfolioItems);
  const platformOrderKey = stableStringify(rawApiResponse?.platformOrder);

  // 🔥 FIX: Transform API response - depend on primitives and stable string keys
  const talentData = React.useMemo(() => {
    if (!rawApiResponse) return null;
    
    console.log('🔍 Raw API Response:', {
      hasFilterFacets: !!rawApiResponse.filterFacets,
      filterFacets: rawApiResponse.filterFacets
    });
    
    // Extract portfolio items - could be in portfolioItems property or be the whole response
    let portfolioItems = rawApiResponse.portfolioItems;
    if (!portfolioItems) {
      // Old format: check if response itself is an array or has items
      portfolioItems = Array.isArray(rawApiResponse) ? rawApiResponse : [];
    }
    
    // Transform portfolio items
    const transformedItems = (Array.isArray(portfolioItems) ? portfolioItems : []).map((item: any) => ({
      ...item,
      // Map contentUrl to videoUrl for video content
      videoUrl: item.contentUrl || item.videoUrl,
      // Use embedCode for embedded players (TikTok)
      embedUrl: item.embedCode || item.embedUrl,
      // Preserve other fields
      embedCode: item.embedCode,
      platform: item.platform
    }));
    
    // Return complete data object WITHOUT normalized facets (extracted separately below)
    const result: any = {
      id: rawApiResponse.id,
      name: rawApiResponse.name,
      talentType: rawApiResponse.talentType,
      photoUrl: rawApiResponse.photoUrl,
      bio: rawApiResponse.bio,
      website: rawApiResponse.website,
      portfolioItems: transformedItems
    };
    
    // Add optional fields only if they exist
    if (rawApiResponse.extendedBio) result.extendedBio = rawApiResponse.extendedBio;
    if (rawApiResponse.email) result.email = rawApiResponse.email;
    if (rawApiResponse.phone) result.phone = rawApiResponse.phone;
    if (rawApiResponse.location) result.location = rawApiResponse.location;
    if (rawApiResponse.reelUrl) result.reelUrl = rawApiResponse.reelUrl;
    if (Array.isArray(rawApiResponse.platformOrder)) result.platformOrder = rawApiResponse.platformOrder;
    
    console.log('🎯 Final talentData:', result);
    return result;
  }, [
    // 🔥 FIX: Depend only on primitive values that actually change
    rawApiResponse?.id,
    rawApiResponse?.name,
    rawApiResponse?.talentType,
    rawApiResponse?.photoUrl,
    rawApiResponse?.bio,
    rawApiResponse?.website,
    rawApiResponse?.extendedBio,
    rawApiResponse?.email,
    rawApiResponse?.phone,
    rawApiResponse?.location,
    rawApiResponse?.reelUrl,
    // Use stable string keys for complex objects (created outside useMemo)
    portfolioItemsKey,
    platformOrderKey
  ]);
  
  // Extract normalized facets separately using stableFilterFacets
  const categories = React.useMemo(() => {
    if (!stableFilterFacets?.categories) return ['All'];
    const cats = toStringArray(stableFilterFacets.categories);
    return ['All', ...cats];
  }, [stableFilterFacets]);
  
  const platforms = React.useMemo(() => {
    if (!stableFilterFacets?.platforms) return [];
    return toStringArray(stableFilterFacets.platforms);
  }, [stableFilterFacets]);
  
  const niches = React.useMemo(() => {
    if (!stableFilterFacets?.niches) return [];
    return toStringArray(stableFilterFacets.niches);
  }, [stableFilterFacets]);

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

  // 🔥 FIX: Stabilize portfolioItems array with string key
  const portfolioItemsArrayKey = stableStringify(talentData?.portfolioItems);
  const stablePortfolioItems = React.useMemo(
    () => talentData?.portfolioItems || [],
    [portfolioItemsArrayKey]
  );

  // Multi-dimensional filtering: category + platform + niche (conjunctive)
  const filteredItems = React.useMemo(() => {
    return stablePortfolioItems.filter((item: any) => {
      // Category filter
      const categoryMatch = selectedCategory === 'All' || 
        (item.category || item.portfolioCategory || 'Uncategorized') === selectedCategory;
      
      // Platform filter
      const platformMatch = !selectedPlatform || item.platform === selectedPlatform;
      
      // Niche filter - defensive contentTags check
      const tags = Array.isArray(item.contentTags) ? item.contentTags : [];
      const nicheMatch = !selectedNiche || tags.includes(selectedNiche);
      
      return categoryMatch && platformMatch && nicheMatch;
    });
  }, [stablePortfolioItems, selectedCategory, selectedPlatform, selectedNiche]); // 🔥 FIX: Use stable reference

  // Group items by platform for creators
  const itemsByPlatform = React.useMemo(() => {
    if (talentType !== 'creator') return null;
    
    // Group items by platform
    const grouped: Record<string, any[]> = {};
    filteredItems.forEach((item: any) => {
      const platform = (item.platform || 'other').toLowerCase();
      if (!grouped[platform]) {
        grouped[platform] = [];
      }
      grouped[platform].push(item);
    });

    // Sort platforms according to platformOrder if available
    const platformOrder = talentData.platformOrder || [];
    const orderedPlatforms = platformOrder
      .map((p: string) => p.toLowerCase())
      .filter((p: string) => grouped[p]); // Only include platforms that have items
    
    // Add any remaining platforms not in the order
    const remainingPlatforms = Object.keys(grouped)
      .filter((p) => !orderedPlatforms.includes(p))
      .sort();
    
    const finalOrder = [...orderedPlatforms, ...remainingPlatforms];
    
    return {
      grouped,
      order: finalOrder
    };
  }, [filteredItems, talentData.platformOrder, talentType]);

  // ... rest of the component remains the same ...
  // (The JSX rendering code from line 320 onwards)
  
  return (
    <>
    <div className={`min-h-screen bg-gray-100 ${className}`}>
      {/* Navigation */}
      <div className="bg-white border-b sticky top-0 z-10">
        <div className="container mx-auto px-4">
          <div className="flex justify-between items-center py-4">
            <div className="flex space-x-8">
              <button
                onClick={() => setActiveSection('portfolio')}
                className={`pb-2 border-b-2 transition-colors ${
                  activeSection === 'portfolio'
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-600 hover:text-gray-900'
                }`}
              >
                Portfolio
              </button>
              <button
                onClick={() => setActiveSection('bio')}
                className={`pb-2 border-b-2 transition-colors ${
                  activeSection === 'bio'
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-600 hover:text-gray-900'
                }`}
              >
                Bio
              </button>
            </div>
            <button
              onClick={() => setIsContactModalOpen(true)}
              className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors"
            >
              Contact
            </button>
          </div>
        </div>
      </div>

      {/* Hero Section */}
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white py-16">
        <div className="container mx-auto px-4">
          <h1 className="text-4xl md:text-5xl font-bold mb-4">{safeText(talentData.name)}</h1>
          <p className="text-xl opacity-90">{safeText(talentData.bio)}</p>
          {talentData.website && (
            <a
              href={talentData.website}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block mt-4 text-white underline hover:no-underline"
            >
              {talentData.website}
            </a>
          )}
        </div>
      </div>

      {/* Portfolio Section */}
      {activeSection === 'portfolio' && (
        <div className="container mx-auto px-4 py-8">
          {/* Filters */}
          {(categories.length > 1 || platforms.length > 0 || niches.length > 0) && (
            <div className="mb-8 space-y-4">
              {/* Category Filter */}
              {categories.length > 1 && (
                <div className="flex flex-wrap gap-2">
                  {categories.map((cat) => (
                    <button
                      key={cat}
                      onClick={() => setSelectedCategory(cat)}
                      className={`px-4 py-2 rounded-lg transition-colors ${
                        selectedCategory === cat
                          ? 'bg-blue-600 text-white'
                          : 'bg-white text-gray-700 hover:bg-gray-100'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              )}
              
              {/* Platform Filter for Creators */}
              {talentType === 'creator' && platforms.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => setSelectedPlatform(null)}
                    className={`px-4 py-2 rounded-lg transition-colors ${
                      !selectedPlatform
                        ? 'bg-green-600 text-white'
                        : 'bg-white text-gray-700 hover:bg-gray-100'
                    }`}
                  >
                    All Platforms
                  </button>
                  {platforms.map((platform) => (
                    <button
                      key={platform}
                      onClick={() => setSelectedPlatform(platform)}
                      className={`px-4 py-2 rounded-lg transition-colors ${
                        selectedPlatform === platform
                          ? 'bg-green-600 text-white'
                          : 'bg-white text-gray-700 hover:bg-gray-100'
                      }`}
                    >
                      {platform}
                    </button>
                  ))}
                </div>
              )}
              
              {/* Niche Filter */}
              {niches.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => setSelectedNiche(null)}
                    className={`px-4 py-2 rounded-lg transition-colors ${
                      !selectedNiche
                        ? 'bg-purple-600 text-white'
                        : 'bg-white text-gray-700 hover:bg-gray-100'
                    }`}
                  >
                    All Niches
                  </button>
                  {niches.map((niche) => (
                    <button
                      key={niche}
                      onClick={() => setSelectedNiche(niche)}
                      className={`px-4 py-2 rounded-lg transition-colors ${
                        selectedNiche === niche
                          ? 'bg-purple-600 text-white'
                          : 'bg-white text-gray-700 hover:bg-gray-100'
                      }`}
                    >
                      {niche}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Portfolio Grid */}
          {filteredItems.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-gray-600">No items match the selected filters</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredItems.map((item: any) => (
                <div
                  key={item.id}
                  className="bg-white rounded-lg overflow-hidden shadow-lg hover:shadow-xl transition-shadow cursor-pointer"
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
                  {/* Thumbnail/Image */}
                  <div className="relative aspect-video bg-gray-200">
                    {item.imageUrl || item.thumbnailUrl ? (
                      <img
                        src={item.imageUrl || item.thumbnailUrl}
                        alt={item.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-gray-400">
                        No preview available
                      </div>
                    )}
                    {item.videoUrl && (
                      <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-30">
                        <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center">
                          <svg className="w-8 h-8 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                            <path d="M6.3 2.841A1.5 1.5 0 004 4.11V15.89a1.5 1.5 0 002.3 1.269l9.344-5.89a1.5 1.5 0 000-2.538L6.3 2.84z" />
                          </svg>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Content */}
                  <div className="p-4">
                    <h3 className="font-semibold text-lg mb-2">{safeText(item.title)}</h3>
                    {item.description && (
                      <p className="text-gray-600 text-sm mb-2">{safeText(item.description)}</p>
                    )}
                    <div className="flex flex-wrap gap-2 mt-2">
                      {item.category && (
                        <span className="text-xs bg-gray-100 px-2 py-1 rounded">
                          {safeText(item.category)}
                        </span>
                      )}
                      {item.platform && (
                        <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded">
                          {safeText(item.platform)}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Bio Section */}
      {activeSection === 'bio' && (
        <div className="container mx-auto px-4 py-8">
          <div className="bg-white rounded-lg shadow-lg p-8 max-w-4xl mx-auto">
            <h2 className="text-3xl font-bold mb-6">About {safeText(talentData.name)}</h2>
            
            {talentData.bio && (
              <div className="prose prose-lg mb-6">
                <p>{safeText(talentData.bio)}</p>
              </div>
            )}
            
            {/* Profile Photo Display - moved below bio text */}
            {talentData.photoUrl && (
              <div className="flex justify-center mb-8">
                <div className="w-48 h-48 rounded-full overflow-hidden shadow-lg">
                  <img
                    src={talentData.photoUrl}
                    alt={`${safeText(talentData.name)} profile photo`}
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            )}
            
            {talentData.extendedBio && (
              <div className="prose prose-lg mx-auto text-gray-600">
                <p>{safeText(talentData.extendedBio)}</p>
              </div>
            )}

          </div>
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
