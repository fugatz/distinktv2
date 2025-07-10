import { useState, useEffect } from 'react';
import { useParams, useLocation } from 'wouter';
import { useQuery } from '@tanstack/react-query';
import { Helmet } from 'react-helmet';
import { Loader2, Star, Eye, ThumbsUp, ThumbsDown, Users } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import { Progress } from '@/components/ui/progress';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';
import ClientLayout from '@/components/client/layout';
import { API_ROUTES } from '@/lib/constants';

interface Director {
  id: number;
  name: string;
  profileImageUrl?: string;
  location?: string;
  bio?: string;
  tags?: Array<{ id: number; name: string; category: string }>;
  matchScore?: number;
  shortlistId?: number;
  status?: string;
}

export default function ProjectDirectorsPage() {
  const { id: projectId } = useParams<{ id: string }>();
  const [, navigate] = useLocation();
  const { user } = useAuth();
  const { toast } = useToast();
  const [selectedTab, setSelectedTab] = useState('all');
  
  // Fetch project details
  const { data: project, isLoading: isLoadingProject } = useQuery({
    queryKey: [`/api/projects/${projectId}`],
    enabled: !!projectId,
  });
  
  // Fetch shortlisted directors
  const { data: shortlistedDirectors = [], isLoading: isLoadingShortlist } = useQuery<Director[]>({
    queryKey: [`/api/projects/${projectId}/shortlist`],
    enabled: !!projectId,
  });
  
  // Handle user not logged in or not authorized
  useEffect(() => {
    if (!user) {
      navigate('/auth/login');
    }
  }, [user, navigate]);

  if (isLoadingProject || isLoadingShortlist) {
    return (
      <ClientLayout>
        <div className="flex items-center justify-center h-[60vh]">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </ClientLayout>
    );
  }
  
  if (!project) {
    return (
      <ClientLayout>
        <div className="flex flex-col items-center justify-center h-[60vh]">
          <h2 className="text-2xl font-bold mb-2">Project Not Found</h2>
          <p className="text-muted-foreground mb-4">The requested project could not be found or you don't have permission to view it.</p>
          <Button onClick={() => {
            setTimeout(() => {
              navigate('/client');
            }, 200);
          }}>Return to Dashboard</Button>
        </div>
      </ClientLayout>
    );
  }

  // Format match score to percentage
  const formatMatchScore = (score: number) => {
    return typeof score === 'number' 
      ? (score < 1 ? Math.round(score * 100) : score) 
      : 0;
  };
  
  // Group directors by selection status
  const selectedDirectors = shortlistedDirectors.filter(d => d.status === 'selected');
  const interestedDirectors = shortlistedDirectors.filter(d => d.status === 'interested');
  const allDirectors = shortlistedDirectors;
  
  return (
    <ClientLayout>
      <Helmet>
        <title>Review Directors | {project.title} | Distinkt</title>
      </Helmet>
      
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold">{project.title}</h1>
          <p className="text-muted-foreground">Review and select directors for your project</p>
        </div>
        <Button variant="outline" onClick={() => navigate(`/projects/${projectId}`)}>
          Back to Project
        </Button>
      </div>
      
      <Card className="mb-6">
        <CardHeader className="pb-3">
          <CardTitle>Project Brief Summary</CardTitle>
          <CardDescription>Key details about your project</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <h3 className="text-sm font-medium text-muted-foreground mb-1">Budget Range</h3>
              <p className="font-medium">
                ${(project.extractedBudgetMin || project.budgetMin)?.toLocaleString() || 'N/A'} - ${(project.extractedBudgetMax || project.budgetMax)?.toLocaleString() || 'N/A'}
              </p>
            </div>
            <div>
              <h3 className="text-sm font-medium text-muted-foreground mb-1">Project Type</h3>
              <p className="font-medium">{Array.isArray(project.projectType) ? project.projectType.join(', ') : project.projectType || 'Not specified'}</p>
            </div>
            <div>
              <h3 className="text-sm font-medium text-muted-foreground mb-1">Location</h3>
              <p className="font-medium">{project.location || 'Not specified'}</p>
            </div>
          </div>
          
          <Separator className="my-4" />
          
          <div>
            <h3 className="text-sm font-medium text-muted-foreground mb-1">Description</h3>
            <p className="text-sm">{project.description || 'No description provided.'}</p>
          </div>
        </CardContent>
      </Card>
      
      <div className="mb-6">
        <Tabs defaultValue="all" onValueChange={setSelectedTab}>
          <div className="flex items-center justify-between">
            <TabsList>
              <TabsTrigger value="all">
                All Directors
                <Badge variant="secondary" className="ml-2">{allDirectors.length}</Badge>
              </TabsTrigger>
              <TabsTrigger value="selected">
                Selected
                <Badge variant="secondary" className="ml-2">{selectedDirectors.length}</Badge>
              </TabsTrigger>
              <TabsTrigger value="interested">
                Interested
                <Badge variant="secondary" className="ml-2">{interestedDirectors.length}</Badge>
              </TabsTrigger>
            </TabsList>
          </div>
          
          <TabsContent value="all" className="mt-4">
            {allDirectors.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {allDirectors.map(director => (
                  <DirectorCard 
                    key={director.id} 
                    director={director} 
                    projectId={Number(projectId)}
                  />
                ))}
              </div>
            ) : (
              <EmptyState message="No directors have been matched to your project yet. Our curation team is working on finding the perfect matches." />
            )}
          </TabsContent>
          
          <TabsContent value="selected" className="mt-4">
            {selectedDirectors.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {selectedDirectors.map(director => (
                  <DirectorCard 
                    key={director.id} 
                    director={director} 
                    projectId={Number(projectId)}
                  />
                ))}
              </div>
            ) : (
              <EmptyState message="You haven't selected any directors yet. Review the matched directors and select the ones you're interested in." />
            )}
          </TabsContent>
          
          <TabsContent value="interested" className="mt-4">
            {interestedDirectors.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {interestedDirectors.map(director => (
                  <DirectorCard 
                    key={director.id} 
                    director={director} 
                    projectId={Number(projectId)}
                  />
                ))}
              </div>
            ) : (
              <EmptyState message="No directors have expressed interest yet. Directors will appear here once they've confirmed their interest in your project." />
            )}
          </TabsContent>
        </Tabs>
      </div>
    </ClientLayout>
  );
}

