import React from "react";
import { useParams } from "wouter";
import { useQuery } from "@tanstack/react-query";
import AdminLayout from "@/components/admin/layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ArrowLeft, Edit, MapPin, Globe, Briefcase, Calendar, Music, Star } from "lucide-react";
import { Link } from "wouter";
import TagManagement from "@/components/admin/tag-management";

interface DirectorProfile {
  id: number;
  userId: number;
  bio: string;
  location: string;
  website: string;
  availableForWork: boolean;
  experienceLevel: string;
  portfolioUrls: string[];
  photoUrl: string;
  userName: string;
  userEmail: string;
  portfolioCount: number;
  tags: string[];
  spotifyPlaylistId?: string;
  spotifyConnected: boolean;
  createdAt: string;
  updatedAt: string;
}

export default function AdminDirectorView() {
  const { id } = useParams<{ id: string }>();
  
  const { data: director, isLoading } = useQuery<DirectorProfile>({
    queryKey: [`/api/users/${id}/director-profile`],
    enabled: !!id,
  });

  // Fetch portfolio items for the portfolio tab - using the exact working pattern
  const { data: portfolioItems = [], isLoading: portfolioLoading, error: portfolioError } = useQuery<any[]>({
    queryKey: [`/api/directors/${director?.id}/portfolio`],
    enabled: !!director?.id,
  });

  // Debug logging
  console.log('🔍 PORTFOLIO DEBUG:', {
    directorId: director?.id,
    portfolioItems,
    portfolioLoading,
    portfolioError,
    portfolioItemsCount: portfolioItems?.length
  });

  // Add React effect to debug when Portfolio tab renders
  React.useEffect(() => {
    console.log('🔧 ADMIN DIRECTOR VIEW MOUNTED:', {
      director: director?.userName,
      directorId: director?.id,
      portfolioItems: portfolioItems?.length || 0
    });
  }, [director, portfolioItems]);

  if (isLoading) {
    return (
      <AdminLayout>
        <div className="space-y-6">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-200 rounded w-1/4 mb-4"></div>
            <div className="h-4 bg-gray-200 rounded w-1/2"></div>
          </div>
        </div>
      </AdminLayout>
    );
  }

  if (!director) {
    return (
      <AdminLayout>
        <div className="space-y-6">
          <div className="flex items-center space-x-4">
            <Link href="/admin/directors">
              <Button variant="outline" size="sm">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Directors
              </Button>
            </Link>
            <h1 className="text-3xl font-bold text-gray-900">Director Not Found</h1>
          </div>
          <Card>
            <CardContent className="pt-6">
              <p className="text-gray-600">The director profile could not be found.</p>
            </CardContent>
          </Card>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <Link href="/admin/directors">
              <Button variant="outline" size="sm">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Directors
              </Button>
            </Link>
            <div>
              <h1 className="text-3xl font-bold text-gray-900">{director.userName}</h1>
              <p className="text-gray-600">Director Profile Details</p>
            </div>
          </div>
          <Link href={`/admin/directors/${id}/edit`}>
            <Button>
              <Edit className="w-4 h-4 mr-2" />
              Edit Profile
            </Button>
          </Link>
        </div>

        {/* Profile Overview */}
        <Card>
          <CardHeader>
            <CardTitle>Profile Overview</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-start space-x-6">
              <Avatar className="h-24 w-24">
                <AvatarImage src={director.photoUrl} alt={director.userName} />
                <AvatarFallback className="text-lg">
                  {director.userName?.split(' ').map(n => n[0]).join('')}
                </AvatarFallback>
              </Avatar>
              
              <div className="flex-1 space-y-4">
                <div>
                  <h2 className="text-xl font-semibold">{director.userName}</h2>
                  <p className="text-gray-600">{director.userEmail}</p>
                </div>
                
                <div className="flex flex-wrap gap-2">
                  <Badge 
                    variant={director.availableForWork ? "default" : "secondary"}
                    className={director.availableForWork ? "bg-green-100 text-green-800" : ""}
                  >
                    {director.availableForWork ? "Available" : "Busy"}
                  </Badge>
                  {director.spotifyConnected && (
                    <Badge variant="outline">
                      <Music className="h-3 w-3 mr-1" />
                      Spotify Connected
                    </Badge>
                  )}
                </div>
                
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div className="flex items-center">
                    <MapPin className="h-4 w-4 mr-2 text-gray-400" />
                    <span>{director.location || "Location not specified"}</span>
                  </div>
                  <div className="flex items-center">
                    <Briefcase className="h-4 w-4 mr-2 text-gray-400" />
                    <span>{director.experienceLevel || "Experience not specified"}</span>
                  </div>
                  <div className="flex items-center">
                    <Star className="h-4 w-4 mr-2 text-gray-400" />
                    <span>{director.portfolioCount || 0} portfolio items</span>
                  </div>
                  {director.website && (
                    <div className="flex items-center">
                      <Globe className="h-4 w-4 mr-2 text-gray-400" />
                      <a 
                        href={director.website} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="text-blue-600 hover:underline"
                      >
                        Website
                      </a>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Tabs defaultValue="details" className="space-y-6">
          <TabsList>
            <TabsTrigger value="details">Details</TabsTrigger>
            <TabsTrigger value="tags">Tags</TabsTrigger>
            <TabsTrigger value="portfolio">Portfolio</TabsTrigger>
          </TabsList>

          <TabsContent value="details" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Biography</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-700 whitespace-pre-wrap">
                  {director.bio || "No biography provided."}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Account Information</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-gray-500">User ID</label>
                    <p className="text-gray-900">{director.userId}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-500">Profile ID</label>
                    <p className="text-gray-900">{director.id}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-500">Created</label>
                    <p className="text-gray-900">
                      {new Date(director.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-500">Last Updated</label>
                    <p className="text-gray-900">
                      {new Date(director.updatedAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="tags" className="space-y-6">
            <TagManagement directorId={director.id} />
          </TabsContent>

          <TabsContent value="portfolio" className="space-y-6">
            {/* 🔧 DEBUG: Portfolio Items Section - THIS SHOULD BE VISIBLE */}
            <div className="bg-yellow-100 p-4 border border-yellow-300 rounded">
              <p className="text-yellow-800 font-bold">🔧 DEBUG: Portfolio tab is working! Changes are being applied.</p>
            </div>
            
            {/* Portfolio Items Section */}
            <Card>
              <CardHeader>
                <CardTitle>Portfolio Items</CardTitle>
                <CardDescription>
                  Work samples and projects uploaded by the director
                </CardDescription>
              </CardHeader>
              <CardContent>
                {portfolioLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
                  </div>
                ) : portfolioItems && portfolioItems.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {portfolioItems.map((item, index) => (
                      <div key={item.id || index} className="border rounded-lg p-4 space-y-2">
                        <div className="flex items-start justify-between">
                          <h3 className="font-medium text-sm">{item.title || 'Untitled'}</h3>
                          {item.featured && (
                            <Star className="h-4 w-4 text-yellow-500 fill-current" />
                          )}
                        </div>
                        {item.category && (
                          <p className="text-xs text-gray-600 capitalize">{item.category}</p>
                        )}
                        {item.clientName && (
                          <p className="text-xs text-gray-500">Client: {item.clientName}</p>
                        )}
                        {item.year && (
                          <p className="text-xs text-gray-500">{item.year}</p>
                        )}
                        <div className="flex items-center space-x-2 text-xs">
                          {item.isPublic ? (
                            <Badge variant="default" className="bg-green-100 text-green-800">Public</Badge>
                          ) : (
                            <Badge variant="secondary">Private</Badge>
                          )}
                          {item.imageUrl && (
                            <Badge variant="outline">Has Image</Badge>
                          )}
                          {item.videoUrl && (
                            <Badge variant="outline">Has Video</Badge>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-500">No portfolio items uploaded.</p>
                )}
              </CardContent>
            </Card>

            {/* Portfolio URLs Section */}
            <Card>
              <CardHeader>
                <CardTitle>Portfolio URLs</CardTitle>
                <CardDescription>
                  External portfolio links provided by the director
                </CardDescription>
              </CardHeader>
              <CardContent>
                {director.portfolioUrls && Array.isArray(director.portfolioUrls) && director.portfolioUrls.length > 0 ? (
                  <div className="space-y-2">
                    {director.portfolioUrls.map((url, index) => (
                      <div key={index} className="flex items-center space-x-2">
                        <Globe className="h-4 w-4 text-gray-400" />
                        <a 
                          href={url} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="text-blue-600 hover:underline"
                        >
                          {url}
                        </a>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-500">No portfolio URLs provided.</p>
                )}
              </CardContent>
            </Card>

            {director.spotifyPlaylistId && (
              <Card>
                <CardHeader>
                  <CardTitle>Spotify Playlist</CardTitle>
                  <CardDescription>
                    Connected Spotify playlist for creative inspiration
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center space-x-2">
                    <Music className="h-4 w-4 text-green-600" />
                    <span className="text-gray-700">Playlist ID: {director.spotifyPlaylistId}</span>
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </AdminLayout>
  );
}