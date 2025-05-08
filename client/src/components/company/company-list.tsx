import { useState } from "react";
import { useCompany } from "@/hooks/use-company";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { PlusCircle, Building2, Users, Pencil } from "lucide-react";
import { CreateCompanyModal } from "./create-company-modal";
import { EditCompanyModal } from "./edit-company-modal";
import { CompanyMembers } from "./company-members";
import { Company } from "@shared/schema";
import { Skeleton } from "@/components/ui/skeleton";

export function CompanyList() {
  const { companies, isLoading } = useCompany();
  const { user } = useAuth();
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [selectedCompany, setSelectedCompany] = useState<Company | null>(null);
  const [showMembers, setShowMembers] = useState<number | null>(null);

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="flex justify-between mb-6">
          <h2 className="text-3xl font-bold">Companies</h2>
          <Skeleton className="h-10 w-32" />
        </div>
        {[1, 2].map((i) => (
          <Card key={i} className="w-full">
            <CardHeader>
              <Skeleton className="h-7 w-48 mb-2" />
              <Skeleton className="h-4 w-full" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-20 w-full" />
            </CardContent>
            <CardFooter>
              <div className="flex justify-end w-full space-x-2">
                <Skeleton className="h-10 w-24" />
                <Skeleton className="h-10 w-24" />
              </div>
            </CardFooter>
          </Card>
        ))}
      </div>
    );
  }

  if (!companies || companies.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12">
        <Building2 className="w-16 h-16 text-muted-foreground mb-4" />
        <h2 className="text-2xl font-medium mb-2">No Companies Yet</h2>
        <p className="text-muted-foreground mb-6 max-w-md text-center">
          Create a company to invite team members and share resources for your projects.
        </p>
        <Button onClick={() => setIsCreateModalOpen(true)}>
          <PlusCircle className="mr-2 h-4 w-4" />
          Create Company
        </Button>

        <CreateCompanyModal 
          open={isCreateModalOpen} 
          onOpenChange={setIsCreateModalOpen} 
        />
      </div>
    );
  }

  return (
    <div>
      <div className="flex justify-between mb-6">
        <h2 className="text-3xl font-bold">Companies</h2>
        <Button onClick={() => setIsCreateModalOpen(true)}>
          <PlusCircle className="mr-2 h-4 w-4" />
          Create Company
        </Button>
      </div>

      {showMembers !== null ? (
        <CompanyMembers 
          companyId={showMembers} 
          onBack={() => setShowMembers(null)} 
          company={companies.find(c => c.id === showMembers)}
        />
      ) : (
        <div className="grid grid-cols-1 gap-6">
          {companies.map((company) => (
            <Card key={company.id} className="w-full">
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Building2 className="mr-2 h-5 w-5" />
                  {company.name}
                </CardTitle>
                <CardDescription>{company.description || "No description provided"}</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm font-medium mb-1">Industry</p>
                    <p className="text-muted-foreground">{company.industry || "Not specified"}</p>
                  </div>
                  <div>
                    <p className="text-sm font-medium mb-1">Website</p>
                    <p className="text-muted-foreground">
                      {company.website ? (
                        <a 
                          href={company.website.startsWith('http') ? company.website : `https://${company.website}`} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="text-primary hover:underline"
                        >
                          {company.website}
                        </a>
                      ) : (
                        "Not specified"
                      )}
                    </p>
                  </div>
                  {company.location && (
                    <div>
                      <p className="text-sm font-medium mb-1">Location</p>
                      <p className="text-muted-foreground">{company.location}</p>
                    </div>
                  )}
                  {company.size && (
                    <div>
                      <p className="text-sm font-medium mb-1">Size</p>
                      <p className="text-muted-foreground">{company.size}</p>
                    </div>
                  )}
                </div>
              </CardContent>
              <CardFooter className="flex justify-end space-x-2">
                <Button 
                  variant="outline" 
                  onClick={() => setShowMembers(company.id)}
                >
                  <Users className="mr-2 h-4 w-4" />
                  Manage Members
                </Button>
                <Button 
                  variant="outline" 
                  onClick={() => setSelectedCompany(company)}
                >
                  <Pencil className="mr-2 h-4 w-4" />
                  Edit Company
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}

      <CreateCompanyModal 
        open={isCreateModalOpen} 
        onOpenChange={setIsCreateModalOpen} 
      />

      {selectedCompany && (
        <EditCompanyModal 
          company={selectedCompany}
          open={Boolean(selectedCompany)} 
          onOpenChange={(open) => !open && setSelectedCompany(null)} 
        />
      )}
    </div>
  );
}