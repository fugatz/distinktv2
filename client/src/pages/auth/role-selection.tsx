import { useState } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, Camera, Film, Edit3, CheckCircle, ChevronRight, Building2, Sparkles } from "lucide-react";
import { Link } from "wouter";
import { cn } from "@/lib/utils";

const clientRole = {
  id: "client",
  title: "Client",
  description: "Find and hire top creative talent for your projects",
  icon: Building2,
  features: [
    "Access vetted creative professionals",
    "AI-powered talent matching",
    "Streamlined project management",
    "Secure payment processing"
  ],
  route: "/register/client"
};

const talentRoles = [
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
  },
  {
    id: "creator",
    title: "Creator",
    description: "Create engaging social media content and build online communities",
    icon: Sparkles,
    features: [
      "Showcase your content portfolio",
      "Connect with brands and agencies",
      "Access sponsored content opportunities",
      "Build your creative audience"
    ],
    route: "/register/creator"
  }
];

export default function RoleSelection() {
  const [, navigate] = useLocation();
  const [selectedRole, setSelectedRole] = useState<string>("");
  const [viewMode, setViewMode] = useState<'client' | 'talent'>('talent'); // Default to talent

  const handleRoleSelect = (roleId: string) => {
    setSelectedRole(roleId);
  };

  const handleContinue = () => {
    if (selectedRole) {
      if (selectedRole === 'client') {
        navigate(clientRole.route);
      } else {
        const role = talentRoles.find(r => r.id === selectedRole);
        if (role) {
          navigate(role.route);
        }
      }
    }
  };

  const currentRoles = viewMode === 'client' ? [clientRole] : talentRoles;
  const getRoleTitle = () => {
    if (selectedRole === 'client') return 'Client';
    const role = talentRoles.find(r => r.id === selectedRole);
    return role?.title || 'User';
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-sage-50 via-white to-teal-50 flex items-center justify-center p-4 pt-[8px] pb-[8px]">
      <div className="w-full max-w-4xl">
        {/* Header */}
        <div className="text-center mt-[10px] mb-[10px]">
          <Link href="/auth" className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground mb-4">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to sign in
          </Link>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Join Distinkt</h1>
          <p className="text-lg text-gray-600">Choose your role to get started</p>
        </div>

        {/* Filter Buttons */}
        <div className="flex justify-center mb-6">
          <div className="inline-flex bg-gray-100 rounded-lg p-1">
            <button
              onClick={() => {
                setViewMode('talent');
                setSelectedRole('');
              }}
              className={cn(
                "px-4 py-2 rounded-md text-sm font-medium transition-all duration-200",
                viewMode === 'talent'
                  ? "bg-white text-gray-900 shadow-sm"
                  : "text-gray-600 hover:text-gray-900"
              )}
            >
              Talent
            </button>
            <button
              onClick={() => {
                setViewMode('client');
                setSelectedRole('');
              }}
              className={cn(
                "px-4 py-2 rounded-md text-sm font-medium transition-all duration-200",
                viewMode === 'client'
                  ? "bg-white text-gray-900 shadow-sm"
                  : "text-gray-600 hover:text-gray-900"
              )}
            >
              Client
            </button>
          </div>
        </div>

        {/* Role Selection Grid */}
        <div className={cn(
          "grid gap-6 mb-8",
          viewMode === 'client' ? "grid-cols-1 max-w-md mx-auto" : "md:grid-cols-2 lg:grid-cols-3"
        )}>
          {currentRoles.map((role) => {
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
                  ? 'bg-[#6a8d8d] hover:bg-[#FFA500] shadow-lg hover:shadow-xl hover:scale-105 ring-2 ring-[#6a8d8d]/30 ring-opacity-50' 
                  : 'bg-gray-400 cursor-not-allowed opacity-50'
                }
                text-white border-0
              `}
            >
              <span className="flex items-center">
                Continue as {getRoleTitle()}
                <ChevronRight className="ml-2 w-5 h-5" />
              </span>

            </Button>
          </div>
          
          {selectedRole && selectedRole !== 'client' && (
            <div className="mt-6 p-4 bg-sage-50 rounded-lg border border-sage-200">
              <p className="text-sm text-sage-700 font-medium">
                ✓ You'll be able to add additional creative roles to your profile later
              </p>
            </div>
          )}
          
          {selectedRole === 'client' && (
            <div className="mt-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
              <p className="text-sm text-blue-700 font-medium">
                ✓ Connect with vetted creative professionals through our AI-powered platform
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