import { useParams } from "wouter";
import { useQuery } from "@tanstack/react-query";
import EnhancedTalentPortfolio from "../components/EnhancedTalentPortfolio";

// Generate slug from name for friendly URLs
export function generateSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '') // Remove special characters
    .replace(/\s+/g, '-') // Replace spaces with hyphens
    .replace(/-+/g, '-') // Replace multiple hyphens with single
    .trim();
}

// Parse slug back to search name
function parseSlugToName(slug: string): string {
  return slug
    .replace(/-/g, ' ')
    .split(' ')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

export default function PublicTalentPortfolio() {
  const { slug } = useParams<{ slug: string }>();

  // First, resolve the slug to get talent information
  const { data: talentInfo, isLoading: isLoadingTalent, error: talentError } = useQuery({
    queryKey: ['/api/public/talent/by-slug', slug],
    queryFn: async () => {
      const response = await fetch(`/api/public/talent/by-slug/${slug}`);
      if (!response.ok) {
        throw new Error('Talent not found');
      }
      return response.json();
    },
    enabled: !!slug
  });

  // Then fetch the portfolio data based on talent type and ID
  const { data: portfolioData, isLoading: isLoadingPortfolio, error: portfolioError } = useQuery({
    queryKey: [`/api/public/${talentInfo?.talentType}s`, talentInfo?.id, 'portfolio'],
    queryFn: async () => {
      const response = await fetch(`/api/public/${talentInfo.talentType}s/${talentInfo.id}/portfolio`);
      if (!response.ok) {
        throw new Error('Portfolio not found');
      }
      return response.json();
    },
    enabled: !!talentInfo?.id && !!talentInfo?.talentType
  });

  if (isLoadingTalent || isLoadingPortfolio) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto mb-4"></div>
          <p className="text-slate-600">Loading portfolio...</p>
        </div>
      </div>
    );
  }

  if (talentError || portfolioError || !portfolioData) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-slate-800 mb-4">Portfolio Not Found</h1>
          <p className="text-slate-600 mb-6">
            The portfolio you're looking for doesn't exist or has been moved.
          </p>
          <a 
            href="/" 
            className="inline-flex items-center px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
          >
            Return Home
          </a>
        </div>
      </div>
    );
  }

  return (
    <EnhancedTalentPortfolio 
      portfolioData={portfolioData}
      isPublicView={true}
    />
  );
}