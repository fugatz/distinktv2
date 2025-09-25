import React, { useState, useCallback, useRef } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useDropzone } from 'react-dropzone';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { useToast } from '@/hooks/use-toast';
import { Loader2, FileText, Wand2, Upload, Link } from 'lucide-react';
import { queryClient } from '@/lib/queryClient';

interface SpotBriefHelperProps {
  onExtractedData: (data: any) => void;
  projectId?: number;
  briefText?: string;
  onBriefTextChange?: (value: string) => void;
}

export const SpotBriefHelper: React.FC<SpotBriefHelperProps> = ({ 
  onExtractedData, 
  projectId, 
  briefText: parentBriefText = '', 
  onBriefTextChange: parentOnBriefTextChange 
}) => {
  // Use parent's briefText state if provided, otherwise use local state
  const [localBriefText, setLocalBriefText] = useState('');
  const [googleDocsUrl, setGoogleDocsUrl] = useState('');
  const [uploadedFiles, setUploadedFiles] = useState<File[]>([]);
  const [processingStage, setProcessingStage] = useState<string>('');
  const [progressPercent, setProgressPercent] = useState<number>(0);
  const [retryCount, setRetryCount] = useState<number>(0);
  const [lastError, setLastError] = useState<string | null>(null);
  const { toast } = useToast();

  // Use parent's briefText if provided, otherwise use local
  const briefText = parentOnBriefTextChange ? parentBriefText : localBriefText;
  
  // Handle text changes - use parent handler if provided
  const handleBriefTextChange = useCallback((value: string) => {
    if (parentOnBriefTextChange) {
      parentOnBriefTextChange(value);
    } else {
      setLocalBriefText(value);
    }
  }, [parentOnBriefTextChange]);
  


  // File drop zone for brief documents only
  const onDrop = useCallback((acceptedFiles: File[]) => {
    const validFiles = acceptedFiles.filter(file => {
      const validTypes = ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'text/plain'];
      const maxSize = file.type === 'application/pdf' ? 50 * 1024 * 1024 : 25 * 1024 * 1024;
      
      if (!validTypes.includes(file.type)) {
        toast({
          title: "Invalid file type",
          description: `${file.name} is not a supported format. Please use PDF, Word, or text files.`,
          variant: "destructive",
        });
        return false;
      }
      
      if (file.size > maxSize) {
        toast({
          title: "File too large",
          description: `${file.name} exceeds the size limit.`,
          variant: "destructive",
        });
        return false;
      }
      
      return true;
    });
    
    setUploadedFiles(prev => [...prev, ...validFiles]);
  }, [toast]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
      'text/plain': ['.txt']
    },
    multiple: false // Only allow one brief document
  });

  // Enhanced processing stages for better user feedback
  const updateProgress = (stage: string, percent: number) => {
    setProcessingStage(stage);
    setProgressPercent(percent);
  };

  // Validate API response structure
  const validateResponse = (response: any) => {
    // Check for explicit error responses
    if (response.error || response.success === false) {
      throw new Error(response.error || 'Extraction failed');
    }
    
    // Check for missing or invalid extracted data
    const data = response.extractedData || response;
    if (!data || typeof data !== 'object') {
      throw new Error('Invalid response format from extraction service');
    }
    
    // Check if we have any meaningful extracted content
    if (!data.fields && !data.metadata && !data.mapped_tags) {
      throw new Error('No extractable content found in the provided document');
    }
    
    return data;
  };

  // Enhanced mutation function with better error handling
  const processBrief = useMutation({
    mutationFn: async (data: { type: 'text' | 'file' | 'url'; content: string | FormData; retryAttempt?: number }) => {
      const isRetry = (data.retryAttempt || 0) > 0;
      updateProgress(isRetry ? 'Retrying extraction...' : 'Initializing extraction...', 10);
      
      let response: Response;
      
      try {
        if (data.type === 'text') {
          updateProgress('Processing text content...', 30);
          console.log("🔍 MUTATION - Processing text");
          response = await fetch('/api/ai/extract-brief', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text: data.content })
          });
        } else if (data.type === 'file') {
          updateProgress('Uploading and processing files...', 20);
          console.log("🔍 MUTATION - Processing file");
          response = await fetch('/api/ai/extract-brief', {
            method: 'POST',
            body: data.content as FormData
          });
          updateProgress('Analyzing document content...', 50);
        } else if (data.type === 'url') {
          updateProgress('Fetching content from URL...', 25);
          console.log("🔍 MUTATION - Processing URL");
          response = await fetch('/api/ai/extract-brief', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ url: data.content, uploadMethod: 'url' })
          });
          updateProgress('Processing document content...', 60);
        } else {
          throw new Error('Invalid processing type specified');
        }

        // Check for HTTP errors
        if (!response.ok) {
          let errorMessage = `Server error (${response.status})`;
          try {
            const errorData = await response.json();
            errorMessage = errorData.error || errorData.message || errorMessage;
          } catch {
            // If we can't parse the error response, use status text
            errorMessage = response.statusText || errorMessage;
          }
          throw new Error(errorMessage);
        }

        updateProgress('Parsing extraction results...', 80);
        const result = await response.json();
        console.log("🔍 MUTATION - Response:", result);
        
        // Validate the response structure
        const validatedData = validateResponse(result);
        updateProgress('Extraction completed successfully!', 100);
        
        return result;
      } catch (error) {
        console.error('🔍 MUTATION ERROR - Extraction failed:', error);
        throw error;
      }
    },
    onSuccess: (response: any) => {
      console.log("🔍 SPOT BRIEF HELPER - onSuccess triggered with response:", response);
      
      try {
        // Extract the nested extractedData from API response
        const data = response.extractedData || response;
        
        console.log("🔍 RAW API RESPONSE:", response);
        console.log("🔍 EXTRACTED DATA:", data);
        
        // Reset error states on successful processing
        setLastError(null);
        setRetryCount(0);
        
        // Pass the complete data object to parent, including all fields, budget, and tag data
        const completeData = {
          fields: data.fields,     // Preserve the fields structure
          budget: data.fields?.budget,  // Include budget at top level for compatibility
          budgetMin: data.fields?.budget?.min,  // Include flat budget values
          budgetMax: data.fields?.budget?.max,
          ...data.fields,          // Form fields like title, description, etc.
          mapped_tags: data.mapped_tags,
          canonicalTags: data.canonicalTags,
          rawTagInsights: data.rawTagInsights,
          raw_tag_insights: data.raw_tag_insights
        };
        
        console.log("🔍 SPOT BRIEF HELPER DEBUG - About to call onExtractedData with:", completeData);
        
        // Call the parent callback
        onExtractedData(completeData);
        
        // Also store in window for persistence across component re-renders
        if (typeof window !== 'undefined') {
          (window as any).lastExtractedData = completeData;
        }
        
        // Show success feedback
        const extractedFieldsCount = Object.keys(data.fields || {}).length;
        const confidenceScore = data.metadata?.extractionQuality || 0;
        
        let successMessage = `Successfully extracted ${extractedFieldsCount} fields`;
        if (confidenceScore > 0) {
          successMessage += ` with ${confidenceScore}% confidence`;
        }
        
        toast({
          title: "Brief processed successfully",
          description: successMessage,
        });
        
        // If we uploaded a PDF file and have a projectId, refresh project data after thumbnails should be generated
        const hasPdfFile = uploadedFiles.some(file => file.type === 'application/pdf');
        if (hasPdfFile && projectId && projectId > 0) {
          setTimeout(() => {
            queryClient.invalidateQueries({ queryKey: ['api', 'projects', projectId.toString()] });
            queryClient.invalidateQueries({ queryKey: [`/api/projects/${projectId}`] });
          }, 3000); // Wait 3 seconds for thumbnail generation to complete
        }
        
      } catch (error) {
        console.error("🔍 SPOT BRIEF HELPER ERROR - onExtractedData callback failed:", error);
        
        // Treat callback errors as processing errors
        setLastError(`Failed to process extracted data: ${error instanceof Error ? error.message : 'Unknown error'}`);
        toast({
          title: "Processing completed with issues",
          description: "Data was extracted but there was an issue processing it. Please try again.",
          variant: "destructive",
        });
      } finally {
        setProcessingStage('');
        setProgressPercent(0);
      }
    },
    onError: (error: Error) => {
      console.error('🔍 MUTATION ERROR - Brief processing error:', error);
      
      const errorMessage = error.message || 'Unknown error occurred';
      setLastError(errorMessage);
      setProcessingStage('');
      setProgressPercent(0);
      
      // Provide specific error feedback based on error type
      let title = "Processing failed";
      let description = errorMessage;
      
      if (errorMessage.includes('Server error (5')) {
        title = "Server error";
        description = "Our extraction service is temporarily unavailable. Please try again in a few moments.";
      } else if (errorMessage.includes('Server error (4')) {
        title = "Invalid request";
        description = "There was an issue with your request. Please check your file format and try again.";
      } else if (errorMessage.includes('Invalid response format')) {
        title = "Service unavailable";
        description = "The extraction service returned an unexpected response. Please try again.";
      } else if (errorMessage.includes('No extractable content')) {
        title = "No content found";
        description = "We couldn't find any extractable content in your document. Please try a different file or add more detailed text.";
      } else if (errorMessage.includes('timeout') || errorMessage.includes('fetch')) {
        title = "Connection error";
        description = "Unable to connect to the extraction service. Please check your connection and try again.";
      }
      
      toast({
        title,
        description,
        variant: "destructive",
      });
    }
  });

  const handleProcessText = () => {
    try {
      validateInputs('text');
      processBrief.mutate({ 
        type: 'text', 
        content: briefText, 
        retryAttempt: retryCount 
      });
    } catch (error) {
      toast({
        title: "Invalid input",
        description: error instanceof Error ? error.message : "Please check your input and try again.",
        variant: "destructive",
      });
    }
  };

  const handleCombinedProcess = () => {
    try {
      if (uploadedFiles.length === 0 && !briefText.trim()) {
        throw new Error("Please upload a document or paste text to process.");
      }

      const formData = new FormData();
      
      // Add text content if provided
      if (briefText.trim()) {
        formData.append('text', briefText.trim());
      }
      
      // Add files if provided with upload context
      uploadedFiles.forEach(file => {
        formData.append('file', file);
      });
      
      // Add upload field context - this indicates it came from the "Upload Brief" section
      formData.append('uploadField', 'brief');

      // Add project ID if available
      if (projectId && projectId > 0) {
        formData.append('projectId', projectId.toString());
      }

      processBrief.mutate({ 
        type: 'file', 
        content: formData, 
        retryAttempt: retryCount 
      });
    } catch (error) {
      toast({
        title: "No content to process",
        description: error instanceof Error ? error.message : "Please check your input and try again.",
        variant: "destructive",
      });
    }
  };

  const handleProcessFiles = () => {
    handleCombinedProcess();
  };

  const handleProcessUrl = () => {
    try {
      validateInputs('url');
      processBrief.mutate({ 
        type: 'url', 
        content: googleDocsUrl, 
        retryAttempt: retryCount 
      });
    } catch (error) {
      toast({
        title: "Invalid URL",
        description: error instanceof Error ? error.message : "Please check your URL and try again.",
        variant: "destructive",
      });
    }
  };

  const removeFile = (index: number) => {
    setUploadedFiles(prev => prev.filter((_, i) => i !== index));
  };

  // Retry mechanism for failed extractions
  const handleRetry = () => {
    setRetryCount(prev => prev + 1);
    setLastError(null);
    
    // Determine what to retry based on the last attempt
    if (uploadedFiles.length > 0) {
      handleProcessFiles();
    } else if (briefText.trim()) {
      handleProcessText();
    } else if (googleDocsUrl.trim()) {
      handleProcessUrl();
    }
  };

  // Enhanced validation for inputs
  const validateInputs = (type: 'text' | 'file' | 'url') => {
    if (type === 'text' && !briefText.trim()) {
      throw new Error('Please enter some brief text to process.');
    }
    
    if (type === 'file' && uploadedFiles.length === 0) {
      throw new Error('Please upload a document to process.');
    }
    
    if (type === 'url') {
      const url = googleDocsUrl.trim();
      if (!url) {
        throw new Error('Please enter a Google Docs URL to process.');
      }
      
      // Basic URL validation
      try {
        new URL(url);
        if (!url.includes('docs.google.com')) {
          throw new Error('Please provide a valid Google Docs URL.');
        }
      } catch {
        throw new Error('Please provide a valid URL format.');
      }
    }
  };

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Wand2 className="h-5 w-5" />
          Spot Brief AI Assistant
        </CardTitle>
        <CardDescription>
          Upload your creative brief document or paste text for AI-powered field extraction
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {processBrief.isPending && (
          <div className="space-y-3 p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <div className="flex items-center gap-2">
              <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
              <span className="text-sm font-medium text-blue-900">{processingStage}</span>
            </div>
            <Progress value={progressPercent} className="w-full" />
            <p className="text-xs text-blue-700">
              This may take a few moments depending on the document size and complexity.
            </p>
          </div>
        )}

        {lastError && !processBrief.isPending && (
          <div className="space-y-3 p-4 bg-red-50 border border-red-200 rounded-lg">
            <div className="flex items-center gap-2">
              <div className="h-4 w-4 bg-red-500 rounded-full flex-shrink-0" />
              <span className="text-sm font-medium text-red-900">Extraction Failed</span>
            </div>
            <p className="text-sm text-red-700">{lastError}</p>
            {retryCount < 2 && (
              <Button 
                onClick={() => handleRetry()} 
                variant="outline" 
                size="sm"
                className="text-red-700 border-red-300 hover:bg-red-100"
              >
                Try Again {retryCount > 0 && `(${retryCount + 1}/3)`}
              </Button>
            )}
          </div>
        )}

        {/* Email/Brief Text Input - Always Visible Above Tabs */}
        <div className="space-y-4 mb-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
          <div className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-blue-600" />
            <label className="text-sm font-semibold text-blue-900">Email Context & Brief Details</label>
            <Badge variant="outline" className="text-xs bg-blue-100 text-blue-700 border-blue-300">Optional</Badge>
          </div>
          <Textarea
            placeholder="Paste your creative brief text here..."
            value={briefText}
            onChange={(e) => handleBriefTextChange(e.target.value)}
            rows={6}
            className="min-h-[150px] text-sm bg-white border-blue-200 focus:border-blue-400 focus:ring-blue-200"
          />
          <p className="text-xs text-blue-600 flex items-center gap-1">
            <Wand2 className="h-3 w-3" />
            This text provides valuable context that enhances AI analysis of your uploaded documents.
          </p>
        </div>

        <Tabs defaultValue="upload" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="upload">
              <Upload className="h-4 w-4 mr-2" />
              Upload Brief
            </TabsTrigger>
            <TabsTrigger value="url">
              <Link className="h-4 w-4 mr-2" />
              Google Docs
            </TabsTrigger>
          </TabsList>

          <TabsContent value="upload" className="space-y-4">
            <div
              {...getRootProps()}
              className={`border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors ${
                isDragActive ? 'border-blue-500 bg-blue-50' : 'border-gray-300 hover:border-gray-400'
              }`}
            >
              <input {...getInputProps()} />
              <Upload className="h-8 w-8 mx-auto mb-2 text-gray-400" />
              <p className="text-sm text-gray-600">
                {isDragActive ? 
                  'Drop files here...' : 
                  'Drag & drop files here, or click to select'
                }
              </p>
              <p className="text-xs text-gray-500 mt-1">
                Supports: PDF (50MB), Word (25MB), Text (5MB)
              </p>
            </div>

            {uploadedFiles.length > 0 && (
              <div className="space-y-2">
                <h4 className="font-medium">Uploaded Brief:</h4>
                {uploadedFiles.map((file, index) => (
                  <div key={index} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                    <div className="flex items-center gap-2">
                      <FileText className="h-4 w-4" />
                      <span className="text-sm">{file.name}</span>
                      <Badge variant="secondary" className="text-xs">
                        {(file.size / 1024 / 1024).toFixed(1)} MB
                      </Badge>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => removeFile(index)}
                    >
                      Remove
                    </Button>
                  </div>
                ))}
              </div>
            )}

            <Button 
              onClick={handleCombinedProcess} 
              disabled={processBrief.isPending || (uploadedFiles.length === 0 && !briefText.trim())}
              className="w-full"
            >
              {processBrief.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  {processingStage}
                </>
              ) : (
                <>
                  <Wand2 className="mr-2 h-4 w-4" />
                  Extract Project Details
                </>
              )}
            </Button>
          </TabsContent>

          <TabsContent value="url" className="space-y-4">
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 space-y-3">
              <div className="flex items-start space-x-2">
                <div className="w-2 h-2 bg-blue-500 rounded-full mt-2 flex-shrink-0"></div>
                <div className="space-y-2">
                  <p className="text-sm font-medium text-blue-900">
                    Reference Link Only
                  </p>
                  <p className="text-sm text-blue-700">
                    Google Docs links will be saved as reference materials for potential candidates to view, but will <strong>not be processed by AI</strong>. You'll need to manually enter the project details in the form fields below.
                  </p>
                </div>
              </div>
            </div>
            
            <div className="space-y-2">
              <label className="text-sm font-medium">Google Docs URL</label>
              <Input
                placeholder="https://docs.google.com/document/d/..."
                value={googleDocsUrl}
                onChange={(e) => setGoogleDocsUrl(e.target.value)}
              />
            </div>
            <Button 
              onClick={handleProcessUrl} 
              disabled={processBrief.isPending || !googleDocsUrl.trim()}
              className="w-full"
              variant="outline"
            >
              {processBrief.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Saving Link...
                </>
              ) : (
                <>
                  <Link className="mr-2 h-4 w-4" />
                  Save Reference Link
                </>
              )}
            </Button>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
};