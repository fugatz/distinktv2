import React, { useEffect } from 'react';
import { useLocation } from 'wouter';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { CheckCircle, FileText, Users, Briefcase } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';

interface User {
  id: number;
  email: string;
  role: 'director' | 'creator' | 'photographer' | 'editor' | 'client';
}

export default function AgreementComplete() {
  const [, navigate] = useLocation();

  // Get current user to determine redirect destination
  const { data: user } = useQuery<User>({
    queryKey: ['/api/me'],
  });

  const handleGoToDashboard = () => {
    if (!user) {
      navigate('/login');
      return;
    }

    // Route to appropriate dashboard based on user role
    switch (user.role) {
      case 'director':
        navigate('/director/dashboard');
        break;
      case 'creator':
        navigate('/creator/dashboard');
        break;
      case 'photographer':
        navigate('/photographer/dashboard');
        break;
      case 'editor':
        navigate('/editor/dashboard');
        break;
      case 'client':
        navigate('/client/dashboard');
        break;
      default:
        navigate('/dashboard');
    }
  };

  // Auto-redirect after 10 seconds if user doesn't click
  useEffect(() => {
    const timer = setTimeout(() => {
      handleGoToDashboard();
    }, 10000);

    return () => clearTimeout(timer);
  }, [user]);

  const getTalentTypeDisplay = () => {
    if (!user) return 'Talent';
    
    switch (user.role) {
      case 'director':
        return 'Director';
      case 'creator':
        return 'Creator';
      case 'photographer':
        return 'Photographer';
      case 'editor':
        return 'Editor';
      case 'client':
        return 'Client';
      default:
        return 'Talent';
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="max-w-4xl mx-auto px-4 space-y-8">
        {/* Success Header */}
        <Card className="text-center">
          <CardContent className="pt-8 pb-6">
            <div className="flex justify-center mb-4">
              <div className="bg-green-100 p-3 rounded-full">
                <CheckCircle className="h-8 w-8 text-green-600" />
              </div>
            </div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              Agreement Signed Successfully!
            </h1>
            <p className="text-lg text-gray-600">
              Welcome to Distinkt.co! Your {getTalentTypeDisplay().toLowerCase()} agreement has been completed and your account is now active.
            </p>
          </CardContent>
        </Card>

        {/* Next Steps */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Briefcase className="h-5 w-5" />
              What's Next?
            </CardTitle>
            <CardDescription>
              Here's what you can do now that your agreement is complete:
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid md:grid-cols-3 gap-4">
              <div className="bg-blue-50 p-4 rounded-lg">
                <FileText className="h-6 w-6 text-blue-600 mb-2" />
                <h3 className="font-medium text-gray-900 mb-1">Complete Your Profile</h3>
                <p className="text-sm text-gray-600">
                  Add your portfolio, skills, and experience to get matched with projects.
                </p>
              </div>
              
              <div className="bg-purple-50 p-4 rounded-lg">
                <Users className="h-6 w-6 text-purple-600 mb-2" />
                <h3 className="font-medium text-gray-900 mb-1">Browse Opportunities</h3>
                <p className="text-sm text-gray-600">
                  Explore available projects and submit your interest for collaboration.
                </p>
              </div>
              
              <div className="bg-green-50 p-4 rounded-lg">
                <CheckCircle className="h-6 w-6 text-green-600 mb-2" />
                <h3 className="font-medium text-gray-900 mb-1">Get Matched</h3>
                <p className="text-sm text-gray-600">
                  Our AI will match you with projects that fit your skills and interests.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Agreement Details */}
        <Card>
          <CardHeader>
            <CardTitle>Agreement Details</CardTitle>
            <CardDescription>
              Your signed agreement includes the following terms:
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="bg-gray-50 p-4 rounded-lg space-y-3">
              <div className="flex justify-between items-center">
                <span className="font-medium">Agreement Type:</span>
                <span className="text-gray-600">{getTalentTypeDisplay()} Agreement</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="font-medium">Signed Date:</span>
                <span className="text-gray-600">{new Date().toLocaleDateString()}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="font-medium">Status:</span>
                <span className="text-green-600 font-medium">Active</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="font-medium">Commission Structure:</span>
                <span className="text-gray-600">Platform standard rates apply</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Call to Action */}
        <div className="text-center">
          <Button 
            onClick={handleGoToDashboard}
            size="lg"
            className="px-8 py-3"
          >
            Go to Dashboard
          </Button>
          <p className="text-sm text-gray-500 mt-3">
            Start building your profile and discover exciting project opportunities
          </p>
          <p className="text-xs text-gray-400 mt-2">
            Redirecting automatically in 10 seconds...
          </p>
        </div>
      </div>
    </div>
  );
}