// Director Card Component
function DirectorCard({ director, projectId }: { director: Director; projectId: number }) {
  const { toast } = useToast();
  const [, navigate] = useLocation();
  
  // Format the match score for display
  const matchScore = typeof director.matchScore === 'number' 
    ? (director.matchScore < 1 ? Math.round(director.matchScore * 100) : director.matchScore) 
    : 0;
  
  // Get initials for avatar fallback
  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(part => part[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };
  
  return (
    <Card className="h-full flex flex-col">
      <CardHeader>
        <div className="flex items-start justify-between">
          <div className="flex items-center space-x-4">
            <Avatar className="h-12 w-12">
              <AvatarImage src={director.profileImageUrl} alt={director.name} />
              <AvatarFallback>{getInitials(director.name)}</AvatarFallback>
            </Avatar>
            <div>
              <CardTitle className="text-lg">{director.name}</CardTitle>
              <CardDescription>{director.location || 'Location not specified'}</CardDescription>
            </div>
          </div>
          {director.matchScore && (
            <Badge 
              variant={matchScore >= 80 ? "default" : "secondary"}
              className="flex items-center gap-1"
            >
              <Star className="h-3 w-3" />
              {matchScore}% Match
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent className="flex-grow">
        <p className="text-sm line-clamp-3 mb-4">{director.bio || 'No bio available.'}</p>
        
        {director.tags && director.tags.length > 0 && (
          <div className="mt-2">
            <div className="flex flex-wrap gap-2">
              {director.tags.slice(0, 4).map(tag => (
                <Badge key={tag.id} variant="outline">
                  {tag.name}
                </Badge>
              ))}
              {director.tags.length > 4 && (
                <Badge variant="outline">+{director.tags.length - 4} more</Badge>
              )}
            </div>
          </div>
        )}
      </CardContent>
      <CardFooter className="flex justify-between border-t pt-4">
        <Button 
          variant="outline" 
          size="sm"
          onClick={() => navigate(`/directors/${director.id}`)}
        >
          <Eye className="h-4 w-4 mr-2" />
          View Profile
        </Button>
        
        <div className="flex gap-2">
          <Button 
            variant="outline" 
            size="sm"
            onClick={() => {
              toast({
                title: "Director Selected",
                description: `You've selected ${director.name} for your project.`,
              });
            }}
          >
            <ThumbsUp className="h-4 w-4 mr-2" />
            Select
          </Button>
          <Button 
            variant="outline" 
            size="sm"
            onClick={() => {
              toast({
                title: "Director Passed",
                description: `You've passed on ${director.name} for your project.`,
              });
            }}
          >
            <ThumbsDown className="h-4 w-4 mr-2" />
            Pass
          </Button>
        </div>
      </CardFooter>
    </Card>
  );
}

// Empty State Component
function EmptyState({ message }: { message: string }) {
  return (
    <div className="text-center py-12 bg-muted/30 rounded-lg border border-dashed">
      <Users className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
      <h3 className="text-lg font-medium mb-2">No Directors Available</h3>
      <p className="text-muted-foreground max-w-md mx-auto">
        {message}
      </p>
    </div>
  );
}