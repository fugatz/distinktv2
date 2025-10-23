import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowLeft, Loader2, Sparkles, Instagram, Youtube, CheckCircle } from "lucide-react";
import { Link } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import CreatorAgreementFlow from "@/components/CreatorAgreementFlow";
import { AuthProviderButtons } from "@/components/auth-provider-buttons";
import { Separator } from "@/components/ui/separator";
import { EXPERIENCE_LEVELS } from "@/lib/constants";

const PLATFORMS = [
  { value: "instagram", label: "Instagram", icon: Instagram },
  { value: "youtube", label: "YouTube", icon: Youtube },
  { value: "tiktok", label: "TikTok", icon: Sparkles },
  { value: "twitter", label: "Twitter", icon: Sparkles },
  { value: "linkedin", label: "LinkedIn", icon: Sparkles },
  { value: "multi_platform", label: "Multi-Platform", icon: Sparkles }
];

const CONTENT_NICHES = [
  "Fashion & Style", "Beauty & Skincare", "Fitness & Wellness", "Food & Cooking",
  "Travel & Adventure", "Technology", "Gaming", "Music", "Art & Design",
  "Photography", "Lifestyle", "Parenting", "Business", "Education",
  "Comedy & Entertainment", "DIY & Crafts", "Automotive", "Sports",
  "Health & Medicine", "Finance", "Real Estate", "Pets & Animals"
];

