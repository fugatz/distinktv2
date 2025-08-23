import React from 'react';
import { Link, useParams, useLocation } from 'wouter';
import { useQuery } from '@tanstack/react-query';
import { API_ROUTES, PROJECT_STATUS_LABELS, PROJECT_STATUS_COLORS } from '@/lib/constants';
import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardFooter, 
  CardHeader, 
  CardTitle 
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import { 
  Briefcase, 
  Calendar, 
  Clock, 
  DollarSign, 
  ExternalLink, 
  FilePlus, 
  Film, 
  Link as LinkIcon, 
  Loader2, 
  MapPin, 
  Pencil, 
  User
} from 'lucide-react';
import ClientLayout from '@/components/client/layout';
import { formatCurrency, formatDate, cn } from '@/lib/utils';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { getInitials } from '@/lib/utils';

// Function to get badge classes based on status
const getBadgeClasses = (status: string) => {
  const color = PROJECT_STATUS_COLORS[status as keyof typeof PROJECT_STATUS_COLORS] || 'gray';
  return cn(
    `bg-${color}-100`,
    `text-${color}-800`,
    `border-${color}-200`
  );
};

interface ProjectWithRelations {
  id: number;
  title: string;
  description: string;
  brief: string | null;
  creativeLinks: string[] | null;
  budgetMax: number | null;
  projectType: string | null;
  location: string | null;
  buildRequired: boolean;
  prelightDays: number | null;
  fullProductionBid: boolean;
  awardDate: string | null;
  deadline: string | null;
  createdAt: string;
  status: string;
  thumbnailImageUrl: string | null;
  client: {
    id: number;
    name: string;
    companyName: string;
    profileImageUrl: string | null;
  };
  shortlists: {
    id: number;
    directorId: number;
    matchScore: number;
    selected: boolean;
    isWinner: boolean;
    director: {
      id: number;
      userId: number;
      bio: string | null;
      reelUrl: string | null;
      photoUrl: string | null;
      location: string | null;
      user: {
        id: number;
        name: string;
        profileImageUrl: string | null;
      };
    };
  }[];
  treatments: {
    id: number;
    directorId: number;
    title: string;
    content: string;
    submittedAt: string;
    director: {
      id: number;
      userId: number;
      user: {
        id: number;
        name: string;
        profileImageUrl: string | null;
      };
    };
  }[];
}

