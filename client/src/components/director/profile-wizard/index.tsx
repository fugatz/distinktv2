import React, { useState, useEffect } from 'react';
import { useParams, useLocation } from 'wouter';
import { useAuth } from '@/lib/auth';
import { useQuery, useMutation } from '@tanstack/react-query';
import { queryClient } from '@/lib/queryClient';
import { WizardLayout } from './wizard-layout';
import { BasicInfoStep } from './basic-info-step';
import { CitizenshipStep } from './citizenship-step';
import { PortfolioStep } from './portfolio-step';
import { ProfessionalStep } from './professional-step';
import { TagsStep } from './tags-step';
import { PreviewStep } from './preview-step';
// Import the DirectorProfile type directly from the wizard-layout to ensure type compatibility
import { WizardStepProps } from './wizard-layout';
type DirectorProfile = Parameters<WizardStepProps['updateProfile']>[0];
import { API_ROUTES } from '@/lib/constants';
import { useToast } from '@/hooks/use-toast';

const WIZARD_STEPS = [
  {
    id: 'basic-info',
    title: 'Basic Information',
    component: BasicInfoStep,
  },
  {
    id: 'citizenship',
    title: 'Citizenship & Work Authorization',
    component: CitizenshipStep,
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
  const [, setLocation] = useLocation();
  const { user } = useAuth();
  const { toast } = useToast();
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [profileData, setProfileData] = useState<Partial<DirectorProfile>>({});
  
  // Determine if we're editing an existing profile or creating a new one
  const isEditing = !!id && id !== 'wizard';
  
  // This is the director PROFILE ID, not the user ID
  // Always ensure we have a profile ID if editing
  const directorProfileIdFromUrl = isEditing ? parseInt(id, 10) : undefined;
  
  // We'll try to track both user and profile IDs
  const [directorId, setDirectorId] = useState<number | undefined>(directorProfileIdFromUrl);
  const [knownUserId, setKnownUserId] = useState<number | undefined>(user?.id);
  
  // Debug - log these values for clarity
  // ID handling logic
  
  // Fetch director profile data if we're editing
  const { data: fetchedProfile, isLoading: isLoadingProfile } = useQuery<DirectorProfile>({
    queryKey: [API_ROUTES.DIRECTOR_PROFILE(directorId || 0)],
    enabled: isEditing && !!directorId,
  });
  
  // Initialize profile data from fetched data
  useEffect(() => {
    if (fetchedProfile && isEditing) {
      // Safely extract IDs with type checks
      const profileId = (fetchedProfile as any)?.id;
      const profileUserId = (fetchedProfile as any)?.userId;
      
      // Store both the profile ID and user ID
      if (profileId && typeof profileId === 'number') {
        setDirectorId(profileId);
      }
      
      if (profileUserId && typeof profileUserId === 'number') {
        setKnownUserId(profileUserId);
      }
      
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
      
      // Store the user ID
      setKnownUserId(user.id);
    }
  }, [fetchedProfile, isEditing, user]);
  
  // Save profile mutation
  const { mutate: saveProfile, isPending: isSaving } = useMutation({
    mutationFn: async (profile: Partial<DirectorProfile>) => {
      // Create a clean object for submission
      const cleanedProfile: Record<string, any> = {};
      
      // Define problematic date fields that need special handling
      const dateFields = [
        'agreementAcceptedDate', 
        'createdAt', 
        'updatedAt'
      ];
      
      // List of required fields that must be present (even if empty)
      const requiredFields = [
        'bio', 
        'location', 
        'experienceLevel'
      ];
      
      // Helper function to safely process values and avoid DB errors
      const processValue = (value: any, key: string): any => {
        // Skip null or undefined values to avoid DB errors
        if (value === null || value === undefined) {
          // For required fields, provide empty default values
          if (requiredFields.includes(key)) {
            return key === 'bio' || key === 'location' || key === 'experienceLevel' ? '' : null;
          }
          return null;
        }
        
        // Special handling for date fields
        if (dateFields.includes(key)) {
          // Return null for falsy values
          if (!value) return null;
          
          try {
            // If it's a Date object, convert to ISO string
            if (value instanceof Date) {
              return value.toISOString();
            }
            
            // If it's a valid ISO string, use it directly
            if (typeof value === 'string' && !isNaN(Date.parse(value))) {
              // Return as string - don't convert to Date object and back
              return value;
            }
            
            // Additional safety - last resort, attempt to parse and convert to ISO string
            if (typeof value === 'string') {
              const parsed = new Date(value);
              if (!isNaN(parsed.getTime())) {
                return parsed.toISOString();
              }
            }
            
            // For any value that can't be safely handled, return null
            console.log(`Returning null for date field ${key} with value:`, value);
            return null;
          } catch (err) {
            console.error(`Error processing date field ${key}:`, err);
            return null;
          }
        }
        
        // Handle arrays (skip empty ones, process non-empty ones)
        if (Array.isArray(value)) {
          if (value.length === 0) return [];
          
          return value.map(item => {
            if (item === null || item === undefined) return null;
            if (typeof item === 'object' && !(item instanceof Date)) {
              const processed: Record<string, any> = {};
              Object.entries(item).forEach(([k, v]) => {
                const processedValue = processValue(v, k);
                if (processedValue !== undefined) {
                  processed[k] = processedValue;
                }
              });
              return processed;
            }
            return item;
          }).filter(item => item !== null && item !== undefined);
        }
        
        // Handle nested objects
        if (typeof value === 'object' && value !== null && !(value instanceof Date)) {
          const processed: Record<string, any> = {};
          Object.entries(value).forEach(([k, v]) => {
            const processedValue = processValue(v, k);
            if (processedValue !== undefined) {
              processed[k] = processedValue;
            }
          });
          return processed;
        }
        
        // Return primitives as is
        return value;
      };
      
      // Process all properties of the profile object
      for (const [key, value] of Object.entries(profile)) {
        cleanedProfile[key] = processValue(value, key);
      }
      
      // Remove any timestamps that might cause issues
      delete cleanedProfile.updatedAt;
      delete cleanedProfile.createdAt;
      
      // If not editing, ensure required fields have defaults
      if (!isEditing) {
        if (!cleanedProfile.bio) cleanedProfile.bio = '';
        if (!cleanedProfile.location) cleanedProfile.location = '';
        if (!cleanedProfile.experienceLevel) cleanedProfile.experienceLevel = '';
        if (cleanedProfile.availableForWork === undefined) cleanedProfile.availableForWork = true;
      }
      
      // For debugging
      console.log('Sending profile data:', JSON.stringify(cleanedProfile, null, 2));
      
      // Explicitly build the URL to see exactly what we're calling
      let url;
      
      // Critical: First check if we have a valid profile ID for updating
      if (isEditing && directorId) {
        url = `${API_ROUTES.DIRECTOR_PROFILE_UPDATE(directorId)}`;
        console.log(`Updating director profile with URL: ${url}`);
        
        // IMPORTANT: Make sure we always include both IDs
        cleanedProfile.id = directorId; // The profile ID
        
        // Include user ID if we have it (for ownership verification)
        if (knownUserId) {
          cleanedProfile.userId = knownUserId;
        }
        
        console.log('Using profile ID in request:', directorId);
        console.log('Using user ID in request:', knownUserId);
      } else {
        url = API_ROUTES.DIRECTOR_PROFILE_CREATE;
        console.log(`Creating new director profile with URL: ${url}`);
        
        // For new profiles, just make sure the user ID is set
        if (knownUserId && !cleanedProfile.userId) {
          cleanedProfile.userId = knownUserId;
        }
      }
        
      const response = await fetch(url, {
        method: isEditing ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(cleanedProfile),
      });
      
      if (!response.ok) {
        const errorText = await response.text();
        let errorMessage = 'Failed to save profile';
        
        try {
          const errorJson = JSON.parse(errorText);
          errorMessage = errorJson.message || errorMessage;
        } catch (e) {
          // If the response is not JSON, use the raw text
          errorMessage = errorText || errorMessage;
        }
        
        throw new Error(errorMessage);
      }
      
      const responseData = await response.json();
      return responseData;
    },
    onSuccess: (data) => {
      console.log('Profile save success, response data:', data);
      
      // Update the cached profile data - be more aggressive about invalidation
      if (isEditing && directorId) {
        console.log(`Invalidating cache for profile ID: ${directorId}`);
        
        // Invalidate the specific profile endpoint
        queryClient.invalidateQueries({
          queryKey: [API_ROUTES.DIRECTOR_PROFILE(directorId)],
        });
        
        // Also invalidate by user ID if available
        if (user?.id) {
          console.log(`Also invalidating queries for user ID: ${user.id}`);
          queryClient.invalidateQueries({
            queryKey: [API_ROUTES.DIRECTOR(user.id)],
          });
          queryClient.invalidateQueries({
            queryKey: [API_ROUTES.DIRECTOR_QUESTIONNAIRE(user.id)],
          });
        }
        
        // Broad invalidation for director-related queries
        queryClient.invalidateQueries({
          predicate: (query) => {
            const queryKey = query.queryKey[0];
            return typeof queryKey === 'string' && queryKey.includes('/api/directors');
          },
        });
      }
      
      // If it's a new profile, update the directorId for subsequent saves
      if (!isEditing && data.id) {
        console.log(`New profile created with ID: ${data.id}, updating state`);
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
      
      // Detailed error logging
      console.log('Error details:', {
        message: error.message,
        name: error.name,
        stack: error.stack,
        isEditing,
        directorId,
        userId: user?.id
      });
      
      // Check if the error is related to the user/profile ID confusion
      if (error.message?.includes('id') || error.message?.includes('not found') || error.message?.includes('foreign key')) {
        toast({
          title: 'Profile ID Error',
          description: 'There was an issue with the profile identification. This is often caused by confusion between user IDs and profile IDs. We\'re addressing this issue.',
          variant: 'destructive',
        });
        return;
      }
      
      // Check if this is related to agreement status
      if (error.message?.includes('agreement') || error.message?.includes('accept')) {
        toast({
          title: 'Agreement Status Error',
          description: 'There was an issue with your director agreement status. Please make sure you\'ve accepted the agreement.',
          variant: 'destructive',
        });
        return;
      }
      
      // Check if this is our date conversion error
      if (error.message?.includes('toISOString') || error.message?.includes('timestamp') || error.message?.includes('date')) {
        toast({
          title: 'Date Format Error',
          description: 'There was an issue with a date field in your profile. Please try again with the updated form.',
          variant: 'destructive',
        });
        return;
      }
      
      // General error case
      toast({
        title: 'Error Saving Profile',
        description: error.message || 'Something went wrong. Please try again.',
        variant: 'destructive',
      });
    },
  });
  
  const handleNext = () => {
    // Save current changes before navigating to next step
    saveProfile(profileData);
    
    // Show a success message
    toast({
      title: "Changes saved",
      description: "Your changes have been saved automatically",
    });
    
    if (currentStepIndex < WIZARD_STEPS.length - 1) {
      setCurrentStepIndex(currentStepIndex + 1);
      
      // Scroll to top of the form after step change
      setTimeout(() => {
        window.scrollTo({ 
          top: 0, 
          behavior: 'smooth' 
        });
      }, 100);
    } else {
      // We're on the last step, completing the wizard
      handleWizardComplete();
    }
  };

  const handleWizardComplete = () => {
    toast({
      title: "Profile Complete!",
      description: "Your director profile has been successfully completed. Redirecting to dashboard...",
      duration: 3000,
    });
    
    // Navigate to director dashboard after a short delay
    setTimeout(() => {
      setLocation('/director-dashboard');
    }, 1500);
  };
  
  const handlePrevious = () => {
    // Save current changes before navigating to previous step
    saveProfile(profileData);
    
    // Show a success message
    toast({
      title: "Changes saved",
      description: "Your changes have been saved automatically",
    });
    
    if (currentStepIndex > 0) {
      setCurrentStepIndex(currentStepIndex - 1);
      
      // Scroll to top of the form after step change
      setTimeout(() => {
        window.scrollTo({ 
          top: 0, 
          behavior: 'smooth' 
        });
      }, 100);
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