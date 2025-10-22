import React from "react";
import { useParams } from "wouter";
import { useQuery } from "@tanstack/react-query";
import AdminLayout from "@/components/admin/layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ArrowLeft, Edit, MapPin, Globe, Mail, User, Shield, Clock } from "lucide-react";
import { Link } from "wouter";

interface UserDetail {
  id: number;
  name: string;
  email: string;
  role: string;
  status: string;
  verified: boolean;
  createdAt: string;
  profileImageUrl?: string;
  // Role-specific profile data
  clientProfile?: {
    id: number;
    companyName: string;
    industry: string;
    website: string;
    bio: string;
    location: string;
  };
  directorProfile?: {
    id: number;
    bio: string;
    location: string;
    website: string;
    experienceLevel: string;
    availableForWork: boolean;
  };
  photographerProfile?: {
    id: number;
    bio: string;
    location: string;
    specialty: string[];
    experienceLevel: string;
    dayRate: number;
  };
  editorProfile?: {
    id: number;
    bio: string;
    location: string;
    specialty: string[];
    experienceLevel: string;
    dayRate: number;
  };
  creatorProfile?: {
    id: number;
    displayName: string;
    bio: string;
    location: string;
    website: string;
    contentNiche: string[];
  };
}

export default function AdminUserDetail() {
  const { id } = useParams<{ id: string }>();
  
  const { data: user, isLoading } = useQuery<UserDetail>({
    queryKey: [`/api/admin/users/${id}`],
    enabled: !!id,
  });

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

  if (!user) {
    return (
      <AdminLayout>
        <div className="space-y-6">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-gray-900 mb-4">User Not Found</h1>
            <p className="text-gray-600 mb-4">The user you're looking for doesn't exist.</p>
            <Link href="/admin">
              <Button variant="outline">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Dashboard
              </Button>
            </Link>
          </div>
        </div>
      </AdminLayout>
    );
  }

  const getRoleSpecificEditPath = (role: string, userId: number) => {
    switch (role) {
      case 'director':
        return `/admin/directors/${userId}/edit`;
      case 'photographer':
        return `/admin/photographers/${userId}/edit`;
      case 'editor':
        return `/admin/editors/${userId}/edit`;
      case 'client':
        return `/admin/clients/${userId}/edit`;
      case 'creator':
        return `/admin/creators`;
      default:
        return null;
    }
  };

  const canEditProfile = (role: string) => {
    return ['director', 'photographer', 'editor', 'client'].includes(role);
  };

  const getRoleSpecificProfile = (user: UserDetail) => {
    switch (user.role) {
      case 'client':
        return user.clientProfile;
      case 'director':
        return user.directorProfile;
      case 'photographer':
        return user.photographerProfile;
      case 'editor':
        return user.editorProfile;
      case 'creator':
        return user.creatorProfile;
      default:
        return null;
    }
  };

  const profile = getRoleSpecificProfile(user);

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <Link href="/admin">
              <Button variant="outline" size="sm">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Dashboard
              </Button>
            </Link>
            <div>
              <h1 className="text-3xl font-bold text-gray-900">{user.name}</h1>
              <p className="text-gray-600">User Profile Details</p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <Badge variant={user.status === 'active' ? 'default' : 'secondary'}>
              {user.status}
            </Badge>
            <Badge variant={user.verified ? 'default' : 'destructive'}>
              {user.verified ? 'Verified' : 'Unverified'}
            </Badge>
            {canEditProfile(user.role) && (
              <Link href={getRoleSpecificEditPath(user.role, user.id)!}>
                <Button>
                  <Edit className="w-4 h-4 mr-2" />
                  Edit Profile
                </Button>
              </Link>
            )}
            {!canEditProfile(user.role) && (
              <Button disabled variant="outline">
                <Edit className="w-4 h-4 mr-2" />
                View Only
              </Button>
            )}
          </div>
        </div>

        {/* User Overview Card */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-4">
              <Avatar className="h-16 w-16">
                {user.profileImageUrl && (
                  <AvatarImage src={user.profileImageUrl} alt={user.name} />
                )}
                <AvatarFallback className="text-lg">
                  {user.name?.split(' ').map(n => n[0]).join('').toUpperCase() || 'U'}
                </AvatarFallback>
              </Avatar>
              <div>
                <h2 className="text-2xl font-bold">{user.name}</h2>
                <p className="text-muted-foreground flex items-center">
                  <Mail className="w-4 h-4 mr-1" />
                  {user.email}
                </p>
              </div>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="flex items-center space-x-2">
                <User className="w-4 h-4 text-muted-foreground" />
                <div>
                  <p className="text-sm font-medium">Role</p>
                  <p className="text-sm text-muted-foreground capitalize">{user.role}</p>
                </div>
              </div>
              <div className="flex items-center space-x-2">
                <Shield className="w-4 h-4 text-muted-foreground" />
                <div>
                  <p className="text-sm font-medium">Status</p>
                  <p className="text-sm text-muted-foreground capitalize">{user.status}</p>
                </div>
              </div>
              <div className="flex items-center space-x-2">
                <Clock className="w-4 h-4 text-muted-foreground" />
                <div>
                  <p className="text-sm font-medium">Joined</p>
                  <p className="text-sm text-muted-foreground">
                    {new Date(user.createdAt).toLocaleDateString()}
                  </p>
                </div>
              </div>
              <div className="flex items-center space-x-2">
                <Mail className="w-4 h-4 text-muted-foreground" />
                <div>
                  <p className="text-sm font-medium">Verification</p>
                  <p className="text-sm text-muted-foreground">
                    {user.verified ? 'Verified' : 'Pending'}
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Profile Details */}
        {profile && (
          <Card>
            <CardHeader>
              <CardTitle>Profile Information</CardTitle>
              <CardDescription>
                {user.role === 'client' ? 'Company and business details' : 
                 user.role === 'creator' ? 'Creator profile and content details' :
                 'Professional profile information'}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {user.role === 'client' && user.clientProfile && (
                  <>
                    <div>
                      <p className="text-sm font-medium mb-1">Company</p>
                      <p className="text-sm text-muted-foreground">
                        {user.clientProfile.companyName || 'Not specified'}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm font-medium mb-1">Industry</p>
                      <p className="text-sm text-muted-foreground">
                        {user.clientProfile.industry || 'Not specified'}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm font-medium mb-1">Location</p>
                      <p className="text-sm text-muted-foreground flex items-center">
                        <MapPin className="w-3 h-3 mr-1" />
                        {user.clientProfile.location || 'Not specified'}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm font-medium mb-1">Website</p>
                      <p className="text-sm text-muted-foreground flex items-center">
                        <Globe className="w-3 h-3 mr-1" />
                        {user.clientProfile.website || 'Not specified'}
                      </p>
                    </div>
                    {user.clientProfile.bio && (
                      <div className="md:col-span-2">
                        <p className="text-sm font-medium mb-1">About</p>
                        <p className="text-sm text-muted-foreground">
                          {user.clientProfile.bio}
                        </p>
                      </div>
                    )}
                  </>
                )}

                {user.role === 'creator' && user.creatorProfile && (
                  <>
                    <div>
                      <p className="text-sm font-medium mb-1">Display Name</p>
                      <p className="text-sm text-muted-foreground">
                        {user.creatorProfile.displayName || 'Not specified'}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm font-medium mb-1">Location</p>
                      <p className="text-sm text-muted-foreground flex items-center">
                        <MapPin className="w-3 h-3 mr-1" />
                        {user.creatorProfile.location || 'Not specified'}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm font-medium mb-1">Website</p>
                      <p className="text-sm text-muted-foreground flex items-center">
                        <Globe className="w-3 h-3 mr-1" />
                        {user.creatorProfile.website || 'Not specified'}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm font-medium mb-1">Content Niche</p>
                      <div className="flex flex-wrap gap-1">
                        {user.creatorProfile.contentNiche?.length > 0 ? 
                          user.creatorProfile.contentNiche.map((niche, index) => (
                            <Badge key={index} variant="outline" className="text-xs">
                              {niche}
                            </Badge>
                          )) : 
                          <p className="text-sm text-muted-foreground">Not specified</p>
                        }
                      </div>
                    </div>
                    {user.creatorProfile.bio && (
                      <div className="md:col-span-2">
                        <p className="text-sm font-medium mb-1">Bio</p>
                        <p className="text-sm text-muted-foreground">
                          {user.creatorProfile.bio}
                        </p>
                      </div>
                    )}
                  </>
                )}

                {(user.role === 'director' || user.role === 'photographer' || user.role === 'editor') && (
                  <>
                    <div>
                      <p className="text-sm font-medium mb-1">Location</p>
                      <p className="text-sm text-muted-foreground flex items-center">
                        <MapPin className="w-3 h-3 mr-1" />
                        {(profile as any)?.location || 'Not specified'}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm font-medium mb-1">Experience Level</p>
                      <p className="text-sm text-muted-foreground">
                        {(profile as any)?.experienceLevel || 'Not specified'}
                      </p>
                    </div>
                    {(profile as any)?.website && (
                      <div>
                        <p className="text-sm font-medium mb-1">Website</p>
                        <p className="text-sm text-muted-foreground flex items-center">
                          <Globe className="w-3 h-3 mr-1" />
                          {(profile as any).website}
                        </p>
                      </div>
                    )}
                    {(user.role === 'photographer' || user.role === 'editor') && (profile as any)?.dayRate && (
                      <div>
                        <p className="text-sm font-medium mb-1">Day Rate</p>
                        <p className="text-sm text-muted-foreground">
                          ${(profile as any).dayRate.toLocaleString()}
                        </p>
                      </div>
                    )}
                    {(profile as any)?.bio && (
                      <div className="md:col-span-2">
                        <p className="text-sm font-medium mb-1">Bio</p>
                        <p className="text-sm text-muted-foreground">
                          {(profile as any).bio}
                        </p>
                      </div>
                    )}
                  </>
                )}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </AdminLayout>
  );
}