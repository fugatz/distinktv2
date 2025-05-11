import React from 'react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft, ArrowRight, Save } from 'lucide-react';
import { Link } from 'wouter';

// Use a more generic type definition instead of the imported one
interface DirectorProfile {
  id?: number;
  userId?: number;
  name?: string;
  bio?: string;
  extendedBio?: string | null;
  pressContent?: string | null;
  contactInfo?: string | null;
  location?: string;
  website?: string;
  profileImageUrl?: string;
  photoUrl?: string;
  availableForWork?: boolean;
  experienceLevel?: string;
  yearsExperience?: number;
  travelWillingness?: string;
  tags?: any[];
  reelUrl?: string;
  reelThumbnailUrl?: string;
  instagramUrl?: string;
  phoneNumber?: string;
  portfolio?: any[];
  clients?: string[];
  awards?: any[];
  agreementAccepted?: boolean;
  agreementAcceptedDate?: string | Date;
  musicPreferences?: string[];
  visualReferences?: string[];
  [key: string]: any;  // Allow for any additional properties
}

interface WizardStep {
  id: string;
  title: string;
  component: React.ComponentType<WizardStepProps>;
}

export interface WizardStepProps {
  profile: Partial<DirectorProfile>;
  updateProfile: (updates: Partial<DirectorProfile>) => void;
  onNext?: () => void;
  onPrevious?: () => void;
  isLastStep?: boolean;
  isFirstStep?: boolean;
}

interface WizardLayoutProps {
  children: React.ReactNode;
  title: string;
  steps: WizardStep[];
  currentStepIndex: number;
  onNext: () => void;
  onPrevious: () => void;
  onSave: () => void;
  isSaving: boolean;
  profile: Partial<DirectorProfile>;
  updateProfile: (updates: Partial<DirectorProfile>) => void;
  directorId?: number;
}

export const WizardLayout: React.FC<WizardLayoutProps> = ({
  children,
  title,
  steps,
  currentStepIndex,
  onNext,
  onPrevious,
  onSave,
  isSaving,
  profile,
  updateProfile,
  directorId,
}) => {
  const currentStep = steps[currentStepIndex];
  const isFirstStep = currentStepIndex === 0;
  const isLastStep = currentStepIndex === steps.length - 1;

  const StepComponent = currentStep?.component;

  return (
    <div className="container mx-auto py-8 px-4 max-w-7xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">{title}</h1>
        <p className="text-muted-foreground">
          Complete each step to build your perfect director profile.
        </p>

        {directorId && (
          <div className="mt-4">
            <Link href={`/directors/${directorId}`}>
              <Button variant="outline" size="sm">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Profile
              </Button>
            </Link>
            
            {/* Debug information - remove in production */}
            <div className="mt-2 text-xs text-muted-foreground bg-muted p-2 rounded border">
              <div><strong>Debug Info:</strong></div>
              <div>Profile ID: {profile.id || 'Not set'}</div>
              <div>User ID: {profile.userId || 'Not set'}</div>  
              <div>URL Param ID: {directorId}</div>
            </div>
          </div>
        )}
      </div>

      <div className="flex flex-col lg:flex-row gap-6">
        <div className="w-full lg:w-1/4">
          <Card>
            <CardHeader>
              <CardTitle>Steps</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2">
                {steps.map((step, index) => (
                  <li key={step.id}>
                    <div
                      className={cn(
                        "flex items-center p-3 rounded-md cursor-pointer",
                        index === currentStepIndex
                          ? "bg-muted font-medium"
                          : "hover:bg-muted/50"
                      )}
                    >
                      <div
                        className={cn(
                          "flex items-center justify-center w-6 h-6 rounded-full mr-3 text-xs",
                          index < currentStepIndex
                            ? "bg-primary text-primary-foreground"
                            : index === currentStepIndex
                            ? "bg-primary/20 text-primary border border-primary"
                            : "bg-muted text-muted-foreground border"
                        )}
                      >
                        {index < currentStepIndex ? "✓" : index + 1}
                      </div>
                      <span>{step.title}</span>
                    </div>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </div>

        <div className="w-full lg:w-3/4">
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>{currentStep?.title}</CardTitle>
            </CardHeader>
            <CardContent>
              {StepComponent ? (
                <StepComponent
                  profile={profile}
                  updateProfile={updateProfile}
                  onNext={onNext}
                  onPrevious={onPrevious}
                  isLastStep={isLastStep}
                  isFirstStep={isFirstStep}
                />
              ) : (
                children
              )}
            </CardContent>
            <CardFooter className="flex justify-between">
              <Button
                variant="outline"
                onClick={onPrevious}
                disabled={isFirstStep}
              >
                <ArrowLeft className="mr-2 h-4 w-4" />
                Previous
              </Button>
              <div className="flex gap-2">
                <Button 
                  variant="default" 
                  onClick={onSave} 
                  disabled={isSaving}
                >
                  <Save className="mr-2 h-4 w-4" />
                  {isSaving ? 'Saving...' : 'Save Progress'}
                </Button>
                {!isLastStep ? (
                  <Button onClick={onNext}>
                    Next
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                ) : (
                  <Button onClick={onSave} disabled={isSaving} variant="default">
                    <Save className="mr-2 h-4 w-4" />
                    {isSaving ? 'Finishing...' : 'Finish Wizard'}
                  </Button>
                )}
              </div>
            </CardFooter>
          </Card>
        </div>
      </div>
    </div>
  );
};