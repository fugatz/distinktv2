import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { QuestionnaireUserRole, EXPERIENCE_LEVELS, FormSectionProps } from "@/types/questionnaire";
import { useToast } from "@/hooks/use-toast";
import { useFormState } from "../form-state-context";
import PhoneInput from 'react-phone-number-input';
import 'react-phone-number-input/style.css';

const basicInfoSchema = z.object({
  fullName: z.string().min(1, "Full name is required"),
  email: z.string().email("Valid email is required"),
  phone: z.string().optional(),
  city: z.string().min(1, "City is required"),
  country: z.string().min(1, "Country is required"),
  yearsExperience: z.string().min(1, "Experience level is required"),
  eligibleUS: z.enum(["yes", "no"]).optional(),
  eligibilityDetails: z.string().optional(),
  currentlyRepresented: z.enum(["yes", "no"]).optional(),
  representationDetails: z.string().optional(),
  unionAffiliations: z.string().optional(),
});

type BasicInfoFormData = z.infer<typeof basicInfoSchema>;

export default function BasicInfoForm({ role, userId, directorId, editorId, photographerId, creatorId, initialData, onComplete }: FormSectionProps) {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { getFormData, updateFormData } = useFormState();

  // Get current form state, prioritizing context data over initial data
  const contextData = getFormData('basicInfo');
  const mergedData = { ...initialData, ...contextData };
  


  const form = useForm<BasicInfoFormData>({
    resolver: zodResolver(basicInfoSchema),
    defaultValues: {
      fullName: mergedData?.fullName || "",
      email: mergedData?.email || "",
      phone: mergedData?.phone || "",
      city: mergedData?.city || "",
      country: mergedData?.country || "",
      yearsExperience: mergedData?.yearsExperience || "",
      eligibleUS: mergedData?.eligibleUS || undefined,
      eligibilityDetails: mergedData?.eligibilityDetails || "",
      currentlyRepresented: mergedData?.currentlyRepresented || undefined,
      representationDetails: mergedData?.representationDetails || "",
      unionAffiliations: mergedData?.unionAffiliations || "",
    },
  });

  // Reset form when initialData changes (for tab navigation repopulation)
  useEffect(() => {
    const mergedData = { ...initialData, ...getFormData('basicInfo') };
    form.reset({
      fullName: mergedData?.fullName || "",
      email: mergedData?.email || "",
      phone: mergedData?.phone || "",
      city: mergedData?.city || "",
      country: mergedData?.country || "",
      yearsExperience: mergedData?.yearsExperience || "",
      eligibleUS: mergedData?.eligibleUS || undefined,
      eligibilityDetails: mergedData?.eligibilityDetails || "",
      currentlyRepresented: mergedData?.currentlyRepresented || undefined,
      representationDetails: mergedData?.representationDetails || "",
      unionAffiliations: mergedData?.unionAffiliations || "",
    });
  }, [initialData, getFormData, form]);

  // Watch form values and update context state in real-time
  useEffect(() => {
    const subscription = form.watch((value) => {
      updateFormData('basicInfo', value);
    });
    return () => subscription.unsubscribe();
  }, [form, updateFormData]);

  const saveMutation = useMutation({
    mutationFn: async (data: BasicInfoFormData) => {
      let endpoint;
      
      // Use role-specific endpoints with fallback to current user endpoints
      if (role === QuestionnaireUserRole.DIRECTOR) {
        endpoint = directorId 
          ? `/api/directors/${directorId}/questionnaire/basic-info`
          : `/api/directors/questionnaire/basic-info`;
      } else if (role === QuestionnaireUserRole.EDITOR) {
        endpoint = editorId 
          ? `/api/editors/${editorId}/questionnaire/basic-info`
          : `/api/editors/questionnaire/basic-info`;
      } else if (role === QuestionnaireUserRole.PHOTOGRAPHER) {
        endpoint = photographerId 
          ? `/api/photographers/${photographerId}/questionnaire/basic-info`
          : `/api/photographers/questionnaire/basic-info`;
      } else if (role === QuestionnaireUserRole.CREATOR) {
        endpoint = creatorId 
          ? `/api/creators/${creatorId}/questionnaire/basic-info`
          : `/api/creators/questionnaire/basic-info`;
      } else {
        endpoint = `/api/users/${userId}/questionnaire/basic-info`;
      }
        
      // apiRequest already handles the response parsing and error throwing
      const result = await apiRequest("POST", endpoint, { ...data, role });
      return result;
    },
    onSuccess: () => {
      // Invalidate questionnaire cache to trigger refetch
      queryClient.invalidateQueries({
        queryKey: [`/api/questionnaire`, userId, role]
      });
      
      toast({
        title: "Basic info saved",
        description: "Your basic information has been updated",
      });
      onComplete();
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to save basic info",
        variant: "destructive",
      });
    },
  });

  const onSubmit = async (data: BasicInfoFormData) => {
    setIsSubmitting(true);
    try {
      await saveMutation.mutateAsync(data);
    } finally {
      setIsSubmitting(false);
    }
  };

  const getRoleSpecificFields = () => {
    switch (role) {
      case QuestionnaireUserRole.CREATOR:
        return (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="eligibleUS"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Eligible to work in the US?</FormLabel>
                    <FormControl>
                      <RadioGroup
                        onValueChange={field.onChange}
                        value={field.value}
                        className="flex space-x-4"
                      >
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="yes" id="us-yes" />
                          <label htmlFor="us-yes">Yes</label>
                        </div>
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="no" id="us-no" />
                          <label htmlFor="us-no">No</label>
                        </div>
                      </RadioGroup>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="currentlyRepresented"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Currently represented by an agency/manager?</FormLabel>
                    <FormControl>
                      <RadioGroup
                        onValueChange={field.onChange}
                        value={field.value}
                        className="flex space-x-4"
                      >
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="yes" id="rep-yes" />
                          <label htmlFor="rep-yes">Yes</label>
                        </div>
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="no" id="rep-no" />
                          <label htmlFor="rep-no">No</label>
                        </div>
                      </RadioGroup>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {form.watch("eligibleUS") === "no" && (
              <FormField
                control={form.control}
                name="eligibilityDetails"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Work eligibility details</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Please provide details about your work authorization status..."
                        {...field}
                      />
                    </FormControl>
                    <FormDescription>
                      Please explain your current work authorization status
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            {form.watch("currentlyRepresented") === "yes" && (
              <FormField
                control={form.control}
                name="representationDetails"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Representation details</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Please provide details about your current representation..."
                        {...field}
                      />
                    </FormControl>
                    <FormDescription>
                      Agency name, manager details, etc.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            <FormField
              control={form.control}
              name="unionAffiliations"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Union affiliations (optional)</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="SAG-AFTRA, DGA, etc."
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>
                    List any professional union memberships
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          </>
        );

      case QuestionnaireUserRole.DIRECTOR:
      case QuestionnaireUserRole.EDITOR:
      case QuestionnaireUserRole.PHOTOGRAPHER:
        return (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="eligibleUS"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Eligible to work in the US?</FormLabel>
                    <FormControl>
                      <RadioGroup
                        onValueChange={field.onChange}
                        value={field.value}
                        className="flex space-x-4"
                      >
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="yes" id="us-yes" />
                          <label htmlFor="us-yes">Yes</label>
                        </div>
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="no" id="us-no" />
                          <label htmlFor="us-no">No</label>
                        </div>
                      </RadioGroup>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="currentlyRepresented"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Currently represented?</FormLabel>
                    <FormControl>
                      <RadioGroup
                        onValueChange={field.onChange}
                        value={field.value}
                        className="flex space-x-4"
                      >
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="yes" id="rep-yes" />
                          <label htmlFor="rep-yes">Yes</label>
                        </div>
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="no" id="rep-no" />
                          <label htmlFor="rep-no">No</label>
                        </div>
                      </RadioGroup>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {form.watch("currentlyRepresented") === "yes" && (
              <FormField
                control={form.control}
                name="representationDetails"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Representation details</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Agency name, rep details, etc."
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            <FormField
              control={form.control}
              name="unionAffiliations"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Union affiliations (optional)</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="DGA, SAG-AFTRA, IATSE, etc."
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>
                    List any professional union memberships
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          </>
        );

      default:
        return null;
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Basic Information</CardTitle>
        <CardDescription>
          Tell us about yourself and your professional background
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="fullName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Full Name *</FormLabel>
                    <FormControl>
                      <Input placeholder="Your full name" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email Address *</FormLabel>
                    <FormControl>
                      <Input type="email" placeholder="your.email@example.com" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <FormField
                control={form.control}
                name="phone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Phone Number</FormLabel>
                    <FormControl>
                      <PhoneInput
                        defaultCountry="US"
                        value={field.value}
                        onChange={field.onChange}
                        className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                        placeholder="Enter phone number"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="city"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>City *</FormLabel>
                    <FormControl>
                      <Input placeholder="Los Angeles" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="country"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Country *</FormLabel>
                    <FormControl>
                      <Input placeholder="United States" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="yearsExperience"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Years of Experience *</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select your experience level" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {EXPERIENCE_LEVELS.map((level) => (
                        <SelectItem key={level.id} value={level.id}>
                          {level.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            {getRoleSpecificFields()}

            <div className="flex justify-end pt-4">
              <Button 
                type="submit" 
                disabled={isSubmitting || saveMutation.isPending}
              >
                {isSubmitting || saveMutation.isPending ? "Saving..." : "Save & Continue"}
              </Button>
            </div>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}