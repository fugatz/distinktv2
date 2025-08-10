import React from 'react';
import { Button } from '@/components/ui/button';

const SimpleCreateProject: React.FC = () => {
  return (
    <div className="p-8">
      <h1>Simple Create Project</h1>
      <p>This is a minimal test page to verify the route works.</p>
      <Button onClick={() => console.log('Button clicked')}>
        Test Button
      </Button>
    </div>
  );
};

export default SimpleCreateProject;