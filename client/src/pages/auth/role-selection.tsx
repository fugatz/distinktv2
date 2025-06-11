import { useState } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, Camera, Film, Edit3, CheckCircle, ChevronRight } from "lucide-react";
import { Link } from "wouter";

const creativeRoles = [
  {
    id: "director",
    title: "Director",
    description: "Lead creative vision for commercials, films, and video content",
    icon: Film,
    features: [
      "Showcase your director reel",
      "Connect with top brands and agencies",
      "Access premium project opportunities",
      "Build your directing portfolio"
    ],
    route: "/register/director"
  },
  {
    id: "photographer",
    title: "Photographer", 
    description: "Capture compelling images for brands, editorial, and commercial projects",
    icon: Camera,
    features: [
      "Display your photography portfolio",
      "Connect with creative agencies",
      "Access commercial photography projects",
      "Showcase your visual style"
    ],
    route: "/register/photographer"
  },
  {
    id: "editor",
    title: "Editor",
    description: "Craft compelling narratives through post-production and editing",
    icon: Edit3,
    features: [
      "Showcase your editing expertise",
      "Connect with directors and agencies", 
      "Access post-production opportunities",
      "Display your editing reel"
    ],
    route: "/register/editor"
  }
];

export default function RoleSelection() {
  const [, navigate] = useLocation();
  const [selectedRole, setSelectedRole] = useState<string>("");

  const handleRoleSelect = (roleId: string) => {
    setSelectedRole(roleId);
  };

  const handleContinue = () => {
    if (selectedRole) {
      const role = creativeRoles.find(r => r.id === selectedRole);
      if (role) {
        navigate(role.route);
      }
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-sage-50 via-white to-teal-50 flex items-center justify-center p-4">
      <div className="w-full max-w-4xl">
        {/* Header */}
        <div className="text-center mb-8">
          <Link href="/auth" className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground mb-4">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to sign in
          </Link>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Join Distinkt</h1>
          <p className="text-lg text-gray-600">Choose your creative role to get started</p>
        </div>

        {/* Role Selection Grid */}
        <div className="grid md:grid-cols-3 gap-6 mb-8">
          {creativeRoles.map((role) => {
            const IconComponent = role.icon;
            const isSelected = selectedRole === role.id;
            
            return (
              <Card 
                key={role.id}
                className={`cursor-pointer transition-all duration-200 hover:shadow-lg border-2 ${
                  isSelected 
                    ? 'border-sage-500 bg-sage-50 shadow-md' 
                    : 'border-gray-200 hover:border-sage-300'
                }`}
                onClick={() => handleRoleSelect(role.id)}
              >
                <CardHeader className="text-center pb-4">
                  <div className="relative">
                    <div className={`mx-auto w-16 h-16 rounded-full flex items-center justify-center mb-4 ${
                      isSelected ? 'bg-sage-500 text-white' : 'bg-gray-100 text-gray-600'
                    }`}>
                      <IconComponent className="w-8 h-8" />
                    </div>
                    {isSelected && (
                      <div className="absolute -top-2 -right-2">
                        <CheckCircle className="w-6 h-6 text-sage-500 bg-white rounded-full" />
                      </div>
                    )}
                  </div>
                  <CardTitle className="text-xl mb-2">{role.title}</CardTitle>
                  <CardDescription className="text-sm">{role.description}</CardDescription>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2">
                    {role.features.map((feature, index) => (
                      <li key={index} className="flex items-start text-sm text-gray-600">
                        <CheckCircle className="w-4 h-4 text-sage-500 mr-2 mt-0.5 flex-shrink-0" />
                        {feature}
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Continue Button */}
        <div className="text-center mb-8">
          <div className={`transition-all duration-300 ${selectedRole ? 'scale-100 opacity-100' : 'scale-95 opacity-75'}`}>
            <Button 
              onClick={handleContinue}
              disabled={!selectedRole}
              size="lg"
              className={`
                relative px-12 py-4 text-lg font-semibold rounded-xl
                transition-all duration-200 transform
                ${selectedRole 
                  ? 'bg-gradient-to-r from-sage-600 to-sage-700 hover:from-sage-700 hover:to-sage-800 shadow-lg hover:shadow-xl hover:scale-105 ring-2 ring-sage-300 ring-opacity-50' 
                  : 'bg-gray-400 cursor-not-allowed opacity-50'
                }
                text-white border-0
                ${selectedRole ? 'animate-pulse' : ''}
              `}
            >
              <span className="flex items-center">
                Continue as {selectedRole ? creativeRoles.find(r => r.id === selectedRole)?.title : 'Creative'}
                <ChevronRight className="ml-2 w-5 h-5" />
              </span>
              {selectedRole && (
                <div className="absolute inset-0 bg-white opacity-20 rounded-xl animate-ping"></div>
              )}
            </Button>
          </div>
          
          {selectedRole && (
            <div className="mt-6 p-4 bg-sage-50 rounded-lg border border-sage-200">
              <p className="text-sm text-sage-700 font-medium">
                ✓ You'll be able to add additional roles to your profile later
              </p>
            </div>
          )}
        </div>

        {/* Legal Footer */}
        <div className="text-center mt-8 text-xs text-gray-500">
          <p>
            By continuing, you agree to our{" "}
            <Link href="/terms" className="text-sage-600 hover:underline">
              Terms of Service
            </Link>{" "}
            and{" "}
            <Link href="/privacy" className="text-sage-600 hover:underline">
              Privacy Policy
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}