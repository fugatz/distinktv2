import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";
import { useMutation } from "@tanstack/react-query";
import { X, Loader2, Upload, Check } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";

// Define the form schema with zod
const treatmentFormSchema = z.object({
  content: z.string().min(100, {
    message: "Treatment content must be at least 100 characters",
  }),
  attachments: z.array(z.string()).optional(),
});

type TreatmentFormValues = z.infer<typeof treatmentFormSchema>;

// Define the props for the component
interface TreatmentSubmissionFormProps {
  shortlistId: number;
  existingTreatment: any | null; // Use the actual Treatment type when available
  onClose: () => void;
  onSubmit: () => void;
}

export default function TreatmentSubmissionForm({
  shortlistId,
  existingTreatment,
  onClose,
  onSubmit,
}: TreatmentSubmissionFormProps) {
  const { toast } = useToast();
  const [files, setFiles] = useState<File[]>([]);
  const [uploadStatus, setUploadStatus] = useState<Record<string, boolean>>({});
  
  // Initialize form with existing treatment data if available
  const form = useForm<TreatmentFormValues>({
    resolver: zodResolver(treatmentFormSchema),
    defaultValues: {
      content: existingTreatment?.content || "",
      attachments: existingTreatment?.attachments || [],
    },
  });

  // Handle file selection
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const newFiles = Array.from(e.target.files);
      setFiles(prev => [...prev, ...newFiles]);
    }
  };
  
  // Handle file upload
  const uploadFile = async (file: File): Promise<string> => {
    const formData = new FormData();
    formData.append('file', file);
    
    try {
      setUploadStatus(prev => ({ ...prev, [file.name]: false }));
      const response = await apiRequest('POST', '/api/upload', formData, true);
      const data = await response.json();
      setUploadStatus(prev => ({ ...prev, [file.name]: true }));
      return data.url;
    } catch (error) {
      toast({
        title: "Upload Failed",
        description: `Failed to upload ${file.name}. Please try again.`,
        variant: "destructive",
      });
      setUploadStatus(prev => ({ ...prev, [file.name]: false }));
      throw error;
    }
  };
  
  // Submit mutation
  const submitMutation = useMutation({
    mutationFn: async (data: TreatmentFormValues) => {
      // Upload any new files first
      let allAttachments = [...(data.attachments || [])];
      
      if (files.length > 0) {
        const uploadPromises = files.map(uploadFile);
        const uploadedUrls = await Promise.all(uploadPromises);
        allAttachments = [...allAttachments, ...uploadedUrls];
      }
      
      // Prepare the treatment data
      const treatmentData = {
        content: data.content,
        shortlistId,
        attachments: allAttachments,
        status: "submitted",
      };
      
      // Send to the API
      if (existingTreatment) {
        const response = await apiRequest('PATCH', `/api/treatments/${existingTreatment.id}`, treatmentData);
        return response.json();
      } else {
        const response = await apiRequest('POST', '/api/treatments', treatmentData);
        return response.json();
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/director/projects'] });
      toast({
        title: "Success",
        description: existingTreatment 
          ? "Your treatment has been updated successfully." 
          : "Your treatment has been submitted successfully.",
      });
      onSubmit();
    },
    onError: (error: any) => {
      toast({
        title: "Submission Failed",
        description: error.message || "There was an error submitting your treatment. Please try again.",
        variant: "destructive",
      });
    },
  });
  
  // Handle form submission
  const onFormSubmit = async (data: TreatmentFormValues) => {
    await submitMutation.mutateAsync(data);
  };
  
  // Remove a file from the list
  const removeFile = (index: number) => {
    setFiles(prev => prev.filter((_, i) => i !== index));
  };
  
  // Remove an existing attachment
  const removeAttachment = (index: number) => {
    const currentAttachments = form.getValues("attachments") || [];
    const newAttachments = currentAttachments.filter((_, i) => i !== index);
    form.setValue("attachments", newAttachments, { shouldValidate: true });
  };
  
  // Extract filename from URL
  const getFilenameFromUrl = (url: string) => {
    const parts = url.split('/');
    return parts[parts.length - 1];
  };
  
  return (
    <Dialog open={true} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {existingTreatment ? "Edit Treatment" : "Submit Treatment"}
          </DialogTitle>
          <DialogDescription>
            Provide your creative approach for this project. Be detailed and specific about how you would execute the client's vision.
          </DialogDescription>
        </DialogHeader>
        
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onFormSubmit)} className="space-y-6">
            <FormField
              control={form.control}
              name="content"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Treatment Content</FormLabel>
                  <FormControl>
                    <Textarea 
                      placeholder="Describe your creative vision, approach, and execution plan..." 
                      className="min-h-[200px]"
                      {...field} 
                    />
                  </FormControl>
                  <FormDescription>
                    Include your creative vision, technical approach, and how you plan to execute the project.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <div>
              <FormLabel>Attachments</FormLabel>
              <div className="mt-2">
                <div className="flex items-center justify-center w-full">
                  <label
                    htmlFor="file-upload"
                    className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed rounded-lg cursor-pointer bg-muted/50 hover:bg-muted transition-colors"
                  >
                    <div className="flex flex-col items-center justify-center pt-5 pb-6">
                      <Upload className="w-8 h-8 text-muted-foreground mb-2" />
                      <p className="mb-2 text-sm text-muted-foreground">
                        <span className="font-semibold">Click to upload</span> or drag and drop
                      </p>
                      <p className="text-xs text-muted-foreground">
                        PDF, images, or video (max 50MB)
                      </p>
                    </div>
                    <Input
                      id="file-upload"
                      type="file"
                      multiple
                      className="hidden"
                      onChange={handleFileChange}
                    />
                  </label>
                </div>
              </div>
              
              {/* Existing attachments */}
              {form.getValues("attachments")?.length > 0 && (
                <div className="mt-4">
                  <h4 className="text-sm font-medium mb-2">Existing Attachments</h4>
                  <ul className="space-y-2">
                    {form.getValues("attachments")?.map((attachment, index) => (
                      <li
                        key={`existing-${index}`}
                        className="flex items-center justify-between bg-muted p-2 rounded-md text-sm"
                      >
                        <span className="truncate max-w-[85%]">
                          {getFilenameFromUrl(attachment)}
                        </span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => removeAttachment(index)}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              
              {/* New files to upload */}
              {files.length > 0 && (
                <div className="mt-4">
                  <h4 className="text-sm font-medium mb-2">Files to Upload</h4>
                  <ul className="space-y-2">
                    {files.map((file, index) => (
                      <li
                        key={`file-${index}`}
                        className="flex items-center justify-between bg-muted p-2 rounded-md text-sm"
                      >
                        <div className="flex items-center space-x-2 truncate max-w-[85%]">
                          {uploadStatus[file.name] === true ? (
                            <Check className="h-4 w-4 text-green-500" />
                          ) : uploadStatus[file.name] === false ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : null}
                          <span className="truncate">{file.name}</span>
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => removeFile(index)}
                          disabled={uploadStatus[file.name] === false}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
            
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={onClose}
                disabled={submitMutation.isPending}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={submitMutation.isPending}>
                {submitMutation.isPending && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                {existingTreatment ? "Update Treatment" : "Submit Treatment"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}