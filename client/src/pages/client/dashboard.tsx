import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useLocation } from 'wouter';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuth } from '@/lib/auth';
import * as motion from "motion/react-client";
import { 
  PlusCircle, 
  Clock, 
  Users, 
  MessageCircle, 
  TrendingUp,
  Calendar,
  DollarSign,
  Eye,
  CheckCircle
} from 'lucide-react';

interface Project {
  id: number;
  title: string;
  description: string;
  status: string;
  budget: { min: number; max: number };
  deadline: string;
  createdAt: string;
  shortlistCount?: number;
  messageCount?: number;
}

interface DashboardStats {
  totalProjects: number;
  activeProjects: number;
  totalDirectorsMatched: number;
  pendingResponses: number;
  completedProjects: number;
  messageCount: number;
}

export default function ClientDashboard() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const [activeTab, setActiveTab] = useState("overview");
  const [hoveredBlocks, setHoveredBlocks] = useState<{[key: string]: boolean}>({});

  // Debug authentication state
  console.log(`[${new Date().toISOString()}] 🔍 Dashboard render - User:`, user ? `${user.email} (${user.role})` : 'null');

  // Fetch client projects
  const { data: projects = [], isLoading: projectsLoading } = useQuery<Project[]>({
    queryKey: ['/api/client/projects'],
    enabled: !!user && user.role === 'client',
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
    refetchOnMount: false
  });

  // Fetch dashboard stats
  const { data: stats, isLoading: statsLoading } = useQuery<DashboardStats>({
    queryKey: ['/api/client/dashboard-stats'],
    enabled: !!user && user.role === 'client',
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
    refetchOnMount: false
  });

  // Debug loading states
  console.log(`[${new Date().toISOString()}] 🔄 Loading states:`, {
    projectsLoading,
    statsLoading,
    projectsCount: projects?.length || 0,
    hasStats: !!stats
  });

  // Coordinated loading state - wait for all critical data before rendering
  const isDashboardReady = !projectsLoading && !statsLoading;

  // Show loading skeleton until all data is ready
  if (!isDashboardReady) {
    return (
      <div className="min-h-screen bg-black">
        <div className="grid grid-cols-2 lg:grid-cols-4 h-screen">
          {Array.from({ length: 8 }).map((_, index) => (
            <div
              key={index}
              className="bg-gradient-to-br from-gray-400 to-gray-600 animate-pulse"
            />
          ))}
        </div>
      </div>
    );
  }

  const formatBudget = (project: any) => {
    if (!project.budget_min || !project.budget_max) {
      return 'Budget TBD';
    }
    return `$${(project.budget_min / 1000).toFixed(0)}K - $${(project.budget_max / 1000).toFixed(0)}K`;
  };

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'draft': return 'bg-gray-100 text-gray-800';
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'shortlisting': return 'bg-blue-100 text-blue-800';
      case 'in_progress': return 'bg-green-100 text-green-800';
      case 'completed': return 'bg-emerald-100 text-emerald-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const formatStatus = (status: string) => {
    return status.split('_').map(word => 
      word.charAt(0).toUpperCase() + word.slice(1)
    ).join(' ');
  };

  const dashboardBlocks = useMemo(() => [
    {
      id: 'view-all-projects',
      title: 'View All Projects',
      subtitle: 'Browse your complete project portfolio',
      number: stats?.totalProjects || 0,
      color: 'from-red-400 to-red-600',
      icon: Eye,
      shape: 'diamond',
      onClick: () => setLocation('/projects')
    },
    {
      id: 'active-projects',
      title: 'Active Projects',
      subtitle: 'projects in progress',
      number: stats?.activeProjects || 0,
      color: 'from-blue-400 to-blue-600',
      icon: Clock,
      shape: 'square',
      onClick: () => setLocation('/projects')
    },
    {
      id: 'create-new',
      title: 'Create New Project',
      subtitle: 'Start your next creative venture',
      number: '+',
      color: 'from-green-400 to-green-600',
      icon: PlusCircle,
      shape: 'circle',
      onClick: () => setActiveTab("create")
    },
    {
      id: 'directors-matched',
      title: 'Directors Matched',
      subtitle: 'creative partnerships',
      number: stats?.totalDirectorsMatched || 0,
      color: 'from-sky-400 to-sky-600',
      icon: Users,
      shape: 'hexagon',
      onClick: () => setActiveTab("directors")
    },
    {
      id: 'pending-responses',
      title: 'Pending Responses',
      subtitle: 'awaiting your attention',
      number: stats?.pendingResponses || 0,
      color: 'from-purple-400 to-purple-600',
      icon: MessageCircle,
      shape: 'diamond',
      onClick: () => setActiveTab("projects")
    },
    {
      id: 'completed',
      title: 'Completed',
      subtitle: 'successful collaborations',
      number: stats?.completedProjects || 0,
      color: 'from-emerald-400 to-emerald-600',
      icon: CheckCircle,
      shape: 'circle',
      onClick: () => setActiveTab("projects")
    },
    {
      id: 'my-projects',
      title: 'My Projects',
      subtitle: 'project management hub',
      number: stats?.totalProjects || 0,
      color: 'from-indigo-400 to-indigo-600',
      icon: TrendingUp,
      shape: 'triangle',
      onClick: () => setActiveTab("projects")
    },
    {
      id: 'messages',
      title: 'Messages',
      subtitle: 'creative conversations',
      number: stats?.messageCount || 0,
      color: 'from-pink-400 to-pink-600',
      icon: MessageCircle,
      shape: 'triangle',
      onClick: () => setActiveTab("messages")
    }
  ], [stats, setLocation]);

  const getShapeElement = (shape: string, isHovered: boolean) => {
    const baseClasses = "stroke-white/30 fill-none stroke-2 transition-all duration-500";
    const hoverClasses = isHovered ? "stroke-white/60 scale-110" : "";
    
    switch (shape) {
      case 'diamond':
        return (
          <svg className={`w-32 h-32 ${baseClasses} ${hoverClasses}`} viewBox="0 0 100 100">
            <polygon points="50,10 90,50 50,90 10,50" />
          </svg>
        );
      case 'circle':
        return (
          <svg className={`w-32 h-32 ${baseClasses} ${hoverClasses}`} viewBox="0 0 100 100">
            <circle cx="50" cy="50" r="35" />
          </svg>
        );
      case 'triangle':
        return (
          <svg className={`w-32 h-32 ${baseClasses} ${hoverClasses}`} viewBox="0 0 100 100">
            <polygon points="50,15 85,75 15,75" />
          </svg>
        );
      case 'hexagon':
        return (
          <svg className={`w-32 h-32 ${baseClasses} ${hoverClasses}`} viewBox="0 0 100 100">
            <polygon points="30,25 70,25 85,50 70,75 30,75 15,50" />
          </svg>
        );
      default:
        return (
          <svg className={`w-32 h-32 ${baseClasses} ${hoverClasses}`} viewBox="0 0 100 100">
            <rect x="25" y="25" width="50" height="50" />
          </svg>
        );
    }
  };

  // Show projects list when projects tab is active
  if (activeTab === "projects") {
    console.log("Projects data:", projects);
    console.log("Projects loading:", projectsLoading);
    console.log("Projects length:", projects?.length);
    
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 p-4 lg:p-8">
        {/* Header */}
        <div className="mb-8 flex justify-between items-center">
          <div>
            <motion.h1 
              className="text-4xl lg:text-5xl font-bold text-gray-900 mb-2"
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
            >
              Your Projects
            </motion.h1>
            <motion.p 
              className="text-lg text-gray-600"
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.1 }}
            >
              Manage your creative projects and track progress
            </motion.p>
          </div>
          <button
            onClick={() => setActiveTab("overview")}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Back to Dashboard
          </button>
        </div>

        {/* Projects List */}
        <div className="bg-white rounded-xl shadow-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-4 text-left text-sm font-medium text-gray-900">Project</th>
                  <th className="px-6 py-4 text-left text-sm font-medium text-gray-900">Status</th>
                  <th className="px-6 py-4 text-left text-sm font-medium text-gray-900">Budget</th>
                  <th className="px-6 py-4 text-left text-sm font-medium text-gray-900">Deadline</th>
                  <th className="px-6 py-4 text-left text-sm font-medium text-gray-900">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {projectsLoading ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-12 text-center text-gray-500">
                      Loading your projects...
                    </td>
                  </tr>
                ) : !projects || projects.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-12 text-center text-gray-500">
                      No projects found. Create your first project to get started!
                    </td>
                  </tr>
                ) : (
                  projects.map((project) => (
                    <tr key={project.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4">
                        <div>
                          <h3 className="text-sm font-medium text-gray-900">{project.title}</h3>
                          <p className="text-sm text-gray-500 line-clamp-2">{project.description}</p>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(project.status)}`}>
                          {formatStatus(project.status)}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-900">
                        {formatBudget(project)}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-900">
                        {new Date(project.deadline).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4 text-sm font-medium">
                        <button className="text-blue-600 hover:text-blue-900 mr-4">
                          View
                        </button>
                        <button className="text-gray-600 hover:text-gray-900">
                          Edit
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black">
      {/* Full-page grid layout like Jacky Winter */}
      <div className="grid grid-cols-2 lg:grid-cols-4 h-screen">
        {dashboardBlocks.map((block, index) => {
          const isHovered = hoveredBlocks[block.id] || false;
          
          return (
            <motion.div
              key={block.id}
              className={`relative bg-gradient-to-br ${block.color} cursor-pointer overflow-hidden group`}
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: index * 0.1, duration: 0.6 }}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={block.onClick}
              onHoverStart={() => setHoveredBlocks(prev => ({ ...prev, [block.id]: true }))}
              onHoverEnd={() => setHoveredBlocks(prev => ({ ...prev, [block.id]: false }))}
            >
              {/* Animated background elements */}
              <motion.div
                className="absolute inset-0 bg-black/10"
                animate={{
                  opacity: [0.1, 0.2, 0.1],
                }}
                transition={{
                  duration: 4 + index * 0.5,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
              />
              
              {/* Geometric shape animation */}
              <div className="absolute inset-0 flex items-center justify-center">
                <motion.div
                  animate={{
                    rotate: [0, 360],
                    scale: [1, 1.1, 1],
                  }}
                  transition={{
                    duration: 20 + index * 2,
                    repeat: Infinity,
                    ease: "linear",
                  }}
                >
                  {getShapeElement(block.shape, isHovered)}
                </motion.div>
              </div>

              {/* Floating particles */}
              <motion.div
                className="absolute top-4 right-4 w-2 h-2 bg-white/20 rounded-full"
                animate={{
                  x: [0, 20, 0],
                  y: [0, -20, 0],
                  opacity: [0.2, 0.6, 0.2],
                }}
                transition={{
                  duration: 3 + index * 0.3,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
              />
              
              <motion.div
                className="absolute bottom-6 left-6 w-3 h-3 bg-white/10 rounded-full"
                animate={{
                  x: [0, -15, 0],
                  y: [0, 15, 0],
                  scale: [1, 1.5, 1],
                }}
                transition={{
                  duration: 4 + index * 0.4,
                  repeat: Infinity,
                  ease: "easeInOut",
                  delay: index * 0.2,
                }}
              />

              {/* Content overlay */}
              <div className="relative z-10 h-full flex flex-col justify-between p-6 lg:p-8">
                {/* Top section with icon and number */}
                <div className="flex justify-between items-start">
                  <motion.div
                    className="flex-shrink-0"
                    whileHover={{ scale: 1.2, rotate: 15 }}
                    transition={{ type: "spring", stiffness: 300 }}
                  >
                    <block.icon className="w-8 h-8 lg:w-10 lg:h-10 text-white/80" />
                  </motion.div>
                  
                  {/* Large number overlay */}
                  <motion.div
                    className="text-right"
                    initial={{ opacity: 0, scale: 0.5 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.3 + index * 0.1, type: "spring", stiffness: 200 }}
                  >
                    <motion.span 
                      className="text-4xl lg:text-5xl xl:text-6xl font-black text-white/90 leading-none block"
                      animate={{ 
                        scale: isHovered ? 1.1 : 1,
                        textShadow: isHovered ? "0 0 20px rgba(255,255,255,0.5)" : "0 0 0px rgba(255,255,255,0)"
                      }}
                      transition={{ duration: 0.3 }}
                    >
                      {block.number}
                    </motion.span>
                  </motion.div>
                </div>

                {/* Text content */}
                <div className="space-y-2">
                  <motion.h2 
                    className="text-xl lg:text-2xl xl:text-3xl font-bold text-white leading-tight"
                    animate={{ 
                      opacity: isHovered ? 1 : 0.9,
                      y: isHovered ? -5 : 0 
                    }}
                    transition={{ duration: 0.3 }}
                  >
                    {block.title}
                  </motion.h2>
                  
                  <motion.p 
                    className="text-sm lg:text-base text-white/70 leading-relaxed"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2 + index * 0.05 }}
                  >
                    {block.subtitle}
                  </motion.p>
                </div>

                {/* Hover indicator */}
                <motion.div
                  className="absolute bottom-4 right-4 w-8 h-8 rounded-full bg-white/20 flex items-center justify-center opacity-0 group-hover:opacity-100"
                  whileHover={{ scale: 1.2 }}
                  transition={{ duration: 0.2 }}
                >
                  <span className="text-white text-xl">→</span>
                </motion.div>
              </div>

              {/* Ripple effect on click */}
              <motion.div
                className="absolute inset-0 bg-white/20 opacity-0"
                whileTap={{ 
                  opacity: [0, 0.3, 0],
                  scale: [1, 1.05, 1]
                }}
                transition={{ duration: 0.3 }}
              />
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}