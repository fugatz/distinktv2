import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";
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
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Image, Upload } from "lucide-react";

// Define the form schema
const photoFormSchema = z.object({
  photoUrl: z.string().url("Please enter a valid URL").or(z.string().length(0))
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
  currentPhotoUrl
}: DirectorPhotoDialogProps) {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState<string>("url");

  // Form setup
  const form = useForm<PhotoFormValues>({
    resolver: zodResolver(photoFormSchema),
    defaultValues: {
      photoUrl: currentPhotoUrl || "",
    },
  });

  // Update photo mutation
  const updatePhoto = useMutation({
    mutationFn: async (data: PhotoFormValues) => {
      if (!directorId) throw new Error("Director ID is required");
      
      return apiRequest(
        'PATCH',
        `/api/directors/${directorId}`,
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

  // Get initials for avatar fallback
  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Update Director Photo</DialogTitle>
          <DialogDescription>
            Add or update the photo for {directorName}
          </DialogDescription>
        </DialogHeader>

        <div className="flex justify-center py-4">
          <Avatar className="h-24 w-24">
            <AvatarImage src={form.watch("photoUrl") || currentPhotoUrl || ""} />
            <AvatarFallback>{getInitials(directorName)}</AvatarFallback>
          </Avatar>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="url">
              <Image className="h-4 w-4 mr-2" />
              URL
            </TabsTrigger>
            <TabsTrigger value="upload" disabled>
              <Upload className="h-4 w-4 mr-2" />
              Upload
            </TabsTrigger>
          </TabsList>
          
          <TabsContent value="url" className="space-y-4 py-4">
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="photoUrl"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Photo URL</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="https://example.com/photo.jpg"
                          {...field}
                        />
                      </FormControl>
                      <FormDescription>
                        Enter a URL to an image that will be displayed as the director's photo.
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
                    {updatePhoto.isPending ? "Saving..." : "Save Photo"}
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          </TabsContent>
          
          <TabsContent value="upload" className="space-y-4 py-4">
            <div className="text-center text-muted-foreground">
              <p>Direct file uploads will be available in a future update.</p>
              <p>Please use the URL option for now.</p>
            </div>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}