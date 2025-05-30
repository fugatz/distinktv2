import React, { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { Loader2, FileText, Wand2 } from 'lucide-react';

interface AIBriefHelperProps {
  onExtractedData: (data: any) => void;
}

export const AIBriefHelper: React.FC<AIBriefHelperProps> = ({ onExtractedData }) => {
  const [briefText, setBriefText] = useState('');
  const { toast } = useToast();

  const processBrief = useMutation({
    mutationFn: async (text: string) => {
      const response = await fetch('/api/ai/extract-brief', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ text }),
      });
      
      if (!response.ok) {
        throw new Error('Failed to process brief');
      }
      
      return response.json();
    },
    onSuccess: (data) => {
      onExtractedData(data);
      toast({
        title: "Brief Processed Successfully",
        description: "AI has extracted key information from your brief.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Processing Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleProcess = () => {
    if (!briefText.trim()) {
      toast({
        title: "No text provided",
        description: "Please paste your brief text to analyze.",
        variant: "destructive",
      });
      return;
    }
    
    processBrief.mutate(briefText);
  };

  return (
    <Card className="mb-6">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Wand2 className="h-5 w-5" />
          AI Brief Analysis
        </CardTitle>
        <CardDescription>
          Paste your creative brief below and let AI extract key project details automatically.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <Textarea
          placeholder="Paste your creative brief, email, or project document text here..."
          value={briefText}
          onChange={(e) => setBriefText(e.target.value)}
          rows={8}
          className="min-h-[200px]"
        />
        
        <Button 
          onClick={handleProcess}
          disabled={processBrief.isPending || !briefText.trim()}
          className="w-full"
        >
          {processBrief.isPending ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Processing Brief...
            </>
          ) : (
            <>
              <FileText className="mr-2 h-4 w-4" />
              Extract Project Details
            </>
          )}
        </Button>
      </CardContent>
    </Card>
  );
};