import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { PageContainer } from "@/components/layout/page-container";
import { DirectorCard } from "@/components/directors/director-card";
import { DirectorFilters, type FiltersState } from "@/components/directors/director-filters";
import { Pagination } from "@/components/directors/pagination";
import { useToast } from "@/hooks/use-toast";
import { API_ROUTES } from "@/lib/constants";

interface Director {
  id: number;
  name: string;
  location: string;
  bio?: string;
  profileImageUrl?: string;
  tags: { id: number; name: string }[];
  reelUrl?: string;
  reelThumbnail?: string;
  matchScore?: number;
}

export default function DirectorDiscovery() {
  const { toast } = useToast();
  const [currentPage, setCurrentPage] = useState(1);
  const [filters, setFilters] = useState<FiltersState>({
    style: [],
    industry: [],
    experience: "any",
    budgetMin: 50000,
    budgetMax: 100000,
  });

  // Fetch directors with filters
  const { data, isLoading } = useQuery<{ directors: Director[]; totalPages: number }>({
    queryKey: [API_ROUTES.DIRECTORS, currentPage, filters],
    keepPreviousData: true,
  });

  const directors = data?.directors || [];
  const totalPages = data?.totalPages || 1;

  // Handle filter changes
  const handleApplyFilters = (newFilters: FiltersState) => {
    setFilters(newFilters);
    setCurrentPage(1); // Reset to first page when filters change
  };

  // Handle shortlisting a director
  const handleShortlistDirector = (directorId: number) => {
    toast({
      title: "Director shortlisted",
      description: "The director has been added to your shortlist.",
    });
  };

  return (
    <PageContainer title="Discover Directors">
      <div className="pb-5 border-b border-gray-200 mb-8 flex flex-col sm:flex-row justify-between sm:items-center">
        <h1 className="text-3xl font-bold leading-tight text-gray-900 mb-4 sm:mb-0">
          Discover Directors
        </h1>
      </div>

      <div className="lg:grid lg:grid-cols-12 lg:gap-8">
        {/* Filters */}
        <DirectorFilters
          onApplyFilters={handleApplyFilters}
          initialFilters={filters}
        />

        {/* Director grid */}
        <div className="mt-6 lg:mt-0 lg:col-span-9">
          {isLoading ? (
            <div className="py-12 text-center">Loading directors...</div>
          ) : directors.length === 0 ? (
            <div className="bg-white shadow rounded-lg p-8 text-center">
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                No directors found
              </h3>
              <p className="text-gray-500">
                Try adjusting your filters to see more results.
              </p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
                {directors.map((director) => (
                  <DirectorCard
                    key={director.id}
                    director={director}
                    onShortlist={handleShortlistDirector}
                  />
                ))}
              </div>

              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={setCurrentPage}
              />
            </>
          )}
        </div>
      </div>
    </PageContainer>
  );
}
