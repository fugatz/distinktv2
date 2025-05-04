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
      return apiRequest("GET", "/api/tags");
    },
    refetchOnWindowFocus: false,
  });

  // Get tags by type (self or curator)
  const useTagsByType = (type: string) => {
    // Standardize type to match our database format (Self or Curator)
    const formattedType = type.toLowerCase() === "self" ? "Self" : "Curator";
    
    return useQuery({
      queryKey: ["/api/tags/type", formattedType],
      queryFn: async () => {
        return apiRequest("GET", `/api/tags/type/${formattedType}`);
      },
      enabled: type.toLowerCase() === "self" || type.toLowerCase() === "curator",
      refetchOnWindowFocus: false,
    });
  };

  // Get tags by category
  const useTagsByCategory = (category: string) => {
    return useQuery({
      queryKey: ["/api/tags/category", category],
      queryFn: async () => {
        return apiRequest("GET", `/api/tags/category/${category}`);
      },
      enabled: !!category,
      refetchOnWindowFocus: false,
    });
  };

  // Get tags by category and type
  const useTagsByCategoryAndType = (category: string, type: string) => {
    // Standardize type to match our database format (Self or Curator)
    const formattedType = type.toLowerCase() === "self" ? "Self" : "Curator";
    
    return useQuery({
      queryKey: ["/api/tags/category", category, "type", formattedType],
      queryFn: async () => {
        return apiRequest("GET", `/api/tags/category/${category}/type/${formattedType}`);
      },
      enabled: !!category && (type.toLowerCase() === "self" || type.toLowerCase() === "curator"),
      refetchOnWindowFocus: false,
    });
  };

  // Create a new tag
  const createTagMutation = useMutation({
    mutationFn: async (tagData: { name: string; category: string; type: string }) => {
      return apiRequest("POST", "/api/tags", tagData);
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
      return apiRequest(
        "POST", 
        `/api/directors/${directorId}/tags`, 
        { tagId }
      );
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
      return apiRequest(
        "DELETE", 
        `/api/directors/${directorId}/tags/${tagId}`
      );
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
      return apiRequest(
        "POST", 
        `/api/projects/${projectId}/tags`, 
        { tagId }
      );
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["/api/projects", variables.projectId] });
    },
  });

  // Remove all tags from a project
  const removeProjectTagsMutation = useMutation({
    mutationFn: async (projectId: number) => {
      return apiRequest(
        "DELETE", 
        `/api/projects/${projectId}/tags`
      );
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