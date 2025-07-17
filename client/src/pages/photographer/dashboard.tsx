import React from 'react';
import { useAuth } from '@/lib/auth';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'wouter';
import { 
  Camera, 
  Briefcase, 
  Eye,
  Edit,
  Check,
  X,
  Clock,
  MapPin,
  DollarSign,
  Star,
  Plus
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import PhotographerLayout from '@/components/photographer/layout';
import { PhotographerAgreementBanner } from '@/components/photographer/photographer-agreement-banner';

const PhotographerDashboard: React.FC = () => {
  const { user } = useAuth();

  // Fetch photographer profile
  const { data: photographerProfile, isLoading } = useQuery({
    queryKey: [`/api/photographers/profile/${user?.id}`],
    enabled: !!user?.id,
  });

  const photographerId = photographerProfile?.id;

  // Fetch portfolio items
  const { data: portfolioItems } = useQuery({
    queryKey: [`/api/photographers/${photographerId}/portfolio`],
    enabled: !!photographerId,
  });

  // Fetch recent projects (mock for now)
  const { data: recentProjects } = useQuery({
    queryKey: [`/api/photographers/${photographerId}/projects/recent`],
    enabled: !!photographerId,
  });

  // Fetch job opportunities (mock for now)
  const { data: jobOpportunities } = useQuery({
    queryKey: [`/api/photographers/${photographerId}/opportunities`],
    enabled: !!photographerId,
  });

  if (isLoading) {
    return (
      <PhotographerLayout>
        <div className="flex items-center justify-center h-96">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary"></div>
        </div>
      </PhotographerLayout>
    );
  }

  // Status checks
  const safeProfile = photographerProfile || {};
  const safePortfolio = Array.isArray(portfolioItems?.portfolioItems) ? portfolioItems.portfolioItems : [];
  const safeProjects = Array.isArray(recentProjects) ? recentProjects : [];
  const safeOpportunities = Array.isArray(jobOpportunities) ? jobOpportunities : [];

  // Profile completion checks
  const profileComplete = safeProfile.bio && safeProfile.location && safeProfile.specialty && safeProfile.dayRate;
  const portfolioComplete = safePortfolio.length >= 3;
  const agreementComplete = safeProfile.agreementAccepted;

  const StatusCheck = ({ label, complete, description, actionHref, actionText }: { 
    label: string; 
    complete: boolean; 
    description: string; 
    actionHref?: string; 
    actionText?: string;
  }) => (
    <div className="flex items-center space-x-3 p-2 rounded-lg hover:bg-gray-50">
      <div className={`w-5 h-5 rounded-full flex items-center justify-center ${complete ? 'bg-green-500' : 'bg-red-500'}`}>
        {complete ? <Check className="w-3 h-3 text-white" /> : <X className="w-3 h-3 text-white" />}
      </div>
      <div className="flex-1">
        <div className="font-medium text-sm">{label}</div>
        <div className="text-xs text-gray-600">{description}</div>
        {!complete && actionHref && actionText && (
          <Link href={actionHref}>
            <Button variant="link" size="sm" className="h-auto p-0 text-xs text-blue-600 hover:text-blue-800">
              {actionText} →
            </Button>
          </Link>
        )}
      </div>
    </div>
  );

  return (
    <PhotographerLayout>
      <div className="max-w-7xl mx-auto px-4 py-6">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold">Welcome back, {safeProfile.name || user?.name}</h1>
          <p className="text-gray-600">Your photography dashboard</p>
        </div>

        {/* Agreement Banner */}
        <PhotographerAgreementBanner />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column - Status Checks */}
          <div className="lg:col-span-1">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg flex items-center">
                  <Camera className="w-5 h-5 mr-2" />
                  Profile Status
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-1">
                <StatusCheck 
                  label="Profile Complete" 
                  complete={profileComplete}
                  description={profileComplete ? "All required fields filled" : "Missing bio, location, specialty, or rate"}
                  actionHref="/photographer/profile/edit"
                  actionText="Edit Profile"
                />
                <StatusCheck 
                  label="Portfolio Ready" 
                  complete={portfolioComplete}
                  description={portfolioComplete ? `${safePortfolio.length} items` : "Need at least 3 portfolio items"}
                  actionHref="/photographer/portfolio/add"
                  actionText="Add Work"
                />
                <StatusCheck 
                  label="Agreement Signed" 
                  complete={agreementComplete}
                  description={agreementComplete ? "Legal agreement completed" : "Agreement signature required"}
                  actionHref="#"
                  actionText="Sign Agreement"
                />
              </CardContent>
            </Card>

            {/* Quick Actions */}
            <Card className="mt-4">
              <CardHeader className="pb-3">
                <CardTitle className="text-lg">Quick Actions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <Link href="/photographer/portfolio">
                  <Button variant="outline" className="w-full justify-start">
                    <Eye className="w-4 h-4 mr-2" />
                    View Portfolio
                  </Button>
                </Link>
                <Link href="/photographer/portfolio/add">
                  <Button variant="outline" className="w-full justify-start">
                    <Plus className="w-4 h-4 mr-2" />
                    Add Work
                  </Button>
                </Link>
                <Link href="/photographer/profile/edit">
                  <Button variant="outline" className="w-full justify-start">
                    <Edit className="w-4 h-4 mr-2" />
                    Edit Profile
                  </Button>
                </Link>
              </CardContent>
            </Card>
          </div>

          {/* Right Column - Job Opportunities & Projects */}
          <div className="lg:col-span-2 space-y-6">
            {/* Job Opportunities */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg flex items-center">
                  <Briefcase className="w-5 h-5 mr-2" />
                  New Opportunities
                  <Badge variant="secondary" className="ml-2">{safeOpportunities.length}</Badge>
                </CardTitle>
              </CardHeader>
              <CardContent>
                {safeOpportunities.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    <Briefcase className="w-8 h-8 mx-auto mb-2 opacity-50" />
                    <p>No new opportunities available</p>
                    <p className="text-sm">Complete your profile to receive more matches</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {safeOpportunities.map((opportunity: any, index: number) => (
                      <div key={index} className="border rounded-lg p-4 hover:bg-gray-50">
                        <div className="flex justify-between items-start mb-2">
                          <h4 className="font-medium">{opportunity.title}</h4>
                          <Badge variant="outline">{opportunity.budget}</Badge>
                        </div>
                        <p className="text-sm text-gray-600 mb-2">{opportunity.description}</p>
                        <div className="flex items-center text-xs text-gray-500 space-x-4">
                          <span className="flex items-center">
                            <MapPin className="w-3 h-3 mr-1" />
                            {opportunity.location}
                          </span>
                          <span className="flex items-center">
                            <Clock className="w-3 h-3 mr-1" />
                            {opportunity.deadline}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Current Projects */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg flex items-center">
                  <Camera className="w-5 h-5 mr-2" />
                  Current Projects
                  <Badge variant="secondary" className="ml-2">{safeProjects.length}</Badge>
                </CardTitle>
              </CardHeader>
              <CardContent>
                {safeProjects.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    <Camera className="w-8 h-8 mx-auto mb-2 opacity-50" />
                    <p>No active projects</p>
                    <p className="text-sm">New projects will appear here when assigned</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {safeProjects.map((project: any, index: number) => (
                      <div key={index} className="border rounded-lg p-4 hover:bg-gray-50">
                        <div className="flex justify-between items-start mb-2">
                          <h4 className="font-medium">{project.title}</h4>
                          <Badge variant={project.status === 'active' ? 'default' : 'secondary'}>
                            {project.status}
                          </Badge>
                        </div>
                        <p className="text-sm text-gray-600 mb-2">{project.description}</p>
                        <div className="flex items-center text-xs text-gray-500 space-x-4">
                          <span className="flex items-center">
                            <DollarSign className="w-3 h-3 mr-1" />
                            {project.budget}
                          </span>
                          <span className="flex items-center">
                            <Clock className="w-3 h-3 mr-1" />
                            Due {project.deadline}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Portfolio Preview */}
        <Card className="mt-6">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg flex items-center justify-between">
              <span className="flex items-center">
                <Camera className="w-5 h-5 mr-2" />
                Portfolio Preview
              </span>
              <Link href="/photographer/portfolio">
                <Button variant="outline" size="sm">
                  <Eye className="w-4 h-4 mr-2" />
                  View All
                </Button>
              </Link>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {safePortfolio.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <Camera className="w-8 h-8 mx-auto mb-2 opacity-50" />
                <p>No portfolio items yet</p>
                <Link href="/photographer/portfolio/add">
                  <Button variant="outline" size="sm" className="mt-2">
                    <Plus className="w-4 h-4 mr-2" />
                    Add Your First Work
                  </Button>
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {safePortfolio.slice(0, 4).map((item: any) => (
                  <div key={item.id} className="relative group">
                    <div className="aspect-square bg-gray-100 rounded-lg overflow-hidden">
                      {item.imageUrl ? (
                        <img 
                          src={item.imageUrl} 
                          alt={item.title}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <Camera className="w-8 h-8 text-gray-400" />
                        </div>
                      )}
                      {item.featured && (
                        <div className="absolute top-2 right-2">
                          <Star className="w-4 h-4 text-yellow-500 fill-current" />
                        </div>
                      )}
                    </div>
                    <div className="mt-2">
                      <h4 className="font-medium text-sm truncate">{item.title}</h4>
                      <p className="text-xs text-gray-600 truncate">{item.category}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </PhotographerLayout>
  );
};

export default PhotographerDashboard;