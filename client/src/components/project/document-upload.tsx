import { useState } from 'react';
import { useMutation, useQueryClient, useQuery } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';
import { DocumentType, documentTypes, ProjectDocument } from '@shared/schema';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { FileText, Loader2, Paperclip, Trash2, Upload, X } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';

interface DocumentUploadProps {
  projectId: number;
  onUploadComplete?: (document: ProjectDocument) => void;
}

export function DocumentUpload({ projectId, onUploadComplete }: DocumentUploadProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isUploading, setIsUploading] = useState(false);
  const [documentType, setDocumentType] = useState<DocumentType>('brief');
  const [description, setDescription] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const uploadDocument = useMutation({
    mutationFn: async (formData: FormData) => {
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
    onSuccess: (data) => {
      toast({
        title: 'Document uploaded successfully',
        description: `${data.fileName} has been uploaded.`,
      });

      // Clear form
      setSelectedFile(null);
      setDescription('');

      // Invalidate project documents query
      queryClient.invalidateQueries({ queryKey: [`/api/projects/${projectId}/documents`] });

      // Callback
      if (onUploadComplete) {
        onUploadComplete(data);
      }
    },
    onError: (error: Error) => {
      toast({
        title: 'Upload failed',
        description: error.message,
        variant: 'destructive',
      });
    },
    onSettled: () => {
      setIsUploading(false);
    }
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      
      // File type validation according to PRD requirements
      const allowedTypes = [
        'application/pdf',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'application/vnd.ms-powerpoint',
        'application/vnd.openxmlformats-officedocument.presentationml.presentation',
        'text/plain',
        'image/jpeg',
        'image/png',
        'image/gif',
        'image/webp',
        'application/zip',
        'application/x-zip-compressed'
      ];
      
      if (!allowedTypes.includes(file.type)) {
        toast({
          title: 'Invalid file type',
          description: 'Please upload PDF, Word, PowerPoint, text files, images, or ZIP archives only.',
          variant: 'destructive',
        });
        return;
      }
      
      // Size validation according to PRD requirements
      const maxSizes = {
        'application/pdf': 50 * 1024 * 1024, // 50MB for PDFs
        'application/msword': 25 * 1024 * 1024, // 25MB for Word docs
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 25 * 1024 * 1024,
        'application/vnd.ms-powerpoint': 25 * 1024 * 1024,
        'application/vnd.openxmlformats-officedocument.presentationml.presentation': 25 * 1024 * 1024,
        'text/plain': 5 * 1024 * 1024, // 5MB for text files
        'image/jpeg': 10 * 1024 * 1024, // 10MB for images
        'image/png': 10 * 1024 * 1024,
        'image/gif': 10 * 1024 * 1024,
        'image/webp': 10 * 1024 * 1024,
        'application/zip': 100 * 1024 * 1024, // 100MB for ZIP files
        'application/x-zip-compressed': 100 * 1024 * 1024
      };
      
      const maxSize = maxSizes[file.type as keyof typeof maxSizes] || 10 * 1024 * 1024;
      
      if (file.size > maxSize) {
        const maxSizeMB = Math.round(maxSize / (1024 * 1024));
        toast({
          title: 'File too large',
          description: `File size exceeds ${maxSizeMB}MB limit for this file type.`,
          variant: 'destructive',
        });
        return;
      }
      
      setSelectedFile(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!selectedFile) {
      toast({
        title: 'No file selected',
        description: 'Please select a file to upload.',
        variant: 'destructive',
      });
      return;
    }

    if (!projectId) {
      toast({
        title: 'Project not found',
        description: 'Please save the project before uploading documents.',
        variant: 'destructive',
      });
      return;
    }

    const formData = new FormData();
    formData.append('document', selectedFile);
    formData.append('projectId', projectId.toString());
    formData.append('documentType', documentType);
    if (description) {
      formData.append('description', description);
    }

    setIsUploading(true);
    uploadDocument.mutate(formData);
  };

  return (
    <div className="space-y-4">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2">
          <label className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
            Document Type
          </label>
          <Select
            value={documentType}
            onValueChange={(value) => setDocumentType(value as DocumentType)}
            disabled={isUploading}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select document type" />
            </SelectTrigger>
            <SelectContent>
              {documentTypes.map((type) => (
                <SelectItem key={type} value={type}>
                  {type.charAt(0).toUpperCase() + type.slice(1).replace('_', ' ')}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p className="text-sm text-muted-foreground">
            Classify your document to help organize project materials
          </p>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
            Description (Optional)
          </label>
          <Textarea
            placeholder="Add a brief description of this document..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            disabled={isUploading}
            className="resize-none"
          />
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
            Upload File
          </label>
          <div className="flex items-center gap-4">
            <div className="relative flex-1">
              <Input
                id="document-upload"
                type="file"
                className="absolute inset-0 opacity-0 cursor-pointer"
                onChange={handleFileChange}
                disabled={isUploading}
              />
              <Button
                type="button"
                variant="outline"
                className="w-full gap-2"
                disabled={isUploading}
              >
                <Upload className="h-4 w-4" />
                {selectedFile ? 'Change File' : 'Select File'}
              </Button>
            </div>
            <Button 
              type="submit" 
              disabled={!selectedFile || isUploading}
              className="gap-2"
            >
              {isUploading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Uploading...
                </>
              ) : (
                <>
                  <Paperclip className="h-4 w-4" />
                  Upload
                </>
              )}
            </Button>
          </div>
          <p className="text-sm text-muted-foreground">
            Supported formats: PDF, Word, PowerPoint, text files, images, and ZIP archives
          </p>
        </div>

        {selectedFile && (
          <div className="bg-muted/30 p-3 rounded-md flex items-center justify-between">
            <div className="flex items-center gap-2 overflow-hidden">
              <FileText className="h-4 w-4 flex-shrink-0 text-muted-foreground" />
              <span className="text-sm truncate">{selectedFile.name}</span>
              <span className="text-xs text-muted-foreground">
                ({Math.round(selectedFile.size / 1024)} KB)
              </span>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={() => setSelectedFile(null)}
              disabled={isUploading}
            >
              <X className="h-4 w-4" />
              <span className="sr-only">Remove file</span>
            </Button>
          </div>
        )}
      </form>
    </div>
  );
}

interface ProjectDocumentListProps {
  projectId: number;
  onDeleteDocument?: (documentId: number) => void;
}

export function ProjectDocumentList({ projectId, onDeleteDocument }: ProjectDocumentListProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isDeleting, setIsDeleting] = useState<number | null>(null);

  const deleteDocument = useMutation({
    mutationFn: async (documentId: number) => {
      const response = await apiRequest('DELETE', `/api/documents/${documentId}`);
      return response;
    },
    onSuccess: (_, documentId) => {
      toast({
        title: 'Document deleted',
        description: 'The document has been removed from this project.'
      });

      // Invalidate project documents query
      queryClient.invalidateQueries({ queryKey: [`/api/projects/${projectId}/documents`] });

      // Callback
      if (onDeleteDocument) {
        onDeleteDocument(documentId);
      }
    },
    onError: (error: Error) => {
      toast({
        title: 'Delete failed',
        description: error.message,
        variant: 'destructive',
      });
    },
    onSettled: () => {
      setIsDeleting(null);
    }
  });

  const { data: documents = [], isLoading } = useQuery({
    queryKey: [`/api/projects/${projectId}/documents`],
    queryFn: async () => {
      if (!projectId) return [];
      const response = await apiRequest('GET', `/api/projects/${projectId}/documents`);
      return response.json();
    },
    enabled: !!projectId
  });

  const handleDelete = (documentId: number) => {
    if (confirm('Are you sure you want to delete this document?')) {
      setIsDeleting(documentId);
      deleteDocument.mutate(documentId);
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center p-6">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!documents.length) {
    return (
      <div className="text-center p-6 text-muted-foreground">
        <p>No documents uploaded yet</p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {documents.map((doc: ProjectDocument) => (
        <Card key={doc.id} className="overflow-hidden">
          <CardContent className="p-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3 overflow-hidden">
                <FileText className="h-5 w-5 flex-shrink-0 text-primary" />
                <div className="overflow-hidden">
                  <p className="text-sm font-medium truncate">{doc.fileName}</p>
                  <p className="text-xs text-muted-foreground capitalize">
                    {doc.documentType.replace('_', ' ')}
                    {doc.description && ` - ${doc.description}`}
                  </p>
                </div>
              </div>
              <div className="flex gap-2">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                  asChild
                >
                  <a href={`/api/documents/${doc.id}`} target="_blank" rel="noopener noreferrer">
                    <FileText className="h-4 w-4" />
                    <span className="sr-only">View document</span>
                  </a>
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 text-destructive"
                  onClick={() => handleDelete(doc.id)}
                  disabled={isDeleting === doc.id}
                >
                  {isDeleting === doc.id ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Trash2 className="h-4 w-4" />
                  )}
                  <span className="sr-only">Delete document</span>
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}