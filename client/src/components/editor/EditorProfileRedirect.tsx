import { useEffect } from 'react';
import { useLocation, useRoute } from 'wouter';
import { useQuery } from '@tanstack/react-query';

export default function EditorProfileRedirect() {
  const [, navigate] = useLocation();
  const [match, params] = useRoute('/editor/profile/:id');
  const userId = params?.id ? parseInt(params.id) : null;
  
  // Fetch editor profile to get the profile ID from user ID
  const { data: editorProfile, isLoading, error } = useQuery({
    queryKey: [`/api/editors/user/${userId}`],
    enabled: !!userId && match,
  });
  
  useEffect(() => {
    if (editorProfile?.id) {
      // Redirect from /editor/profile/:userId to /editor/profile/:profileId/edit
      navigate(`/editor/profile/${editorProfile.id}/edit`);
    }
  }, [editorProfile, navigate]);

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#E8F4F8] to-[#D1E7DD] flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-2 text-[#2C5530]">Profile Not Found</h2>
          <p className="text-[#6A8D8D] mb-4">Could not find editor profile for user ID {userId}</p>
          <button 
            onClick={() => navigate("/editor/dashboard")}
            className="px-4 py-2 bg-[#6A8D8D] text-white rounded hover:bg-[#5A7D7D]"
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#E8F4F8] to-[#D1E7DD] flex items-center justify-center">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#6A8D8D] mx-auto mb-4"></div>
        <p className="text-[#6A8D8D]">
          {isLoading ? 'Loading profile...' : 'Redirecting to profile edit...'}
        </p>
      </div>
    </div>
  );
}