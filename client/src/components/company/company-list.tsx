import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Company } from "@shared/schema";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Loader2, Plus, Building2, Users, Pencil, MoreHorizontal } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { API_ROUTES } from "@/lib/constants";
import { useCompany } from "@/hooks/use-company";
import { CreateCompanyModal } from "./create-company-modal";
import { EditCompanyModal } from "./edit-company-modal";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface CompanyListProps {
  onSelectCompany: (company: Company) => void;
  onViewMembers: (company: Company) => void;
}

export function CompanyList({ onSelectCompany, onViewMembers }: CompanyListProps) {
  const { toast } = useToast();
  const { deleteCompanyMutation } = useCompany();
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [selectedCompany, setSelectedCompany] = useState<Company | null>(null);
  const [companyToDelete, setCompanyToDelete] = useState<Company | null>(null);

  // Fetch companies
  const { data: companies, isLoading, error } = useQuery<Company[]>({
    queryKey: [API_ROUTES.COMPANIES],
    queryFn: async () => {
      const res = await fetch(API_ROUTES.COMPANIES);
      if (!res.ok) {
        if (res.status === 404) return [];
        throw new Error("Failed to fetch companies");
      }
      return await res.json();
    },
  });

  const handleEditCompany = (company: Company) => {
    setSelectedCompany(company);
    setEditModalOpen(true);
  };

  const handleDeleteCompany = async () => {
    if (!companyToDelete) return;
    
    try {
      await deleteCompanyMutation.mutateAsync(companyToDelete.id);
      setCompanyToDelete(null);
      toast({
        title: "Company deleted",
        description: `${companyToDelete.name} has been deleted`,
      });
    } catch (error) {
      toast({
        title: "Failed to delete company",
        description: error instanceof Error ? error.message : "Please try again later",
        variant: "destructive",
      });
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-destructive/10 p-4 rounded-md">
        <p className="text-destructive">Error loading companies: {error.message}</p>
        <Button 
          variant="outline" 
          className="mt-2"
          onClick={() => window.location.reload()}
        >
          Retry
        </Button>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold">My Companies</h2>
          <p className="text-muted-foreground">
            Manage your company accounts and team members
          </p>
        </div>
        <Button onClick={() => setCreateModalOpen(true)}>
          <Plus className="mr-2 h-4 w-4" />
          New Company
        </Button>
      </div>

      {companies && companies.length > 0 ? (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {companies.map((company) => (
            <Card key={company.id} className="overflow-hidden">
              <CardHeader className="pb-3">
                <div className="flex justify-between items-start">
                  <CardTitle className="text-xl">{company.name}</CardTitle>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon">
                        <MoreHorizontal className="h-4 w-4" />
                        <span className="sr-only">Menu</span>
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuLabel>Actions</DropdownMenuLabel>
                      <DropdownMenuItem onClick={() => onSelectCompany(company)}>
                        Select Company
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => onViewMembers(company)}>
                        <Users className="mr-2 h-4 w-4" />
                        View Team
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem onClick={() => handleEditCompany(company)}>
                        <Pencil className="mr-2 h-4 w-4" />
                        Edit
                      </DropdownMenuItem>
                      <DropdownMenuItem 
                        className="text-destructive focus:text-destructive"
                        onClick={() => setCompanyToDelete(company)}
                      >
                        Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
                <CardDescription>
                  {company.industry || "No industry specified"}
                </CardDescription>
              </CardHeader>
              <CardContent className="pb-2">
                <div className="space-y-2">
                  {company.website && (
                    <div className="text-sm">
                      <span className="text-muted-foreground">Website: </span>
                      <a 
                        href={company.website.startsWith('http') ? company.website : `https://${company.website}`} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="text-primary hover:underline"
                      >
                        {company.website}
                      </a>
                    </div>
                  )}
                  <div className="text-sm">
                    <span className="text-muted-foreground">Size: </span>
                    <span>{company.companySize || "Not specified"}</span>
                  </div>
                </div>
              </CardContent>
              <CardFooter className="flex justify-between pt-4">
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={() => onViewMembers(company)}
                >
                  <Users className="mr-2 h-4 w-4" />
                  View Team
                </Button>
                <Button 
                  size="sm" 
                  onClick={() => onSelectCompany(company)}
                >
                  <Building2 className="mr-2 h-4 w-4" />
                  Select
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      ) : (
        <div className="bg-muted/40 rounded-lg p-8 text-center">
          <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-muted mb-4">
            <Building2 className="h-6 w-6" />
          </div>
          <h3 className="text-lg font-medium mb-2">No companies yet</h3>
          <p className="text-muted-foreground mb-6 max-w-md mx-auto">
            Create a company to manage your team, access shared resources, and collaborate on projects.
          </p>
          <Button onClick={() => setCreateModalOpen(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Create Company
          </Button>
        </div>
      )}

      <CreateCompanyModal 
        open={createModalOpen} 
        onOpenChange={setCreateModalOpen} 
      />

      {selectedCompany && (
        <EditCompanyModal 
          company={selectedCompany}
          open={editModalOpen} 
          onOpenChange={setEditModalOpen} 
        />
      )}

      <AlertDialog 
        open={!!companyToDelete} 
        onOpenChange={(open) => !open && setCompanyToDelete(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Company</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete {companyToDelete?.name}? This action cannot be undone. All team members will lose access to this company's resources.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleDeleteCompany}
              className="bg-destructive text-destructive-foreground"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}