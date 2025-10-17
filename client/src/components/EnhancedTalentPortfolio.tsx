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

const EnhancedTalentPortfolio: React.FC<EnhancedTalentPortfolioProps> = ({
  talentId,
  talentType,
  className = ''
}) => {
  const [selectedVideo, setSelectedVideo] = useState<any>(null);
  const [selectedImageIndex, setSelectedImageIndex] = useState<number | null>(null);
  const [imageGallery, setImageGallery] = useState<any[]>([]);
  const [activeSection, setActiveSection] = useState('portfolio');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [isContactModalOpen, setIsContactModalOpen] = useState(false);

  // Query for talent data
  const { data: rawTalentData, isLoading, error } = useQuery<TalentData>({
    queryKey: [`/api/public/${talentType}s/${talentId}/portfolio`],
    enabled: !!talentId && !!talentType
  });

  // Transform portfolio items to map contentUrl to videoUrl
  const talentData = React.useMemo(() => {
    if (!rawTalentData) return rawTalentData;
    
    return {
      ...rawTalentData,
      portfolioItems: rawTalentData.portfolioItems?.map((item: any) => ({
        ...item,
        // Map contentUrl to videoUrl for video content
        videoUrl: item.contentUrl || item.videoUrl,
        // Preserve embedCode for TikTok
        embedCode: item.embedCode
      })) || []
    };
  }, [rawTalentData]);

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

  // Get unique categories from portfolio items
  const categories = ['All', ...new Set(talentData.portfolioItems?.map((item: any) => item.category || 'Uncategorized') || [])];
  
  // Filter portfolio items based on selected category
  const filteredItems = talentData.portfolioItems?.filter((item: any) => 
    selectedCategory === 'All' || item.category === selectedCategory || (!item.category && selectedCategory === 'Uncategorized')
  ) || [];

  // Build navigation items dynamically - with BIO and CONTACT after COMMERCIALS
  const portfolioCategories = categories.map(category => ({ type: 'category', label: category, key: category }));
  
  // Find the index of COMMERCIALS to insert BIO and CONTACT after it
  const commercialsIndex = portfolioCategories.findIndex(item => item.key.toLowerCase() === 'commercials');
  
  const navigationItems = [];
  
  // Add portfolio categories up to and including COMMERCIALS
  if (commercialsIndex >= 0) {
    navigationItems.push(...portfolioCategories.slice(0, commercialsIndex + 1));
    
    // Add BIO and CONTACT after COMMERCIALS
    navigationItems.push(
      { type: 'section', label: 'Bio', key: 'bio' },
      { type: 'section', label: 'Contact', key: 'contact' }
    );
    
    // Add remaining portfolio categories
    navigationItems.push(...portfolioCategories.slice(commercialsIndex + 1));
  } else {
    // Fallback: if COMMERCIALS not found, use original order
    navigationItems.push(
      ...portfolioCategories,
      { type: 'divider' },
      { type: 'section', label: 'Bio', key: 'bio' },
      { type: 'section', label: 'Contact', key: 'contact' }
    );
  }
  
  return (
    <div className={`min-h-screen bg-gray-50 ${className}`}>
      {/* Header */}
      <div className="bg-white py-16 text-center border-b border-gray-100">
        <h1 className="text-5xl font-extralight tracking-[0.2em] text-gray-800 uppercase mb-2">
          {talentData.name}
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
                    <li key={item.key}>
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
        </div>
      </div>
      {/* Content */}
      <div className="max-w-6xl mx-auto px-6 py-12">
        {activeSection === 'portfolio' && (
          <>
            {/* Portfolio Grid */}
            {filteredItems.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {filteredItems.map((item: any, index: number) => (
                  <div
                    key={item.id || index}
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
                        setSelectedImageIndex(itemsWithImages.findIndex((p: any) => p.id === item.id));
                      }
                    }}
                  >
                    <div className={`bg-gray-100 mb-4 overflow-hidden relative ${
                      // Social platforms (TikTok, Instagram) use vertical 9:16 aspect ratio
                      item.platform && ['tiktok', 'instagram', 'snapchat'].includes(item.platform.toLowerCase())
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
                      <h3 className="text-lg font-light text-gray-900 mb-1">{item.title}</h3>
                      {item.description && (
                        <p className="text-sm text-gray-600">{item.description}</p>
                      )}
                      {(item.client || item.year) && (
                        <p className="text-xs text-gray-500 mt-1">
                          {item.client && item.year ? `${item.client} • ${item.year}` : item.client || item.year}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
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
                  {talentData.bio}
                </p>
              )}
              
              {/* Profile Photo Display - moved below bio text */}
              {talentData.photoUrl && (
                <div className="flex justify-center mb-8">
                  <div className="w-48 h-48 rounded-full overflow-hidden shadow-lg">
                    <img
                      src={talentData.photoUrl}
                      alt={`${talentData.name} profile photo`}
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>
              )}
              
              {talentData.extendedBio && (
                <div className="prose prose-lg mx-auto text-gray-600">
                  <p>{talentData.extendedBio}</p>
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
            
            {/* TikTok videos - open in new window */}
            {selectedVideo.platform === 'tiktok' || selectedVideo.videoUrl?.includes('tiktok.com') ? (
              <div className="bg-black rounded-lg p-12 text-center">
                <div className="mb-6">
                  <svg className="w-20 h-20 mx-auto text-white mb-4" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z"/>
                  </svg>
                  <h3 className="text-2xl font-semibold text-white mb-2">{selectedVideo.title}</h3>
                  <p className="text-gray-400 mb-8">View this video on TikTok</p>
                </div>
                <button
                  onClick={() => {
                    window.open(selectedVideo.videoUrl, '_blank', 'noopener,noreferrer');
                  }}
                  className="bg-white text-black px-8 py-3 rounded-full font-semibold hover:bg-gray-200 transition-colors"
                >
                  Open on TikTok
                </button>
              </div>
            ) : (
              /* Other video platforms - embed in iframe */
              <div className="aspect-video bg-black">
                {selectedVideo.videoUrl?.includes('vimeo.com') ? (
                  <iframe
                    src={selectedVideo.videoUrl.replace('vimeo.com/', 'player.vimeo.com/video/')}
                    className="w-full h-full"
                    allowFullScreen
                  />
                ) : selectedVideo.videoUrl?.includes('youtube.com') || selectedVideo.videoUrl?.includes('youtu.be') ? (
                  <iframe
                    src={selectedVideo.videoUrl.replace('watch?v=', 'embed/').replace('youtu.be/', 'youtube.com/embed/')}
                    className="w-full h-full"
                    allowFullScreen
                  />
                ) : (
                  <iframe
                    src={selectedVideo.videoUrl}
                    className="w-full h-full"
                    allowFullScreen
                  />
                )}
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
                <h2 className="text-xl font-semibold">Contact {talentData.name}</h2>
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