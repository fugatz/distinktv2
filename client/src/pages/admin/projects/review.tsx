import PageContainer from "@/components/layout/page-container";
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
    <PageContainer>
      <PendingProjectsReview />
    </PageContainer>
  );
}