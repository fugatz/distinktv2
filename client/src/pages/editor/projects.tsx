import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Calendar, Clock, MapPin, DollarSign, User, Building2 } from 'lucide-react';
import EditorLayout from '@/components/editor/layout';
import { Skeleton } from '@/components/ui/skeleton';

interface ProjectInvitation {
  id: number;
  projectId: number;
  projectTitle: string;
  projectDescription: string;
  clientName: string;
  clientCompany: string;
  location: string;
  editDate: string;
  budget: string;
  projectType: string;
  status: 'pending' | 'accepted' | 'declined' | 'completed';
  invitedAt: string;
  responseDeadline: string;
}

const EditorProjectsPage = () => {
  const { data: user } = useQuery({
    queryKey: ['/api/me'],
  });

  const { data: editor } = useQuery({
    queryKey: [`/api/editors/user/${user?.id}`],
    enabled: !!user?.id && (user as any)?.role === 'editor'
  });

  const { data: projectInvitations = [], isLoading } = useQuery({
    queryKey: [`/api/editors/${(editor as any)?.id}/project-invitations`],
    enabled: !!(editor as any)?.id
  });

  const { data: recentProjects = [] } = useQuery({
    queryKey: [`/api/editors/${(editor as any)?.id}/projects/recent`],
    enabled: !!(editor as any)?.id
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
      const result = await fetch(`/api/editors/project-invitations/${invitationId}/response`, {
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
      <EditorLayout>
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
      </EditorLayout>
    );
  }

  return (
    <EditorLayout>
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
                {(projectInvitations as any[]).filter((inv: any) => inv.status === 'pending').length}
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Accepted Projects</CardTitle>
              <Calendar className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {(projectInvitations as any[]).filter((inv: any) => inv.status === 'accepted').length}
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Completed</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {(recentProjects as any[]).filter((proj: any) => proj.status === 'completed').length}
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">This Month</CardTitle>
              <MapPin className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {(projectInvitations as any[]).filter((inv: any) => {
                  const inviteDate = new Date(inv.invitedAt);
                  const now = new Date();
                  return inviteDate.getMonth() === now.getMonth() && inviteDate.getFullYear() === now.getFullYear();
                }).length}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Active Project Invitations */}
        {(projectInvitations as any[]).length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Project Invitations</CardTitle>
              <CardDescription>
                Respond to project invitations from clients
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {(projectInvitations as any[]).map((invitation: ProjectInvitation) => (
                  <div key={invitation.id} className="border rounded-lg p-4 space-y-3">
                    <div className="flex justify-between items-start">
                      <div className="space-y-1">
                        <h3 className="font-semibold">{invitation.projectTitle}</h3>
                        <p className="text-sm text-muted-foreground">{invitation.projectDescription}</p>
                      </div>
                      <Badge className={getStatusColor(invitation.status)}>
                        {invitation.status}
                      </Badge>
                    </div>
                    
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                      <div className="flex items-center gap-2">
                        <User className="h-4 w-4" />
                        <span>{invitation.clientName}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Building2 className="h-4 w-4" />
                        <span>{invitation.clientCompany}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <MapPin className="h-4 w-4" />
                        <span>{invitation.location}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <DollarSign className="h-4 w-4" />
                        <span>{invitation.budget}</span>
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                      <div className="flex items-center gap-2">
                        <Calendar className="h-4 w-4" />
                        <span>Edit Date: {new Date(invitation.editDate).toLocaleDateString()}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4" />
                        <span>Respond by: {new Date(invitation.responseDeadline).toLocaleDateString()}</span>
                      </div>
                    </div>
                    
                    {invitation.status === 'pending' && (
                      <div className="flex gap-2 pt-2">
                        <Button 
                          size="sm" 
                          onClick={() => handleResponseToInvitation(invitation.id, 'accept')}
                          className="bg-green-600 hover:bg-green-700"
                        >
                          Accept
                        </Button>
                        <Button 
                          size="sm" 
                          variant="outline"
                          onClick={() => handleResponseToInvitation(invitation.id, 'decline')}
                        >
                          Decline
                        </Button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Recent Projects */}
        {(recentProjects as any[]).length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Recent Projects</CardTitle>
              <CardDescription>
                Your recently completed editing projects
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {(recentProjects as any[]).map((project: any) => (
                  <div key={project.id} className="border rounded-lg p-4">
                    <div className="flex justify-between items-start mb-2">
                      <h3 className="font-semibold">{project.title}</h3>
                      <Badge className={getStatusColor(project.status)}>
                        {project.status}
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground mb-3">{project.description}</p>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
                      <div className="flex items-center gap-2">
                        <User className="h-4 w-4" />
                        <span>{project.clientName}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <MapPin className="h-4 w-4" />
                        <span>{project.location}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Calendar className="h-4 w-4" />
                        <span>{new Date(project.completedAt).toLocaleDateString()}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Empty States */}
        {(projectInvitations as any[]).length === 0 && (recentProjects as any[]).length === 0 && (
          <Card>
            <CardContent className="text-center py-12">
              <Calendar className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">No projects yet</h3>
              <p className="text-muted-foreground">
                Project invitations will appear here when clients invite you to edit their projects.
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </EditorLayout>
  );
};

export default EditorProjectsPage;