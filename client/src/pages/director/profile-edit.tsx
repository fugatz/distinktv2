import React, { useState, useEffect } from 'react';
import { useParams } from 'wouter';
import DirectorLayout from '@/components/director/layout';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import { API_ROUTES } from '@/lib/constants';
import { queryClient } from '@/lib/queryClient';
import { Loader2, Settings, Calendar, FileText, Award, User, Music, Globe } from 'lucide-react';
import ProfileWizard from '@/components/director/profile-wizard';
import { useAuth } from '@/lib/auth';

export default function DirectorProfileEdit() {
  const { id } = useParams();
  const { user } = useAuth();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState('profile');

  // Fetch the director profile by ID
  const { data: director, isLoading, isError } = useQuery({
    queryKey: [`/api/directors/${id}`],
    enabled: !!id,
  });

  // Determining if the current user can edit this profile
  const isOwnProfile = user && director && user.id === director.userId;
  const isAdmin = user && user.role === 'admin';
  const canEdit = isOwnProfile || isAdmin;

  if (isLoading) {
    return (
      <DirectorLayout title="My Profile">
        <div className="flex items-center justify-center h-full min-h-[400px]">
          <Loader2 className="h-10 w-10 animate-spin text-muted-foreground" />
        </div>
      </DirectorLayout>
    );
  }

  if (isError || !director) {
    return (
      <DirectorLayout title="My Profile">
        <Card>
          <CardHeader>
            <CardTitle>Error</CardTitle>
            <CardDescription>
              There was an error loading your profile. Please try again later.
            </CardDescription>
          </CardHeader>
        </Card>
      </DirectorLayout>
    );
  }

  if (!canEdit) {
    return (
      <DirectorLayout title="My Profile">
        <Card>
          <CardHeader>
            <CardTitle>Unauthorized</CardTitle>
            <CardDescription>
              You do not have permission to edit this profile.
            </CardDescription>
          </CardHeader>
        </Card>
      </DirectorLayout>
    );
  }

  return (
    <DirectorLayout title="My Profile">
      <Card className="mb-8">
        <CardHeader>
          <CardTitle>Edit Your Profile</CardTitle>
          <CardDescription>
            Update your personal and professional information. This information will be used to match you with projects and clients.
            Some information is private and only visible to you and admins, while other information will be visible on your public portfolio.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid grid-cols-4 md:grid-cols-7">
              <TabsTrigger value="profile">
                <User className="h-4 w-4 mr-2" />
                <span className="hidden md:inline">Basic Info</span>
              </TabsTrigger>
              <TabsTrigger value="citizenship">
                <Globe className="h-4 w-4 mr-2" />
                <span className="hidden md:inline">Citizenship</span>
              </TabsTrigger>
              <TabsTrigger value="portfolio">
                <FileText className="h-4 w-4 mr-2" />
                <span className="hidden md:inline">Portfolio</span>
              </TabsTrigger>
              <TabsTrigger value="availability">
                <Calendar className="h-4 w-4 mr-2" />
                <span className="hidden md:inline">Availability</span>
              </TabsTrigger>
              <TabsTrigger value="tags">
                <Settings className="h-4 w-4 mr-2" />
                <span className="hidden md:inline">Tags</span>
              </TabsTrigger>
              <TabsTrigger value="awards">
                <Award className="h-4 w-4 mr-2" />
                <span className="hidden md:inline">Awards</span>
              </TabsTrigger>
              <TabsTrigger value="music">
                <Music className="h-4 w-4 mr-2" />
                <span className="hidden md:inline">Music</span>
              </TabsTrigger>
            </TabsList>

            {/* We would normally use the ProfileWizard component, but we need to implement it properly */}
            <div className="mt-4">
              <p>The profile wizard integration is in progress. Please check back later.</p>
              {/* Once the ProfileWizard component is updated to accept these props:
              <ProfileWizard 
                directorId={parseInt(id || '0')} 
                initialStep={activeTab}
                onStepChange={(step: string) => setActiveTab(step)}
              />
              */}
            </div>
          </Tabs>
        </CardContent>
      </Card>
      
      {/* Privacy settings section */}
      <Card>
        <CardHeader>
          <CardTitle>Visibility Settings</CardTitle>
          <CardDescription>
            Control what information is visible on your public portfolio
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p>
            Note: By default, sensitive information like your rates, availability, and contact details 
            are private and only visible to you and admins. Clients will only see this information
            if you are matched with them on a project.
          </p>
        </CardContent>
      </Card>
    </DirectorLayout>
  );
}