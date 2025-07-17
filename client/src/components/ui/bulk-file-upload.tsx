import React, { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Upload, X, CheckCircle, AlertCircle, File } from 'lucide-react';

interface FileUploadStatus {
  file: File;
  status: 'pending' | 'uploading' | 'success' | 'error';
  progress: number;
  error?: string;
  url?: string;
}

interface BulkFileUploadProps {
  onUploadComplete: (files: { file: File; url: string }[]) => void;
  accept?: Record<string, string[]>;
  maxSize?: number;
  maxFiles?: number;
  uploadEndpoint?: string;
  title?: string;
  description?: string;
}

export function BulkFileUpload({
  onUploadComplete,
  accept = {
    'image/*': ['.jpeg', '.jpg', '.png', '.gif', '.webp', '.svg'],
    'video/*': ['.mp4', '.mov', '.avi', '.mkv', '.webm'],
    'application/pdf': ['.pdf'],
    'text/*': ['.txt', '.md', '.ts', '.tsx', '.js', '.jsx', '.json', '.css', '.html', '.xml', '.yaml', '.yml'],
    'application/msword': ['.doc'],
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
    'application/vnd.ms-powerpoint': ['.ppt'],
    'application/vnd.openxmlformats-officedocument.presentationml.presentation': ['.pptx'],
    'application/zip': ['.zip']
  },
  maxSize = 50 * 1024 * 1024, // 50MB
  maxFiles = 50,
  uploadEndpoint = '/api/upload',
  title = 'Bulk File Upload',
  description = 'Upload multiple files at once'
}: BulkFileUploadProps) {
  const [files, setFiles] = useState<FileUploadStatus[]>([]);
  const [isUploading, setIsUploading] = useState(false);

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const newFiles = acceptedFiles.map(file => ({
      file,
      status: 'pending' as const,
      progress: 0
    }));
    
    setFiles(prev => [...prev, ...newFiles]);
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept,
    maxSize,
    maxFiles,
    multiple: true
  });

  const removeFile = (index: number) => {
    setFiles(prev => prev.filter((_, i) => i !== index));
  };

  const uploadFile = async (fileStatus: FileUploadStatus, index: number): Promise<void> => {
    const formData = new FormData();
    formData.append('file', fileStatus.file);

    try {
      setFiles(prev => prev.map((f, i) => 
        i === index ? { ...f, status: 'uploading' } : f
      ));

      const response = await fetch(uploadEndpoint, {
        method: 'POST',
        body: formData,
        credentials: 'include'
      });

      if (!response.ok) {
        throw new Error(`Upload failed: ${response.statusText}`);
      }

      const result = await response.json();
      
      setFiles(prev => prev.map((f, i) => 
        i === index ? { 
          ...f, 
          status: 'success', 
          progress: 100, 
          url: result.url 
        } : f
      ));

    } catch (error) {
      setFiles(prev => prev.map((f, i) => 
        i === index ? { 
          ...f, 
          status: 'error', 
          progress: 0, 
          error: error instanceof Error ? error.message : 'Upload failed'
        } : f
      ));
    }
  };

  const uploadAll = async () => {
    setIsUploading(true);
    
    const pendingFiles = files.filter(f => f.status === 'pending');
    const uploadPromises = pendingFiles.map((fileStatus, originalIndex) => {
      const actualIndex = files.findIndex(f => f === fileStatus);
      return uploadFile(fileStatus, actualIndex);
    });

    await Promise.all(uploadPromises);
    
    const successfulFiles = files
      .filter(f => f.status === 'success')
      .map(f => ({ file: f.file, url: f.url! }));
    
    if (successfulFiles.length > 0) {
      onUploadComplete(successfulFiles);
    }
    
    setIsUploading(false);
  };

  const getStatusIcon = (status: FileUploadStatus['status']) => {
    switch (status) {
      case 'success':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'error':
        return <AlertCircle className="h-4 w-4 text-red-500" />;
      case 'uploading':
        return <div className="h-4 w-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />;
      default:
        return <File className="h-4 w-4 text-gray-500" />;
    }
  };

  const getStatusBadge = (status: FileUploadStatus['status']) => {
    switch (status) {
      case 'success':
        return <Badge variant="default" className="bg-green-100 text-green-800">Success</Badge>;
      case 'error':
        return <Badge variant="destructive">Error</Badge>;
      case 'uploading':
        return <Badge variant="secondary">Uploading</Badge>;
      default:
        return <Badge variant="outline">Pending</Badge>;
    }
  };

  const pendingCount = files.filter(f => f.status === 'pending').length;
  const successCount = files.filter(f => f.status === 'success').length;
  const errorCount = files.filter(f => f.status === 'error').length;

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Upload className="h-5 w-5" />
          {title}
        </CardTitle>
        <p className="text-sm text-muted-foreground">{description}</p>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Drop Zone */}
        <div
          {...getRootProps()}
          className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors ${
            isDragActive 
              ? 'border-primary bg-primary/5' 
              : 'border-gray-300 hover:border-gray-400'
          }`}
        >
          <input {...getInputProps()} />
          <Upload className="h-12 w-12 mx-auto mb-4 text-gray-400" />
          <p className="text-lg font-medium mb-2">
            {isDragActive ? 'Drop files here' : 'Drag & drop files here'}
          </p>
          <p className="text-sm text-muted-foreground mb-4">
            or click to select files (max {maxFiles} files, {Math.round(maxSize / (1024 * 1024))}MB each)
          </p>
          <Button type="button" variant="outline">
            Select Files
          </Button>
        </div>

        {/* File List */}
        {files.length > 0 && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-medium">Files ({files.length})</h3>
              <div className="flex gap-2">
                <Badge variant="outline">{pendingCount} pending</Badge>
                <Badge variant="default" className="bg-green-100 text-green-800">{successCount} success</Badge>
                {errorCount > 0 && <Badge variant="destructive">{errorCount} errors</Badge>}
              </div>
            </div>

            <div className="max-h-96 overflow-y-auto space-y-2">
              {files.map((fileStatus, index) => (
                <div key={index} className="flex items-center gap-3 p-3 border rounded-lg">
                  {getStatusIcon(fileStatus.status)}
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium truncate">{fileStatus.file.name}</p>
                      {getStatusBadge(fileStatus.status)}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {(fileStatus.file.size / (1024 * 1024)).toFixed(2)} MB
                    </p>
                    {fileStatus.status === 'uploading' && (
                      <Progress value={fileStatus.progress} className="mt-1" />
                    )}
                    {fileStatus.error && (
                      <Alert className="mt-2">
                        <AlertCircle className="h-4 w-4" />
                        <AlertDescription className="text-xs">
                          {fileStatus.error}
                        </AlertDescription>
                      </Alert>
                    )}
                  </div>

                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => removeFile(index)}
                    disabled={fileStatus.status === 'uploading'}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>

            {/* Upload Controls */}
            <div className="flex gap-2">
              <Button
                onClick={uploadAll}
                disabled={isUploading || pendingCount === 0}
                className="flex-1"
              >
                {isUploading ? 'Uploading...' : `Upload ${pendingCount} Files`}
              </Button>
              <Button
                variant="outline"
                onClick={() => setFiles([])}
                disabled={isUploading}
              >
                Clear All
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}