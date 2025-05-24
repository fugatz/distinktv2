import { createContext, useContext, ReactNode, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/components/auth-provider";
import { apiRequest } from "@/lib/queryClient";

interface TeamMember {
  id: number;
  userId: number;
  clientProfileId: number;
  role: string;
  permissions: string[];
  invitedBy: number;
  invitedAt: string;
  invitationAccepted: boolean;
  invitationAcceptedAt: string | null;
}

interface TeamFeedback {
  id: number;
  userId: number;
  feedbackType: "thumbs_up" | "thumbs_down" | "neutral";
  notes: string | null;
  timestamp: string;
}

interface ReelFeedback extends TeamFeedback {
  directorProfileId: number;
  projectId: number | null;
}

interface TreatmentFeedback extends TeamFeedback {
  treatmentId: number;
}

interface TeamContextType {
  // Team member operations
  teamMembers: TeamMember[] | undefined;
  isLoadingTeamMembers: boolean;
  addTeamMember: (data: Omit<TeamMember, "id" | "invitedAt" | "invitedBy" | "invitationAccepted" | "invitationAcceptedAt">) => Promise<TeamMember>;
  updateTeamMember: (id: number, data: Pick<TeamMember, "role" | "permissions">) => Promise<TeamMember>;
  removeTeamMember: (id: number) => Promise<void>;
  
  // Feedback operations
  addReelFeedback: (data: Omit<ReelFeedback, "id" | "userId" | "timestamp">) => Promise<ReelFeedback>;
  addTreatmentFeedback: (data: Omit<TreatmentFeedback, "id" | "userId" | "timestamp">) => Promise<TreatmentFeedback>;
  reelFeedback: ReelFeedback[] | undefined;
  treatmentFeedback: TreatmentFeedback[] | undefined;
  isLoadingReelFeedback: boolean;
  isLoadingTreatmentFeedback: boolean;
  fetchReelFeedback: (directorProfileId: number, projectId?: number) => Promise<void>;
  fetchTreatmentFeedback: (treatmentId: number) => Promise<void>;
}

const TeamContext = createContext<TeamContextType | undefined>(undefined);

export function TeamProvider({ children, clientProfileId }: { children: ReactNode, clientProfileId?: number }) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  
  // Only load team members if we have a clientProfileId and the user is a client or admin
  const shouldFetchTeamMembers = Boolean(clientProfileId && user && (user.role === "client" || user.role === "admin"));
  
  // Get team members
  const { data: teamMembers, isLoading: isLoadingTeamMembers } = useQuery({
    queryKey: ["/api/client", clientProfileId, "team-members"],
    queryFn: async () => {
      const res = await apiRequest("GET", `/api/client/${clientProfileId}/team-members`);
      return await res.json();
    },
    enabled: shouldFetchTeamMembers,
  });
  
  // Add team member
  const addTeamMemberMutation = useMutation({
    mutationFn: async (data: Omit<TeamMember, "id" | "invitedAt" | "invitedBy" | "invitationAccepted" | "invitationAcceptedAt">) => {
      const res = await apiRequest("POST", "/api/team-members", data);
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/client", clientProfileId, "team-members"] });
      toast({
        title: "Team Member Added",
        description: "The team member has been successfully added.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to Add Team Member",
        description: error.message,
        variant: "destructive",
      });
    }
  });
  
  // Update team member
  const updateTeamMemberMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number, data: Pick<TeamMember, "role" | "permissions"> }) => {
      const res = await apiRequest("PUT", `/api/team-members/${id}`, data);
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/client", clientProfileId, "team-members"] });
      toast({
        title: "Team Member Updated",
        description: "The team member has been successfully updated.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to Update Team Member",
        description: error.message,
        variant: "destructive",
      });
    }
  });
  
  // Remove team member
  const removeTeamMemberMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/team-members/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/client", clientProfileId, "team-members"] });
      toast({
        title: "Team Member Removed",
        description: "The team member has been successfully removed.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to Remove Team Member",
        description: error.message,
        variant: "destructive",
      });
    }
  });
  
  // Feedback state (will be loaded on demand)
  const [reelFeedback, setReelFeedback] = useState<ReelFeedback[]>([]);
  const [treatmentFeedback, setTreatmentFeedback] = useState<TreatmentFeedback[]>([]);
  const [isLoadingReelFeedback, setIsLoadingReelFeedback] = useState(false);
  const [isLoadingTreatmentFeedback, setIsLoadingTreatmentFeedback] = useState(false);
  
  // Fetch reel feedback
  const fetchReelFeedback = async (directorProfileId: number, projectId?: number) => {
    setIsLoadingReelFeedback(true);
    try {
      let url = `/api/directors/${directorProfileId}/feedback`;
      if (projectId) {
        url += `?projectId=${projectId}`;
      }
      const res = await apiRequest("GET", url);
      const data = await res.json();
      setReelFeedback(data);
    } catch (error) {
      toast({
        title: "Failed to Load Feedback",
        description: "Could not load reel feedback. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoadingReelFeedback(false);
    }
  };
  
  // Fetch treatment feedback
  const fetchTreatmentFeedback = async (treatmentId: number) => {
    setIsLoadingTreatmentFeedback(true);
    try {
      const res = await apiRequest("GET", `/api/treatments/${treatmentId}/feedback`);
      const data = await res.json();
      setTreatmentFeedback(data);
    } catch (error) {
      toast({
        title: "Failed to Load Feedback",
        description: "Could not load treatment feedback. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoadingTreatmentFeedback(false);
    }
  };
  
  // Add reel feedback
  const addReelFeedbackMutation = useMutation({
    mutationFn: async (data: Omit<ReelFeedback, "id" | "userId" | "timestamp">) => {
      const res = await apiRequest("POST", "/api/feedback/reel", data);
      return await res.json();
    },
    onSuccess: (newFeedback, variables) => {
      setReelFeedback(prev => [...prev, newFeedback]);
      toast({
        title: "Feedback Submitted",
        description: "Your feedback has been submitted successfully.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to Submit Feedback",
        description: error.message,
        variant: "destructive",
      });
    }
  });
  
  // Add treatment feedback
  const addTreatmentFeedbackMutation = useMutation({
    mutationFn: async (data: Omit<TreatmentFeedback, "id" | "userId" | "timestamp">) => {
      const res = await apiRequest("POST", "/api/feedback/treatment", data);
      return await res.json();
    },
    onSuccess: (newFeedback) => {
      setTreatmentFeedback(prev => [...prev, newFeedback]);
      toast({
        title: "Feedback Submitted",
        description: "Your feedback has been submitted successfully.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to Submit Feedback",
        description: error.message,
        variant: "destructive",
      });
    }
  });
  
  return (
    <TeamContext.Provider 
      value={{
        teamMembers,
        isLoadingTeamMembers,
        addTeamMember: (data) => addTeamMemberMutation.mutateAsync(data),
        updateTeamMember: (id, data) => updateTeamMemberMutation.mutateAsync({ id, data }),
        removeTeamMember: (id) => removeTeamMemberMutation.mutateAsync(id),
        
        // Feedback operations
        addReelFeedback: (data) => addReelFeedbackMutation.mutateAsync(data),
        addTreatmentFeedback: (data) => addTreatmentFeedbackMutation.mutateAsync(data),
        reelFeedback,
        treatmentFeedback,
        isLoadingReelFeedback,
        isLoadingTreatmentFeedback,
        fetchReelFeedback,
        fetchTreatmentFeedback,
      }}
    >
      {children}
    </TeamContext.Provider>
  );
}

export function useTeam() {
  const context = useContext(TeamContext);
  if (!context) {
    throw new Error("useTeam must be used within a TeamProvider");
  }
  return context;
}