import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  History, 
  User, 
  Bot, 
  Clock, 
  ChevronDown, 
  ChevronUp,
  TrendingUp,
  FileText,
  Quote
} from 'lucide-react';
import { apiRequest } from '@/lib/queryClient';

interface FieldHistoryEntry {
  id: number;
  fieldKey: string;
  previousValue: string | null;
  newValue: string;
  sourceSpans: Array<{
    page: number;
    quote: string;
    start?: number;
  }>;
  actorType: 'user' | 'ai';
  actorId: string;
  createdAt: string;
}

interface AIMetadata {
  confidence: number;
  sourceSpans: Array<{
    page: number;
    quote: string;
    start?: number;
  }>;
  model: string;
  promptVersion: string;
  lastSuggestion?: {
    action: 'accept' | 'reject' | 'modify';
    reasoning: string;
    createdAt: string;
  };
  lastFinalizedAt?: string;
  status: 'ok' | 'needs_citation' | 'pending';
}

interface FieldHistoryResponse {
  success: boolean;
  history: FieldHistoryEntry[];
  aiMeta: AIMetadata | null;
  fieldKey: string;
}

interface FieldHistoryPanelProps {
  projectId: number;
  fieldKey: string;
  isOpen?: boolean;
  onToggle?: () => void;
  className?: string;
}

export function FieldHistoryPanel({
  projectId,
  fieldKey,
  isOpen = false,
  onToggle,
  className
}: FieldHistoryPanelProps) {
  const [expanded, setExpanded] = useState(isOpen);

  const { data: historyData, isLoading, error } = useQuery({
    queryKey: ['field-history', projectId, fieldKey],
    queryFn: async () => {
      const response = await apiRequest('GET', `/api/projects/${projectId}/fields/${fieldKey}/history?limit=10`);
      return response as FieldHistoryResponse;
    },
    enabled: expanded && projectId > 0,
    staleTime: 30 * 1000, // Cache for 30 seconds
  });

  const handleToggle = () => {
    setExpanded(!expanded);
    onToggle?.();
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'ok': return 'bg-green-100 text-green-800 border-green-200';
      case 'needs_citation': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'pending': return 'bg-blue-100 text-blue-800 border-blue-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 0.8) return 'text-green-600';
    if (confidence >= 0.6) return 'text-yellow-600';
    return 'text-red-600';
  };

  return (
    <Card className={className} data-testid={`card-history-${fieldKey}`}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm flex items-center gap-2">
            <History className="h-4 w-4" />
            Field History
            {historyData?.history && historyData.history.length > 0 && (
              <Badge variant="secondary">{historyData.history.length}</Badge>
            )}
          </CardTitle>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleToggle}
            data-testid={`button-toggle-history-${fieldKey}`}
          >
            {expanded ? (
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
          </Button>
        </div>
      </CardHeader>

      {expanded && (
        <CardContent className="pt-0">
          {isLoading && (
            <div className="flex items-center justify-center py-4">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-gray-900"></div>
              <span className="ml-2 text-sm text-gray-600">Loading history...</span>
            </div>
          )}

          {error && (
            <div className="text-sm text-red-600 py-4">
              Failed to load field history
            </div>
          )}

          {historyData && (
            <div className="space-y-4">
              {/* AI Metadata Section */}
              {historyData.aiMeta && (
                <Card className="bg-blue-50 border-blue-200">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm flex items-center gap-2">
                      <Bot className="h-4 w-4 text-blue-500" />
                      AI Enhancement Status
                      <Badge className={getStatusColor(historyData.aiMeta.status)}>
                        {historyData.aiMeta.status.replace('_', ' ')}
                      </Badge>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <div className="grid gap-3">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-gray-600">Confidence:</span>
                        <span className={`font-medium ${getConfidenceColor(historyData.aiMeta.confidence)}`}>
                          {Math.round(historyData.aiMeta.confidence * 100)}%
                        </span>
                      </div>
                      
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-gray-600">Model:</span>
                        <span className="font-medium">{historyData.aiMeta.model}</span>
                      </div>

                      {historyData.aiMeta.lastSuggestion && (
                        <div className="text-sm">
                          <span className="text-gray-600">Last Action:</span>
                          <Badge variant="outline" className="ml-2">
                            {historyData.aiMeta.lastSuggestion.action}
                          </Badge>
                          <p className="text-xs text-gray-500 mt-1">
                            {formatDate(historyData.aiMeta.lastSuggestion.createdAt)}
                          </p>
                        </div>
                      )}

                      {historyData.aiMeta.sourceSpans && historyData.aiMeta.sourceSpans.length > 0 && (
                        <div className="text-sm">
                          <span className="text-gray-600 flex items-center gap-1">
                            <Quote className="h-3 w-3" />
                            Citations:
                          </span>
                          <div className="flex flex-wrap gap-1 mt-1">
                            {historyData.aiMeta.sourceSpans.map((span, index) => (
                              <Badge key={index} variant="secondary" className="text-xs">
                                Page {span.page}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* History Timeline */}
              {historyData.history && historyData.history.length > 0 ? (
                <div className="space-y-3">
                  <h4 className="text-sm font-medium flex items-center gap-2">
                    <Clock className="h-4 w-4" />
                    Change History
                  </h4>
                  
                  <ScrollArea className="max-h-64">
                    <div className="space-y-3 pr-4">
                      {historyData.history.map((entry, index) => (
                        <div
                          key={entry.id}
                          className="flex gap-3 p-3 bg-gray-50 rounded border"
                          data-testid={`history-entry-${fieldKey}-${index}`}
                        >
                          <div className="flex-shrink-0">
                            {entry.actorType === 'ai' ? (
                              <Bot className="h-4 w-4 text-blue-500" />
                            ) : (
                              <User className="h-4 w-4 text-gray-500" />
                            )}
                          </div>
                          
                          <div className="flex-1 space-y-2">
                            <div className="flex items-center gap-2 text-xs">
                              <Badge variant={entry.actorType === 'ai' ? 'default' : 'secondary'}>
                                {entry.actorType === 'ai' ? 'AI' : 'User'}
                              </Badge>
                              <span className="text-gray-500">{formatDate(entry.createdAt)}</span>
                            </div>
                            
                            {entry.previousValue && (
                              <div className="text-xs">
                                <span className="text-gray-600">From:</span>
                                <div className="bg-red-50 border border-red-200 rounded p-2 mt-1">
                                  {entry.previousValue.substring(0, 100)}
                                  {entry.previousValue.length > 100 && '...'}
                                </div>
                              </div>
                            )}
                            
                            <div className="text-xs">
                              <span className="text-gray-600">To:</span>
                              <div className="bg-green-50 border border-green-200 rounded p-2 mt-1">
                                {entry.newValue.substring(0, 100)}
                                {entry.newValue.length > 100 && '...'}
                              </div>
                            </div>

                            {entry.sourceSpans && entry.sourceSpans.length > 0 && (
                              <div className="text-xs">
                                <span className="text-gray-600">Citations:</span>
                                <div className="flex flex-wrap gap-1 mt-1">
                                  {entry.sourceSpans.map((span, spanIndex) => (
                                    <Badge key={spanIndex} variant="outline" className="text-xs">
                                      Page {span.page}
                                    </Badge>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </ScrollArea>
                </div>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  <FileText className="h-8 w-8 mx-auto mb-2 opacity-50" />
                  <p className="text-sm">No history available</p>
                  <p className="text-xs">Changes will appear here after AI enhancements</p>
                </div>
              )}
            </div>
          )}
        </CardContent>
      )}
    </Card>
  );
}