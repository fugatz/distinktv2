import { ReactNode, useState } from "react";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CheckCircle, ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface WizardLayoutProps {
  children: ReactNode;
  steps: string[];
  currentStep: number;
  onNext: () => void;
  onPrevious: () => void;
  isNextDisabled?: boolean;
  title?: string;
  description?: string;
}

export function WizardLayout({
  children,
  steps,
  currentStep,
  onNext,
  onPrevious,
  isNextDisabled = false,
  title = "Profile Customization Wizard",
  description = "Complete the steps below to customize your director profile",
}: WizardLayoutProps) {
  const isFirstStep = currentStep === 0;
  const isLastStep = currentStep === steps.length - 1;

  return (
    <div className="container max-w-4xl py-10">
      <Card className="p-1">
        <CardHeader className="pb-4">
          <CardTitle>{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        
        {/* Progress Steps */}
        <div className="px-6 mb-8">
          <div className="flex items-center space-x-2 mb-2">
            {steps.map((step, index) => (
              <div key={index} className="flex items-center">
                {index > 0 && (
                  <div 
                    className={cn(
                      "h-0.5 w-10 bg-gray-200",
                      index <= currentStep && "bg-primary"
                    )}
                  />
                )}
                <div 
                  className={cn(
                    "rounded-full flex items-center justify-center w-8 h-8 text-xs transition-colors",
                    index < currentStep 
                      ? "bg-primary text-white" 
                      : index === currentStep 
                      ? "bg-primary/90 text-white ring-4 ring-primary/20" 
                      : "bg-gray-100 text-gray-400"
                  )}
                >
                  {index < currentStep ? <CheckCircle className="h-4 w-4" /> : index + 1}
                </div>
              </div>
            ))}
          </div>
          <div className="flex justify-between text-sm text-gray-500">
            {steps.map((step, index) => (
              <div 
                key={index} 
                className={cn(
                  "flex-1 text-center",
                  index <= currentStep && "text-primary font-medium"
                )}
              >
                {step}
              </div>
            ))}
          </div>
        </div>

        <CardContent className="min-h-[300px]">
          {children}
        </CardContent>
        
        <CardFooter className="flex justify-between pt-4 border-t">
          <Button 
            variant="outline" 
            onClick={onPrevious}
            disabled={isFirstStep}
          >
            <ChevronLeft className="mr-2 h-4 w-4" />
            Previous
          </Button>
          <Button 
            onClick={onNext} 
            disabled={isNextDisabled}
          >
            {isLastStep ? 'Complete' : 'Next'}
            {!isLastStep && <ChevronRight className="ml-2 h-4 w-4" />}
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}