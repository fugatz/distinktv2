import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Upload, User, X, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';

interface AdminProfileImageUploadProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user: {
    id: number;
    name: string;
    email: string;
    role: string;
    profileImageUrl?: string | null;
  };
  onImageUpdated: (newImageUrl: string | null) => void;
}

export function AdminProfileImageUpload({
  open,
  onOpenChange,
  user,
  onImageUpdated
}: AdminProfileImageUploadProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(user.profileImageUrl || null);
  const { toast } = useToast();

  const handleFileUpload = async (file: File) => {
    if (!file) return;

    console.log('🖼️ Admin profile image upload starting:', {
      fileName: file.name,
      fileSize: file.size,
      fileType: file.type,
      userId: user.id,
      userRole: user.role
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
      // For admin uploads, we need to find the user's talent profile ID based on their role
      // First get the talent profile ID for this user
      let talentId: number | null = null;
      let talentType: string | null = null;

      if (user.role === 'director' || user.role === 'photographer' || user.role === 'editor' || user.role === 'creator') {
        // Get the talent profile ID for this user
        console.log('🔍 Looking up talent profile for user:', user.id, user.role);
        
        const profileResponse = await fetch(`/api/admin/users/${user.id}/${user.role}-profile`, {
          credentials: 'include',
        });

        if (profileResponse.ok) {
          const profileData = await profileResponse.json();
          talentId = profileData.id;
          talentType = user.role;
          console.log('✅ Found talent profile:', { talentId, talentType });
        } else {
          console.warn('⚠️ Could not find talent profile, trying direct user upload');
        }
      }

      let uploadUrl: string;
      let formData = new FormData();

      if (talentId && talentType) {
        // Use the working talent photo upload endpoint
        uploadUrl = `/api/${talentType}s/${talentId}/photo`;
        formData.append('photo', file);
        console.log('🚀 Using talent endpoint:', uploadUrl);
      } else {
        // Fallback to direct user profile image upload (we may need to create this endpoint)
        uploadUrl = `/api/admin/users/${user.id}/profile-image`;
        formData.append('photo', file);
        console.log('🚀 Using admin user endpoint:', uploadUrl);
      }

      const response = await fetch(uploadUrl, {
        method: 'POST',
        body: formData,
        credentials: 'include',
      });

      console.log('📡 Response status:', response.status);
      const responseData = await response.json();
      console.log('📦 Response data:', responseData);

      if (response.ok && responseData.photoUrl) {
        console.log('✅ Upload successful, updating image URL:', responseData.photoUrl);
        const cacheBustedUrl = `${responseData.photoUrl}?v=${Date.now()}`;
        setPreviewUrl(cacheBustedUrl);
        onImageUpdated(cacheBustedUrl);
        toast({
          title: "Profile image updated",
          description: `${user.name}'s profile image has been successfully updated.`,
        });
        onOpenChange(false);
      } else {
        console.error('❌ Upload failed:', responseData);
        toast({
          title: "Upload failed",
          description: responseData.message || "Failed to update profile image. Please try again.",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error('❌ Profile image upload error:', error);
      toast({
        title: "Upload failed",
        description: "There was an error uploading the profile image. Please try again.",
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

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileUpload(e.dataTransfer.files[0]);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleFileUpload(e.target.files[0]);
    }
  };

  const handleRemoveImage = async () => {
    setIsUploading(true);
    try {
      // Try to remove the image by sending null/empty
      const response = await fetch(`/api/admin/users/${user.id}/profile-image`, {
        method: 'DELETE',
        credentials: 'include',
      });

      if (response.ok) {
        setPreviewUrl(null);
        onImageUpdated(null);
        toast({
          title: "Profile image removed",
          description: `${user.name}'s profile image has been removed.`,
        });
      } else {
        toast({
          title: "Remove failed",
          description: "Could not remove profile image. Please try again.",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error('❌ Remove image error:', error);
      toast({
        title: "Remove failed",
        description: "There was an error removing the profile image.",
        variant: "destructive",
      });
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Update Profile Photo</DialogTitle>
          <DialogDescription>
            Add or update the profile photo for {user.name}.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Current Image Preview */}
          <div className="flex justify-center">
            <div className="flex flex-col items-center gap-3">
              <Avatar className="w-24 h-24">
                <AvatarImage src={previewUrl || ""} />
                <AvatarFallback className="text-2xl">
                  {user.name.substring(0, 2).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="text-center">
                <div className="font-medium">{user.name}</div>
                <div className="text-sm text-muted-foreground capitalize">{user.role}</div>
              </div>
            </div>
          </div>

          {/* Upload Area */}
          <Card 
            className={`border-2 border-dashed transition-colors cursor-pointer ${
              dragActive ? 'border-primary bg-primary/5' : 'border-muted-foreground/25'
            }`}
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
          >
            <CardContent className="flex flex-col items-center justify-center py-8 text-center">
              {isUploading ? (
                <div className="flex flex-col items-center gap-2">
                  <Loader2 className="h-8 w-8 animate-spin text-primary" />
                  <p className="text-sm font-medium">Uploading...</p>
                </div>
              ) : (
                <>
                  <Upload className="h-8 w-8 text-muted-foreground mb-2" />
                  <p className="text-sm font-medium mb-1">Drag & drop an image here</p>
                  <p className="text-xs text-muted-foreground mb-4">or click to browse</p>
                  
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileSelect}
                    className="hidden"
                    id="file-upload"
                    disabled={isUploading}
                  />
                  <label htmlFor="file-upload">
                    <Button
                      variant="outline"
                      size="sm"
                      className="cursor-pointer"
                      asChild
                    >
                      <span>Choose File</span>
                    </Button>
                  </label>
                </>
              )}
            </CardContent>
          </Card>

          {/* Guidelines */}
          <div className="text-xs text-muted-foreground space-y-1">
            <p className="font-medium">Image Guidelines:</p>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>Maximum file size: 5MB</li>
              <li>Supported formats: JPG, PNG, GIF, WebP</li>
              <li>Square aspect ratio recommended</li>
              <li>Clear, professional headshot works best</li>
            </ul>
          </div>
        </div>

        <DialogFooter className="flex justify-between">
          <div>
            {previewUrl && (
              <Button
                variant="outline"
                size="sm"
                onClick={handleRemoveImage}
                disabled={isUploading}
              >
                <X className="h-4 w-4 mr-1" />
                Remove Image
              </Button>
            )}
          </div>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isUploading}
          >
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}