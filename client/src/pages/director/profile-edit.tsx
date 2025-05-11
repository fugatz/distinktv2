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
import { DirectorProfile } from '@shared/schema';
import { Loader2, Settings, Calendar, FileText, Award, User, Music, Globe } from 'lucide-react';
import ProfileWizard from '@/components/director/profile-wizard';
import { useAuth } from '@/lib/auth';
import SpotifyForm from '@/components/questionnaire/spotify-form';

export default function DirectorProfileEdit() {
  const { id } = useParams();
  const { user } = useAuth();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState('profile');

  // Fetch the director profile by ID
  const { data: directorData, isLoading, isError, refetch: refetchDirector } = useQuery<any>({
    queryKey: [`/api/directors/${id}`],
    enabled: !!id,
  });
  
  // Extract the director profile and user name from the response
  const director = directorData?.director || directorData;
  const userName = directorData?.name || user?.name || '';

  // Determining if the current user can edit this profile
  const isOwnProfile = user && director && user.id === director.userId;
  const isAdmin = user && user.role === 'admin';
  const canEdit = isOwnProfile || isAdmin;

  if (isLoading) {
    return (
      <DirectorLayout title="Edit Profile">
        <div className="flex items-center justify-center h-full min-h-[400px]">
          <Loader2 className="h-10 w-10 animate-spin text-muted-foreground" />
        </div>
      </DirectorLayout>
    );
  }

  if (isError || !director) {
    return (
      <DirectorLayout title="Edit Profile">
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
      <DirectorLayout title="Edit Profile">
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
    <DirectorLayout title={`Edit Profile${userName ? ` - ${userName}` : ''}`}>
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

            {/* Conditional content for each tab */}
            <div className="mt-4">
              <TabsContent value="profile" className="mt-6">
                <div className="space-y-4">
                  <h3 className="text-lg font-medium">Personal Information</h3>
                  <p className="text-muted-foreground">
                    Basic information that will be visible to everyone. This is what clients will first see about you.
                  </p>
                  
                  {director && (
                    <div className="grid gap-4 py-4">
                      {/* We'll implement proper form editing in the future */}
                      <div>
                        <span className="font-medium">Bio:</span> {director.bio || 'Not set'}
                      </div>
                      <div>
                        <span className="font-medium">Location:</span> {director.location || 'Not set'}
                      </div>
                      <div>
                        <span className="font-medium">Experience Level:</span> {director.experienceLevel || 'Not set'}
                      </div>
                      <div>
                        <span className="font-medium">Website:</span> {director.website || 'Not set'}
                      </div>
                    </div>
                  )}
                  
                  <Button className="mt-4" onClick={() => toast({ title: "Edit functionality coming soon" })}>
                    Edit Profile Information
                  </Button>
                </div>
              </TabsContent>
              
              <TabsContent value="portfolio" className="mt-6">
                <div className="space-y-4">
                  <h3 className="text-lg font-medium">Portfolio Management</h3>
                  <p className="text-muted-foreground">
                    Showcase your best work. Add images, videos, and descriptions of your projects.
                  </p>
                  
                  {director && director.portfolioUrls && director.portfolioUrls.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {director.portfolioUrls.map((url: string, index: number) => (
                        <div key={index} className="relative rounded-lg overflow-hidden h-40 bg-muted">
                          {/* Portfolio item placeholder */}
                          <div className="absolute inset-0 flex items-center justify-center">
                            <p className="text-center px-4">Portfolio item {index + 1}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p>No portfolio items added yet.</p>
                  )}
                  
                  <Button className="mt-4" onClick={() => toast({ title: "Add portfolio functionality coming soon" })}>
                    Add Portfolio Item
                  </Button>
                </div>
              </TabsContent>
              
              <TabsContent value="reel" className="mt-6">
                <div className="space-y-4">
                  <h3 className="text-lg font-medium">Reels</h3>
                  <p className="text-muted-foreground">
                    Set your main Hero reel that will be featured prominently on your profile.
                  </p>
                  
                  {director && director.reelUrl ? (
                    <div className="aspect-video bg-muted rounded-lg flex items-center justify-center">
                      <p>Your reel: {director.reelUrl}</p>
                    </div>
                  ) : (
                    <p>No reel added yet.</p>
                  )}
                  
                  <Button className="mt-4" onClick={() => toast({ title: "Edit reel functionality coming soon" })}>
                    Update Demo Reel
                  </Button>
                </div>
              </TabsContent>
              
              <TabsContent value="availability" className="mt-6">
                <div className="space-y-4">
                  <h3 className="text-lg font-medium">Availability Calendar</h3>
                  <p className="text-muted-foreground">
                    Mark dates you're unavailable to ensure you won't be matched with projects during those times.
                  </p>
                  
                  <div className="p-6 border rounded-lg">
                    <p className="text-center">Calendar integration coming soon</p>
                  </div>
                  
                  <Button className="mt-4" onClick={() => toast({ title: "Calendar functionality coming soon" })}>
                    Manage Availability
                  </Button>
                </div>
              </TabsContent>
              
              <TabsContent value="rates" className="mt-6">
                <div className="space-y-4">
                  <h3 className="text-lg font-medium">Rates & Compensation</h3>
                  <p className="text-muted-foreground">
                    This information is private and only visible to admins and yourself. It helps us match you with appropriate projects.
                  </p>
                  
                  {director && (
                    <div className="p-6 border rounded-lg">
                      <p><span className="font-medium">Day Rate:</span> {director.dayRate ? `$${director.dayRate}` : 'Not set'}</p>
                    </div>
                  )}
                  
                  <Button className="mt-4" onClick={() => toast({ title: "Edit rates functionality coming soon" })}>
                    Update Rate Information
                  </Button>
                </div>
              </TabsContent>
              
              <TabsContent value="citizenship" className="mt-6">
                <div className="space-y-4">
                  <h3 className="text-lg font-medium">Citizenship & Work Authorization</h3>
                  <p className="text-muted-foreground">
                    This information helps us match you with projects in locations where you're legally authorized to work.
                  </p>
                  
                  {director && (
                    <div className="space-y-4 p-6 border rounded-lg">
                      <p><span className="font-medium">Nationality:</span> {director.nationality || 'Not set'}</p>
                      <p><span className="font-medium">Territories:</span> {director.territories || 'Not set'}</p>
                      <p><span className="font-medium">Work Restrictions:</span> {director.workRestrictions || 'None specified'}</p>
                      
                      {director.visaDetails && director.visaDetails.length > 0 ? (
                        <div>
                          <p className="font-medium">Visa Information:</p>
                          <ul className="list-disc pl-5">
                            {director.visaDetails.map((visa: {country: string, type: string, expiration: string}, index: number) => (
                              <li key={index}>
                                {visa.country}: {visa.type} (expires: {visa.expiration})
                              </li>
                            ))}
                          </ul>
                        </div>
                      ) : (
                        <p>No visa information added.</p>
                      )}
                    </div>
                  )}
                  
                  <Button className="mt-4" onClick={() => toast({ title: "Edit citizenship functionality coming soon" })}>
                    Update Citizenship Information
                  </Button>
                </div>
              </TabsContent>
              
              <TabsContent value="music" className="mt-6">
                <div className="space-y-4">
                  <h3 className="text-lg font-medium">Music Preferences</h3>
                  <p className="text-muted-foreground">
                    Connect your Spotify account to enhance our matching algorithm with your music taste.
                  </p>
                  
                  {director && (
                    <div className="mt-4">
                      {director.spotifyUsername && (
                        <div className="p-6 border rounded-lg mb-4">
                          <p><span className="font-medium">Spotify Username:</span> {director.spotifyUsername}</p>
                          <p><span className="font-medium">Allow Playlist Analysis:</span> {director.allowPlaylistAnalysis ? 'Yes' : 'No'}</p>
                        </div>
                      )}
                      
                      <div className="border rounded-lg p-6">
                        <Card>
                          <CardContent className="pt-6">
                            <SpotifyForm 
                              directorId={director.id}
                              initialData={{
                                spotifyUsername: director.spotifyUsername || "",
                                allowPlaylistAnalysis: director.allowPlaylistAnalysis || false
                              }}
                              onComplete={() => {
                                refetchDirector();
                                toast({
                                  title: "Music preferences updated",
                                  description: "Your Spotify connection has been saved successfully.",
                                  variant: "default",
                                });
                              }}
                            />
                          </CardContent>
                        </Card>
                      </div>
                    </div>
                  )}
                </div>
              </TabsContent>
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