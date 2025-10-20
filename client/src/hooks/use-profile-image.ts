import { useQuery } from '@tanstack/react-query';

export function useProfileImage(user: { role: string; id: number; profileImageUrl?: string | null }) {
  const roleToEndpoint: Record<string, string> = {
    director: '/api/director/profile/current',
    editor: '/api/editor/profile/current',
    photographer: '/api/photographer/profile',
  };

  const endpoint = roleToEndpoint[user.role];
  const needsFetch = Boolean(endpoint) && !user.profileImageUrl;

  const { data, isLoading } = useQuery({
    queryKey: needsFetch ? [endpoint] : ['/noop/profile-image'],
    enabled: needsFetch,
  });

  return {
    profileImageUrl: user.profileImageUrl || (data as any)?.photoUrl,
    isLoading: needsFetch ? isLoading : false,
  };
}
