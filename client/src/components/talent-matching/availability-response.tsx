import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Slider } from '@/components/ui/slider';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';

interface AvailabilityResponseProps {
  checkId: number;
  projectDetails: {
    title: string;
    description?: string;
    budget?: string;
    timeline?: string;
    client?: string;
  };
  onSubmit?: () => void;
}

export function AvailabilityResponse({ checkId, projectDetails, onSubmit }: AvailabilityResponseProps) {
  const [interestLevel, setInterestLevel] = useState([3]);
  const [quotedRate, setQuotedRate] = useState('');
  const [notes, setNotes] = useState('');
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const submitResponseMutation = useMutation({
    mutationFn: async (data: {
      interestLevel: number;
      quotedRate?: number;
      availabilityNotes?: string;
    }) => {
      return apiRequest('PUT', `/api/talent-matching/availability-checks/${checkId}/respond`, data);
    },
    onSuccess: () => {
      toast({
        title: "Response Submitted",
        description: "Your availability response has been recorded successfully."
      });
      queryClient.invalidateQueries({ queryKey: ['availability-checks'] });
      onSubmit?.();
    },
    onError: (error) => {
      console.error('Error submitting response:', error);
      toast({
        title: "Error",
        description: "Failed to submit your response. Please try again.",
        variant: "destructive"
      });
    }
  });

  const handleSubmit = () => {
    submitResponseMutation.mutate({
      interestLevel: interestLevel[0],
      quotedRate: quotedRate ? parseInt(quotedRate) : undefined,
      availabilityNotes: notes
    });
  };

  const getInterestLevelText = (level: number) => {
    switch (level) {
      case 1: return "Not Interested";
      case 2: return "Slightly Interested";
      case 3: return "Moderately Interested";
      case 4: return "Very Interested";
      case 5: return "Extremely Interested";
      default: return "Moderately Interested";
    }
  };

  const getInterestLevelColor = (level: number) => {
    switch (level) {
      case 1: return "bg-red-100 text-red-800";
      case 2: return "bg-orange-100 text-orange-800";
      case 3: return "bg-yellow-100 text-yellow-800";
      case 4: return "bg-blue-100 text-blue-800";
      case 5: return "bg-green-100 text-green-800";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  return (
    <Card className="max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle>Project Opportunity Response</CardTitle>
        <CardDescription>
          Please review the project details and submit your availability response
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Project Details */}
        <div className="bg-slate-50 p-4 rounded-lg">
          <h3 className="font-semibold text-lg mb-2">{projectDetails.title}</h3>
          {projectDetails.description && (
            <p className="text-sm text-gray-600 mb-2">{projectDetails.description}</p>
          )}
          <div className="grid grid-cols-2 gap-4 text-sm">
            {projectDetails.client && (
              <div>
                <span className="font-medium">Client:</span> {projectDetails.client}
              </div>
            )}
            {projectDetails.budget && (
              <div>
                <span className="font-medium">Budget:</span> {projectDetails.budget}
              </div>
            )}
            {projectDetails.timeline && (
              <div>
                <span className="font-medium">Timeline:</span> {projectDetails.timeline}
              </div>
            )}
          </div>
        </div>

        {/* Interest Level */}
        <div className="space-y-3">
          <Label htmlFor="interest-level">
            Interest Level: {getInterestLevelText(interestLevel[0])}
          </Label>
          <Badge className={getInterestLevelColor(interestLevel[0])}>
            {getInterestLevelText(interestLevel[0])}
          </Badge>
          <Slider
            id="interest-level"
            min={1}
            max={5}
            step={1}
            value={interestLevel}
            onValueChange={setInterestLevel}
            className="w-full"
          />
          <div className="flex justify-between text-xs text-gray-500">
            <span>Not Interested</span>
            <span>Extremely Interested</span>
          </div>
        </div>

        {/* Quoted Rate */}
        <div className="space-y-2">
          <Label htmlFor="quoted-rate">Your Day Rate (USD) - Optional</Label>
          <Input
            id="quoted-rate"
            type="number"
            value={quotedRate}
            onChange={(e) => setQuotedRate(e.target.value)}
            placeholder="e.g. 2500"
            className="w-full"
          />
          <p className="text-xs text-gray-500">
            Leave blank if you prefer to discuss rates later
          </p>
        </div>

        {/* Availability Notes */}
        <div className="space-y-2">
          <Label htmlFor="availability-notes">Availability Notes</Label>
          <Textarea
            id="availability-notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Any scheduling considerations, travel requirements, or other notes..."
            className="min-h-[100px]"
          />
        </div>

        {/* Submit Button */}
        <Button 
          onClick={handleSubmit} 
          disabled={submitResponseMutation.isPending}
          className="w-full"
        >
          {submitResponseMutation.isPending ? "Submitting..." : "Submit Response"}
        </Button>
      </CardContent>
    </Card>
  );
}