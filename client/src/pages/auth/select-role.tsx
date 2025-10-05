import { useState } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { DistinktWordmark } from "@/components/ui/logo";
import { ROUTES } from "@/lib/constants";
import { Loader2, Film, FileText, ChevronRight, Camera, Scissors, Users } from "lucide-react";

type UserRole = "client" | "director" | "photographer" | "editor" | "creator";

export default function SelectRole() {
  const [isLoading, setIsLoading] = useState(false);
  const [selectedRole, setSelectedRole] = useState<UserRole | null>(null);
  const [, navigate] = useLocation();

  const handleRoleSelection = async (role: UserRole) => {
    try {
      setIsLoading(true);
      setSelectedRole(role);
      
      // Send the selected role to the server
      const response = await fetch("/api/auth/provider/set-role", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ role }),
      });
      
      if (!response.ok) {
        throw new Error("Failed to set role");
      }
      
      // Redirect to the appropriate registration page
      switch (role) {
        case "client":
          navigate(ROUTES.REGISTER_CLIENT);
          break;
        case "director":
          navigate(ROUTES.REGISTER_DIRECTOR);
          break;
        case "photographer":
          navigate(ROUTES.REGISTER_PHOTOGRAPHER);
          break;
        case "editor":
          navigate(ROUTES.REGISTER_EDITOR);
          break;
        case "creator":
          navigate(ROUTES.REGISTER_CREATOR);
          break;
      }
    } catch (error) {
      console.error("Error setting role:", error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen py-12 px-4 sm:px-6 lg:px-8 bg-[#f9f7f3]">
      <div className="w-full max-w-5xl">
        <div className="text-center mb-10">
          <div className="flex justify-center mb-4">
            <DistinktWordmark className="w-48 h-12" />
          </div>
          <h1 className="text-4xl font-bold tracking-tight text-gray-900 mb-3">Join the Community</h1>
          <p className="text-xl text-gray-600">Select the account type that best describes you</p>
        </div>
        
        <div className="mb-12">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 max-w-5xl mx-auto">
            <Button
              variant="outline"
              onClick={() => handleRoleSelection("director")}
              disabled={isLoading}
              className="h-24 text-lg font-medium border-2 hover:border-gray-400 flex flex-col items-center justify-center gap-2"
              data-testid="button-select-director"
            >
              <Film className="w-6 h-6" />
              <span>Director</span>
            </Button>
            
            <Button
              variant="outline"
              onClick={() => handleRoleSelection("photographer")}
              disabled={isLoading}
              className="h-24 text-lg font-medium border-2 hover:border-gray-400 flex flex-col items-center justify-center gap-2"
              data-testid="button-select-photographer"
            >
              <Camera className="w-6 h-6" />
              <span>Photographer</span>
            </Button>
            
            <Button
              variant="outline"
              onClick={() => handleRoleSelection("editor")}
              disabled={isLoading}
              className="h-24 text-lg font-medium border-2 hover:border-gray-400 flex flex-col items-center justify-center gap-2"
              data-testid="button-select-editor"
            >
              <Scissors className="w-6 h-6" />
              <span>Editor</span>
            </Button>
            
            <Button
              variant="outline"
              onClick={() => handleRoleSelection("creator")}
              disabled={isLoading}
              className="h-24 text-lg font-medium border-2 hover:border-gray-400 flex flex-col items-center justify-center gap-2"
              data-testid="button-select-creator"
            >
              <Users className="w-6 h-6" />
              <span>Creator</span>
            </Button>
            
            <Button
              onClick={() => handleRoleSelection("client")}
              disabled={isLoading}
              className="h-24 text-lg font-medium bg-[#6A8D8D] hover:bg-[#5A7D7D] flex flex-col items-center justify-center gap-2 sm:col-span-2 lg:col-span-1"
              data-testid="button-select-client"
            >
              <FileText className="w-6 h-6" />
              <span>Client</span>
            </Button>
          </div>
        </div>

        {/* Loading State */}
        {isLoading && (
          <div className="flex justify-center mb-12">
            <div className="flex items-center gap-2 text-gray-600">
              <Loader2 className="h-5 w-5 animate-spin" />
              <span>Setting up your account...</span>
            </div>
          </div>
        )}
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <Card className="w-full transition-all duration-300 hover:shadow-lg border border-[#6A8D8D]/20 bg-white">
            <CardHeader className="text-center pb-2">
              <Film className="h-16 w-16 mx-auto text-[#6A8D8D] mb-2" />
              <CardTitle className="text-2xl">Creative Talent Benefits</CardTitle>
              <CardDescription>
                For directors, photographers, editors, and creators
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 px-6">
              <ul className="space-y-3">
                <li className="flex items-start">
                  <ChevronRight className="h-5 w-5 text-[#6A8D8D] flex-shrink-0 mt-0.5 mr-2" />
                  <span className="text-sm text-gray-700">Build a comprehensive profile showcasing your unique style and expertise</span>
                </li>
                <li className="flex items-start">
                  <ChevronRight className="h-5 w-5 text-[#6A8D8D] flex-shrink-0 mt-0.5 mr-2" />
                  <span className="text-sm text-gray-700">Get matched with relevant projects using AI-powered compatibility scoring</span>
                </li>
                <li className="flex items-start">
                  <ChevronRight className="h-5 w-5 text-[#6A8D8D] flex-shrink-0 mt-0.5 mr-2" />
                  <span className="text-sm text-gray-700">Connect directly with top brands, agencies, and production companies worldwide</span>
                </li>
                <li className="flex items-start">
                  <ChevronRight className="h-5 w-5 text-[#6A8D8D] flex-shrink-0 mt-0.5 mr-2" />
                  <span className="text-sm text-gray-700">Profiles that are 100% complete are more likely to appear on shortlists</span>
                </li>
              </ul>
            </CardContent>
          </Card>

          <Card className="w-full transition-all duration-300 hover:shadow-lg border border-[#6A8D8D]/20 bg-white">
            <CardHeader className="text-center pb-2">
              <FileText className="h-16 w-16 mx-auto text-[#6A8D8D] mb-2" />
              <CardTitle className="text-2xl">Client Benefits</CardTitle>
              <CardDescription>
                Find the perfect creative talent for your project
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 px-6">
              <ul className="space-y-3">
                <li className="flex items-start">
                  <ChevronRight className="h-5 w-5 text-[#6A8D8D] flex-shrink-0 mt-0.5 mr-2" />
                  <span className="text-sm text-gray-700">Access our curated network of talented creative professionals</span>
                </li>
                <li className="flex items-start">
                  <ChevronRight className="h-5 w-5 text-[#6A8D8D] flex-shrink-0 mt-0.5 mr-2" />
                  <span className="text-sm text-gray-700">Use AI-powered matching to find talent who align with your project needs</span>
                </li>
                <li className="flex items-start">
                  <ChevronRight className="h-5 w-5 text-[#6A8D8D] flex-shrink-0 mt-0.5 mr-2" />
                  <span className="text-sm text-gray-700">Streamline your production process from brief to final delivery</span>
                </li>
                <li className="flex items-start">
                  <ChevronRight className="h-5 w-5 text-[#6A8D8D] flex-shrink-0 mt-0.5 mr-2" />
                  <span className="text-sm text-gray-700">Receive personalized support throughout your project</span>
                </li>
              </ul>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}