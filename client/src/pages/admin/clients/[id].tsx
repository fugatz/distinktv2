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
  Building, 
  Phone,
  Users,
  DollarSign,
  Edit,
  Archive,
  ExternalLink
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { formatCurrency } from "@/lib/utils";

interface ClientProfile {
  id: number;
  userId: number;
  companyName: string;
  industry: string;
  companySize: string;
  website: string;
  phone: string;
  address: string;
  city: string;
  country: string;
  description: string;
  budget: number;
  projectTypes: string[];
  preferredCommunication: string;
  timezone: string;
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

const companySizes = {
  startup: "Startup (1-10 employees)",
  small: "Small (11-50 employees)",
  medium: "Medium (51-200 employees)",
  large: "Large (201-1000 employees)",
  enterprise: "Enterprise (1000+ employees)"
};

const industries = {
  technology: "Technology",
  finance: "Finance",
  healthcare: "Healthcare",
  retail: "Retail",
  manufacturing: "Manufacturing",
  education: "Education",
  entertainment: "Entertainment",
  automotive: "Automotive",
  real_estate: "Real Estate",
  consulting: "Consulting",
  other: "Other"
};

export default function AdminClientDetail() {
  const params = useParams();
  const clientId = params.id;
  const { toast } = useToast();

  const { data: client, isLoading, error } = useQuery<ClientProfile>({
    queryKey: [`/api/admin/clients/${clientId}`],
    enabled: !!clientId,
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

  if (error || !client) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <h2 className="text-xl font-semibold text-gray-900 mb-2">Client Not Found</h2>
            <p className="text-gray-600">The client profile you're looking for doesn't exist.</p>
          </div>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">{client.companyName}</h1>
            <p className="text-gray-600 mt-1">Client Profile Details</p>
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
          {/* Company Information */}
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Building className="h-5 w-5" />
                Company Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-500">Company Name</label>
                  <p className="text-gray-900">{client.companyName}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">Industry</label>
                  <p className="text-gray-900">{industries[client.industry as keyof typeof industries] || client.industry}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">Company Size</label>
                  <p className="text-gray-900">{companySizes[client.companySize as keyof typeof companySizes] || client.companySize}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">Website</label>
                  <p className="text-gray-900 flex items-center gap-1">
                    <Globe className="h-4 w-4" />
                    {client.website ? (
                      <a href={client.website} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline flex items-center gap-1">
                        {client.website}
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    ) : 'Not specified'}
                  </p>
                </div>
              </div>
              
              <Separator />
              
              <div>
                <label className="text-sm font-medium text-gray-500">Company Description</label>
                <p className="text-gray-900 mt-1">{client.description || 'No description provided'}</p>
              </div>
            </CardContent>
          </Card>

          {/* Contact & Status */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="h-5 w-5" />
                Contact & Status
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="text-sm font-medium text-gray-500">Contact Person</label>
                <p className="text-gray-900">{client.user?.name || 'Not specified'}</p>
              </div>
              
              <div>
                <label className="text-sm font-medium text-gray-500">Email</label>
                <p className="text-gray-900 flex items-center gap-1">
                  <Mail className="h-4 w-4" />
                  {client.user?.email || 'Not specified'}
                </p>
              </div>
              
              <div>
                <label className="text-sm font-medium text-gray-500">Phone</label>
                <p className="text-gray-900 flex items-center gap-1">
                  <Phone className="h-4 w-4" />
                  {client.phone || 'Not specified'}
                </p>
              </div>
              
              <Separator />
              
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-500">Account Status</span>
                <Badge variant={client.user?.verified ? "default" : "secondary"}>
                  {client.user?.verified ? 'Verified' : 'Unverified'}
                </Badge>
              </div>
              
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-500">User Status</span>
                <Badge variant={client.user?.status === 'active' ? "default" : "secondary"}>
                  {client.user?.status || 'Unknown'}
                </Badge>
              </div>
            </CardContent>
          </Card>

          {/* Location Information */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MapPin className="h-5 w-5" />
                Location Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="text-sm font-medium text-gray-500">Address</label>
                <p className="text-gray-900">{client.address || 'Not specified'}</p>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-500">City</label>
                  <p className="text-gray-900">{client.city || 'Not specified'}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">Country</label>
                  <p className="text-gray-900">{client.country || 'Not specified'}</p>
                </div>
              </div>
              
              <div>
                <label className="text-sm font-medium text-gray-500">Timezone</label>
                <p className="text-gray-900">{client.timezone || 'Not specified'}</p>
              </div>
            </CardContent>
          </Card>

          {/* Project Preferences */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <DollarSign className="h-5 w-5" />
                Project Preferences
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="text-sm font-medium text-gray-500">Typical Budget</label>
                <p className="text-gray-900">{client.budget ? formatCurrency(client.budget) : 'Not specified'}</p>
              </div>
              
              <div>
                <label className="text-sm font-medium text-gray-500">Project Types</label>
                <div className="flex flex-wrap gap-2 mt-2">
                  {client.projectTypes?.map((type, index) => (
                    <Badge key={index} variant="outline">{type}</Badge>
                  ))}
                </div>
              </div>
              
              <div>
                <label className="text-sm font-medium text-gray-500">Preferred Communication</label>
                <p className="text-gray-900">{client.preferredCommunication || 'Not specified'}</p>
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
                <p className="text-gray-900">{client.userId}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-500">Client Profile ID</label>
                <p className="text-gray-900">{client.id}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-500">Account Created</label>
                <p className="text-gray-900">{client.user?.createdAt ? new Date(client.user.createdAt).toLocaleDateString() : 'N/A'}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}