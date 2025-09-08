import React, { useState, useCallback } from 'react';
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
}

export const SpotBriefHelper: React.FC<SpotBriefHelperProps> = ({ onExtractedData, projectId }) => {
  const [briefText, setBriefText] = useState('');
  const [googleDocsUrl, setGoogleDocsUrl] = useState('');
  const [uploadedFiles, setUploadedFiles] = useState<File[]>([]);
  const [processingStage, setProcessingStage] = useState<string>('');
  const { toast } = useToast();
  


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

  // Process brief mutation
  const processBrief = useMutation({
    mutationFn: async (data: { type: 'text' | 'file' | 'url'; content: string | FormData }) => {
      setProcessingStage('Processing brief...');
      
      if (data.type === 'text') {
        console.log("🔍 MUTATION - Processing text");
        const response = await fetch('/api/ai/extract-brief', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: data.content })
        });
        const result = await response.json();
        console.log("🔍 MUTATION - Text response:", result);
        return result;
      } else if (data.type === 'file') {
        console.log("🔍 MUTATION - Processing file");
        const response = await fetch('/api/ai/extract-brief', {
          method: 'POST',
          body: data.content as FormData
        });
        console.log("🔍 MUTATION - File response status:", response.status);
        const result = await response.json();
        console.log("🔍 MUTATION - File response:", result);
        return result;
      } else if (data.type === 'url') {
        console.log("🔍 MUTATION - Processing URL");
        const response = await fetch('/api/ai/extract-brief', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url: data.content, uploadMethod: 'url' })
        });
        const result = await response.json();
        console.log("🔍 MUTATION - URL response:", result);
        return result;
      }
    },
    onSuccess: (response: any) => {
      console.log("🔍 SPOT BRIEF HELPER - onSuccess triggered with response:", response);
      // Extract the nested extractedData from API response
      const data = response.extractedData || response;
      
      console.log("🔍 RAW API RESPONSE:", response);
      console.log("🔍 EXTRACTED DATA:", data);
      console.log("🔍 TAG DEBUG - SpotBriefHelper received data:", {
        mapped_tags: data.mapped_tags,
        canonicalTags: data.canonicalTags,
        rawTagInsights: data.rawTagInsights,
        raw_tag_insights: data.raw_tag_insights,
        allKeys: Object.keys(data),
        fieldsKeys: data.fields ? Object.keys(data.fields) : 'no fields'
      });
      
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
      console.log("🔍 FORM POPULATION DEBUG - Campaign objectives:", data.fields?.campaignObjectives);
      console.log("🔍 FORM POPULATION DEBUG - Target audience:", data.fields?.targetAudience);
      console.log("🔍 FORM POPULATION DEBUG - Deliverables:", data.fields?.deliverables);
      console.log("🔍 FORM POPULATION DEBUG - Budget:", data.fields?.budget);
      console.log("🔍 CALLBACK DEBUG - onExtractedData function type:", typeof onExtractedData);
      console.log("🔍 CALLBACK DEBUG - onExtractedData function:", onExtractedData);
      console.log("🔍 CALLBACK DEBUG - About to call onExtractedData with data keys:", Object.keys(completeData));
      
      try {
        console.log("🔍 CALLBACK DEBUG - Calling onExtractedData now...");
        onExtractedData(completeData);
        console.log("🔍 SPOT BRIEF HELPER DEBUG - onExtractedData callback completed successfully");
      } catch (error) {
        console.error("🔍 SPOT BRIEF HELPER ERROR - onExtractedData callback failed:", error);
        console.error("🔍 SPOT BRIEF HELPER ERROR - Error stack:", error.stack);
      }
      
      // Also store in window for persistence across component re-renders
      if (typeof window !== 'undefined') {
        (window as any).lastExtractedData = completeData;
        console.log("🔍 SPOT BRIEF HELPER DEBUG - Data stored in window.lastExtractedData");
      }
      
      setProcessingStage('');
      toast({
        title: "Brief processed successfully",
        description: `Extracted ${Object.keys(data.fields || {}).length} fields with ${data.metadata?.extractionQuality || 0}% confidence`,
      });
      
      // If we uploaded a PDF file and have a projectId, refresh project data after thumbnails should be generated
      const hasPdfFile = uploadedFiles.some(file => file.type === 'application/pdf');
      if (hasPdfFile && projectId && projectId > 0) {
        setTimeout(() => {
          queryClient.invalidateQueries(['api', 'projects', projectId.toString()]);
          queryClient.invalidateQueries([`/api/projects/${projectId}`]);
        }, 3000); // Wait 3 seconds for thumbnail generation to complete
      }
    },
    onError: (error) => {
      console.error('🔍 MUTATION ERROR - Brief processing error:', error);
      console.error('🔍 MUTATION ERROR - Full error object:', JSON.stringify(error, null, 2));
      setProcessingStage('');
      toast({
        title: "Processing failed",
        description: "There was an issue processing your brief. Please try again.",
        variant: "destructive",
      });
    }
  });

  const handleProcessText = () => {
    if (!briefText.trim()) {
      toast({
        title: "No text provided",
        description: "Please enter some brief text to process.",
        variant: "destructive",
      });
      return;
    }
    processBrief.mutate({ type: 'text', content: briefText });
  };

  const handleCombinedProcess = () => {
    if (uploadedFiles.length === 0 && !briefText.trim()) {
      toast({
        title: "No content to process",
        description: "Please upload a document or paste text to process.",
        variant: "destructive",
      });
      return;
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

    processBrief.mutate({ type: 'file', content: formData });
  };

  const handleProcessFiles = () => {
    handleCombinedProcess();
  };

  const handleProcessUrl = () => {
    if (!googleDocsUrl.trim()) {
      toast({
        title: "No URL provided",
        description: "Please enter a Google Docs URL to process.",
        variant: "destructive",
      });
      return;
    }
    processBrief.mutate({ type: 'url', content: googleDocsUrl });
  };

  const removeFile = (index: number) => {
    setUploadedFiles(prev => prev.filter((_, i) => i !== index));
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
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span className="text-sm">{processingStage}</span>
            </div>
            <Progress value={60} />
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
            onChange={(e) => setBriefText(e.target.value)}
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