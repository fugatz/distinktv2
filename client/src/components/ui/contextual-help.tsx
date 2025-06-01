import { useState, useEffect } from "react";
import { HelpCircle, Lightbulb, X, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { cn } from "@/lib/utils";

interface ContextualHelpProps {
  context: string;
  data?: any;
  position?: "top" | "bottom" | "left" | "right";
  variant?: "icon" | "inline" | "floating";
  className?: string;
}

interface HelpSuggestion {
  type: "tip" | "warning" | "improvement" | "insight";
  title: string;
  description: string;
  action?: {
    label: string;
    callback: () => void;
  };
}

export function ContextualHelp({ 
  context, 
  data, 
  position = "bottom",
  variant = "icon",
  className
}: ContextualHelpProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [suggestions, setSuggestions] = useState<HelpSuggestion[]>([]);

  const helpMutation = useMutation({
    mutationFn: async (contextData: { context: string; data?: any }) => {
      return await apiRequest("POST", "/api/ai/contextual-help", contextData);
    },
    onSuccess: (response) => {
      setSuggestions(response.suggestions || []);
    },
    onError: (error) => {
      console.error("Failed to get contextual help:", error);
      // Provide fallback suggestions based on context
      setSuggestions(getFallbackSuggestions(context));
    }
  });

  const loadSuggestions = () => {
    helpMutation.mutate({ context, data });
  };

  useEffect(() => {
    if (isOpen && suggestions.length === 0 && !helpMutation.isPending) {
      loadSuggestions();
    }
  }, [isOpen]);

  const getSuggestionIcon = (type: HelpSuggestion["type"]) => {
    switch (type) {
      case "tip":
        return <Lightbulb className="h-4 w-4 text-blue-500" />;
      case "warning":
        return <HelpCircle className="h-4 w-4 text-yellow-500" />;
      case "improvement":
        return <RefreshCw className="h-4 w-4 text-green-500" />;
      case "insight":
        return <Lightbulb className="h-4 w-4 text-purple-500" />;
      default:
        return <HelpCircle className="h-4 w-4 text-gray-500" />;
    }
  };

  const getSuggestionBadgeColor = (type: HelpSuggestion["type"]) => {
    switch (type) {
      case "tip":
        return "bg-blue-100 text-blue-700";
      case "warning":
        return "bg-yellow-100 text-yellow-700";
      case "improvement":
        return "bg-green-100 text-green-700";
      case "insight":
        return "bg-purple-100 text-purple-700";
      default:
        return "bg-gray-100 text-gray-700";
    }
  };

  if (variant === "inline") {
    return (
      <Card className={cn("border-l-4 border-l-blue-500", className)}>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-sm">
            <Lightbulb className="h-4 w-4 text-blue-500" />
            AI Suggestions
            <Button
              variant="ghost"
              size="sm"
              onClick={loadSuggestions}
              disabled={helpMutation.isPending}
              className="ml-auto h-6 w-6 p-0"
            >
              <RefreshCw className={cn("h-3 w-3", helpMutation.isPending && "animate-spin")} />
            </Button>
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          {helpMutation.isPending ? (
            <div className="space-y-2">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-4 bg-gray-200 rounded animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="space-y-3">
              {suggestions.map((suggestion, index) => (
                <div key={index} className="flex items-start gap-3 p-3 rounded-lg bg-gray-50">
                  {getSuggestionIcon(suggestion.type)}
                  <div className="flex-1 space-y-1">
                    <div className="flex items-center gap-2">
                      <Badge className={getSuggestionBadgeColor(suggestion.type)}>
                        {suggestion.type}
                      </Badge>
                      <span className="font-medium text-sm">{suggestion.title}</span>
                    </div>
                    <p className="text-sm text-gray-600">{suggestion.description}</p>
                    {suggestion.action && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={suggestion.action.callback}
                        className="mt-2"
                      >
                        {suggestion.action.label}
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    );
  }

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <Button
          variant={variant === "floating" ? "default" : "ghost"}
          size="sm"
          className={cn(
            "flex items-center gap-2",
            variant === "floating" && "fixed bottom-6 right-6 rounded-full shadow-lg z-50",
            className
          )}
        >
          <HelpCircle className="h-4 w-4" />
          {variant !== "icon" && "Help"}
        </Button>
      </PopoverTrigger>
      <PopoverContent 
        side={position} 
        className="w-80 p-0" 
        sideOffset={8}
      >
        <div className="flex items-center justify-between p-4 border-b">
          <div className="flex items-center gap-2">
            <Lightbulb className="h-4 w-4 text-blue-500" />
            <span className="font-medium">AI Suggestions</span>
          </div>
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={loadSuggestions}
              disabled={helpMutation.isPending}
              className="h-6 w-6 p-0"
            >
              <RefreshCw className={cn("h-3 w-3", helpMutation.isPending && "animate-spin")} />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsOpen(false)}
              className="h-6 w-6 p-0"
            >
              <X className="h-3 w-3" />
            </Button>
          </div>
        </div>
        
        <div className="max-h-96 overflow-y-auto p-4">
          {helpMutation.isPending ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="space-y-2">
                  <div className="h-4 bg-gray-200 rounded animate-pulse" />
                  <div className="h-3 bg-gray-100 rounded animate-pulse" />
                </div>
              ))}
            </div>
          ) : suggestions.length > 0 ? (
            <div className="space-y-3">
              {suggestions.map((suggestion, index) => (
                <div key={index}>
                  <div className="flex items-start gap-3">
                    {getSuggestionIcon(suggestion.type)}
                    <div className="flex-1 space-y-1">
                      <div className="flex items-center gap-2">
                        <Badge className={getSuggestionBadgeColor(suggestion.type)}>
                          {suggestion.type}
                        </Badge>
                        <span className="font-medium text-sm">{suggestion.title}</span>
                      </div>
                      <p className="text-sm text-gray-600">{suggestion.description}</p>
                      {suggestion.action && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={suggestion.action.callback}
                          className="mt-2"
                        >
                          {suggestion.action.label}
                        </Button>
                      )}
                    </div>
                  </div>
                  {index < suggestions.length - 1 && <Separator className="mt-3" />}
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-6 text-gray-500">
              <HelpCircle className="h-8 w-8 mx-auto mb-2 opacity-50" />
              <p className="text-sm">No suggestions available</p>
            </div>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}

function getFallbackSuggestions(context: string): HelpSuggestion[] {
  const fallbacks: Record<string, HelpSuggestion[]> = {
    "project-creation": [
      {
        type: "tip",
        title: "Add detailed requirements",
        description: "Include specific deliverables and technical requirements to attract qualified directors."
      },
      {
        type: "improvement",
        title: "Set realistic budget",
        description: "Research market rates for your project type to set competitive compensation."
      }
    ],
    "profile-editing": [
      {
        type: "tip",
        title: "Showcase your best work",
        description: "Add recent portfolio pieces that demonstrate your skills and style."
      },
      {
        type: "improvement",
        title: "Complete your profile",
        description: "Fill out all sections to increase your visibility to potential clients."
      }
    ],
    "budget-planning": [
      {
        type: "warning",
        title: "Consider all costs",
        description: "Factor in equipment, location, talent, and post-production expenses."
      },
      {
        type: "insight",
        title: "Benchmark against similar projects",
        description: "Review completed projects with similar scope to validate your budget range."
      }
    ]
  };

  return fallbacks[context] || [
    {
      type: "tip",
      title: "Get personalized suggestions",
      description: "Complete more information to receive AI-powered recommendations."
    }
  ];
}