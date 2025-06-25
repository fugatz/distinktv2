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
            projectType: 'commercial',
            industry: 'other',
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
      formData.append('document', file);
      formData.append('projectId', currentProjectId.toString());
      formData.append('documentType', documentType);
      formData.append('description', '');

      const response = await fetch(`/api/projects/${currentProjectId}/documents`, {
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
    onSuccess: (data) => {
      console.log('📁 Frontend received upload response:', data);
      
      // Add the uploaded document to local state
      const newDocument: ReferenceDocument = {
        id: data.id.toString(),
        name: data.fileName,
        size: data.fileSize || 0,
        type: data.fileType || 'application/pdf',
        thumbnail: undefined
      };
      
      console.log('📁 Created document object with size:', newDocument.size, 'bytes');
      onDocumentsChange([...documents, newDocument]);
      
      // Invalidate the documents query to refresh the list
      queryClient.invalidateQueries({ queryKey: [`/api/projects/${projectId}/documents`] });
      
      toast({
        title: "Upload successful",
        description: `${data.fileName} has been uploaded successfully`,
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