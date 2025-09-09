import { useState, useCallback, useEffect } from "react";
import { useDropzone } from "react-dropzone";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { 
  FileText, 
  Upload, 
  Brain, 
  CheckCircle, 
  AlertCircle, 
  Loader2,
  Edit3,
  Download,
  Trash2,
  Sparkles
} from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { ExtractedBrief, ProjectDocument } from "@shared/schema";

interface DocumentProcessorProps {
  projectId: number;
  onExtractionComplete?: (extractedData: ExtractedBrief) => void;
}

interface ExtractionField {
  value: any;
  confidence: "high" | "medium" | "low";
  confidenceScore: number;
}

export function DocumentProcessor({ projectId, onExtractionComplete }: DocumentProcessorProps) {
  const [uploadedDocument, setUploadedDocument] = useState<ProjectDocument | null>(null);
  const [extractionResults, setExtractionResults] = useState<ExtractedBrief | null>(null);
  const [processingStatus, setProcessingStatus] = useState<string>("pending");
  const [editedFields, setEditedFields] = useState<Record<string, any>>({});
  
  const queryClient = useQueryClient();

  // File upload mutation
  const uploadMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append("document", file);
      formData.append("projectId", projectId.toString());
      formData.append("documentType", "brief");
      formData.append("description", "AI-processed project brief");

      const response = await fetch(`/api/projects/${projectId}/documents`, {
        method: 'POST',
        body: formData,
        credentials: 'include',
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to upload document');
      }

      return response.json();
    },
    onSuccess: (document: ProjectDocument) => {
      setUploadedDocument(document);
      queryClient.invalidateQueries({ queryKey: [`/api/projects/${projectId}/documents`] });
    },
  });

  // AI processing mutation with extended timeout and retry logic
  const processMutation = useMutation({
    retry: (failureCount, error) => {
      // Only retry network-related errors, up to 2 times
      if (failureCount < 2 && (
        error?.message?.includes('Failed to fetch') ||
        error?.message?.includes('NetworkError') ||
        error?.message?.includes('network')
      )) {
        console.log(`🔄 Retrying document processing (attempt ${failureCount + 1}/3)...`);
        return true;
      }
      return false;
    },
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000), // Exponential backoff, max 30s
    mutationFn: async (documentId: number) => {
      // Create a custom fetch with longer timeout for AI processing
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 300000); // 5 minutes timeout
      
      try {
        const response = await fetch(`/api/documents/${documentId}/process`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          credentials: 'include',
          signal: controller.signal,
        });
        
        clearTimeout(timeoutId);
        
        if (!response.ok) {
          let errorMessage = 'Processing failed';
          try {
            const errorData = await response.json();
            errorMessage = errorData.error || errorData.message || `Server error: ${response.status}`;
          } catch (parseError) {
            console.warn('Could not parse error response:', parseError);
            errorMessage = `Server returned ${response.status}: ${response.statusText}`;
          }
          throw new Error(errorMessage);
        }
        
        return response.json();
      } catch (error) {
        clearTimeout(timeoutId);
        console.error("🔍 FETCH ERROR - Raw error:", error);
        
        if (error.name === 'AbortError') {
          throw new Error('Document processing timed out after 5 minutes. Please try again.');
        } else if (error.name === 'TypeError' && error.message.includes('Failed to fetch')) {
          throw new Error('Network connection lost. Please check your internet and try again.');
        } else if (error instanceof Error) {
          throw error; // Re-throw with original message
        } else {
          throw new Error('Unknown error occurred during processing. Please try again.');
        }
      }
    },
    onSuccess: (result) => {
      setExtractionResults(result.extractedData);
      setProcessingStatus("completed");
      if (onExtractionComplete) {
        onExtractionComplete(result.extractedData);
      }
      
      // Optimistic refresh pattern: Refetch project data after 4 seconds 
      // to get updated thumbnails that may have been generated during extraction
      setTimeout(() => {
        queryClient.invalidateQueries({ queryKey: ['/api/projects'] });
        queryClient.invalidateQueries({ queryKey: [`/api/projects/${projectId}`] });
      }, 4000);
    },
    onError: (error) => {
      console.error("🔍 MUTATION ERROR - Brief processing error:", error);
      console.error("🔍 MUTATION ERROR - Full error object:", JSON.stringify(error, null, 2));
      console.error("🔍 MUTATION ERROR - Error type:", typeof error);
      console.error("🔍 MUTATION ERROR - Error constructor:", error?.constructor?.name);
      
      // Set a more user-friendly status message based on error type
      if (error?.message?.includes('timeout')) {
        setProcessingStatus("timeout");
      } else if (error?.message?.includes('network')) {
        setProcessingStatus("network_error");
      } else {
        setProcessingStatus("failed");
      }
    },
  });

  // Feedback submission mutation
  const feedbackMutation = useMutation({
    mutationFn: async ({ documentId, acceptedFields, modifiedFields }: {
      documentId: number;
      acceptedFields: string[];
      modifiedFields: { field: string; original: string; updated: string }[];
    }) => {
      const response = await apiRequest("POST", `/api/documents/${documentId}/feedback`, {
        acceptedFields,
        modifiedFields,
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/documents/${uploadedDocument?.id}/extraction`] });
    },
  });

  const onDrop = useCallback((acceptedFiles: File[]) => {
    if (acceptedFiles.length > 0) {
      uploadMutation.mutate(acceptedFiles[0]);
    }
  }, [uploadMutation]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
      'application/msword': ['.doc'],
      'text/plain': ['.txt'],
    },
    maxFiles: 1,
    maxSize: 50 * 1024 * 1024, // 50MB
  });

  const handleProcessDocument = () => {
    if (uploadedDocument) {
      setProcessingStatus("processing");
      processMutation.mutate(uploadedDocument.id);
    }
  };

  const handleFieldEdit = (fieldName: string, newValue: any) => {
    setEditedFields(prev => ({ ...prev, [fieldName]: newValue }));
  };

  const handleSubmitFeedback = () => {
    if (!uploadedDocument || !extractionResults) return;

    const acceptedFields = Object.keys(extractionResults.fields).filter(
      field => !editedFields.hasOwnProperty(field)
    );

    const modifiedFields = Object.entries(editedFields).map(([field, updated]) => ({
      field,
      original: extractionResults.fields[field]?.value || "",
      updated: updated,
    }));

    feedbackMutation.mutate({
      documentId: uploadedDocument.id,
      acceptedFields,
      modifiedFields,
    });
  };

  const getConfidenceColor = (confidence: "high" | "medium" | "low") => {
    switch (confidence) {
      case "high": return "bg-green-100 text-green-800";
      case "medium": return "bg-yellow-100 text-yellow-800";
      case "low": return "bg-red-100 text-red-800";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  const renderField = (fieldName: string, field: ExtractionField) => {
    const isEdited = editedFields.hasOwnProperty(fieldName);
    const displayValue = isEdited ? editedFields[fieldName] : field.value;
    
    return (
      <div key={fieldName} className="space-y-2">
        <div className="flex items-center justify-between">
          <Label className="text-sm font-medium capitalize">
            {fieldName.replace(/([A-Z])/g, ' $1').toLowerCase()}
          </Label>
          <Badge className={getConfidenceColor(field.confidence)}>
            {field.confidence} ({Math.round(field.confidenceScore * 100)}%)
          </Badge>
        </div>
        
        {Array.isArray(displayValue) ? (
          <div className="space-y-1">
            {displayValue.map((item, index) => (
              <Input
                key={index}
                value={item}
                onChange={(e) => {
                  const newArray = [...displayValue];
                  newArray[index] = e.target.value;
                  handleFieldEdit(fieldName, newArray);
                }}
                className="text-sm"
              />
            ))}
          </div>
        ) : typeof displayValue === 'object' ? (
          <div className="grid grid-cols-2 gap-2">
            {Object.entries(displayValue).map(([key, value]) => (
              <div key={key}>
                <Label className="text-xs text-gray-500">{key}</Label>
                <Input
                  value={value as string}
                  onChange={(e) => {
                    handleFieldEdit(fieldName, {
                      ...displayValue,
                      [key]: e.target.value
                    });
                  }}
                  className="text-sm"
                />
              </div>
            ))}
          </div>
        ) : (
          <Textarea
            value={displayValue}
            onChange={(e) => handleFieldEdit(fieldName, e.target.value)}
            className="text-sm"
            rows={3}
          />
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Upload Section */}
      {!uploadedDocument && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Upload className="h-5 w-5" />
              Upload Project Brief
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div
              {...getRootProps()}
              className={`
                border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors
                ${isDragActive ? 'border-blue-400 bg-blue-50' : 'border-gray-300 hover:border-gray-400'}
              `}
            >
              <input {...getInputProps()} />
              <FileText className="h-12 w-12 mx-auto mb-4 text-gray-400" />
              {isDragActive ? (
                <p className="text-blue-600">Drop the file here...</p>
              ) : (
                <div>
                  <p className="text-lg font-medium text-gray-900 mb-2">
                    Drag & drop your brief, or click to browse
                  </p>
                  <p className="text-sm text-gray-500">
                    Supports PDF, Word, and text files up to 50MB
                  </p>
                </div>
              )}
            </div>
            
            {uploadMutation.isPending && (
              <div className="mt-4">
                <Progress value={50} className="w-full" />
                <p className="text-sm text-gray-500 mt-2">Uploading document...</p>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Processing Section */}
      {uploadedDocument && processingStatus === "pending" && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Brain className="h-5 w-5" />
              AI Document Analysis
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-center py-6">
              <FileText className="h-16 w-16 mx-auto mb-4 text-green-600" />
              <p className="text-lg font-medium text-gray-900 mb-2">
                Document uploaded successfully!
              </p>
              <p className="text-sm text-gray-500 mb-6">
                {uploadedDocument.fileName}
              </p>
              <Button 
                onClick={handleProcessDocument}
                disabled={processingStatus !== "pending"}
                className="bg-blue-600 hover:bg-blue-700"
              >
                <Sparkles className="h-4 w-4 mr-2" />
                Extract Project Details with AI
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Processing Status */}
      {processingStatus === "processing" && (
        <Card>
          <CardContent className="pt-6">
            <div className="text-center py-6">
              <Loader2 className="h-16 w-16 mx-auto mb-4 text-blue-600 animate-spin" />
              <p className="text-lg font-medium text-gray-900 mb-2">
                AI is analyzing your document...
              </p>
              <p className="text-sm text-gray-500">
                Extracting project requirements, timeline, and objectives
              </p>
              <Progress value={75} className="w-full mt-4" />
            </div>
          </CardContent>
        </Card>
      )}

      {/* Extraction Results */}
      {extractionResults && processingStatus === "completed" && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-green-600" />
              Extracted Project Details
            </CardTitle>
            <p className="text-sm text-gray-500">
              Review and edit the extracted information below. Fields with higher confidence scores are more reliable.
            </p>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Quality Score */}
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                Extraction Quality Score: {Math.round(extractionResults.metadata.extractionQuality * 100)}%
                {extractionResults.metadata.ambiguities.length > 0 && (
                  <span className="block mt-1 text-sm">
                    Note: {extractionResults.metadata.ambiguities.join(", ")}
                  </span>
                )}
              </AlertDescription>
            </Alert>

            {/* Extracted Fields */}
            <div className="grid gap-6">
              {Object.entries(extractionResults.fields).map(([fieldName, field]) => {
                // Handle different field types by normalizing to ExtractionField format
                const normalizedField: ExtractionField = 'value' in field 
                  ? field as ExtractionField
                  : {
                      value: field,
                      confidence: (field as any).confidence || 'medium',
                      confidenceScore: (field as any).confidenceScore || 0.5
                    };
                return renderField(fieldName, normalizedField);
              })}
            </div>

            <Separator />

            {/* Actions */}
            <div className="flex gap-3">
              <Button 
                onClick={handleSubmitFeedback}
                disabled={feedbackMutation.isPending}
                className="bg-green-600 hover:bg-green-700"
              >
                {feedbackMutation.isPending ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <CheckCircle className="h-4 w-4 mr-2" />
                )}
                Apply Changes to Project
              </Button>
              
              <Button variant="outline">
                <Edit3 className="h-4 w-4 mr-2" />
                Continue Manual Entry
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Error State */}
      {processingStatus === "failed" && (
        <Card>
          <CardContent className="pt-6">
            <div className="text-center py-6">
              <AlertCircle className="h-16 w-16 mx-auto mb-4 text-red-600" />
              <p className="text-lg font-medium text-gray-900 mb-2">
                Processing Failed
              </p>
              <p className="text-sm text-gray-500 mb-6">
                We couldn't extract data from your document. You can try again or continue with manual entry.
              </p>
              <div className="flex gap-3 justify-center">
                <Button 
                  onClick={handleProcessDocument}
                  variant="outline"
                >
                  Try Again
                </Button>
                <Button>
                  Continue Manually
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}