import { useState, useEffect } from 'react';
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

  console.log('📊 Raw API Data:', rawApiResponse);

  // 🎯 SIMPLIFIED: Direct data processing - NO useMemo that causes loops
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

  console.log('🎯 Processed talentData:', talentData);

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

  // Multi-dimensional filtering: category + platform + niche (conjunctive)
  const portfolioItems = talentData.portfolioItems || [];
  const filteredItems = portfolioItems.filter((item: any) => {
    const categoryMatch = selectedCategory === 'All' || 
      (item.category || item.portfolioCategory || 'Uncategorized') === selectedCategory;
    
    const platformMatch = !selectedPlatform || item.platform === selectedPlatform;
    
    const tags = Array.isArray(item.contentTags) ? item.contentTags : [];
    const nicheMatch = !selectedNiche || tags.includes(selectedNiche);
    
    return categoryMatch && platformMatch && nicheMatch;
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

    const platformOrder = talentData.platformOrder || [];
    const orderedPlatforms = platformOrder
      .map((p: string) => p.toLowerCase())
      .filter((p: string) => grouped[p]);
    
    const remainingPlatforms = Object.keys(grouped)
      .filter((p) => !orderedPlatforms.includes(p))
      .sort();
    
    const finalOrder = [...orderedPlatforms, ...remainingPlatforms];
    
    itemsByPlatform = {
      grouped,
      order: finalOrder
    };
  }

  return (
    <>
    <div className={`min-h-screen bg-gray-100 ${className}`}>
      {/* Success! Simplified component without useMemo loops */}
      <div className="container mx-auto px-4 py-8">
        <h1 className="text-4xl font-bold mb-4">{safeText(talentData.name)}</h1>
        <p className="text-xl mb-8">{safeText(talentData.bio)}</p>
        
        <div className="text-sm text-gray-500">
          Portfolio items: {filteredItems.length}
        </div>
      </div>
    </div>
    </>
  );
};

export default EnhancedTalentPortfolio;
