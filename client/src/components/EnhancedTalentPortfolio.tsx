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

  // Memoize normalized facets separately to prevent infinite loops
  const normalizedFacets = React.useMemo(() => {
    if (!rawApiResponse?.filterFacets) {
      return { categories: [], platforms: [], niches: [] };
    }
    
    return {
      categories: toStringArray(rawApiResponse.filterFacets.categories),
      platforms: toStringArray(rawApiResponse.filterFacets.platforms),
      niches: toStringArray(rawApiResponse.filterFacets.niches)
    };
  }, [rawApiResponse?.filterFacets]);

  // Transform API response to extract portfolio items and filter facets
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
    
    console.log('✅ After normalization:', normalizedFacets);
    
    // Return complete data object with normalized facets ONLY (don't spread raw API to avoid objects)
    const result: any = {
      id: rawApiResponse.id,
      name: rawApiResponse.name,
      talentType: rawApiResponse.talentType,
      photoUrl: rawApiResponse.photoUrl,
      bio: rawApiResponse.bio,
      website: rawApiResponse.website,
      portfolioItems: transformedItems,
      normalizedFacets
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
  }, [rawApiResponse, normalizedFacets]);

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
  }, [talentData, talentType, talentId]);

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

  // Use normalized facets - cast to strings for extra safety (per guide)
  const categories = React.useMemo(() => {
    return ['All', ...(talentData.normalizedFacets?.categories || [])].map(String);
  }, [talentData.normalizedFacets]);
  
  const platforms = React.useMemo(() => {
    return (talentData.normalizedFacets?.platforms || []).map(String);
  }, [talentData.normalizedFacets]);
  
  const niches = React.useMemo(() => {
    return (talentData.normalizedFacets?.niches || []).map(String);
  }, [talentData.normalizedFacets]);
  
  // Multi-dimensional filtering: category + platform + niche (conjunctive)
  const filteredItems = React.useMemo(() => {
    return talentData.portfolioItems?.filter((item: any) => {
      // Category filter
      const categoryMatch = selectedCategory === 'All' || 
        (item.category || item.portfolioCategory || 'Uncategorized') === selectedCategory;
      
      // Platform filter
      const platformMatch = !selectedPlatform || item.platform === selectedPlatform;
      
      // Niche filter - defensive contentTags check
      const tags = Array.isArray(item.contentTags) ? item.contentTags : [];
      const nicheMatch = !selectedNiche || tags.includes(selectedNiche);
      
      return categoryMatch && platformMatch && nicheMatch;
    }) || [];
  }, [talentData.portfolioItems, selectedCategory, selectedPlatform, selectedNiche]);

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
    
    // Sort platforms by saved platform order with validation
    const platformOrder = Array.isArray(talentData.platformOrder) ? talentData.platformOrder : [];
    const orderedPlatforms: string[] = [];
    
    // Add platforms in saved order
    platformOrder.forEach((platformId: string) => {
      if (typeof platformId === 'string') {
        const normalizedId = platformId.toLowerCase();
        if (grouped[normalizedId]) {
          orderedPlatforms.push(normalizedId);
        }
      }
    });
    
    // Add remaining platforms not in saved order
    Object.keys(grouped).forEach(platform => {
      if (!orderedPlatforms.includes(platform)) {
        orderedPlatforms.push(platform);
      }
    });
    
    return {
      grouped,
      orderedPlatforms
    };
  }, [filteredItems, talentData.platformOrder, talentType]);

  // Helper to format platform name for display
  const formatPlatformName = (platform: string): string => {
    const platformNames: Record<string, string> = {
      'tiktok': 'TikTok',
      'youtube': 'YouTube',
      'instagram': 'Instagram',
      'vimeo': 'Vimeo',
      'twitter': 'Twitter',
      'facebook': 'Facebook',
      'linkedin': 'LinkedIn',
      'snapchat': 'Snapchat',
      'other': 'Other Content'
    };
    return platformNames[platform.toLowerCase()] || platform.charAt(0).toUpperCase() + platform.slice(1);
  };

  // Build simplified navigation items for creators - only BIO and CONTACT
  // For creators, filtering is handled by platform/niche below
  const navigationItems = React.useMemo(() => {
    if (talentType === 'creator') {
      return [
        { type: 'section' as const, label: 'Bio', key: 'bio' },
        { type: 'section' as const, label: 'Contact', key: 'contact' }
      ];
    }
    
    // For non-creators, keep the category navigation
    const portfolioCategories = categories.map(category => ({ 
      type: 'category' as const, 
      label: category, 
      key: category 
    }));
    
    const commercialsIndex = portfolioCategories.findIndex(item => 
      typeof item.key === 'string' && item.key.toLowerCase() === 'commercials'
    );
    
    const items: Array<{type: 'category' | 'section' | 'divider'; label?: string; key?: string}> = [];
    
    if (commercialsIndex >= 0) {
      items.push(...portfolioCategories.slice(0, commercialsIndex + 1));
      items.push(
        { type: 'section' as const, label: 'Bio', key: 'bio' },
        { type: 'section' as const, label: 'Contact', key: 'contact' }
      );
      items.push(...portfolioCategories.slice(commercialsIndex + 1));
    } else {
      items.push(
        ...portfolioCategories,
        { type: 'divider' as const },
        { type: 'section' as const, label: 'Bio', key: 'bio' },
        { type: 'section' as const, label: 'Contact', key: 'contact' }
      );
    }
    
    return items;
  }, [categories, talentType]);
  
  return (
    <div className={`min-h-screen bg-gray-50 ${className}`}>
      {/* Header */}
      <div className="bg-white py-16 text-center border-b border-gray-100">
        <h1 className="text-5xl font-extralight tracking-[0.2em] text-gray-800 uppercase mb-2">
          {safeText(talentData.name)}
        </h1>
        <p className="text-sm tracking-[0.15em] text-gray-500 uppercase font-medium">
          {talentType}
        </p>
      </div>
      {/* Single Navigation */}
      <div className="bg-white border-b border-gray-100 sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-6">
          <nav className="flex justify-center py-6">
            <ul className="flex gap-8 flex-wrap items-center">
              {navigationItems.map((item, index) => {
                if (item.type === 'divider') {
                  return (
                    <li key={`divider-${index}`} className="text-gray-300 select-none">
                      |
                    </li>
                  );
                }
                
                if (item.type === 'section') {
                  return (
                    <li key={String(item.key)}>
                      <button
                        onClick={() => {
                          if (item.key === 'contact') {
                            setIsContactModalOpen(true);
                          } else {
                            setActiveSection(item.key);
                          }
                        }}
                        className={`text-sm tracking-[0.05em] uppercase transition-all duration-300 pb-1 border-b ${
                          activeSection === item.key
                            ? 'text-black border-black font-medium'
                            : 'text-[#374151] border-transparent hover:text-gray-700'
                        }`}
                      >
                        {item.label}
                      </button>
                    </li>
                  );
                }
                
                // Portfolio category
                return (
                  <li key={item.key}>
                    <button
                      onClick={() => {
                        setActiveSection('portfolio');
                        setSelectedCategory(item.key);
                      }}
                      className={`text-sm tracking-[0.05em] uppercase transition-all duration-300 pb-1 border-b ${
                        activeSection === 'portfolio' && selectedCategory === item.key
                          ? 'text-black border-black font-medium'
                          : 'text-gray-500 border-transparent hover:text-gray-700'
                      }`}
                    >
                      {item.label}
                      {activeSection === 'portfolio' && selectedCategory === item.key && (
                        <span className="ml-2 text-xs text-gray-400">
                          ({item.key === 'All' ? talentData.portfolioItems?.length || 0 : filteredItems.length})
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </nav>
          
          {/* Platform & Niche Filters (only for creators) - Two centered lines */}
          {talentType === 'creator' && (platforms.length > 0 || niches.length > 0) && (
            <div className="border-t border-gray-100 py-4 space-y-3">
              {/* Platform Filter - First Line (Centered) */}
              {platforms.length > 0 && (
                <div className="flex justify-center">
                  <div className="flex gap-2 flex-wrap justify-center">
                    <button
                      onClick={() => {
                        setActiveSection('portfolio');
                        setSelectedPlatform(null);
                      }}
                      className={`px-3 py-1 text-xs uppercase rounded-full transition-all ${
                        activeSection === 'portfolio' && !selectedPlatform
                          ? 'bg-black text-white'
                          : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      }`}
                      data-testid="filter-platform-all"
                    >
                      All
                    </button>
                    {platforms.map(platform => {
                      const platformStr = String(platform);
                      return (
                        <button
                          key={platformStr}
                          onClick={() => {
                            setActiveSection('portfolio');
                            setSelectedPlatform(platformStr);
                          }}
                          className={`px-3 py-1 text-xs uppercase rounded-full transition-all ${
                            activeSection === 'portfolio' && selectedPlatform === platformStr
                              ? 'bg-black text-white'
                              : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                          }`}
                          data-testid={`filter-platform-${platformStr}`}
                        >
                          {platformStr}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
              
              {/* Niche Filter - Second Line (Centered) */}
              {niches.length > 0 && (
                <div className="flex justify-center">
                  <div className="flex gap-2 flex-wrap justify-center">
                    <button
                      onClick={() => {
                        setActiveSection('portfolio');
                        setSelectedNiche(null);
                      }}
                      className={`px-3 py-1 text-xs uppercase rounded-full transition-all ${
                        activeSection === 'portfolio' && !selectedNiche
                          ? 'bg-black text-white'
                          : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      }`}
                      data-testid="filter-niche-all"
                    >
                      All
                    </button>
                    {niches.map(niche => {
                      const nicheStr = String(niche);
                      return (
                        <button
                          key={nicheStr}
                          onClick={() => {
                            setActiveSection('portfolio');
                            setSelectedNiche(nicheStr);
                          }}
                          className={`px-3 py-1 text-xs uppercase rounded-full transition-all ${
                            activeSection === 'portfolio' && selectedNiche === nicheStr
                              ? 'bg-black text-white'
                              : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                          }`}
                          data-testid={`filter-niche-${nicheStr}`}
                        >
                          {nicheStr}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
      {/* Content */}
      <div className="max-w-6xl mx-auto px-6 py-12">
        {activeSection === 'portfolio' && (
          <>
            {/* Portfolio Grid */}
            {filteredItems.length > 0 ? (
              talentType === 'creator' && itemsByPlatform ? (
                /* Grouped by Platform View for Creators */
                <div className="space-y-12">
                  {itemsByPlatform.orderedPlatforms.map((platform: string) => {
                    const items = itemsByPlatform.grouped[platform];
                    if (!items || items.length === 0) return null;
                    
                    return (
                      <div key={platform} data-testid={`platform-section-${platform}`}>
                        {/* Platform Header */}
                        <div className="mb-6">
                          <h2 className="text-2xl font-light text-gray-900 uppercase tracking-wider border-b border-gray-200 pb-2">
                            {formatPlatformName(platform)}
                          </h2>
                        </div>
                        
                        {/* Platform Items Grid */}
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                          {items.map((item: any, index: number) => (
                            <div
                              key={String(item.id ?? index)}
                              className="group cursor-pointer"
                              onClick={() => {
                                const imageUrl = item.imageUrl || item.thumbnailUrl || item.mediaUrls?.primary || item.mediaUrls?.thumbnail;
                                if (item.videoUrl) {
                                  setSelectedVideo(item);
                                } else if (imageUrl) {
                                  const itemsWithImages = items.filter((p: any) => 
                                    p.imageUrl || p.thumbnailUrl || p.mediaUrls?.primary || p.mediaUrls?.thumbnail
                                  );
                                  setImageGallery(itemsWithImages);
                                  const idx = itemsWithImages.findIndex((p: any) => p.id === item.id);
                                  setSelectedImageIndex(idx >= 0 ? idx : 0);
                                }
                              }}
                              data-testid={`portfolio-item-${item.id}`}
                            >
                              <div className={`bg-gray-100 mb-4 overflow-hidden relative ${
                                // Social platforms (TikTok, Instagram) use vertical 9:16 aspect ratio
                                item.platform && ['tiktok', 'instagram', 'snapchat'].includes(String(item.platform).toLowerCase())
                                  ? 'aspect-[9/16]'
                                  : 'aspect-[16/9]'
                              }`}>
                                {(() => {
                                  const imageUrl = item.thumbnailUrl || item.imageUrl || item.mediaUrls?.primary || item.mediaUrls?.thumbnail;
                                  const hasVideo = item.videoUrl || item.mediaType === 'video';
                                  
                                  if (hasVideo) {
                                    return (
                                      <>
                                        {imageUrl ? (
                                          <img
                                            src={imageUrl}
                                            alt={item.title}
                                            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                                            loading="lazy"
                                          />
                                        ) : (
                                          <div className="w-full h-full bg-gradient-to-br from-gray-800 to-gray-900 flex items-center justify-center">
                                            <div className="text-white text-lg font-light">Video</div>
                                          </div>
                                        )}
                                        <div className="absolute inset-0 flex items-center justify-center">
                                          <div className="bg-black bg-opacity-50 rounded-full p-2 transition-all duration-300 group-hover:bg-opacity-70 group-hover:scale-105">
                                            <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 20 20">
                                              <path d="M8 5v10l8-5-8-5z"/>
                                            </svg>
                                          </div>
                                        </div>
                                      </>
                                    );
                                  } else if (imageUrl) {
                                    return (
                                      <img
                                        src={imageUrl}
                                        alt={item.title}
                                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                                      />
                                    );
                                  } else {
                                    return (
                                      <div className="w-full h-full flex items-center justify-center">
                                        <div className="text-gray-400 text-sm">No Image</div>
                                      </div>
                                    );
                                  }
                                })()}
                              </div>
                              <div className="text-center">
                                <h3 className="text-lg font-light text-gray-900 mb-1">{safeText(item.title)}</h3>
                                {item.description && (
                                  <p className="text-sm text-gray-600">{safeText(item.description)}</p>
                                )}
                                {(item.client || item.year) && (
                                  <p className="text-xs text-gray-500 mt-1">
                                    {safeText(item.client && item.year ? `${item.client} • ${item.year}` : item.client || item.year)}
                                  </p>
                                )}
                                {(item.views || item.likes || item.shares) && (
                                  <div className="flex justify-center gap-4 mt-2 text-xs text-gray-500">
                                    {item.views && <span>👁 {typeof item.views === 'number' ? item.views.toLocaleString() : item.views}</span>}
                                    {item.likes && <span>❤️ {typeof item.likes === 'number' ? item.likes.toLocaleString() : item.likes}</span>}
                                    {item.shares && <span>🔄 {typeof item.shares === 'number' ? item.shares.toLocaleString() : item.shares}</span>}
                                  </div>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                /* Standard Grid View for Other Talent Types */
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {filteredItems.map((item: any, index: number) => (
                  <div
                    key={String(item.id ?? index)}
                    className="group cursor-pointer"
                    onClick={() => {
                      const imageUrl = item.imageUrl || item.thumbnailUrl || item.mediaUrls?.primary || item.mediaUrls?.thumbnail;
                      if (item.videoUrl) {
                        setSelectedVideo(item);
                      } else if (imageUrl) {
                        const itemsWithImages = filteredItems.filter((p: any) => 
                          p.imageUrl || p.thumbnailUrl || p.mediaUrls?.primary || p.mediaUrls?.thumbnail
                        );
                        console.log('Image clicked:', item);
                        console.log('Items with images:', itemsWithImages);
                        setImageGallery(itemsWithImages);
                        const idx = itemsWithImages.findIndex((p: any) => p.id === item.id);
                        setSelectedImageIndex(idx >= 0 ? idx : 0);
                      }
                    }}
                  >
                    <div className={`bg-gray-100 mb-4 overflow-hidden relative ${
                      // Social platforms (TikTok, Instagram) use vertical 9:16 aspect ratio
                      item.platform && ['tiktok', 'instagram', 'snapchat'].includes(String(item.platform).toLowerCase())
                        ? 'aspect-[9/16]'
                        : 'aspect-[16/9]'
                    }`}>
                      {(() => {
                        // Handle different data structures for different talent types
                        const imageUrl = item.thumbnailUrl || item.imageUrl || item.mediaUrls?.primary || item.mediaUrls?.thumbnail;
                        const hasVideo = item.videoUrl || item.mediaType === 'video';
                        
                        // Images are loading successfully from Vimeo CDN
                        
                        if (hasVideo) {
                          return (
                            <>
                              {/* Video Thumbnail */}
                              {imageUrl ? (
                                <img
                                  src={imageUrl}
                                  alt={item.title}
                                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                                  loading="lazy"
                                />
                              ) : (
                                <div className="w-full h-full bg-gradient-to-br from-gray-800 to-gray-900 flex items-center justify-center">
                                  <div className="text-white text-lg font-light">Video</div>
                                </div>
                              )}
                              {/* Play Button Overlay - Smaller and more subtle */}
                              <div className="absolute inset-0 flex items-center justify-center">
                                <div className="bg-black bg-opacity-50 rounded-full p-2 transition-all duration-300 group-hover:bg-opacity-70 group-hover:scale-105">
                                  <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 20 20">
                                    <path d="M8 5v10l8-5-8-5z"/>
                                  </svg>
                                </div>
                              </div>
                            </>
                          );
                        } else if (imageUrl) {
                          return (
                            <img
                              src={imageUrl}
                              alt={item.title}
                              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                            />
                          );
                        } else {
                          return (
                            <div className="w-full h-full flex items-center justify-center">
                              <div className="text-gray-400 text-sm">No Image</div>
                            </div>
                          );
                        }
                      })()}
                    </div>
                    <div className="text-center">
                      <h3 className="text-lg font-light text-gray-900 mb-1">{safeText(item.title)}</h3>
                      {item.description && (
                        <p className="text-sm text-gray-600">{safeText(item.description)}</p>
                      )}
                      {(item.client || item.year) && (
                        <p className="text-xs text-gray-500 mt-1">
                          {safeText(item.client && item.year ? `${item.client} • ${item.year}` : item.client || item.year)}
                        </p>
                      )}
                      {/* Display engagement metrics for creator content - with type guards */}
                      {(item.views || item.likes || item.shares) && (
                        <div className="flex justify-center gap-4 mt-2 text-xs text-gray-500">
                          {typeof item.views === 'number' && item.views > 0 && (
                            <span className="flex items-center gap-1">
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                              </svg>
                              {item.views.toLocaleString()}
                            </span>
                          )}
                          {typeof item.likes === 'number' && item.likes > 0 && (
                            <span className="flex items-center gap-1">
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                              </svg>
                              {item.likes.toLocaleString()}
                            </span>
                          )}
                          {typeof item.shares === 'number' && item.shares > 0 && (
                            <span className="flex items-center gap-1">
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
                              </svg>
                              {item.shares.toLocaleString()}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )
          ) : (
            <div className="text-center py-16">
              <p className="text-gray-500">No portfolio items available</p>
            </div>
          )}
          </>
        )}

        {activeSection === 'bio' && (
          <div className="max-w-4xl mx-auto">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-light text-gray-900 mb-8">About</h2>
              
              {talentData.bio && (
                <p className="text-lg text-gray-700 leading-relaxed mb-8">
                  {safeText(talentData.bio)}
                </p>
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
    </div>
  );
};

export default EnhancedTalentPortfolio;