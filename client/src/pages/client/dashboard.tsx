import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/lib/auth";
import * as motion from "motion/react-client";
import {
  PlusCircle,
  Clock,
  Users,
  MessageCircle,
  TrendingUp,
  Eye,
  CheckCircle,
} from "lucide-react";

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
  const [hoveredBlocks, setHoveredBlocks] = useState<{
    [key: string]: boolean;
  }>({});

  // ✅ Block render until user is ready
  if (!user) return null;

  const isClient = user?.role === "client";

  const { data: projects = [], isLoading: projectsLoading } = useQuery<
    Project[]
  >({
    queryKey: ["/api/client/projects"],
    enabled: isClient,
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
    refetchOnMount: false,
  });

  const { data: stats, isLoading: statsLoading } = useQuery<DashboardStats>({
    queryKey: ["/api/client/dashboard-stats"],
    enabled: isClient,
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
    refetchOnMount: false,
  });

  const isDashboardReady = !projectsLoading && !statsLoading;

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

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 p-4 lg:p-8">
      <div className="mb-8 flex justify-between items-center">
        <div>
          <motion.h1
            className="text-4xl lg:text-5xl font-bold text-gray-900 mb-2"
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            Your Dashboard
          </motion.h1>
          <motion.p
            className="text-lg text-gray-600"
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
          >
            Overview of your projects and activity
          </motion.p>
        </div>
      </div>
      {/* Additional dashboard content would go here */}
    </div>
  );
}
