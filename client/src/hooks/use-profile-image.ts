import { useQuery } from '@tanstack/react-query';

export function useProfileImage(user: { role: string; id: number; profileImageUrl?: string | null }) {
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
    const result = user.profileImageUrl || (directorProfile as any)?.photoUrl;
    console.log('🖼️ useProfileImage Director Debug:', {
      userProfileImageUrl: user.profileImageUrl,
      directorPhotoUrl: (directorProfile as any)?.photoUrl,
      finalResult: result,
      isLoading: directorLoading
    });
    return {
      profileImageUrl: result,
      isLoading: directorLoading,
    };
  }

  // For photographers, fetch from photographer profile
  const { data: photographerProfile, isLoading: photographerLoading } = useQuery({
    queryKey: ['/api/photographer/profile'],
    enabled: user.role === 'photographer',
  });

  if (user.role === 'photographer') {
    return {
      profileImageUrl: (photographerProfile as any)?.photoUrl || user.profileImageUrl,
      isLoading: photographerLoading,
    };
  }

  // For other roles, fall back to user profile image
  return { profileImageUrl: user.profileImageUrl, isLoading: false };
}