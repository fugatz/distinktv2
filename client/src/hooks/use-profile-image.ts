import { useQuery } from '@tanstack/react-query';

export function useProfileImage(user: { role: string; id: number; profileImageUrl?: string | null }) {
  console.log('🔍 useProfileImage called with user:', {
    id: user.id,
    role: user.role, 
    profileImageUrl: user.profileImageUrl,
    timestamp: Date.now()
  });
  // For users that store profile images in the user table (like clients/admins)
  if (user.role === 'client' || user.role === 'admin') {
    return { profileImageUrl: user.profileImageUrl, isLoading: false };
  }

  // For directors, fetch from director profile
  const { data: directorProfile, isLoading: directorLoading } = useQuery({
    queryKey: ['/api/director/profile/current'],
    enabled: user.role === 'director',
  });

  if (user.role === 'director') {
    return {
      profileImageUrl: user.profileImageUrl || (directorProfile as any)?.photoUrl,
      isLoading: directorLoading,
    };
  }

  // For editors, fetch from editor profile  
  const { data: editorProfile, isLoading: editorLoading } = useQuery({
    queryKey: ['/api/editor/profile/current'],
    enabled: user.role === 'editor',
  });

  if (user.role === 'editor') {
    console.log('🔍 Sidebar Profile Avatar Debug:', {
      userId: user.id,
      userRole: user.role,
      userProfileImageUrl: user.profileImageUrl,
      editorProfilePhotoUrl: (editorProfile as any)?.photoUrl,
      timestamp: Date.now()
    });
    return {
      profileImageUrl: user.profileImageUrl || (editorProfile as any)?.photoUrl,
      isLoading: editorLoading,
    };
  }

  // For photographers, fetch from photographer profile
  const { data: photographerProfile, isLoading: photographerLoading } = useQuery({
    queryKey: ['/api/photographer/profile'],
    enabled: user.role === 'photographer',
  });

  if (user.role === 'photographer') {
    return {
      profileImageUrl: user.profileImageUrl || (photographerProfile as any)?.photoUrl,
      isLoading: photographerLoading,
    };
  }

  // For other roles, fall back to user profile image
  return { profileImageUrl: user.profileImageUrl, isLoading: false };
}