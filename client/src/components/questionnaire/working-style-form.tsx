import { useState } from "react";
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
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Card, CardContent } from "@/components/ui/card";
import { Loader2 } from "lucide-react";
import {
  directingStyleOptions,
  talentApproachOptions,
  clientCollaborationOptions,
} from "./questionnaire-data";

// Define the form schema
const formSchema = z.object({
  directorId: z.number(),
  directingStyle: z.string({ required_error: "Please select a directing style" }),
  talentApproach: z.string({ required_error: "Please select a talent approach" }),
  clientCollaboration: z.string({ required_error: "Please select a client collaboration style" }),
});

type FormValues = z.infer<typeof formSchema>;

interface WorkingStyleFormProps {
  directorId: number;
  initialData?: any;
  onComplete: () => void;
}

export default function WorkingStyleForm({
  directorId,
  initialData,
  onComplete,
}: WorkingStyleFormProps) {
  // Form initialization
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      directorId,
      directingStyle: initialData?.directingStyle || "",
      talentApproach: initialData?.talentApproach || "",
      clientCollaboration: initialData?.clientCollaboration || "",
    },
  });

  // Submit mutation
  const mutation = useMutation({
    mutationFn: async (values: FormValues) => {
      const res = await apiRequest(
        "POST",
        `/api/directors/${directorId}/questionnaire/working-style`,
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

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <div className="space-y-6">
          <h3 className="text-lg font-medium">Working Style</h3>
          <p className="text-sm text-muted-foreground">
            Tell us about how you prefer to work with clients, talent, and your creative process.
          </p>

          {/* Directing Style */}
          <FormField
            control={form.control}
            name="directingStyle"
            render={({ field }) => (
              <FormItem className="space-y-3">
                <FormLabel className="text-base">Your Directing Style</FormLabel>
                <FormDescription>
                  Which of these best describes your typical approach to directing?
                </FormDescription>
                <FormControl>
                  <RadioGroup
                    onValueChange={field.onChange}
                    defaultValue={field.value}
                    className="space-y-3"
                  >
                    {directingStyleOptions.map((style) => (
                      <Card key={style} className={field.value === style ? "border-primary" : ""}>
                        <CardContent className="p-4">
                          <FormItem className="flex items-center space-x-3 space-y-0">
                            <FormControl>
                              <RadioGroupItem value={style} />
                            </FormControl>
                            <FormLabel className="font-normal cursor-pointer">{style}</FormLabel>
                          </FormItem>
                        </CardContent>
                      </Card>
                    ))}
                  </RadioGroup>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          {/* Talent Approach */}
          <FormField
            control={form.control}
            name="talentApproach"
            render={({ field }) => (
              <FormItem className="space-y-3">
                <FormLabel className="text-base">Working with Talent</FormLabel>
                <FormDescription>
                  How do you typically approach working with non-professional talent?
                </FormDescription>
                <FormControl>
                  <RadioGroup
                    onValueChange={field.onChange}
                    defaultValue={field.value}
                    className="space-y-3"
                  >
                    {talentApproachOptions.map((approach) => (
                      <Card key={approach} className={field.value === approach ? "border-primary" : ""}>
                        <CardContent className="p-4">
                          <FormItem className="flex items-center space-x-3 space-y-0">
                            <FormControl>
                              <RadioGroupItem value={approach} />
                            </FormControl>
                            <FormLabel className="font-normal cursor-pointer">{approach}</FormLabel>
                          </FormItem>
                        </CardContent>
                      </Card>
                    ))}
                  </RadioGroup>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          {/* Client Collaboration */}
          <FormField
            control={form.control}
            name="clientCollaboration"
            render={({ field }) => (
              <FormItem className="space-y-3">
                <FormLabel className="text-base">Client Collaboration</FormLabel>
                <FormDescription>
                  How do you prefer to collaborate with clients?
                </FormDescription>
                <FormControl>
                  <RadioGroup
                    onValueChange={field.onChange}
                    defaultValue={field.value}
                    className="space-y-3"
                  >
                    {clientCollaborationOptions.map((collab) => (
                      <Card key={collab} className={field.value === collab ? "border-primary" : ""}>
                        <CardContent className="p-4">
                          <FormItem className="flex items-center space-x-3 space-y-0">
                            <FormControl>
                              <RadioGroupItem value={collab} />
                            </FormControl>
                            <FormLabel className="font-normal cursor-pointer">{collab}</FormLabel>
                          </FormItem>
                        </CardContent>
                      </Card>
                    ))}
                  </RadioGroup>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <div className="flex justify-end">
          <Button type="submit" disabled={mutation.isPending}>
            {mutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Save
          </Button>
        </div>
      </form>
    </Form>
  );
}