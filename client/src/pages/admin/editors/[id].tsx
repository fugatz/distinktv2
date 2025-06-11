import { useParams } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { 
  Edit3, 
  MapPin, 
  Globe, 
  DollarSign, 
  Calendar,
  Star,
  Briefcase,
  Camera,
  Video,
  Award,
  Users,
  ArrowLeft
} from "lucide-react";

export default function AdminEditorDetail() {
  const params = useParams();
  const editorId = params.id;

  const { data: editor, isLoading, error } = useQuery({
    queryKey: [`/api/admin/editors/${editorId}`],
  });

  if (isLoading) {
    return (
      <div className="container mx-auto p-6">
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-gray-200 rounded w-1/4"></div>
          <div className="h-32 bg-gray-200 rounded"></div>
          <div className="h-64 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  if (error || !editor) {
    return (
      <div className="container mx-auto p-6">
        <div className="text-center py-12">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Editor Not Found</h2>
          <p className="text-gray-600 mb-6">The editor you're trying to view doesn't exist.</p>
          <Link href="/admin/editors">
            <Button variant="outline">Back to Editors</Button>
          </Link>
        </div>
      </div>
    );
  }

  const getInitials = (name: string) => {
    if (!name) return 'E';
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase();
  };

  const formatCurrency = (amount: number | null) => {
    if (!amount) return 'Not specified';
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
    }).format(amount);
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <Link href="/admin/editors">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Editors
            </Button>
          </Link>
          <h1 className="text-3xl font-bold">Editor Details</h1>
        </div>
        <div className="flex space-x-2">
          <Link href={`/admin/editors/${editorId}/edit`}>
            <Button>
              <Edit3 className="h-4 w-4 mr-2" />
              Edit Editor
            </Button>
          </Link>
        </div>
      </div>

      {/* Editor Profile Overview */}
      <Card>
        <CardHeader>
          <div className="flex items-start space-x-4">
            <Avatar className="h-16 w-16">
              <AvatarImage src={editor.profileImageUrl} alt={editor.name} />
              <AvatarFallback className="text-lg">
                {getInitials(editor.name)}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1">
              <div className="flex items-center space-x-3 mb-2">
                <CardTitle className="text-2xl">{editor.name}</CardTitle>
                <Badge variant={editor.verified ? "default" : "secondary"}>
                  {editor.verified ? "Verified" : "Unverified"}
                </Badge>
                <Badge variant={editor.status === 'active' ? "default" : "destructive"}>
                  {editor.status}
                </Badge>
              </div>
              <div className="flex items-center space-x-4 text-sm text-gray-600">
                <span className="flex items-center">
                  <Users className="h-4 w-4 mr-1" />
                  {editor.role}
                </span>
                <span>{editor.email}</span>
                <span>Joined {new Date(editor.createdAt).toLocaleDateString()}</span>
              </div>
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* Detailed Information Tabs */}
      <Tabs defaultValue="profile" className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="profile">Profile</TabsTrigger>
          <TabsTrigger value="portfolio">Portfolio</TabsTrigger>
          <TabsTrigger value="projects">Projects</TabsTrigger>
          <TabsTrigger value="settings">Settings</TabsTrigger>
        </TabsList>

        <TabsContent value="profile" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Basic Information */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Briefcase className="h-5 w-5 mr-2" />
                  Professional Information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-gray-700">Bio</label>
                  <p className="mt-1 text-sm text-gray-900">
                    {editor.bio || 'No bio provided'}
                  </p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700">Experience Level</label>
                  <p className="mt-1 text-sm text-gray-900">
                    {editor.experienceLevel || 'Not specified'}
                  </p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700">Editing Style</label>
                  <p className="mt-1 text-sm text-gray-900">
                    {editor.editingStyle || 'Not specified'}
                  </p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700">Software Proficiency</label>
                  <div className="mt-1">
                    {editor.softwareProficiency && Array.isArray(editor.softwareProficiency) ? (
                      <div className="flex flex-wrap gap-1">
                        {editor.softwareProficiency.map((software: string, index: number) => (
                          <Badge key={index} variant="outline">{software}</Badge>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-gray-900">Not specified</p>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Location & Availability */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <MapPin className="h-5 w-5 mr-2" />
                  Location & Availability
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-gray-700">Location</label>
                  <p className="mt-1 text-sm text-gray-900">
                    {editor.location || 'Not specified'}
                  </p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700">Available for Work</label>
                  <p className="mt-1">
                    <Badge variant={editor.availableForWork ? "default" : "secondary"}>
                      {editor.availableForWork ? "Available" : "Not Available"}
                    </Badge>
                  </p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700">Day Rate</label>
                  <p className="mt-1 text-sm text-gray-900">
                    {formatCurrency(editor.dayRate)}
                  </p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700">Remote Work</label>
                  <p className="mt-1">
                    <Badge variant={editor.remoteWorkCapable ? "default" : "secondary"}>
                      {editor.remoteWorkCapable ? "Remote Capable" : "On-site Only"}
                    </Badge>
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Technical Skills */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Video className="h-5 w-5 mr-2" />
                  Technical Skills
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-gray-700">Project Types</label>
                  <div className="mt-1">
                    {editor.projectTypes && Array.isArray(editor.projectTypes) ? (
                      <div className="flex flex-wrap gap-1">
                        {editor.projectTypes.map((type: string, index: number) => (
                          <Badge key={index} variant="outline">{type}</Badge>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-gray-900">Not specified</p>
                    )}
                  </div>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700">Technical Specialties</label>
                  <div className="mt-1">
                    {editor.technicalSpecialties && Array.isArray(editor.technicalSpecialties) ? (
                      <div className="flex flex-wrap gap-1">
                        {editor.technicalSpecialties.map((specialty: string, index: number) => (
                          <Badge key={index} variant="outline">{specialty}</Badge>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-gray-900">Not specified</p>
                    )}
                  </div>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700">Color Grading</label>
                  <p className="mt-1">
                    <Badge variant={editor.colorGradingCapable ? "default" : "secondary"}>
                      {editor.colorGradingCapable ? "Capable" : "Not Available"}
                    </Badge>
                  </p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700">Motion Graphics</label>
                  <p className="mt-1">
                    <Badge variant={editor.motionGraphicsCapable ? "default" : "secondary"}>
                      {editor.motionGraphicsCapable ? "Capable" : "Not Available"}
                    </Badge>
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Contact & Links */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Globe className="h-5 w-5 mr-2" />
                  Contact & Links
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-gray-700">Website</label>
                  <p className="mt-1 text-sm text-gray-900">
                    {editor.website ? (
                      <a 
                        href={editor.website} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="text-blue-600 hover:underline"
                      >
                        {editor.website}
                      </a>
                    ) : (
                      'Not provided'
                    )}
                  </p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700">Portfolio URLs</label>
                  <div className="mt-1">
                    {editor.portfolioUrls && Array.isArray(editor.portfolioUrls) && editor.portfolioUrls.length > 0 ? (
                      <div className="space-y-1">
                        {editor.portfolioUrls.map((url: string, index: number) => (
                          <a 
                            key={index}
                            href={url} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="block text-sm text-blue-600 hover:underline"
                          >
                            {url}
                          </a>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-gray-900">No portfolio URLs provided</p>
                    )}
                  </div>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700">Reel URL</label>
                  <p className="mt-1 text-sm text-gray-900">
                    {editor.reelUrl ? (
                      <a 
                        href={editor.reelUrl} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="text-blue-600 hover:underline"
                      >
                        {editor.reelUrl}
                      </a>
                    ) : (
                      'Not provided'
                    )}
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="portfolio" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Portfolio</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-600">Portfolio items will be displayed here when implemented.</p>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="projects" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Project History</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-600">Project history will be displayed here when implemented.</p>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="settings" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Account Settings</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-gray-700">Account Status</label>
                  <p className="mt-1">
                    <Badge variant={editor.status === 'active' ? "default" : "destructive"}>
                      {editor.status}
                    </Badge>
                  </p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700">Email Verification</label>
                  <p className="mt-1">
                    <Badge variant={editor.verified ? "default" : "secondary"}>
                      {editor.verified ? "Verified" : "Unverified"}
                    </Badge>
                  </p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700">Account Created</label>
                  <p className="mt-1 text-sm text-gray-900">
                    {new Date(editor.createdAt).toLocaleDateString()}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}