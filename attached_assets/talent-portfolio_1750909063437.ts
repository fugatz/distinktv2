import React from 'react';

// Enums matching your database
enum PortfolioCategory {
  FEATURES = 'features',
  COMMERCIALS = 'commercials',
  MUSIC_VIDEOS = 'music_videos',
  DOCUMENTARY = 'documentary',
  SHORT_FILMS = 'short_films',
  OTHER = 'other'
}

enum DirectorRole {
  DIRECTOR_ONLY = 'Director only',
  DIRECTOR_DP = 'Director+DP',
  DIRECTOR_EDITOR = 'Director+Editor',
  FULL_CREATIVE_LEAD = 'Full Creative Lead'
}

enum BudgetTier {
  LOW_BUDGET = 'Low Budget',
  MID_RANGE = 'Mid-Range',
  HIGH_END = 'High-End',
  PREMIUM = 'Premium'
}

// Director Portfolio Item
interface DirectorPortfolioItem {
  id: string;
  directorId: string;
  title: string;
  description?: string;
  category: PortfolioCategory;
  imageUrl?: string;
  videoUrl?: string;
  thumbnailUrl?: string;
  clientName?: string;
  year?: number;
  sortOrder?: number;
  featured?: boolean;
  
  // Enhanced metadata
  creativeIntent?: string;
  technicalApproach?: string;
  clientContext?: string;
  directorRole?: DirectorRole;
  budgetTier?: BudgetTier;
  productionChallenges?: string;
  creativeCategories?: string[];
  visualStyles?: string[];
}

// Creator Portfolio Item
interface CreatorPortfolioItem {
  id: string;
  creatorId: string;
  title: string;
  description?: string;
  contentType: 'post' | 'story' | 'reel' | 'video' | 'carousel' | 'live';
  platform: 'tiktok' | 'youtube' | 'instagram' | 'twitter' | 'linkedin' | 'facebook';
  
  // Media
  contentUrl?: string;
  thumbnailUrl?: string;
  mediaUrls?: string[];
  embedCode?: string;
  
  // Performance
  views?: number;
  likes?: number;
  comments?: number;
  shares?: number;
  saves?: number;
  engagementRate?: number;
  
  // Content details
  publishedAt?: string;
  contentTags?: string[];
  contentCategory?: string;
  brandMention?: boolean;
  isSponsored?: boolean;
  campaignName?: string;
  brandName?: string;
  
  // Display
  isFeature?: boolean;
  displayOrder?: number;
}

// Editor Portfolio Item
interface EditorPortfolioItem {
  id: string;
  editorId: string;
  title: string;
  description?: string;
  category?: string;
  clientName?: string;
  agencyName?: string;
  year?: number;
  featured?: boolean;
  
  // Media
  mediaType?: string;
  videoUrl?: string;
  thumbnailUrl?: string;
  vimeoId?: string;
  youtubeId?: string;
  durationSeconds?: number;
  
  // Project details
  projectType?: string;
  directorName?: string;
  role?: string;
  softwareUsed?: string[];
  styleTags?: string[];
  categoryTags?: string[];
  displayOrder?: number;
}

// Photographer Portfolio Item
interface PhotographerPortfolioItem {
  id: string;
  photographerId: string;
  title: string;
  description?: string;
  category?: string;
  imageUrl: string;
  thumbnailUrl?: string;
  clientName?: string;
  year?: number;
  featured?: boolean;
  styleTags?: string[];
  displayOrder?: number;
}

// Base talent data
interface BaseTalentData {
  id: string;
  name: string;
  talentType: 'director' | 'creator' | 'editor' | 'photographer';
  bio?: {
    content: string;
    imageUrl?: string;
  };
  press?: Array<{
    id: string;
    title: string;
    publication: string;
    date: string;
    link?: string;
  }>;
  contact?: {
    email?: string;
    agent?: string;
    phone?: string;
    website?: string;
  };
}

// Talent-specific data types
interface DirectorData extends BaseTalentData {
  talentType: 'director';
  portfolioItems: DirectorPortfolioItem[];
}

interface CreatorData extends BaseTalentData {
  talentType: 'creator';
  portfolioItems: CreatorPortfolioItem[];
  analytics?: {
    totalViews: number;
    totalEngagement: number;
    avgEngagementRate: number;
  };
}

interface EditorData extends BaseTalentData {
  talentType: 'editor';
  portfolioItems: EditorPortfolioItem[];
}

interface PhotographerData extends BaseTalentData {
  talentType: 'photographer';
  portfolioItems: PhotographerPortfolioItem[];
}

type TalentData = DirectorData | CreatorData | EditorData | PhotographerData;

interface TalentPortfolioProps {
  data: TalentData;
}

