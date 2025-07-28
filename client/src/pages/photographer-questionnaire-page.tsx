import React from "react";
import PhotographerLayout from "@/components/photographer/layout";
import { useAuth } from "@/lib/auth";
import { useQuery } from "@tanstack/react-query";

export default function PhotographerQuestionnairePage() {
  const { user } = useAuth();
  
  // Get photographer profile to extract photographer ID
  const { data: photographerData } = useQuery({
    queryKey: ["/api/photographer/profile/current"],
    enabled: !!user && user.role === "photographer",
  });
  
  const photographerId = (photographerData as any)?.id;

  return (
    <PhotographerLayout title="Photographer Questionnaire">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              Complete Your Photographer Questionnaire
            </h1>
            <p className="text-gray-600">
              Help us understand your photography style and expertise to match you with the perfect projects.
            </p>
          </div>
          
          {photographerId ? (
            <div className="bg-white rounded-lg shadow-sm border p-8">
              <div className="text-center py-12">
                <h2 className="text-xl font-semibold text-gray-800 mb-4">
                  Photographer Questionnaire Coming Soon
                </h2>
                <p className="text-gray-600 mb-6">
                  We're building a comprehensive questionnaire system specifically for photographers.
                  This will help us understand your photography style, technical expertise, and project preferences.
                </p>
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-left">
                  <h3 className="font-medium text-blue-900 mb-2">What to expect:</h3>
                  <ul className="text-blue-800 space-y-1 text-sm">
                    <li>• Photography style and aesthetic preferences</li>
                    <li>• Equipment and technical capabilities</li>
                    <li>• Subject matter and industry specializations</li>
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
                Please complete your photographer profile setup before accessing the questionnaire.
              </p>
            </div>
          )}
        </div>
      </div>
    </PhotographerLayout>
  );
}