export default function RegisterCreator() {
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [showAgreement, setShowAgreement] = useState(false);
  const [creatorData, setCreatorData] = useState<{name: string; email: string; socialHandles: string} | null>(null);
  const [formData, setFormData] = useState({
    // Personal Info
    firstName: "",
    lastName: "",
    email: "",
    password: "",
    confirmPassword: "",
    
    // Creator Profile
    displayName: "",
    bio: "",
    location: "",
    website: "",
    primaryPlatform: "",
    experienceLevel: "",
    contentNiches: [] as string[],
    followersCount: "",
    averageViews: "",
    collaborationRate: "",
    availableForWork: true,
    socialHandles: ""
  });

  // Detect autofill and sync password fields (ChatGPT timing pattern)
  useEffect(() => {
    const passwordInput = document.getElementById('password') as HTMLInputElement;
    const emailInput = document.getElementById('email') as HTMLInputElement;
    
    const sync = () => {
      if (passwordInput?.value && passwordInput.value !== formData.password) {
        handleInputChange('password', passwordInput.value);
        // Only copy to confirm if confirm is empty (don't fight the user)
        if (!formData.confirmPassword) {
          handleInputChange('confirmPassword', passwordInput.value);
        }
      }
      if (emailInput?.value && emailInput.value !== formData.email) {
        handleInputChange('email', emailInput.value);
      }
    };

    const t1 = setTimeout(sync, 50);
    const t2 = setTimeout(sync, 250);
    
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [formData.password, formData.email, formData.confirmPassword]);

  const handleInputChange = (field: string, value: string | boolean | string[]) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleNicheToggle = (niche: string) => {
    setFormData(prev => ({
      ...prev,
      contentNiches: prev.contentNiches.includes(niche)
        ? prev.contentNiches.filter(n => n !== niche)
        : [...prev.contentNiches, niche]
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    console.log("Form submitted!", formData);
    
    if (formData.password !== formData.confirmPassword) {
      console.log("Password mismatch error");
      toast({
        title: "Password Mismatch",
        description: "Passwords do not match. Please check and try again.",
        variant: "destructive"
      });
      return;
    }

    if (formData.contentNiches.length === 0) {
      console.log("Content niches required error");
      toast({
        title: "Content Niches Required",
        description: "Please select at least one content niche.",
        variant: "destructive"
      });
      return;
    }

    console.log("Starting registration process...");
    setIsLoading(true);

    try {
      // Use unified registration endpoint for account creation
      console.log("Creating creator account via unified registration...");
      const registrationResponse = await fetch("/api/auth/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: formData.email,
          password: formData.password,
          name: `${formData.firstName} ${formData.lastName}`,
          role: "creator"
        })
      });

      console.log("Complete registration response status:", registrationResponse.status);

      if (!registrationResponse.ok) {
        const errorData = await registrationResponse.json();
        console.log("Complete registration error:", errorData);
        throw new Error(errorData.message || "Failed to create creator account");
      }

      const registrationData = await registrationResponse.json();
      console.log("Complete registration successful:", registrationData);

      // Show success feedback
      toast({
        title: "Creator Account Created!",
        description: "Creating your agreement document...",
      });

      // Automatically create the BoldSign agreement
      console.log("Creating BoldSign agreement...");
      const agreementResponse = await fetch('/api/boldsign/creator-agreement', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: `${formData.firstName} ${formData.lastName}`,
          email: formData.email,
          socialHandles: `@${formData.displayName || formData.firstName}`
        }),
      });

      console.log("Agreement response status:", agreementResponse.status);

      if (agreementResponse.ok) {
        const agreementData = await agreementResponse.json();
        console.log("Agreement created successfully:", agreementData);
        
        toast({
          title: "Agreement Ready!",
          description: "Opening signing interface...",
        });

        // Open the signing interface directly
        window.open(agreementData.embeddedSigningUrl, '_blank');
        
        // Navigate to dashboard after ensuring session is established
        setTimeout(() => {
          toast({
            title: "Welcome to Distinkt!",
            description: "Please complete signing in the new window, then return here.",
          });
          // Add a small delay to ensure session is properly saved
          setTimeout(() => {
            try {
              // Force reload the authentication context after successful registration
              window.location.href = "/creator/dashboard";
            } catch (error) {
              console.error("Navigation error:", error);
              // Fallback to login page if navigation fails
              window.location.href = "/login?redirect=/creator/dashboard";
            }
          }, 100);
        }, 2000);
      } else {
        const agreementError = await agreementResponse.json();
        console.log("Agreement creation failed:", agreementError);
        // Fallback to manual agreement flow
        setCreatorData({
          name: `${formData.firstName} ${formData.lastName}`,
          email: formData.email,
          socialHandles: `@${formData.displayName || formData.firstName}`
        });
        setShowAgreement(true);
      }
    } catch (error: any) {
      console.error("Registration error:", error);
      toast({
        title: "Registration Failed",
        description: error.message || "Failed to create account. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleAgreementComplete = () => {
    toast({
      title: "Welcome to Distinkt!",
      description: "Your creator profile has been created and agreement signed successfully.",
    });
    // Add small delay to ensure session is established
    setTimeout(() => {
      try {
        // Force reload the authentication context after successful registration
        window.location.href = "/creator/dashboard";
      } catch (error) {
        console.error("Navigation error:", error);
        // Fallback to login page if navigation fails
        window.location.href = "/login?redirect=/creator/dashboard";
      }
    }, 100);
  };

  const handleAgreementCancel = () => {
    setShowAgreement(false);
    setCreatorData(null);
    // Could implement cleanup logic here if needed
  };

  if (showAgreement && creatorData) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-sage-50 via-white to-teal-50 py-12 px-4">
        <div className="max-w-4xl mx-auto">
          <CreatorAgreementFlow
            creatorData={creatorData}
            onAgreementComplete={handleAgreementComplete}
            onCancel={handleAgreementCancel}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-sage-50 via-white to-teal-50 py-12 px-4">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <Link href="/register" className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground mb-4">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to role selection
          </Link>
          <div className="flex items-center justify-center mb-4">
            <Sparkles className="h-8 w-8 text-sage-600 mr-2" />
            <h1 className="text-3xl font-bold text-gray-900">Join as a Creator</h1>
          </div>
          <p className="text-lg text-gray-600">
            Connect with brands and create engaging content that drives results
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Creator Registration</CardTitle>
            <CardDescription>
              Create your creator profile to start collaborating with brands and agencies
            </CardDescription>
          </CardHeader>
          <CardContent>
            {/* Third-party authentication options */}
            <div className="mb-6">
              <h3 className="text-sm font-medium mb-2">Quick registration:</h3>
              <AuthProviderButtons role="creator" />
              
              <div className="relative my-4">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t border-gray-300" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-card px-2 text-muted-foreground">Or register with email</span>
                </div>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6" autoComplete="on">
              {/* Personal Information */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-gray-900">Personal Information</h3>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="firstName">First Name</Label>
                    <Input
                      id="firstName"
                      name="firstName"
                      autoComplete="given-name"
                      value={formData.firstName}
                      onChange={(e) => handleInputChange("firstName", e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="lastName">Last Name</Label>
                    <Input
                      id="lastName"
                      name="lastName"
                      autoComplete="family-name"
                      value={formData.lastName}
                      onChange={(e) => handleInputChange("lastName", e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    name="email"
                    inputMode="email"
                    autoComplete="email"
                    value={formData.email}
                    onChange={(e) => handleInputChange("email", e.target.value)}
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="password">Password</Label>
                    <Input
                      id="password"
                      type="password"
                      name="password"
                      autoComplete="new-password"
                      autoCapitalize="off"
                      autoCorrect="off"
                      value={formData.password}
                      onChange={(e) => handleInputChange("password", e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="confirmPassword">Confirm Password</Label>
                    <Input
                      id="confirmPassword"
                      type="password"
                      name="confirmPassword"
                      autoComplete="new-password"
                      autoCapitalize="off"
                      autoCorrect="off"
                      data-1p-ignore
                      value={formData.confirmPassword}
                      onChange={(e) => handleInputChange("confirmPassword", e.target.value)}
                      required
                    />
                  </div>
                </div>
              </div>

              {/* Creator Profile */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-gray-900">Creator Profile</h3>
                
                <div>
                  <Label htmlFor="displayName">Display Name / Brand Name</Label>
                  <Input
                    id="displayName"
                    value={formData.displayName}
                    onChange={(e) => handleInputChange("displayName", e.target.value)}
                    placeholder="How you want to be known professionally"
                    required
                  />
                </div>

                <div>
                  <Label htmlFor="bio">Bio</Label>
                  <Textarea
                    id="bio"
                    value={formData.bio}
                    onChange={(e) => handleInputChange("bio", e.target.value)}
                    placeholder="Tell brands about yourself and your content style..."
                    className="min-h-[100px]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="location">Location</Label>
                    <Input
                      id="location"
                      name="location"
                      type="text"
                      autoComplete="address-level2"
                      value={formData.location}
                      onChange={(e) => handleInputChange("location", e.target.value)}
                      placeholder="City, Country"
                    />
                  </div>
                  <div>
                    <Label htmlFor="website">Website/Portfolio</Label>
                    <Input
                      id="website"
                      type="url"
                      value={formData.website}
                      onChange={(e) => handleInputChange("website", e.target.value)}
                      placeholder="https://your-website.com"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="primaryPlatform">Primary Platform</Label>
                    <Select onValueChange={(value) => handleInputChange("primaryPlatform", value)} required>
                      <SelectTrigger>
                        <SelectValue placeholder="Select your main platform" />
                      </SelectTrigger>
                      <SelectContent>
                        {PLATFORMS.map((platform) => (
                          <SelectItem key={platform.value} value={platform.value}>
                            {platform.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="experienceLevel">Experience Level</Label>
                    <Select onValueChange={(value) => handleInputChange("experienceLevel", value)} required>
                      <SelectTrigger>
                        <SelectValue placeholder="Select your level" />
                      </SelectTrigger>
                      <SelectContent>
                        {EXPERIENCE_LEVELS.map((level) => (
                          <SelectItem key={level.value} value={level.value}>
                            {level.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <Label htmlFor="followersCount">Followers Count</Label>
                    <Input
                      id="followersCount"
                      type="number"
                      value={formData.followersCount}
                      onChange={(e) => handleInputChange("followersCount", e.target.value)}
                      placeholder="10000"
                    />
                  </div>
                  <div>
                    <Label htmlFor="averageViews">Average Views</Label>
                    <Input
                      id="averageViews"
                      type="number"
                      value={formData.averageViews}
                      onChange={(e) => handleInputChange("averageViews", e.target.value)}
                      placeholder="5000"
                    />
                  </div>
                  <div>
                    <Label htmlFor="collaborationRate">Rate (USD/post)</Label>
                    <Input
                      id="collaborationRate"
                      type="number"
                      step="0.01"
                      value={formData.collaborationRate}
                      onChange={(e) => handleInputChange("collaborationRate", e.target.value)}
                      placeholder="500.00"
                    />
                  </div>
                </div>

                {/* Content Niches */}
                <div>
                  <Label>Content Niches (Select all that apply)</Label>
                  <div className="grid grid-cols-3 gap-2 mt-2">
                    {CONTENT_NICHES.map((niche) => (
                      <button
                        key={niche}
                        type="button"
                        onClick={() => handleNicheToggle(niche)}
                        className={`p-2 text-sm rounded-md border transition-colors ${
                          formData.contentNiches.includes(niche)
                            ? "bg-gray-900 text-white border-gray-900"
                            : "bg-white text-gray-700 border-gray-200 hover:border-gray-400"
                        }`}
                      >
                        {formData.contentNiches.includes(niche) && (
                          <CheckCircle className="h-3 w-3 inline mr-1" />
                        )}
                        {niche}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Creating Account...
                  </>
                ) : (
                  "Create Creator Account"
                )}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Legal Footer */}
        <div className="text-center mt-6 text-xs text-gray-500">
          <p>
            By creating an account, you agree to our{" "}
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