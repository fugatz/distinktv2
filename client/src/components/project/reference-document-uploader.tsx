import React, { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { Upload, FileText, X, Image, Calendar, FileSpreadsheet, File } from 'lucide-react';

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
}

export const ReferenceDocumentUploader: React.FC<ReferenceDocumentUploaderProps> = ({
  title,
  description,
  acceptedTypes,
  icon: Icon,
  onDocumentsChange,
  documents
}) => {
  const { toast } = useToast();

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

    const newDocuments: ReferenceDocument[] = validFiles.map(file => ({
      id: crypto.randomUUID(),
      name: file.name,
      size: file.size,
      type: file.type,
      // TODO: Generate thumbnail for PDFs
    }));

    onDocumentsChange([...documents, ...newDocuments]);
  }, [documents, onDocumentsChange, toast]);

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
            isDragActive ? 'border-primary bg-primary/5' : 'border-gray-300 hover:border-gray-400'
          }`}
        >
          <input {...getInputProps()} />
          <Upload className="mx-auto h-8 w-8 text-gray-400 mb-2" />
          {isDragActive ? (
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
}> = ({ onDocumentsChange, documents }) => (
  <ReferenceDocumentUploader
    title="Creative Reference"
    description="Upload creative decks, mood boards, or visual references"
    acceptedTypes={['pdf', 'image']}
    icon={Image}
    onDocumentsChange={onDocumentsChange}
    documents={documents}
  />
);

export const ProductionRequirementsUploader: React.FC<{
  onDocumentsChange: (documents: ReferenceDocument[]) => void;
  documents: ReferenceDocument[];
}> = ({ onDocumentsChange, documents }) => (
  <ReferenceDocumentUploader
    title="Production Requirements"
    description="Upload schedules, budgets, technical specs, or production calendars"
    acceptedTypes={['pdf', 'spreadsheet', 'document']}
    icon={Calendar}
    onDocumentsChange={onDocumentsChange}
    documents={documents}
  />
);