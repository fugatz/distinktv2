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
import { Loader2, FileText, Wand2, Upload, Link, Image, AlertCircle, CheckCircle } from 'lucide-react';

interface ExtractedField {
  value: any;
  confidence: string;
  confidenceScore: number;
  reasoning?: string; // AI reasoning for inferred fields
}

interface ExtractedBrief {
  fields: {
    background: ExtractedField;
    businessChallenge: ExtractedField;
    campaignObjectives: ExtractedField;
    deliverables: ExtractedField;
    budget: { min: number; max: number; confidence: string; confidenceScore: number };
    timeline: ExtractedField;
    location: ExtractedField;
    targetAudience: ExtractedField;
    projectType: ExtractedField;
    title: ExtractedField;
    description: ExtractedField;
  };
  metadata: {
    extractionQuality: number;
    ambiguities: string[];
    suggestions: string[];
    missingFields: string[];
  };
  benchmarking?: {
    budgetBenchmark: {
      average: number;
      median: number;
      range: { min: number; max: number };
    };
    timelineBenchmark: {
      average: string;
      typical: string;
    };
    industryComparison: {
      position: string;
      note: string;
    };
    valueOptimizations: string[];
  };
  images: {
    url: string;
    caption: string;
    relevance: 'high' | 'medium' | 'low';
  }[];
  documentMode: 'text-heavy' | 'image-heavy' | 'mixed';
  mapped_tags?: string[];
  canonicalTags?: string[];
  rawTagInsights?: string[];
  raw_tag_insights?: string[];
}

interface AIBriefHelperProps {
  onExtractedData: (data: any) => void;
  projectId?: number;
}