const ProjectDetailsPage: React.FC = () => {
  const params = useParams<{ id: string }>();
  const [location, setLocation] = useLocation();
  const projectId = params.id;

  const { data: project, isLoading, error } = useQuery<ProjectWithRelations>({
    queryKey: [API_ROUTES.PROJECT(projectId)],
    enabled: Boolean(projectId),
  });

  const { data: documents = [] } = useQuery({
    queryKey: [`/api/projects/${projectId}/documents`],
    enabled: Boolean(projectId),
  });

  if (isLoading) {
    return (
      <ClientLayout title="Loading Project...">
        <div className="flex justify-center py-10">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </ClientLayout>
    );
  }

  if (error || !project) {
    return (
      <ClientLayout title="Project Not Found">
        <Card>
          <CardHeader>
            <CardTitle>Error</CardTitle>
          </CardHeader>
          <CardContent>
            <p>Failed to load project details. Please try again later.</p>
            <Button variant="outline" className="mt-4" onClick={() => setLocation('/projects')}>
              Back to Projects
            </Button>
          </CardContent>
        </Card>
      </ClientLayout>
    );
  }

  return (
    <ClientLayout title={`${project.title} - ${project.status ? PROJECT_STATUS_LABELS[project.status as keyof typeof PROJECT_STATUS_LABELS] || project.status : 'Draft'}`}>
      <div className="space-y-8">
        {/* Project Header with Thumbnail */}
        <Card>
          <CardHeader>
            <div className="flex items-start space-x-6">
              {/* Project Thumbnail */}
              <div className="flex-shrink-0">
                {project.thumbnailImageUrl ? (
                  <img 
                    src={project.thumbnailImageUrl} 
                    alt={project.title}
                    className="w-24 h-24 object-cover rounded-lg border"
                  />
                ) : (
                  <div className="w-24 h-24 rounded-lg bg-gradient-to-br from-blue-100 to-blue-50 border-2 border-blue-200 flex items-center justify-center">
                    <span className="text-xl font-bold text-blue-800">
                      {getInitials(project.title)}
                    </span>
                  </div>
                )}
              </div>
              
              {/* Project Title and Status */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-3 mb-2">
                  <CardTitle className="text-2xl">{project.title}</CardTitle>
                  <Badge className={getBadgeClasses(project.status)}>
                    {PROJECT_STATUS_LABELS[project.status as keyof typeof PROJECT_STATUS_LABELS] || project.status}
                  </Badge>
                </div>
                <CardDescription className="text-base">
                  {project.description}
                </CardDescription>
                <p className="text-sm text-muted-foreground mt-2">
                  Created {formatDate(new Date(project.createdAt))}
                </p>
              </div>
            </div>
          </CardHeader>
        </Card>

        <div className="flex flex-col md:flex-row items-start md:items-center justify-between">
          <div>
            {/* This space is now used by the header above */}
          </div>
          
          <div className="flex gap-2 mt-4 md:mt-0">
            {/* Allow editing for draft projects, projects pending review, projects in matching stage, or when required materials are missing */}
            {(project.status === 'draft' || 
              project.status === 'pending_review' ||
              project.status === 'matching' || 
              ((!project.creativeLinks || project.creativeLinks.length === 0) && 
              (!Array.isArray(documents) || !documents.some((doc: any) => doc.documentType === 'creative_deck')))) && (
              <Button asChild>
                <Link href={`/projects/${project.id}/edit`}>
                  <Pencil className="mr-2 h-4 w-4" /> Edit Project
                </Link>
              </Button>
            )}
            {project.status === 'shortlisting' && (
              <Button asChild>
                <Link href={`/projects/${project.id}/shortlist`}>
                  <User className="mr-2 h-4 w-4" /> View Shortlist
                </Link>
              </Button>
            )}
            {project.status === 'selection' && (
              <Button asChild>
                <Link href={`/projects/${project.id}/treatments`}>
                  <FilePlus className="mr-2 h-4 w-4" /> Review Treatments
                </Link>
              </Button>
            )}
          </div>
        </div>

        {/* Missing materials alert - check for uploaded creative deck documents */}
        {(!project.creativeLinks || project.creativeLinks.length === 0) && 
         (!Array.isArray(documents) || !documents.some((doc: any) => doc.documentType === 'creative_deck')) && 
         project.status !== 'draft' && (
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
            <div className="flex items-start">
              <div className="flex-shrink-0">
                <svg className="h-5 w-5 text-amber-400" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="ml-3">
                <h3 className="text-sm font-medium text-amber-800">
                  Add Additional Creative Materials
                </h3>
                <div className="mt-2 text-sm text-amber-700">
                  <p>You can edit your project to add additional creative materials like reference videos, mood boards, or style guides.</p>
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2">
            <Card className="mb-8">
              <CardHeader>
                <CardTitle>Project Details</CardTitle>
              </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h3 className="font-medium mb-2">Description</h3>
                <p className="text-muted-foreground">{project.description}</p>
              </div>
              
              {project.brief && (
                <div>
                  <h3 className="font-medium mb-2">Brief</h3>
                  <div className="p-4 bg-muted rounded-md">
                    <p className="whitespace-pre-line">{project.brief}</p>
                  </div>
                </div>
              )}
              
              {project.creativeLinks && project.creativeLinks.length > 0 && (
                <div>
                  <h3 className="font-medium mb-2">Creative References</h3>
                  <ul className="space-y-2">
                    {project.creativeLinks.map((link, index) => (
                      <li key={index} className="flex items-center">
                        <LinkIcon className="h-4 w-4 mr-2 text-muted-foreground" />
                        <a 
                          href={link} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="text-primary hover:underline flex items-center"
                        >
                          {link} <ExternalLink className="h-3 w-3 ml-1" />
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t">
                <div>
                  <h3 className="font-medium mb-2">Project Details</h3>
                  <ul className="space-y-2">
                    <li className="flex items-center">
                      <Film className="h-4 w-4 mr-2 text-muted-foreground" />
                      <span>Type: {Array.isArray(project.projectType) ? project.projectType.join(', ') : (project.projectType || 'Not specified')}</span>
                    </li>
                    <li className="flex items-center">
                      <MapPin className="h-4 w-4 mr-2 text-muted-foreground" />
                      <span>Location: {project.location || 'Not specified'}</span>
                    </li>
                    <li className="flex items-center">
                      <Calendar className="h-4 w-4 mr-2 text-muted-foreground" />
                      <span>Deadline: {project.deadline ? formatDate(new Date(project.deadline)) : 'No deadline set'}</span>
                    </li>
                  </ul>
                </div>
                
                <div>
                  <h3 className="font-medium mb-2">Budget & Requirements</h3>
                  <ul className="space-y-2">
                    <li className="flex items-center">
                      <DollarSign className="h-4 w-4 mr-2 text-muted-foreground" />
                      <span>
                        Budget: {project.budgetMax
                          ? `${formatCurrency(project.budgetMax)}`
                          : 'Not specified'}
                      </span>
                    </li>
                    <li className="flex items-center">
                      <Briefcase className="h-4 w-4 mr-2 text-muted-foreground" />
                      <span>Build Required: {project.buildRequired ? 'Yes' : 'No'}</span>
                    </li>
                    <li className="flex items-center">
                      <Clock className="h-4 w-4 mr-2 text-muted-foreground" />
                      <span>Full Production Bid: {project.fullProductionBid ? 'Yes' : 'No'}</span>
                    </li>
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Tabs defaultValue="shortlist" className="w-full">
            <TabsList className="mb-6">
              <TabsTrigger value="shortlist">Shortlisted Directors ({project.shortlists?.length || 0})</TabsTrigger>
              <TabsTrigger value="treatments">Treatments ({project.treatments?.length || 0})</TabsTrigger>
              <TabsTrigger value="documents">Project Documents ({documents.length || 0})</TabsTrigger>
            </TabsList>
            
            <TabsContent value="shortlist">
              <Card>
                <CardHeader>
                  <CardTitle>Shortlisted Directors</CardTitle>
                  <CardDescription>
                    {project.shortlists && project.shortlists.length > 0 
                      ? 'Directors who have been shortlisted for your project'
                      : 'No directors have been shortlisted yet'}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {project.shortlists && project.shortlists.length > 0 ? (
                    <div className="space-y-4">
                      {project.shortlists.map((shortlist) => (
                        <div key={shortlist.id} className="flex items-center justify-between p-4 bg-muted/30 rounded-lg">
                          <div className="flex items-center">
                            <Avatar className="h-10 w-10 mr-4">
                              <AvatarImage src={shortlist.director.user.profileImageUrl || undefined} alt={shortlist.director.user.name} />
                              <AvatarFallback>{getInitials(shortlist.director.user.name)}</AvatarFallback>
                            </Avatar>
                            <div>
                              <p className="font-medium">{shortlist.director.user.name}</p>
                              <p className="text-sm text-muted-foreground">{shortlist.director.location || 'Location not specified'}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <Badge variant="outline" className="bg-blue-100 text-blue-800 border-blue-200">
                              {Math.round(shortlist.matchScore * 100)}% Match
                            </Badge>
                            <Button variant="outline" size="sm" asChild>
                              <Link href={`/directors/${shortlist.director.id}`}>
                                View Profile
                              </Link>
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8">
                      <p className="text-muted-foreground">No directors have been shortlisted for this project yet.</p>
                      {(project.status === 'draft' || project.status === 'matching') && (
                        <Button className="mt-4" onClick={() => setLocation(`/projects/${project.id}/edit`)}>
                          <Pencil className="mr-2 h-4 w-4" /> {project.status === 'draft' ? 'Complete Project Details' : 'Edit Project Details'}
                        </Button>
                      )}
                    </div>
                  )}
                </CardContent>
                {project.shortlists && project.shortlists.length > 0 && project.status === 'shortlisting' && (
                  <CardFooter className="border-t pt-4">
                    <Button asChild>
                      <Link href={`/projects/${project.id}/shortlist`}>
                        Manage Shortlist
                      </Link>
                    </Button>
                  </CardFooter>
                )}
              </Card>
            </TabsContent>
            
            <TabsContent value="treatments">
              <Card>
                <CardHeader>
                  <CardTitle>Treatments</CardTitle>
                  <CardDescription>
                    {project.treatments && project.treatments.length > 0 
                      ? 'Review treatments submitted by directors'
                      : 'No treatments have been submitted yet'}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {project.treatments && project.treatments.length > 0 ? (
                    <div className="space-y-4">
                      {project.treatments.map((treatment) => (
                        <div key={treatment.id} className="p-4 border rounded-lg">
                          <div className="flex items-center justify-between mb-4">
                            <div className="flex items-center">
                              <Avatar className="h-8 w-8 mr-3">
                                <AvatarImage src={treatment.director.user.profileImageUrl || undefined} alt={treatment.director.user.name} />
                                <AvatarFallback>{getInitials(treatment.director.user.name)}</AvatarFallback>
                              </Avatar>
                              <div>
                                <p className="font-medium">{treatment.director.user.name}</p>
                                <p className="text-xs text-muted-foreground">
                                  Submitted {formatDate(new Date(treatment.submittedAt))}
                                </p>
                              </div>
                            </div>
                            <Button variant="outline" size="sm" asChild>
                              <Link href={`/projects/${project.id}/treatments/${treatment.id}`}>
                                View Full Treatment
                              </Link>
                            </Button>
                          </div>
                          <h3 className="font-medium mb-2">{treatment.title}</h3>
                          <p className="text-muted-foreground line-clamp-3">{treatment.content}</p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8">
                      <p className="text-muted-foreground">No treatments have been submitted for this project yet.</p>
                      {project.status === 'selection' && (
                        <p className="mt-2">Directors are currently working on their treatments.</p>
                      )}
                    </div>
                  )}
                </CardContent>
                {project.treatments && project.treatments.length > 0 && project.status === 'selection' && (
                  <CardFooter className="border-t pt-4">
                    <Button asChild>
                      <Link href={`/projects/${project.id}/treatments`}>
                        Review All Treatments
                      </Link>
                    </Button>
                  </CardFooter>
                )}
              </Card>
            </TabsContent>
            
            <TabsContent value="documents">
              <Card>
                <CardHeader>
                  <CardTitle>Project Documents</CardTitle>
                  <CardDescription>
                    {documents && documents.length > 0 
                      ? 'Documents uploaded for this project'
                      : 'No documents have been uploaded yet'}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {documents && documents.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {documents.map((doc: any) => (
                        <div key={doc.id} className="border rounded-lg overflow-hidden hover:shadow-lg transition-shadow">
                          {/* Document Thumbnail */}
                          {doc.fileType === 'application/pdf' && project.thumbnailImageUrl ? (
                            <div className="relative h-40 bg-gray-100">
                              <img 
                                src={project.thumbnailImageUrl} 
                                alt={doc.fileName}
                                className="w-full h-full object-contain"
                              />
                              <div className="absolute top-2 right-2 bg-black/70 text-white text-xs px-2 py-1 rounded">
                                PDF
                              </div>
                            </div>
                          ) : (
                            <div className="h-40 bg-gradient-to-br from-gray-100 to-gray-50 flex items-center justify-center">
                              <svg className="w-16 h-16 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                              </svg>
                            </div>
                          )}
                          
                          {/* Document Info */}
                          <div className="p-4">
                            <h4 className="font-medium text-sm mb-1 truncate">{doc.fileName}</h4>
                            <p className="text-xs text-muted-foreground mb-2">
                              {doc.documentType?.replace('_', ' ').charAt(0).toUpperCase() + doc.documentType?.slice(1).replace('_', ' ')}
                            </p>
                            <div className="flex items-center justify-between">
                              <span className="text-xs text-muted-foreground">
                                {(doc.fileSize / 1024).toFixed(1)} KB
                              </span>
                              <Button 
                                variant="ghost" 
                                size="sm"
                                className="h-7 text-xs"
                                onClick={() => window.open(doc.filePath, '_blank')}
                              >
                                <ExternalLink className="h-3 w-3 mr-1" />
                                View
                              </Button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8">
                      <p className="text-muted-foreground">No documents have been uploaded for this project.</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
        
        <div>
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>Project Status</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-col space-y-2">
                <div className="flex items-center">
                  <div className={`mr-3 h-2.5 w-2.5 rounded-full ${project.status === 'draft' ? 'bg-primary' : 'bg-muted'}`}></div>
                  <span className={`font-medium ${project.status === 'draft' ? 'text-primary' : ''}`}>Draft</span>
                </div>
                <div className="flex items-center">
                  <div className={`mr-3 h-2.5 w-2.5 rounded-full ${project.status === 'matching' ? 'bg-primary' : 'bg-muted'}`}></div>
                  <span className={`font-medium ${project.status === 'matching' ? 'text-primary' : ''}`}>Talent Matching</span>
                </div>
                <div className="flex items-center">
                  <div className={`mr-3 h-2.5 w-2.5 rounded-full ${project.status === 'shortlisting' ? 'bg-primary' : 'bg-muted'}`}></div>
                  <span className={`font-medium ${project.status === 'shortlisting' ? 'text-primary' : ''}`}>Shortlisting</span>
                </div>
                <div className="flex items-center">
                  <div className={`mr-3 h-2.5 w-2.5 rounded-full ${project.status === 'selection' ? 'bg-primary' : 'bg-muted'}`}></div>
                  <span className={`font-medium ${project.status === 'selection' ? 'text-primary' : ''}`}>Talent Selection</span>
                </div>
                <div className="flex items-center">
                  <div className={`mr-3 h-2.5 w-2.5 rounded-full ${project.status === 'completed' ? 'bg-primary' : 'bg-muted'}`}></div>
                  <span className={`font-medium ${project.status === 'completed' ? 'text-primary' : ''}`}>Completed</span>
                </div>
              </div>
              
              <Separator className="my-4" />
              
              <div className="space-y-3">
                <div>
                  <p className="text-sm font-medium">Directors Shortlisted</p>
                  <p className="text-2xl font-bold">{project.shortlists?.length || 0}</p>
                </div>
                <div>
                  <p className="text-sm font-medium">Treatments Received</p>
                  <p className="text-2xl font-bold">{project.treatments?.length || 0}</p>
                </div>
                {project.deadline && (
                  <div>
                    <p className="text-sm font-medium">Project Deadline</p>
                    <p className="text-lg font-bold">{formatDate(new Date(project.deadline))}</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader>
              <CardTitle>Client</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center">
                <Avatar className="h-10 w-10 mr-4">
                  <AvatarImage 
                    src={project.client?.profileImageUrl || undefined} 
                    alt={project.client?.name || 'Client'} 
                  />
                  <AvatarFallback>{getInitials(project.client?.name || 'Client')}</AvatarFallback>
                </Avatar>
                <div>
                  <p className="font-medium">{project.client?.name || 'Client Name'}</p>
                  <p className="text-sm text-muted-foreground">{project.client?.companyName || 'Company'}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          </div>
        </div>
      </div>
    </ClientLayout>
  );
};

export default ProjectDetailsPage;