import DirectorQuestionnaire from "@/components/questionnaire/director-questionnaire";
import { useAuth } from "@/components/auth-provider";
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
      <DirectorQuestionnaire />
    </DirectorLayout>
  );
}