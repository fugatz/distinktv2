import { useEffect } from "react";
import { useLocation } from "wouter";
import { DirectorAgreementStatus } from "@/components/admin/director-agreement-status";
import { useAuth } from "@/lib/auth";
import { ROUTES } from "@/lib/constants";

export default function DirectorAgreementsPage() {
  const { user, isLoading } = useAuth();
  const [, navigate] = useLocation();
  
  // Redirect if not admin
  useEffect(() => {
    if (!isLoading && user?.role !== "admin") {
      navigate(ROUTES.HOME);
    }
  }, [user, isLoading, navigate]);
  
  if (isLoading) {
    return <div>Loading...</div>;
  }
  
  // If not an admin, don't render the content
  if (user?.role !== "admin") {
    return null;
  }
  
  return (
    <AdminLayout>
      <Helmet>
        <title>Director Agreements | Distinkt.co Admin</title>
      </Helmet>
      
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Director Agreements</h1>
          <p className="text-gray-500 mt-2">
            Monitor and manage director agreement statuses and send reminders if needed.
          </p>
        </div>
        
        <DirectorAgreementStatus />
      </div>
    </AdminLayout>
  );
}