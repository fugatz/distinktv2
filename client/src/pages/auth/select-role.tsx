import { useState } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { DistinktWordmark } from "@/components/ui/logo";
import { ROUTES } from "@/lib/constants";
import { Loader2, Film, FileText, ChevronRight } from "lucide-react";
import { Link } from "wouter";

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
    <div className="min-h-screen bg-white">
      {/* Header */}
      <header className="flex items-center justify-between p-6 border-b">
        <DistinktWordmark width={140} height={35} />
        <div className="flex items-center gap-4">
          <span className="text-sm text-gray-600">Already have an account?</span>
          <Link href="/auth/login">
            <Button variant="ghost" size="sm">Sign in</Button>
          </Link>
        </div>
      </header>

      {/* Main Content */}
      <div className="max-w-6xl mx-auto px-6 py-16">
        {/* Title Section */}
        <div className="text-center mb-16">
          <h1 className="text-5xl font-bold text-gray-900 mb-4">
            Distinkt.co
          </h1>
          <h2 className="text-3xl font-semibold text-gray-800 mb-4">
            Join the Community
          </h2>
          <p className="text-lg text-gray-600">
            Select the account type that best describes you
          </p>
        </div>

        {/* Role Selection Buttons */}
        <div className="flex flex-col sm:flex-row gap-6 max-w-2xl mx-auto mb-16">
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
            className="flex-1 h-16 text-lg font-medium bg-teal-600 hover:bg-teal-700"
          >
            <FileText className="w-5 h-5 mr-2" />
            I'm a Client
          </Button>
        </div>

        {/* Loading State */}
        {isLoading && (
          <div className="flex justify-center mb-16">
            <div className="flex items-center gap-2 text-gray-600">
              <Loader2 className="h-5 w-5 animate-spin" />
              <span>Setting up your account...</span>
            </div>
          </div>
        )}

        {/* Benefits Section */}
        <div className="grid md:grid-cols-2 gap-8 max-w-5xl mx-auto">
          {/* Director Benefits */}
          <div className="bg-gray-50 rounded-lg p-8">
            <div className="flex items-center justify-center w-16 h-16 bg-teal-100 rounded-lg mx-auto mb-6">
              <Film className="w-8 h-8 text-teal-600" />
            </div>
            <h3 className="text-2xl font-bold text-center mb-4">Director Benefits</h3>
            <p className="text-gray-600 text-center mb-6">
              Connect with clients, showcase your work, get matched to projects
            </p>
            <ul className="space-y-4">
              <li className="flex items-start">
                <ChevronRight className="w-5 h-5 text-teal-600 mt-0.5 mr-3 flex-shrink-0" />
                <span>Build a comprehensive profile showcasing your unique style and expertise</span>
              </li>
              <li className="flex items-start">
                <ChevronRight className="w-5 h-5 text-teal-600 mt-0.5 mr-3 flex-shrink-0" />
                <span>Get matched with relevant commercial projects that align with your creative vision</span>
              </li>
              <li className="flex items-start">
                <ChevronRight className="w-5 h-5 text-teal-600 mt-0.5 mr-3 flex-shrink-0" />
                <span>Connect directly with top brands and agencies worldwide</span>
              </li>
              <li className="flex items-start">
                <ChevronRight className="w-5 h-5 text-teal-600 mt-0.5 mr-3 flex-shrink-0" />
                <span>Profiles that are 100% complete are more likely to get on shortlists</span>
              </li>
            </ul>
          </div>

          {/* Client Benefits */}
          <div className="bg-gray-50 rounded-lg p-8">
            <div className="flex items-center justify-center w-16 h-16 bg-teal-100 rounded-lg mx-auto mb-6">
              <FileText className="w-8 h-8 text-teal-600" />
            </div>
            <h3 className="text-2xl font-bold text-center mb-4">Client Benefits</h3>
            <p className="text-gray-600 text-center mb-6">
              Find the perfect director for your project, manage production easily
            </p>
            <ul className="space-y-4">
              <li className="flex items-start">
                <ChevronRight className="w-5 h-5 text-teal-600 mt-0.5 mr-3 flex-shrink-0" />
                <span>Access our curated network of talented commercial directors</span>
              </li>
              <li className="flex items-start">
                <ChevronRight className="w-5 h-5 text-teal-600 mt-0.5 mr-3 flex-shrink-0" />
                <span>Use AI-powered matching to find directors who align with your project needs</span>
              </li>
              <li className="flex items-start">
                <ChevronRight className="w-5 h-5 text-teal-600 mt-0.5 mr-3 flex-shrink-0" />
                <span>Streamline your production process from brief to final delivery</span>
              </li>
              <li className="flex items-start">
                <ChevronRight className="w-5 h-5 text-teal-600 mt-0.5 mr-3 flex-shrink-0" />
                <span>Receive personalized support throughout your project</span>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="border-t bg-gray-50 py-8">
        <div className="max-w-6xl mx-auto px-6">
          <div className="grid grid-cols-3 gap-8">
            <div>
              <h4 className="font-semibold text-gray-900 mb-3">Platform</h4>
              <div className="space-y-2 text-sm text-gray-600">
                <div>How it works</div>
                <div>Pricing</div>
                <div>Security</div>
              </div>
            </div>
            <div>
              <h4 className="font-semibold text-gray-900 mb-3">Company</h4>
              <div className="space-y-2 text-sm text-gray-600">
                <div>About</div>
                <div>Careers</div>
                <div>Contact</div>
              </div>
            </div>
            <div>
              <h4 className="font-semibold text-gray-900 mb-3">Legal</h4>
              <div className="space-y-2 text-sm text-gray-600">
                <div>Terms</div>
                <div>Privacy</div>
                <div>Cookies</div>
              </div>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}