const TalentPortfolio: React.FC<TalentPortfolioProps> = ({ data }) => {
  const [activeSection, setActiveSection] = React.useState<string>('all');
  const [activeCategory, setActiveCategory] = React.useState<string>('all');

  // Generate navigation items based on talent type and available content
  const navItems = React.useMemo(() => {
    const items = [];
    
    if (data.talentType === 'director') {
      const directorData = data as DirectorData;
      const categories = [...new Set(directorData.portfolioItems.map(item => item.category))];
      
      items.push({ id: 'all', label: 'ALL WORK' });
      categories.forEach(cat => {
        const label = cat.replace(/_/g, ' ').toUpperCase();
        items.push({ id: cat, label });
      });
    } else if (data.talentType === 'creator') {
      const creatorData = data as CreatorData;
      const platforms = [...new Set(creatorData.portfolioItems.map(item => item.platform))];
      
      items.push({ id: 'all', label: 'ALL CONTENT' });
      platforms.forEach(platform => {
        items.push({ id: platform, label: platform.toUpperCase() });
      });
      if (creatorData.analytics) {
        items.push({ id: 'analytics', label: 'ANALYTICS' });
      }
    } else if (data.talentType === 'editor' || data.talentType === 'photographer') {
      items.push({ id: 'all', label: 'PORTFOLIO' });
    }
    
    if (data.bio) items.push({ id: 'bio', label: 'BIO' });
    if (data.press && data.press.length > 0) items.push({ id: 'press', label: 'PRESS' });
    if (data.contact) items.push({ id: 'contact', label: 'CONTACT' });
    
    return items;
  }, [data]);

  // Filter portfolio items based on active section
  const filteredItems = React.useMemo(() => {
    if (activeSection === 'bio' || activeSection === 'press' || activeSection === 'contact' || activeSection === 'analytics') {
      return [];
    }
    
    let items: any[] = [];
    
    if (data.talentType === 'director') {
      const directorData = data as DirectorData;
      items = directorData.portfolioItems;
      if (activeSection !== 'all') {
        items = items.filter(item => item.category === activeSection);
      }
    } else if (data.talentType === 'creator') {
      const creatorData = data as CreatorData;
      items = creatorData.portfolioItems;
      if (activeSection !== 'all') {
        items = items.filter(item => item.platform === activeSection);
      }
    } else {
      items = data.portfolioItems;
    }
    
    // Sort by displayOrder/sortOrder if available, then featured
    return items.sort((a, b) => {
      const orderA = a.sortOrder || a.displayOrder || 999;
      const orderB = b.sortOrder || b.displayOrder || 999;
      if (a.featured && !b.featured) return -1;
      if (!a.featured && b.featured) return 1;
      return orderA - orderB;
    });
  }, [data, activeSection]);

  const formatNumber = (num?: number) => {
    if (!num) return '0';
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
    return num.toString();
  };

  return (
    <div className="talent-portfolio">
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
        }

        .portfolio-card:hover {
          transform: translateY(-5px);
          box-shadow: 0 5px 20px rgba(0,0,0,0.15);
        }

        .portfolio-card.featured {
          border: 2px solid #000;
        }

        .media-container {
          width: 100%;
          height: 0;
          padding-bottom: 56.25%; /* 16:9 aspect ratio */
          background-size: cover;
          background-position: center;
          background-color: #333;
          position: relative;
          overflow: hidden;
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
        }

        .portfolio-meta {
          font-size: 14px;
          color: #666;
          display: flex;
          gap: 15px;
          flex-wrap: wrap;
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
        }

        .stat {
          font-size: 13px;
          color: #666;
        }

        .stat-value {
          font-weight: 600;
          color: #333;
          margin-right: 4px;
        }

        .bio-section, .press-section, .contact-section {
          max-width: 800px;
          margin: 0 auto;
        }

        .bio-section {
          line-height: 1.8;
          color: #333;
          font-size: 16px;
        }

        .press-item {
          margin-bottom: 30px;
          padding-bottom: 30px;
          border-bottom: 1px solid #e0e0e0;
          cursor: pointer;
          transition: transform 0.2s ease;
        }

        .press-item:hover {
          transform: translateX(10px);
        }

        .press-title {
          font-size: 18px;
          font-weight: 600;
          margin-bottom: 5px;
          color: #333;
        }

        .press-publication {
          color: #666;
          font-style: italic;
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
        }
      `}</style>

      <header className="header">
        <h1 className="talent-name">{data.name}</h1>
        <div className="talent-type">{data.talentType.toUpperCase()}</div>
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
            {filteredItems.map((item: any) => (
              <div key={item.id} className={`portfolio-card ${item.featured ? 'featured' : ''}`}>
                <div 
                  className="media-container"
                  style={{ 
                    backgroundImage: `url(${item.thumbnailUrl || item.imageUrl || '/placeholder.jpg'})` 
                  }}
                >
                  {(item.videoUrl || item.vimeoId || item.youtubeId) && (
                    <div className="video-indicator"></div>
                  )}
                </div>
                <div className="portfolio-info">
                  <div className="portfolio-title">{item.title}</div>
                  <div className="portfolio-meta">
                    {item.clientName && <div className="meta-item">Client: {item.clientName}</div>}
                    {item.year && <div className="meta-item">{item.year}</div>}
                    {item.directorRole && <div className="meta-item">{item.directorRole}</div>}
                    {item.platform && <div className="meta-item">{item.platform}</div>}
                  </div>
                  {data.talentType === 'creator' && item.views && (
                    <div className="engagement-stats">
                      <div className="stat">
                        <span className="stat-value">{formatNumber(item.views)}</span>views
                      </div>
                      <div className="stat">
                        <span className="stat-value">{formatNumber(item.likes)}</span>likes
                      </div>
                      {item.engagementRate && (
                        <div className="stat">
                          <span className="stat-value">{(item.engagementRate * 100).toFixed(1)}%</span>engagement
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Bio Section */}
        {activeSection === 'bio' && data.bio && (
          <div className="bio-section">
            <p>{data.bio.content}</p>
          </div>
        )}

        {/* Press Section */}
        {activeSection === 'press' && data.press && (
          <div className="press-section">
            {data.press.map(item => (
              <div key={item.id} className="press-item">
                <div className="press-title">{item.title}</div>
                <div className="press-publication">
                  {item.publication} - {item.date}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Contact Section */}
        {activeSection === 'contact' && data.contact && (
          <div className="contact-section">
            {data.contact.email && (
              <div className="contact-item">
                <span className="contact-label">Email:</span> {data.contact.email}
              </div>
            )}
            {data.contact.agent && (
              <div className="contact-item">
                <span className="contact-label">Agent:</span> {data.contact.agent}
              </div>
            )}
            {data.contact.phone && (
              <div className="contact-item">
                <span className="contact-label">Phone:</span> {data.contact.phone}
              </div>
            )}
            {data.contact.website && (
              <div className="contact-item">
                <span className="contact-label">Website:</span> {data.contact.website}
              </div>
            )}
          </div>
        )}

        {/* Analytics Section (Creator only) */}
        {activeSection === 'analytics' && data.talentType === 'creator' && (data as CreatorData).analytics && (
          <div className="analytics-section">
            <div className="analytics-grid">
              <div className="analytics-card">
                <div className="analytics-value">
                  {formatNumber((data as CreatorData).analytics!.totalViews)}
                </div>
                <div className="analytics-label">Total Views</div>
              </div>
              <div className="analytics-card">
                <div className="analytics-value">
                  {formatNumber((data as CreatorData).analytics!.totalEngagement)}
                </div>
                <div className="analytics-label">Total Engagement</div>
              </div>
              <div className="analytics-card">
                <div className="analytics-value">
                  {((data as CreatorData).analytics!.avgEngagementRate * 100).toFixed(1)}%
                </div>
                <div className="analytics-label">Avg Engagement Rate</div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default TalentPortfolio;

// Example usage with different talent types
export const sampleDirectorData: DirectorData = {
  id: '1',
  name: "Phedon Papamichael",
  talentType: 'director',
  portfolioItems: [
    {
      id: '1',
      directorId: '1',
      title: "THE TRIAL OF THE CHICAGO 7",
      category: PortfolioCategory.FEATURES,
      thumbnailUrl: "/path-to-thumbnail.jpg",
      videoUrl: "https://vimeo.com/123456",
      clientName: "Netflix",
      year: 2020,
      featured: true,
      directorRole: DirectorRole.DIRECTOR_DP,
      budgetTier: BudgetTier.HIGH_END,
      creativeIntent: "Capture the energy and chaos of the 1968 protests",
      visualStyles: ["Handheld", "Documentary-style", "Period accurate"]
    }
  ],
  bio: {
    content: "Award-winning cinematographer and director..."
  }
};

export const sampleCreatorData: CreatorData = {
  id: '2',
  name: "Sarah Johnson",
  talentType: 'creator',
  portfolioItems: [
    {
      id: '1',
      creatorId: '2',
      title: "Day in the Life: NYC Fashion Week",
      contentType: 'reel',
      platform: 'instagram',
      thumbnailUrl: "/path-to-thumb.jpg",
      contentUrl: "https://instagram.com/p/xyz",
      views: 1500000,
      likes: 125000,
      comments: 3400,
      shares: 8900,
      engagementRate: 0.089,
      isSponsored: true,
      brandName: "Dior",
      isFeature: true
    }
  ],
  analytics: {
    totalViews: 25000000,
    totalEngagement: 2500000,
    avgEngagementRate: 0.10
  }
};