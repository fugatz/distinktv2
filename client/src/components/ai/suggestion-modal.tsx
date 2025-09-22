import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  CheckCircle, 
  XCircle, 
  Edit3, 
  Sparkles, 
  Quote,
  TrendingUp,
  FileText
} from 'lucide-react';
import type { FieldSuggestion } from './field-enhancement-button';

interface SuggestionModalProps {
  isOpen: boolean;
  onClose: () => void;
  fieldKey: string;
  currentValue: string;
  suggestion: FieldSuggestion;
  onAccept: (finalValue: string, action: 'accept' | 'reject' | 'modify') => void;
}

export function SuggestionModal({
  isOpen,
  onClose,
  fieldKey,
  currentValue,
  suggestion,
  onAccept
}: SuggestionModalProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editedValue, setEditedValue] = useState(suggestion.suggestion);

  const handleAccept = () => {
    onAccept(suggestion.suggestion, 'accept');
  };

  const handleReject = () => {
    onAccept(currentValue, 'reject');
  };

  const handleModify = () => {
    onAccept(editedValue, 'modify');
  };

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 0.8) return 'bg-green-100 text-green-800 border-green-200';
    if (confidence >= 0.6) return 'bg-yellow-100 text-yellow-800 border-yellow-200';
    return 'bg-red-100 text-red-800 border-red-200';
  };

  const getConfidenceText = (confidence: number) => {
    if (confidence >= 0.8) return 'High Confidence';
    if (confidence >= 0.6) return 'Medium Confidence';
    return 'Low Confidence';
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden" data-testid={`modal-suggestion-${fieldKey}`}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-blue-500" />
            AI Enhancement Suggestion
            <Badge variant="outline" className="ml-2">
              {fieldKey.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())}
            </Badge>
          </DialogTitle>
          <DialogDescription>
            Our AI has analyzed your content and project context to suggest an enhancement.
          </DialogDescription>
        </DialogHeader>

        <ScrollArea className="max-h-[60vh] pr-4">
          <div className="space-y-6">
            {/* Confidence Score */}
            <div className="flex items-center gap-3">
              <TrendingUp className="h-4 w-4 text-gray-500" />
              <Badge className={getConfidenceColor(suggestion.confidence)}>
                {getConfidenceText(suggestion.confidence)} ({Math.round(suggestion.confidence * 100)}%)
              </Badge>
              <span className="text-sm text-gray-500">
                Powered by {suggestion.model}
              </span>
            </div>

            {/* Current vs Suggested Content */}
            <div className="grid gap-4 md:grid-cols-2">
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <FileText className="h-4 w-4" />
                    Current Content
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-sm text-gray-700 bg-gray-50 p-3 rounded border">
                    {currentValue || <span className="italic text-gray-400">No content</span>}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-blue-500" />
                    AI Suggestion
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {isEditing ? (
                    <Textarea
                      value={editedValue}
                      onChange={(e) => setEditedValue(e.target.value)}
                      className="min-h-[100px] resize-none"
                      placeholder="Edit the AI suggestion..."
                      data-testid={`textarea-edit-suggestion-${fieldKey}`}
                    />
                  ) : (
                    <div className="text-sm text-gray-700 bg-blue-50 p-3 rounded border border-blue-200">
                      {suggestion.suggestion}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* AI Reasoning */}
            {suggestion.reasoning && (
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm">AI Reasoning</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-gray-700">{suggestion.reasoning}</p>
                </CardContent>
              </Card>
            )}

            {/* Source Citations */}
            {suggestion.sourceSpans && suggestion.sourceSpans.length > 0 && (
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <Quote className="h-4 w-4" />
                    Source Citations ({suggestion.sourceSpans.length})
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {suggestion.sourceSpans.map((span, index) => (
                      <div 
                        key={index} 
                        className="flex gap-3 p-3 bg-gray-50 rounded border"
                        data-testid={`citation-${fieldKey}-${index}`}
                      >
                        <Badge variant="secondary" className="flex-shrink-0">
                          Page {span.page}
                        </Badge>
                        <blockquote className="text-sm text-gray-700 italic">
                          "{span.quote}"
                        </blockquote>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </ScrollArea>

        <Separator />

        <DialogFooter className="flex-col gap-3 sm:flex-row">
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={onClose}
              data-testid={`button-cancel-${fieldKey}`}
            >
              Cancel
            </Button>
            
            <Button
              variant="destructive"
              onClick={handleReject}
              className="flex items-center gap-2"
              data-testid={`button-reject-${fieldKey}`}
            >
              <XCircle className="h-4 w-4" />
              Reject
            </Button>
          </div>

          <div className="flex gap-2">
            <Button
              variant="secondary"
              onClick={() => {
                if (isEditing) {
                  handleModify();
                } else {
                  setIsEditing(true);
                }
              }}
              className="flex items-center gap-2"
              data-testid={`button-modify-${fieldKey}`}
            >
              <Edit3 className="h-4 w-4" />
              {isEditing ? 'Save Changes' : 'Modify'}
            </Button>

            <Button
              onClick={handleAccept}
              className="flex items-center gap-2"
              disabled={isEditing}
              data-testid={`button-accept-${fieldKey}`}
            >
              <CheckCircle className="h-4 w-4" />
              Accept Suggestion
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}