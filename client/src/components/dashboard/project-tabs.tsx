import React from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { BarChart3, FileText, Brain, Clock, Users, CheckCircle } from "lucide-react";
import { DashboardStats } from "./dashboard-stats";
import { LoadingStats, LoadingTable } from "./loading-states";

interface ProjectTabsProps {
  isLoading?: boolean;
}

export function ProjectTabs({ isLoading = false }: ProjectTabsProps) {
  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-10 bg-muted animate-pulse rounded" />
        <div className="h-64 bg-muted animate-pulse rounded" />
      </div>
    );
  }

  return (
    <Tabs defaultValue="overview" className="w-full">
      <TabsList className="grid w-full grid-cols-4">
        <TabsTrigger value="overview" className="flex items-center gap-2">
          <BarChart3 className="h-4 w-4" />
          Overview
        </TabsTrigger>
        <TabsTrigger value="projects" className="flex items-center gap-2">
          <FileText className="h-4 w-4" />
          Projects
        </TabsTrigger>
        <TabsTrigger value="matching" className="flex items-center gap-2">
          <Brain className="h-4 w-4" />
          AI Matching
        </TabsTrigger>
        <TabsTrigger value="reviews" className="flex items-center gap-2">
          <CheckCircle className="h-4 w-4" />
          Reviews
        </TabsTrigger>
      </TabsList>

      <TabsContent value="overview" className="mt-6">
        {isLoading ? <LoadingStats /> : <DashboardStats />}
      </TabsContent>

      <TabsContent value="projects" className="mt-6">
        {isLoading ? (
          <LoadingTable />
        ) : (
          <Card>
            <CardHeader>
              <CardTitle>Recent Projects</CardTitle>
              <CardDescription>
                Latest project submissions and their current status
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {[1, 2, 3, 4, 5].map((project) => (
                  <div key={project} className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors">
                    <div className="space-y-1">
                      <p className="font-medium">Project {project}</p>
                      <p className="text-sm text-muted-foreground">
                        Commercial video production for {project % 2 === 0 ? 'Nike' : 'Adidas'}
                      </p>
                    </div>
                    <Badge variant={project % 3 === 0 ? "default" : project % 2 === 0 ? "secondary" : "outline"}>
                      {project % 3 === 0 ? "Active" : project % 2 === 0 ? "Review" : "Draft"}
                    </Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </TabsContent>

      <TabsContent value="matching" className="mt-6">
        <Card>
          <CardHeader>
            <CardTitle>AI Matching Status</CardTitle>
            <CardDescription>
              Current AI matching processes and their progress
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 border rounded-lg">
                <div className="space-y-1">
                  <p className="font-medium">Nike Commercial - Directors</p>
                  <p className="text-sm text-muted-foreground">
                    Processing 47 directors for compatibility analysis
                  </p>
                </div>
                <Badge variant="default">In Progress</Badge>
              </div>
              <div className="flex items-center justify-between p-4 border rounded-lg">
                <div className="space-y-1">
                  <p className="font-medium">Adidas Campaign - Photographers</p>
                  <p className="text-sm text-muted-foreground">
                    Completed matching for 23 photographers
                  </p>
                </div>
                <Badge variant="secondary">Completed</Badge>
              </div>
            </div>
          </CardContent>
        </Card>
      </TabsContent>

      <TabsContent value="reviews" className="mt-6">
        <Card>
          <CardHeader>
            <CardTitle>Pending Reviews</CardTitle>
            <CardDescription>
              Projects and matches awaiting admin review
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {[1, 2, 3].map((review) => (
                <div key={review} className="flex items-center justify-between p-4 border rounded-lg">
                  <div className="space-y-1">
                    <p className="font-medium">Review Item {review}</p>
                    <p className="text-sm text-muted-foreground">
                      {review % 2 === 0 ? 'Director match approval needed' : 'Project brief validation required'}
                    </p>
                  </div>
                  <Badge variant="outline">Pending</Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </TabsContent>
    </Tabs>
  );
}