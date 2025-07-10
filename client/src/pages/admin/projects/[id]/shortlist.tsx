import { useState } from 'react';
import { useParams, useLocation } from 'wouter';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Helmet } from 'react-helmet';
import { 
  Loader2, Star, Eye, UserCheck, UserX, Plus, Users, 
  Check, X, Pencil, Trash2, ArrowLeft
} from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import { 
  Table, TableBody, TableCell, TableHead, 
  TableHeader, TableRow 
} from '@/components/ui/table';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';
import AdminLayout from '@/components/admin/layout';
import { WorkflowNavigation } from '@/components/admin/workflow-navigation';
import { apiRequest, queryClient } from '@/lib/queryClient';

interface Director {
  id: number;
  name: string;
  profileImageUrl?: string;
  location?: string;
  bio?: string;
  tags?: Array<{ id: number; name: string; category: string }>;
  matchScore?: number;
  shortlistId?: number;
  selected?: boolean;
  commitmentConfirmed?: boolean;
}

export default function AdminProjectShortlistPage() {
  const { id: projectId } = useParams<{ id: string }>();
  const [, navigate] = useLocation();
  const { user } = useAuth();
  const { toast } = useToast();
  const [selectedTab, setSelectedTab] = useState('all');
  const [directorToRemove, setDirectorToRemove] = useState<Director | null>(null);
  const [isRemoveDialogOpen, setIsRemoveDialogOpen] = useState(false);
  
  // Fetch project details
  const { data: project, isLoading: isLoadingProject } = useQuery({
    queryKey: [`/api/admin/projects/${projectId}`],
    enabled: !!projectId && !!user && user.role === 'admin',
  });
  
  // Fetch shortlisted directors
  const { 
    data: shortlistedDirectors = [], 
    isLoading: isLoadingShortlist,
    refetch: refetchShortlist 
  } = useQuery<Director[]>({
    queryKey: [`/api/projects/${projectId}/shortlist`],
    enabled: !!projectId && !!user && user.role === 'admin',
  });
  
  // Mutation to remove director from shortlist
  const removeFromShortlistMutation = useMutation({
    mutationFn: async (directorId: number) => {
      await apiRequest(
        'DELETE',
        `/api/projects/${projectId}/shortlist/${directorId}`,
        {}
      );
    },
    onSuccess: () => {
      toast({
        title: 'Success',
        description: 'Director removed from shortlist',
      });
      queryClient.invalidateQueries({ queryKey: [`/api/projects/${projectId}/shortlist`] });
      setDirectorToRemove(null);
    },
    onError: (error) => {
      toast({
        title: 'Error',
        description: `Failed to remove director: ${error.message}`,
        variant: 'destructive',
      });
    },
  });
  
  // Mutation to update director selection status
  const updateSelectionMutation = useMutation({
    mutationFn: async ({ directorId, selected }: { directorId: number, selected: boolean }) => {
      await apiRequest(
        'PATCH',
        `/api/projects/${projectId}/shortlist/${directorId}`,
        { selected }
      );
    },
    onSuccess: () => {
      toast({
        title: 'Success',
        description: 'Director selection status updated',
      });
      queryClient.invalidateQueries({ queryKey: [`/api/projects/${projectId}/shortlist`] });
    },
    onError: (error) => {
      toast({
        title: 'Error',
        description: `Failed to update selection status: ${error.message}`,
        variant: 'destructive',
      });
    },
  });
  
  // Format match score to percentage
  const formatMatchScore = (score: number | undefined) => {
    if (typeof score !== 'number') return 0;
    return score < 1 ? Math.round(score * 100) : score;
  };
  
  // Get initials for avatar fallback
  const getInitials = (name: string) => {
    if (!name) return '??';
    return name
      .split(' ')
      .map(part => part[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };
  
  // Handle confirmation to remove director
  const handleRemoveDirector = (director: Director) => {
    setDirectorToRemove(director);
    setIsRemoveDialogOpen(true);
  };
  
  // Confirm removal of director
  const confirmRemoveDirector = () => {
    if (directorToRemove) {
      removeFromShortlistMutation.mutate(directorToRemove.id);
    }
    setIsRemoveDialogOpen(false);
  };
  
  if (isLoadingProject || isLoadingShortlist) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center h-[60vh]">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </AdminLayout>
    );
  }
  
  if (!project) {
    return (
      <AdminLayout>
        <div className="flex flex-col items-center justify-center h-[60vh]">
          <h2 className="text-2xl font-bold mb-2">Project Not Found</h2>
          <p className="text-muted-foreground mb-4">The requested project could not be found.</p>
          <Button onClick={() => navigate('/admin/projects')}>Return to Projects</Button>
        </div>
      </AdminLayout>
    );
  }
  
  // Filter directors based on selected tab
  const selectedDirectors = shortlistedDirectors.filter(d => d.selected);
  const unselectedDirectors = shortlistedDirectors.filter(d => !d.selected);
  const confirmedDirectors = shortlistedDirectors.filter(d => d.commitmentConfirmed);
  
  return (
    <AdminLayout>
      <Helmet>
        <title>Project Shortlist | Admin | Distinkt</title>
      </Helmet>
      
      {/* Workflow Navigation */}
      <WorkflowNavigation 
        projectId={projectId}
        currentStep="shortlist"
        projectStatus={project?.status || "draft"}
      />
      
      <div className="flex justify-between items-center mb-6">
        <div className="flex items-center">
          <Button 
            variant="ghost" 
            size="icon" 
            className="mr-2"
            onClick={() => navigate(`/admin/projects/${projectId}`)}
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold">{project.title}</h1>
            <p className="text-muted-foreground">Manage shortlisted directors for this project</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button 
            variant="outline"
            onClick={() => navigate(`/admin/projects/${projectId}/matching`)}
          >
            Matching
          </Button>
          <Button 
            variant="outline"
            onClick={() => navigate(`/admin/projects/${projectId}/availability`)}
          >
            Availability
          </Button>
        </div>
      </div>
      
      <Card className="mb-6">
        <CardHeader className="pb-3">
          <div className="flex justify-between items-center">
            <div>
              <CardTitle>Shortlist Management</CardTitle>
              <CardDescription>Review and manage shortlisted directors for client review</CardDescription>
            </div>
            <Button 
              onClick={() => navigate(`/admin/projects/${projectId}/director-search`)}
              className="flex items-center gap-1"
            >
              <Plus className="h-4 w-4" />
              Add Director
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
            <Card className="bg-muted/30">
              <CardContent className="p-4">
                <p className="text-sm text-muted-foreground">Total Directors</p>
                <p className="text-2xl font-bold">{shortlistedDirectors.length}</p>
              </CardContent>
            </Card>
            <Card className="bg-muted/30">
              <CardContent className="p-4">
                <p className="text-sm text-muted-foreground">Selected by Client</p>
                <p className="text-2xl font-bold">{selectedDirectors.length}</p>
              </CardContent>
            </Card>
            <Card className="bg-muted/30">
              <CardContent className="p-4">
                <p className="text-sm text-muted-foreground">Confirmed Interest</p>
                <p className="text-2xl font-bold">{confirmedDirectors.length}</p>
              </CardContent>
            </Card>
            <Card className="bg-muted/30">
              <CardContent className="p-4">
                <p className="text-sm text-muted-foreground">Selection Progress</p>
                <Progress 
                  value={selectedDirectors.length > 0 ? 
                    (selectedDirectors.length / shortlistedDirectors.length) * 100 : 
                    0
                  } 
                  className="h-2 mt-2" 
                />
              </CardContent>
            </Card>
          </div>
          
          <Tabs defaultValue="all" onValueChange={setSelectedTab}>
            <TabsList>
              <TabsTrigger value="all">
                All Directors
                <Badge variant="secondary" className="ml-2">{shortlistedDirectors.length}</Badge>
              </TabsTrigger>
              <TabsTrigger value="selected">
                Selected
                <Badge variant="secondary" className="ml-2">{selectedDirectors.length}</Badge>
              </TabsTrigger>
              <TabsTrigger value="unselected">
                Unselected
                <Badge variant="secondary" className="ml-2">{unselectedDirectors.length}</Badge>
              </TabsTrigger>
            </TabsList>
            
            <TabsContent value="all" className="mt-4">
              <DirectorTable 
                directors={shortlistedDirectors}
                formatMatchScore={formatMatchScore}
                getInitials={getInitials}
                onRemove={handleRemoveDirector}
                onUpdateSelection={(directorId, selected) => 
                  updateSelectionMutation.mutate({ directorId, selected })
                }
                projectId={Number(projectId)}
              />
            </TabsContent>
            
            <TabsContent value="selected" className="mt-4">
              <DirectorTable 
                directors={selectedDirectors}
                formatMatchScore={formatMatchScore}
                getInitials={getInitials}
                onRemove={handleRemoveDirector}
                onUpdateSelection={(directorId, selected) => 
                  updateSelectionMutation.mutate({ directorId, selected })
                }
                projectId={Number(projectId)}
              />
            </TabsContent>
            
            <TabsContent value="unselected" className="mt-4">
              <DirectorTable 
                directors={unselectedDirectors}
                formatMatchScore={formatMatchScore}
                getInitials={getInitials}
                onRemove={handleRemoveDirector}
                onUpdateSelection={(directorId, selected) => 
                  updateSelectionMutation.mutate({ directorId, selected })
                }
                projectId={Number(projectId)}
              />
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
      
      {/* Remove Director Confirmation Dialog */}
      <AlertDialog open={isRemoveDialogOpen} onOpenChange={setIsRemoveDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove Director from Shortlist</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to remove {directorToRemove?.name} from the shortlist? 
              This action cannot be undone, and the director will need to be re-added to appear in the shortlist again.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmRemoveDirector}>Remove</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AdminLayout>
  );
}

