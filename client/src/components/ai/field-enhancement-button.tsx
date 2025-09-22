import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Sparkles, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { SuggestionModal } from '@/components/ai/suggestion-modal';

export interface FieldSuggestion {
  suggestion: string;
  confidence: number;
  sourceSpans: Array<{
    page: number;
    quote: string;
    start?: number;
  }>;
  reasoning: string;
  model: string;
  promptVersion: string;
}

interface FieldEnhancementButtonProps {
  projectId: number;
  fieldKey: string;
  currentValue: string;
  onValueChange: (newValue: string) => void;
  disabled?: boolean;
  className?: string;
  size?: "default" | "sm" | "lg" | "icon";
  variant?: "default" | "outline" | "secondary" | "ghost" | "link";
}

export function FieldEnhancementButton({
  projectId,
  fieldKey,
  currentValue,
  onValueChange,
  disabled = false,
  className,
  size = "sm",
  variant = "outline"
}: FieldEnhancementButtonProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [suggestion, setSuggestion] = useState<FieldSuggestion | null>(null);
  const [showModal, setShowModal] = useState(false);
  const { toast } = useToast();

  const handleGetSuggestion = async () => {
    if (projectId === 0) {
      toast({
        title: "Project Required",
        description: "Please save your project first before requesting AI enhancement.",
        variant: "default"
      });
      return;
    }

    setIsLoading(true);
    
    try {
      const response = await apiRequest('POST', `/api/projects/${projectId}/fields/${fieldKey}/suggest`, {
        currentValue,
        sourceDocuments: [] // Will be populated from project context
      });

      if (response.success) {
        setSuggestion({
          suggestion: response.suggestion,
          confidence: response.confidence,
          sourceSpans: response.sourceSpans || [],
          reasoning: response.reasoning || '',
          model: response.model || 'gpt-5',
          promptVersion: response.promptVersion || '1.0'
        });
        setShowModal(true);
      } else {
        throw new Error('Failed to get AI suggestion');
      }
    } catch (error) {
      console.error('Error getting AI suggestion:', error);
      toast({
        title: "AI Enhancement Failed",
        description: error instanceof Error ? error.message : "Failed to get AI enhancement suggestion.",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleAcceptSuggestion = async (finalValue: string, action: 'accept' | 'reject' | 'modify') => {
    try {
      await apiRequest('POST', `/api/projects/${projectId}/fields/${fieldKey}/finalize`, {
        action,
        finalValue,
        previousValue: currentValue,
        sourceSpans: suggestion?.sourceSpans || [],
        reasoning: suggestion?.reasoning || ''
      });

      // Invalidate cache to refresh field history and AI metadata
      await queryClient.invalidateQueries({ 
        queryKey: ['field-history', projectId, fieldKey] 
      });

      if (action === 'accept' || action === 'modify') {
        onValueChange(finalValue);
        toast({
          title: "Field Enhanced",
          description: `${fieldKey} has been ${action === 'accept' ? 'updated with AI suggestion' : 'modified'} successfully.`,
          variant: "default"
        });
      } else {
        toast({
          title: "Suggestion Rejected",
          description: "AI suggestion was rejected. Original value maintained.",
          variant: "default"
        });
      }

      setShowModal(false);
      setSuggestion(null);
    } catch (error) {
      console.error('Error finalizing suggestion:', error);
      toast({
        title: "Failed to Apply Changes",
        description: error instanceof Error ? error.message : "Failed to apply field changes.",
        variant: "destructive"
      });
    }
  };

  return (
    <>
      <Button
        type="button"
        variant={variant}
        size={size}
        onClick={handleGetSuggestion}
        disabled={disabled || isLoading || !currentValue?.trim()}
        className={className}
        data-testid={`button-enhance-${fieldKey}`}
      >
        {isLoading ? (
          <Loader2 className="h-4 w-4 animate-spin" data-testid={`loader-enhance-${fieldKey}`} />
        ) : (
          <Sparkles className="h-4 w-4" data-testid={`icon-enhance-${fieldKey}`} />
        )}
        {size !== "icon" && (
          <span className="ml-1">
            {isLoading ? "Enhancing..." : "Enhance"}
          </span>
        )}
      </Button>

      {suggestion && (
        <SuggestionModal
          isOpen={showModal}
          onClose={() => {
            setShowModal(false);
            setSuggestion(null);
          }}
          fieldKey={fieldKey}
          currentValue={currentValue}
          suggestion={suggestion}
          onAccept={(finalValue, action) => handleAcceptSuggestion(finalValue, action)}
        />
      )}
    </>
  );
}