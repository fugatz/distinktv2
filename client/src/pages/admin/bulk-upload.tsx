import React, { useState } from 'react';
import { BulkFileUpload } from '@/components/ui/bulk-file-upload';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { CheckCircle, Download, ExternalLink, Upload, Shield } from 'lucide-react';
import AdminLayout from '@/components/admin/layout';

export default function AdminBulkUpload() {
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

  const getFileTypeIcon = (fileName: string) => {
    const ext = fileName.split('.').pop()?.toLowerCase();
    switch (ext) {
      case 'pdf':
        return '📄';
      case 'doc':
      case 'docx':
        return '📝';
      case 'jpg':
      case 'jpeg':
      case 'png':
      case 'gif':
      case 'webp':
        return '🖼️';
      case 'mp4':
      case 'mov':
      case 'avi':
        return '🎬';
      case 'zip':
      case 'rar':
        return '📦';
      case 'ts':
      case 'tsx':
      case 'js':
      case 'jsx':
        return '💻';
      default:
        return '📁';
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-8">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-blue-100 rounded-lg">
            <Upload className="h-6 w-6 text-blue-600" />
          </div>
          <div>
            <h1 className="text-3xl font-bold">Bulk File Upload</h1>
            <p className="text-muted-foreground">
              Admin-only file upload system for managing platform assets
            </p>
          </div>
        </div>

        {/* Admin Warning */}
        <Alert className="bg-amber-50 border-amber-200">
          <Shield className="h-4 w-4 text-amber-600" />
          <AlertDescription className="text-amber-800">
            <strong>Admin Access Required:</strong> This bulk upload feature is restricted to administrators only. 
            All uploaded files will be stored in the platform's asset management system.
          </AlertDescription>
        </Alert>

        {showSuccess && (
          <Alert className="bg-green-50 border-green-200">
            <CheckCircle className="h-4 w-4 text-green-600" />
            <AlertDescription className="text-green-800">
              Files uploaded successfully! You can view the results below.
            </AlertDescription>
          </Alert>
        )}

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
          {/* Upload Component */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Upload className="h-5 w-5" />
                  Upload Files
                </CardTitle>
              </CardHeader>
              <CardContent>
                <BulkFileUpload
                  onUploadComplete={handleUploadComplete}
                  maxFiles={50}
                  maxFileSize={50 * 1024 * 1024} // 50MB
                />
              </CardContent>
            </Card>

            {/* Upload Statistics */}
            <Card>
              <CardHeader>
                <CardTitle>Upload Statistics</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-4">
                  <div className="text-center p-4 bg-blue-50 rounded-lg">
                    <div className="text-2xl font-bold text-blue-600">
                      {uploadedFiles.length}
                    </div>
                    <div className="text-sm text-blue-600">Files Uploaded</div>
                  </div>
                  <div className="text-center p-4 bg-green-50 rounded-lg">
                    <div className="text-2xl font-bold text-green-600">
                      {(uploadedFiles.reduce((sum, f) => sum + f.file.size, 0) / 1024 / 1024).toFixed(1)}MB
                    </div>
                    <div className="text-sm text-green-600">Total Size</div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Results Panel */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Uploaded Files</CardTitle>
                  <div className="flex gap-2">
                    {uploadedFiles.length > 0 && (
                      <>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={downloadUrls}
                          className="flex items-center gap-2"
                        >
                          <Download className="h-4 w-4" />
                          Export URLs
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
                  <div className="text-center py-8 text-muted-foreground">
                    <Upload className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>No files uploaded yet</p>
                    <p className="text-sm">Files will appear here after upload</p>
                  </div>
                ) : (
                  <div className="space-y-3 max-h-96 overflow-y-auto">
                    {uploadedFiles.map((item, index) => (
                      <div key={index} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                        <div className="text-2xl">
                          {getFileTypeIcon(item.file.name)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <p className="font-medium truncate">{item.file.name}</p>
                            <Badge variant="outline" className="text-xs">
                              {item.file.type || 'Unknown'}
                            </Badge>
                          </div>
                          <div className="flex items-center gap-4 text-sm text-gray-600">
                            <span>{(item.file.size / 1024).toFixed(1)} KB</span>
                            <span>•</span>
                            <span>{new Date(item.file.lastModified).toLocaleDateString()}</span>
                          </div>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => window.open(item.url, '_blank')}
                          className="flex items-center gap-2"
                        >
                          <ExternalLink className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* File Type Support */}
            <Card>
              <CardHeader>
                <CardTitle>Supported File Types</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <div className="font-medium mb-2">Documents</div>
                    <div className="space-y-1 text-gray-600">
                      <div>PDF, DOC, DOCX</div>
                      <div>PPT, PPTX, XLS, XLSX</div>
                      <div>TXT, RTF</div>
                    </div>
                  </div>
                  <div>
                    <div className="font-medium mb-2">Media</div>
                    <div className="space-y-1 text-gray-600">
                      <div>JPG, PNG, GIF, WebP</div>
                      <div>MP4, MOV, AVI, MKV</div>
                      <div>SVG, BMP</div>
                    </div>
                  </div>
                  <div>
                    <div className="font-medium mb-2">Code</div>
                    <div className="space-y-1 text-gray-600">
                      <div>TS, TSX, JS, JSX</div>
                      <div>HTML, CSS, JSON</div>
                      <div>XML, YAML, YML</div>
                    </div>
                  </div>
                  <div>
                    <div className="font-medium mb-2">Archives</div>
                    <div className="space-y-1 text-gray-600">
                      <div>ZIP, RAR</div>
                      <div>Max 50MB per file</div>
                      <div>Up to 50 files</div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}