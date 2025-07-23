import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Calendar, Clock, MapPin, DollarSign, User, Building2 } from 'lucide-react';
import PhotographerLayout from '@/components/photographer/layout';
import { Skeleton } from '@/components/ui/skeleton';

interface ProjectInvitation {
  id: number;
  projectId: number;
  projectTitle: string;
  projectDescription: string;
  clientName: string;
  clientCompany: string;
  location: string;
  shootDate: string;
  budget: string;
  projectType: string;
  status: 'pending' | 'accepted' | 'declined' | 'completed';
  invitedAt: string;
  responseDeadline: string;
}

const PhotographerProjectsPage = () => {
  const { data: photographer } = useQuery({
    queryKey: ['/api/photographer/profile/current'],
  });

  const { data: projectInvitations = [], isLoading } = useQuery({
    queryKey: [`/api/photographers/${photographer?.id}/project-invitations`],
    enabled: !!photographer?.id
  });

  const { data: recentProjects = [] } = useQuery({
    queryKey: [`/api/photographers/${photographer?.id}/projects/recent`],
    enabled: !!photographer?.id
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'accepted': return 'bg-green-100 text-green-800';
      case 'declined': return 'bg-red-100 text-red-800';
      case 'completed': return 'bg-blue-100 text-blue-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const handleResponseToInvitation = async (invitationId: number, response: 'accept' | 'decline') => {
    try {
      const result = await fetch(`/api/photographers/project-invitations/${invitationId}/response`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ response })
      });

      if (result.ok) {
        // Refresh project invitations
        window.location.reload();
      }
    } catch (error) {
      console.error('Failed to respond to invitation:', error);
    }
  };

  if (isLoading) {
    return (
      <PhotographerLayout>
        <div className="space-y-6">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">My Projects</h1>
            <p className="text-muted-foreground">Manage your project invitations and track completed work</p>
          </div>
          
          <div className="grid gap-6">
            <Skeleton className="h-32" />
            <Skeleton className="h-32" />
            <Skeleton className="h-32" />
          </div>
        </div>
      </PhotographerLayout>
    );
  }

  return (
    <PhotographerLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold tracking-tight">My Projects</h1>
          <p className="text-muted-foreground">
            Manage your project invitations and track completed work
          </p>
        </div>

        {/* Project Statistics */}
        <div className="grid gap-4 md:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Active Invitations</CardTitle>
              <Clock className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {projectInvitations.filter((inv: ProjectInvitation) => inv.status === 'pending').length}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Accepted Projects</CardTitle>
              <User className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {projectInvitations.filter((inv: ProjectInvitation) => inv.status === 'accepted').length}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Completed Projects</CardTitle>
              <Building2 className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {projectInvitations.filter((inv: ProjectInvitation) => inv.status === 'completed').length}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Invitations</CardTitle>
              <Calendar className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{projectInvitations.length}</div>
            </CardContent>
          </Card>
        </div>

        {/* Active Project Invitations */}
        {projectInvitations.filter((inv: ProjectInvitation) => inv.status === 'pending').length > 0 && (
          <div>
            <h2 className="text-xl font-semibold mb-4">Pending Invitations</h2>
            <div className="space-y-4">
              {projectInvitations
                .filter((inv: ProjectInvitation) => inv.status === 'pending')
                .map((invitation: ProjectInvitation) => (
                <Card key={invitation.id} className="border-l-4 border-l-yellow-400">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div>
                        <CardTitle className="text-lg">{invitation.projectTitle}</CardTitle>
                        <CardDescription className="flex items-center gap-2 mt-1">
                          <Building2 className="h-4 w-4" />
                          {invitation.clientCompany} • {invitation.clientName}
                        </CardDescription>
                      </div>
                      <Badge className={getStatusColor(invitation.status)}>
                        {invitation.status.toUpperCase()}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground mb-4">
                      {invitation.projectDescription}
                    </p>
                    
                    <div className="grid gap-2 md:grid-cols-2 text-sm mb-4">
                      <div className="flex items-center gap-2">
                        <MapPin className="h-4 w-4 text-muted-foreground" />
                        <span>{invitation.location}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Calendar className="h-4 w-4 text-muted-foreground" />
                        <span>Shoot: {new Date(invitation.shootDate).toLocaleDateString()}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <DollarSign className="h-4 w-4 text-muted-foreground" />
                        <span>Budget: {invitation.budget}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4 text-muted-foreground" />
                        <span>Respond by: {new Date(invitation.responseDeadline).toLocaleDateString()}</span>
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <Button 
                        size="sm" 
                        onClick={() => handleResponseToInvitation(invitation.id, 'accept')}
                        className="bg-green-600 hover:bg-green-700"
                      >
                        Accept Invitation
                      </Button>
                      <Button 
                        size="sm" 
                        variant="outline"
                        onClick={() => handleResponseToInvitation(invitation.id, 'decline')}
                      >
                        Decline
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* Recent/Current Projects */}
        <div>
          <h2 className="text-xl font-semibold mb-4">Recent Projects</h2>
          {projectInvitations.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <Building2 className="h-12 w-12 text-muted-foreground mb-4" />
                <h3 className="text-lg font-semibold mb-2">No projects yet</h3>
                <p className="text-muted-foreground text-center">
                  When clients invite you to projects, they'll appear here. Make sure your portfolio is complete to increase your chances of getting invited!
                </p>
                <Button className="mt-4" onClick={() => window.location.href = '/photographer/portfolio'}>
                  View My Portfolio
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {projectInvitations
                .filter((inv: ProjectInvitation) => inv.status !== 'pending')
                .slice(0, 5)
                .map((project: ProjectInvitation) => (
                <Card key={project.id}>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div>
                        <CardTitle className="text-lg">{project.projectTitle}</CardTitle>
                        <CardDescription className="flex items-center gap-2 mt-1">
                          <Building2 className="h-4 w-4" />
                          {project.clientCompany} • {project.clientName}
                        </CardDescription>
                      </div>
                      <Badge className={getStatusColor(project.status)}>
                        {project.status.toUpperCase()}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="grid gap-2 md:grid-cols-3 text-sm">
                      <div className="flex items-center gap-2">
                        <MapPin className="h-4 w-4 text-muted-foreground" />
                        <span>{project.location}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Calendar className="h-4 w-4 text-muted-foreground" />
                        <span>{new Date(project.shootDate).toLocaleDateString()}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <DollarSign className="h-4 w-4 text-muted-foreground" />
                        <span>{project.budget}</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </PhotographerLayout>
  );
};

export default PhotographerProjectsPage;