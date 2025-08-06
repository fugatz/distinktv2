import React, { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import AdminLayout from '@/components/admin/layout';
import AvailabilityCheckDashboard from '@/components/admin/AvailabilityCheckDashboard';
import { ArrowLeft, Send, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';

interface Project {
  id: number;
  title: string;
  clientName?: string;
  status: string;
  deadline?: string;
}

interface AvailabilityCheckPageProps {
  projectId?: string;
}

export default function AdminAvailabilityCheckPage({ projectId: propProjectId }: AvailabilityCheckPageProps = {}) {
  const { toast } = useToast();
  const [location, setLocation] = useLocation();
  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);
  const [showSendModal, setShowSendModal] = useState(false);

  // Extract projectId from URL path or props
  const urlProjectId = location.split('/')[3]; // /admin/projects/[projectId]/availability
  const projectId = propProjectId || (urlProjectId && !isNaN(Number(urlProjectId)) ? urlProjectId : null);

  useEffect(() => {
    if (projectId) {
      fetchProject();
    } else {
      setLoading(false);
    }
  }, [projectId]);

  const fetchProject = async () => {
    if (!projectId) return;
    
    try {
      const response = await fetch(`/api/admin/projects/${projectId}`);
      if (response.ok) {
        const data = await response.json();
        setProject(data);
      }
    } catch (error) {
      console.error('Error fetching project:', error);
    } finally {
      setLoading(false);
    }
  };

  // Render dashboard even without project ID for general availability view
  if (!projectId) {
    return (
      <AdminLayout>
        <div className="space-y-6">
          <div className="flex items-center gap-4 mb-6">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setLocation('/admin/dashboard')}
              className="flex items-center gap-2"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Admin
            </Button>
            <h1 className="text-2xl font-bold text-gray-900">All Availability Checks</h1>
          </div>
          <AvailabilityCheckDashboard />
        </div>
      </AdminLayout>
    );
  }

  if (loading) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center min-h-screen">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="py-4 flex items-center justify-between">
            <div className="flex items-center">
              <button
                onClick={() => setLocation('/admin/projects')}
                className="mr-4 p-2 rounded-lg hover:bg-gray-100 transition-colors"
              >
                <ArrowLeft className="w-5 h-5 text-gray-600" />
              </button>
              <div>
                <h1 className="text-xl font-semibold text-gray-900">
                  Availability Checks - {project?.title || 'Loading...'}
                </h1>
                <p className="text-sm text-gray-600 mt-1">
                  Project ID: {projectId} • Status: {project?.status || 'Unknown'}
                </p>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              <button
                onClick={() => window.location.reload()}
                className="flex items-center px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
              >
                <RefreshCw className="w-4 h-4 mr-2" />
                Refresh
              </button>
              <button
                onClick={() => setShowSendModal(true)}
                className="flex items-center px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700"
              >
                <Send className="w-4 h-4 mr-2" />
                Send New Checks
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Dashboard Component */}
      <AvailabilityCheckDashboard projectId={parseInt(projectId)} />

      {/* Send Modal */}
      {showSendModal && (
        <SendAvailabilityModal
          projectId={parseInt(projectId)}
          onClose={() => setShowSendModal(false)}
          onSuccess={() => {
            setShowSendModal(false);
            window.location.reload();
          }}
        />
      )}
    </AdminLayout>
  );
}

