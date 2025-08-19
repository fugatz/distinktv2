import React, { useState, useEffect } from 'react';
import { 
  Mail, Users, Clock, CheckCircle, XCircle, AlertCircle, 
  TrendingUp, TrendingDown, BarChart3, Eye, MousePointer,
  Send, RefreshCw, Download, Filter, Calendar, DollarSign,
  MapPin, Briefcase, ChevronRight, MoreVertical
} from 'lucide-react';

// Main Dashboard Component
const AvailabilityCheckDashboard = ({ projectId }) => {
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [data, setData] = useState({
    checks: [],
    analytics: {},
    config: {},
    sequences: []
  });
  const [filter, setFilter] = useState('all');
  const [selectedChecks, setSelectedChecks] = useState([]);

  useEffect(() => {
    fetchDashboardData();
  }, [projectId]);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/admin/projects/${projectId}/availability-dashboard`);
      const result = await response.json();
      setData(result);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const tabs = [
    { id: 'overview', label: 'Overview', icon: BarChart3 },
    { id: 'checks', label: 'Availability Checks', icon: Users },
    { id: 'analytics', label: 'Analytics', icon: TrendingUp },
    { id: 'email-performance', label: 'Email Performance', icon: Mail },
    { id: 'config', label: 'Configuration', icon: RefreshCw }
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto p-6">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Availability Check Dashboard</h1>
        <p className="text-gray-600">Monitor and manage talent availability checks with OneSignal integration</p>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200 mb-6">
        <nav className="-mb-px flex space-x-8">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`
                  flex items-center py-2 px-1 border-b-2 font-medium text-sm transition-colors
                  ${activeTab === tab.id
                    ? 'border-indigo-500 text-indigo-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }
                `}
              >
                <Icon className="w-4 h-4 mr-2" />
                {tab.label}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Tab Content */}
      {activeTab === 'overview' && <OverviewTab data={data} onRefresh={fetchDashboardData} />}
      {activeTab === 'checks' && <ChecksTab data={data} onRefresh={fetchDashboardData} />}
      {activeTab === 'analytics' && <AnalyticsTab data={data} />}
      {activeTab === 'email-performance' && <EmailPerformanceTab data={data} />}
      {activeTab === 'config' && <ConfigurationTab data={data} onUpdate={fetchDashboardData} />}
    </div>
  );
};

// Overview Tab Component
const OverviewTab = ({ data, onRefresh }) => {
  const { analytics = {}, checks = [] } = data;
  
  const stats = [
    {
      label: 'Total Sent',
      value: analytics.totalSent || 0,
      icon: Send,
      trend: null,
      color: 'blue'
    },
    {
      label: 'Response Rate',
      value: analytics.totalSent ? `${Math.round((analytics.totalResponded / analytics.totalSent) * 100)}%` : '0%',
      icon: CheckCircle,
      trend: analytics.responseRateTrend,
      color: 'green'
    },
    {
      label: 'Interested',
      value: analytics.totalInterested || 0,
      icon: TrendingUp,
      subtext: `${analytics.totalSent ? Math.round((analytics.totalInterested / analytics.totalSent) * 100) : 0}% of total`,
      color: 'emerald'
    },
    {
      label: 'Avg Response Time',
      value: `${analytics.avgResponseTimeHours || 0}h`,
      icon: Clock,
      trend: analytics.responseTimeTrend,
      color: 'purple'
    }
  ];

  const recentActivity = checks
    .filter(check => check.lastNotificationSentAt || check.responseReceivedAt)
    .sort((a, b) => {
      const dateA = new Date(a.lastNotificationSentAt || a.responseReceivedAt);
      const dateB = new Date(b.lastNotificationSentAt || b.responseReceivedAt);
      return dateB - dateA;
    })
    .slice(0, 5);

  return (
    <div className="space-y-6">
      {/* Action Buttons */}
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-semibold text-gray-900">Campaign Overview</h2>
        <div className="flex gap-3">
          <button
            onClick={onRefresh}
            className="flex items-center px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
          >
            <RefreshCw className="w-4 h-4 mr-2" />
            Refresh
          </button>
          <button className="flex items-center px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50">
            <Download className="w-4 h-4 mr-2" />
            Export Report
          </button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, index) => {
          const Icon = stat.icon;
          return (
            <div key={index} className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center justify-between mb-4">
                <div className={`p-2 rounded-lg bg-${stat.color}-100`}>
                  <Icon className={`w-6 h-6 text-${stat.color}-600`} />
                </div>
                {stat.trend && (
                  <span className={`text-sm font-medium ${stat.trend > 0 ? 'text-green-600' : 'text-red-600'}`}>
                    {stat.trend > 0 ? '+' : ''}{stat.trend}%
                  </span>
                )}
              </div>
              <h3 className="text-2xl font-bold text-gray-900">{stat.value}</h3>
              <p className="text-sm text-gray-600 mt-1">{stat.label}</p>
              {stat.subtext && (
                <p className="text-xs text-gray-500 mt-1">{stat.subtext}</p>
              )}
            </div>
          );
        })}
      </div>

      {/* Response Funnel */}
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Response Funnel</h3>
        <div className="space-y-3">
          <FunnelStep 
            label="Emails Sent" 
            value={analytics.totalSent} 
            percentage={100}
            color="blue"
          />
          <FunnelStep 
            label="Emails Opened" 
            value={analytics.totalOpened} 
            percentage={analytics.totalSent ? (analytics.totalOpened / analytics.totalSent) * 100 : 0}
            color="indigo"
          />
          <FunnelStep 
            label="Links Clicked" 
            value={analytics.totalClicked} 
            percentage={analytics.totalSent ? (analytics.totalClicked / analytics.totalSent) * 100 : 0}
            color="purple"
          />
          <FunnelStep 
            label="Responded" 
            value={analytics.totalResponded} 
            percentage={analytics.totalSent ? (analytics.totalResponded / analytics.totalSent) * 100 : 0}
            color="green"
          />
          <FunnelStep 
            label="Interested" 
            value={analytics.totalInterested} 
            percentage={analytics.totalSent ? (analytics.totalInterested / analytics.totalSent) * 100 : 0}
            color="emerald"
          />
        </div>
      </div>

      {/* Recent Activity */}
      <div className="bg-white rounded-lg shadow">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900">Recent Activity</h3>
        </div>
        <div className="divide-y divide-gray-200">
          {recentActivity.map((activity) => (
            <ActivityItem key={activity.id} activity={activity} />
          ))}
          {recentActivity.length === 0 && (
            <div className="px-6 py-8 text-center text-gray-500">
              No recent activity
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// Checks Tab Component
const ChecksTab = ({ data, onRefresh }) => {
  const [filter, setFilter] = useState('all');
  const [selectedChecks, setSelectedChecks] = useState([]);
  const [actionMenu, setActionMenu] = useState(null);
  
  const { checks = [] } = data;

  const filters = [
    { id: 'all', label: 'All', count: checks.length },
    { id: 'no_response', label: 'No Response', count: checks.filter(c => c.interestedStatus === 'no_response').length },
    { id: 'interested', label: 'Interested', count: checks.filter(c => c.interestedStatus === 'interested').length },
    { id: 'not_interested', label: 'Not Interested', count: checks.filter(c => c.interestedStatus === 'not_interested').length },
    { id: 'pending', label: 'Email Pending', count: checks.filter(c => !c.emailSent).length }
  ];

  const filteredChecks = filter === 'all' 
    ? checks 
    : filter === 'pending'
    ? checks.filter(c => !c.emailSent)
    : checks.filter(c => c.interestedStatus === filter);

  const handleBulkAction = async (action) => {
    if (selectedChecks.length === 0) return;

    try {
      const response = await fetch('/api/admin/availability-checks/bulk-action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ checkIds: selectedChecks, action })
      });

      if (response.ok) {
        onRefresh();
        setSelectedChecks([]);
      }
    } catch (error) {
      console.error('Bulk action failed:', error);
    }
  };

  return (
    <div className="space-y-6">
      {/* Filters and Actions */}
      <div className="flex justify-between items-center">
        <div className="flex gap-2">
          {filters.map((f) => (
            <button
              key={f.id}
              onClick={() => setFilter(f.id)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                filter === f.id
                  ? 'bg-indigo-100 text-indigo-700'
                  : 'bg-white text-gray-700 hover:bg-gray-50'
              }`}
            >
              {f.label}
              <span className="ml-2 text-xs bg-gray-200 px-2 py-0.5 rounded-full">
                {f.count}
              </span>
            </button>
          ))}
        </div>

        {selectedChecks.length > 0 && (
          <div className="flex items-center gap-3">
            <span className="text-sm text-gray-600">
              {selectedChecks.length} selected
            </span>
            <button
              onClick={() => handleBulkAction('resend')}
              className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700"
            >
              Resend Emails
            </button>
            <button
              onClick={() => handleBulkAction('cancel')}
              className="px-4 py-2 bg-red-600 text-white rounded-lg text-sm font-medium hover:bg-red-700"
            >
              Cancel Checks
            </button>
          </div>
        )}
      </div>

      {/* Checks Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left">
                <input
                  type="checkbox"
                  checked={selectedChecks.length === filteredChecks.length && filteredChecks.length > 0}
                  onChange={(e) => {
                    if (e.target.checked) {
                      setSelectedChecks(filteredChecks.map(c => c.id));
                    } else {
                      setSelectedChecks([]);
                    }
                  }}
                  className="rounded border-gray-300"
                />
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Talent
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Status
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Email Status
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Response
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Rate
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Last Activity
              </th>
              <th className="relative px-6 py-3">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {filteredChecks.map((check) => (
              <CheckRow 
                key={check.id} 
                check={check} 
                selected={selectedChecks.includes(check.id)}
                onSelect={(checked) => {
                  if (checked) {
                    setSelectedChecks([...selectedChecks, check.id]);
                  } else {
                    setSelectedChecks(selectedChecks.filter(id => id !== check.id));
                  }
                }}
                onAction={(action) => console.log('Action:', action, check.id)}
              />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

// Analytics Tab Component
const AnalyticsTab = ({ data }) => {
  const { analytics = {}, checks = [] } = data;

  // Decline reasons data
  const declineReasons = [
    { reason: 'Location', count: analytics.declinedLocation || 0, color: 'bg-red-500' },
    { reason: 'Rate', count: analytics.declinedRate || 0, color: 'bg-orange-500' },
    { reason: 'Timing', count: analytics.declinedTiming || 0, color: 'bg-yellow-500' },
    { reason: 'Legal', count: analytics.declinedLegal || 0, color: 'bg-purple-500' },
    { reason: 'Availability', count: analytics.declinedAvailability || 0, color: 'bg-pink-500' },
    { reason: 'Project Fit', count: analytics.declinedProjectFit || 0, color: 'bg-indigo-500' },
    { reason: 'Other', count: analytics.declinedOther || 0, color: 'bg-gray-500' }
  ];

  const totalDeclines = declineReasons.reduce((sum, r) => sum + r.count, 0);

  // Response time distribution
  const responseTimeRanges = [
    { range: '0-6h', count: checks.filter(c => c.responseTimeHours <= 6).length },
    { range: '6-12h', count: checks.filter(c => c.responseTimeHours > 6 && c.responseTimeHours <= 12).length },
    { range: '12-24h', count: checks.filter(c => c.responseTimeHours > 12 && c.responseTimeHours <= 24).length },
    { range: '24-48h', count: checks.filter(c => c.responseTimeHours > 24 && c.responseTimeHours <= 48).length },
    { range: '48h+', count: checks.filter(c => c.responseTimeHours > 48).length }
  ];

  return (
    <div className="space-y-6">
      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <MetricCard
          title="Average Response Rate"
          value={`${analytics.totalSent ? Math.round((analytics.totalResponded / analytics.totalSent) * 100) : 0}%`}
          subtitle="Across all availability checks"
          icon={CheckCircle}
        />
        <MetricCard
          title="Average Response Time"
          value={`${analytics.avgResponseTimeHours || 0}h`}
          subtitle="From email sent to response"
          icon={Clock}
        />
        <MetricCard
          title="Interest Rate"
          value={`${analytics.totalResponded ? Math.round((analytics.totalInterested / analytics.totalResponded) * 100) : 0}%`}
          subtitle="Of those who responded"
          icon={TrendingUp}
        />
      </div>

      {/* Decline Reasons */}
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Decline Reasons</h3>
        {totalDeclines > 0 ? (
          <div className="space-y-3">
            {declineReasons.map((reason) => (
              <div key={reason.reason} className="flex items-center">
                <div className="w-32 text-sm text-gray-600">{reason.reason}</div>
                <div className="flex-1 mx-4">
                  <div className="bg-gray-200 rounded-full h-6 overflow-hidden">
                    <div
                      className={`${reason.color} h-full transition-all duration-500`}
                      style={{ width: `${(reason.count / totalDeclines) * 100}%` }}
                    />
                  </div>
                </div>
                <div className="w-20 text-right text-sm font-medium text-gray-900">
                  {reason.count} ({Math.round((reason.count / totalDeclines) * 100)}%)
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-gray-500 text-center py-8">No decline data available yet</p>
        )}
      </div>

      {/* Response Time Distribution */}
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Response Time Distribution</h3>
        <div className="space-y-3">
          {responseTimeRanges.map((range) => (
            <div key={range.range} className="flex items-center">
              <div className="w-20 text-sm text-gray-600">{range.range}</div>
              <div className="flex-1 mx-4">
                <div className="bg-gray-200 rounded h-8 overflow-hidden">
                  <div
                    className="bg-indigo-500 h-full flex items-center justify-end pr-2 transition-all duration-500"
                    style={{ width: `${checks.length ? (range.count / checks.length) * 100 : 0}%` }}
                  >
                    {range.count > 0 && (
                      <span className="text-xs text-white font-medium">{range.count}</span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Rate Analysis */}
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Rate Analysis</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <h4 className="text-sm font-medium text-gray-700 mb-2">Average Rates</h4>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-sm text-gray-600">Gross Rate (Client Pays)</span>
                <span className="font-medium">${(analytics.avgGrossRate || 0) / 100}/day</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-gray-600">Net Rate (Talent Receives)</span>
                <span className="font-medium">${(analytics.avgNetRate || 0) / 100}/day</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-gray-600">Platform Commission</span>
                <span className="font-medium">10%</span>
              </div>
            </div>
          </div>
          <div>
            <h4 className="text-sm font-medium text-gray-700 mb-2">Rate Acceptance</h4>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-sm text-gray-600">Accepted Proposed Rate</span>
                <span className="font-medium">{analytics.rateAcceptedCount || 0}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-gray-600">Rate Below Preference</span>
                <span className="font-medium">{analytics.belowPreferenceCount || 0}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// Email Performance Tab
const EmailPerformanceTab = ({ data }) => {
  const { analytics = {}, sequences = [] } = data;

  const emailMetrics = {
    sent: analytics.totalSent || 0,
    delivered: analytics.totalSent || 0, // Assuming 100% delivery for now
    opened: analytics.totalOpened || 0,
    clicked: analytics.totalClicked || 0,
    responded: analytics.totalResponded || 0
  };

  const sequencePerformance = sequences.map(seq => ({
    name: seq.name,
    sent: seq.sent || 0,
    opened: seq.opened || 0,
    clicked: seq.clicked || 0,
    responded: seq.responded || 0
  }));

  return (
    <div className="space-y-6">
      {/* Email Funnel */}
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Email Performance Funnel</h3>
        <div className="space-y-4">
          <EmailMetric
            label="Sent"
            value={emailMetrics.sent}
            percentage={100}
            icon={Send}
          />
          <EmailMetric
            label="Delivered"
            value={emailMetrics.delivered}
            percentage={emailMetrics.sent ? (emailMetrics.delivered / emailMetrics.sent) * 100 : 0}
            icon={CheckCircle}
          />
          <EmailMetric
            label="Opened"
            value={emailMetrics.opened}
            percentage={emailMetrics.sent ? (emailMetrics.opened / emailMetrics.sent) * 100 : 0}
            icon={Eye}
          />
          <EmailMetric
            label="Clicked"
            value={emailMetrics.clicked}
            percentage={emailMetrics.sent ? (emailMetrics.clicked / emailMetrics.sent) * 100 : 0}
            icon={MousePointer}
          />
          <EmailMetric
            label="Responded"
            value={emailMetrics.responded}
            percentage={emailMetrics.sent ? (emailMetrics.responded / emailMetrics.sent) * 100 : 0}
            icon={CheckCircle}
          />
        </div>
      </div>

      {/* Sequence Performance */}
      <div className="bg-white rounded-lg shadow">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900">Email Sequence Performance</h3>
        </div>
        <div className="p-6">
          <table className="min-w-full">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-left text-xs font-medium text-gray-500 uppercase tracking-wider pb-3">
                  Email Step
                </th>
                <th className="text-center text-xs font-medium text-gray-500 uppercase tracking-wider pb-3">
                  Sent
                </th>
                <th className="text-center text-xs font-medium text-gray-500 uppercase tracking-wider pb-3">
                  Open Rate
                </th>
                <th className="text-center text-xs font-medium text-gray-500 uppercase tracking-wider pb-3">
                  Click Rate
                </th>
                <th className="text-center text-xs font-medium text-gray-500 uppercase tracking-wider pb-3">
                  Response Rate
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              <tr>
                <td className="py-3 text-sm font-medium text-gray-900">Initial Email</td>
                <td className="py-3 text-sm text-center">{analytics.totalSent || 0}</td>
                <td className="py-3 text-sm text-center">
                  {analytics.totalSent ? `${Math.round((analytics.initialOpened / analytics.totalSent) * 100)}%` : '0%'}
                </td>
                <td className="py-3 text-sm text-center">
                  {analytics.totalSent ? `${Math.round((analytics.initialClicked / analytics.totalSent) * 100)}%` : '0%'}
                </td>
                <td className="py-3 text-sm text-center">
                  {analytics.totalSent ? `${Math.round((analytics.initialResponded / analytics.totalSent) * 100)}%` : '0%'}
                </td>
              </tr>
              <tr>
                <td className="py-3 text-sm font-medium text-gray-900">24h Follow-up</td>
                <td className="py-3 text-sm text-center">{analytics.followUp24Sent || 0}</td>
                <td className="py-3 text-sm text-center">
                  {analytics.followUp24Sent ? `${Math.round((analytics.followUp24Opened / analytics.followUp24Sent) * 100)}%` : '0%'}
                </td>
                <td className="py-3 text-sm text-center">
                  {analytics.followUp24Sent ? `${Math.round((analytics.followUp24Clicked / analytics.followUp24Sent) * 100)}%` : '0%'}
                </td>
                <td className="py-3 text-sm text-center">
                  {analytics.followUp24Sent ? `${Math.round((analytics.followUp24Responded / analytics.followUp24Sent) * 100)}%` : '0%'}
                </td>
              </tr>
              <tr>
                <td className="py-3 text-sm font-medium text-gray-900">48h Final Notice</td>
                <td className="py-3 text-sm text-center">{analytics.followUp48Sent || 0}</td>
                <td className="py-3 text-sm text-center">
                  {analytics.followUp48Sent ? `${Math.round((analytics.followUp48Opened / analytics.followUp48Sent) * 100)}%` : '0%'}
                </td>
                <td className="py-3 text-sm text-center">
                  {analytics.followUp48Sent ? `${Math.round((analytics.followUp48Clicked / analytics.followUp48Sent) * 100)}%` : '0%'}
                </td>
                <td className="py-3 text-sm text-center">
                  {analytics.followUp48Sent ? `${Math.round((analytics.followUp48Responded / analytics.followUp48Sent) * 100)}%` : '0%'}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* OneSignal Integration Status */}
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">OneSignal Integration Status</h3>
        <div className="space-y-3">
          <StatusItem label="Email Channel" status="active" />
          <StatusItem label="Push Notifications" status="configured" />
          <StatusItem label="Webhook Tracking" status="active" />
          <StatusItem label="Auto Follow-ups" status="active" />
        </div>
      </div>
    </div>
  );
};

// Configuration Tab
const ConfigurationTab = ({ data, onUpdate }) => {
  const [config, setConfig] = useState(data.config || {});
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      const response = await fetch(`/api/admin/projects/${data.projectId}/availability-config`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(config)
      });

      if (response.ok) {
        onUpdate();
      }
    } catch (error) {
      console.error('Error saving config:', error);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-6">Availability Check Configuration</h3>
        
        <div className="space-y-6">
          {/* Email Settings */}
          <div>
            <h4 className="text-sm font-medium text-gray-900 mb-4">Email Settings</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Response Deadline (hours)
                </label>
                <input
                  type="number"
                  value={config.responseDeadlineHours || 72}
                  onChange={(e) => setConfig({ ...config, responseDeadlineHours: parseInt(e.target.value) })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  First Reminder After (hours)
                </label>
                <input
                  type="number"
                  value={config.sendReminderAfterHours || 24}
                  onChange={(e) => setConfig({ ...config, sendReminderAfterHours: parseInt(e.target.value) })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>
          </div>

          {/* Rate Display Settings */}
          <div>
            <h4 className="text-sm font-medium text-gray-900 mb-4">Rate Display Settings</h4>
            <div className="space-y-3">
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={config.showNetRate !== false}
                  onChange={(e) => setConfig({ ...config, showNetRate: e.target.checked })}
                  className="rounded border-gray-300 text-indigo-600 mr-3"
                />
                <span className="text-sm text-gray-700">Show net rate (talent payment after commission)</span>
              </label>
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={config.showGrossRate || false}
                  onChange={(e) => setConfig({ ...config, showGrossRate: e.target.checked })}
                  className="rounded border-gray-300 text-indigo-600 mr-3"
                />
                <span className="text-sm text-gray-700">Show gross rate (what client pays)</span>
              </label>
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={config.showRateComparison !== false}
                  onChange={(e) => setConfig({ ...config, showRateComparison: e.target.checked })}
                  className="rounded border-gray-300 text-indigo-600 mr-3"
                />
                <span className="text-sm text-gray-700">Show rate vs. talent's standard rate</span>
              </label>
            </div>
          </div>

          {/* Requirements */}
          <div>
            <h4 className="text-sm font-medium text-gray-900 mb-4">Requirements</h4>
            <div className="space-y-3">
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={config.requireLocationConfirmation !== false}
                  onChange={(e) => setConfig({ ...config, requireLocationConfirmation: e.target.checked })}
                  className="rounded border-gray-300 text-indigo-600 mr-3"
                />
                <span className="text-sm text-gray-700">Require location confirmation</span>
              </label>
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={config.requireLegalConfirmation !== false}
                  onChange={(e) => setConfig({ ...config, requireLegalConfirmation: e.target.checked })}
                  className="rounded border-gray-300 text-indigo-600 mr-3"
                />
                <span className="text-sm text-gray-700">Require legal work authorization confirmation</span>
              </label>
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={config.requireRateConfirmation !== false}
                  onChange={(e) => setConfig({ ...config, requireRateConfirmation: e.target.checked })}
                  className="rounded border-gray-300 text-indigo-600 mr-3"
                />
                <span className="text-sm text-gray-700">Require rate acceptance</span>
              </label>
            </div>
          </div>

          {/* Tracking */}
          <div>
            <h4 className="text-sm font-medium text-gray-900 mb-4">Analytics & Tracking</h4>
            <div className="space-y-3">
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={config.trackEmailOpens !== false}
                  onChange={(e) => setConfig({ ...config, trackEmailOpens: e.target.checked })}
                  className="rounded border-gray-300 text-indigo-600 mr-3"
                />
                <span className="text-sm text-gray-700">Track email opens</span>
              </label>
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={config.trackEmailClicks !== false}
                  onChange={(e) => setConfig({ ...config, trackEmailClicks: e.target.checked })}
                  className="rounded border-gray-300 text-indigo-600 mr-3"
                />
                <span className="text-sm text-gray-700">Track link clicks</span>
              </label>
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={config.generateAnalyticsReport !== false}
                  onChange={(e) => setConfig({ ...config, generateAnalyticsReport: e.target.checked })}
                  className="rounded border-gray-300 text-indigo-600 mr-3"
                />
                <span className="text-sm text-gray-700">Generate analytics reports</span>
              </label>
            </div>
          </div>

          <div className="pt-4">
            <button
              onClick={handleSave}
              disabled={saving}
              className="px-6 py-2 bg-indigo-600 text-white rounded-lg font-medium hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {saving ? 'Saving...' : 'Save Configuration'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// Helper Components
const FunnelStep = ({ label, value, percentage, color }) => (
  <div className="flex items-center">
    <div className="w-32 text-sm text-gray-600">{label}</div>
    <div className="flex-1 mx-4">
      <div className="bg-gray-200 rounded-full h-8 overflow-hidden">
        <div
          className={`bg-${color}-500 h-full flex items-center justify-end pr-2 transition-all duration-500`}
          style={{ width: `${percentage}%` }}
        >
          <span className="text-xs text-white font-medium">{value}</span>
        </div>
      </div>
    </div>
    <div className="w-16 text-right text-sm font-medium text-gray-900">
      {Math.round(percentage)}%
    </div>
  </div>
);

const ActivityItem = ({ activity }) => {
  const getActivityIcon = () => {
    if (activity.responseReceivedAt) return CheckCircle;
    if (activity.emailClickedAt) return MousePointer;
    if (activity.emailOpenedAt) return Eye;
    if (activity.emailSent) return Send;
    return AlertCircle;
  };

  const getActivityText = () => {
    if (activity.responseReceivedAt) {
      return `${activity.talentName} responded: ${activity.interestedStatus === 'interested' ? 'Interested' : 'Not Available'}`;
    }
    if (activity.emailClickedAt) return `${activity.talentName} clicked the response link`;
    if (activity.emailOpenedAt) return `${activity.talentName} opened the email`;
    if (activity.emailSent) return `Email sent to ${activity.talentName}`;
    return `Pending: ${activity.talentName}`;
  };

  const Icon = getActivityIcon();

  return (
    <div className="px-6 py-4 flex items-center justify-between hover:bg-gray-50">
      <div className="flex items-center">
        <Icon className="w-5 h-5 text-gray-400 mr-3" />
        <div>
          <p className="text-sm font-medium text-gray-900">{getActivityText()}</p>
          <p className="text-xs text-gray-500">
            {new Date(activity.lastNotificationSentAt || activity.createdAt).toLocaleString()}
          </p>
        </div>
      </div>
      <ChevronRight className="w-5 h-5 text-gray-400" />
    </div>
  );
};

const CheckRow = ({ check, selected, onSelect, onAction }) => {
  const getStatusBadge = () => {
    const statusConfig = {
      interested: { color: 'green', label: 'Interested' },
      not_interested: { color: 'red', label: 'Not Available' },
      no_response: { color: 'gray', label: 'No Response' }
    };
    
    const config = statusConfig[check.interestedStatus] || statusConfig.no_response;
    
    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-${config.color}-100 text-${config.color}-800`}>
        {config.label}
      </span>
    );
  };

  const getEmailStatus = () => {
    if (check.emailClickedAt) return { icon: MousePointer, text: 'Clicked', color: 'text-green-600' };
    if (check.emailOpenedAt) return { icon: Eye, text: 'Opened', color: 'text-blue-600' };
    if (check.emailSent) return { icon: Send, text: 'Sent', color: 'text-gray-600' };
    return { icon: AlertCircle, text: 'Pending', color: 'text-yellow-600' };
  };

  const emailStatus = getEmailStatus();
  const EmailIcon = emailStatus.icon;

  return (
    <tr className={selected ? 'bg-indigo-50' : 'hover:bg-gray-50'}>
      <td className="px-6 py-4 whitespace-nowrap">
        <input
          type="checkbox"
          checked={selected}
          onChange={(e) => onSelect(e.target.checked)}
          className="rounded border-gray-300"
        />
      </td>
      <td className="px-6 py-4 whitespace-nowrap">
        <div>
          <div className="text-sm font-medium text-gray-900">{check.talentName}</div>
          <div className="text-xs text-gray-500">{check.talentEmail}</div>
        </div>
      </td>
      <td className="px-6 py-4 whitespace-nowrap">
        {getStatusBadge()}
      </td>
      <td className="px-6 py-4 whitespace-nowrap">
        <div className={`flex items-center text-sm ${emailStatus.color}`}>
          <EmailIcon className="w-4 h-4 mr-1" />
          {emailStatus.text}
        </div>
      </td>
      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
        {check.responseReceivedAt ? (
          <div>
            <div>{new Date(check.responseReceivedAt).toLocaleDateString()}</div>
            <div className="text-xs text-gray-500">
              {check.responseTimeHours}h response time
            </div>
          </div>
        ) : (
          <span className="text-gray-500">-</span>
        )}
      </td>
      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
        {check.netRate ? (
          <div>
            <div>${check.netRate / 100}/day</div>
            {check.rateAccepted && (
              <span className="text-xs text-green-600">Accepted</span>
            )}
          </div>
        ) : (
          <span className="text-gray-500">-</span>
        )}
      </td>
      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
        {new Date(check.lastNotificationSentAt || check.createdAt).toLocaleDateString()}
      </td>
      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
        <button
          onClick={() => onAction('view')}
          className="text-indigo-600 hover:text-indigo-900"
        >
          View
        </button>
      </td>
    </tr>
  );
};

const MetricCard = ({ title, value, subtitle, icon: Icon }) => (
  <div className="bg-white rounded-lg shadow p-6">
    <div className="flex items-center justify-between mb-4">
      <h4 className="text-sm font-medium text-gray-900">{title}</h4>
      <Icon className="w-5 h-5 text-gray-400" />
    </div>
    <p className="text-2xl font-bold text-gray-900">{value}</p>
    <p className="text-xs text-gray-500 mt-1">{subtitle}</p>
  </div>
);

const EmailMetric = ({ label, value, percentage, icon: Icon }) => (
  <div className="flex items-center justify-between">
    <div className="flex items-center">
      <Icon className="w-5 h-5 text-gray-400 mr-3" />
      <span className="text-sm font-medium text-gray-900">{label}</span>
    </div>
    <div className="flex items-center">
      <span className="text-sm text-gray-900 mr-3">{value}</span>
      <span className="text-sm text-gray-500">({Math.round(percentage)}%)</span>
    </div>
  </div>
);

const StatusItem = ({ label, status }) => {
  const statusConfig = {
    active: { color: 'green', text: 'Active' },
    configured: { color: 'blue', text: 'Configured' },
    pending: { color: 'yellow', text: 'Pending' },
    error: { color: 'red', text: 'Error' }
  };
  
  const config = statusConfig[status] || statusConfig.pending;
  
  return (
    <div className="flex items-center justify-between py-2">
      <span className="text-sm text-gray-700">{label}</span>
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-${config.color}-100 text-${config.color}-800`}>
        {config.text}
      </span>
    </div>
  );
};

export default AvailabilityCheckDashboard;