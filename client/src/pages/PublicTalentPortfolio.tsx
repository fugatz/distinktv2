import React from 'react';
import { useParams } from 'wouter';
import { useQuery } from '@tanstack/react-query';
import EnhancedTalentPortfolio from '@/components/EnhancedTalentPortfolio';

interface PortfolioData {
  id: number;
  name: string;
  urlSlug: string;
  talentType: 'director' | 'photographer' | 'editor' | 'creator';
  bio?: string;
  website?: string;
  location?: string;
  photoUrl?: string;
  reelUrl?: string;
  portfolioItems: any[];
}

export default function PublicTalentPortfolio() {
  const { slug } = useParams<{ slug: string }>();
  
  const { data: portfolioData, isLoading, error } = useQuery<PortfolioData>({
    queryKey: [`/api/portfolio/${slug}`],
    enabled: !!slug,
  });

  if (!slug) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4">Portfolio Not Found</h1>
          <p className="text-gray-600">No portfolio slug provided.</p>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-gray-600">Loading portfolio...</p>
        </div>
      </div>
    );
  }

  if (error || !portfolioData) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4">Portfolio Not Found</h1>
          <p className="text-gray-600">
            The portfolio for "{slug}" could not be found. 
            {error instanceof Error && ` Error: ${error.message}`}
          </p>
        </div>
      </div>
    );
  }

  return (
    <EnhancedTalentPortfolio 
      talentId={portfolioData.id} 
      talentType={portfolioData.talentType}
      className="slug-based-portfolio"
    />
  );
}