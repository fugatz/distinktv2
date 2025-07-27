import DirectorQuestionnaireEnhanced from "@/components/questionnaire/director-questionnaire-enhanced";
import { useAuth } from "@/lib/auth";
import { Redirect } from "wouter";

export default function DirectorQuestionnaireAdminPage() {
  const { user } = useAuth();

  // Redirect to login if not authenticated
  if (!user) {
    return <Redirect to="/auth" />;
  }

  // Redirect to home if not an admin
  if (user.role !== "admin") {
    return <Redirect to="/" />;
  }

  return (
    <div className="container py-10">
      <DirectorQuestionnaireEnhanced />
    </div>
  );
}