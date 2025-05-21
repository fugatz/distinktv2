import { useState } from "react";
import { useLocation, Link } from "wouter";
import { Company } from "@shared/schema";
import { CompanyProvider } from "@/hooks/use-company";
import ClientLayout from "@/components/client/layout";
import { CompanyList } from "@/components/company/company-list";
import { CompanyMembers } from "@/components/company/company-members";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/components/auth-provider";

export default function CompaniesPage() {
  const { user } = useAuth();
  const [, navigate] = useLocation();
  const [selectedView, setSelectedView] = useState<"list" | "members">("list");
  const [selectedCompany, setSelectedCompany] = useState<Company | null>(null);

  const handleSelectCompany = (company: Company) => {
    // Handle selecting a company, for example, updating the client profile to use this company
    console.log("Selected company:", company);
    // In a real implementation, you would:
    // 1. Update the user's client profile to use this company
    // 2. Navigate to the dashboard or wherever is appropriate
    navigate("/client/dashboard");
  };

  const handleViewMembers = (company: Company) => {
    setSelectedCompany(company);
    setSelectedView("members");
  };

  const handleBackToList = () => {
    setSelectedView("list");
    setSelectedCompany(null);
  };

  if (!user) {
    return (
      <ClientLayout title="Companies">
        <div className="flex flex-col items-center justify-center min-h-[60vh]">
          <p className="text-lg mb-4">You need to be logged in to view companies.</p>
          <Button asChild>
            <Link href="/login">Log In</Link>
          </Button>
        </div>
      </ClientLayout>
    );
  }

  return (
    <CompanyProvider>
      <ClientLayout title="Companies">
        <div className="container mx-auto py-8 max-w-7xl">
          {selectedView === "list" ? (
            <CompanyList 
              onSelectCompany={handleSelectCompany} 
              onViewMembers={handleViewMembers} 
            />
          ) : selectedCompany ? (
            <CompanyMembers 
              companyId={selectedCompany.id} 
              company={selectedCompany}
              onBack={handleBackToList}
            />
          ) : (
            <div className="text-center p-8">
              <p>No company selected.</p>
              <Button onClick={handleBackToList} className="mt-4">
                Back to Companies
              </Button>
            </div>
          )}
        </div>
      </ClientLayout>
    </CompanyProvider>
  );
}