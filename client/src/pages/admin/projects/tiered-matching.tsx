import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Separator } from "@/components/ui/separator";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { AlertCircle, PlayCircle, PauseCircle, CheckCircle, Settings, BarChart3 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface TieredMatchingConfig {
  batchSize: number;
  minMatchScore: number;
  dayRateVariance: number;
  maxBatches?: number;
}

interface TieredMatchingProgress {
  configurationId: number;
  currentBatch: number;
  totalProcessed: number;
  totalMatched: number;
  status: "running" | "completed" | "paused" | "error";
  batches: BatchResult[];
}

interface BatchResult {
  batchNumber: number;
  processedCount: number;
  matchedCount: number;
  highestScore: number;
  averageScore: number;
  processingTimeMs: number;
}

interface TieredMatchingPageProps {
  projectId: number;
}

export default function TieredMatchingPage({ projectId }: TieredMatchingPageProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Configuration state
  const [config, setConfig] = useState<TieredMatchingConfig>({
    batchSize: 20,
    minMatchScore: 0.85,
    dayRateVariance: 0.15,
    maxBatches: undefined
  });

  // Current matching progress
  const [currentConfigId, setCurrentConfigId] = useState<number | null>(null);

  // Check for existing results
  const { data: existingResults } = useQuery({
    queryKey: ['/api/projects', projectId, 'tiered-results'],
    enabled: !!projectId
  });

  // Get current progress if matching is running
  const { data: progressData, refetch: refetchProgress } = useQuery({
    queryKey: ['/api/tiered-matching', currentConfigId, 'progress'],
    enabled: !!currentConfigId,
    refetchInterval: (data) => {
      // Refetch every 2 seconds if matching is running
      return data?.status === "running" ? 2000 : false;
    }
  });

  // Start matching mutation
  const startMatchingMutation = useMutation({
    mutationFn: async (config: TieredMatchingConfig) => {
      const response = await apiRequest("POST", "/api/tiered-matching/start", {
        projectId,
        ...config
      });
      return response.json();
    },
    onSuccess: (data) => {
      setCurrentConfigId(data.data.configurationId);
      toast({
        title: "Matching Started",
        description: "Tiered AI matching process has been initiated"
      });
    },
    onError: (error) => {
      toast({
        title: "Failed to Start Matching",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  // Continue matching mutation
  const continueMatchingMutation = useMutation({
    mutationFn: async () => {
      if (!currentConfigId) throw new Error("No active configuration");
      const response = await apiRequest("POST", "/api/tiered-matching/continue", {
        configurationId: currentConfigId
      });
      return response.json();
    },
    onSuccess: () => {
      refetchProgress();
      toast({
        title: "Processing Next Batch",
        description: "Continuing with the next batch of directors"
      });
    },
    onError: (error) => {
      toast({
        title: "Failed to Continue Matching",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  const handleStartMatching = () => {
    startMatchingMutation.mutate(config);
  };

  const handleContinueMatching = () => {
    continueMatchingMutation.mutate();
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "running": return "bg-blue-500";
      case "completed": return "bg-green-500";
      case "paused": return "bg-yellow-500";
      case "error": return "bg-red-500";
      default: return "bg-gray-500";
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "running": return <PlayCircle className="h-4 w-4" />;
      case "completed": return <CheckCircle className="h-4 w-4" />;
      case "paused": return <PauseCircle className="h-4 w-4" />;
      case "error": return <AlertCircle className="h-4 w-4" />;
      default: return <Settings className="h-4 w-4" />;
    }
  };

  const calculateOverallProgress = () => {
    if (!progressData || !config.maxBatches) return 0;
    return (progressData.currentBatch / config.maxBatches) * 100;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Tiered AI Matching</h1>
          <p className="text-gray-600">Advanced iterative matching with configurable parameters</p>
        </div>
        <Badge variant="outline" className="flex items-center gap-2">
          <BarChart3 className="h-4 w-4" />
          Enhanced Matching
        </Badge>
      </div>

      {/* Existing Results Alert */}
      {existingResults?.hasResults && (
        <Alert>
          <CheckCircle className="h-4 w-4" />
          <AlertDescription>
            This project has existing matching results with {existingResults.results?.length || 0} directors matched. 
            Starting a new process will create additional results.
          </AlertDescription>
        </Alert>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Configuration Panel */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Settings className="h-5 w-5" />
              Matching Configuration
            </CardTitle>
            <CardDescription>
              Configure the parameters for the tiered matching process
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Batch Size */}
            <div className="space-y-2">
              <Label htmlFor="batchSize">Batch Size</Label>
              <Input
                id="batchSize"
                type="number"
                min="5"
                max="50"
                value={config.batchSize}
                onChange={(e) => setConfig(prev => ({ ...prev, batchSize: parseInt(e.target.value) || 20 }))}
                className="w-full"
              />
              <p className="text-sm text-gray-500">Number of directors to process per batch (5-50)</p>
            </div>

            {/* Minimum Match Score */}
            <div className="space-y-3">
              <Label>Minimum Match Score: {config.minMatchScore.toFixed(2)}</Label>
              <Slider
                value={[config.minMatchScore]}
                onValueChange={(value) => setConfig(prev => ({ ...prev, minMatchScore: value[0] }))}
                min={0.5}
                max={1.0}
                step={0.05}
                className="w-full"
              />
              <p className="text-sm text-gray-500">Only save matches above this threshold</p>
            </div>

            {/* Day Rate Variance */}
            <div className="space-y-3">
              <Label>Day Rate Variance: {(config.dayRateVariance * 100).toFixed(0)}%</Label>
              <Slider
                value={[config.dayRateVariance]}
                onValueChange={(value) => setConfig(prev => ({ ...prev, dayRateVariance: value[0] }))}
                min={0.0}
                max={0.5}
                step={0.05}
                className="w-full"
              />
              <p className="text-sm text-gray-500">Budget tolerance for director day rates</p>
            </div>

            {/* Max Batches */}
            <div className="space-y-2">
              <Label htmlFor="maxBatches">Maximum Batches (Optional)</Label>
              <Input
                id="maxBatches"
                type="number"
                min="1"
                placeholder="No limit"
                value={config.maxBatches || ""}
                onChange={(e) => setConfig(prev => ({ 
                  ...prev, 
                  maxBatches: e.target.value ? parseInt(e.target.value) : undefined 
                }))}
                className="w-full"
              />
              <p className="text-sm text-gray-500">Limit the number of batches to process</p>
            </div>

            <Separator />

            {/* Action Buttons */}
            <div className="flex gap-3">
              <Button
                onClick={handleStartMatching}
                disabled={startMatchingMutation.isPending || progressData?.status === "running"}
                className="flex-1"
              >
                {startMatchingMutation.isPending ? "Starting..." : "Start Matching"}
              </Button>
              
              {progressData?.status === "running" && (
                <Button
                  variant="outline"
                  onClick={handleContinueMatching}
                  disabled={continueMatchingMutation.isPending}
                >
                  {continueMatchingMutation.isPending ? "Processing..." : "Next Batch"}
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Progress Panel */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5" />
              Progress Overview
            </CardTitle>
            <CardDescription>
              Real-time tracking of the matching process
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {progressData ? (
              <>
                {/* Status Badge */}
                <div className="flex items-center justify-between">
                  <Badge className={`${getStatusColor(progressData.status)} text-white flex items-center gap-2`}>
                    {getStatusIcon(progressData.status)}
                    {progressData.status.toUpperCase()}
                  </Badge>
                  <span className="text-sm text-gray-500">
                    Configuration #{progressData.configurationId}
                  </span>
                </div>

                {/* Overall Progress */}
                {config.maxBatches && (
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span>Overall Progress</span>
                      <span>{Math.round(calculateOverallProgress())}%</span>
                    </div>
                    <Progress value={calculateOverallProgress()} className="w-full" />
                  </div>
                )}

                {/* Key Metrics */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="text-center p-3 bg-gray-50 rounded-lg">
                    <div className="text-2xl font-bold text-blue-600">{progressData.currentBatch}</div>
                    <div className="text-sm text-gray-500">Current Batch</div>
                  </div>
                  <div className="text-center p-3 bg-gray-50 rounded-lg">
                    <div className="text-2xl font-bold text-green-600">{progressData.totalMatched}</div>
                    <div className="text-sm text-gray-500">Total Matches</div>
                  </div>
                  <div className="text-center p-3 bg-gray-50 rounded-lg">
                    <div className="text-2xl font-bold text-purple-600">{progressData.totalProcessed}</div>
                    <div className="text-sm text-gray-500">Processed</div>
                  </div>
                  <div className="text-center p-3 bg-gray-50 rounded-lg">
                    <div className="text-2xl font-bold text-orange-600">
                      {progressData.totalMatched > 0 ? Math.round((progressData.totalMatched / progressData.totalProcessed) * 100) : 0}%
                    </div>
                    <div className="text-sm text-gray-500">Match Rate</div>
                  </div>
                </div>

                {/* Recent Batches */}
                {progressData.batches.length > 0 && (
                  <div className="space-y-2">
                    <h4 className="font-medium">Recent Batches</h4>
                    <div className="space-y-2 max-h-40 overflow-y-auto">
                      {progressData.batches.slice(-5).reverse().map((batch) => (
                        <div key={batch.batchNumber} className="flex justify-between items-center p-2 bg-gray-50 rounded text-sm">
                          <span>Batch {batch.batchNumber}</span>
                          <div className="flex gap-4 text-xs text-gray-600">
                            <span>{batch.matchedCount}/{batch.processedCount} matched</span>
                            <span>Avg: {batch.averageScore.toFixed(2)}</span>
                            <span>{batch.processingTimeMs}ms</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="text-center py-8 text-gray-500">
                <Settings className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>Configure and start matching to see progress</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Results Summary */}
      {existingResults?.hasResults && (
        <Card>
          <CardHeader>
            <CardTitle>Previous Results</CardTitle>
            <CardDescription>
              Results from previous matching processes
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="text-center p-4 bg-blue-50 rounded-lg">
                <div className="text-2xl font-bold text-blue-600">
                  {existingResults.results?.length || 0}
                </div>
                <div className="text-sm text-gray-600">Total Matches</div>
              </div>
              <div className="text-center p-4 bg-green-50 rounded-lg">
                <div className="text-2xl font-bold text-green-600">
                  {existingResults.results?.filter((r: any) => r.confidence === "high").length || 0}
                </div>
                <div className="text-sm text-gray-600">High Confidence</div>
              </div>
              <div className="text-center p-4 bg-purple-50 rounded-lg">
                <div className="text-2xl font-bold text-purple-600">
                  {existingResults.results?.[0]?.matchScore?.toFixed(2) || "0.00"}
                </div>
                <div className="text-sm text-gray-600">Top Score</div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}