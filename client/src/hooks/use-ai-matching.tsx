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
  creativeProfile?: {
    identity: string;
    creativeStyle: string;
    workingApproach: string;
    psychologicalTraits: string;
    marketPositioning: string;
    projectFitSpecifics: string;
    potentialChallenges: string;
  };
}

export function useDirectorMatches(projectId: number | undefined) {
  return useQuery<DirectorMatch[]>({
    queryKey: ['/api/projects', projectId, 'matches'],
    queryFn: async () => {
      if (!projectId) return [] as DirectorMatch[];
      return apiRequest<DirectorMatch[]>('GET', `/api/projects/${projectId}/matches`);
    },
    enabled: !!projectId,
  });
}

export function useMatchDetails(projectId: number | undefined, directorId: number | undefined) {
  return useQuery<DetailedMatchResults>({
    queryKey: ['/api/projects', projectId, 'directors', directorId, 'match-details'],
    queryFn: async () => {
      if (!projectId || !directorId) return {} as DetailedMatchResults;
      return apiRequest<DetailedMatchResults>('GET', `/api/projects/${projectId}/directors/${directorId}/match-details`);
    },
    enabled: !!projectId && !!directorId,
  });
}

export function useProfileRecommendations(directorId: number | undefined) {
  return useQuery<string[]>({
    queryKey: ['/api/directors', directorId, 'recommendations'],
    queryFn: async () => {
      if (!directorId) return [];
      return apiRequest<string[]>('GET', `/api/directors/${directorId}/recommendations`);
    },
    enabled: !!directorId,
  });
}

export function useProjectSuggestions(projectId: number | undefined) {
  return useQuery<string[]>({
    queryKey: ['/api/projects', projectId, 'suggestions'],
    queryFn: async () => {
      if (!projectId) return [];
      return apiRequest<string[]>('GET', `/api/projects/${projectId}/suggestions`);
    },
    enabled: !!projectId,
  });
}

export function useGenerateShortlist() {
  const generateShortlist = useCallback(
    async (projectId: number) => {
      const response = await apiRequest<any>(
        'POST',
        `/api/projects/${projectId}/generate-shortlist`
      );
      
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