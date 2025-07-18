import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { WorkflowStatus } from '@/components/talent-matching/workflow-status';
import { AvailabilityResponse } from '@/components/talent-matching/availability-response';
import { 
  Users, 
  Clock, 
  FileText, 
  Award,
  CheckCircle,
  AlertCircle,
  ArrowRight,
  Play
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export default function TalentMatchingDemo() {
  const [selectedTab, setSelectedTab] = useState('overview');
  const [demoProjectId] = useState(1); // Demo project ID
  const { toast } = useToast();

  const handleWorkflowAction = (action: string) => {
    toast({
      title: "Demo Action",
      description: `In a real implementation, this would trigger: ${action}`,
      variant: "default"
    });
  };

  const demoProjectDetails = {
    title: "Premium Automotive Campaign",
    description: "High-end automotive commercial requiring cinematic storytelling and premium production values",
    budget: "$150,000 - $200,000",
    timeline: "4 weeks production + 2 weeks post",
    client: "Luxury Motors Inc."
  };

  const workflowStages = [
    {
      id: 'initiate',
      title: 'Initiate Matching',
      description: 'Start the AI-powered talent matching process',
      icon: Play,
      status: 'completed'
    },
    {
      id: 'matches',
      title: 'Review Matches',
      description: 'Admin curates AI-generated talent matches',
      icon: Users,
      status: 'in-progress'
    },
    {
      id: 'availability',
      title: 'Availability Checks',
      description: 'Send availability requests to selected talent',
      icon: Clock,
      status: 'pending'
    },
    {
      id: 'shortlist',
      title: 'Client Shortlist',
      description: 'Client reviews and creates shortlist',
      icon: FileText,
      status: 'pending'
    },
    {
      id: 'treatments',
      title: 'Treatment Phase',
      description: 'Shortlisted talent submit treatments',
      icon: FileText,
      status: 'pending'
    },
    {
      id: 'selection',
      title: 'Winner Selection',
      description: 'Final talent selection and award',
      icon: Award,
      status: 'pending'
    }
  ];

  const demoMatches = [
    {
      id: 1,
      name: "Sarah Chen",
      score: 0.94,
      tier: "perfect",
      specialties: ["Automotive", "Luxury Brands", "Cinematography"],
      dayRate: "$3,500",
      availability: "Available",
      location: "Los Angeles, CA"
    },
    {
      id: 2,
      name: "Marcus Rodriguez",
      score: 0.89,
      tier: "strong",
      specialties: ["Commercial", "Automotive", "VFX"],
      dayRate: "$4,200",
      availability: "Available",
      location: "Atlanta, GA"
    },
    {
      id: 3,
      name: "Elena Kowalski",
      score: 0.82,
      tier: "good",
      specialties: ["Luxury", "Fashion", "Automotive"],
      dayRate: "$3,800",
      availability: "Limited",
      location: "New York, NY"
    }
  ];

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'bg-green-100 text-green-800';
      case 'in-progress': return 'bg-blue-100 text-blue-800';
      case 'pending': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed': return CheckCircle;
      case 'in-progress': return Clock;
      case 'pending': return AlertCircle;
      default: return Clock;
    }
  };

  const getTierColor = (tier: string) => {
    switch (tier) {
      case 'perfect': return 'bg-green-100 text-green-800';
      case 'strong': return 'bg-blue-100 text-blue-800';
      case 'good': return 'bg-yellow-100 text-yellow-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">AI Talent Matching Workflow Demo</h1>
        <p className="text-gray-600">
          Comprehensive demonstration of the enhanced talent matching system using your existing database schema
        </p>
      </div>

      <Tabs value={selectedTab} onValueChange={setSelectedTab} className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="workflow">Workflow</TabsTrigger>
          <TabsTrigger value="matches">Matches</TabsTrigger>
          <TabsTrigger value="availability">Availability</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Implementation Features</CardTitle>
                <CardDescription>Key capabilities of the talent matching system</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3">
                  <div className="flex items-start gap-3">
                    <CheckCircle className="h-5 w-5 text-green-600 mt-0.5" />
                    <div>
                      <p className="font-medium">No Breaking Changes</p>
                      <p className="text-sm text-gray-600">Uses existing database schema with additive enhancements</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <CheckCircle className="h-5 w-5 text-green-600 mt-0.5" />
                    <div>
                      <p className="font-medium">8-Phase Workflow</p>
                      <p className="text-sm text-gray-600">From initiation to winner selection with clear stages</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <CheckCircle className="h-5 w-5 text-green-600 mt-0.5" />
                    <div>
                      <p className="font-medium">Role-Based Access</p>
                      <p className="text-sm text-gray-600">Admin curation and client shortlisting workflows</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <CheckCircle className="h-5 w-5 text-green-600 mt-0.5" />
                    <div>
                      <p className="font-medium">Comprehensive Analytics</p>
                      <p className="text-sm text-gray-600">Track metrics throughout the entire process</p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <WorkflowStatus 
              projectId={demoProjectId}
              onActionClick={handleWorkflowAction}
              demoMode={true}
            />
          </div>
        </TabsContent>

        <TabsContent value="workflow" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Workflow Stages</CardTitle>
              <CardDescription>Complete talent matching process from start to finish</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {workflowStages.map((stage, index) => {
                  const StatusIcon = getStatusIcon(stage.status);
                  return (
                    <div key={stage.id} className="flex items-center gap-4 p-4 border rounded-lg">
                      <div className="flex-shrink-0">
                        <div className={`p-2 rounded-full ${getStatusColor(stage.status)}`}>
                          <StatusIcon className="h-4 w-4" />
                        </div>
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <h4 className="font-medium">{stage.title}</h4>
                          <Badge className={getStatusColor(stage.status)}>
                            {stage.status.replace('-', ' ')}
                          </Badge>
                        </div>
                        <p className="text-sm text-gray-600">{stage.description}</p>
                      </div>
                      {index < workflowStages.length - 1 && (
                        <ArrowRight className="h-4 w-4 text-gray-400" />
                      )}
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="matches" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>AI-Generated Matches</CardTitle>
              <CardDescription>Talent matches ranked by compatibility score</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {demoMatches.map((match) => (
                  <div key={match.id} className="border rounded-lg p-4">
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <h4 className="font-medium text-lg">{match.name}</h4>
                        <p className="text-sm text-gray-600">{match.location}</p>
                      </div>
                      <div className="text-right">
                        <Badge className={getTierColor(match.tier)}>
                          {match.tier} match
                        </Badge>
                        <p className="text-sm text-gray-600 mt-1">Score: {(match.score * 100).toFixed(0)}%</p>
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-3 gap-4 text-sm">
                      <div>
                        <span className="font-medium">Day Rate:</span> {match.dayRate}
                      </div>
                      <div>
                        <span className="font-medium">Availability:</span> {match.availability}
                      </div>
                      <div>
                        <span className="font-medium">Specialties:</span> {match.specialties.join(', ')}
                      </div>
                    </div>
                    
                    <div className="flex gap-2 mt-4">
                      <Button size="sm" variant="outline">
                        View Profile
                      </Button>
                      <Button size="sm">
                        Add to Availability Check
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="availability" className="space-y-6">
          <AvailabilityResponse
            checkId={1}
            projectDetails={demoProjectDetails}
            onSubmit={() => {
              toast({
                title: "Demo Response",
                description: "In a real implementation, this would update the database and notify the admin."
              });
            }}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}