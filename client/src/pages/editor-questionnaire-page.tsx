import React from "react";
import EditorLayout from "@/components/editor/layout";
import { useAuth } from "@/lib/auth";
import { useQuery } from "@tanstack/react-query";
import EnhancedQuestionnaire from "@/components/questionnaire/enhanced-questionnaire";
import { QuestionnaireUserRole } from "@/types/questionnaire";
import { Redirect } from "wouter";

export default function EditorQuestionnairePage() {
  const { user } = useAuth();

  // Redirect to login if not authenticated
  if (!user) {
    return <Redirect to="/auth" />;
  }

  // Redirect to home if not an editor
  if (user.role !== "editor") {
    return <Redirect to="/" />;
  }

  // Get editor profile to extract editor ID for questionnaire
  const { data: editorData, isLoading } = useQuery({
    queryKey: ["/api/editor/profile/current"],
    enabled: !!user && user.role === "editor",
  });
  
  const editorId = (editorData as any)?.id;

  if (isLoading) {
    return (
      <EditorLayout title="Editor Questionnaire">
        <div className="min-h-screen bg-gradient-to-br from-[#E8F4F8] to-[#D1E7DD] flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#6A8D8D] mx-auto mb-4"></div>
            <p className="text-[#6A8D8D]">Loading questionnaire...</p>
          </div>
        </div>
      </EditorLayout>
    );
  }

  if (!editorId) {
    return (
      <EditorLayout title="Editor Questionnaire">
        <div className="container mx-auto px-4 py-8">
          <div className="max-w-4xl mx-auto">
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6">
              <h2 className="text-lg font-semibold text-yellow-800 mb-2">
                Profile Setup Required
              </h2>
              <p className="text-yellow-700">
                Please complete your editor profile setup before accessing the questionnaire.
              </p>
            </div>
          </div>
        </div>
      </EditorLayout>
    );
  }

  return (
    <EditorLayout title="Editor Questionnaire">
      <EnhancedQuestionnaire 
        initialRole={QuestionnaireUserRole.EDITOR}
      />
    </EditorLayout>
  );
}