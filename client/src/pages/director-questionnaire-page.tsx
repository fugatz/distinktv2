import DirectorQuestionnaireEnhanced from "@/components/questionnaire/director-questionnaire-enhanced";
import { useAuth } from "@/hooks/useAuth";
import { Redirect } from "wouter";
import DirectorLayout from "@/components/director/layout";

export default function DirectorQuestionnairePage() {
  const { user } = useAuth();

  // Redirect to login if not authenticated
  if (!user) {
    return <Redirect to="/auth" />;
  }

  // Redirect to login if not a director
  if (user.role !== "director") {
    return <Redirect to="/" />;
  }

  return (
    <DirectorLayout>
      <DirectorQuestionnaireEnhanced />
    </DirectorLayout>
  );
}