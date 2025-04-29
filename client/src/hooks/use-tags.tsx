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
    queryFn: async () => {
      const response = await apiRequest("GET", "/api/tags");
      return response.json();
    },
    refetchOnWindowFocus: false,
  });

  // Get tags by type (self or curator)
  const useTagsByType = (type: string) => {
    return useQuery({
      queryKey: ["/api/tags/type", type],
      queryFn: async () => {
        const response = await apiRequest("GET", `/api/tags/type/${type}`);
        return response.json();
      },
      enabled: type === "self" || type === "curator",
      refetchOnWindowFocus: false,
    });
  };

  // Get tags by category
  const useTagsByCategory = (category: string) => {
    return useQuery({
      queryKey: ["/api/tags/category", category],
      queryFn: async () => {
        const response = await apiRequest("GET", `/api/tags/category/${category}`);
        return response.json();
      },
      enabled: !!category,
      refetchOnWindowFocus: false,
    });
  };

  // Get tags by category and type
  const useTagsByCategoryAndType = (category: string, type: string) => {
    return useQuery({
      queryKey: ["/api/tags/category", category, "type", type],
      queryFn: async () => {
        const response = await apiRequest("GET", `/api/tags/category/${category}/type/${type}`);
        return response.json();
      },
      enabled: !!category && (type === "self" || type === "curator"),
      refetchOnWindowFocus: false,
    });
  };

  // Create a new tag
  const createTagMutation = useMutation({
    mutationFn: async (tagData: { name: string; category: string; type: string }) => {
      const response = await apiRequest("POST", "/api/tags", tagData);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tags"] });
    },
  });

  // Add a tag to a director
  const addDirectorTagMutation = useMutation({
    mutationFn: async ({
      directorId,
      tagId,
    }: {
      directorId: number;
      tagId: number;
    }) => {
      const response = await apiRequest(
        "POST", 
        `/api/directors/${directorId}/tags`, 
        { tagId }
      );
      return response.json();
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["/api/directors", variables.directorId] });
    },
  });

  // Remove a tag from a director
  const removeDirectorTagMutation = useMutation({
    mutationFn: async ({
      directorId,
      tagId,
    }: {
      directorId: number;
      tagId: number;
    }) => {
      const response = await apiRequest(
        "DELETE", 
        `/api/directors/${directorId}/tags/${tagId}`
      );
      return response.json();
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["/api/directors", variables.directorId] });
    },
  });

  // Add a tag to a project
  const addProjectTagMutation = useMutation({
    mutationFn: async ({
      projectId,
      tagId,
    }: {
      projectId: number;
      tagId: number;
    }) => {
      const response = await apiRequest(
        "POST", 
        `/api/projects/${projectId}/tags`, 
        { tagId }
      );
      return response.json();
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["/api/projects", variables.projectId] });
    },
  });

  // Remove all tags from a project
  const removeProjectTagsMutation = useMutation({
    mutationFn: async (projectId: number) => {
      const response = await apiRequest(
        "DELETE", 
        `/api/projects/${projectId}/tags`
      );
      return response.json();
    },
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