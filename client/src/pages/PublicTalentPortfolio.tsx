import { useRoute } from 'wouter';
import { useQuery } from '@tanstack/react-query';
import EnhancedTalentPortfolio from '../components/EnhancedTalentPortfolio';
// Simple loading component since LoadingSpinner doesn't exist
const LoadingSpinner = ({ size = "md" }: { size?: string }) => (
  <div className="flex justify-center items-center">
    <div className={`animate-spin rounded-full border-2 border-gray-300 border-t-primary ${size === 'lg' ? 'h-12 w-12' : 'h-8 w-8'}`}></div>
  </div>
);

// Utility function to generate slug from name
export function generateSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '') // Remove special characters
    .replace(/\s+/g, '-') // Replace spaces with hyphens
    .replace(/-+/g, '-') // Replace multiple hyphens with single
    .trim();
}

// Utility function to parse slug back to search term
function parseSlugToName(slug: string): string {
  return slug
    .replace(/-/g, ' ')
    .split(' ')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

export default function PublicTalentPortfolio() {
  const [, params] = useRoute('/portfolio/:slug');
  const slug = params?.slug;

  // Query to find talent by slug/name
  const { data: talentData, isLoading, error } = useQuery({
    queryKey: [`/api/public/talent/by-slug/${slug}`],
    queryFn: async () => {
      const response = await fetch(`/api/public/talent/by-slug/${slug}`);
      if (!response.ok) {
        throw new Error(`Failed to fetch talent portfolio`);
      }
      return response.json();
    },
    enabled: !!slug
  });

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (error || !talentData) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Portfolio Not Found</h1>
          <p className="text-gray-600 mb-6">
            We couldn't find a portfolio with the name "{parseSlugToName(slug || '')}"
          </p>
          <a 
            href="/" 
            className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-primary hover:bg-primary/90"
          >
            Back to Home
          </a>
        </div>
      </div>
    );
  }

  // Pass the data to the EnhancedTalentPortfolio component
  return (
    <EnhancedTalentPortfolio
      talentType={talentData.talentType}
      talentId={talentData.id}
      isPublic={true}
    />
  );
}