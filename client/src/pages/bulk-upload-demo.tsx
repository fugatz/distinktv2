import React, { useState } from 'react';
import { BulkFileUpload } from '@/components/ui/bulk-file-upload';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { CheckCircle, Download, ExternalLink } from 'lucide-react';

export default function BulkUploadDemo() {
  const [uploadedFiles, setUploadedFiles] = useState<{ file: File; url: string }[]>([]);
  const [showSuccess, setShowSuccess] = useState(false);

  const handleUploadComplete = (files: { file: File; url: string }[]) => {
    setUploadedFiles(prev => [...prev, ...files]);
    setShowSuccess(true);
    setTimeout(() => setShowSuccess(false), 5000);
  };

  const clearUploads = () => {
    setUploadedFiles([]);
  };

  const downloadUrls = () => {
    const urls = uploadedFiles.map(f => f.url).join('\n');
    const blob = new Blob([urls], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'uploaded-file-urls.txt';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="container mx-auto py-8 space-y-8">
      <div className="text-center space-y-4">
        <h1 className="text-4xl font-bold">Bulk File Upload</h1>
        <p className="text-muted-foreground max-w-2xl mx-auto">
          Upload multiple files at once with progress tracking and error handling. 
          Perfect for portfolio items, project assets, or any batch upload needs.
        </p>
      </div>

      {showSuccess && (
        <Alert className="bg-green-50 border-green-200">
          <CheckCircle className="h-4 w-4 text-green-600" />
          <AlertDescription className="text-green-800">
            Files uploaded successfully! You can view the results below.
          </AlertDescription>
        </Alert>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Upload Component */}
        <div>
          <BulkFileUpload
            onUploadComplete={handleUploadComplete}
            title="Upload Your Files"
            description="Drag and drop multiple files or click to select"
            maxFiles={30}
            maxSize={50 * 1024 * 1024} // 50MB
            accept={{
              'image/*': ['.jpeg', '.jpg', '.png', '.gif', '.webp'],
              'video/*': ['.mp4', '.mov', '.avi', '.mkv'],
              'application/pdf': ['.pdf'],
              'text/*': ['.txt', '.md'],
              'application/msword': ['.doc'],
              'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx']
            }}
          />
        </div>

        {/* Results */}
        <div>
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  Uploaded Files ({uploadedFiles.length})
                </CardTitle>
                <div className="flex gap-2">
                  {uploadedFiles.length > 0 && (
                    <>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={downloadUrls}
                      >
                        <Download className="h-4 w-4 mr-1" />
                        URLs
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={clearUploads}
                      >
                        Clear
                      </Button>
                    </>
                  )}
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {uploadedFiles.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">
                  No files uploaded yet. Use the upload component on the left to get started.
                </p>
              ) : (
                <div className="space-y-3 max-h-96 overflow-y-auto">
                  {uploadedFiles.map((upload, index) => (
                    <div key={index} className="flex items-center gap-3 p-3 border rounded-lg">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-medium truncate">{upload.file.name}</p>
                          <Badge variant="default" className="bg-green-100 text-green-800">
                            Uploaded
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {(upload.file.size / (1024 * 1024)).toFixed(2)} MB
                        </p>
                        <p className="text-xs text-blue-600 truncate">
                          {upload.url}
                        </p>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => window.open(upload.url, '_blank')}
                      >
                        <ExternalLink className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Usage Examples */}
      <div className="space-y-6">
        <h2 className="text-2xl font-bold">Usage Examples</h2>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Portfolio Upload</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-4">
                Upload multiple portfolio items at once - images, videos, and documents.
              </p>
              <Badge variant="outline">Images</Badge>
              <Badge variant="outline" className="ml-2">Videos</Badge>
              <Badge variant="outline" className="ml-2">PDFs</Badge>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Project Assets</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-4">
                Batch upload project briefs, reference materials, and creative assets.
              </p>
              <Badge variant="outline">Documents</Badge>
              <Badge variant="outline" className="ml-2">References</Badge>
              <Badge variant="outline" className="ml-2">Assets</Badge>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Bulk Processing</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-4">
                Process large batches of files with progress tracking and error handling.
              </p>
              <Badge variant="outline">Progress</Badge>
              <Badge variant="outline" className="ml-2">Errors</Badge>
              <Badge variant="outline" className="ml-2">Retry</Badge>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}