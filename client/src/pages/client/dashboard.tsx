import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuth } from '@/components/auth-provider';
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
  activeProjects: number;
  totalDirectorsMatched: number;
  pendingResponses: number;
  completedProjects: number;
}

export default function ClientDashboard() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState("overview");

  // Fetch client projects
  const { data: projects = [], isLoading: projectsLoading } = useQuery<Project[]>({
    queryKey: ['/api/client/projects'],
    enabled: !!user && user.role === 'client'
  });

  // Fetch dashboard stats
  const { data: stats, isLoading: statsLoading } = useQuery<DashboardStats>({
    queryKey: ['/api/client/dashboard-stats'],
    enabled: !!user && user.role === 'client'
  });

  const formatBudget = (budget: { min: number; max: number }) => {
    return `$${(budget.min / 1000).toFixed(0)}K - $${(budget.max / 1000).toFixed(0)}K`;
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

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-blue-50">
      {/* Hero Header */}
      <div className="relative bg-gradient-to-r from-slate-900 via-slate-800 to-blue-900 overflow-hidden">
        <div className="absolute inset-0 bg-black/20"></div>
        <div className="absolute inset-0">
          <div className="absolute top-0 left-0 w-72 h-72 bg-blue-500/10 rounded-full blur-3xl"></div>
          <div className="absolute bottom-0 right-0 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl"></div>
        </div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-4xl font-bold text-white mb-2">
                Welcome back, <span className="text-blue-400">{user?.firstName || 'Creative'}</span>
              </h1>
              <p className="text-xl text-slate-300">Your creative projects await</p>
              <div className="flex items-center mt-4 space-x-6">
                <div className="flex items-center text-blue-300">
                  <TrendingUp className="w-5 h-5 mr-2" />
                  <span className="text-sm font-medium">Matched with {stats?.totalDirectorsMatched || 0} directors</span>
                </div>
                <div className="flex items-center text-emerald-300">
                  <CheckCircle className="w-5 h-5 mr-2" />
                  <span className="text-sm font-medium">{stats?.completedProjects || 0} projects completed</span>
                </div>
              </div>
            </div>
            <div className="hidden lg:block">
              <Button className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white px-8 py-3 text-lg font-medium shadow-2xl">
                <PlusCircle className="w-5 h-5 mr-3" />
                Start New Project
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="relative">
          <TabsList className="bg-white/80 backdrop-blur-sm border border-slate-200 shadow-lg p-1 rounded-2xl mb-8">
            <TabsTrigger value="overview" className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-500 data-[state=active]:to-purple-600 data-[state=active]:text-white rounded-xl px-6 py-3 font-medium">Overview</TabsTrigger>
            <TabsTrigger value="projects" className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-500 data-[state=active]:to-purple-600 data-[state=active]:text-white rounded-xl px-6 py-3 font-medium">My Projects</TabsTrigger>
            <TabsTrigger value="directors" className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-500 data-[state=active]:to-purple-600 data-[state=active]:text-white rounded-xl px-6 py-3 font-medium">Directors</TabsTrigger>
            <TabsTrigger value="messages" className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-500 data-[state=active]:to-purple-600 data-[state=active]:text-white rounded-xl px-6 py-3 font-medium">Messages</TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-8">
            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
              >
                <Card className="bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200 shadow-xl hover:shadow-2xl transition-all duration-300 group overflow-hidden">
                  <CardContent className="p-8 relative">
                    <motion.div
                      className="absolute top-0 right-0 w-24 h-24 bg-blue-500 opacity-10"
                      animate={{
                        scale: [1, 1.2, 1],
                        rotate: [0, 180, 360],
                        borderRadius: ["0%", "50%", "0%"],
                      }}
                      transition={{
                        duration: 4,
                        ease: "easeInOut",
                        repeat: Infinity,
                        repeatDelay: 2,
                      }}
                    />
                    <div className="flex items-center justify-between relative z-10">
                      <div>
                        <p className="text-sm font-semibold text-blue-700 mb-2 uppercase tracking-wide">Active Projects</p>
                        <motion.p 
                          className="text-4xl font-black text-blue-900"
                          animate={{ scale: [1, 1.05, 1] }}
                          transition={{ duration: 2, repeat: Infinity, repeatDelay: 3 }}
                        >
                          {statsLoading ? '-' : stats?.activeProjects || 0}
                        </motion.p>
                      </div>
                      <motion.div 
                        className="p-4 bg-gradient-to-br from-blue-500 to-blue-600 rounded-2xl shadow-lg"
                        whileHover={{ rotate: 360, scale: 1.1 }}
                        transition={{ type: "spring", stiffness: 300 }}
                      >
                        <Clock className="h-8 w-8 text-white" />
                      </motion.div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
              >
                <Card className="bg-gradient-to-br from-emerald-50 to-emerald-100 border-emerald-200 shadow-xl hover:shadow-2xl transition-all duration-300 group overflow-hidden">
                  <CardContent className="p-8 relative">
                    <motion.div
                      className="absolute top-0 right-0 w-24 h-24 bg-emerald-500 opacity-10"
                      animate={{
                        scale: [1, 1.3, 1],
                        rotate: [0, -180, -360],
                        borderRadius: ["20%", "50%", "20%"],
                      }}
                      transition={{
                        duration: 5,
                        ease: "easeInOut",
                        repeat: Infinity,
                        repeatDelay: 1,
                      }}
                    />
                    <div className="flex items-center justify-between relative z-10">
                      <div>
                        <p className="text-sm font-semibold text-emerald-700 mb-2 uppercase tracking-wide">Directors Matched</p>
                        <motion.p 
                          className="text-4xl font-black text-emerald-900"
                          animate={{ scale: [1, 1.05, 1] }}
                          transition={{ duration: 2.5, repeat: Infinity, repeatDelay: 2 }}
                        >
                          {statsLoading ? '-' : stats?.totalDirectorsMatched || 0}
                        </motion.p>
                      </div>
                      <motion.div 
                        className="p-4 bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-2xl shadow-lg"
                        whileHover={{ rotate: -360, scale: 1.1 }}
                        transition={{ type: "spring", stiffness: 300 }}
                      >
                        <Users className="h-8 w-8 text-white" />
                      </motion.div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
              >
                <Card className="bg-gradient-to-br from-amber-50 to-amber-100 border-amber-200 shadow-xl hover:shadow-2xl transition-all duration-300 group overflow-hidden">
                  <CardContent className="p-8 relative">
                    <motion.div
                      className="absolute top-0 right-0 w-24 h-24 bg-amber-500 opacity-10"
                      animate={{
                        scale: [1, 0.8, 1.4, 1],
                        rotate: [0, 90, 270, 360],
                        borderRadius: ["30%", "50%", "30%", "30%"],
                      }}
                      transition={{
                        duration: 3,
                        ease: "easeInOut",
                        repeat: Infinity,
                        repeatDelay: 1.5,
                      }}
                    />
                    <div className="flex items-center justify-between relative z-10">
                      <div>
                        <p className="text-sm font-semibold text-amber-700 mb-2 uppercase tracking-wide">Pending Responses</p>
                        <motion.p 
                          className="text-4xl font-black text-amber-900"
                          animate={{ scale: [1, 1.05, 1] }}
                          transition={{ duration: 1.8, repeat: Infinity, repeatDelay: 4 }}
                        >
                          {statsLoading ? '-' : stats?.pendingResponses || 0}
                        </motion.p>
                      </div>
                      <motion.div 
                        className="p-4 bg-gradient-to-br from-amber-500 to-amber-600 rounded-2xl shadow-lg"
                        whileHover={{ rotate: 180, scale: 1.1 }}
                        transition={{ type: "spring", stiffness: 300 }}
                      >
                        <MessageCircle className="h-8 w-8 text-white" />
                      </motion.div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
              >
                <Card className="bg-gradient-to-br from-purple-50 to-purple-100 border-purple-200 shadow-xl hover:shadow-2xl transition-all duration-300 group overflow-hidden">
                  <CardContent className="p-8 relative">
                    <motion.div
                      className="absolute top-0 right-0 w-24 h-24 bg-purple-500 opacity-10"
                      animate={{
                        scale: [1, 1.5, 0.8, 1],
                        rotate: [0, 45, 315, 360],
                        borderRadius: ["10%", "50%", "10%", "10%"],
                      }}
                      transition={{
                        duration: 6,
                        ease: "easeInOut",
                        repeat: Infinity,
                        repeatDelay: 0.5,
                      }}
                    />
                    <div className="flex items-center justify-between relative z-10">
                      <div>
                        <p className="text-sm font-semibold text-purple-700 mb-2 uppercase tracking-wide">Completed</p>
                        <motion.p 
                          className="text-4xl font-black text-purple-900"
                          animate={{ scale: [1, 1.05, 1] }}
                          transition={{ duration: 2.2, repeat: Infinity, repeatDelay: 1 }}
                        >
                          {statsLoading ? '-' : stats?.completedProjects || 0}
                        </motion.p>
                      </div>
                      <motion.div 
                        className="p-4 bg-gradient-to-br from-purple-500 to-purple-600 rounded-2xl shadow-lg"
                        whileHover={{ rotate: -180, scale: 1.1 }}
                        transition={{ type: "spring", stiffness: 300 }}
                      >
                        <CheckCircle className="h-8 w-8 text-white" />
                      </motion.div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            </div>

            {/* Recent Projects */}
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-3xl font-bold text-slate-900">Recent Projects</h2>
                  <p className="text-slate-600 mt-1">Your latest creative endeavors</p>
                </div>
                <Button variant="outline" className="border-slate-300 hover:bg-slate-50">
                  View All Projects
                </Button>
              </div>

              {projectsLoading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                  {[1, 2, 3].map((i) => (
                    <Card key={i} className="animate-pulse">
                      <CardContent className="p-8">
                        <div className="h-4 bg-slate-200 rounded w-3/4 mb-4"></div>
                        <div className="h-3 bg-slate-200 rounded w-full mb-2"></div>
                        <div className="h-3 bg-slate-200 rounded w-2/3"></div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : projects.length === 0 ? (
                <Card className="bg-gradient-to-br from-slate-50 to-slate-100 border-2 border-dashed border-slate-300 hover:border-blue-400 transition-colors duration-300">
                  <CardContent className="text-center py-16">
                    <div className="max-w-md mx-auto">
                      <div className="p-6 bg-gradient-to-br from-blue-100 to-purple-100 rounded-full w-24 h-24 mx-auto mb-6 flex items-center justify-center">
                        <PlusCircle className="w-12 h-12 text-blue-600" />
                      </div>
                      <h3 className="text-2xl font-bold text-slate-900 mb-3">Ready to create something amazing?</h3>
                      <p className="text-slate-600 mb-8 text-lg">Start your first project and connect with top creative directors worldwide</p>
                      <Button className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white px-8 py-3 text-lg font-medium shadow-xl">
                        <PlusCircle className="w-5 h-5 mr-2" />
                        Create Your First Project
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                  {projects.slice(0, 3).map((project, index) => (
                    <motion.div
                      key={project.id}
                      initial={{ opacity: 0, y: 40, scale: 0.9 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      transition={{ 
                        delay: index * 0.15,
                        type: "spring",
                        stiffness: 100,
                        damping: 15
                      }}
                      whileHover={{ 
                        y: -8,
                        transition: { type: "spring", stiffness: 400 }
                      }}
                    >
                      <Card className="group cursor-pointer border-0 shadow-2xl hover:shadow-3xl transition-all duration-500 bg-white overflow-hidden">
                        <div className="relative h-48 bg-gradient-to-br from-blue-400 via-purple-500 to-pink-500 p-8 flex items-end overflow-hidden">
                          <motion.div
                            className="absolute top-0 left-0 w-32 h-32 bg-white/10 rounded-full"
                            animate={{
                              scale: [1, 1.5, 1],
                              x: [0, 20, 0],
                              y: [0, -15, 0],
                            }}
                            transition={{
                              duration: 8,
                              ease: "easeInOut",
                              repeat: Infinity,
                              delay: index * 0.5,
                            }}
                          />
                          <motion.div
                            className="absolute bottom-0 right-0 w-24 h-24 bg-white/5 rounded-full"
                            animate={{
                              scale: [1, 0.8, 1.2, 1],
                              rotate: [0, 180, 360],
                            }}
                            transition={{
                              duration: 6,
                              ease: "easeInOut",
                              repeat: Infinity,
                              delay: index * 0.3,
                            }}
                          />
                          <div className="absolute inset-0 bg-black/20 group-hover:bg-black/10 transition-colors"></div>
                          <div className="relative z-10">
                            <Badge className="bg-white/20 text-white border-white/30 backdrop-blur-sm mb-3">
                              {formatStatus(project.status)}
                            </Badge>
                            <motion.h3 
                              className="text-2xl font-bold text-white leading-tight"
                              whileHover={{ scale: 1.05 }}
                              transition={{ type: "spring", stiffness: 400 }}
                            >
                              {project.title}
                            </motion.h3>
                          </div>
                        </div>
                        
                        <CardContent className="p-8">
                          <p className="text-slate-600 mb-6 line-clamp-2 text-lg leading-relaxed">{project.description}</p>
                          
                          <div className="space-y-4">
                            <div className="flex items-center justify-between">
                              <motion.div 
                                className="flex items-center text-slate-500"
                                whileHover={{ scale: 1.05 }}
                              >
                                <DollarSign className="w-5 h-5 mr-2" />
                                <span className="font-semibold">{formatBudget(project.budget)}</span>
                              </motion.div>
                              <motion.div 
                                className="flex items-center text-slate-500"
                                whileHover={{ scale: 1.05 }}
                              >
                                <Calendar className="w-5 h-5 mr-2" />
                                <span>{new Date(project.deadline).toLocaleDateString()}</span>
                              </motion.div>
                            </div>
                            
                            {project.shortlistCount && (
                              <motion.div 
                                className="flex items-center text-emerald-600"
                                initial={{ opacity: 0, x: -20 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: 0.5 + index * 0.1 }}
                              >
                                <Users className="w-5 h-5 mr-2" />
                                <span className="font-medium">{project.shortlistCount} directors matched</span>
                              </motion.div>
                            )}
                            
                            <div className="flex space-x-3 pt-4">
                              <motion.div className="flex-1" whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                                <Button variant="outline" size="sm" className="w-full border-slate-300 hover:bg-slate-50">
                                  <Eye className="w-4 h-4 mr-2" />
                                  View
                                </Button>
                              </motion.div>
                              <motion.div className="flex-1" whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                                <Button size="sm" className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white">
                                  <MessageCircle className="w-4 h-4 mr-2" />
                                  Message
                                </Button>
                              </motion.div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </motion.div>
                  ))}
                </div>
              )}
            </div>
          </TabsContent>

          {/* Projects Tab */}
          <TabsContent value="projects" className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-semibold">All Projects</h2>
              <Button>
                <PlusCircle className="w-4 h-4 mr-2" />
                New Project
              </Button>
            </div>

            <div className="grid gap-6">
              {projectsLoading ? (
                <p className="text-gray-500">Loading projects...</p>
              ) : projects.length === 0 ? (
                <Card>
                  <CardContent className="text-center py-12">
                    <h3 className="text-lg font-medium text-gray-900 mb-2">No projects yet</h3>
                    <p className="text-gray-600 mb-6">Get started by creating your first project</p>
                    <Button>Create Project</Button>
                  </CardContent>
                </Card>
              ) : (
                projects.map((project) => (
                  <Card key={project.id}>
                    <CardContent className="p-6">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <h3 className="text-lg font-medium text-gray-900 mb-2">{project.title}</h3>
                          <p className="text-gray-600 mb-4">{project.description}</p>
                          
                          <div className="flex items-center space-x-6 text-sm text-gray-500">
                            <div className="flex items-center">
                              <DollarSign className="w-4 h-4 mr-1" />
                              {formatBudget(project.budget)}
                            </div>
                            <div className="flex items-center">
                              <Calendar className="w-4 h-4 mr-1" />
                              Due {new Date(project.deadline).toLocaleDateString()}
                            </div>
                            {project.shortlistCount && (
                              <div className="flex items-center">
                                <Users className="w-4 h-4 mr-1" />
                                {project.shortlistCount} directors
                              </div>
                            )}
                          </div>
                        </div>
                        
                        <div className="flex items-center space-x-3">
                          <Badge className={getStatusColor(project.status)}>
                            {formatStatus(project.status)}
                          </Badge>
                          <Button variant="outline" size="sm">View Details</Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </TabsContent>

          {/* Directors Tab */}
          <TabsContent value="directors">
            <Card>
              <CardHeader>
                <CardTitle>Matched Directors</CardTitle>
                <CardDescription>Directors matched to your projects</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-gray-500">Director matching functionality coming soon...</p>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Messages Tab */}
          <TabsContent value="messages">
            <Card>
              <CardHeader>
                <CardTitle>Messages</CardTitle>
                <CardDescription>Communication with directors and team</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-gray-500">Messaging interface coming soon...</p>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}