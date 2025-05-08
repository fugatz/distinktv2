import { createContext, ReactNode, useContext } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Company } from "@shared/schema";
import { apiRequest } from "@/lib/queryClient";
import { API_ROUTES } from "@/lib/constants";

interface CompanyContextType {
  createCompanyMutation: ReturnType<typeof useCreateCompanyMutation>;
  updateCompanyMutation: ReturnType<typeof useUpdateCompanyMutation>;
  deleteCompanyMutation: ReturnType<typeof useDeleteCompanyMutation>;
  addCompanyMemberMutation: ReturnType<typeof useAddCompanyMemberMutation>;
  removeCompanyMemberMutation: ReturnType<typeof useRemoveCompanyMemberMutation>;
}

export const CompanyContext = createContext<CompanyContextType | null>(null);

interface CompanyProviderProps {
  children: ReactNode;
}

// Create a new company
function useCreateCompanyMutation() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (companyData: Omit<Company, "id" | "createdAt">) => {
      const res = await apiRequest("POST", API_ROUTES.COMPANIES, companyData);
      if (!res.ok) {
        const error = await res.json().catch(() => null);
        throw new Error(
          error?.message || "Failed to create company. Please try again."
        );
      }
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [API_ROUTES.COMPANIES] });
    },
  });
}

// Update an existing company
function useUpdateCompanyMutation() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (companyData: Partial<Company> & { id: number }) => {
      const { id, ...data } = companyData;
      const res = await apiRequest("PATCH", API_ROUTES.COMPANY(id), data);
      if (!res.ok) {
        const error = await res.json().catch(() => null);
        throw new Error(
          error?.message || "Failed to update company. Please try again."
        );
      }
      return await res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: [API_ROUTES.COMPANIES] });
      queryClient.invalidateQueries({ queryKey: [API_ROUTES.COMPANY(data.id)] });
    },
  });
}

// Delete a company
function useDeleteCompanyMutation() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (companyId: number) => {
      const res = await apiRequest("DELETE", API_ROUTES.COMPANY(companyId));
      if (!res.ok) {
        const error = await res.json().catch(() => null);
        throw new Error(
          error?.message || "Failed to delete company. Please try again."
        );
      }
      return companyId;
    },
    onSuccess: (companyId) => {
      queryClient.invalidateQueries({ queryKey: [API_ROUTES.COMPANIES] });
      queryClient.invalidateQueries({ queryKey: [API_ROUTES.COMPANY(companyId)] });
    },
  });
}

// Add a member to a company
interface AddMemberParams {
  companyId: number;
  email: string;
  name: string;
  role?: string;
  sendInvite?: boolean;
}

function useAddCompanyMemberMutation() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (params: AddMemberParams) => {
      const { companyId, ...memberData } = params;
      const res = await apiRequest(
        "POST", 
        API_ROUTES.COMPANY_MEMBERS(companyId), 
        memberData
      );
      if (!res.ok) {
        const error = await res.json().catch(() => null);
        throw new Error(
          error?.message || "Failed to add company member. Please try again."
        );
      }
      return await res.json();
    },
    onSuccess: (_, variables) => {
      const { companyId } = variables;
      queryClient.invalidateQueries({ queryKey: [API_ROUTES.COMPANY_MEMBERS(companyId)] });
    },
  });
}

// Remove a member from a company
interface RemoveMemberParams {
  companyId: number;
  memberId: number;
}

function useRemoveCompanyMemberMutation() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (params: RemoveMemberParams) => {
      const { companyId, memberId } = params;
      const res = await apiRequest(
        "DELETE", 
        API_ROUTES.COMPANY_MEMBER(companyId, memberId)
      );
      if (!res.ok) {
        const error = await res.json().catch(() => null);
        throw new Error(
          error?.message || "Failed to remove company member. Please try again."
        );
      }
      return { companyId, memberId };
    },
    onSuccess: (data) => {
      const { companyId } = data;
      queryClient.invalidateQueries({ queryKey: [API_ROUTES.COMPANY_MEMBERS(companyId)] });
    },
  });
}

export function CompanyProvider({ children }: CompanyProviderProps) {
  const createCompanyMutation = useCreateCompanyMutation();
  const updateCompanyMutation = useUpdateCompanyMutation();
  const deleteCompanyMutation = useDeleteCompanyMutation();
  const addCompanyMemberMutation = useAddCompanyMemberMutation();
  const removeCompanyMemberMutation = useRemoveCompanyMemberMutation();

  return (
    <CompanyContext.Provider
      value={{
        createCompanyMutation,
        updateCompanyMutation,
        deleteCompanyMutation,
        addCompanyMemberMutation,
        removeCompanyMemberMutation,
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