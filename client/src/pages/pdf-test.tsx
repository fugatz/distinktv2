import React, { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useDropzone } from 'react-dropzone';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Upload, FileText, Image } from 'lucide-react';

interface UploadResult {
  success: boolean;
  filename?: string;
  thumbnailPath?: string;
  posterPath?: string;
  error?: string;
  debug?: any;
}

export default function PDFTestPage() {
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [result, setResult] = useState<UploadResult | null>(null);
  const { toast } = useToast();

  const onDrop = (acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (!file) return;

    // Only accept PDFs
    if (file.type !== 'application/pdf') {
      toast({
        title: "Invalid file type",
        description: "Please upload a PDF file only.",
        variant: "destructive",
      });
      return;
    }

    // Check file size
    if (file.size < 100) {
      toast({
        title: "File too small",
        description: `File is ${file.size} bytes. Please upload a real PDF file.`,
        variant: "destructive",
      });
      return;
    }

    console.log('📄 PDF Test - File selected:', {
      name: file.name,
      size: file.size,
      type: file.type
    });

    setUploadedFile(file);
    setResult(null);
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf']
    },
    multiple: false
  });

  const uploadMutation = useMutation({
    mutationFn: async (file: File): Promise<UploadResult> => {
      console.log('📄 PDF Test - Starting upload mutation for:', file.name);
      
      const formData = new FormData();
      formData.append('pdf', file);
      formData.append('testMode', 'true');

      console.log('📄 PDF Test - Sending request to /api/test/pdf-thumbnail');
      
      const response = await fetch('/api/test/pdf-thumbnail', {
        method: 'POST',
        body: formData
      });

      const data = await response.json();
      console.log('📄 PDF Test - Response received:', data);
      
      if (!response.ok) {
        throw new Error(data.error || 'Upload failed');
      }

      return data;
    },
    onSuccess: (data) => {
      console.log('📄 PDF Test - Upload successful:', data);
      setResult(data);
      toast({
        title: "Upload successful",
        description: "PDF thumbnail generated successfully!",
      });
    },
    onError: (error) => {
      console.error('📄 PDF Test - Upload failed:', error);
      setResult({
        success: false,
        error: error.message
      });
      toast({
        title: "Upload failed",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  const handleUpload = () => {
    if (!uploadedFile) return;
    uploadMutation.mutate(uploadedFile);
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            PDF Thumbnail Generation Test
          </CardTitle>
          <CardDescription>
            Upload a PDF file to test the thumbnail generation system with detailed debugging
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* File Upload Area */}
          <div
            {...getRootProps()}
            className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors ${
              isDragActive ? 'border-blue-500 bg-blue-50' : 'border-gray-300 hover:border-gray-400'
            }`}
          >
            <input {...getInputProps()} />
            <Upload className="mx-auto h-12 w-12 text-gray-400 mb-4" />
            {uploadedFile ? (
              <div>
                <p className="text-lg font-medium">{uploadedFile.name}</p>
                <p className="text-sm text-gray-500">{uploadedFile.size.toLocaleString()} bytes</p>
              </div>
            ) : (
              <div>
                <p className="text-lg font-medium">Drop a PDF file here, or click to select</p>
                <p className="text-sm text-gray-500">Only PDF files are accepted</p>
              </div>
            )}
          </div>

          {/* Upload Button */}
          {uploadedFile && !uploadMutation.isPending && !result && (
            <Button onClick={handleUpload} className="w-full">
              <Upload className="mr-2 h-4 w-4" />
              Generate Thumbnail
            </Button>
          )}

          {/* Loading State */}
          {uploadMutation.isPending && (
            <div className="flex items-center justify-center space-x-2">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Processing PDF and generating thumbnail...</span>
            </div>
          )}

          {/* Results Display */}
          {result && (
            <Card className={result.success ? 'border-green-200' : 'border-red-200'}>
              <CardHeader>
                <CardTitle className={`flex items-center gap-2 ${result.success ? 'text-green-700' : 'text-red-700'}`}>
                  {result.success ? (
                    <>
                      <Image className="h-5 w-5" />
                      Thumbnail Generated Successfully
                    </>
                  ) : (
                    <>
                      <FileText className="h-5 w-5" />
                      Generation Failed
                    </>
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {result.success ? (
                  <div className="space-y-4">
                    <div>
                      <p><strong>Filename:</strong> {result.filename}</p>
                      <p><strong>Thumbnail Path:</strong> {result.thumbnailPath}</p>
                      <p><strong>Poster Path:</strong> {result.posterPath}</p>
                    </div>
                    
                    {/* Display Generated Thumbnails */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {result.thumbnailPath && (
                        <div>
                          <h4 className="font-medium mb-2">Thumbnail (thumb)</h4>
                          <img 
                            src={result.thumbnailPath} 
                            alt="Generated thumbnail"
                            className="border rounded max-w-full h-auto"
                            onLoad={() => console.log('📄 PDF Test - Thumbnail loaded successfully')}
                            onError={(e) => console.error('📄 PDF Test - Thumbnail failed to load:', e)}
                          />
                        </div>
                      )}
                      
                      {result.posterPath && (
                        <div>
                          <h4 className="font-medium mb-2">Poster (poster)</h4>
                          <img 
                            src={result.posterPath} 
                            alt="Generated poster"
                            className="border rounded max-w-full h-auto"
                            onLoad={() => console.log('📄 PDF Test - Poster loaded successfully')}
                            onError={(e) => console.error('📄 PDF Test - Poster failed to load:', e)}
                          />
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="text-red-700">
                    <p><strong>Error:</strong> {result.error}</p>
                  </div>
                )}

                {/* Debug Information */}
                {result.debug && (
                  <details className="mt-4">
                    <summary className="cursor-pointer font-medium">Debug Information</summary>
                    <pre className="mt-2 p-3 bg-gray-100 rounded text-xs overflow-auto">
                      {JSON.stringify(result.debug, null, 2)}
                    </pre>
                  </details>
                )}
              </CardContent>
            </Card>
          )}

          {/* Reset Button */}
          {(result || uploadedFile) && !uploadMutation.isPending && (
            <Button 
              variant="outline" 
              onClick={() => {
                setUploadedFile(null);
                setResult(null);
              }}
              className="w-full"
            >
              Reset and Test Again
            </Button>
          )}
        </CardContent>
      </Card>
    </div>
  );
}