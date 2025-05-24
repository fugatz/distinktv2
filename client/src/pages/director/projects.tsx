import { useAuth } from "@/hooks/useAuth";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Briefcase, 
  Calendar, 
  MapPin, 
  DollarSign,
  Clock,
  FileText,
  MessageSquare,
  Eye,
  ChevronRight
} from "lucide-react";
import { Link } from "wouter";
import DirectorLayout from "@/components/director/layout";

export default function DirectorProjects() {
  const { user } = useAuth();

  // This would normally fetch real project data for the authenticated director
  const mockProjects = [
    {
      id: 1,
      title: "Nike Air Campaign",
      client: "Nike",
      status: "shortlisted",
      type: "Commercial",
      budget: "$150,000",
      location: "Los Angeles, CA",
      deadline: "2025-06-15",
      description: "High-energy commercial showcasing the new Air collection with dynamic urban scenes.",
      treatmentRequired: true,
      treatmentSubmitted: false,
      lastActivity: "2 hours ago"
    },
    {
      id: 2,
      title: "Tesla Model Y Commercial",
      client: "Tesla",
      status: "treatment_submitted",
      type: "Commercial",
      budget: "$200,000",
      location: "San Francisco, CA",
      deadline: "2025-07-01",
      description: "Sleek automotive commercial highlighting innovation and sustainability.",
      treatmentRequired: true,
      treatmentSubmitted: true,
      lastActivity: "1 day ago"
    },
    {
      id: 3,
      title: "Apple iPhone 16 Launch",
      client: "Apple",
      status: "completed",
      type: "Commercial",
      budget: "$300,000",
      location: "Cupertino, CA",
      deadline: "2025-05-01",
      description: "Premium product launch video showcasing next-generation technology.",
      treatmentRequired: true,
      treatmentSubmitted: true,
      lastActivity: "2 weeks ago"
    },
    {
      id: 4,
      title: "Coca-Cola Summer Campaign",
      client: "Coca-Cola",
      status: "matching",
      type: "Commercial",
      budget: "$175,000",
      location: "Miami, FL",
      deadline: "2025-08-15",
      description: "Vibrant summer campaign capturing joy and refreshment moments.",
      treatmentRequired: false,
      treatmentSubmitted: false,
      lastActivity: "3 days ago"
    }
  ];

  const getStatusColor = (status: string) => {
    const colors = {
      matching: "bg-blue-100 text-blue-800",
      shortlisted: "bg-purple-100 text-purple-800",
      treatment_submitted: "bg-amber-100 text-amber-800",
      completed: "bg-green-100 text-green-800",
      cancelled: "bg-red-100 text-red-800"
    };
    return colors[status as keyof typeof colors] || "bg-gray-100 text-gray-800";
  };

  const getStatusText = (status: string) => {
    const statusMap = {
      matching: "Under Review",
      shortlisted: "Shortlisted",
      treatment_submitted: "Treatment Submitted",
      completed: "Completed",
      cancelled: "Cancelled"
    };
    return statusMap[status as keyof typeof statusMap] || status;
  };

  const activeProjects = mockProjects.filter(p => !["completed", "cancelled"].includes(p.status));
  const completedProjects = mockProjects.filter(p => ["completed", "cancelled"].includes(p.status));

  const ProjectCard = ({ project }: { project: typeof mockProjects[0] }) => (
    <Card className="hover:shadow-md transition-shadow">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <CardTitle className="text-lg font-semibold text-gray-900 mb-1">
              {project.title}
            </CardTitle>
            <p className="text-sm text-gray-600 mb-2">{project.client}</p>
            <p className="text-sm text-gray-700 line-clamp-2">{project.description}</p>
          </div>
          <Badge className={getStatusColor(project.status)}>
            {getStatusText(project.status)}
          </Badge>
        </div>
      </CardHeader>
      
      <CardContent className="pt-0">
        <div className="grid grid-cols-2 gap-4 mb-4 text-sm">
          <div className="flex items-center gap-2">
            <DollarSign className="h-4 w-4 text-gray-500" />
            <span className="text-gray-600">Budget:</span>
            <span className="font-medium">{project.budget}</span>
          </div>
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-gray-500" />
            <span className="text-gray-600">Deadline:</span>
            <span className="font-medium">{new Date(project.deadline).toLocaleDateString()}</span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-gray-500" />
            <span className="text-gray-600">Location:</span>
            <span className="font-medium">{project.location}</span>
          </div>
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-gray-500" />
            <span className="text-gray-600">Last activity:</span>
            <span className="font-medium">{project.lastActivity}</span>
          </div>
        </div>

        <div className="flex items-center justify-between pt-3 border-t">
          <div className="flex gap-2">
            {project.treatmentRequired && (
              <Badge variant={project.treatmentSubmitted ? "default" : "outline"}>
                {project.treatmentSubmitted ? "Treatment Submitted" : "Treatment Required"}
              </Badge>
            )}
          </div>
          
          <div className="flex gap-2">
            <Button variant="outline" size="sm">
              <Eye className="h-4 w-4 mr-1" />
              View Details
            </Button>
            {project.treatmentRequired && !project.treatmentSubmitted && (
              <Button size="sm">
                <FileText className="h-4 w-4 mr-1" />
                Submit Treatment
              </Button>
            )}
            <Button variant="outline" size="sm">
              <MessageSquare className="h-4 w-4 mr-1" />
              Messages
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );

  return (
    <DirectorLayout title="My Projects">
      <div className="space-y-6">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-2 mb-2">
            <Link href="/director-dashboard" className="text-blue-600 hover:text-blue-800">
              Dashboard
            </Link>
            <ChevronRight className="h-4 w-4 text-gray-400" />
            <span className="text-gray-600">Projects</span>
          </div>
          <h1 className="text-3xl font-bold text-gray-900">
            My Projects
          </h1>
          <p className="text-gray-600 mt-2">
            Manage your active projects, submissions, and completed work.
          </p>
        </div>

        {/* Project Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Active Projects</p>
                  <p className="text-2xl font-bold text-gray-900">{activeProjects.length}</p>
                </div>
                <Briefcase className="h-8 w-8 text-blue-600" />
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Treatments Due</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {activeProjects.filter(p => p.treatmentRequired && !p.treatmentSubmitted).length}
                  </p>
                </div>
                <FileText className="h-8 w-8 text-amber-600" />
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Completed</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {completedProjects.filter(p => p.status === "completed").length}
                  </p>
                </div>
                <Calendar className="h-8 w-8 text-green-600" />
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Total Earnings</p>
                  <p className="text-2xl font-bold text-gray-900">$825K</p>
                </div>
                <DollarSign className="h-8 w-8 text-purple-600" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Projects Tabs */}
        <Tabs defaultValue="active" className="space-y-6">
          <TabsList>
            <TabsTrigger value="active">
              Active Projects ({activeProjects.length})
            </TabsTrigger>
            <TabsTrigger value="completed">
              Completed ({completedProjects.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="active" className="space-y-4">
            {activeProjects.length > 0 ? (
              activeProjects.map(project => (
                <ProjectCard key={project.id} project={project} />
              ))
            ) : (
              <Card>
                <CardContent className="p-8 text-center">
                  <Briefcase className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">
                    No active projects
                  </h3>
                  <p className="text-gray-600 mb-4">
                    You don't have any active projects at the moment.
                  </p>
                  <Link href="/director/discovery">
                    <Button>
                      Browse Opportunities
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="completed" className="space-y-4">
            {completedProjects.length > 0 ? (
              completedProjects.map(project => (
                <ProjectCard key={project.id} project={project} />
              ))
            ) : (
              <Card>
                <CardContent className="p-8 text-center">
                  <Calendar className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">
                    No completed projects
                  </h3>
                  <p className="text-gray-600">
                    Your completed projects will appear here.
                  </p>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </DirectorLayout>
  );
}