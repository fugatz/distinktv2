import React from "react";
import CreatorLayout from "@/components/creator/layout";
import { useAuth } from "@/lib/auth";
import { useQuery } from "@tanstack/react-query";

export default function CreatorQuestionnairePage() {
  const { user } = useAuth();
  
  // Get creator profile to extract creator ID
  const { data: creatorData } = useQuery({
    queryKey: ["/api/creator/profile/current"],
    enabled: !!user && user.role === "creator",
  });
  
  const creatorId = (creatorData as any)?.id;

  return (
    <CreatorLayout title="Creator Questionnaire">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              Complete Your Creator Questionnaire
            </h1>
            <p className="text-gray-600">
              Help us understand your creative style and content expertise to match you with the perfect projects.
            </p>
          </div>
          
          {creatorId ? (
            <div className="bg-white rounded-lg shadow-sm border p-8">
              <div className="text-center py-12">
                <h2 className="text-xl font-semibold text-gray-800 mb-4">
                  Creator Questionnaire Coming Soon
                </h2>
                <p className="text-gray-600 mb-6">
                  We're building a comprehensive questionnaire system specifically for creators.
                  This will help us understand your creative style, content expertise, and project preferences.
                </p>
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-left">
                  <h3 className="font-medium text-blue-900 mb-2">What to expect:</h3>
                  <ul className="text-blue-800 space-y-1 text-sm">
                    <li>• Content creation style and specializations</li>
                    <li>• Platform expertise and audience demographics</li>
                    <li>• Brand collaboration preferences</li>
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
                Please complete your creator profile setup before accessing the questionnaire.
              </p>
            </div>
          )}
        </div>
      </div>
    </CreatorLayout>
  );
}