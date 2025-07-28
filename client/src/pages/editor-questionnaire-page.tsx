import React from "react";
import EditorLayout from "@/components/editor/layout";
import { useAuth } from "@/lib/auth";
import { useQuery } from "@tanstack/react-query";

export default function EditorQuestionnairePage() {
  const { user } = useAuth();
  
  // Get editor profile to extract editor ID
  const { data: editorData } = useQuery({
    queryKey: ["/api/editor/profile/current"],
    enabled: !!user && user.role === "editor",
  });
  
  const editorId = (editorData as any)?.id;

  return (
    <EditorLayout title="Editor Questionnaire">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              Complete Your Editor Questionnaire
            </h1>
            <p className="text-gray-600">
              Help us understand your editing style and preferences to match you with the perfect projects.
            </p>
          </div>
          
          {editorId ? (
            <div className="bg-white rounded-lg shadow-sm border p-8">
              <div className="text-center py-12">
                <h2 className="text-xl font-semibold text-gray-800 mb-4">
                  Editor Questionnaire Coming Soon
                </h2>
                <p className="text-gray-600 mb-6">
                  We're building a comprehensive questionnaire system specifically for editors.
                  This will help us understand your editing style, technical expertise, and project preferences.
                </p>
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-left">
                  <h3 className="font-medium text-blue-900 mb-2">What to expect:</h3>
                  <ul className="text-blue-800 space-y-1 text-sm">
                    <li>• Technical skills and software proficiency</li>
                    <li>• Editing style preferences and specializations</li>
                    <li>• Project type preferences and availability</li>
                    <li>• Portfolio integration and showcase</li>
                    <li>• Career goals and development areas</li>
                  </ul>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6">
              <h2 className="text-lg font-semibold text-yellow-800 mb-2">
                Profile Setup Required
              </h2>
              <p className="text-yellow-700">
                Please complete your editor profile setup before accessing the questionnaire.
              </p>
            </div>
          )}
        </div>
      </div>
    </EditorLayout>
  );
}