import React from "react";
import PhotographerLayout from "@/components/photographer/layout";
import EnhancedQuestionnaire from "@/components/questionnaire/enhanced-questionnaire";
import { QuestionnaireUserRole } from "@/types/questionnaire";

export default function PhotographerQuestionnairePage() {
  return (
    <PhotographerLayout title="Photographer Questionnaire">
      <div className="container mx-auto px-4 py-8">
        <EnhancedQuestionnaire initialRole={QuestionnaireUserRole.PHOTOGRAPHER} />
      </div>
    </PhotographerLayout>
  );
}