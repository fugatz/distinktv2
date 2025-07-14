import React from "react";
import { useParams } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import AdminLayout from "@/components/admin/layout";
import { 
  User, 
  Mail, 
  MapPin, 
  Calendar, 
  Globe, 
  Users, 
  TrendingUp,
  DollarSign,
  Clock,
  Edit,
  Archive,
  Instagram,
  Youtube,
  Twitter,
  Music2
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { formatCurrency } from "@/lib/utils";

interface CreatorProfile {
  id: number;
  userId: number;
  displayName: string;
  bio: string;
  shortBio: string;
  location: string;
  website: string;
  availableForWork: boolean;
  experienceLevel: string;
  creatorType: string;
  primaryPlatform: string;
  contentNiche: string[];
  totalFollowers: number;
  avgEngagementRate: string;
  turnaroundTime: string;
  responseTime: string;
  baseContentRate: number;
  preferredDealStructure: string;
  languages: string[];
  captionLanguages: string[];
  hasMediaKit: boolean;
  hasRateCard: boolean;
  commercialExperience: boolean;
  traditionalMediaInterest: boolean;
  createdAt: string;
  updatedAt: string;
  // User data
  user?: {
    id: number;
    email: string;
    name: string;
    verified: boolean;
    status: string;
    createdAt: string;
  };
}

const platformIcons = {
  instagram: Instagram,
  youtube: Youtube,
  twitter: Twitter,
  tiktok: Music2,
};

const experienceLevels = {
  beginner: "Beginner",
  intermediate: "Intermediate",
  advanced: "Advanced",
  expert: "Expert"
};

const creatorTypes = {
  content_creator: "Content Creator",
  influencer: "Influencer",
  brand_ambassador: "Brand Ambassador",
  ugc_creator: "UGC Creator"
};

export default function AdminCreatorDetail() {
  const params = useParams();
  const creatorId = params.id;
  const { toast } = useToast();

  const { data: creator, isLoading, error } = useQuery<CreatorProfile>({
    queryKey: [`/api/admin/creators/${creatorId}`],
    enabled: !!creatorId,
  });

  if (isLoading) {
    return (
      <AdminLayout>
        <div className="space-y-6">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-200 rounded w-1/4 mb-4"></div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="h-64 bg-gray-200 rounded"></div>
              <div className="h-64 bg-gray-200 rounded"></div>
            </div>
          </div>
        </div>
      </AdminLayout>
    );
  }

  if (error || !creator) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <h2 className="text-xl font-semibold text-gray-900 mb-2">Creator Not Found</h2>
            <p className="text-gray-600">The creator profile you're looking for doesn't exist.</p>
          </div>
        </div>
      </AdminLayout>
    );
  }

  const PlatformIcon = platformIcons[creator.primaryPlatform as keyof typeof platformIcons] || Globe;

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">{creator.displayName}</h1>
            <p className="text-gray-600 mt-1">Creator Profile Details</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm">
              <Edit className="h-4 w-4 mr-2" />
              Edit Profile
            </Button>
            <Button variant="outline" size="sm">
              <Archive className="h-4 w-4 mr-2" />
              Archive
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Basic Information */}
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="h-5 w-5" />
                Basic Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-500">Display Name</label>
                  <p className="text-gray-900">{creator.displayName}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">Email</label>
                  <p className="text-gray-900 flex items-center gap-1">
                    <Mail className="h-4 w-4" />
                    {creator.user?.email || 'N/A'}
                  </p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">Location</label>
                  <p className="text-gray-900 flex items-center gap-1">
                    <MapPin className="h-4 w-4" />
                    {creator.location || 'Not specified'}
                  </p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">Website</label>
                  <p className="text-gray-900 flex items-center gap-1">
                    <Globe className="h-4 w-4" />
                    {creator.website ? (
                      <a href={creator.website} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">
                        {creator.website}
                      </a>
                    ) : 'Not specified'}
                  </p>
                </div>
              </div>
              
              <Separator />
              
              <div>
                <label className="text-sm font-medium text-gray-500">Bio</label>
                <p className="text-gray-900 mt-1">{creator.bio || 'No bio provided'}</p>
              </div>
            </CardContent>
          </Card>

          {/* Status & Metrics */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5" />
                Status & Metrics
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-500">Available for Work</span>
                <Badge variant={creator.availableForWork ? "default" : "secondary"}>
                  {creator.availableForWork ? 'Available' : 'Unavailable'}
                </Badge>
              </div>
              
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-500">Account Status</span>
                <Badge variant={creator.user?.verified ? "default" : "secondary"}>
                  {creator.user?.verified ? 'Verified' : 'Unverified'}
                </Badge>
              </div>
              
              <Separator />
              
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-500">Total Followers</span>
                  <span className="text-sm font-medium">{creator.totalFollowers?.toLocaleString() || 0}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-500">Engagement Rate</span>
                  <span className="text-sm font-medium">{creator.avgEngagementRate || 'N/A'}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-500">Response Time</span>
                  <span className="text-sm font-medium">{creator.responseTime || 'N/A'}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Creator Details */}
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <PlatformIcon className="h-5 w-5" />
                Creator Details
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-500">Experience Level</label>
                  <p className="text-gray-900">{experienceLevels[creator.experienceLevel as keyof typeof experienceLevels] || creator.experienceLevel}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">Creator Type</label>
                  <p className="text-gray-900">{creatorTypes[creator.creatorType as keyof typeof creatorTypes] || creator.creatorType}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">Primary Platform</label>
                  <p className="text-gray-900 flex items-center gap-1">
                    <PlatformIcon className="h-4 w-4" />
                    {creator.primaryPlatform}
                  </p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">Turnaround Time</label>
                  <p className="text-gray-900 flex items-center gap-1">
                    <Clock className="h-4 w-4" />
                    {creator.turnaroundTime || 'Not specified'}
                  </p>
                </div>
              </div>
              
              <Separator />
              
              <div>
                <label className="text-sm font-medium text-gray-500">Content Niches</label>
                <div className="flex flex-wrap gap-2 mt-2">
                  {creator.contentNiche?.map((niche, index) => (
                    <Badge key={index} variant="outline">{niche}</Badge>
                  ))}
                </div>
              </div>
              
              <div>
                <label className="text-sm font-medium text-gray-500">Languages</label>
                <div className="flex flex-wrap gap-2 mt-2">
                  {creator.languages?.map((lang, index) => (
                    <Badge key={index} variant="outline">{lang}</Badge>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Pricing & Business */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <DollarSign className="h-5 w-5" />
                Pricing & Business
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="text-sm font-medium text-gray-500">Base Content Rate</label>
                <p className="text-gray-900">{creator.baseContentRate ? formatCurrency(creator.baseContentRate) : 'Not specified'}</p>
              </div>
              
              <div>
                <label className="text-sm font-medium text-gray-500">Deal Structure</label>
                <p className="text-gray-900">{creator.preferredDealStructure || 'Not specified'}</p>
              </div>
              
              <Separator />
              
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-500">Has Media Kit</span>
                  <Badge variant={creator.hasMediaKit ? "default" : "secondary"}>
                    {creator.hasMediaKit ? 'Yes' : 'No'}
                  </Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-500">Has Rate Card</span>
                  <Badge variant={creator.hasRateCard ? "default" : "secondary"}>
                    {creator.hasRateCard ? 'Yes' : 'No'}
                  </Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-500">Commercial Experience</span>
                  <Badge variant={creator.commercialExperience ? "default" : "secondary"}>
                    {creator.commercialExperience ? 'Yes' : 'No'}
                  </Badge>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Account Information */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              Account Information
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="text-sm font-medium text-gray-500">User ID</label>
                <p className="text-gray-900">{creator.userId}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-500">Profile ID</label>
                <p className="text-gray-900">{creator.id}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-500">Account Created</label>
                <p className="text-gray-900">{creator.user?.createdAt ? new Date(creator.user.createdAt).toLocaleDateString() : 'N/A'}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}