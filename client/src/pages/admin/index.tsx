import React from "react";
import AdminLayout from "@/components/admin/layout";
import { DashboardStats } from "@/components/dashboard/dashboard-stats";

export default function AdminDashboard() {
  return (
    <AdminLayout title="Dashboard">
      <div className="space-y-6">
        <div>
          <h2 className="text-2xl font-bold">Dashboard</h2>
          <p className="text-muted-foreground">
            Platform overview and statistics
          </p>
        </div>
        <DashboardStats />
      </div>
    </AdminLayout>
  );
}