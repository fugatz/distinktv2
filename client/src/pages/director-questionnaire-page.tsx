import DirectorQuestionnaire from "@/components/questionnaire/director-questionnaire";
import { useAuth } from "@/hooks/use-auth";
import { Navigate } from "wouter";

export default function DirectorQuestionnairePage() {
  const { user } = useAuth();

  // Redirect to login if not authenticated
  if (!user) {
    return <Navigate to="/auth" />;
  }

  // Redirect to login if not a director
  if (user.role !== "director") {
    return <Navigate to="/" />;
  }

  return (
    <div className="container py-10">
      <DirectorQuestionnaire />
    </div>
  );
}