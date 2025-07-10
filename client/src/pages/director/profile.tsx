import { useQuery } from "@tanstack/react-query";
import { useParams, useLocation } from "wouter";
import DirectorLayout from "@/components/director/layout";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getInitials } from "@/lib/utils";
import { API_ROUTES, ROUTES } from "@/lib/constants";
import { Play, Mail, Link as LinkIcon, MapPin, Award, Music, Edit, Pencil, FileVideo, Eye } from "lucide-react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { useState, useEffect } from "react";
import { DirectorAgreementBanner } from "@/components/director/director-agreement-banner";
import { useAuth } from "@/hooks/useAuth";
import { User } from "@shared/schema";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { SpotifyPreview } from "@/components/music-matching/spotify-preview";

// Helper function to transform video URLs for embedding
function transformVideoUrl(url: string): string {
  if (!url) return '';
  
  // Handle Vimeo URLs
  if (url.includes('vimeo.com')) {
    // Extract video ID from various Vimeo URL formats
    const vimeoMatch = url.match(/vimeo\.com\/(?:.*\/)?(\d+)/);
    if (vimeoMatch) {
      const videoId = vimeoMatch[1];
      return `https://player.vimeo.com/video/${videoId}?autoplay=1&title=0&byline=0&portrait=0`;
    }
    // If already a player URL, just add autoplay
    if (url.includes('player.vimeo.com')) {
      return url.includes('?') ? `${url}&autoplay=1` : `${url}?autoplay=1`;
    }
  }
  
  // Handle YouTube URLs
  if (url.includes('youtube.com') || url.includes('youtu.be')) {
    let videoId = '';
    if (url.includes('youtu.be/')) {
      videoId = url.split('youtu.be/')[1].split('?')[0];
    } else if (url.includes('youtube.com/watch?v=')) {
      videoId = url.split('v=')[1].split('&')[0];
    }
    if (videoId) {
      return `https://www.youtube.com/embed/${videoId}?autoplay=1&rel=0`;
    }
  }
  
  // Return original URL if no transformation needed
  return url;
}

interface DirectorProfile {
  id: number;
  userId: number;
  name: string;
  bio: string;
  extendedBio: string | null;
  pressContent: string | null;
  contactInfo: string | null;
  location: string;
  website?: string;
  profileImageUrl?: string;
  availableForWork: boolean;
  experienceLevel: string;
  tags: { id: number; name: string; category: string; type: string }[];
  reelUrl?: string;
  reelThumbnailUrl?: string;
  instagramUrl?: string;
  phoneNumber?: string;
  portfolio: {
    id: number;
    title: string;
    description?: string;
    category: "features" | "commercials" | "music_videos" | "short_films" | "documentaries" | "press" | "other";
    thumbnailUrl: string;
    imageUrl?: string;
    videoUrl?: string;
    clientName?: string;
    year?: number;
    featured?: boolean;
    sortOrder?: number;
  }[];
  clients: string[];
  awards?: { name: string; year: number }[];
  agreementAccepted?: boolean;
  agreementAcceptedDate?: Date;
}

// Since we're having issues with feature flags, let's define a simple function to check if Spotify is enabled
function useFeatureFlag(flag: string): boolean {
  // Hard-code Spotify integration to be enabled
  if (flag === 'ENABLE_SPOTIFY_INTEGRATION') {
    return true;
  }
  return false;
}

