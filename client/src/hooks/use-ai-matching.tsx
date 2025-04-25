import { useCallback } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";

export interface DirectorMatch {
  directorId: number;
  matchScore: number;
  matchReasons: string[];
  matchTags: string[];
}

export interface DetailedMatchResults {
  overallScore: number;
  categoryScores: {
    style: number;
    industry: number;
    experience: number;
    budget: number;
    availability: number;
    portfolio: number;
  };
  explanation: string;
}

export function useDirectorMatches(projectId: number | undefined) {
  return useQuery({
    queryKey: ['/api/projects', projectId, 'matches'],
    queryFn: async () => {
      if (!projectId) return [] as DirectorMatch[];
      return apiRequest(`/api/projects/${projectId}/matches`);
    },
    enabled: !!projectId,
  });
}

export function useMatchDetails(projectId: number | undefined, directorId: number | undefined) {
  return useQuery({
    queryKey: ['/api/projects', projectId, 'directors', directorId, 'match-details'],
    queryFn: async () => {
      if (!projectId || !directorId) return null as DetailedMatchResults | null;
      return apiRequest(`/api/projects/${projectId}/directors/${directorId}/match-details`);
    },
    enabled: !!projectId && !!directorId,
  });
}

export function useProfileRecommendations(directorId: number | undefined) {
  return useQuery({
    queryKey: ['/api/directors', directorId, 'recommendations'],
    queryFn: async () => {
      if (!directorId) return [] as string[];
      return apiRequest(`/api/directors/${directorId}/recommendations`);
    },
    enabled: !!directorId,
  });
}

export function useProjectSuggestions(projectId: number | undefined) {
  return useQuery({
    queryKey: ['/api/projects', projectId, 'suggestions'],
    queryFn: async () => {
      if (!projectId) return [] as string[];
      return apiRequest(`/api/projects/${projectId}/suggestions`);
    },
    enabled: !!projectId,
  });
}

export function useGenerateShortlist() {
  const generateShortlist = useCallback(
    async (projectId: number) => {
      const response = await apiRequest(`/api/projects/${projectId}/generate-shortlist`, {
        method: 'POST'
      });
      
      // Invalidate the project shortlist query
      queryClient.invalidateQueries({ queryKey: ['/api/projects', projectId, 'shortlist'] });
      
      return response;
    },
    []
  );

  return useMutation({
    mutationFn: generateShortlist,
  });
}