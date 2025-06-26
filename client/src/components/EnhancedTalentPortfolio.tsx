import React, { useState, useMemo, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/lib/auth';
import { useLocation } from 'wouter';
import { Button } from '@/components/ui/button';
import { Edit3, ExternalLink, ChevronLeft, ChevronRight, X } from 'lucide-react';

// Import existing types from our schema
import type { 
  PortfolioItem, 
  CreatorPortfolioItem, 
  EditorPortfolioItem,
  PhotographerPortfolioItem,
  DirectorProfile,
  CreatorProfile,
  EditorProfile,
  PhotographerProfile
} from '@shared/schema';

// Enhanced interfaces that match your design
interface EnhancedDirectorPortfolioItem extends PortfolioItem {
  // Additional computed fields for display
  hasVideo?: boolean;
  engagementMetrics?: {
    views?: number;
    likes?: number;
    shares?: number;
  };
}

interface EnhancedCreatorPortfolioItem extends CreatorPortfolioItem {
  // Additional computed fields
  formattedEngagementRate?: string;
  platformIcon?: string;
}

// Base talent data structure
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

// Talent-specific data types
interface DirectorData extends BaseTalentData {
  talentType: 'director';
  profile: DirectorProfile;
  portfolioItems: EnhancedDirectorPortfolioItem[];
}

interface CreatorData extends BaseTalentData {
  talentType: 'creator';
  profile: CreatorProfile;
  portfolioItems: EnhancedCreatorPortfolioItem[];
  analytics?: {
    totalViews: number;
    totalEngagement: number;
    avgEngagementRate: number;
  };
}

interface EditorData extends BaseTalentData {
  talentType: 'editor';
  profile: EditorProfile;
  portfolioItems: EditorPortfolioItem[];
}

interface PhotographerData extends BaseTalentData {
  talentType: 'photographer';
  profile: PhotographerProfile;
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
  const [activeSection, setActiveSection] = useState<string>('all');
  const [selectedVideo, setSelectedVideo] = useState<any>(null);
  const [selectedImageIndex, setSelectedImageIndex] = useState<number | null>(null);
  const [imageGallery, setImageGallery] = useState<any[]>([]);
  const { user } = useAuth();
  const [, navigate] = useLocation();

  // Fetch talent data based on type
  const { data: talentData, isLoading, error } = useQuery({
    queryKey: [`/api/public/${talentType}s/${talentId}/portfolio`],
    queryFn: async () => {
      const response = await fetch(`/api/public/${talentType}s/${talentId}/portfolio`, {
        credentials: 'include'
      });
      if (!response.ok) {
        throw new Error(`Failed to fetch ${talentType} portfolio`);
      }
      return response.json();
    },
    enabled: !!talentId
  });

  // Generate navigation items based on talent type and available content
  const navItems = useMemo(() => {
    if (!talentData) return [];
    
    const items = [];
    
    if (talentType === 'director') {
      const categories = [...new Set(talentData.portfolioItems?.map((item: any) => item.category) || [])];
      
      items.push({ id: 'all', label: 'ALL WORK' });
      categories.forEach(cat => {
        if (cat) {
          const label = cat.replace(/_/g, ' ').toUpperCase();
          items.push({ id: cat, label });
        }
      });
    } else if (talentType === 'creator') {
      const platforms = [...new Set(talentData.portfolioItems?.map((item: any) => item.platform) || [])];
      
      items.push({ id: 'all', label: 'ALL CONTENT' });
      platforms.forEach(platform => {
        if (platform) {
          items.push({ id: platform, label: platform.toUpperCase() });
        }
      });
      if (talentData.analytics) {
        items.push({ id: 'analytics', label: 'ANALYTICS' });
      }
    } else {
      items.push({ id: 'all', label: 'PORTFOLIO' });
    }
    
    if (talentData.bio || talentData.extendedBio) items.push({ id: 'bio', label: 'BIO' });
    if (talentData.pressContent) items.push({ id: 'press', label: 'PRESS' });
    if (talentData.contactInfo || talentData.website) items.push({ id: 'contact', label: 'CONTACT' });
    
    return items;
  }, [talentData, talentType]);

  // Filter portfolio items based on active section
  const filteredItems = useMemo(() => {
    if (!talentData || ['bio', 'press', 'contact', 'analytics'].includes(activeSection)) {
      return [];
    }
    
    let items = talentData.portfolioItems || [];
    
    if (activeSection !== 'all') {
      if (talentType === 'director') {
        items = items.filter((item: any) => item.category === activeSection);
      } else if (talentType === 'creator') {
        items = items.filter((item: any) => item.platform === activeSection);
      }
    }
    
    // Sort by displayOrder/sortOrder if available, then featured
    return items.sort((a: any, b: any) => {
      const orderA = a.sortOrder || a.displayOrder || 999;
      const orderB = b.sortOrder || b.displayOrder || 999;
      if (a.featured && !b.featured) return -1;
      if (!a.featured && b.featured) return 1;
      return orderA - orderB;
    });
  }, [talentData, activeSection, talentType]);

  // Create image gallery from filtered items
  useEffect(() => {
    const images = filteredItems.filter((item: any) => 
      (item.thumbnailUrl || item.imageUrl) && !item.videoUrl
    );
    setImageGallery(images);
  }, [filteredItems]);

  // Keyboard navigation for image gallery
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (selectedImageIndex === null) return;
      
      switch (e.key) {
        case 'Escape':
          setSelectedImageIndex(null);
          break;
        case 'ArrowLeft':
          e.preventDefault();
          setSelectedImageIndex(prev => 
            prev === null ? null : prev === 0 ? imageGallery.length - 1 : prev - 1
          );
          break;
        case 'ArrowRight':
          e.preventDefault();
          setSelectedImageIndex(prev => 
            prev === null ? null : prev === imageGallery.length - 1 ? 0 : prev + 1
          );
          break;
      }
    };

    if (selectedImageIndex !== null) {
      document.addEventListener('keydown', handleKeyDown);
      return () => document.removeEventListener('keydown', handleKeyDown);
    }
  }, [selectedImageIndex, imageGallery.length]);

  // Navigation functions
  const navigateImage = (direction: 'prev' | 'next') => {
    if (selectedImageIndex === null) return;
    
    if (direction === 'prev') {
      setSelectedImageIndex(selectedImageIndex === 0 ? imageGallery.length - 1 : selectedImageIndex - 1);
    } else {
      setSelectedImageIndex(selectedImageIndex === imageGallery.length - 1 ? 0 : selectedImageIndex + 1);
    }
  };

  // Open image in gallery
  const openImageGallery = (item: any) => {
    const imageIndex = imageGallery.findIndex(img => img.id === item.id);
    if (imageIndex !== -1) {
      setSelectedImageIndex(imageIndex);
    }
  };

  const formatNumber = (num?: number) => {
    if (!num) return '0';
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
    return num.toString();
  };

  // Helper function to extract video ID from URL
  const getVideoEmbedUrl = (item: any) => {
    const videoUrl = item.videoUrl;
    if (!videoUrl) return null;

    // Vimeo URL patterns
    if (videoUrl.includes('vimeo.com')) {
      const vimeoMatch = videoUrl.match(/vimeo\.com\/(\d+)/);
      if (vimeoMatch) {
        return `https://player.vimeo.com/video/${vimeoMatch[1]}?autoplay=1`;
      }
    }

    // YouTube URL patterns
    if (videoUrl.includes('youtube.com') || videoUrl.includes('youtu.be')) {
      let videoId = '';
      if (videoUrl.includes('youtu.be/')) {
        videoId = videoUrl.split('youtu.be/')[1].split('?')[0];
      } else if (videoUrl.includes('youtube.com/watch?v=')) {
        videoId = videoUrl.split('v=')[1].split('&')[0];
      }
      if (videoId) {
        return `https://www.youtube.com/embed/${videoId}?autoplay=1`;
      }
    }

    return null;
  };

  const renderPortfolioCard = (item: any) => {
    const hasVideo = item.videoUrl || item.vimeoId || item.youtubeId;
    const hasImage = item.thumbnailUrl || item.imageUrl;
    const thumbnailUrl = item.thumbnailUrl || item.imageUrl;
    
    return (
      <div key={item.id} className={`portfolio-card ${item.featured ? 'featured' : ''}`}>
        <div 
          className="media-container"
          style={{ 
            backgroundImage: thumbnailUrl ? `url(${thumbnailUrl})` : 'none',
            backgroundColor: !thumbnailUrl ? '#f0f0f0' : 'transparent',
            cursor: (hasVideo || hasImage) ? 'pointer' : 'default'
          }}
          onClick={() => {
            if (hasVideo) {
              setSelectedVideo(item);
            } else if (hasImage) {
              openImageGallery(item);
            }
          }}
        >
          {hasVideo && <div className="video-indicator"></div>}
          {!thumbnailUrl && (
            <div className="placeholder-content">
              <span>No Image</span>
            </div>
          )}
        </div>
        <div className="portfolio-info">
          <div className="portfolio-title">{item.title}</div>
          <div className="portfolio-meta">
            {item.clientName && <div className="meta-item">Client: {item.clientName}</div>}
            {item.year && <div className="meta-item">{item.year}</div>}
            {item.directorRole && <div className="meta-item">{item.directorRole}</div>}
            {item.platform && <div className="meta-item">{item.platform}</div>}
            {item.budgetTier && <div className="meta-item">{item.budgetTier}</div>}
            {item.agencyName && <div className="meta-item">Agency: {item.agencyName}</div>}
            {item.directorName && <div className="meta-item">Dir: {item.directorName}</div>}
            {item.softwareUsed && item.softwareUsed.length > 0 && (
              <div className="meta-item">Software: {item.softwareUsed.join(', ')}</div>
            )}
          </div>
          {talentType === 'creator' && (item.views || item.likes) && (
            <div className="engagement-stats">
              {item.views && (
                <div className="stat">
                  <span className="stat-value">{formatNumber(item.views)}</span>views
                </div>
              )}
              {item.likes && (
                <div className="stat">
                  <span className="stat-value">{formatNumber(item.likes)}</span>likes
                </div>
              )}
              {item.comments && (
                <div className="stat">
                  <span className="stat-value">{formatNumber(item.comments)}</span>comments
                </div>
              )}
              {item.engagementRate && (
                <div className="stat">
                  <span className="stat-value">{(item.engagementRate * 100).toFixed(1)}%</span>engagement
                </div>
              )}
              {item.isSponsored && (
                <div className="stat sponsored">
                  <span className="stat-value">💼</span>Sponsored
                </div>
              )}
            </div>
          )}
          {item.styleTags && item.styleTags.length > 0 && (
            <div className="style-tags">
              {item.styleTags.slice(0, 3).map((tag: string, index: number) => (
                <span key={index} className="style-tag">{tag}</span>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  };

  if (isLoading) {
    return (
      <div className={`talent-portfolio loading ${className}`}>
        <div className="loading-content">
          <div className="loading-spinner"></div>
          <div>Loading portfolio...</div>
        </div>
      </div>
    );
  }

  if (error || !talentData) {
    return (
      <div className={`talent-portfolio error ${className}`}>
        <div className="error-content">
          <div>Failed to load portfolio</div>
          <button onClick={() => window.location.reload()}>Retry</button>
        </div>
      </div>
    );
  }

  return (
    <div className={`talent-portfolio ${className}`}>
      <style jsx>{`
        .talent-portfolio {
          min-height: 100vh;
          background-color: #f5f5f5;
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        }

        .header {
          background-color: white;
          padding: 40px 0;
          text-align: center;
          border-bottom: 1px solid #e0e0e0;
        }

        .talent-name {
          font-size: 48px;
          font-weight: 300;
          letter-spacing: 8px;
          color: #999;
          margin: 0;
          text-transform: uppercase;
        }

        .talent-type {
          font-size: 14px;
          letter-spacing: 2px;
          color: #666;
          margin-top: 10px;
        }

        .navigation {
          background-color: white;
          padding: 20px 0;
          text-align: center;
          position: sticky;
          top: 0;
          z-index: 100;
          box-shadow: 0 2px 4px rgba(0,0,0,0.05);
        }

        .nav-list {
          list-style: none;
          padding: 0;
          margin: 0;
          display: flex;
          justify-content: center;
          gap: 60px;
          flex-wrap: wrap;
        }

        .nav-item {
          cursor: pointer;
          font-size: 14px;
          letter-spacing: 2px;
          color: #666;
          transition: color 0.3s ease;
          font-weight: 500;
          padding-bottom: 5px;
          border-bottom: 2px solid transparent;
        }

        .nav-item:hover {
          color: #333;
        }

        .nav-item.active {
          color: #000;
          border-bottom-color: #000;
        }

        .content {
          max-width: 1400px;
          margin: 0 auto;
          padding: 60px 20px;
        }

        .portfolio-grid {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 40px;
          margin-top: 40px;
        }

        .portfolio-card {
          cursor: pointer;
          transition: transform 0.3s ease;
          background: white;
          overflow: hidden;
          box-shadow: 0 2px 10px rgba(0,0,0,0.1);
          border-radius: 8px;
        }

        .portfolio-card:hover {
          transform: translateY(-5px);
          box-shadow: 0 5px 20px rgba(0,0,0,0.15);
        }

        .portfolio-card.featured {
          border: 3px solid #000;
        }

        .media-container {
          width: 100%;
          height: 0;
          padding-bottom: 56.25%; /* 16:9 aspect ratio */
          background-size: cover;
          background-position: center;
          background-color: #f0f0f0;
          position: relative;
          overflow: hidden;
        }

        .placeholder-content {
          position: absolute;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%);
          color: #999;
          font-size: 14px;
        }

        .video-indicator {
          position: absolute;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%);
          width: 60px;
          height: 60px;
          background: rgba(0,0,0,0.7);
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 2;
        }

        .video-indicator::after {
          content: '▶';
          color: white;
          font-size: 24px;
          margin-left: 4px;
        }

        .portfolio-info {
          padding: 20px;
        }

        .portfolio-title {
          font-size: 16px;
          letter-spacing: 1px;
          color: #333;
          font-weight: 500;
          text-transform: uppercase;
          margin-bottom: 8px;
          line-height: 1.3;
        }

        .portfolio-meta {
          font-size: 14px;
          color: #666;
          display: flex;
          gap: 15px;
          flex-wrap: wrap;
          margin-bottom: 10px;
        }

        .meta-item {
          display: flex;
          align-items: center;
          gap: 5px;
        }

        .engagement-stats {
          display: flex;
          gap: 20px;
          margin-top: 10px;
          padding-top: 10px;
          border-top: 1px solid #eee;
          flex-wrap: wrap;
        }

        .stat {
          font-size: 13px;
          color: #666;
        }

        .stat.sponsored {
          color: #f39c12;
          font-weight: 600;
        }

        .stat-value {
          font-weight: 600;
          color: #333;
          margin-right: 4px;
        }

        .style-tags {
          display: flex;
          gap: 8px;
          margin-top: 10px;
          flex-wrap: wrap;
        }

        .style-tag {
          background: #f0f0f0;
          padding: 4px 8px;
          border-radius: 12px;
          font-size: 12px;
          color: #666;
        }

        .bio-section, .press-section, .contact-section {
          max-width: 800px;
          margin: 0 auto;
          line-height: 1.8;
          color: #333;
          font-size: 16px;
        }

        .press-section {
          white-space: pre-line;
        }

        .contact-section {
          text-align: center;
        }

        .contact-item {
          margin: 20px 0;
          font-size: 16px;
          color: #333;
        }

        .contact-label {
          font-weight: 600;
          margin-right: 10px;
        }

        .analytics-section {
          max-width: 1000px;
          margin: 0 auto;
          text-align: center;
        }

        .analytics-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 40px;
          margin-top: 40px;
        }

        .analytics-card {
          background: white;
          padding: 30px;
          border-radius: 8px;
          box-shadow: 0 2px 10px rgba(0,0,0,0.1);
        }

        .analytics-value {
          font-size: 36px;
          font-weight: 700;
          color: #333;
          margin-bottom: 10px;
        }

        .analytics-label {
          font-size: 14px;
          color: #666;
          text-transform: uppercase;
          letter-spacing: 1px;
        }

        .loading, .error {
          display: flex;
          align-items: center;
          justify-content: center;
          min-height: 400px;
          background: white;
          border-radius: 8px;
          margin: 20px;
        }

        .loading-content, .error-content {
          text-align: center;
          color: #666;
        }

        .loading-spinner {
          width: 40px;
          height: 40px;
          border: 3px solid #f3f3f3;
          border-top: 3px solid #333;
          border-radius: 50%;
          animation: spin 1s linear infinite;
          margin: 0 auto 20px;
        }

        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }

        .error-content button {
          background: #333;
          color: white;
          border: none;
          padding: 10px 20px;
          border-radius: 4px;
          margin-top: 10px;
          cursor: pointer;
        }

        @media (max-width: 768px) {
          .nav-list {
            gap: 20px;
          }

          .portfolio-grid {
            grid-template-columns: 1fr;
            gap: 20px;
          }

          .talent-name {
            font-size: 32px;
            letter-spacing: 4px;
          }

          .analytics-grid {
            grid-template-columns: 1fr;
            gap: 20px;
          }

          .engagement-stats {
            gap: 15px;
          }

          .portfolio-meta {
            gap: 10px;
          }
        }
      `}</style>

      <header className="header">
        <h1 className="talent-name">{talentData.name}</h1>
        <div className="talent-type">{talentType.toUpperCase()}</div>
      </header>

      <nav className="navigation">
        <ul className="nav-list">
          {navItems.map(item => (
            <li
              key={item.id}
              className={`nav-item ${activeSection === item.id ? 'active' : ''}`}
              onClick={() => setActiveSection(item.id)}
            >
              {item.label}
            </li>
          ))}
        </ul>
      </nav>

      <div className="content">
        {/* Portfolio Grid */}
        {filteredItems.length > 0 && (
          <div className="portfolio-grid">
            {filteredItems.map(renderPortfolioCard)}
          </div>
        )}

        {/* Bio Section */}
        {activeSection === 'bio' && (talentData.bio || talentData.extendedBio) && (
          <div className="bio-section">
            <p>{talentData.extendedBio || talentData.bio}</p>
          </div>
        )}

        {/* Press Section */}
        {activeSection === 'press' && talentData.pressContent && (
          <div className="press-section">
            {talentData.pressContent}
          </div>
        )}

        {/* Contact Section */}
        {activeSection === 'contact' && (talentData.contactInfo || talentData.website) && (
          <div className="contact-section">
            {talentData.website && (
              <div className="contact-item">
                <span className="contact-label">Website:</span> 
                <a href={talentData.website} target="_blank" rel="noopener noreferrer">
                  {talentData.website}
                </a>
              </div>
            )}
            {talentData.contactInfo && (
              <div className="contact-item">
                <div>{talentData.contactInfo}</div>
              </div>
            )}
          </div>
        )}

        {/* Analytics Section (Creator only) */}
        {activeSection === 'analytics' && talentType === 'creator' && talentData.analytics && (
          <div className="analytics-section">
            <div className="analytics-grid">
              <div className="analytics-card">
                <div className="analytics-value">
                  {formatNumber(talentData.analytics.totalViews)}
                </div>
                <div className="analytics-label">Total Views</div>
              </div>
              <div className="analytics-card">
                <div className="analytics-value">
                  {formatNumber(talentData.analytics.totalEngagement)}
                </div>
                <div className="analytics-label">Total Engagement</div>
              </div>
              <div className="analytics-card">
                <div className="analytics-value">
                  {(talentData.analytics.avgEngagementRate * 100).toFixed(1)}%
                </div>
                <div className="analytics-label">Avg Engagement Rate</div>
              </div>
            </div>
          </div>
        )}

        {/* Empty State */}
        {filteredItems.length === 0 && !['bio', 'press', 'contact', 'analytics'].includes(activeSection) && (
          <div className="empty-state">
            <p>No portfolio items available for this section.</p>
          </div>
        )}
      </div>

      {/* Video Modal */}
      {selectedVideo && (
        <div 
          className="video-modal-overlay"
          onClick={() => setSelectedVideo(null)}
        >
          <div 
            className="video-modal-content"
            onClick={(e) => e.stopPropagation()}
          >
            <button 
              className="video-modal-close"
              onClick={() => setSelectedVideo(null)}
            >
              ×
            </button>
            <div className="video-modal-header">
              <h3>{selectedVideo.title}</h3>
              {selectedVideo.clientName && (
                <p>Client: {selectedVideo.clientName}</p>
              )}
            </div>
            <div className="video-container">
              {getVideoEmbedUrl(selectedVideo) ? (
                <iframe
                  src={getVideoEmbedUrl(selectedVideo)}
                  frameBorder="0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  title={selectedVideo.title}
                />
              ) : (
                <div className="video-error">
                  <p>Unable to load video. Please check the video URL.</p>
                  <p>URL: {selectedVideo.videoUrl}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Image Gallery Modal */}
      {selectedImageIndex !== null && imageGallery[selectedImageIndex] && (
        <div 
          className="image-gallery-overlay"
          onClick={() => setSelectedImageIndex(null)}
        >
          <div 
            className="image-gallery-content"
            onClick={(e) => e.stopPropagation()}
          >
            <button 
              className="image-gallery-close"
              onClick={() => setSelectedImageIndex(null)}
            >
              <X size={24} />
            </button>
            
            {/* Navigation Arrows */}
            {imageGallery.length > 1 && (
              <>
                <button 
                  className="image-gallery-nav image-gallery-prev"
                  onClick={() => navigateImage('prev')}
                >
                  <ChevronLeft size={32} />
                </button>
                <button 
                  className="image-gallery-nav image-gallery-next"
                  onClick={() => navigateImage('next')}
                >
                  <ChevronRight size={32} />
                </button>
              </>
            )}

            {/* Image Display */}
            <div className="image-gallery-image-container">
              <img
                src={imageGallery[selectedImageIndex].thumbnailUrl || imageGallery[selectedImageIndex].imageUrl}
                alt={imageGallery[selectedImageIndex].title}
                className="image-gallery-image"
              />
            </div>

            {/* Image Info */}
            <div className="image-gallery-info">
              <h3>{imageGallery[selectedImageIndex].title}</h3>
              {imageGallery[selectedImageIndex].clientName && (
                <p>Client: {imageGallery[selectedImageIndex].clientName}</p>
              )}
              {imageGallery[selectedImageIndex].year && (
                <p>{imageGallery[selectedImageIndex].year}</p>
              )}
              {imageGallery.length > 1 && (
                <p className="image-counter">
                  {selectedImageIndex + 1} of {imageGallery.length}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      <style jsx>{`
        .video-modal-overlay {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: rgba(0, 0, 0, 0.9);
          z-index: 1000;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 20px;
        }

        .video-modal-content {
          background: white;
          border-radius: 8px;
          max-width: 90vw;
          max-height: 90vh;
          overflow: hidden;
          position: relative;
        }

        .video-modal-close {
          position: absolute;
          top: 15px;
          right: 20px;
          background: rgba(0, 0, 0, 0.7);
          color: white;
          border: none;
          width: 30px;
          height: 30px;
          border-radius: 50%;
          font-size: 20px;
          cursor: pointer;
          z-index: 1001;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .video-modal-close:hover {
          background: rgba(0, 0, 0, 0.9);
        }

        .video-modal-header {
          padding: 20px;
          border-bottom: 1px solid #eee;
        }

        .video-modal-header h3 {
          margin: 0 0 5px 0;
          font-size: 18px;
          font-weight: 600;
        }

        .video-modal-header p {
          margin: 0;
          color: #666;
          font-size: 14px;
        }

        .video-container {
          position: relative;
          width: 80vw;
          max-width: 1200px;
          height: 0;
          padding-bottom: 56.25%; /* 16:9 aspect ratio */
        }

        .video-container iframe {
          position: absolute;
          top: 0;
          left: 0;
          width: 100%;
          height: 100%;
        }

        .video-error {
          position: absolute;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%);
          text-align: center;
          color: #666;
          padding: 20px;
        }

        .video-error p {
          margin: 5px 0;
        }

        /* Image Gallery Styles */
        .image-gallery-overlay {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: rgba(0, 0, 0, 0.95);
          z-index: 1000;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 20px;
        }

        .image-gallery-content {
          position: relative;
          max-width: 95vw;
          max-height: 95vh;
          display: flex;
          flex-direction: column;
          align-items: center;
        }

        .image-gallery-close {
          position: absolute;
          top: -50px;
          right: 0;
          background: rgba(255, 255, 255, 0.1);
          color: white;
          border: none;
          width: 40px;
          height: 40px;
          border-radius: 50%;
          cursor: pointer;
          z-index: 1001;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: background 0.2s ease;
        }

        .image-gallery-close:hover {
          background: rgba(255, 255, 255, 0.2);
        }

        .image-gallery-nav {
          position: absolute;
          top: 50%;
          transform: translateY(-50%);
          background: rgba(255, 255, 255, 0.1);
          color: white;
          border: none;
          width: 50px;
          height: 50px;
          border-radius: 50%;
          cursor: pointer;
          z-index: 1001;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: background 0.2s ease;
        }

        .image-gallery-nav:hover {
          background: rgba(255, 255, 255, 0.2);
        }

        .image-gallery-prev {
          left: -70px;
        }

        .image-gallery-next {
          right: -70px;
        }

        .image-gallery-image-container {
          max-width: 90vw;
          max-height: 80vh;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .image-gallery-image {
          max-width: 100%;
          max-height: 100%;
          object-fit: contain;
          border-radius: 8px;
          box-shadow: 0 10px 30px rgba(0, 0, 0, 0.5);
        }

        .image-gallery-info {
          background: rgba(0, 0, 0, 0.7);
          color: white;
          padding: 20px;
          border-radius: 8px;
          margin-top: 20px;
          text-align: center;
          min-width: 300px;
        }

        .image-gallery-info h3 {
          margin: 0 0 10px 0;
          font-size: 18px;
          font-weight: 600;
        }

        .image-gallery-info p {
          margin: 5px 0;
          font-size: 14px;
          opacity: 0.8;
        }

        .image-counter {
          margin-top: 10px;
          font-size: 12px;
          opacity: 0.6;
          font-weight: 500;
        }

        /* Mobile Responsive */
        @media (max-width: 768px) {
          .image-gallery-nav {
            width: 40px;
            height: 40px;
          }

          .image-gallery-prev {
            left: -50px;
          }

          .image-gallery-next {
            right: -50px;
          }

          .image-gallery-close {
            top: -40px;
            width: 35px;
            height: 35px;
          }

          .image-gallery-info {
            min-width: 250px;
            padding: 15px;
          }
        }

        @media (max-width: 480px) {
          .image-gallery-nav {
            position: fixed;
            top: auto;
            bottom: 100px;
            transform: none;
          }

          .image-gallery-prev {
            left: 20px;
          }

          .image-gallery-next {
            right: 20px;
          }

          .image-gallery-close {
            top: 20px;
            right: 20px;
          }
        }
      `}</style>
    </div>
  );
};

export default EnhancedTalentPortfolio;