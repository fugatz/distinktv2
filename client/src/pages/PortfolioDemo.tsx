import React, { useState } from 'react';
import EnhancedTalentPortfolio from '@/components/EnhancedTalentPortfolio';
import { useQuery } from '@tanstack/react-query';

const PortfolioDemo = () => {
  const [selectedTalent, setSelectedTalent] = useState<{ id: number; type: string; name: string } | null>(null);

  // Fetch available talent for demo
  const { data: directors } = useQuery({
    queryKey: ['/api/admin/directors'],
    queryFn: async () => {
      const response = await fetch('/api/admin/directors', {
        credentials: 'include'
      });
      if (!response.ok) throw new Error('Failed to fetch directors');
      return response.json();
    }
  });

  const { data: creators } = useQuery({
    queryKey: ['/api/admin/creators'],
    queryFn: async () => {
      const response = await fetch('/api/admin/creators', {
        credentials: 'include'
      });
      if (!response.ok) throw new Error('Failed to fetch creators');
      return response.json();
    }
  });

  const availableTalent = [
    ...(directors?.directors || []).slice(0, 3).map((d: any) => ({
      id: d.id,
      type: 'director',
      name: d.name || 'Director',
      profileId: d.id
    })),
    ...(creators?.creators || []).slice(0, 3).map((c: any) => ({
      id: c.id,
      type: 'creator', 
      name: c.name || 'Creator',
      profileId: c.id
    }))
  ];

  if (selectedTalent) {
    return (
      <div className="min-h-screen">
        <div className="bg-white border-b p-4">
          <button
            onClick={() => setSelectedTalent(null)}
            className="text-blue-600 hover:text-blue-800 font-medium"
          >
            ← Back to Demo Selection
          </button>
        </div>
        <EnhancedTalentPortfolio
          talentId={selectedTalent.profileId}
          talentType={selectedTalent.type as any}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-light text-gray-800 mb-4">
            Enhanced Portfolio System
          </h1>
          <p className="text-lg text-gray-600">
            Multi-talent portfolio component with dynamic navigation, 16:9 aspect ratio grid, 
            and comprehensive metadata display
          </p>
        </div>

        <div className="bg-white rounded-lg shadow-sm border p-8">
          <h2 className="text-2xl font-semibold text-gray-800 mb-6">
            Select Talent to View Portfolio
          </h2>
          
          {availableTalent.length === 0 ? (
            <div className="text-center py-12">
              <div className="text-gray-500 mb-4">No talent profiles available for demo</div>
              <p className="text-sm text-gray-400">
                Please ensure you have talent profiles with portfolio items in the database
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {availableTalent.map((talent) => (
                <div
                  key={`${talent.type}-${talent.id}`}
                  onClick={() => setSelectedTalent(talent)}
                  className="border rounded-lg p-6 hover:shadow-md transition-shadow cursor-pointer bg-gray-50 hover:bg-gray-100"
                >
                  <div className="text-lg font-medium text-gray-800 mb-2">
                    {talent.name}
                  </div>
                  <div className="text-sm text-gray-600 uppercase tracking-wide">
                    {talent.type}
                  </div>
                  <div className="mt-4 text-blue-600 text-sm font-medium">
                    View Portfolio →
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="mt-8 bg-white rounded-lg shadow-sm border p-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">
            Portfolio Features
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <div className="flex items-center text-sm text-gray-600">
                <div className="w-2 h-2 bg-green-500 rounded-full mr-3"></div>
                Dynamic navigation based on content
              </div>
              <div className="flex items-center text-sm text-gray-600">
                <div className="w-2 h-2 bg-green-500 rounded-full mr-3"></div>
                16:9 aspect ratio grid layout
              </div>
              <div className="flex items-center text-sm text-gray-600">
                <div className="w-2 h-2 bg-green-500 rounded-full mr-3"></div>
                Video indicators and thumbnails
              </div>
              <div className="flex items-center text-sm text-gray-600">
                <div className="w-2 h-2 bg-green-500 rounded-full mr-3"></div>
                Featured items highlighting
              </div>
            </div>
            <div className="space-y-2">
              <div className="flex items-center text-sm text-gray-600">
                <div className="w-2 h-2 bg-green-500 rounded-full mr-3"></div>
                Engagement metrics (creators)
              </div>
              <div className="flex items-center text-sm text-gray-600">
                <div className="w-2 h-2 bg-green-500 rounded-full mr-3"></div>
                Bio, Press, Contact sections
              </div>
              <div className="flex items-center text-sm text-gray-600">
                <div className="w-2 h-2 bg-green-500 rounded-full mr-3"></div>
                Analytics dashboard (creators)
              </div>
              <div className="flex items-center text-sm text-gray-600">
                <div className="w-2 h-2 bg-green-500 rounded-full mr-3"></div>
                Responsive mobile design
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PortfolioDemo;