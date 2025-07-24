import { useEffect } from 'react';
import { useLocation, useRoute } from 'wouter';

export default function EditorProfileRedirect() {
  const [, navigate] = useLocation();
  const [match, params] = useRoute('/editor/profile/:id');
  
  useEffect(() => {
    if (match && params?.id) {
      // Redirect from /editor/profile/:id to /editor/profile/:id/edit
      navigate(`/editor/profile/${params.id}/edit`);
    }
  }, [match, params, navigate]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#E8F4F8] to-[#D1E7DD] flex items-center justify-center">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#6A8D8D] mx-auto mb-4"></div>
        <p className="text-[#6A8D8D]">Redirecting to profile edit...</p>
      </div>
    </div>
  );
}