import React from 'react';
import { useParams } from 'wouter';
import EnhancedTalentPortfolio from '@/components/EnhancedTalentPortfolio';

export default function PublicPhotographerPortfolio() {
  const { id } = useParams<{ id: string }>();
  
  if (!id) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4">Portfolio Not Found</h1>
          <p className="text-gray-600">The requested photographer portfolio could not be found.</p>
        </div>
      </div>
    );
  }

  return (
    <EnhancedTalentPortfolio 
      talentId={parseInt(id)} 
      talentType="photographer" 
    />
  );
}