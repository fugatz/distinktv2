import { useState, useRef } from "react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Loader2, Image as ImageIcon, Upload } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

// Photo form schema
const photoFormSchema = z.object({
  photoUrl: z
    .string()
    .url({message: "Please enter a valid URL"})
    .or(z.string().length(0, {message: "Clear the field to remove the photo"}))
});

type PhotoFormValues = z.infer<typeof photoFormSchema>;

interface DirectorPhotoDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  directorId: number | null;
  directorName: string;
  currentPhotoUrl?: string | null;
}

export default function DirectorPhotoDialog({
  open,
  onOpenChange,
  directorId,
  directorName,
  currentPhotoUrl,
}: DirectorPhotoDialogProps) {
  const { toast } = useToast();
  const [photoPreview, setPhotoPreview] = useState<string | null>(currentPhotoUrl || null);
  const [activeTab, setActiveTab] = useState<string>("url");
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Form setup
  const form = useForm<PhotoFormValues>({
    resolver: zodResolver(photoFormSchema),
    defaultValues: {
      photoUrl: currentPhotoUrl || "",
    },
  });

  // Update photo preview when URL changes
  const watchPhotoUrl = form.watch("photoUrl");
  const handlePreviewChange = () => {
    if (watchPhotoUrl && watchPhotoUrl.trim() !== "") {
      setPhotoPreview(watchPhotoUrl);
    } else {
      setPhotoPreview(null);
    }
  };

  // Reset form when dialog closes
  const resetForm = () => {
    form.reset({
      photoUrl: currentPhotoUrl || "",
    });
    setPhotoPreview(currentPhotoUrl || null);
    setActiveTab("url");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  // Handle file selection
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    // Create a preview for the selected file
    const reader = new FileReader();
    reader.onloadend = () => {
      setPhotoPreview(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  // Upload photo mutation
  const uploadPhoto = useMutation({
    mutationFn: async (file: File) => {
      if (!directorId) throw new Error("Director ID is required");
      
      const formData = new FormData();
      formData.append('photo', file);
      
      const response = await fetch(`/api/directors/${directorId}/photo/upload`, {
        method: 'POST',
        body: formData,
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to upload photo");
      }
      
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/users'] });
      queryClient.invalidateQueries({ queryKey: ['/api/directors'] });
      toast({
        title: "Success",
        description: "Director photo uploaded successfully",
      });
      onOpenChange(false);
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to upload photo",
        variant: "destructive",
      });
    },
    onSettled: () => {
      setIsUploading(false);
    }
  });

  // Update photo URL mutation
  const updatePhoto = useMutation({
    mutationFn: async (data: PhotoFormValues) => {
      if (!directorId) throw new Error("Director ID is required");
      
      return apiRequest(
        'PATCH',
        `/api/directors/${directorId}/photo`,
        { photoUrl: data.photoUrl }
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/users'] });
      queryClient.invalidateQueries({ queryKey: ['/api/directors'] });
      toast({
        title: "Success",
        description: "Director photo updated successfully",
      });
      onOpenChange(false);
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update photo",
        variant: "destructive",
      });
    }
  });

  // Handle form submission
  const onSubmit = (data: PhotoFormValues) => {
    updatePhoto.mutate(data);
  };
  
  // Handle file upload
  const handleUpload = () => {
    const file = fileInputRef.current?.files?.[0];
    if (!file) {
      toast({
        title: "Error",
        description: "Please select a file to upload",
        variant: "destructive",
      });
      return;
    }
    
    setIsUploading(true);
    uploadPhoto.mutate(file);
  };

  return (
    <Dialog open={open} onOpenChange={(isOpen) => {
      if (!isOpen) resetForm();
      onOpenChange(isOpen);
    }}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Update Director Photo</DialogTitle>
          <DialogDescription>
            Add or update the profile photo for {directorName}.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col md:flex-row gap-6 items-center mb-4">
          <div className="flex-shrink-0">
            <Avatar className="h-24 w-24">
              <AvatarImage src={photoPreview || ""} />
              <AvatarFallback className="text-lg">
                {directorName.substring(0, 2).toUpperCase()}
              </AvatarFallback>
            </Avatar>
          </div>
          
          <div className="flex-1">
            <h3 className="text-lg font-medium">{directorName}</h3>
            <p className="text-sm text-muted-foreground">
              Select how you want to update the photo
            </p>
          </div>
        </div>
        
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="url">URL Link</TabsTrigger>
            <TabsTrigger value="upload">File Upload</TabsTrigger>
          </TabsList>
          
          <TabsContent value="url" className="mt-4">
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <FormField
                  control={form.control}
                  name="photoUrl"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Photo URL</FormLabel>
                      <FormControl>
                        <div className="flex gap-2">
                          <Input 
                            placeholder="https://example.com/photo.jpg" 
                            {...field} 
                          />
                          <Button 
                            type="button" 
                            variant="outline" 
                            onClick={handlePreviewChange}
                          >
                            <ImageIcon className="h-4 w-4 mr-2" />
                            Preview
                          </Button>
                        </div>
                      </FormControl>
                      <FormDescription>
                        Enter a URL to a publicly accessible image file.
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <DialogFooter>
                  <Button 
                    type="button" 
                    variant="outline" 
                    onClick={() => onOpenChange(false)}
                  >
                    Cancel
                  </Button>
                  <Button 
                    type="submit" 
                    disabled={updatePhoto.isPending}
                  >
                    {updatePhoto.isPending ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Updating...
                      </>
                    ) : "Update Photo"}
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          </TabsContent>
          
          <TabsContent value="upload" className="mt-4">
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium mb-1" htmlFor="photo-upload">
                  Upload Photo
                </label>
                <div className="flex gap-2">
                  <Input
                    id="photo-upload"
                    type="file"
                    accept="image/*"
                    onChange={handleFileChange}
                    ref={fileInputRef}
                  />
                </div>
                <p className="text-sm text-muted-foreground mt-1">
                  Upload a JPG, PNG or GIF image (max 5MB).
                </p>
              </div>
              
              <DialogFooter>
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => onOpenChange(false)}
                >
                  Cancel
                </Button>
                <Button 
                  type="button"
                  onClick={handleUpload}
                  disabled={isUploading || uploadPhoto.isPending}
                >
                  {isUploading || uploadPhoto.isPending ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Uploading...
                    </>
                  ) : (
                    <>
                      <Upload className="mr-2 h-4 w-4" />
                      Upload Photo
                    </>
                  )}
                </Button>
              </DialogFooter>
            </div>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}