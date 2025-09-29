import React, { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { Upload, FileText, X, Image, Calendar, FileSpreadsheet, File, Loader2 } from 'lucide-react';

interface ReferenceDocument {
  id: string;
  name: string;
  size: number;
  type: string;
  thumbnail?: string;
}

interface ReferenceDocumentUploaderProps {
  title: string;
  description: string;
  acceptedTypes: string[];
  icon: React.ComponentType<{ className?: string }>;
  onDocumentsChange: (documents: ReferenceDocument[]) => void;
  documents: ReferenceDocument[];
  projectId: number;
  documentType: 'creative_deck' | 'schedule';
  allowTempUpload?: boolean;
  onProjectCreated?: (project: any) => void;
}

export const ReferenceDocumentUploader: React.FC<ReferenceDocumentUploaderProps> = ({
  title,
  description,
  acceptedTypes,
  icon: Icon,
  onDocumentsChange,
  documents,
  projectId,
  documentType,
  allowTempUpload = false,
  onProjectCreated,
}) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const uploadMutation = useMutation({
    mutationFn: async (file: File) => {
      let currentProjectId = projectId;
      
      // If no projectId and allowTempUpload is true, create a temporary draft project first
      if ((!currentProjectId || currentProjectId === 0) && allowTempUpload) {
        const tempProjectResponse = await fetch('/api/projects', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          credentials: 'include',
          body: JSON.stringify({
            title: 'Draft Project',
            description: 'Temporary project for document uploads',
            status: 'draft',
            brief: '',
            background: '',
            businessChallenge: '',
            campaignObjectives: '',
            targetAudience: '',
            keyInsights: '',
            campaignProposition: '',
            toneAndManner: '',
            creativeDirection: '',
            creativeLinksString: '',
            deliverablesString: '',
            budgetMin: 0,
            budgetMax: 0,
            buildRequired: false,
            prelightDays: 0,
            fullProductionBid: false,
            projectType: ['commercial'],
            measurementCriteria: '',
            additionalConsiderations: '',
            notes: '',
            tags: [],
            creativeLinks: [],
            deliverables: [],
          }),
        });
        
        if (!tempProjectResponse.ok) {
          throw new Error('Failed to create temporary project');
        }
        
        const tempProject = await tempProjectResponse.json();
        currentProjectId = tempProject.id;
        
        // Notify parent component about the created project
        if (onProjectCreated) {
          onProjectCreated(tempProject);
        }
      }

      // Upload to both document storage AND AI extraction system
      const formData = new FormData();
      formData.append('file', file); // Note: using 'file' not 'document' for AI extraction
      formData.append('projectId', currentProjectId.toString());
      
      // Map documentType to uploadField for AI extraction
      let uploadField: string = documentType;
      if (documentType === 'creative_deck') {
        uploadField = 'creative_reference';
      } else if (documentType === 'schedule') {
        uploadField = 'production_requirements';
      }
      formData.append('uploadField', uploadField);

      // First: Store the document via AI extraction endpoint (which also extracts content)
      const aiResponse = await fetch('/api/ai/extract-brief', {
        method: 'POST',
        body: formData,
        credentials: 'include',
      });

      if (!aiResponse.ok) {
        const errorData = await aiResponse.json();
        throw new Error(errorData.error || 'Failed to process document');
      }

      const aiData = await aiResponse.json();
      
      // Second: Also store in document storage for file management
      const docFormData = new FormData();
      docFormData.append('document', file);
      docFormData.append('projectId', currentProjectId.toString());
      docFormData.append('documentType', documentType);
      docFormData.append('description', '');

      const docResponse = await fetch(`/api/projects/${currentProjectId}/documents`, {
        method: 'POST',
        body: docFormData,
        credentials: 'include',
      });

      const docData = docResponse.ok ? await docResponse.json() : null;

      return { aiData, docData, projectId: currentProjectId };
    },
    onSuccess: (data) => {
      console.log('📁 Frontend received upload response:', data);
      
      // Use document data if available, fallback to AI data
      const fileData = data.docData || data.aiData;
      const finalProjectId = data.projectId || projectId;
      
      // Add the uploaded document to local state
      const newDocument: ReferenceDocument = {
        id: fileData?.id?.toString() || Date.now().toString(),
        name: fileData?.fileName || fileData?.originalName || 'Unknown file',
        size: fileData?.fileSize || fileData?.size || 0,
        type: fileData?.fileType || fileData?.type || 'application/pdf',
        thumbnail: undefined
      };
      
      console.log('📁 Created document object with size:', newDocument.size, 'bytes');
      onDocumentsChange([...documents, newDocument]);
      
      // Invalidate the documents query to refresh the list
      queryClient.invalidateQueries({ queryKey: [`/api/projects/${finalProjectId}/documents`] });
      
      // Show success message with AI extraction note
      toast({
        title: "Upload and analysis complete",
        description: `${newDocument.name} has been uploaded and processed for AI analysis`,
      });
    },
    onError: (error: Error) => {
      console.error('📁 Frontend upload error:', error);
      
      let errorMessage = "Failed to upload the file. Please try again.";
      
      if (error.message.includes('File too large')) {
        errorMessage = "File is too large. Maximum size is 50MB.";
      } else if (error.message.includes('Invalid file type')) {
        errorMessage = "Invalid file type. Please upload PDF, Word, PowerPoint, text, image, or ZIP files only.";
      } else if (error.message.includes('Upload did not complete')) {
        errorMessage = "Upload was interrupted. Please check your connection and try again.";
      }
      
      toast({
        title: "Upload failed",
        description: errorMessage,
        variant: "destructive",
      });
    }
  });

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const validFiles = acceptedFiles.filter(file => {
      const maxSize = 50 * 1024 * 1024; // 50MB
      
      if (file.size > maxSize) {
        toast({
          title: "File too large",
          description: `${file.name} exceeds the 50MB size limit.`,
          variant: "destructive",
        });
        return false;
      }
      
      return true;
    });

    // Upload each file
    validFiles.forEach(file => {
      uploadMutation.mutate(file);
    });
  }, [uploadMutation, toast]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: acceptedTypes.reduce((acc, type) => {
      if (type === 'pdf') acc['application/pdf'] = ['.pdf'];
      if (type === 'image') {
        acc['image/jpeg'] = ['.jpg', '.jpeg'];
        acc['image/png'] = ['.png'];
        acc['image/gif'] = ['.gif'];
      }
      if (type === 'document') {
        acc['application/vnd.openxmlformats-officedocument.wordprocessingml.document'] = ['.docx'];
        acc['application/msword'] = ['.doc'];
        acc['text/plain'] = ['.txt'];
      }
      if (type === 'spreadsheet') {
        acc['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'] = ['.xlsx'];
        acc['application/vnd.ms-excel'] = ['.xls'];
        acc['text/csv'] = ['.csv'];
      }
      return acc;
    }, {} as Record<string, string[]>),
    multiple: true
  });

  const removeDocument = (id: string) => {
    onDocumentsChange(documents.filter(doc => doc.id !== id));
  };

  const getFileIcon = (type: string) => {
    if (type.includes('pdf')) return FileText;
    if (type.includes('image')) return Image;
    if (type.includes('spreadsheet') || type.includes('csv')) return FileSpreadsheet;
    return File;
  };

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Icon className="h-5 w-5" />
          {title}
        </CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div
          {...getRootProps()}
          className={`border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors ${
            uploadMutation.isPending 
              ? 'border-gray-200 bg-gray-50 cursor-not-allowed' 
              : isDragActive 
                ? 'border-primary bg-primary/5' 
                : 'border-gray-300 hover:border-gray-400'
          }`}
        >
          <input {...getInputProps()} disabled={uploadMutation.isPending} />
          {uploadMutation.isPending ? (
            <Loader2 className="mx-auto h-8 w-8 text-gray-400 mb-2 animate-spin" />
          ) : (
            <Upload className="mx-auto h-8 w-8 text-gray-400 mb-2" />
          )}
          {uploadMutation.isPending ? (
            <p className="text-gray-500">Uploading files...</p>
          ) : isDragActive ? (
            <p>Drop your files here...</p>
          ) : (
            <div>
              <p className="font-medium">Drop files here or click to upload</p>
              <p className="text-sm text-gray-500 mt-1">
                {acceptedTypes.join(', ')} files supported
              </p>
            </div>
          )}
        </div>

        {documents.length > 0 && (
          <div className="space-y-2">
            <h4 className="font-medium">Uploaded Documents:</h4>
            {documents.map((doc) => {
              const FileIcon = getFileIcon(doc.type);
              return (
                <div key={doc.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center gap-3">
                    {doc.thumbnail ? (
                      <img 
                        src={doc.thumbnail} 
                        alt="Document thumbnail" 
                        className="w-10 h-10 object-cover rounded border"
                      />
                    ) : (
                      <FileIcon className="h-10 w-10 text-gray-400" />
                    )}
                    <div>
                      <div className="font-medium text-sm">{doc.name}</div>
                      <div className="flex items-center gap-2">
                        <Badge variant="secondary" className="text-xs">
                          {(doc.size / 1024 / 1024).toFixed(1)} MB
                        </Badge>
                        <span className="text-xs text-gray-500">
                          {doc.type.split('/')[1]?.toUpperCase()}
                        </span>
                      </div>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => removeDocument(doc.id)}
                    className="text-gray-500 hover:text-red-500"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

// Pre-configured components for specific use cases
export const CreativeDecksUploader: React.FC<{
  onDocumentsChange: (documents: ReferenceDocument[]) => void;
  documents: ReferenceDocument[];
  projectId: number;
  allowTempUpload?: boolean;
  onProjectCreated?: (project: any) => void;
}> = ({ onDocumentsChange, documents, projectId, allowTempUpload, onProjectCreated }) => (
  <ReferenceDocumentUploader
    title="Creative Reference"
    description="Upload creative decks, mood boards, or visual references"
    acceptedTypes={['pdf', 'image']}
    icon={Image}
    onDocumentsChange={onDocumentsChange}
    documents={documents}
    projectId={projectId}
    documentType="creative_deck"
    allowTempUpload={allowTempUpload}
    onProjectCreated={onProjectCreated}
  />
);

export const ProductionRequirementsUploader: React.FC<{
  onDocumentsChange: (documents: ReferenceDocument[]) => void;
  documents: ReferenceDocument[];
  projectId: number;
  allowTempUpload?: boolean;
  onProjectCreated?: (project: any) => void;
}> = ({ onDocumentsChange, documents, projectId, allowTempUpload, onProjectCreated }) => (
  <ReferenceDocumentUploader
    title="Production Requirements"
    description="Upload schedules, budgets, technical specs, or production calendars"
    acceptedTypes={['pdf', 'spreadsheet', 'document']}
    icon={Calendar}
    onDocumentsChange={onDocumentsChange}
    documents={documents}
    projectId={projectId}
    documentType="schedule"
    allowTempUpload={allowTempUpload}
    onProjectCreated={onProjectCreated}
  />
);

// NEW: Consolidated Additional Materials Uploader
interface DocumentTypeOption {
  value: 'brief' | 'creative_deck' | 'schedule';
  label: string;
  description: string;
  acceptedTypes: string[];
  icon: React.ComponentType<{ className?: string }>;
  hasAIExtraction: boolean;
}

const documentTypeOptions: DocumentTypeOption[] = [
  {
    value: 'brief',
    label: 'Catch-All Brief',
    description: 'Upload brief documents for AI extraction and analysis',
    acceptedTypes: ['pdf', 'document'],
    icon: FileText,
    hasAIExtraction: true
  },
  {
    value: 'creative_deck',
    label: 'Creative Reference',
    description: 'Upload creative decks, mood boards, or visual references',
    acceptedTypes: ['pdf', 'image'],
    icon: Image,
    hasAIExtraction: false
  },
  {
    value: 'schedule',
    label: 'Production Requirements',
    description: 'Upload schedules, budgets, technical specs, or production calendars',
    acceptedTypes: ['pdf', 'spreadsheet', 'document'],
    icon: Calendar,
    hasAIExtraction: false
  }
];

export const ConsolidatedMaterialsUploader: React.FC<{
  projectId: number;
  allowTempUpload?: boolean;
  onProjectCreated?: (project: any) => void;
  onBriefExtracted?: (data: any) => void;
}> = ({ projectId, allowTempUpload = false, onProjectCreated, onBriefExtracted }) => {
  const [selectedType, setSelectedType] = useState<'brief' | 'creative_deck' | 'schedule'>('brief');
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const currentOption = documentTypeOptions.find(opt => opt.value === selectedType)!;
  
  const uploadMutation = useMutation({
    mutationFn: async (file: File) => {
      let currentProjectId = projectId;
      
      // If no projectId and allowTempUpload is true, create a temporary draft project first
      if ((!currentProjectId || currentProjectId === 0) && allowTempUpload) {
        const tempProjectResponse = await fetch('/api/projects', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          credentials: 'include',
          body: JSON.stringify({
            title: 'Draft Project',
            description: 'Temporary project for document uploads',
            status: 'draft',
            brief: '',
            background: '',
            businessChallenge: '',
            campaignObjectives: '',
            targetAudience: '',
            keyInsights: '',
            campaignProposition: '',
            toneAndManner: '',
            creativeDirection: '',
            creativeLinksString: '',
            deliverablesString: '',
            budgetMin: 0,
            budgetMax: 0,
            buildRequired: false,
            prelightDays: 0,
            fullProductionBid: false,
            projectType: ['commercial'],
            measurementCriteria: '',
            additionalConsiderations: '',
            notes: '',
            tags: [],
            creativeLinks: [],
            deliverables: [],
          }),
        });
        
        if (!tempProjectResponse.ok) {
          throw new Error('Failed to create temporary project');
        }
        
        const tempProject = await tempProjectResponse.json();
        currentProjectId = tempProject.id;
        
        // Notify parent component about the created project
        if (onProjectCreated) {
          onProjectCreated(tempProject);
        }
      }

      const formData = new FormData();
      formData.append('file', file);
      formData.append('projectId', currentProjectId.toString());
      formData.append('documentType', selectedType);

      // Handle AI extraction for brief documents (like the top extraction)
      if (currentOption.hasAIExtraction) {
        formData.append('uploadField', 'brief');
        
        const aiResponse = await fetch('/api/ai/extract-brief', {
          method: 'POST',
          body: formData,
          credentials: 'include',
        });

        if (!aiResponse.ok) {
          const errorData = await aiResponse.json();
          throw new Error(errorData.error || 'Failed to process brief document');
        }

        const aiData = await aiResponse.json();
        
        // Notify parent about brief extraction
        if (onBriefExtracted) {
          onBriefExtracted(aiData);
        }
        
        return { aiData, projectId: currentProjectId };
      }
      
      // For non-AI documents, just store them
      const docFormData = new FormData();
      docFormData.append('document', file);
      docFormData.append('projectId', currentProjectId.toString());
      docFormData.append('documentType', selectedType);
      docFormData.append('description', `${currentOption.label} - ${file.name}`);

      const docResponse = await fetch(`/api/projects/${currentProjectId}/documents`, {
        method: 'POST',
        body: docFormData,
        credentials: 'include',
      });

      if (!docResponse.ok) {
        const errorData = await docResponse.json();
        throw new Error(errorData.error || 'Failed to upload document');
      }

      const docData = await docResponse.json();
      return { docData, projectId: currentProjectId };
    },
    onSuccess: (data) => {
      const fileData = data.docData || data.aiData;
      const finalProjectId = data.projectId || projectId;
      
      // Invalidate the documents query to refresh the list
      queryClient.invalidateQueries({ queryKey: [`/api/projects/${finalProjectId}/documents`] });
      
      // Show success message
      toast({
        title: "Upload successful",
        description: `${currentOption.label} document has been uploaded${currentOption.hasAIExtraction ? ' and processed for AI analysis' : ''}`,
      });
    },
    onError: (error: Error) => {
      console.error('Upload error:', error);
      
      let errorMessage = "Failed to upload the file. Please try again.";
      
      if (error.message.includes('File too large')) {
        errorMessage = "File is too large. Maximum size is 50MB.";
      } else if (error.message.includes('Invalid file type')) {
        errorMessage = "Invalid file type. Please check the accepted file types.";
      }
      
      toast({
        title: "Upload failed",
        description: errorMessage,
        variant: "destructive",
      });
    }
  });

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const validFiles = acceptedFiles.filter(file => {
      const maxSize = 50 * 1024 * 1024; // 50MB
      
      if (file.size > maxSize) {
        toast({
          title: "File too large",
          description: `${file.name} exceeds the 50MB size limit.`,
          variant: "destructive",
        });
        return false;
      }
      
      return true;
    });

    // Upload each file
    validFiles.forEach(file => {
      uploadMutation.mutate(file);
    });
  }, [uploadMutation, toast, selectedType]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: currentOption.acceptedTypes.reduce((acc, type) => {
      if (type === 'pdf') acc['application/pdf'] = ['.pdf'];
      if (type === 'image') {
        acc['image/jpeg'] = ['.jpg', '.jpeg'];
        acc['image/png'] = ['.png'];
        acc['image/gif'] = ['.gif'];
      }
      if (type === 'document') {
        acc['application/vnd.openxmlformats-officedocument.wordprocessingml.document'] = ['.docx'];
        acc['application/msword'] = ['.doc'];
        acc['text/plain'] = ['.txt'];
      }
      if (type === 'spreadsheet') {
        acc['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'] = ['.xlsx'];
        acc['application/vnd.ms-excel'] = ['.xls'];
        acc['text/csv'] = ['.csv'];
      }
      return acc;
    }, {} as Record<string, string[]>),
    multiple: true
  });

  const CurrentIcon = currentOption.icon;

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Upload className="h-5 w-5" />
          Additional Materials
        </CardTitle>
        <CardDescription>
          Upload supporting documents for your project
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Document Type Selector */}
        <div className="space-y-2">
          <label className="text-sm font-medium">Document Type</label>
          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value as any)}
            className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            disabled={uploadMutation.isPending}
          >
            {documentTypeOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label} - {option.description}
              </option>
            ))}
          </select>
        </div>

        {/* Upload Area */}
        <div
          {...getRootProps()}
          className={`border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors ${
            uploadMutation.isPending 
              ? 'border-gray-200 bg-gray-50 cursor-not-allowed' 
              : isDragActive 
                ? 'border-primary bg-primary/5' 
                : 'border-gray-300 hover:border-gray-400'
          }`}
        >
          <input {...getInputProps()} disabled={uploadMutation.isPending} />
          <div className="flex flex-col items-center gap-2">
            {uploadMutation.isPending ? (
              <Loader2 className="h-8 w-8 text-gray-400 animate-spin" />
            ) : (
              <CurrentIcon className="h-8 w-8 text-gray-400" />
            )}
            {uploadMutation.isPending ? (
              <p className="text-gray-500">Uploading files...</p>
            ) : isDragActive ? (
              <p>Drop your files here...</p>
            ) : (
              <div>
                <p className="font-medium">Drop {currentOption.label.toLowerCase()} files here or click to upload</p>
                <p className="text-sm text-gray-500 mt-1">
                  {currentOption.acceptedTypes.join(', ')} files supported
                  {currentOption.hasAIExtraction && ' • AI extraction enabled'}
                </p>
                <p className="text-xs text-gray-400 mt-2">
                  {currentOption.description}
                </p>
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};