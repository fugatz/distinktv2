import { useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { useLocation } from "wouter";
import { ROUTES } from "@/lib/constants";
import ProfileWizard from "@/components/director/profile-wizard";
import DirectorLayout from "@/components/director/layout";
import { Loader2 } from "lucide-react";

export default function ProfileWizardPage() {
  const { user, isLoading } = useAuth();
  const [, setLocation] = useLocation();

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!isLoading && !user) {
      setLocation(ROUTES.LOGIN);
    }
  }, [user, isLoading, setLocation]);

  // Check if user is a director, otherwise redirect
  useEffect(() => {
    if (user && user.role !== "director" && user.role !== "admin") {
      setLocation(ROUTES.HOME);
    }
  }, [user, setLocation]);

  if (isLoading) {
    return (
      <DirectorLayout>
        <div className="flex justify-center items-center h-96">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <span className="ml-2">Loading...</span>
        </div>
      </DirectorLayout>
    );
  }

  if (!user) {
    return null; // Will redirect to login
  }

  return (
    <DirectorLayout>
      <ProfileWizard />
    </DirectorLayout>
  );
}