import { useEffect } from 'react';
import { useLocation } from 'wouter';
import { useAuth } from '@/lib/auth';
import { useQuery } from '@tanstack/react-query';

export default function EditorProfileEditRedirect() {
  const { user } = useAuth();
  const [, navigate] = useLocation();

  // Fetch editor profile to get the ID
  const { data: editorProfile, isLoading } = useQuery({
    queryKey: [`/api/editors/user/${user?.id}`],
    enabled: !!user?.id && user.role === "editor",
  });

  useEffect(() => {
    if (editorProfile?.id) {
      navigate(`/editor/profile/${editorProfile.id}/edit`);
    }
  }, [editorProfile, navigate]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#E8F4F8] to-[#D1E7DD] flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#6A8D8D] mx-auto mb-4"></div>
          <p className="text-[#6A8D8D]">Loading profile...</p>
        </div>
      </div>
    );
  }

  return null;
}