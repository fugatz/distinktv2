import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  Calendar, 
  Mail, 
  User, 
  CheckCircle, 
  XCircle, 
  Clock, 
  AlertCircle,
  RefreshCw,
  Send,
  Eye,
  TrendingUp,
  Users,
  BarChart3,
  Search,
  Filter
} from 'lucide-react';
// Remove unused import

interface AvailabilityCheck {
  id: number;
  projectId: number;
  directorId: number;
  status: string;
  interestLevel: string;
  emailSent: boolean;
  emailOpenedAt: string | null;
  emailClickedAt: string | null;
  responseReceivedAt: string | null;
  createdAt: string;
  notificationSequenceStatus: string;
  lastNotificationSentAt: string | null;
  responseDeadline: string;
  projectTitle: string;
  projectStatus: string;
  directorName: string;
  directorEmail: string;
}

interface DashboardAnalytics {
  total: number;
  pending: number;
  interested: number;
  notInterested: number;
  noResponse: number;
  emailOpenRate: string;
  recentActivity: number;
  responseRate: string;
}

interface DashboardData {
  checks: AvailabilityCheck[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  analytics: DashboardAnalytics;
}

const AdminAvailabilityDashboard: React.FC = () => {
  const [currentPage, setCurrentPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedChecks, setSelectedChecks] = useState<number[]>([]);
  
  const queryClient = useQueryClient();

  // Fetch dashboard data
  const { data: dashboardData, isLoading, error } = useQuery<DashboardData>({
    queryKey: ['/api/admin/availability-checks', currentPage, statusFilter],
    queryFn: () => fetch(`/api/admin/availability-checks?page=${currentPage}&status=${statusFilter}`)
      .then(res => res.json())
  });

  // Bulk action mutation
  const bulkActionMutation = useMutation({
    mutationFn: async ({ action, checkIds }: { action: string; checkIds: number[] }) => {
      const response = await fetch('/api/admin/availability-checks/bulk-action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, checkIds })
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/availability-checks'] });
      setSelectedChecks([]);
    }
  });

  // Manual follow-up trigger
  const triggerFollowupsMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch('/api/cron/availability-followups', { method: 'POST' });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/availability-checks'] });
    }
  });

  const handleBulkAction = (action: string) => {
    if (selectedChecks.length === 0) return;
    bulkActionMutation.mutate({ action, checkIds: selectedChecks });
  };

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedChecks(dashboardData?.checks.map(c => c.id) || []);
    } else {
      setSelectedChecks([]);
    }
  };

  const handleSelectCheck = (checkId: number, checked: boolean) => {
    if (checked) {
      setSelectedChecks([...selectedChecks, checkId]);
    } else {
      setSelectedChecks(selectedChecks.filter(id => id !== checkId));
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'interested':
        return 'text-green-600 bg-green-100';
      case 'not_interested':
        return 'text-red-600 bg-red-100';
      case 'expired':
        return 'text-gray-600 bg-gray-100';
      case 'pending':
        return 'text-yellow-600 bg-yellow-100';
      default:
        return 'text-gray-600 bg-gray-100';
    }
  };

  const getSequenceStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'text-blue-600 bg-blue-100';
      case 'completed':
        return 'text-green-600 bg-green-100';
      case 'failed':
        return 'text-red-600 bg-red-100';
      default:
        return 'text-gray-600 bg-gray-100';
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <p className="text-gray-600">Failed to load dashboard data</p>
        </div>
      </div>
    );
  }

  const analytics = dashboardData?.analytics;

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Availability Check Dashboard</h1>
          <p className="mt-2 text-gray-600">Monitor and manage talent availability checks</p>
        </div>

        {/* Analytics Cards */}
        {analytics && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center">
                <div className="p-3 rounded-full bg-indigo-100 text-indigo-600">
                  <Users className="h-6 w-6" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-500">Total Checks</p>
                  <p className="text-2xl font-bold text-gray-900">{analytics.total}</p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center">
                <div className="p-3 rounded-full bg-green-100 text-green-600">
                  <CheckCircle className="h-6 w-6" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-500">Response Rate</p>
                  <p className="text-2xl font-bold text-gray-900">{analytics.responseRate}%</p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center">
                <div className="p-3 rounded-full bg-blue-100 text-blue-600">
                  <Eye className="h-6 w-6" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-500">Email Open Rate</p>
                  <p className="text-2xl font-bold text-gray-900">{analytics.emailOpenRate}%</p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center">
                <div className="p-3 rounded-full bg-yellow-100 text-yellow-600">
                  <Clock className="h-6 w-6" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-500">Pending</p>
                  <p className="text-2xl font-bold text-gray-900">{analytics.pending}</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Filters and Actions */}
        <div className="bg-white rounded-lg shadow mb-6">
          <div className="p-6 border-b border-gray-200">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center space-y-4 sm:space-y-0">
              <div className="flex items-center space-x-4">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search by director name or email..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500"
                  />
                </div>
                
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500"
                >
                  <option value="">All Status</option>
                  <option value="pending">Pending</option>
                  <option value="interested">Interested</option>
                  <option value="not_interested">Not Interested</option>
                  <option value="expired">Expired</option>
                </select>
              </div>

              <div className="flex items-center space-x-3">
                <button
                  onClick={() => triggerFollowupsMutation.mutate()}
                  disabled={triggerFollowupsMutation.isPending}
                  className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
                >
                  <RefreshCw className={`h-4 w-4 mr-2 ${triggerFollowupsMutation.isPending ? 'animate-spin' : ''}`} />
                  Process Follow-ups
                </button>

                {selectedChecks.length > 0 && (
                  <div className="flex items-center space-x-2">
                    <span className="text-sm text-gray-500">
                      {selectedChecks.length} selected
                    </span>
                    <button
                      onClick={() => handleBulkAction('resend')}
                      disabled={bulkActionMutation.isPending}
                      className="inline-flex items-center px-3 py-2 border border-indigo-300 rounded-lg text-sm font-medium text-indigo-700 bg-indigo-50 hover:bg-indigo-100"
                    >
                      <Send className="h-4 w-4 mr-2" />
                      Resend
                    </button>
                    <button
                      onClick={() => handleBulkAction('cancel')}
                      disabled={bulkActionMutation.isPending}
                      className="inline-flex items-center px-3 py-2 border border-red-300 rounded-lg text-sm font-medium text-red-700 bg-red-50 hover:bg-red-100"
                    >
                      <XCircle className="h-4 w-4 mr-2" />
                      Cancel
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left">
                    <input
                      type="checkbox"
                      checked={dashboardData?.checks.length > 0 && selectedChecks.length === dashboardData?.checks.length}
                      onChange={(e) => handleSelectAll(e.target.checked)}
                      className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                    />
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Director
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Project
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Sequence
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Email Activity
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Created
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Deadline
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {dashboardData?.checks.map((check) => (
                  <tr key={check.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <input
                        type="checkbox"
                        checked={selectedChecks.includes(check.id)}
                        onChange={(e) => handleSelectCheck(check.id, e.target.checked)}
                        className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                      />
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center">
                        <div>
                          <div className="text-sm font-medium text-gray-900">
                            {check.directorName}
                          </div>
                          <div className="text-sm text-gray-500">
                            {check.directorEmail}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-900">{check.projectTitle}</div>
                      <div className="text-sm text-gray-500">ID: {check.projectId}</div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(check.interestLevel)}`}>
                        {check.interestLevel.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getSequenceStatusColor(check.notificationSequenceStatus)}`}>
                        {check.notificationSequenceStatus}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center space-x-2 text-sm text-gray-500">
                        <Mail className={`h-4 w-4 ${check.emailSent ? 'text-blue-500' : 'text-gray-300'}`} />
                        <Eye className={`h-4 w-4 ${check.emailOpenedAt ? 'text-green-500' : 'text-gray-300'}`} />
                        <span className="text-xs">
                          {check.emailClickedAt ? 'Clicked' : check.emailOpenedAt ? 'Opened' : check.emailSent ? 'Sent' : 'Not sent'}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500">
                      {new Date(check.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500">
                      {new Date(check.responseDeadline).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {dashboardData?.pagination && dashboardData.pagination.totalPages > 1 && (
            <div className="px-6 py-4 border-t border-gray-200">
              <div className="flex items-center justify-between">
                <div className="text-sm text-gray-500">
                  Showing {((dashboardData.pagination.page - 1) * dashboardData.pagination.limit) + 1} to{' '}
                  {Math.min(dashboardData.pagination.page * dashboardData.pagination.limit, dashboardData.pagination.total)} of{' '}
                  {dashboardData.pagination.total} results
                </div>
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                    disabled={currentPage === 1}
                    className="px-3 py-2 border border-gray-300 rounded-lg text-sm disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
                  >
                    Previous
                  </button>
                  <span className="px-3 py-2 text-sm text-gray-700">
                    Page {currentPage} of {dashboardData.pagination.totalPages}
                  </span>
                  <button
                    onClick={() => setCurrentPage(Math.min(dashboardData.pagination.totalPages, currentPage + 1))}
                    disabled={currentPage === dashboardData.pagination.totalPages}
                    className="px-3 py-2 border border-gray-300 rounded-lg text-sm disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
                  >
                    Next
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminAvailabilityDashboard;