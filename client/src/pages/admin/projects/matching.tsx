import React, { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation, Link } from "wouter";
import { ArrowUpDown, Search, RefreshCw, Brain, Clock, ThumbsUp, Zap, Eye, X } from "lucide-react";

import AdminLayout from "@/components/admin/layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/date-utils";
import { PageHeader } from "@/components/page-header";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogClose,
} from "@/components/ui/dialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";

type Tag = {
  id: number;
  name: string;
  type: string;
  category: string;
};

type MatchingStatus = {
  totalDirectorsMatched: number;
  aiMatchingDate: string | null;
  shortlistCount: number;
};

type Project = {
  id: number;
  title: string;
  description: string;
  status: string;
  clientId: number;
  clientName: string;
  tags: Tag[];
  createdAt: string;
  matchingStatus?: MatchingStatus;
  needsReview?: boolean;
};

export default function MatchingProjectsPage() {
  const [, navigate] = useLocation();
  const [searchTerm, setSearchTerm] = useState("");
  const { toast } = useToast();
  
  const {
    data: projects = [],
    isLoading,
    refetch,
  } = useQuery<Project[]>({
    queryKey: ["/api/admin/projects/matching"],
    throwOnError: false,
  });

  // Mutation for generating AI matches
  const generateMatchesMutation = useMutation({
    mutationFn: async (projectId: number) => {
      const res = await apiRequest("POST", `/api/projects/${projectId}/generate-matches`);
      return await res.json();
    },
    onSuccess: (data) => {
      toast({
        title: "AI Matching Started",
        description: "The AI matching process has been initiated for this project.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/projects/matching"] });
    },
    onError: (error: Error) => {
      toast({
        title: "AI Matching Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Filter projects based on search term
  const filteredProjects = projects.filter((project) =>
    project.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    project.clientName?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Sort projects with those needing review first
  const sortedProjects = [...filteredProjects].sort((a, b) => {
    // Projects without matches come first
    if (!a.matchingStatus?.totalDirectorsMatched && b.matchingStatus?.totalDirectorsMatched) return -1;
    if (a.matchingStatus?.totalDirectorsMatched && !b.matchingStatus?.totalDirectorsMatched) return 1;
    
    // Then sort by newest first
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });
  
  const handleGenerateMatches = (projectId: number) => {
    generateMatchesMutation.mutate(projectId);
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <PageHeader
          heading="AI Director Matching"
          description="Manage and generate AI-powered director matches for client projects"
        />

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 w-full max-w-sm">
            <Input
              placeholder="Search by project or client name..."
              onChange={(e) => setSearchTerm(e.target.value)}
              className="max-w-xs"
            />
            <Button variant="outline" size="icon">
              <Search className="h-4 w-4" />
            </Button>
          </div>
          
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => refetch()}>
              <RefreshCw className="h-4 w-4 mr-2" />
              Refresh
            </Button>
          </div>
        </div>

        {isLoading ? (
          <div className="space-y-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        ) : sortedProjects.length > 0 ? (
          <div className="border rounded-md">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[60px]">ID</TableHead>
                  <TableHead>Project</TableHead>
                  <TableHead>Client</TableHead>
                  <TableHead>Tags</TableHead>
                  <TableHead>Matching Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sortedProjects.map((project) => (
                  <TableRow 
                    key={project.id}
                    className={!project.matchingStatus?.totalDirectorsMatched ? "bg-blue-50" : ""}
                  >
                    <TableCell className="font-medium">{project.id}</TableCell>
                    <TableCell>
                      <div className="font-medium">{project.title}</div>
                      <div className="text-sm text-muted-foreground">
                        {formatDate(project.createdAt)}
                      </div>
                    </TableCell>
                    <TableCell>{project.clientName}</TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {project.tags?.slice(0, 3).map((tag) => (
                          <Badge key={tag.id} variant="outline" className="text-xs">
                            {tag.name}
                          </Badge>
                        ))}
                        {project.tags?.length > 3 && (
                          <Badge variant="outline" className="text-xs">
                            +{project.tags.length - 3} more
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        {project.matchingStatus?.totalDirectorsMatched ? (
                          <>
                            <Brain className="h-4 w-4 text-blue-500" />
                            <span className="text-sm">
                              {project.matchingStatus.totalDirectorsMatched} matches,{' '}
                              {project.matchingStatus.shortlistCount} shortlisted
                            </span>
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              className="ml-2 h-6 text-xs"
                              onClick={() => navigate(`/admin/projects/${project.id}/matching`)}
                            >
                              View Matches
                            </Button>
                          </>
                        ) : (
                          <>
                            <Clock className="h-4 w-4 text-amber-500" />
                            <span className="text-sm">Awaiting AI matching</span>
                          </>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        {!project.matchingStatus?.totalDirectorsMatched && (
                          <Button
                            variant="default"
                            size="sm"
                            onClick={() => handleGenerateMatches(project.id)}
                            disabled={generateMatchesMutation.isPending}
                          >
                            <Zap className="h-4 w-4 mr-2" />
                            Run AI Match
                          </Button>
                        )}
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => navigate(`/admin/projects/${project.id}/matching`)}
                        >
                          Manage Matches
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        ) : (
          <div className="border rounded-md p-8 text-center">
            <h3 className="text-lg font-medium text-gray-900 mb-1">No matching projects</h3>
            <p className="text-gray-500 mb-4">
              There are currently no projects in the matching phase. Projects need to be approved from the 
              "Project Reviews" section to move to the matching phase.
            </p>
            <Button
              variant="outline"
              onClick={() => navigate('/admin/projects/review')}
            >
              Go to Project Reviews
            </Button>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}