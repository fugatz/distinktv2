import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Upload, User } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { apiRequest, queryClient } from '@/lib/queryClient';

interface ProfileImageUploadProps {
  currentImageUrl?: string;
  talentType: 'director' | 'photographer' | 'editor' | 'creator';
  talentId: number;
  talentName: string;
  onImageUpdated: (newImageUrl: string | null) => void;
}

export function ProfileImageUpload({
  currentImageUrl,
  talentType,
  talentId,
  talentName,
  onImageUpdated
}: ProfileImageUploadProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const { toast } = useToast();

  const handleFileUpload = async (file: File) => {
    if (!file) return;
    
    // Validate talentId is available
    if (!talentId || talentId <= 0) {
      console.error('❌ Invalid talent ID for upload:', talentId);
      toast({
        title: "Upload failed",
        description: "Profile not ready for image upload. Please wait a moment and try again.",
        variant: "destructive",
      });
      return;
    }

    console.log('🖼️ Profile image upload starting:', {
      fileName: file.name,
      fileSize: file.size,
      fileType: file.type,
      talentType,
      talentId
    });

    // Validate file type
    if (!file.type.startsWith('image/')) {
      console.error('❌ Invalid file type:', file.type);
      toast({
        title: "Invalid file type",
        description: "Please upload an image file (JPG, PNG, GIF, WebP)",
        variant: "destructive",
      });
      return;
    }

    // Validate file size (5MB limit)
    if (file.size > 5 * 1024 * 1024) {
      console.error('❌ File too large:', file.size);
      toast({
        title: "File too large",
        description: "Please upload an image smaller than 5MB",
        variant: "destructive",
      });
      return;
    }

    setIsUploading(true);

    try {
      const formData = new FormData();
      formData.append('photo', file);

      console.log('🚀 Sending request to:', `/api/${talentType}s/${talentId}/photo`);

      const response = await fetch(`/api/${talentType}s/${talentId}/photo`, {
        method: 'POST',
        body: formData,
        credentials: 'include',
      });

      console.log('📡 Response status:', response.status);
      console.log('📡 Response headers:', Object.fromEntries(response.headers.entries()));

      const responseData = await response.json();
      console.log('📦 Response data:', responseData);

      if (responseData.photoUrl) {
        console.log('✅ Upload successful, updating image URL:', responseData.photoUrl);
        // CRITICAL: Add cache-busting timestamp to force browser refresh
        const cacheBustedUrl = `${responseData.photoUrl}?v=${Date.now()}`;
        onImageUpdated(cacheBustedUrl);
        
        // CRITICAL: Invalidate auth query to update profile image immediately
        queryClient.invalidateQueries({ queryKey: ["/api/me"] });
        
        // CRITICAL: Invalidate talent profile cache to update sidebar immediately
        queryClient.invalidateQueries({ queryKey: [`/api/${talentType}/profile/current`] });
        
        toast({
          title: "Profile image updated",
          description: "Your profile image has been successfully uploaded.",
        });
      } else {
        console.error('❌ No photoUrl in response:', responseData);
        toast({
          title: "Upload failed",
          description: "Server did not return a valid image URL. Please try again.",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error('❌ Profile image upload error:', error);
      toast({
        title: "Upload failed",
        description: "There was an error uploading your profile image. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsUploading(false);
    }
  };



  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    const files = e.dataTransfer.files;
    if (files && files[0]) {
      handleFileUpload(files[0]);
    }
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files[0]) {
      handleFileUpload(files[0]);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <User className="h-5 w-5" />
          Profile Image
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Current Image Display */}
        <div className="flex items-center gap-4">
          <Avatar className="h-24 w-24">
            <AvatarImage src={currentImageUrl} alt={talentName} />
            <AvatarFallback className="text-lg">
              {talentName?.split(' ').map(n => n[0]).join('').toUpperCase() || '?'}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1">
            <p className="text-sm text-gray-600 mb-2">
              {currentImageUrl ? 'Current profile image' : 'No profile image set'}
            </p>
            <p className="text-xs text-gray-500">
              Upload a new image to replace the current one
            </p>
          </div>
        </div>

        {/* Upload Area */}
        <div
          className={`border-2 border-dashed rounded-lg p-6 text-center transition-colors ${
            dragActive
              ? 'border-blue-400 bg-blue-50'
              : 'border-gray-300 hover:border-gray-400'
          }`}
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
        >
          <Upload className="h-8 w-8 text-gray-400 mx-auto mb-4" />
          <p className="text-sm text-gray-600 mb-2">
            Drag and drop an image here, or click to browse
          </p>
          <p className="text-xs text-gray-400 mb-4">
            JPG, PNG, GIF, WebP • Max 5MB
          </p>
          <input
            type="file"
            accept="image/*"
            onChange={handleFileInput}
            className="hidden"
            id="profile-image-input"
            disabled={isUploading}
          />
          <Button
            variant="outline"
            size="sm"
            onClick={() => document.getElementById('profile-image-input')?.click()}
            disabled={isUploading}
          >
            {isUploading ? 'Uploading...' : 'Choose File'}
          </Button>
        </div>

        {/* Usage Notes */}
        <div className="text-xs text-gray-500 bg-gray-50 p-3 rounded">
          <p className="font-medium mb-1">Tips for a great profile image:</p>
          <ul className="space-y-1">
            <li>• Use a high-quality, professional headshot</li>
            <li>• Ensure good lighting and clear visibility of your face</li>
            <li>• Square aspect ratio works best (1:1)</li>
            <li>• Your image will appear on your public portfolio bio page</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
}