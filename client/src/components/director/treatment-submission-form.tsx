import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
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
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, Upload, X, FileText, Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { insertTreatmentSchema, type InsertTreatment, type Shortlist, type Project } from "@shared/schema";

// Create a custom treatment form schema
const treatmentFormSchema = insertTreatmentSchema.extend({
  files: z.instanceof(FileList).optional(),
}).omit({ createdAt: true });

type TreatmentFormValues = z.infer<typeof treatmentFormSchema>;

interface TreatmentSubmissionFormProps {
  shortlistId: number;
  project: Project;
  shortlist: Shortlist;
  onSuccess?: () => void;
}

export default function TreatmentSubmissionForm({ 
  shortlistId,
  project,
  shortlist,
  onSuccess
}: TreatmentSubmissionFormProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isUploading, setIsUploading] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState<{name: string, url: string}[]>([]);

  // Define form with validation
  const form = useForm<TreatmentFormValues>({
    resolver: zodResolver(treatmentFormSchema),
    defaultValues: {
      content: "",
      shortlistId: shortlistId,
      status: "submitted"
    },
  });

  // Handle file upload
  const handleFileUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    
    setIsUploading(true);
    
    try {
      const uploadedFileUrls: {name: string, url: string}[] = [];
      
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const formData = new FormData();
        formData.append("file", file);
        
        const response = await fetch("/api/upload", {
          method: "POST",
          body: formData,
          credentials: "include"
        });
        
        if (!response.ok) {
          throw new Error(`Failed to upload file: ${file.name}`);
        }
        
        const data = await response.json();
        uploadedFileUrls.push({
          name: file.name,
          url: data.url
        });
      }
      
      setUploadedFiles(prev => [...prev, ...uploadedFileUrls]);
      
      toast({
        title: "Files uploaded successfully",
        description: `Uploaded ${files.length} file(s)`,
      });
    } catch (error) {
      console.error("Error uploading files:", error);
      toast({
        title: "Upload failed",
        description: error instanceof Error ? error.message : "Unknown error occurred",
        variant: "destructive",
      });
    } finally {
      setIsUploading(false);
    }
  };

  // Remove file from the list
  const removeFile = (index: number) => {
    setUploadedFiles(prev => prev.filter((_, i) => i !== index));
  };

  // Submit treatment to API
  const submitMutation = useMutation({
    mutationFn: async (data: TreatmentFormValues) => {
      // Prepare treatment data to submit
      const treatmentData: Partial<InsertTreatment> = {
        content: data.content,
        shortlistId: data.shortlistId,
        status: data.status,
        attachments: uploadedFiles.map(file => file.url),
        directorId: shortlist.directorId,
        createdAt: new Date()
      };
      
      const response = await apiRequest("POST", "/api/treatments", treatmentData);
      return await response.json();
    },
    onSuccess: () => {
      toast({
        title: "Treatment submitted",
        description: "Your treatment has been submitted successfully",
      });
      
      // Clear the form
      form.reset({
        content: "",
        shortlistId: shortlistId,
        status: "submitted",
      });
      setUploadedFiles([]);
      
      // Invalidate the treatments query to refetch the data
      queryClient.invalidateQueries({ queryKey: [`/api/shortlist/${shortlistId}/treatments`] });
      
      // Call onSuccess callback if provided
      if (onSuccess) {
        onSuccess();
      }
    },
    onError: (error: Error) => {
      toast({
        title: "Submission failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Form submission handler
  const onSubmit = (values: TreatmentFormValues) => {
    submitMutation.mutate(values);
  };

  return (
    <Card className="w-full shadow-md">
      <CardHeader>
        <CardTitle>Submit Treatment</CardTitle>
        <CardDescription>
          Provide your treatment for project "{project.title}"
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <FormField
              control={form.control}
              name="content"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Treatment Content</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Provide your treatment content here..."
                      className="min-h-[300px]"
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>
                    Describe your vision, approach, and execution plan for this project.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <div className="space-y-4">
              <FormLabel>Attachments</FormLabel>
              <div className="grid gap-4">
                {/* File list */}
                {uploadedFiles.length > 0 && (
                  <div className="border rounded-md p-4 space-y-2">
                    <p className="text-sm font-medium mb-2">Uploaded Files:</p>
                    {uploadedFiles.map((file, index) => (
                      <div key={index} className="flex items-center justify-between bg-muted/50 p-2 rounded">
                        <div className="flex items-center gap-2">
                          <FileText className="h-4 w-4 text-muted-foreground" />
                          <span className="text-sm truncate max-w-[250px]">{file.name}</span>
                        </div>
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          onClick={() => removeFile(index)} 
                          className="h-8 w-8"
                        >
                          <X className="h-4 w-4" />
                          <span className="sr-only">Remove file</span>
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
                
                {/* Upload button */}
                <div className="flex items-center gap-4">
                  <div className="relative">
                    <Input
                      id="fileUpload"
                      type="file"
                      multiple
                      className="absolute inset-0 opacity-0 cursor-pointer"
                      onChange={(e) => handleFileUpload(e.target.files)}
                      disabled={isUploading}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      className={cn("gap-2", isUploading && "opacity-70 cursor-not-allowed")}
                      disabled={isUploading}
                    >
                      {isUploading ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Uploading...
                        </>
                      ) : (
                        <>
                          <Upload className="h-4 w-4" />
                          Upload Files
                        </>
                      )}
                    </Button>
                  </div>
                  <FormDescription>
                    Attach any supporting documents, mockups, or reference materials.
                  </FormDescription>
                </div>
              </div>
            </div>
            
            <FormField
              control={form.control}
              name="shortlistId"
              render={({ field }) => (
                <FormItem className="hidden">
                  <FormControl>
                    <Input type="hidden" {...field} value={shortlistId} />
                  </FormControl>
                </FormItem>
              )}
            />
            
            <FormField
              control={form.control}
              name="status"
              render={({ field }) => (
                <FormItem className="hidden">
                  <FormControl>
                    <Input type="hidden" {...field} value="submitted" />
                  </FormControl>
                </FormItem>
              )}
            />
          </form>
        </Form>
      </CardContent>
      <CardFooter className="flex justify-between">
        <div className="text-sm text-muted-foreground">
          Submission deadline: {shortlist.treatmentDeadline ? new Date(shortlist.treatmentDeadline).toLocaleDateString() : "Not specified"}
        </div>
        <Button 
          onClick={form.handleSubmit(onSubmit)} 
          disabled={submitMutation.isPending || isUploading}
          className="gap-2"
        >
          {submitMutation.isPending ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Submitting...
            </>
          ) : (
            <>
              <Check className="h-4 w-4" />
              Submit Treatment
            </>
          )}
        </Button>
      </CardFooter>
    </Card>
  );
}