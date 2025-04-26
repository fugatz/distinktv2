import DirectorQuestionnaire from "@/components/questionnaire/director-questionnaire";
import { useAuth } from "@/hooks/use-auth";
import { Navigate } from "wouter";

export default function DirectorQuestionnaireAdminPage() {
  const { user } = useAuth();

  // Redirect to login if not authenticated
  if (!user) {
    return <Navigate to="/auth" />;
  }

  // Redirect to home if not an admin
  if (user.role !== "admin") {
    return <Navigate to="/" />;
  }

  return (
    <div className="container py-10">
      <DirectorQuestionnaire />
    </div>
  );
}