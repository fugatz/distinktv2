import React from "react";
import Layout from "@/components/admin/layout";
import { PendingProjectsReview } from "@/components/admin/project-review";
import { Loader2 } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { ADMIN_API_ROUTES } from "@/lib/constants";
import { Badge } from "@/components/ui/badge";
import { usePendingProjectsCount } from "@/hooks/usePendingProjectsCount";

export default function AdminPendingProjects() {
  // Use shared hook to prevent infinite loops
  const { data: countData, isLoading: isCountLoading } = usePendingProjectsCount();

  const pendingCount = countData?.count || 0;

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold">Project Review</h1>
            <p className="text-muted-foreground mt-2">
              Review and approve/reject pending projects
            </p>
          </div>
          {!isCountLoading && (
            <Badge variant="outline" className="text-lg py-1.5 px-4">
              {pendingCount} {pendingCount === 1 ? "project" : "projects"} pending review
            </Badge>
          )}
        </div>

        {isCountLoading ? (
          <div className="flex items-center justify-center min-h-[60vh]">
            <Loader2 className="h-12 w-12 animate-spin text-primary" />
            <span className="ml-3 text-xl">Loading...</span>
          </div>
        ) : (
          <PendingProjectsReview />
        )}
      </div>
    </Layout>
  );
}