import { useState, useEffect } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Company } from "@shared/schema";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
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
import { customUrlValidation } from "@/lib/validation-utils";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useCompany } from "@/hooks/use-company";
import { IndustrySelector } from "@/components/selectors/industry-selector";
import { ClientTypeSelector } from "@/components/selectors/client-type-selector";

interface EditCompanyModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  company: Company | null;
  onSuccess?: () => void;
}

const formSchema = z.object({
  id: z.number(),
  name: z
    .string()
    .min(2, { message: "Company name must be at least 2 characters" })
    .max(100, { message: "Company name must be less than 100 characters" }),
  clientType: z.string().min(1, { message: "Please select your client type" }),
  industry: z.string().min(1, { message: "Please select an industry" }),
  website: customUrlValidation("Please enter a valid website domain"),
  companySize: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

const companySizeOptions = [
  "1-10 employees",
  "11-50 employees",
  "51-200 employees",
  "201-500 employees",
  "501-1000 employees",
  "1000+ employees",
];

export function EditCompanyModal({ 
  open, 
  onOpenChange,
  company,
  onSuccess
}: EditCompanyModalProps) {
  const { toast } = useToast();
  const { updateCompanyMutation } = useCompany();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      id: company?.id || 0,
      name: company?.name || "",
      clientType: company?.clientType || "",
      industry: company?.industry || "",
      website: company?.website || "",
      companySize: company?.companySize || "",
    },
  });

  // Update form values when company changes
  useEffect(() => {
    if (company) {
      form.reset({
        id: company.id,
        name: company.name,
        clientType: company.clientType || "",
        industry: company.industry || "",
        website: company.website || "",
        companySize: company.companySize || "",
      });
    }
  }, [company, form]);

  const onSubmit = async (data: FormValues) => {
    if (!company) return;
    
    setIsSubmitting(true);
    try {
      await updateCompanyMutation.mutateAsync(data);
      
      toast({
        title: "Company updated",
        description: `${data.name} has been updated successfully`,
      });
      
      onOpenChange(false);
      if (onSuccess) onSuccess();
    } catch (error) {
      toast({
        title: "Failed to update company",
        description: error instanceof Error ? error.message : "Please try again later",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[525px]">
        <DialogHeader>
          <DialogTitle>Edit Company</DialogTitle>
          <DialogDescription>
            Update your company details below.
          </DialogDescription>
        </DialogHeader>

        {company && (
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Company Name</FormLabel>
                    <FormControl>
                      <Input placeholder="Enter company name" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="clientType"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Client Type</FormLabel>
                    <FormControl>
                      <ClientTypeSelector
                        value={field.value}
                        onValueChange={field.onChange}
                        placeholder="Select client type"
                      />
                    </FormControl>
                    <FormDescription>
                      Select the type of client your company is
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="industry"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Industry</FormLabel>
                    <FormControl>
                      <IndustrySelector
                        value={field.value}
                        onValueChange={field.onChange}
                        placeholder="Select industry"
                      />
                    </FormControl>
                    <FormDescription>
                      Select the primary industry your company operates in
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="website"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Website</FormLabel>
                    <FormControl>
                      <Input placeholder="www.example.com" {...field} />
                    </FormControl>
                    <FormDescription>
                      Your company's website URL (optional)
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="companySize"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Company Size</FormLabel>
                    <FormControl>
                      <select
                        className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                        {...field}
                      >
                        <option value="">Select company size</option>
                        {companySizeOptions.map((size) => (
                          <option key={size} value={size}>
                            {size}
                          </option>
                        ))}
                      </select>
                    </FormControl>
                    <FormDescription>
                      How many employees work at your company (optional)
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
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? "Saving..." : "Save Changes"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        )}
      </DialogContent>
    </Dialog>
  );
}