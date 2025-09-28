import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'wouter';
import { useQuery } from '@tanstack/react-query';
import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardFooter, 
  CardHeader, 
  CardTitle 
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import AnimatedTabs from '@/components/ui/animated-tabs';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { 
  FilePlus, 
  Briefcase, 
  FileText, 
  Users, 
  Clock, 
  Calendar, 
  MapPin, 
  DollarSign, 
  Film,
  Loader2,
  FolderOpen,
  Edit3,
  Search,
  CheckCircle,
  Target
} from 'lucide-react';
import { API_ROUTES, PROJECT_STATUS_LABELS, PROJECT_STATUS_COLORS } from '@/lib/constants';
import { Project } from '@shared/schema';
import { formatCurrency, formatDate } from '@/lib/utils';
import { useAuth } from '@/lib/auth';
import ClientLayout from '@/components/client/layout';

interface ProjectWithRelations extends Project {
  shortlists?: any[];
  treatments?: any[];
}

const ProjectsPage: React.FC = () => {
  const [location, setLocation] = useLocation();
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<string>('all');
  
  // Parse URL parameters and update activeTab when location changes
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const tabParam = urlParams.get('tab');
    if (tabParam) {
      setActiveTab(tabParam);
    }
  }, [location]); // Dependency on location ensures this runs when URL changes

  const { data: projects, isLoading, error } = useQuery<ProjectWithRelations[]>({
    queryKey: [API_ROUTES.PROJECTS],
    enabled: Boolean(user?.role === 'client')
  });

  // Filter projects based on active tab
  const filteredProjects = projects?.filter(project => {
    if (activeTab === 'all') return true;
    return project.status === activeTab;
  });

  const renderStatusBadge = (status: string) => {
    const color = PROJECT_STATUS_COLORS[status as keyof typeof PROJECT_STATUS_COLORS] || 'gray';
    const label = PROJECT_STATUS_LABELS[status as keyof typeof PROJECT_STATUS_LABELS] || status;
    
    return (
      <Badge 
        variant={color === 'gray' ? 'outline' : 'secondary'} 
        className={`bg-${color}-100 text-${color}-800 border-${color}-200`}
      >
        {label}
      </Badge>
    );
  };

  if (isLoading) {
    return (
      <ClientLayout title="Projects">
        <div className="flex justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </ClientLayout>
    );
  }

  if (error) {
    return (
      <ClientLayout title="Projects">
        <Card>
          <CardHeader>
            <CardTitle>Error</CardTitle>
          </CardHeader>
          <CardContent>
            <p>Failed to load projects. Please try again later.</p>
            {error.message === 'Client profile not found' && user?.role === 'client' && (
              <div className="mt-4">
                <p className="text-muted-foreground">You need to create a client profile before you can view and create projects.</p>
                <Button 
                  className="mt-2"
                  onClick={() => setLocation('/client-profile-create')}
                >
                  Create Client Profile
                </Button>
              </div>
            )}
            {user?.role !== 'client' && (
              <div className="mt-4">
                <p className="text-muted-foreground">You need a client profile to view and create projects.</p>
                <Button 
                  variant="outline" 
                  className="mt-2"
                  onClick={() => setLocation('/register/client')}
                >
                  Register as Client
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </ClientLayout>
    );
  }

  const contentProject = (
    <>
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between mb-8">
        <div>
          <p className="text-muted-foreground">
            Manage your projects and connect with directors
          </p>
        </div>
        
        <Button className="mt-4 md:mt-0" size="default" asChild>
          <Link href="/projects/new">
            <FilePlus className="mr-2 h-4 w-4" /> Create New Project
          </Link>
        </Button>
      </div>

      <div className="mb-8">
        <AnimatedTabs
          value={activeTab}
          onValueChange={setActiveTab}
          items={[
            { value: "all", label: "All Projects", icon: <FolderOpen className="w-4 h-4" /> },
            { value: "draft", label: "Drafts", icon: <Edit3 className="w-4 h-4" /> },
            { value: "matching", label: "Matching", icon: <Search className="w-4 h-4" /> },
            { value: "shortlisting", label: "Shortlisting", icon: <Users className="w-4 h-4" /> },
            { value: "selection", label: "Selection", icon: <Target className="w-4 h-4" /> },
            { value: "completed", label: "Completed", icon: <CheckCircle className="w-4 h-4" /> }
          ]}
          className="mb-6"
        />
      </div>

      <Tabs 
        defaultValue="all" 
        className="w-full"
        value={activeTab}
        onValueChange={setActiveTab}
      >

        <div className="space-y-4">
          {filteredProjects && filteredProjects.length > 0 ? (
            filteredProjects.map((project) => (
              <ProjectCard key={project.id} project={project} />
            ))
          ) : (
            <div className="text-center py-12 border rounded-lg bg-muted/20">
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-muted mb-4">
                <Briefcase className="w-6 h-6 text-muted-foreground" />
              </div>
              <h3 className="text-lg font-medium mb-2">No projects found</h3>
              <p className="text-muted-foreground mb-4">
                {activeTab === 'all' 
                  ? "You haven't created any projects yet."
                  : `You don't have any projects in the ${PROJECT_STATUS_LABELS[activeTab as keyof typeof PROJECT_STATUS_LABELS]} stage.`
                }
              </p>
              <Button asChild>
                <Link href="/projects/new">
                  <FilePlus className="mr-2 h-4 w-4" /> Create New Project
                </Link>
              </Button>
            </div>
          )}
        </div>
      </Tabs>
    </>
  );

  return (
    <ClientLayout title="Projects">
      {contentProject}
    </ClientLayout>
  );
};

const ProjectCard: React.FC<{ project: ProjectWithRelations }> = ({ project }) => {
  // Helper function to get initials from project title for placeholder
  const getProjectInitials = (title: string) => {
    return title
      .split(' ')
      .map(word => word.charAt(0))
      .slice(0, 2)
      .join('')
      .toUpperCase();
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex items-start space-x-3 flex-1">
            {/* Project Thumbnail */}
            <Avatar className="h-14 w-14 flex-shrink-0">
              <AvatarImage 
                src={project.thumbnailImageUrl} 
                alt={`${project.title} thumbnail`} 
              />
              <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-600 text-white">
                {project.thumbnailImageUrl ? (
                  <FileText className="h-7 w-7" />
                ) : (
                  getProjectInitials(project.title)
                )}
              </AvatarFallback>
            </Avatar>
            
            <div className="flex-1 min-w-0">
              <CardTitle className="text-xl truncate">{project.title}</CardTitle>
              <CardDescription className="mt-1 text-sm line-clamp-2">
                {project.description}
              </CardDescription>
            </div>
          </div>
          <div>{renderStatusBadge(project.status)}</div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
          <div className="flex items-center">
            <Calendar className="h-4 w-4 mr-2 text-muted-foreground" />
            <span className="text-sm">
              {project.deadline ? formatDate(new Date(project.deadline)) : 'No deadline set'}
            </span>
          </div>
          <div className="flex items-center">
            <MapPin className="h-4 w-4 mr-2 text-muted-foreground" />
            <span className="text-sm">{project.location || 'No location set'}</span>
          </div>
          <div className="flex items-center">
            <DollarSign className="h-4 w-4 mr-2 text-muted-foreground" />
            <span className="text-sm">
              {project.budgetMin && project.budgetMax 
                ? `${formatCurrency(project.budgetMin)} - ${formatCurrency(project.budgetMax)}`
                : 'Budget not specified'}
            </span>
          </div>
          <div className="flex items-center">
            <Film className="h-4 w-4 mr-2 text-muted-foreground" />
            <span className="text-sm">{Array.isArray(project.projectType) ? project.projectType.join(', ') : (project.projectType || 'Type not specified')}</span>
          </div>
        </div>

        {project.status !== 'draft' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4 pt-4 border-t">
            <div>
              <p className="text-sm font-medium mb-1 flex items-center">
                <Users className="h-4 w-4 mr-1 text-muted-foreground" /> 
                Directors
              </p>
              <p className="text-sm">
                {project.shortlists?.length || 0} shortlisted
              </p>
            </div>
            <div>
              <p className="text-sm font-medium mb-1 flex items-center">
                <FileText className="h-4 w-4 mr-1 text-muted-foreground" />
                Treatments
              </p>
              <p className="text-sm">
                {project.treatments?.length || 0} received
              </p>
            </div>
            <div>
              <p className="text-sm font-medium mb-1 flex items-center">
                <Clock className="h-4 w-4 mr-1 text-muted-foreground" />
                Stage Timeline
              </p>
              <p className="text-sm">
                {project.status === 'matching' && 'Matching directors to your brief'}
                {project.status === 'shortlisting' && 'Review and select directors'}
                {project.status === 'selection' && 'Reviewing treatments'}
                {project.status === 'completed' && 'Project completed'}
              </p>
            </div>
          </div>
        )}
      </CardContent>
      <CardFooter className="flex justify-between border-t pt-4">
        <Button variant="outline" asChild>
          <Link href={`/projects/${project.id}`}>View Details</Link>
        </Button>
        <div className="flex gap-2">
          {project.status === 'shortlisting' && (
            <Button asChild>
              <Link href={`/projects/${project.id}/shortlist`}>
                View Shortlist
              </Link>
            </Button>
          )}
          {project.status === 'selection' && (
            <Button asChild>
              <Link href={`/projects/${project.id}/treatments`}>
                Review Treatments
              </Link>
            </Button>
          )}
          {project.status === 'draft' && (
            <Button asChild>
              <Link href={`/projects/${project.id}/edit`}>
                Continue Editing
              </Link>
            </Button>
          )}
        </div>
      </CardFooter>
    </Card>
  );
};

// Helper function to render status badges
const renderStatusBadge = (status: string) => {
  const color = PROJECT_STATUS_COLORS[status as keyof typeof PROJECT_STATUS_COLORS] || 'gray';
  const label = PROJECT_STATUS_LABELS[status as keyof typeof PROJECT_STATUS_LABELS] || status;
  
  return (
    <Badge 
      variant={color === 'gray' ? 'outline' : 'secondary'} 
      className={`bg-${color}-100 text-${color}-800 border-${color}-200`}
    >
      {label}
    </Badge>
  );
};

export default ProjectsPage;