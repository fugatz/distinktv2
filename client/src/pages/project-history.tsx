import React, { useState } from 'react';
import { Link, useLocation } from 'wouter';
import { useQuery } from '@tanstack/react-query';
import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardHeader, 
  CardTitle 
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Clock, 
  Calendar, 
  MapPin, 
  DollarSign, 
  Users,
  Loader2,
  FolderOpen,
  CheckCircle,
  XCircle,
  Archive,
  Search,
  Filter
} from 'lucide-react';
import { API_ROUTES, PROJECT_STATUS_LABELS, PROJECT_STATUS_COLORS } from '@/lib/constants';
import { Project } from '@shared/schema';
import { formatCurrency, formatDate } from '@/lib/utils';
import { useAuth } from '@/lib/auth';
import ClientLayout from '@/components/client/layout';
import { Input } from '@/components/ui/input';
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

// Define what constitutes "historical" projects
const HISTORICAL_STATUSES = [
  'completed',
  'cancelled',
  'expired',
  'archived',
  'rejected'
];

// Status icons mapping
const STATUS_ICONS = {
  completed: <CheckCircle className="h-4 w-4" />,
  cancelled: <XCircle className="h-4 w-4" />,
  expired: <Clock className="h-4 w-4" />,
  archived: <Archive className="h-4 w-4" />,
  rejected: <XCircle className="h-4 w-4" />,
};

export default function ProjectHistoryPage() {
  const { user } = useAuth();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [dateFilter, setDateFilter] = useState<string>('all');

  const { data: projects = [], isLoading, error } = useQuery<Project[]>({
    queryKey: [API_ROUTES.PROJECTS],
    enabled: !!user && user.role === 'client',
  });

  // Filter projects to show only historical ones
  const historicalProjects = projects.filter(project => 
    HISTORICAL_STATUSES.includes(project.status)
  );

  // Apply search and filters
  const filteredProjects = historicalProjects.filter(project => {
    const matchesSearch = project.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         project.description?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = statusFilter === 'all' || project.status === statusFilter;
    
    let matchesDate = true;
    if (dateFilter !== 'all' && project.updatedAt) {
      const projectDate = new Date(project.updatedAt);
      const now = new Date();
      const daysAgo = Math.floor((now.getTime() - projectDate.getTime()) / (1000 * 60 * 60 * 24));
      
      switch (dateFilter) {
        case 'week':
          matchesDate = daysAgo <= 7;
          break;
        case 'month':
          matchesDate = daysAgo <= 30;
          break;
        case 'quarter':
          matchesDate = daysAgo <= 90;
          break;
        case 'year':
          matchesDate = daysAgo <= 365;
          break;
      }
    }
    
    return matchesSearch && matchesStatus && matchesDate;
  });

  if (isLoading) {
    return (
      <ClientLayout title="Project History">
        <div className="flex justify-center py-10">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </ClientLayout>
    );
  }

  if (error) {
    return (
      <ClientLayout title="Project History">
        <Card>
          <CardHeader>
            <CardTitle>Error Loading Projects</CardTitle>
          </CardHeader>
          <CardContent>
            <p>Failed to load project history. Please try again later.</p>
          </CardContent>
        </Card>
      </ClientLayout>
    );
  }

  return (
    <ClientLayout title="Project History">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl font-bold">Project History</h1>
          <p className="text-muted-foreground">
            View your completed, cancelled, and archived projects
          </p>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search projects..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>
          
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-full sm:w-[180px]">
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
              <SelectItem value="cancelled">Cancelled</SelectItem>
              <SelectItem value="expired">Expired</SelectItem>
              <SelectItem value="archived">Archived</SelectItem>
              <SelectItem value="rejected">Rejected</SelectItem>
            </SelectContent>
          </Select>

          <Select value={dateFilter} onValueChange={setDateFilter}>
            <SelectTrigger className="w-full sm:w-[180px]">
              <SelectValue placeholder="Filter by date" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Time</SelectItem>
              <SelectItem value="week">Last Week</SelectItem>
              <SelectItem value="month">Last Month</SelectItem>
              <SelectItem value="quarter">Last 3 Months</SelectItem>
              <SelectItem value="year">Last Year</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Results Summary */}
        <div className="text-sm text-muted-foreground">
          Showing {filteredProjects.length} of {historicalProjects.length} historical projects
        </div>

        {/* Projects List */}
        {filteredProjects.length === 0 ? (
          <Card>
            <CardContent className="text-center py-12">
              <FolderOpen className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">
                {historicalProjects.length === 0 ? 'No Historical Projects' : 'No Projects Match Your Filters'}
              </h3>
              <p className="text-muted-foreground mb-4">
                {historicalProjects.length === 0 
                  ? 'You don\'t have any completed or archived projects yet.'
                  : 'Try adjusting your search or filter criteria.'
                }
              </p>
              {historicalProjects.length === 0 && (
                <Button asChild>
                  <Link href="/projects/new">Create Your First Project</Link>
                </Button>
              )}
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4">
            {filteredProjects.map((project) => (
              <Card key={project.id} className="hover:shadow-md transition-shadow">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <CardTitle className="text-lg">
                        <Link href={`/projects/${project.id}`} className="hover:text-primary transition-colors">
                          {project.title}
                        </Link>
                      </CardTitle>
                      {project.description && (
                        <CardDescription className="mt-1 line-clamp-2">
                          {project.description}
                        </CardDescription>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge 
                        variant="secondary" 
                        className={`${PROJECT_STATUS_COLORS[project.status as keyof typeof PROJECT_STATUS_COLORS] || 'bg-gray-100 text-gray-800'}`}
                      >
                        {STATUS_ICONS[project.status as keyof typeof STATUS_ICONS]}
                        <span className="ml-1">
                          {PROJECT_STATUS_LABELS[project.status as keyof typeof PROJECT_STATUS_LABELS] || project.status}
                        </span>
                      </Badge>
                    </div>
                  </div>
                </CardHeader>
                
                <CardContent className="pt-0">
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
                    <div className="flex items-center gap-2">
                      <Calendar className="h-4 w-4 text-muted-foreground" />
                      <span>Updated: {formatDate(project.updatedAt)}</span>
                    </div>
                    
                    {project.deadline && (
                      <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4 text-muted-foreground" />
                        <span>Deadline: {formatDate(project.deadline)}</span>
                      </div>
                    )}
                    
                    {project.location && (
                      <div className="flex items-center gap-2">
                        <MapPin className="h-4 w-4 text-muted-foreground" />
                        <span className="truncate">{project.location}</span>
                      </div>
                    )}
                    
                    {project.budget && (
                      <div className="flex items-center gap-2">
                        <DollarSign className="h-4 w-4 text-muted-foreground" />
                        <span>{formatCurrency(project.budget)}</span>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </ClientLayout>
  );
}