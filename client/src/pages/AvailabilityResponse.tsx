import React from 'react';
import { useParams } from 'wouter';
import AvailabilityResponseForm from '../components/AvailabilityResponseForm';

const AvailabilityResponse: React.FC = () => {
  const { token } = useParams<{ token: string }>();

  if (!token) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Invalid Link</h2>
          <p className="text-gray-600">The availability response link is invalid or has expired.</p>
        </div>
      </div>
    );
  }

  return <AvailabilityResponseForm token={token} />;
};

export default AvailabilityResponse;