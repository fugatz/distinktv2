import AdminLayout from "@/components/admin/layout";
import { useAuth } from "@/components/auth-provider";
import { useLocation } from "wouter";
import { PendingProjectsReview } from "@/components/admin/project-review";
import { ROUTES } from "@/lib/constants";

export default function AdminProjectReviewPage() {
  const { user } = useAuth();
  const [, navigate] = useLocation();

  // Redirect to login if not authenticated or not an admin
  if (!user) {
    navigate(ROUTES.LOGIN);
    return null;
  }
  
  if (user.role !== "admin") {
    navigate("/");
    return null;
  }

  return (
    <AdminLayout title="Project Review">
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Projects Pending Review</h1>
          <p className="text-muted-foreground mt-2">
            Review and approve submitted client projects
          </p>
        </div>
        <PendingProjectsReview />
      </div>
    </AdminLayout>
  );
}