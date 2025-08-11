import React, { useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Upload, X, RefreshCw, CheckCircle, AlertCircle } from 'lucide-react';

interface User {
  id: number;
  name: string;
  email: string;
  profileImageUrl?: string;
}

interface AdminProfileImageUploadProps {
  user: User;
  onImageUpdate: (newImageUrl: string | null) => void;
  onError?: (error: string) => void;
}

export function AdminProfileImageUpload({ 
  user, 
  onImageUpdate, 
  onError 
}: AdminProfileImageUploadProps) {
  const [uploading, setUploading] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [uploadSuccess, setUploadSuccess] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      onError?.('Please select an image file');
      return;
    }

    // Validate file size (5MB limit)
    if (file.size > 5 * 1024 * 1024) {
      onError?.('Image must be less than 5MB');
      return;
    }

    // Show preview
    const reader = new FileReader();
    reader.onload = (e) => {
      setPreviewUrl(e.target?.result as string);
    };
    reader.readAsDataURL(file);

    // Upload file
    uploadImage(file);
  };

  const uploadImage = async (file: File) => {
    try {
      setUploading(true);
      setUploadSuccess(false);

      const formData = new FormData();
      formData.append('photo', file);

      // Admin upload endpoint - determine user type first
      let uploadEndpoint = '';
      
      // Try to determine user type from profile or role
      // For now, we'll use a generic profile image endpoint
      const response = await fetch(`/api/admin/users/${user.id}/profile-image`, {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to upload image');
      }

      const result = await response.json();
      
      if (result.profileImageUrl) {
        onImageUpdate(result.profileImageUrl);
        setUploadSuccess(true);
        setTimeout(() => setUploadSuccess(false), 3000);
      } else {
        throw new Error('No image URL returned from server');
      }

    } catch (error) {
      console.error('Admin profile image upload error:', error);
      onError?.(error instanceof Error ? error.message : 'Failed to upload image');
      setPreviewUrl(null);
    } finally {
      setUploading(false);
      // Clear file input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleRemoveImage = async () => {
    if (!confirm('Are you sure you want to remove this profile image?')) {
      return;
    }

    try {
      setRemoving(true);

      const response = await fetch(`/api/admin/users/${user.id}/profile-image`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to remove image');
      }

      onImageUpdate(null);
      setPreviewUrl(null);
      
    } catch (error) {
      console.error('Admin profile image removal error:', error);
      onError?.(error instanceof Error ? error.message : 'Failed to remove image');
    } finally {
      setRemoving(false);
    }
  };

  const currentImageUrl = previewUrl || user.profileImageUrl;

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle className="text-lg">Profile Image</CardTitle>
        <CardDescription>
          Upload or remove profile image for {user.name}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Image Preview */}
        <div className="flex justify-center">
          <div className="relative">
            <Avatar className="h-24 w-24">
              <AvatarImage src={currentImageUrl || undefined} />
              <AvatarFallback className="text-lg">
                {user.name.substring(0, 2).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            
            {uploadSuccess && (
              <div className="absolute -top-2 -right-2">
                <CheckCircle className="h-6 w-6 text-green-500 bg-white rounded-full" />
              </div>
            )}
          </div>
        </div>

        {/* Upload Controls */}
        <div className="space-y-3">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileSelect}
            className="hidden"
          />
          
          <Button
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading || removing}
            className="w-full"
            variant={currentImageUrl ? "outline" : "default"}
          >
            {uploading ? (
              <>
                <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                Uploading...
              </>
            ) : (
              <>
                <Upload className="h-4 w-4 mr-2" />
                {currentImageUrl ? 'Change Image' : 'Upload Image'}
              </>
            )}
          </Button>

          {currentImageUrl && (
            <Button
              onClick={handleRemoveImage}
              disabled={uploading || removing}
              variant="destructive"
              className="w-full"
            >
              {removing ? (
                <>
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                  Removing...
                </>
              ) : (
                <>
                  <X className="h-4 w-4 mr-2" />
                  Remove Image
                </>
              )}
            </Button>
          )}
        </div>

        {/* Success Message */}
        {uploadSuccess && (
          <Alert>
            <CheckCircle className="h-4 w-4" />
            <AlertDescription>
              Profile image updated successfully!
            </AlertDescription>
          </Alert>
        )}

        {/* File Requirements */}
        <div className="text-xs text-gray-500 space-y-1">
          <div>• Image files only (JPG, PNG, GIF, WebP)</div>
          <div>• Maximum size: 5MB</div>
          <div>• Recommended: Square images work best</div>
        </div>
      </CardContent>
    </Card>
  );
}