export const AIBriefHelper: React.FC<AIBriefHelperProps> = ({ onExtractedData, projectId }) => {
  const [briefText, setBriefText] = useState('');
  const [googleDocsUrl, setGoogleDocsUrl] = useState('');
  const [uploadedFiles, setUploadedFiles] = useState<File[]>([]);
  const [processingStage, setProcessingStage] = useState<string>('');
  const [extractedData, setExtractedData] = useState<ExtractedBrief | null>(null);
  const { toast } = useToast();

  // File drop zone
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
    multiple: true
  });

  // Process document mutation
  const processDocument = useMutation({
    mutationFn: async (data: { type: 'text' | 'file' | 'url'; content: string | FormData }) => {
      setProcessingStage('Uploading document...');
      
      let endpoint = '/api/ai/extract-brief';
      let options: RequestInit = {
        method: 'POST'
      };

      if (data.type === 'file') {
        options.body = data.content as FormData;
      } else {
        options.headers = { 'Content-Type': 'application/json' };
        options.body = JSON.stringify({ 
          text: data.content,
          type: data.type 
        });
      }

      setProcessingStage('Extracting text content...');
      const response = await fetch(endpoint, options);
      
      if (!response.ok) {
        throw new Error('Failed to process document');
      }
      
      setProcessingStage('Analyzing content with AI...');
      return response.json();
    },
    onSuccess: (response: any) => {
      // Extract the nested extractedData from API response
      const data: ExtractedBrief = response.extractedData || response;
      
      console.log("🔍 RAW API RESPONSE:", response);
      console.log("🔍 EXTRACTED DATA:", data);
      console.log("🔍 TAG DEBUG - AI Component received data:", {
        mapped_tags: data.mapped_tags,
        canonicalTags: data.canonicalTags,
        rawTagInsights: data.rawTagInsights,
        raw_tag_insights: data.raw_tag_insights,
        allKeys: Object.keys(data),
        fieldsKeys: data.fields ? Object.keys(data.fields) : 'no fields'
      });
      
      setExtractedData(data);
      setProcessingStage('');
      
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
      
      console.log("🔍 TAG DEBUG - Passing to parent:", {
        formFields: Object.keys(data.fields || {}),
        budgetData: {
          budget: completeData.budget,
          budgetMin: completeData.budgetMin,
          budgetMax: completeData.budgetMax
        },
        tagFields: {
          mapped_tags: completeData.mapped_tags,
          canonicalTags: completeData.canonicalTags
        }
      });
      
      console.log("🔍 AI HELPER DEBUG - About to call onExtractedData with:", completeData);
      console.log("🔍 FORM POPULATION DEBUG - Campaign objectives:", data.fields?.campaignObjectives);
      console.log("🔍 FORM POPULATION DEBUG - Target audience:", data.fields?.targetAudience);
      console.log("🔍 FORM POPULATION DEBUG - Deliverables:", data.fields?.deliverables);
      onExtractedData(completeData);
      console.log("🔍 AI HELPER DEBUG - onExtractedData callback completed");
      
      // Also store in window for persistence across component re-renders
      if (typeof window !== 'undefined') {
        (window as any).lastExtractedData = completeData;
        console.log("🔍 AI HELPER DEBUG - Data stored in window.lastExtractedData");
      }
      
      toast({
        title: "Analysis Complete",
        description: `Extracted ${Object.keys(data.fields || {}).length} fields with ${data.metadata?.extractionQuality || 0}% confidence`,
      });
      
      // Note: We already called onExtractedData above with the complete data including tags
      // No need to call it again here as it would overwrite the tag data
      
      toast({
        title: "Document Processed Successfully",
        description: `Extracted ${Object.keys(data.fields).length} fields with ${data.metadata.extractionQuality}% confidence.`,
      });
    },
    onError: (error: Error) => {
      setProcessingStage('');
      toast({
        title: "Processing Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleTextProcess = () => {
    if (!briefText.trim()) {
      toast({
        title: "No text provided",
        description: "Please paste your brief text to analyze.",
        variant: "destructive",
      });
      return;
    }
    
    processDocument.mutate({ type: 'text', content: briefText });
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
    
    // Add project ID for document tracking
    if (projectId) {
      formData.append('projectId', projectId.toString());
    }
    
    // Add text content if provided
    if (briefText.trim()) {
      formData.append('text', briefText.trim());
    }
    
    // Add files if provided
    uploadedFiles.forEach((file) => {
      formData.append('file', file);
    });
    
    // Debug log for troubleshooting
    console.log('🔍 FormData Debug:', {
      hasProjectId: !!projectId,
      hasText: !!briefText.trim(),
      fileCount: uploadedFiles.length,
      fileNames: uploadedFiles.map(f => f.name)
    });
    
    processDocument.mutate({ type: 'file', content: formData });
  };
  
  const handleFileProcess = () => {
    handleCombinedProcess();
  };

  const handleUrlProcess = () => {
    if (!googleDocsUrl.trim()) {
      toast({
        title: "No URL provided",
        description: "Please enter a Google Docs URL.",
        variant: "destructive",
      });
      return;
    }
    
    processDocument.mutate({ type: 'url', content: googleDocsUrl });
  };

  const removeFile = (index: number) => {
    setUploadedFiles(prev => prev.filter((_, i) => i !== index));
  };

  const getConfidenceColor = (score: number) => {
    if (score >= 0.8) return 'text-green-600';
    if (score >= 0.6) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getConfidenceBadge = (score: number) => {
    if (score >= 0.8) return <Badge className="bg-green-100 text-green-800">High</Badge>;
    if (score >= 0.6) return <Badge className="bg-yellow-100 text-yellow-800">Medium</Badge>;
    return <Badge className="bg-red-100 text-red-800">Low</Badge>;
  };

  return (
    <Card className="mb-6">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Wand2 className="h-5 w-5" />
          AI Brief Analysis
        </CardTitle>
        <CardDescription>
          Upload documents, paste text, or link Google Docs to automatically extract project details with confidence scoring and benchmarking.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {processDocument.isPending && (
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span className="text-sm">{processingStage}</span>
            </div>
            <Progress value={processingStage === 'Uploading document...' ? 33 : processingStage === 'Extracting text content...' ? 66 : 90} />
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
            placeholder="Paste email content, producer notes, or brief context here...

Example:
Date: June 11
Client: Kellogg's Fiber - 'Feel the Fibes'
Producer: Tara Wert
Budget: Max $250K x 1 day
Shoot Dates: w/o July 21st
Type: visual comedy + practical effects
Location: OFFSHORE

This contextual information will be analyzed together with any uploaded documents for much richer AI insights and more accurate field extraction."
            value={briefText}
            onChange={(e) => setBriefText(e.target.value)}
            rows={8}
            className="min-h-[180px] text-sm bg-white border-blue-200 focus:border-blue-400 focus:ring-blue-200"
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
            <TabsTrigger value="link">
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
                <h4 className="text-sm font-medium">Uploaded Files:</h4>
                {uploadedFiles.map((file, index) => (
                  <div key={index} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                    <span className="text-sm">{file.name}</span>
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
              disabled={processDocument.isPending || (uploadedFiles.length === 0 && !briefText.trim())}
              className="w-full"
            >
              {processDocument.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  <Wand2 className="mr-2 h-4 w-4" />
                  Extract Project Details
                </>
              )}
            </Button>
          </TabsContent>

          <TabsContent value="link" className="space-y-4">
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
            
            <Input
              placeholder="https://docs.google.com/document/d/..."
              value={googleDocsUrl}
              onChange={(e) => setGoogleDocsUrl(e.target.value)}
            />
            <Button 
              onClick={handleUrlProcess}
              disabled={processDocument.isPending || !googleDocsUrl.trim()}
              className="w-full"
              variant="outline"
            >
              {processDocument.isPending ? (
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

        {/* Extraction Results */}
        {extractedData && (
          <Card className="border-green-200 bg-green-50">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg flex items-center gap-2">
                <CheckCircle className="h-5 w-5 text-green-600" />
                Extraction Complete
              </CardTitle>
              <div className="flex items-center gap-4 text-sm">
                <span>Quality: {extractedData.metadata.extractionQuality}%</span>
                <span>Fields Extracted: {Object.keys(extractedData.fields).length}</span>
                <span>Mode: {extractedData.documentMode}</span>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Extracted Tags */}
              {(extractedData.mapped_tags?.length > 0 || extractedData.canonicalTags?.length > 0) && (
                <div>
                  <h4 className="text-sm font-medium mb-2">Creative Tags Detected:</h4>
                  <div className="flex flex-wrap gap-2 mb-2">
                    {(extractedData.mapped_tags || extractedData.canonicalTags || []).map((tag, index) => (
                      <Badge key={index} variant="secondary" className="bg-blue-100 text-blue-800">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
              
              {/* Tag Insights */}
              {(extractedData.raw_tag_insights?.length > 0 || extractedData.rawTagInsights?.length > 0) && (
                <div>
                  <h4 className="text-sm font-medium mb-2">Creative Insights:</h4>
                  <div className="flex flex-wrap gap-2 mb-2">
                    {(extractedData.raw_tag_insights || extractedData.rawTagInsights || []).map((insight, index) => (
                      <Badge key={index} variant="outline" className="text-purple-700 border-purple-300">
                        {insight}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              {extractedData.metadata.suggestions.length > 0 && (
                <div>
                  <h4 className="text-sm font-medium mb-2">AI Suggestions:</h4>
                  <ul className="text-sm space-y-1">
                    {extractedData.metadata.suggestions.map((suggestion, index) => (
                      <li key={index} className="flex items-start gap-2">
                        <span className="text-blue-600">•</span>
                        {suggestion}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {extractedData.metadata.ambiguities.length > 0 && (
                <div>
                  <h4 className="text-sm font-medium mb-2 flex items-center gap-2">
                    <AlertCircle className="h-4 w-4 text-yellow-600" />
                    Please Review:
                  </h4>
                  <ul className="text-sm space-y-1">
                    {extractedData.metadata.ambiguities.map((ambiguity, index) => (
                      <li key={index} className="flex items-start gap-2">
                        <span className="text-yellow-600">•</span>
                        {ambiguity}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Extracted Fields with Confidence Indicators */}
              <div className="border-t pt-4">
                <h4 className="text-sm font-medium mb-3 flex items-center gap-2">
                  <Wand2 className="h-4 w-4" />
                  Extracted Information
                </h4>
                <div className="space-y-3">
                  {Object.entries(extractedData.fields).map(([fieldName, field]) => {
                    // Handle budget field special case (has different structure)
                    if (fieldName === 'budget') {
                      const budgetField = field as any;
                      if (!budgetField.min && !budgetField.max) return null;
                      
                      const confidenceStyle = getConfidenceStyle(budgetField.confidence, budgetField.confidenceScore);
                      const budgetDisplay = budgetField.max ? 
                        `$${budgetField.min?.toLocaleString()} - $${budgetField.max?.toLocaleString()}` :
                        `$${budgetField.min?.toLocaleString()}`;
                      
                      return (
                        <div key={fieldName} className={`p-3 rounded-lg border ${confidenceStyle.borderColor} ${confidenceStyle.bgColor}`}>
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-1">
                                <span className="text-sm font-medium">Budget</span>
                                <Badge 
                                  variant="outline" 
                                  className={`px-2 py-0.5 text-xs flex items-center gap-1 ${confidenceStyle.textColor} ${confidenceStyle.borderColor}`}
                                >
                                  {confidenceStyle.icon}
                                  {confidenceStyle.label}
                                </Badge>
                              </div>
                              <p className="text-sm text-gray-700">{budgetDisplay}</p>
                              {budgetField.reasoning && (
                                <p className="text-xs text-gray-600 mt-1 italic">
                                  AI reasoning: {budgetField.reasoning}
                                </p>
                              )}
                            </div>
                            <div className="text-right">
                              <div className="text-xs text-gray-500 mb-1">
                                {Math.round(budgetField.confidenceScore * 100)}%
                              </div>
                              <Progress 
                                value={budgetField.confidenceScore * 100} 
                                className="w-16 h-2"
                              />
                            </div>
                          </div>
                        </div>
                      );
                    }
                    
                    // Handle regular fields
                    const regularField = field as ExtractedField;
                    if (!regularField.value || regularField.value === null || regularField.value === '') return null;
                    
                    // Get confidence colors and icons
                    const getConfidenceStyle = (confidence: string, score: number) => {
                      if (confidence === 'high' || score >= 0.8) {
                        return { 
                          bgColor: 'bg-green-100', 
                          textColor: 'text-green-800', 
                          borderColor: 'border-green-200',
                          icon: <CheckCircle className="h-3 w-3" />,
                          label: 'Extracted'
                        };
                      } else if (confidence === 'inferred' || (confidence === 'medium' && score >= 0.4 && score < 0.8)) {
                        return { 
                          bgColor: 'bg-orange-100', 
                          textColor: 'text-orange-800', 
                          borderColor: 'border-orange-200',
                          icon: <Wand2 className="h-3 w-3" />,
                          label: 'AI Guess'
                        };
                      } else {
                        return { 
                          bgColor: 'bg-gray-100', 
                          textColor: 'text-gray-700', 
                          borderColor: 'border-gray-200',
                          icon: <AlertCircle className="h-3 w-3" />,
                          label: 'Uncertain'
                        };
                      }
                    };
                    
                    const confidenceStyle = getConfidenceStyle(regularField.confidence, regularField.confidenceScore);
                    const displayValue = Array.isArray(regularField.value) ? regularField.value.join(', ') : regularField.value;
                    
                    return (
                      <div key={fieldName} className={`p-3 rounded-lg border ${confidenceStyle.borderColor} ${confidenceStyle.bgColor}`}>
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <span className="text-sm font-medium capitalize">
                                {fieldName.replace(/([A-Z])/g, ' $1').trim()}
                              </span>
                              <Badge 
                                variant="outline" 
                                className={`px-2 py-0.5 text-xs flex items-center gap-1 ${confidenceStyle.textColor} ${confidenceStyle.borderColor}`}
                              >
                                {confidenceStyle.icon}
                                {confidenceStyle.label}
                              </Badge>
                            </div>
                            <p className="text-sm text-gray-700">
                              {typeof displayValue === 'object' ? JSON.stringify(displayValue) : displayValue}
                            </p>
                            {regularField.reasoning && (
                              <p className="text-xs text-gray-600 mt-1 italic">
                                AI reasoning: {regularField.reasoning}
                              </p>
                            )}
                          </div>
                          <div className="text-right">
                            <div className="text-xs text-gray-500 mb-1">
                              {Math.round(regularField.confidenceScore * 100)}%
                            </div>
                            <Progress 
                              value={regularField.confidenceScore * 100} 
                              className="w-16 h-2"
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Benchmarking Insights */}
              {extractedData.benchmarking && (
                <div className="border-t pt-4">
                  <h4 className="text-sm font-medium mb-3">Benchmarking Insights</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                    <div className="bg-blue-50 p-3 rounded">
                      <h5 className="font-medium text-blue-800 mb-1">Budget Analysis</h5>
                      <p className="text-blue-700">
                        Average: ${extractedData.benchmarking.budgetBenchmark.average.toLocaleString()}
                      </p>
                      <p className="text-blue-700">
                        Range: ${extractedData.benchmarking.budgetBenchmark.range.min.toLocaleString()} - ${extractedData.benchmarking.budgetBenchmark.range.max.toLocaleString()}
                      </p>
                      <p className="text-xs mt-1 text-blue-600">
                        Your project is {extractedData.benchmarking.industryComparison.position}
                      </p>
                    </div>
                    <div className="bg-purple-50 p-3 rounded">
                      <h5 className="font-medium text-purple-800 mb-1">Timeline Insights</h5>
                      <p className="text-purple-700">
                        Typical: {extractedData.benchmarking.timelineBenchmark.typical}
                      </p>
                      <p className="text-purple-700">
                        Average: {extractedData.benchmarking.timelineBenchmark.average}
                      </p>
                    </div>
                  </div>
                  
                  {extractedData.benchmarking.valueOptimizations.length > 0 && (
                    <div className="mt-4 bg-green-50 p-3 rounded">
                      <h5 className="font-medium text-green-800 mb-2">Value Optimization Recommendations</h5>
                      <ul className="space-y-1">
                        {extractedData.benchmarking.valueOptimizations.map((optimization, index) => (
                          <li key={index} className="flex items-start gap-2 text-green-700">
                            <span className="text-green-600">•</span>
                            {optimization}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}

              {extractedData.images && extractedData.images.length > 0 && (
                <div className="border-t pt-4">
                  <h4 className="text-sm font-medium mb-2 flex items-center gap-2">
                    <Image className="h-4 w-4" />
                    Extracted Images:
                  </h4>
                  <div className="grid grid-cols-2 gap-2">
                    {extractedData.images.map((image, index) => (
                      <div key={index} className="space-y-1">
                        <img 
                          src={image.url} 
                          alt={image.caption}
                          className="w-full h-20 object-cover rounded"
                        />
                        <p className="text-xs">{image.caption}</p>
                        {getConfidenceBadge(image.relevance === 'high' ? 0.9 : image.relevance === 'medium' ? 0.7 : 0.4)}
                      </div>
                    ))}
                  </div>
                </div>
              )}


            </CardContent>
          </Card>
        )}
      </CardContent>
    </Card>
  );
};