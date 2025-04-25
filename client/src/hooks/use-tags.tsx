import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";

export interface Tag {
  id: number;
  name: string;
  category: string;
  type: string;
}

// Hook for fetching and managing tags
export function useTags() {
  // Get all tags
  const {
    data: tags,
    isLoading: isLoadingTags,
    error: tagsError,
  } = useQuery({
    queryKey: ["/api/tags"],
    queryFn: () => apiRequest("/api/tags"),
    refetchOnWindowFocus: false,
  });

  // Get tags by type (self or curator)
  const useTagsByType = (type: string) => {
    return useQuery({
      queryKey: ["/api/tags/type", type],
      queryFn: () => apiRequest(`/api/tags/type/${type}`),
      enabled: type === "self" || type === "curator",
      refetchOnWindowFocus: false,
    });
  };

  // Get tags by category
  const useTagsByCategory = (category: string) => {
    return useQuery({
      queryKey: ["/api/tags/category", category],
      queryFn: () => apiRequest(`/api/tags/category/${category}`),
      enabled: !!category,
      refetchOnWindowFocus: false,
    });
  };

  // Get tags by category and type
  const useTagsByCategoryAndType = (category: string, type: string) => {
    return useQuery({
      queryKey: ["/api/tags/category", category, "type", type],
      queryFn: () => apiRequest(`/api/tags/category/${category}/type/${type}`),
      enabled: !!category && (type === "self" || type === "curator"),
      refetchOnWindowFocus: false,
    });
  };

  // Create a new tag
  const createTagMutation = useMutation({
    mutationFn: (tagData: { name: string; category: string; type: string }) => 
      apiRequest("/api/tags", {
        method: "POST",
        body: JSON.stringify(tagData),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tags"] });
    },
  });

  // Add a tag to a director
  const addDirectorTagMutation = useMutation({
    mutationFn: ({
      directorId,
      tagId,
    }: {
      directorId: number;
      tagId: number;
    }) =>
      apiRequest(`/api/directors/${directorId}/tags`, {
        method: "POST",
        body: JSON.stringify({ tagId }),
      }),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["/api/directors", variables.directorId] });
    },
  });

  // Remove a tag from a director
  const removeDirectorTagMutation = useMutation({
    mutationFn: ({
      directorId,
      tagId,
    }: {
      directorId: number;
      tagId: number;
    }) =>
      apiRequest(`/api/directors/${directorId}/tags/${tagId}`, {
        method: "DELETE",
      }),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["/api/directors", variables.directorId] });
    },
  });

  // Add a tag to a project
  const addProjectTagMutation = useMutation({
    mutationFn: ({
      projectId,
      tagId,
    }: {
      projectId: number;
      tagId: number;
    }) =>
      apiRequest(`/api/projects/${projectId}/tags`, {
        method: "POST",
        body: JSON.stringify({ tagId }),
      }),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["/api/projects", variables.projectId] });
    },
  });

  // Remove all tags from a project
  const removeProjectTagsMutation = useMutation({
    mutationFn: (projectId: number) =>
      apiRequest(`/api/projects/${projectId}/tags`, {
        method: "DELETE",
      }),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["/api/projects", variables] });
    },
  });

  return {
    // Queries
    tags,
    isLoadingTags,
    tagsError,
    useTagsByType,
    useTagsByCategory,
    useTagsByCategoryAndType,
    
    // Mutations
    createTag: createTagMutation.mutate,
    isCreatingTag: createTagMutation.isPending,
    createTagError: createTagMutation.error,
    
    addDirectorTag: addDirectorTagMutation.mutate,
    isAddingDirectorTag: addDirectorTagMutation.isPending,
    addDirectorTagError: addDirectorTagMutation.error,
    
    removeDirectorTag: removeDirectorTagMutation.mutate,
    isRemovingDirectorTag: removeDirectorTagMutation.isPending,
    removeDirectorTagError: removeDirectorTagMutation.error,
    
    addProjectTag: addProjectTagMutation.mutate,
    isAddingProjectTag: addProjectTagMutation.isPending,
    addProjectTagError: addProjectTagMutation.error,
    
    removeProjectTags: removeProjectTagsMutation.mutate,
    isRemovingProjectTags: removeProjectTagsMutation.isPending,
    removeProjectTagsError: removeProjectTagsMutation.error,
  };
}