import React from 'react';
import ProfileWizardComponent from '@/components/director/profile-wizard';
import DirectorLayout from '@/components/director/layout';

export default function ProfileWizardPage() {
  return (
    <DirectorLayout>
      <ProfileWizardComponent />
    </DirectorLayout>
  );
}