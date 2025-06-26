import { useAuth } from "@/lib/auth";
import { useParams } from "wouter";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertCircle } from "lucide-react";
import EnhancedQuestionnaire from "@/components/questionnaire/enhanced-questionnaire";
import { QuestionnaireUserRole } from "@/types/questionnaire";

export default function DirectorQuestionnaireEnhanced() {
  const { user } = useAuth();
  const params = useParams();
  
  // Extract director ID from params or from the user object
  const directorId = params?.id ? parseInt(params.id) : user?.id;
  
  // If no director ID, show an error
  if (!directorId) {
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertTitle>Error</AlertTitle>
        <AlertDescription>
          Could not determine director ID. Please try again.
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <EnhancedQuestionnaire
      role={QuestionnaireUserRole.DIRECTOR}
      userId={user?.id || directorId}
      directorId={directorId}
    />
  );
}