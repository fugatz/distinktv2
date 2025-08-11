import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  Users, 
  RefreshCw, 
  AlertCircle, 
  CheckCircle, 
  Clock,
  ExternalLink,
  Unlink,
  Eye,
  Settings
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

interface TikTokConnectionStatus {
  creatorId: number;
  creatorName: string;
  creatorProfileImage?: string;
  connected: boolean;
  status: 'connected' | 'expired' | 'revoked' | 'error' | 'not_connected';
  needsRefresh: boolean;
  isExpired: boolean;
  lastUsed?: string;
  account?: {
    username: string;
    followers: number;
    isVerified: boolean;
    profileImage: string;
    lastSynced?: string;
  };
  errorCount?: number;
  lastError?: string;
}

interface AdminTikTokManagementProps {
  onRefresh?: () => void;
}

export function AdminTikTokManagement({ onRefresh }: AdminTikTokManagementProps) {
  const [connections, setConnections] = useState<TikTokConnectionStatus[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState<Set<number>>(new Set());

  useEffect(() => {
    fetchTikTokConnections();
  }, []);

  const fetchTikTokConnections = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // First get all creators
      const creatorsResponse = await fetch('/api/creators');
      const creatorsData = await creatorsResponse.json();
      
      if (!creatorsResponse.ok) {
        throw new Error(creatorsData.error || 'Failed to fetch creators');
      }

      // Then check TikTok status for each creator
      const connectionPromises = creatorsData.creators.map(async (creator: any) => {
        try {
          const statusResponse = await fetch(`/api/tiktok/status/${creator.id}`);
          const statusData = await statusResponse.json();
          
          return {
            creatorId: creator.id,
            creatorName: creator.displayName,
            creatorProfileImage: creator.user?.profileImageUrl,
            ...statusData
          };
        } catch (err) {
          return {
            creatorId: creator.id,
            creatorName: creator.displayName,
            creatorProfileImage: creator.user?.profileImageUrl,
            connected: false,
            status: 'error' as const,
            needsRefresh: false,
            isExpired: false,
            lastError: 'Failed to check status'
          };
        }
      });

      const allConnections = await Promise.all(connectionPromises);
      setConnections(allConnections);
      onRefresh?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch TikTok connections');
    } finally {
      setLoading(false);
    }
  };

  const handleRefreshToken = async (creatorId: number) => {
    try {
      setRefreshing(prev => new Set(prev.add(creatorId)));
      setError(null);
      
      const response = await fetch(`/api/tiktok/refresh/${creatorId}`, {
        method: 'POST'
      });
      
      const data = await response.json();
      
      if (response.ok) {
        // Refresh the connections list
        await fetchTikTokConnections();
      } else {
        setError(`Failed to refresh token for creator ${creatorId}: ${data.error}`);
      }
    } catch (err) {
      setError(`Network error refreshing token for creator ${creatorId}`);
    } finally {
      setRefreshing(prev => {
        const next = new Set(prev);
        next.delete(creatorId);
        return next;
      });
    }
  };

  const handleDisconnect = async (creatorId: number, creatorName: string) => {
    if (!confirm(`Are you sure you want to disconnect TikTok for ${creatorName}?`)) {
      return;
    }

    try {
      setRefreshing(prev => new Set(prev.add(creatorId)));
      setError(null);
      
      const response = await fetch(`/api/tiktok/disconnect/${creatorId}`, {
        method: 'DELETE'
      });
      
      const data = await response.json();
      
      if (response.ok) {
        // Refresh the connections list
        await fetchTikTokConnections();
      } else {
        setError(`Failed to disconnect TikTok for ${creatorName}: ${data.error}`);
      }
    } catch (err) {
      setError(`Network error disconnecting TikTok for ${creatorName}`);
    } finally {
      setRefreshing(prev => {
        const next = new Set(prev);
        next.delete(creatorId);
        return next;
      });
    }
  };

  const formatFollowers = (count: number) => {
    if (count >= 1000000) {
      return `${(count / 1000000).toFixed(1)}M`;
    } else if (count >= 1000) {
      return `${(count / 1000).toFixed(1)}K`;
    }
    return count.toString();
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'connected':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'expired':
      case 'error':
        return <AlertCircle className="h-4 w-4 text-red-500" />;
      case 'revoked':
        return <Unlink className="h-4 w-4 text-orange-500" />;
      case 'not_connected':
        return <Clock className="h-4 w-4 text-gray-500" />;
      default:
        return <AlertCircle className="h-4 w-4 text-yellow-500" />;
    }
  };

  const getStatusBadge = (status: string, needsRefresh: boolean) => {
    if (needsRefresh && status === 'connected') {
      return <Badge variant="outline" className="text-yellow-600 border-yellow-600">Needs Refresh</Badge>;
    }
    
    switch (status) {
      case 'connected':
        return <Badge variant="outline" className="text-green-600 border-green-600">Connected</Badge>;
      case 'expired':
        return <Badge variant="destructive">Expired</Badge>;
      case 'error':
        return <Badge variant="destructive">Error</Badge>;
      case 'revoked':
        return <Badge variant="outline" className="text-orange-600 border-orange-600">Disconnected</Badge>;
      case 'not_connected':
        return <Badge variant="secondary">Not Connected</Badge>;
      default:
        return <Badge variant="outline">Unknown</Badge>;
    }
  };

  const connectedCount = connections.filter(c => c.connected).length;
  const needsRefreshCount = connections.filter(c => c.needsRefresh).length;
  const errorCount = connections.filter(c => c.status === 'error' || c.status === 'expired').length;

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5" />
            TikTok Connections
          </CardTitle>
          <CardDescription>Manage TikTok API connections for creators</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="animate-pulse space-y-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="flex items-center space-x-4 p-4 border rounded-lg">
                <div className="w-12 h-12 bg-gray-200 rounded-full"></div>
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-gray-200 rounded w-48"></div>
                  <div className="h-3 bg-gray-200 rounded w-32"></div>
                </div>
                <div className="w-20 h-6 bg-gray-200 rounded"></div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Settings className="h-5 w-5" />
              TikTok Connections
            </CardTitle>
            <CardDescription>
              Manage TikTok API connections for creators
            </CardDescription>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={fetchTikTokConnections}
            disabled={loading}
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {error && (
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {/* Summary Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="text-center space-y-1">
            <div className="text-2xl font-bold">{connections.length}</div>
            <div className="text-sm text-gray-500">Total Creators</div>
          </div>
          <div className="text-center space-y-1">
            <div className="text-2xl font-bold text-green-600">{connectedCount}</div>
            <div className="text-sm text-gray-500">Connected</div>
          </div>
          <div className="text-center space-y-1">
            <div className="text-2xl font-bold text-yellow-600">{needsRefreshCount}</div>
            <div className="text-sm text-gray-500">Need Refresh</div>
          </div>
          <div className="text-center space-y-1">
            <div className="text-2xl font-bold text-red-600">{errorCount}</div>
            <div className="text-sm text-gray-500">Issues</div>
          </div>
        </div>

        {/* Creator Connections List */}
        <div className="space-y-4">
          {connections.map((connection) => (
            <div
              key={connection.creatorId}
              className="flex items-center justify-between p-4 border rounded-lg"
            >
              <div className="flex items-center space-x-4">
                <Avatar className="h-12 w-12">
                  <AvatarImage src={connection.creatorProfileImage} />
                  <AvatarFallback>
                    {connection.creatorName.substring(0, 2).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h4 className="font-medium">{connection.creatorName}</h4>
                    {getStatusIcon(connection.status)}
                  </div>
                  
                  {connection.account ? (
                    <div className="flex items-center gap-4 text-sm text-gray-600">
                      <span>@{connection.account.username}</span>
                      <span className="flex items-center gap-1">
                        <Users className="h-3 w-3" />
                        {formatFollowers(connection.account.followers)}
                      </span>
                      {connection.account.isVerified && (
                        <Badge variant="secondary" className="text-xs">Verified</Badge>
                      )}
                    </div>
                  ) : (
                    <div className="text-sm text-gray-500">No TikTok account connected</div>
                  )}
                  
                  {connection.lastUsed && (
                    <div className="text-xs text-gray-400">
                      Last used {formatDistanceToNow(new Date(connection.lastUsed))} ago
                    </div>
                  )}
                  
                  {connection.lastError && (
                    <div className="text-xs text-red-500">
                      Error: {connection.lastError}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2">
                {getStatusBadge(connection.status, connection.needsRefresh)}
                
                {connection.connected && (
                  <div className="flex gap-1">
                    {(connection.needsRefresh || connection.status === 'expired') && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleRefreshToken(connection.creatorId)}
                        disabled={refreshing.has(connection.creatorId)}
                      >
                        {refreshing.has(connection.creatorId) ? (
                          <RefreshCw className="h-3 w-3 animate-spin" />
                        ) : (
                          <RefreshCw className="h-3 w-3" />
                        )}
                      </Button>
                    )}
                    
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => window.open(`/creators/${connection.creatorId}`, '_blank')}
                    >
                      <Eye className="h-3 w-3" />
                    </Button>
                    
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDisconnect(connection.creatorId, connection.creatorName)}
                      disabled={refreshing.has(connection.creatorId)}
                    >
                      <Unlink className="h-3 w-3" />
                    </Button>
                  </div>
                )}
                
                {!connection.connected && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => window.open(`/creators/${connection.creatorId}`, '_blank')}
                  >
                    <ExternalLink className="h-3 w-3 mr-1" />
                    Connect
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>

        {connections.length === 0 && !loading && (
          <div className="text-center py-8 text-gray-500">
            No creators found. Create some creator profiles first.
          </div>
        )}
      </CardContent>
    </Card>
  );
}