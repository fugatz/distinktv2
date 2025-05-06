import AdminLayout from "@/components/admin/layout";
import AdminTagManagement from "@/components/admin/admin-tag-management";

export default function AdminTagsPage() {
  return (
    <AdminLayout title="Tags">
      <AdminTagManagement />
    </AdminLayout>
  );
}