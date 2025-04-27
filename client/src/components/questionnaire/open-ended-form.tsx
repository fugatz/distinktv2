import { useState, useRef, useImperativeHandle, forwardRef } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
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
import { Textarea } from "@/components/ui/textarea";
import { Loader2 } from "lucide-react";

// Define the form schema
const formSchema = z.object({
  directorId: z.number(),
  directorMotivation: z.string().min(10, "Please provide a more detailed response"),
  commercialSuccessDefinition: z.string().min(10, "Please provide a more detailed response"),
  reelSelectionCriteria: z.string().min(10, "Please provide a more detailed response"),
  problemSolvingExample: z.string().min(10, "Please provide a more detailed response"),
  preferredBriefType: z.string().min(10, "Please provide a more detailed response"),
  visualStorytellingApproach: z.string().min(10, "Please provide a more detailed response"),
  uniqueDirectorialQuality: z.string().min(10, "Please provide a more detailed response"),
});

type FormValues = z.infer<typeof formSchema>;

interface OpenEndedFormProps {
  directorId: number;
  initialData?: any;
  onComplete: () => void;
}

export interface OpenEndedFormRef {
  submitForm: () => Promise<boolean>;
}

const OpenEndedForm = forwardRef<OpenEndedFormRef, OpenEndedFormProps>(
  (props, ref) => {
    const { directorId, initialData, onComplete } = props;
    
    // Form initialization
    const form = useForm<FormValues>({
      resolver: zodResolver(formSchema),
      defaultValues: {
        directorId,
        directorMotivation: initialData?.directorMotivation || "",
        commercialSuccessDefinition: initialData?.commercialSuccessDefinition || "",
        reelSelectionCriteria: initialData?.reelSelectionCriteria || "",
        problemSolvingExample: initialData?.problemSolvingExample || "",
        preferredBriefType: initialData?.preferredBriefType || "",
        visualStorytellingApproach: initialData?.visualStorytellingApproach || "",
        uniqueDirectorialQuality: initialData?.uniqueDirectorialQuality || "",
      },
    });

    // Submit mutation
    const mutation = useMutation({
      mutationFn: async (values: FormValues) => {
        const res = await apiRequest(
          "POST",
          `/api/directors/${directorId}/questionnaire/open-ended-responses`,
          values
        );
        return res.json();
      },
      onSuccess: () => {
        onComplete();
      },
    });

    // Handle form submission
    const onSubmit = (values: FormValues) => {
      mutation.mutate(values);
    };
    
    // Submit the form programmatically
    const submitForm = async (): Promise<boolean> => {
      const isValid = await form.trigger();
      if (isValid) {
        const values = form.getValues();
        mutation.mutate(values);
      }
      return isValid;
    };
    
    // Expose methods to parent component
    useImperativeHandle(ref, () => ({
      submitForm
    }));

    return (
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <div className="space-y-6">
            <h3 className="text-lg font-medium">Open-Ended Responses</h3>
            <p className="text-sm text-muted-foreground">
              Please provide detailed responses to these questions to help us understand your directorial
              approach and creative philosophy.
            </p>

            {/* Director Motivation */}
            <FormField
              control={form.control}
              name="directorMotivation"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Why are you a director?</FormLabel>
                  <FormDescription>
                    What motivates you to create commercial content or tell visual stories?
                  </FormDescription>
                  <FormControl>
                    <Textarea
                      placeholder="I became a director because..."
                      className="min-h-[100px]"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Commercial Success Definition */}
            <FormField
              control={form.control}
              name="commercialSuccessDefinition"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>What defines a successful commercial to you?</FormLabel>
                  <FormDescription>
                    Beyond meeting client objectives, what makes you proud of a commercial project?
                  </FormDescription>
                  <FormControl>
                    <Textarea
                      placeholder="I consider a commercial successful when..."
                      className="min-h-[100px]"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Reel Selection Criteria */}
            <FormField
              control={form.control}
              name="reelSelectionCriteria"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>How do you select work for your reel?</FormLabel>
                  <FormDescription>
                    What criteria do you use when deciding which projects to showcase in your portfolio?
                  </FormDescription>
                  <FormControl>
                    <Textarea
                      placeholder="When selecting work for my reel, I prioritize..."
                      className="min-h-[100px]"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Problem Solving Example */}
            <FormField
              control={form.control}
              name="problemSolvingExample"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Give an example of creative problem-solving on set</FormLabel>
                  <FormDescription>
                    Describe a challenging situation on a shoot and how you resolved it.
                  </FormDescription>
                  <FormControl>
                    <Textarea
                      placeholder="On a recent project, we faced a challenge when..."
                      className="min-h-[100px]"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Preferred Brief Type */}
            <FormField
              control={form.control}
              name="preferredBriefType"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>What's your preferred brief type?</FormLabel>
                  <FormDescription>
                    Do you prefer highly specific creative briefs or more open-ended ones that give you creative freedom?
                  </FormDescription>
                  <FormControl>
                    <Textarea
                      placeholder="I work best with briefs that..."
                      className="min-h-[100px]"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Visual Storytelling Approach */}
            <FormField
              control={form.control}
              name="visualStorytellingApproach"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>How do you approach visual storytelling?</FormLabel>
                  <FormDescription>
                    What are the core principles that guide your visual decisions?
                  </FormDescription>
                  <FormControl>
                    <Textarea
                      placeholder="My approach to visual storytelling is..."
                      className="min-h-[100px]"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Unique Directorial Quality */}
            <FormField
              control={form.control}
              name="uniqueDirectorialQuality"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>What makes your directorial approach unique?</FormLabel>
                  <FormDescription>
                    What distinguishes your work from other directors?
                  </FormDescription>
                  <FormControl>
                    <Textarea
                      placeholder="What sets my work apart is..."
                      className="min-h-[100px]"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <div className="flex justify-end space-x-4">
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Save and Continue
            </Button>
          </div>
        </form>
      </Form>
    );
  }
);

OpenEndedForm.displayName = "OpenEndedForm";

export default OpenEndedForm;