// Director Table Component
function DirectorTable({ 
  directors,
  formatMatchScore,
  getInitials,
  onRemove,
  onUpdateSelection,
  projectId
}: {
  directors: Director[];
  formatMatchScore: (score: number | undefined) => number;
  getInitials: (name: string) => string;
  onRemove: (director: Director) => void;
  onUpdateSelection: (directorId: number, selected: boolean) => void;
  projectId: number;
}) {
  const [, navigate] = useLocation();
  
  if (directors.length === 0) {
    return (
      <div className="text-center py-12 bg-muted/30 rounded-lg border border-dashed">
        <Users className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
        <h3 className="text-lg font-medium mb-2">No Directors Found</h3>
        <p className="text-muted-foreground max-w-md mx-auto">
          There are no directors in this category. Add directors to the shortlist from the matching page.
        </p>
        <Button 
          variant="outline" 
          className="mt-4"
          onClick={() => navigate(`/admin/projects/${projectId}/matching`)}
        >
          <Plus className="h-4 w-4 mr-2" />
          Add Directors
        </Button>
      </div>
    );
  }
  
  return (
    <div className="border rounded-md">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Director</TableHead>
            <TableHead>Match Score</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Selected</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {directors.map((director) => (
            <TableRow key={director.id}>
              <TableCell>
                <div className="flex items-center gap-3">
                  <Avatar className="h-10 w-10">
                    <AvatarImage src={director.profileImageUrl} alt={director.name} />
                    <AvatarFallback>{getInitials(director.name)}</AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="font-medium">{director.name}</p>
                    <p className="text-sm text-muted-foreground">{director.location || 'No location'}</p>
                  </div>
                </div>
              </TableCell>
              <TableCell>
                <Badge 
                  variant={formatMatchScore(director.matchScore) >= 80 ? "default" : "secondary"}
                  className="flex items-center gap-1 w-fit"
                >
                  <Star className="h-3 w-3" />
                  {formatMatchScore(director.matchScore)}%
                </Badge>
              </TableCell>
              <TableCell>
                {director.commitmentConfirmed ? (
                  <Badge variant="success" className="bg-green-100 text-green-800 hover:bg-green-100">Confirmed</Badge>
                ) : (
                  <Badge variant="outline">Pending</Badge>
                )}
              </TableCell>
              <TableCell>
                {director.selected ? (
                  <Badge variant="success" className="bg-emerald-100 text-emerald-800 hover:bg-emerald-100">Selected</Badge>
                ) : (
                  <Badge variant="outline">Not Selected</Badge>
                )}
              </TableCell>
              <TableCell className="text-right">
                <div className="flex justify-end gap-2">
                  <Button 
                    variant="outline" 
                    size="icon"
                    onClick={() => navigate(`/directors/${director.id}`)}
                  >
                    <Eye className="h-4 w-4" />
                  </Button>
                  <Button 
                    variant="outline" 
                    size="icon"
                    onClick={() => onUpdateSelection(director.id, !director.selected)}
                  >
                    {director.selected ? (
                      <UserX className="h-4 w-4" />
                    ) : (
                      <UserCheck className="h-4 w-4" />
                    )}
                  </Button>
                  <Button 
                    variant="outline" 
                    size="icon"
                    onClick={() => onRemove(director)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}