// Send Availability Modal Component
const SendAvailabilityModal = ({ projectId, onClose, onSuccess }: {
  projectId: number;
  onClose: () => void;
  onSuccess: () => void;
}) => {
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [availableTalent, setAvailableTalent] = useState<any[]>([]);
  const [selectedTalent, setSelectedTalent] = useState<any[]>([]);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    fetchAvailableTalent();
  }, [projectId]);

  const fetchAvailableTalent = async () => {
    try {
      const response = await fetch(`/api/admin/projects/${projectId}/available-talent`);
      if (response.ok) {
        const data = await response.json();
        setAvailableTalent(data.talent || []);
      }
    } catch (error) {
      console.error('Error fetching available talent:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSend = async () => {
    if (selectedTalent.length === 0) return;

    setSending(true);
    try {
      const response = await fetch(`/api/projects/${projectId}/availability-checks`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          talentList: selectedTalent.map(t => ({
            id: t.userId,
            type: t.type,
            email: t.email,
            name: t.name,
            dayRate: t.dayRate
          }))
        })
      });

      if (response.ok) {
        onSuccess();
      } else {
        throw new Error('Failed to send availability checks');
      }
    } catch (error) {
      console.error('Error sending availability checks:', error);
      alert('Failed to send availability checks. Please try again.');
    } finally {
      setSending(false);
    }
  };

  const filteredTalent = filter === 'all' 
    ? availableTalent 
    : availableTalent.filter(t => t.type === filter);

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-hidden">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold text-gray-900">Send Availability Checks</h2>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-500"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="px-6 py-4 overflow-y-auto" style={{ maxHeight: 'calc(90vh - 200px)' }}>
          {loading ? (
            <div className="flex justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
            </div>
          ) : (
            <div>
              {/* Filters */}
              <div className="mb-4 flex items-center justify-between">
                <div className="flex gap-2">
                  <button
                    onClick={() => setFilter('all')}
                    className={`px-3 py-1 rounded-lg text-sm font-medium ${
                      filter === 'all' ? 'bg-indigo-100 text-indigo-700' : 'bg-gray-100 text-gray-700'
                    }`}
                  >
                    All ({availableTalent.length})
                  </button>
                  <button
                    onClick={() => setFilter('director')}
                    className={`px-3 py-1 rounded-lg text-sm font-medium ${
                      filter === 'director' ? 'bg-indigo-100 text-indigo-700' : 'bg-gray-100 text-gray-700'
                    }`}
                  >
                    Directors ({availableTalent.filter(t => t.type === 'director').length})
                  </button>
                </div>
                <div className="text-sm text-gray-600">
                  {selectedTalent.length} selected
                </div>
              </div>

              {/* Talent List */}
              <div className="border rounded-lg divide-y divide-gray-200">
                {filteredTalent.length === 0 ? (
                  <div className="px-6 py-8 text-center text-gray-500">
                    No available talent found for this project
                  </div>
                ) : (
                  filteredTalent.map((talent) => (
                    <label
                      key={talent.id}
                      className="flex items-center px-6 py-4 hover:bg-gray-50 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={selectedTalent.some(t => t.id === talent.id)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedTalent([...selectedTalent, talent]);
                          } else {
                            setSelectedTalent(selectedTalent.filter(t => t.id !== talent.id));
                          }
                        }}
                        className="rounded border-gray-300 text-indigo-600 mr-4"
                      />
                      <div className="flex-1">
                        <div className="flex items-center">
                          <span className="font-medium text-gray-900">{talent.name}</span>
                          <span className="ml-2 px-2 py-0.5 text-xs rounded-full bg-gray-100 text-gray-600">
                            {talent.type}
                          </span>
                        </div>
                        <div className="text-sm text-gray-600 mt-1">
                          {talent.email} • ${talent.dayRate || 0}/day
                        </div>
                        <div className="text-xs text-gray-500 mt-1">
                          {talent.location} • {talent.matchScore || 0}% match
                        </div>
                      </div>
                    </label>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-4 border-t border-gray-200 bg-gray-50">
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-600">
              Emails will be sent via OneSignal with automated follow-ups
            </p>
            <div className="flex gap-3">
              <button
                onClick={onClose}
                className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={handleSend}
                disabled={selectedTalent.length === 0 || sending}
                className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
              >
                {sending ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Sending...
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4 mr-2" />
                    Send {selectedTalent.length} Check{selectedTalent.length !== 1 ? 's' : ''}
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};