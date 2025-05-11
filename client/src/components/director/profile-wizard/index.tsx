import React, { useState, useEffect } from 'react';
import { useParams } from 'wouter';
import { useAuth } from '@/lib/auth';
import { useQuery, useMutation } from '@tanstack/react-query';
import { queryClient } from '@/lib/queryClient';
import { WizardLayout } from './wizard-layout';
import { BasicInfoStep } from './basic-info-step';
import { PortfolioStep } from './portfolio-step';
import { ProfessionalStep } from './professional-step';
import { TagsStep } from './tags-step';
import { PreviewStep } from './preview-step';
import { DirectorProfile } from '@/types/director';
import { API_ROUTES } from '@/lib/constants';
import { useToast } from '@/hooks/use-toast';

const WIZARD_STEPS = [
  {
    id: 'basic-info',
    title: 'Basic Information',
    component: BasicInfoStep,
  },
  {
    id: 'portfolio',
    title: 'Portfolio & Reel',
    component: PortfolioStep,
  },
  {
    id: 'professional',
    title: 'Professional Details',
    component: ProfessionalStep,
  },
  {
    id: 'tags',
    title: 'Tags & Preferences',
    component: TagsStep,
  },
  {
    id: 'preview',
    title: 'Profile Preview',
    component: PreviewStep,
  },
];

export default function ProfileWizardComponent() {
  const { id } = useParams();
  const { user } = useAuth();
  const { toast } = useToast();
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [profileData, setProfileData] = useState<Partial<DirectorProfile>>({});
  
  // Determine if we're editing an existing profile or creating a new one
  const isEditing = !!id && id !== 'wizard';
  const directorId = isEditing ? parseInt(id, 10) : undefined;
  
  // Fetch director profile data if we're editing
  const { data: fetchedProfile, isLoading: isLoadingProfile } = useQuery({
    queryKey: [API_ROUTES.DIRECTOR_PROFILE(directorId || 0)],
    enabled: isEditing && !!directorId,
  });
  
  // Initialize profile data from fetched data
  useEffect(() => {
    if (fetchedProfile && isEditing) {
      setProfileData(fetchedProfile);
    } else if (!isEditing && user) {
      // For new profiles, initialize with some user data
      setProfileData({
        userId: user.id,
        name: user.name,
        location: '',
        bio: '',
        tags: [],
        portfolio: [],
        availableForWork: true,
      });
    }
  }, [fetchedProfile, isEditing, user]);
  
  // Save profile mutation
  const { mutate: saveProfile, isPending: isSaving } = useMutation({
    mutationFn: async (profile: Partial<DirectorProfile>) => {
      // Create a deep copy to avoid modifying the original
      const cleanedProfile: Record<string, any> = {};
      
      // Helper function to process values (recursively for objects)
      const processValue = (value: any): any => {
        // Handle Date objects
        if (value instanceof Date) {
          return value.toISOString();
        }
        
        // Handle arrays (map each item through processValue)
        if (Array.isArray(value)) {
          return value.map(item => processValue(item));
        }
        
        // Handle nested objects (recursive call for each property)
        if (value !== null && typeof value === 'object' && !(value instanceof Date)) {
          const processed: Record<string, any> = {};
          Object.keys(value).forEach(key => {
            processed[key] = processValue(value[key]);
          });
          return processed;
        }
        
        // Return primitives as is
        return value;
      };
      
      // Process all properties of the profile object
      Object.entries(profile).forEach(([key, value]) => {
        if (value !== undefined) {
          cleanedProfile[key] = processValue(value);
        }
      });
      
      const url = isEditing 
        ? API_ROUTES.DIRECTOR_PROFILE_UPDATE(directorId as number)
        : API_ROUTES.DIRECTOR_PROFILE_CREATE;
        
      const response = await fetch(url, {
        method: isEditing ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(cleanedProfile),
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to save profile');
      }
      
      return await response.json();
    },
    onSuccess: (data) => {
      // Update the cached profile data
      if (isEditing) {
        queryClient.invalidateQueries({
          queryKey: [API_ROUTES.DIRECTOR_PROFILE(directorId as number)],
        });
      }
      
      // If it's a new profile, update the directorId for subsequent saves
      if (!isEditing && data.id) {
        setProfileData(prev => ({ ...prev, id: data.id }));
      }
      
      toast({
        title: 'Profile Saved',
        description: 'Your profile changes have been saved successfully.',
        variant: 'default',
      });
    },
    onError: (error) => {
      console.error('Profile save error:', error);
      
      // Check if this is our date conversion error
      if (error.message?.includes('toISOString') || error.message?.includes('timestamp')) {
        toast({
          title: 'Date Format Error',
          description: 'There was an issue with a date field in your profile. Please try again with the updated form.',
          variant: 'destructive',
        });
      } else {
        // Show general error message
        toast({
          title: 'Error Saving Profile',
          description: error.message || 'Something went wrong. Please try again.',
          variant: 'destructive',
        });
      }
    },
  });
  
  const handleNext = () => {
    if (currentStepIndex < WIZARD_STEPS.length - 1) {
      setCurrentStepIndex(currentStepIndex + 1);
    }
  };
  
  const handlePrevious = () => {
    if (currentStepIndex > 0) {
      setCurrentStepIndex(currentStepIndex - 1);
    }
  };
  
  const handleSave = () => {
    saveProfile(profileData);
  };
  
  const updateProfile = (updates: Partial<DirectorProfile>) => {
    setProfileData(prev => ({ ...prev, ...updates }));
  };
  
  if (isLoadingProfile && isEditing) {
    return <div className="container mx-auto py-8 px-4">Loading profile data...</div>;
  }
  
  return (
    <WizardLayout
      title={isEditing ? 'Edit Your Director Profile' : 'Create Your Director Profile'}
      steps={WIZARD_STEPS}
      currentStepIndex={currentStepIndex}
      onNext={handleNext}
      onPrevious={handlePrevious}
      onSave={handleSave}
      isSaving={isSaving}
      profile={profileData}
      updateProfile={updateProfile}
      directorId={directorId}
    >
      <div className="text-center py-12">
        <p className="text-muted-foreground">
          Please use the navigation buttons to move through the wizard steps.
        </p>
      </div>
    </WizardLayout>
  );
}