// Helper function to format category names for display
function formatCategoryName(category: string): string {
  return category
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

export default function DirectorProfile() {
  const { id } = useParams<{ id: string }>();
  const { toast } = useToast();
  const { user } = useAuth();
  const [_location, setLocation] = useLocation();
  const [videoModalOpen, setVideoModalOpen] = useState(false);
  const [currentVideo, setCurrentVideo] = useState("");
  const [activePortfolioCategory, setActivePortfolioCategory] = useState<string | null>(null);
  const [isAdminPreview, setIsAdminPreview] = useState(false);
  const spotifyEnabled = useFeatureFlag('ENABLE_SPOTIFY_INTEGRATION');
  
  // Check if we're in admin preview mode
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setIsAdminPreview(params.get('admin_preview') === 'true');
  }, []);

  // Fetch director profile
  const { data: director, isLoading } = useQuery<DirectorProfile>({
    queryKey: [API_ROUTES.DIRECTOR(id)],
  });

  const handleContactClick = () => {
    toast({
      title: "Contact request sent",
      description: "The director will be notified of your interest.",
    });
  };

  const handleShortlistClick = () => {
    toast({
      title: "Director shortlisted",
      description: "The director has been added to your shortlist.",
    });
  };

  const openVideoModal = (videoUrl: string) => {
    setCurrentVideo(videoUrl);
    setVideoModalOpen(true);
  };

  if (isLoading) {
    return (
      <DirectorLayout>
        <div className="py-12 text-center">Loading director profile...</div>
      </DirectorLayout>
    );
  }

  if (!director) {
    return (
      <DirectorLayout>
        <div className="py-12 text-center">Director not found</div>
      </DirectorLayout>
    );
  }

  // Check if the current user is the owner of this director profile or an admin
  const isOwnProfile = user && user.id === director.userId;
  const isAdmin = user && user.role === 'admin';
  
  // For admin preview, we still want to show edit capabilities but display the UI as if it were a client view
  const showEditOptions = isOwnProfile || (isAdmin && !isAdminPreview);
  // For admin preview only - show client view but with edit capabilities
  const showAdminControls = isAdmin && isAdminPreview;
  
  // Organize portfolio items by category
  const portfolioByCategory = director.portfolio.reduce((acc, item) => {
    if (!acc[item.category]) {
      acc[item.category] = [];
    }
    acc[item.category].push(item);
    return acc;
  }, {} as Record<string, typeof director.portfolio>);
  
  return (
    <DirectorLayout>
      {/* Show admin preview banner */}
      {showAdminControls && (
        <Alert className="mb-4 bg-blue-50 border-blue-200">
          <AlertDescription className="flex items-center">
            <Eye className="h-4 w-4 mr-2" />
            <span>
              <strong>Admin Preview Mode</strong> - You are viewing this profile as a client would see it. 
              You still have admin editing capabilities.
            </span>
          </AlertDescription>
        </Alert>
      )}
      
      {/* Show the agreement banner only to the director viewing their own profile */}
      {isOwnProfile && user?.role === 'director' && (
        <DirectorAgreementBanner directorId={director.id} />
      )}
      
      <div className="bg-white shadow overflow-hidden sm:rounded-lg">
        <div className="px-4 py-5 sm:px-6 flex flex-col md:flex-row md:items-center">
          <div className="flex items-center space-x-4 flex-grow">
            <Avatar className="h-16 w-16">
              <AvatarImage src={director.profileImageUrl} alt={director.name} />
              <AvatarFallback>{getInitials(director.name)}</AvatarFallback>
            </Avatar>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">{director.name}</h1>
              <div className="flex items-center text-gray-500 mt-1">
                <MapPin className="h-4 w-4 mr-1" />
                <span>{director.location}</span>
              </div>
            </div>
          </div>
          <div className="mt-4 md:mt-0 flex space-x-3">
            {showEditOptions ? (
              <div className="flex space-x-2">
                <Button variant="outline" onClick={() => setLocation(ROUTES.DIRECTOR_PROFILE_EDIT)}>
                  <Edit className="h-4 w-4 mr-2" />
                  Edit Profile
                </Button>
                <Button 
                  variant="secondary" 
                  onClick={() => setLocation(`/directors/${director.id}/wizard`)}
                >
                  <Pencil className="h-4 w-4 mr-2" />
                  Wizard Editor
                </Button>
              </div>
            ) : (
              <>
                <Button variant="outline" onClick={handleContactClick}>
                  <Mail className="h-4 w-4 mr-2" />
                  Contact
                </Button>
                <Button onClick={handleShortlistClick}>
                  <Plus className="h-4 w-4 mr-2" />
                  Shortlist
                </Button>
                {/* Add an Edit button for admins in preview mode */}
                {showAdminControls && (
                  <>
                    <Button variant="outline" className="ml-2" onClick={() => setLocation(ROUTES.DIRECTOR_PROFILE_EDIT)}>
                      <Edit className="h-4 w-4 mr-2" />
                      Admin Edit
                    </Button>
                    <Button 
                      variant="secondary" 
                      className="ml-2"
                      onClick={() => setLocation(`/directors/${director.id}/wizard`)}
                    >
                      <Pencil className="h-4 w-4 mr-2" />
                      Wizard
                    </Button>
                  </>
                )}
              </>
            )}
          </div>
        </div>

        {director.reelUrl && (
          <div className="relative aspect-video bg-gray-100">
            {director.reelThumbnailUrl ? (
              <img
                src={director.reelThumbnailUrl}
                alt="Director reel thumbnail"
                className="w-full h-full object-cover"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-gray-200">
                <FileVideo className="h-20 w-20 text-gray-400" />
              </div>
            )}
            <div className="absolute inset-0 flex items-center justify-center">
              <button
                type="button"
                onClick={() => openVideoModal(director.reelUrl!)}
                className="bg-white bg-opacity-75 p-4 rounded-full hover:bg-opacity-100 transition-all duration-200"
              >
                <Play className="h-10 w-10 text-primary" />
              </button>
            </div>
          </div>
        )}

        <div className="px-4 py-5 sm:px-6">
          <div className="space-y-4">
            <p className="text-gray-700 whitespace-pre-line">{director.bio}</p>
            <div className="flex flex-wrap items-center gap-4">
              {/* Only show website to profile owner or admins */}
              {director.website && (isOwnProfile || isAdmin) && (
                <a
                  href={director.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center text-primary hover:text-primary/80"
                >
                  <LinkIcon className="h-4 w-4 mr-1" />
                  Website {!showAdminControls && "(Only visible to you)"}
                </a>
              )}
              {director.availableForWork && (
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                  Available for work
                </span>
              )}
              <span className="inline-flex items-center text-gray-500">
                <Award className="h-4 w-4 mr-1" />
                {director.experienceLevel}
              </span>
            </div>
          </div>
        </div>

        <Tabs defaultValue="portfolio" className="w-full">
          <div className="px-4 sm:px-6 border-b">
            <TabsList className="w-full justify-start">
              <TabsTrigger value="portfolio">Portfolio</TabsTrigger>
              <TabsTrigger value="about">About</TabsTrigger>
              <TabsTrigger value="clients">Clients</TabsTrigger>
              {director.awards && director.awards.length > 0 && (
                <TabsTrigger value="awards">Awards</TabsTrigger>
              )}
              {spotifyEnabled && (
                <TabsTrigger value="music">
                  <div className="flex items-center space-x-1">
                    <Music className="h-4 w-4" />
                    <span>Music</span>
                  </div>
                </TabsTrigger>
              )}
            </TabsList>
          </div>
          <TabsContent value="portfolio" className="p-4 sm:p-6">
            {/* Portfolio tab navigation */}
            <div className="mb-6 border-b">
              <div className="flex space-x-6 overflow-x-auto hide-scrollbar">
                <button 
                  className={`pb-2 px-1 text-sm font-medium ${!activePortfolioCategory ? 'border-b-2 border-primary text-primary' : 'text-muted-foreground hover:text-foreground'}`}
                  onClick={() => setActivePortfolioCategory(null)}
                >
                  All
                </button>
                {Object.keys(portfolioByCategory).map(category => 
                  portfolioByCategory[category].length > 0 && (
                    <button
                      key={category}
                      className={`pb-2 px-1 text-sm font-medium whitespace-nowrap ${activePortfolioCategory === category ? 'border-b-2 border-primary text-primary' : 'text-muted-foreground hover:text-foreground'}`}
                      onClick={() => setActivePortfolioCategory(category)}
                    >
                      {formatCategoryName(category)}
                    </button>
                  )
                )}
              </div>
            </div>
            
            {/* Portfolio grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {(activePortfolioCategory ? portfolioByCategory[activePortfolioCategory] : director.portfolio).map((item) => (
                <Card key={item.id} className="overflow-hidden">
                  <div className="relative aspect-video bg-gray-100">
                    {item.thumbnailUrl ? (
                      <img
                        src={item.thumbnailUrl}
                        alt={item.title}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                        }}
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-gray-200">
                        <FileVideo className="h-16 w-16 text-gray-400" />
                      </div>
                    )}
                    {item.videoUrl && (
                      <div className="absolute inset-0 flex items-center justify-center">
                        <button
                          type="button"
                          onClick={() => openVideoModal(item.videoUrl!)}
                          className="bg-white bg-opacity-75 p-3 rounded-full hover:bg-opacity-100 transition-all duration-200"
                        >
                          <Play className="h-6 w-6 text-primary" />
                        </button>
                      </div>
                    )}
                  </div>
                  <CardContent className="p-4">
                    <div className="flex justify-between items-start mb-2">
                      <h3 className="font-medium text-gray-900">{item.title}</h3>
                      <Badge variant="outline" className="text-xs">
                        {formatCategoryName(item.category)}
                      </Badge>
                    </div>
                    {item.clientName && (
                      <p className="text-sm text-gray-500 mt-1">
                        {item.clientName} {item.year && `• ${item.year}`}
                      </p>
                    )}
                    {item.description && (
                      <p className="text-sm text-gray-600 mt-2">{item.description}</p>
                    )}
                  </CardContent>
                </Card>
              ))}
              
              {activePortfolioCategory && portfolioByCategory[activePortfolioCategory].length === 0 && (
                <div className="col-span-full text-center py-8 text-gray-500">
                  No items in this category
                </div>
              )}
              
              {!activePortfolioCategory && director.portfolio.length === 0 && (
                <div className="col-span-full text-center py-8 text-gray-500">
                  No portfolio items available
                </div>
              )}
            </div>
          </TabsContent>
          
          <TabsContent value="about" className="p-4 sm:p-6">
            <div className="max-w-3xl mx-auto space-y-8">
              {director.extendedBio ? (
                <div className="prose prose-lg">
                  <h3 className="text-xl font-semibold mb-4">Extended Biography</h3>
                  <div className="whitespace-pre-line">{director.extendedBio}</div>
                </div>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  <p>No extended biography available.</p>
                  {isOwnProfile && (
                    <p className="mt-2 text-sm">
                      You can add an extended biography in your profile settings or the profile wizard.
                    </p>
                  )}
                </div>
              )}

              {director.pressContent && (
                <div className="prose prose-lg mt-8 pt-8 border-t">
                  <h3 className="text-xl font-semibold mb-4">Press & Media</h3>
                  <div className="whitespace-pre-line">{director.pressContent}</div>
                </div>
              )}
            </div>
          </TabsContent>
          
          <TabsContent value="clients" className="p-4 sm:p-6">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {director.clients && director.clients.length > 0 ? (
                director.clients.map((client, index) => (
                  <div key={index} className="bg-gray-50 rounded-md p-4 text-center">
                    <span className="font-medium text-gray-800">{client}</span>
                  </div>
                ))
              ) : (
                <div className="col-span-full text-center py-8 text-gray-500">
                  No client information available
                </div>
              )}
            </div>
          </TabsContent>
          {director.awards && (
            <TabsContent value="awards" className="p-4 sm:p-6">
              <div className="space-y-4">
                {director.awards.map((award, index) => (
                  <div key={index} className="flex items-center">
                    <Award className="h-5 w-5 text-amber-500 mr-2" />
                    <div>
                      <span className="font-medium text-gray-900">{award.name}</span>
                      <span className="ml-2 text-gray-500">{award.year}</span>
                    </div>
                  </div>
                ))}
              </div>
            </TabsContent>
          )}
          
          {/* Music tab with Spotify integration */}
          {spotifyEnabled && (
            <TabsContent value="music" className="p-4 sm:p-6">
              <SpotifyPreview directorId={director.id} />
            </TabsContent>
          )}
        </Tabs>
      </div>

      <Dialog open={videoModalOpen} onOpenChange={setVideoModalOpen}>
        <DialogContent className="sm:max-w-[800px] p-0 overflow-hidden bg-black">
          <div className="aspect-video w-full">
            <iframe
              src={transformVideoUrl(currentVideo)}
              allow="autoplay; fullscreen; picture-in-picture"
              allowFullScreen
              className="w-full h-full border-0"
              title="Video"
              sandbox="allow-scripts allow-same-origin allow-popups"
            ></iframe>
          </div>
        </DialogContent>
      </Dialog>
    </DirectorLayout>
  );
}

function Plus(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="M12 4v16m8-8H4" />
    </svg>
  );
}
