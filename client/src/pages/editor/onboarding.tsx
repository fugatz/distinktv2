import React, { useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useLocation } from 'wouter';
import { motion } from 'framer-motion';
import { Scissors, ArrowRight, ArrowLeft, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';

interface EditorOnboardingData {
  bio: string;
  location: string;
  experienceLevel: string;
  specialties: string[];
  softwareProficiency: Record<string, number>;
  availableForWork: boolean;
  dayRate?: number;
  website?: string;
  equipment?: string;
}

const EXPERIENCE_LEVELS = [
  { value: 'emerging', label: 'Emerging (0-2 years)' },
  { value: 'mid-level', label: 'Mid-Level (3-7 years)' },
  { value: 'established', label: 'Established (8-15 years)' },
  { value: 'veteran', label: 'Veteran (15+ years)' }
];

const SPECIALTIES = [
  'commercial',
  'narrative',
  'documentary',
  'music-videos',
  'social-media',
  'corporate',
  'animation',
  'motion-graphics',
  'color-grading',
  'sound-design'
];

const SOFTWARE_OPTIONS = [
  'Adobe Premiere Pro',
  'Final Cut Pro',
  'DaVinci Resolve',
  'Avid Media Composer',
  'Adobe After Effects',
  'Motion',
  'Pro Tools',
  'Logic Pro'
];

const EditorOnboarding: React.FC = () => {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState<EditorOnboardingData>({
    bio: '',
    location: '',
    experienceLevel: '',
    specialties: [],
    softwareProficiency: {},
    availableForWork: true
  });

  const totalSteps = 4;
  const progress = (currentStep / totalSteps) * 100;

  const createProfileMutation = useMutation({
    mutationFn: (data: EditorOnboardingData) => 
      apiRequest('POST', '/api/editors/profile', data),
    onSuccess: () => {
      toast({
        title: "Profile Created Successfully!",
        description: "Welcome to Distinkt. Your editor profile is now active.",
      });
      queryClient.invalidateQueries({ queryKey: ['GET', `/api/editors/user/${user?.id}`] });
      setLocation('/editor/dashboard');
    },
    onError: (error: any) => {
      toast({
        title: "Error Creating Profile",
        description: error.message || "Please try again.",
        variant: "destructive",
      });
    }
  });

  const updateFormData = (updates: Partial<EditorOnboardingData>) => {
    setFormData(prev => ({ ...prev, ...updates }));
  };

  const handleNext = () => {
    if (currentStep < totalSteps) {
      setCurrentStep(currentStep + 1);
    }
  };

  const handlePrev = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleSpecialtyToggle = (specialty: string) => {
    const newSpecialties = formData.specialties.includes(specialty)
      ? formData.specialties.filter(s => s !== specialty)
      : [...formData.specialties, specialty];
    updateFormData({ specialties: newSpecialties });
  };

  const handleSoftwareRating = (software: string, rating: number) => {
    updateFormData({
      softwareProficiency: {
        ...formData.softwareProficiency,
        [software]: rating
      }
    });
  };

  const handleSubmit = () => {
    if (!formData.bio || !formData.location || !formData.experienceLevel) {
      toast({
        title: "Missing Information",
        description: "Please fill in all required fields.",
        variant: "destructive",
      });
      return;
    }

    createProfileMutation.mutate(formData);
  };

  const renderStep = () => {
    switch (currentStep) {
      case 1:
        return (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center text-[#2C5530]">
                <Scissors className="w-5 h-5 mr-2" />
                Basic Information
              </CardTitle>
              <CardDescription>
                Tell us about yourself and your editing experience
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="bio">Bio *</Label>
                <Textarea
                  id="bio"
                  placeholder="Tell us about your editing style and experience..."
                  value={formData.bio}
                  onChange={(e) => updateFormData({ bio: e.target.value })}
                  className="min-h-[100px]"
                  required
                />
              </div>
              <div>
                <Label htmlFor="location">Location *</Label>
                <Input
                  id="location"
                  placeholder="City, Country"
                  value={formData.location}
                  onChange={(e) => updateFormData({ location: e.target.value })}
                  required
                />
              </div>
              <div>
                <Label htmlFor="experienceLevel">Experience Level *</Label>
                <Select 
                  value={formData.experienceLevel} 
                  onValueChange={(value) => updateFormData({ experienceLevel: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select your experience level" />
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
              <div>
                <Label htmlFor="website">Website (Optional)</Label>
                <Input
                  id="website"
                  placeholder="https://yourportfolio.com"
                  value={formData.website || ''}
                  onChange={(e) => updateFormData({ website: e.target.value })}
                />
              </div>
            </CardContent>
          </Card>
        );

      case 2:
        return (
          <Card>
            <CardHeader>
              <CardTitle className="text-[#2C5530]">Editing Specialties</CardTitle>
              <CardDescription>
                Select the types of content you specialize in editing
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {SPECIALTIES.map((specialty) => (
                  <div key={specialty} className="flex items-center space-x-2">
                    <Checkbox
                      id={specialty}
                      checked={formData.specialties.includes(specialty)}
                      onCheckedChange={() => handleSpecialtyToggle(specialty)}
                    />
                    <Label htmlFor={specialty} className="text-sm">
                      {specialty.replace('-', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                    </Label>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        );

      case 3:
        return (
          <Card>
            <CardHeader>
              <CardTitle className="text-[#2C5530]">Software Proficiency</CardTitle>
              <CardDescription>
                Rate your proficiency level with editing software (1-5 scale)
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {SOFTWARE_OPTIONS.map((software) => (
                <div key={software} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label>{software}</Label>
                    <Badge variant="outline">
                      {formData.softwareProficiency[software] || 'Not rated'}
                    </Badge>
                  </div>
                  <div className="flex space-x-2">
                    {[1, 2, 3, 4, 5].map((rating) => (
                      <Button
                        key={rating}
                        variant={formData.softwareProficiency[software] === rating ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => handleSoftwareRating(software, rating)}
                        className="w-8 h-8 p-0"
                      >
                        {rating}
                      </Button>
                    ))}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        );

      case 4:
        return (
          <Card>
            <CardHeader>
              <CardTitle className="text-[#2C5530]">Work Details</CardTitle>
              <CardDescription>
                Final details about your work preferences and rates
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="availableForWork"
                  checked={formData.availableForWork}
                  onCheckedChange={(checked) => updateFormData({ availableForWork: Boolean(checked) })}
                />
                <Label htmlFor="availableForWork">Available for new projects</Label>
              </div>
              <div>
                <Label htmlFor="dayRate">Day Rate (USD, Optional)</Label>
                <Input
                  id="dayRate"
                  type="number"
                  placeholder="e.g. 500"
                  value={formData.dayRate || ''}
                  onChange={(e) => updateFormData({ dayRate: Number(e.target.value) || undefined })}
                />
              </div>
              <div>
                <Label htmlFor="equipment">Equipment & Setup (Optional)</Label>
                <Textarea
                  id="equipment"
                  placeholder="Describe your editing setup, monitors, hardware, etc..."
                  value={formData.equipment || ''}
                  onChange={(e) => updateFormData({ equipment: e.target.value })}
                />
              </div>
            </CardContent>
          </Card>
        );

      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#E8F4F8] to-[#D1E7DD]">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-2xl mx-auto">
          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center mb-8"
          >
            <div className="flex items-center justify-center mb-4">
              <Scissors className="h-12 w-12 text-[#6A8D8D]" />
            </div>
            <h1 className="text-3xl font-bold text-[#2C5530] mb-2">
              Welcome to Distinkt Editor Network
            </h1>
            <p className="text-[#6A8D8D] text-lg">
              Let's set up your professional editing profile
            </p>
          </motion.div>

          {/* Progress */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="mb-8"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-[#6A8D8D]">
                Step {currentStep} of {totalSteps}
              </span>
              <span className="text-sm font-medium text-[#6A8D8D]">
                {Math.round(progress)}% Complete
              </span>
            </div>
            <Progress value={progress} className="h-2" />
          </motion.div>

          {/* Form Step */}
          <motion.div
            key={currentStep}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.3 }}
            className="mb-8"
          >
            {renderStep()}
          </motion.div>

          {/* Navigation */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
            className="flex items-center justify-between"
          >
            <Button
              variant="outline"
              onClick={handlePrev}
              disabled={currentStep === 1}
              className="flex items-center"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Previous
            </Button>

            {currentStep === totalSteps ? (
              <Button
                onClick={handleSubmit}
                disabled={createProfileMutation.isPending}
                className="bg-[#6A8D8D] hover:bg-[#5A7D7D] flex items-center"
              >
                {createProfileMutation.isPending ? (
                  'Creating Profile...'
                ) : (
                  <>
                    <Check className="w-4 h-4 mr-2" />
                    Complete Setup
                  </>
                )}
              </Button>
            ) : (
              <Button
                onClick={handleNext}
                className="bg-[#6A8D8D] hover:bg-[#5A7D7D] flex items-center"
              >
                Next
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            )}
          </motion.div>
        </div>
      </div>
    </div>
  );
};

export default EditorOnboarding;