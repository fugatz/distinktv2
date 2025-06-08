import { useState } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { DistinktWordmark } from "@/components/ui/logo";
import { ROUTES } from "@/lib/constants";
import { Loader2, Film, FileText, ChevronRight } from "lucide-react";

export default function SelectRole() {
  const [isLoading, setIsLoading] = useState(false);
  const [selectedRole, setSelectedRole] = useState<"client" | "director" | null>(null);
  const [, navigate] = useLocation();

  const handleRoleSelection = async (role: "client" | "director") => {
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
      if (role === "client") {
        navigate(ROUTES.REGISTER_CLIENT);
      } else {
        navigate(ROUTES.REGISTER_DIRECTOR);
      }
    } catch (error) {
      console.error("Error setting role:", error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-[calc(100vh-200px)] py-12 px-4 sm:px-6 lg:px-8 bg-[#f9f7f3]">
      <div className="w-full max-w-4xl">
        <div className="text-center mb-10">
          <div className="flex justify-center mb-4">
            <DistinktWordmark className="w-48 h-12" />
          </div>
          <h1 className="text-4xl font-bold tracking-tight text-gray-900 mb-3">Join the Community</h1>
          <p className="text-xl text-gray-600">Select the account type that best describes you</p>
        </div>
        
        <div className="mb-12">
          <div className="flex flex-col sm:flex-row gap-6 max-w-2xl mx-auto">
            <Button
              variant="outline"
              onClick={() => handleRoleSelection("director")}
              disabled={isLoading}
              className="flex-1 h-16 text-lg font-medium border-2 hover:border-gray-400"
            >
              <Film className="w-5 h-5 mr-2" />
              I'm a Director
            </Button>
            
            <Button
              onClick={() => handleRoleSelection("client")}
              disabled={isLoading}
              className="flex-1 h-16 text-lg font-medium bg-[#6A8D8D] hover:bg-[#5A7D7D]"
            >
              <FileText className="w-5 h-5 mr-2" />
              I'm a Client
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
              <CardTitle className="text-2xl">Creative Partner Benefits</CardTitle>
              <CardDescription>
                Connect with clients, showcase your work, get matched to projects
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
                  <span className="text-sm text-gray-700">Get matched with relevant projects that align with your creative vision and expertise</span>
                </li>
                <li className="flex items-start">
                  <ChevronRight className="h-5 w-5 text-[#6A8D8D] flex-shrink-0 mt-0.5 mr-2" />
                  <span className="text-sm text-gray-700">Connect directly with top brands, agencies, and production companies worldwide</span>
                </li>
                <li className="flex items-start">
                  <ChevronRight className="h-5 w-5 text-[#6A8D8D] flex-shrink-0 mt-0.5 mr-2" />
                  <span className="text-sm text-gray-700">Profiles that are 100% complete are more likely to get on shortlists</span>
                </li>
              </ul>
            </CardContent>
          </Card>

          <Card className="w-full transition-all duration-300 hover:shadow-lg border border-[#6A8D8D]/20 bg-white">
            <CardHeader className="text-center pb-2">
              <FileText className="h-16 w-16 mx-auto text-[#6A8D8D] mb-2" />
              <CardTitle className="text-2xl">Client Benefits</CardTitle>
              <CardDescription>
                Find the perfect creative talent for your project, manage production easily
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
                  <span className="text-sm text-gray-700">Use AI-powered matching to find creative talent who align with your project needs</span>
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