import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import { Loader2, X, Upload, File } from "lucide-react";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

// Define the form schema
const treatmentFormSchema = z.object({
  content: z.string().min(1, "Treatment content is required"),
  attachments: z.array(z.string()).optional(),
});

type TreatmentFormValues = z.infer<typeof treatmentFormSchema>;

interface Treatment {
  id: number;
  content: string;
  shortlistId: number;
  attachments: string[] | null;
  feedback: string | null;
  submittedAt: Date;
  updatedAt: Date;
}

interface TreatmentSubmissionFormProps {
  shortlistId: number;
  existingTreatment: Treatment | null;
  onClose: () => void;
  onSubmit: () => void;
}

export default function TreatmentSubmissionForm({
  shortlistId,
  existingTreatment,
  onClose,
  onSubmit,
}: TreatmentSubmissionFormProps) {
  const [files, setFiles] = useState<File[]>([]);
  const { toast } = useToast();

  // Initialize the form with default values
  const form = useForm<TreatmentFormValues>({
    resolver: zodResolver(treatmentFormSchema),
    defaultValues: {
      content: existingTreatment?.content || "",
      attachments: existingTreatment?.attachments || [],
    },
  });

  // Mutation for submitting a treatment
  const { mutate, isPending } = useMutation({
    mutationFn: async (values: TreatmentFormValues) => {
      // If there's an existing treatment, update it
      if (existingTreatment) {
        const response = await apiRequest(
          "PATCH",
          `/api/treatments/${existingTreatment.id}`,
          {
            ...values,
            shortlistId,
          }
        );
        return await response.json();
      } else {
        // Otherwise create a new treatment
        const response = await apiRequest(
          "POST",
          `/api/treatments`,
          {
            ...values,
            shortlistId,
          }
        );
        return await response.json();
      }
    },
    onSuccess: () => {
      onSubmit();
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to submit treatment",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (values: TreatmentFormValues) => {
    // Handle file uploads here if needed
    // For now, we're just submitting the content
    mutate(values);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const newFiles = Array.from(e.target.files);
      setFiles((prev) => [...prev, ...newFiles]);
    }
  };

  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[625px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {existingTreatment ? "Edit Your Treatment" : "Submit Your Treatment"}
          </DialogTitle>
          <DialogDescription>
            Present your creative vision for this project. Be specific, engaging, and make your pitch stand out.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
            <FormField
              control={form.control}
              name="content"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Treatment</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Describe your creative approach, visual style, and how you would execute this project..."
                      className="min-h-[200px]"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="space-y-2">
              <FormLabel>Attachments (Optional)</FormLabel>
              <div className="border border-dashed border-input rounded-md p-4">
                <div className="flex flex-col items-center justify-center gap-2">
                  <Upload className="h-6 w-6 text-muted-foreground" />
                  <p className="text-sm text-muted-foreground">
                    Drag & drop files here or click to browse
                  </p>
                  <input
                    type="file"
                    multiple
                    id="file-upload"
                    className="hidden"
                    onChange={handleFileChange}
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => document.getElementById("file-upload")?.click()}
                  >
                    Select Files
                  </Button>
                </div>
              </div>

              {files.length > 0 && (
                <div className="mt-4 space-y-2">
                  <p className="text-sm font-medium">Selected files:</p>
                  <ul className="space-y-2">
                    {files.map((file, index) => (
                      <li
                        key={index}
                        className="flex items-center justify-between bg-muted p-2 rounded text-sm"
                      >
                        <div className="flex items-center gap-2">
                          <File className="h-4 w-4" />
                          <span>{file.name}</span>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setFiles((prev) => prev.filter((_, i) => i !== index));
                          }}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {existingTreatment?.attachments && existingTreatment.attachments.length > 0 && (
                <div className="mt-4 space-y-2">
                  <p className="text-sm font-medium">Previously uploaded:</p>
                  <ul className="space-y-2">
                    {existingTreatment.attachments.map((attachment, index) => (
                      <li
                        key={index}
                        className="flex items-center justify-between bg-muted p-2 rounded text-sm"
                      >
                        <div className="flex items-center gap-2">
                          <File className="h-4 w-4" />
                          <span>{attachment.split("/").pop()}</span>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Submitting...
                  </>
                ) : existingTreatment ? (
                  "Update Treatment"
                ) : (
                  "Submit Treatment"
                )}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}