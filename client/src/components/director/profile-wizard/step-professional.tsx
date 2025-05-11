import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PlusCircle, X } from "lucide-react";
import { useState } from "react";

// Professional details schema
const professionalSchema = z.object({
  extendedBio: z.string().min(50, { message: "Extended bio must be at least 50 characters." })
    .max(2000, { message: "Extended bio cannot exceed 2000 characters." }),
  awards: z.array(z.string()).optional(),
  pressContent: z.string().max(1000, { message: "Press content cannot exceed 1000 characters." }).optional().or(z.literal("")),
  yearsExperience: z.coerce.number().int().positive().optional(),
  travelWillingness: z.boolean().default(false),
  contactInfo: z.string().max(500, { message: "Contact info cannot exceed 500 characters." }).optional().or(z.literal("")),
});

export type ProfessionalFormValues = z.infer<typeof professionalSchema>;

interface ProfessionalStepProps {
  defaultValues: ProfessionalFormValues;
  onSaveData: (data: ProfessionalFormValues) => void;
}

export function ProfessionalStep({ defaultValues, onSaveData }: ProfessionalStepProps) {
  const [newAward, setNewAward] = useState("");
  const [awards, setAwards] = useState<string[]>(defaultValues.awards || []);

  // Define form
  const form = useForm<ProfessionalFormValues>({
    resolver: zodResolver(professionalSchema),
    defaultValues: {
      ...defaultValues,
      awards: awards,
    },
    mode: "onChange"
  });

  // Update parent with current form values
  const updateParent = () => {
    const values = form.getValues();
    values.awards = awards;
    onSaveData(values);
  };

  // Add award
  const addAward = () => {
    if (newAward.trim() !== "") {
      const updatedAwards = [...awards, newAward.trim()];
      setAwards(updatedAwards);
      setNewAward("");
      
      // Update the form values
      form.setValue("awards", updatedAwards);
      
      // Update parent component
      updateParent();
    }
  };

  // Remove award
  const removeAward = (index: number) => {
    const updatedAwards = [...awards];
    updatedAwards.splice(index, 1);
    setAwards(updatedAwards);
    
    // Update the form values
    form.setValue("awards", updatedAwards);
    
    // Update parent component
    updateParent();
  };

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-medium">Professional Details</h3>
        <p className="text-sm text-muted-foreground mt-1">
          Share more about your professional experience and achievements.
        </p>
      </div>

      <Form {...form}>
        <form className="space-y-6" onChange={updateParent}>
          <FormField
            control={form.control}
            name="extendedBio"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Extended Biography</FormLabel>
                <FormControl>
                  <Textarea
                    placeholder="Tell your professional story..."
                    className="min-h-[150px]"
                    {...field}
                  />
                </FormControl>
                <FormDescription>
                  A detailed description of your career, style, and approach.
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="yearsExperience"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Years of Experience</FormLabel>
                <FormControl>
                  <Input 
                    type="number" 
                    min="1" 
                    placeholder="10" 
                    {...field} 
                    onChange={(e) => {
                      field.onChange(parseInt(e.target.value) || "");
                      updateParent();
                    }}
                  />
                </FormControl>
                <FormDescription>
                  How many years you've been working as a director.
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          {/* Awards section */}
          <div className="space-y-3">
            <FormLabel>Awards & Recognition</FormLabel>
            <div className="flex items-center space-x-2">
              <Input
                placeholder="Add an award or recognition"
                value={newAward}
                onChange={(e) => setNewAward(e.target.value)}
                className="flex-1"
              />
              <Button 
                type="button" 
                onClick={addAward}
                disabled={newAward.trim() === ""}
              >
                <PlusCircle className="h-4 w-4 mr-2" />
                Add
              </Button>
            </div>
            <FormDescription>
              List notable awards, nominations, or industry recognition you've received.
            </FormDescription>

            {/* Display existing awards */}
            {awards.length > 0 ? (
              <div className="flex flex-wrap gap-2 mt-2">
                {awards.map((award, index) => (
                  <Badge key={index} variant="secondary" className="px-2 py-1 flex items-center">
                    {award}
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-4 w-4 p-0 ml-1"
                      onClick={() => removeAward(index)}
                    >
                      <X className="h-3 w-3" />
                    </Button>
                  </Badge>
                ))}
              </div>
            ) : (
              <div className="text-sm text-muted-foreground mt-2">No awards added yet.</div>
            )}
          </div>

          <FormField
            control={form.control}
            name="pressContent"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Press & Media (Optional)</FormLabel>
                <FormControl>
                  <Textarea
                    placeholder="Notable press mentions, quotes, or media coverage..."
                    className="min-h-[100px]"
                    {...field}
                  />
                </FormControl>
                <FormDescription>
                  Include any press quotes or media coverage about your work.
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="travelWillingness"
            render={({ field }) => (
              <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                <FormControl>
                  <Checkbox
                    checked={field.value}
                    onCheckedChange={(checked) => {
                      field.onChange(checked);
                      updateParent();
                    }}
                  />
                </FormControl>
                <div className="space-y-1 leading-none">
                  <FormLabel>Available for Travel</FormLabel>
                  <FormDescription>
                    Indicate if you're willing to travel for projects outside your location.
                  </FormDescription>
                </div>
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="contactInfo"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Preferred Contact Information (Optional)</FormLabel>
                <FormControl>
                  <Textarea
                    placeholder="How clients should contact you..."
                    className="min-h-[80px]"
                    {...field}
                  />
                </FormControl>
                <FormDescription>
                  Additional contact details or instructions for potential clients.
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
        </form>
      </Form>
    </div>
  );
}