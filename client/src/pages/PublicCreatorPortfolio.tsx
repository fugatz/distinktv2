import React from 'react';
import { useParams } from 'wouter';
import EnhancedTalentPortfolio from '@/components/EnhancedTalentPortfolio';

// Error Boundary to prevent white screen on component errors
class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { err?: any; errorCount: number }
> {
  state = { err: undefined, errorCount: 0 };
  
  static getDerivedStateFromError(err: any) {
    // Ignore empty errors or errors without meaningful content
    if (!err || (typeof err === 'object' && Object.keys(err).length === 0)) {
      console.warn('Ignored empty error in Error Boundary');
      return { err: undefined, errorCount: 0 };
    }
    return { err, errorCount: 1 };
  }
  
  componentDidCatch(error: any, errorInfo: any) {
    // Only log meaningful errors
    if (error && (typeof error !== 'object' || Object.keys(error).length > 0)) {
      console.error('Portfolio Error:', error, errorInfo);
    }
  }
  
  render() {
    if (this.state.err && this.state.errorCount > 0) {
      return (
        <div className="flex items-center justify-center min-h-screen p-6">
          <div className="text-center max-w-md">
            <h1 className="text-2xl font-bold mb-4">Something went wrong</h1>
            <p className="text-gray-600 mb-4">We encountered an error loading this portfolio. Please try refreshing the page.</p>
            <button
              onClick={() => window.location.reload()}
              className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700"
            >
              Refresh Page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function PublicCreatorPortfolio() {
  const { id } = useParams<{ id: string }>();
  
  if (!id) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4">Portfolio Not Found</h1>
          <p className="text-gray-600">The requested creator portfolio could not be found.</p>
        </div>
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <EnhancedTalentPortfolio 
        talentId={parseInt(id)} 
        talentType="creator" 
      />
    </ErrorBoundary>
  );
}