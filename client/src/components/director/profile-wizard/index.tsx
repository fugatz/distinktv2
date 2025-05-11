import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";
import { WizardLayout } from "./wizard-layout";
import { BasicInfoStep, type BasicInfoFormValues } from "./step-basic-info";
import { PortfolioStep, type PortfolioFormValues } from "./step-portfolio";
import { ProfessionalStep, type ProfessionalFormValues } from "./step-professional";
import { TagsStep, type TagsFormValues } from "./step-tags";
import { PreviewStep } from "./step-preview";
import { queryClient } from "@/lib/queryClient";
import { API_ROUTES, ROUTES } from "@/lib/constants";
import { Loader2 } from "lucide-react";

// Steps in the wizard
const WIZARD_STEPS = [
  "Basic Info",
  "Portfolio",
  "Professional Details",
  "Tags & Expertise",
  "Preview",
];

export default function ProfileWizard() {
  const { toast } = useToast();
  const [location, setLocation] = useLocation();
  const [currentStep, setCurrentStep] = useState(0);
  
  // State for each step
  const [basicInfo, setBasicInfo] = useState<BasicInfoFormValues>({
    name: "",
    location: "",
    website: "",
    bio: "",
  });
  
  const [portfolio, setPortfolio] = useState<PortfolioFormValues>({
    reelUrl: "",
    items: [],
  });
  
  const [professional, setProfessional] = useState<ProfessionalFormValues>({
    extendedBio: "",
    awards: [],
    pressContent: "",
    yearsExperience: undefined,
    travelWillingness: false,
    contactInfo: "",
  });
  
  const [tags, setTags] = useState<TagsFormValues>({
    tags: [],
  });

  // Extract director ID from URL
  const directorId = parseInt(location.split('/')[2]) || 0;

  // Determine if we're editing an existing profile or creating a new one
  const isEditing = directorId > 0;

  // Fetch existing profile data if editing
  const { data: directorProfile, isLoading: isLoadingProfile } = useQuery({
    queryKey: [API_ROUTES.DIRECTOR(directorId.toString())],
    enabled: isEditing,
  });

  // Populate form with existing data when available
  useEffect(() => {
    if (directorProfile) {
      // Populate basic info
      setBasicInfo({
        name: directorProfile.name || "",
        location: directorProfile.location || "",
        website: directorProfile.website || "",
        bio: directorProfile.bio || "",
      });
      
      // Populate portfolio
      setPortfolio({
        reelUrl: directorProfile.reelUrl || "",
        items: directorProfile.portfolio || [],
      });
      
      // Populate professional details
      setProfessional({
        extendedBio: directorProfile.extendedBio || "",
        awards: directorProfile.awards || [],
        pressContent: directorProfile.pressContent || "",
        yearsExperience: directorProfile.yearsExperience,
        travelWillingness: directorProfile.travelWillingness || false,
        contactInfo: directorProfile.contactInfo || "",
      });
      
      // Populate tags
      setTags({
        tags: directorProfile.tags?.map((tag: any) => tag.id) || [],
      });
    }
  }, [directorProfile]);

  // Save profile mutation
  const saveProfile = useMutation({
    mutationFn: async (profileData: any) => {
      // If editing, update the profile
      if (isEditing) {
        return await fetch(`/api/directors/${directorId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(profileData),
        }).then(res => {
          if (!res.ok) throw new Error('Failed to update profile');
          return res.json();
        });
      } 
      // If creating new, post to directors endpoint
      else {
        return await fetch('/api/directors', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(profileData),
        }).then(res => {
          if (!res.ok) throw new Error('Failed to create profile');
          return res.json();
        });
      }
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: [API_ROUTES.DIRECTOR(data.id)] });
      toast({
        title: isEditing ? "Profile Updated" : "Profile Created",
        description: "Your profile has been successfully saved.",
      });
      // Redirect to profile page
      setLocation(`/directors/${data.id}`);
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "There was an error saving your profile.",
        variant: "destructive",
      });
    }
  });

  // Handle next button click
  const handleNext = () => {
    if (currentStep < WIZARD_STEPS.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      // Submit all data when on the last step
      const profileData = {
        ...basicInfo,
        reelUrl: portfolio.reelUrl,
        portfolio: portfolio.items,
        ...professional,
        tagIds: tags.tags,
      };
      
      saveProfile.mutate(profileData);
    }
  };

  // Handle previous button click
  const handlePrevious = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  // Get validation state for next button
  const getIsNextDisabled = () => {
    // Only basic validation for demo purposes
    if (currentStep === 0) {
      return !basicInfo.name || !basicInfo.location || !basicInfo.bio;
    }
    if (currentStep === 2) {
      return !professional.extendedBio;
    }
    return false;
  };

  // Show loading state while fetching profile
  if (isEditing && isLoadingProfile) {
    return (
      <div className="flex justify-center items-center h-[600px]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <span className="ml-2">Loading profile data...</span>
      </div>
    );
  }

  return (
    <WizardLayout
      steps={WIZARD_STEPS}
      currentStep={currentStep}
      onNext={handleNext}
      onPrevious={handlePrevious}
      isNextDisabled={getIsNextDisabled() || saveProfile.isPending}
      title={isEditing ? "Edit Your Profile" : "Create Your Profile"}
      description="Complete each step to create your professional director profile"
    >
      {currentStep === 0 && (
        <BasicInfoStep 
          defaultValues={basicInfo} 
          onSaveData={setBasicInfo} 
        />
      )}
      
      {currentStep === 1 && (
        <PortfolioStep 
          defaultValues={portfolio} 
          onSaveData={setPortfolio} 
        />
      )}
      
      {currentStep === 2 && (
        <ProfessionalStep 
          defaultValues={professional} 
          onSaveData={setProfessional} 
        />
      )}
      
      {currentStep === 3 && (
        <TagsStep 
          defaultValues={tags} 
          onSaveData={setTags} 
        />
      )}
      
      {currentStep === 4 && (
        <PreviewStep 
          formValues={{
            basicInfo,
            portfolio,
            professional,
            tags,
          }} 
          photoUrl={directorProfile?.photoUrl}
        />
      )}

      {saveProfile.isPending && (
        <div className="absolute inset-0 bg-black/20 flex items-center justify-center rounded-md">
          <div className="bg-white p-6 rounded-md shadow-lg flex items-center">
            <Loader2 className="h-6 w-6 animate-spin text-primary mr-3" />
            <span>Saving profile...</span>
          </div>
        </div>
      )}
    </WizardLayout>
  );
}