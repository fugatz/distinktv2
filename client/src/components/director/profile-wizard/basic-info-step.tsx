import React from 'react';
import { WizardStepProps } from './wizard-layout';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';

export const BasicInfoStep: React.FC<WizardStepProps> = ({ 
  profile, 
  updateProfile 
}) => {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Label htmlFor="name">Full Name</Label>
        <Input
          id="name"
          placeholder="Enter your full name"
          value={profile.name || ''}
          onChange={(e) => updateProfile({ name: e.target.value })}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="location">Location</Label>
        <Input
          id="location"
          placeholder="e.g. Los Angeles, CA"
          value={profile.location || ''}
          onChange={(e) => updateProfile({ location: e.target.value })}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="website">Website (Optional)</Label>
        <Input
          id="website"
          placeholder="https://yourwebsite.com"
          value={profile.website || ''}
          onChange={(e) => updateProfile({ website: e.target.value })}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="bio">Short Bio (150-200 words)</Label>
        <Textarea
          id="bio"
          placeholder="Tell us about yourself and your work..."
          rows={5}
          value={profile.bio || ''}
          onChange={(e) => updateProfile({ bio: e.target.value })}
        />
        <p className="text-sm text-muted-foreground">
          This will appear at the top of your profile. Keep it concise and impactful.
        </p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="profileImage">Profile Image URL</Label>
        <Input
          id="profileImage"
          placeholder="URL to your profile image"
          value={profile.profileImageUrl || ''}
          onChange={(e) => updateProfile({ profileImageUrl: e.target.value })}
        />
        <p className="text-sm text-muted-foreground">
          This should be a professional headshot or portrait.
        </p>
      </div>
    </div>
  );
};