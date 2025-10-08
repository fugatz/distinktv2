import { useState, useRef } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, Camera, Film, CheckCircle, ChevronRight, Building2, Sparkles, Scissors } from "lucide-react";
import { Link } from "wouter";
import { cn } from "@/lib/utils";
import StarBorder from "@/components/ui/star-border";
import SpotlightCard from "@/components/ui/spotlight-card";

const clientRole = {
  id: "client",
  title: "Client",
  description: "Hire top creative talent for your projects in under 24 hours",
  icon: Building2,
  features: [
    "Get curated talent matches based on your project needs",
    "Review ready-to-hire pros with portfolios and verified work",
    "Launch projects fast with built-in briefs and timelines",
    "Track budgets with transparent pricing and protected payments"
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
    icon: Scissors,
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
  const continueButtonRef = useRef<HTMLDivElement>(null);

  const handleRoleSelect = (roleId: string) => {
    setSelectedRole(roleId);
    
    // Smooth scroll to the continue button after a short delay to ensure rendering
    setTimeout(() => {
      continueButtonRef.current?.scrollIntoView({ 
        behavior: 'smooth', 
        block: 'center'
      });
    }, 100);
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
    <div className="min-h-screen from-sage-50 via-white to-teal-50 flex items-start justify-center p-4 pt-4 bg-[#6a8d8d]">
      <div className="w-full max-w-4xl">
        {/* Back Link */}
        <div className="mb-2">
          <Link href="/auth" className="inline-flex items-center text-sm hover:text-foreground text-[#ffa500]">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to sign in
          </Link>
        </div>

        {/* Filter Buttons */}
        <div className="flex justify-center mb-2">
          <div className="inline-flex bg-gray-100 rounded-lg p-1 pl-[16px] pr-[16px] pt-[5px] pb-[5px] ml-[0px] mr-[0px]">
            <StarBorder
              isActive={viewMode === 'talent'}
              color="#6A8D8D"
              speed="3s"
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
            </StarBorder>
            <StarBorder
              isActive={viewMode === 'client'}
              color="#6A8D8D"
              speed="3s"
              onClick={() => {
                setViewMode('client');
                setSelectedRole('client'); // Auto-select client since it's the only option
                // Scroll to continue button immediately
                setTimeout(() => {
                  continueButtonRef.current?.scrollIntoView({ 
                    behavior: 'smooth', 
                    block: 'center'
                  });
                }, 100);
              }}
              className={cn(
                "px-4 py-2 rounded-md text-sm font-medium transition-all duration-200",
                viewMode === 'client'
                  ? "bg-white text-gray-900 shadow-sm"
                  : "text-gray-600 hover:text-gray-900"
              )}
            >
              Client
            </StarBorder>
          </div>
        </div>

        {/* Role Selection Grid */}
        <div className={cn(
          "grid gap-3 mb-4",
          viewMode === 'client' ? "grid-cols-1 max-w-md mx-auto" : "md:grid-cols-2 lg:grid-cols-3"
        )}>
          {currentRoles.map((role) => {
            const IconComponent = role.icon;
            const isSelected = selectedRole === role.id;
            
            // Define spotlight colors for different roles - consistent hover effect
            const spotlightColors = {
              director: "rgba(106, 141, 141, 0.4)",
              photographer: "rgba(255, 165, 0, 0.4)",
              editor: "rgba(147, 51, 234, 0.4)",
              creator: "rgba(236, 72, 153, 0.4)",
              client: "rgba(34, 197, 94, 0.4)"
            };

            return (
              <SpotlightCard 
                key={role.id}
                spotlightColor={spotlightColors[role.id] || "rgba(106, 141, 141, 0.4)"}
                className="rounded-lg"
                onClick={() => handleRoleSelect(role.id)}
              >
                <Card 
                  className={`cursor-pointer transition-all duration-200 h-full flex flex-col ${
                    isSelected 
                      ? 'border-[3px] border-[#6a8d8d] bg-[#6a8d8d]/10 shadow-2xl ring-4 ring-[#6a8d8d]/30 scale-105' 
                      : 'border-2 border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <CardHeader className="text-center pb-2">
                    <div className="relative">
                      <div className={`mx-auto w-14 h-14 rounded-full flex items-center justify-center mb-3 transition-all duration-200 ${
                        isSelected ? 'bg-[#6a8d8d] text-white shadow-lg' : 'bg-gray-100 text-gray-600'
                      }`}>
                        <IconComponent className={isSelected ? "w-7 h-7" : "w-6 h-6"} />
                      </div>
                      {isSelected && (
                        <div className="absolute -top-2 -right-2 animate-pulse">
                          <CheckCircle className="w-7 h-7 text-[#6a8d8d] bg-white rounded-full shadow-md" />
                        </div>
                      )}
                    </div>
                    <CardTitle className={`text-lg mb-1 ${isSelected ? 'text-[#6a8d8d] font-bold' : ''}`}>{role.title}</CardTitle>
                    <CardDescription className="text-xs">{role.description}</CardDescription>
                  </CardHeader>
                  <CardContent className="pt-0 flex-1 flex flex-col justify-start">
                    <ul className="space-y-1 flex-1">
                      {role.features.map((feature, index) => (
                        <li key={index} className="flex items-start text-xs text-gray-600">
                          <CheckCircle className="w-3 h-3 text-sage-500 mr-1.5 mt-0.5 flex-shrink-0" />
                          {feature}
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              </SpotlightCard>
            );
          })}
        </div>

        {/* Continue Button */}
        <div ref={continueButtonRef} className="text-center mb-2">
          <div className={`transition-all duration-300 ${selectedRole ? 'scale-100 opacity-100' : 'scale-95 opacity-75'}`}>
            <Button 
              onClick={handleContinue}
              disabled={!selectedRole}
              size="lg"
              className={`
                relative px-8 py-3 text-base font-semibold rounded-xl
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