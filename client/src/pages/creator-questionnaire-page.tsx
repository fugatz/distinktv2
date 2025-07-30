import React from "react";
import CreatorLayout from "@/components/creator/layout";
import EnhancedQuestionnaire from "@/components/questionnaire/enhanced-questionnaire";
import { QuestionnaireUserRole } from "@/types/questionnaire";

export default function CreatorQuestionnairePage() {
  return (
    <CreatorLayout title="Creator Questionnaire">
      <div className="container mx-auto px-4 py-8">
        <EnhancedQuestionnaire initialRole={QuestionnaireUserRole.CREATOR} />
      </div>
    </CreatorLayout>
  );
}