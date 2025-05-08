import { createContext, useContext, ReactNode } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Company as SelectCompany, CompanyMember } from "@shared/schema";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

type CompanyContextType = {
  companies: SelectCompany[] | undefined;
  isLoading: boolean;
  error: Error | null;
  createCompanyMutation: any;
  updateCompanyMutation: any;
  addCompanyMemberMutation: any;
  removeCompanyMemberMutation: any;
  updateCompanyMemberRoleMutation: any;
};

export const CompanyContext = createContext<CompanyContextType | null>(null);

export function CompanyProvider({ children }: { children: ReactNode }) {
  const { toast } = useToast();

  // Get user's companies
  const {
    data: companies,
    error,
    isLoading,
  } = useQuery<SelectCompany[] | undefined, Error>({
    queryKey: ["/api/user/companies"],
    queryFn: async ({ queryKey }) => {
      const res = await apiRequest("GET", queryKey[0]);
      if (!res.ok) {
        if (res.status === 404) return [];
        throw new Error("Failed to fetch companies");
      }
      return await res.json();
    },
  });

  // Create new company
  const createCompanyMutation = useMutation({
    mutationFn: async (data: Omit<SelectCompany, "id" | "createdAt">) => {
      const res = await apiRequest("POST", "/api/companies", data);
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || "Failed to create company");
      }
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/user/companies"] });
      toast({
        title: "Success",
        description: "Company created successfully",
        variant: "default",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Update company
  const updateCompanyMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: Partial<SelectCompany> }) => {
      const res = await apiRequest("PATCH", `/api/companies/${id}`, data);
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || "Failed to update company");
      }
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/user/companies"] });
      toast({
        title: "Success",
        description: "Company updated successfully",
        variant: "default",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Add company member
  const addCompanyMemberMutation = useMutation({
    mutationFn: async ({ 
      companyId, 
      data 
    }: { 
      companyId: number; 
      data: { userId: number; role: string } 
    }) => {
      const res = await apiRequest("POST", `/api/companies/${companyId}/members`, data);
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || "Failed to add member");
      }
      return await res.json();
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: [`/api/companies/${variables.companyId}/members`] });
      toast({
        title: "Success",
        description: "Member added successfully",
        variant: "default",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Remove company member
  const removeCompanyMemberMutation = useMutation({
    mutationFn: async ({ 
      companyId, 
      memberId 
    }: { 
      companyId: number; 
      memberId: number 
    }) => {
      const res = await apiRequest("DELETE", `/api/companies/${companyId}/members/${memberId}`);
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || "Failed to remove member");
      }
      return await res.json();
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: [`/api/companies/${variables.companyId}/members`] });
      toast({
        title: "Success",
        description: "Member removed successfully",
        variant: "default",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Update company member role
  const updateCompanyMemberRoleMutation = useMutation({
    mutationFn: async ({ 
      companyId, 
      memberId, 
      role 
    }: { 
      companyId: number; 
      memberId: number;
      role: string;
    }) => {
      const res = await apiRequest("PATCH", `/api/companies/${companyId}/members/${memberId}`, { role });
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || "Failed to update member role");
      }
      return await res.json();
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: [`/api/companies/${variables.companyId}/members`] });
      toast({
        title: "Success",
        description: "Member role updated successfully",
        variant: "default",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  return (
    <CompanyContext.Provider
      value={{
        companies,
        isLoading,
        error,
        createCompanyMutation,
        updateCompanyMutation,
        addCompanyMemberMutation,
        removeCompanyMemberMutation,
        updateCompanyMemberRoleMutation,
      }}
    >
      {children}
    </CompanyContext.Provider>
  );
}

export function useCompany() {
  const context = useContext(CompanyContext);
  if (!context) {
    throw new Error("useCompany must be used within a CompanyProvider");
  }
  return context;
}