import React, { useState, useEffect, useCallback, useRef, useLayoutEffect } from 'react';
import { useLocation, useParams, Link } from 'wouter';
import { useMutation, useQuery } from '@tanstack/react-query';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { useToast } from '@/hooks/use-toast';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { API_ROUTES, INDUSTRY_OPTIONS, PROJECT_TYPES, BUDGET_RANGES } from '@/lib/constants';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';
import { Checkbox } from '@/components/ui/checkbox';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { insertProjectSchema, ProjectDocument } from '@shared/schema';
import { Loader2, FileText, Upload, ChevronLeft, ChevronRight } from 'lucide-react';
import { TagSelector } from '@/components/tags/tag-selector';
import { useTags, type Tag } from '@/hooks/use-tags';
import { DocumentUpload, ProjectDocumentList } from '@/components/project/document-upload';
import { ProjectTypeSelector } from '@/components/selectors/project-type-selector';
import { SpotBriefHelper } from '@/components/project/spot-brief-helper';
import { CreativeDecksUploader, ProductionRequirementsUploader } from '@/components/project/reference-document-uploader';
import { FieldEnhancementButton } from '@/components/ai/field-enhancement-button';

interface TagSelectorUIProps {
  projectTags: Tag[];
  setProjectTags: (tags: Tag[]) => void;
  allTags: Tag[];
  projectId: number;
  saveProject: any;
  aiSuggestedTags: Tag[];
}

const TagSelectorUI: React.FC<TagSelectorUIProps> = ({ 
  projectTags, 
  setProjectTags, 
  allTags,
  projectId,
  saveProject,
  aiSuggestedTags
}) => {
  const { toast } = useToast();
  
  return (
    <div className="space-y-6">
      {/* Your Selected Tags - Top Section */}
      <div className="border rounded-lg p-4">
        <h3 className="text-lg font-medium mb-2">Your Selected Tags</h3>
        <p className="text-sm text-muted-foreground mb-4">
          These tags help us find the perfect director match
        </p>
        
        {projectTags.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <p>You haven't added any tags yet.</p>
            <p className="text-sm">Tags help us match your project with the right directors.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {Array.from(new Set(projectTags.map(tag => tag.category || 'Uncategorized'))).map((category) => {
              const tagsInCategory = projectTags.filter(tag => 
                (tag.category || 'Uncategorized') === category
              );
              
              return (
                <div key={category} className="space-y-2">
                  <div className="space-y-1">
                    <h4 className="text-sm font-medium capitalize">{category}</h4>
                  </div>
                  
                  <div className="flex flex-wrap gap-2">
                    {tagsInCategory.map((tag) => (
                      <div 
                        key={tag.id} 
                        className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-sm bg-gray-100 text-gray-800 border border-gray-300"
                      >
                        <span>{tag.name}</span>
                        <button
                          type="button"
                          onClick={() => {
                            const updatedTags = projectTags.filter(t => t.id !== tag.id);
                            setProjectTags(updatedTags);
                            
                            if (projectId > 0) {
                              try {
                                apiRequest("DELETE", `/api/projects/${projectId}/tags/${tag.id}`);
                              } catch (error) {
                                console.error("Failed to remove tag:", error);
                              }
                            }
                          }}
                          className="text-gray-500 hover:text-gray-800 ml-1"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
      
      {/* Available Tags - Bottom Section */}
      <div className="border rounded-lg p-4">
        <h3 className="text-lg font-medium mb-2">Available Tags</h3>
        <p className="text-sm text-muted-foreground mb-4">
          Click tags to add them to your project
        </p>
        
        <div className="space-y-6">
          {aiSuggestedTags.length > 0 && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <h4 className="text-sm font-medium text-blue-900 mb-2 flex items-center gap-2">
                <span className="inline-block w-2 h-2 bg-blue-500 rounded-full"></span>
                AI Detected Tags
              </h4>
              <p className="text-xs text-blue-700 mb-3">
                Our AI identified these tags from your creative brief
              </p>
              <div className="flex flex-wrap gap-2">
                {aiSuggestedTags.map((tag: Tag) => {
                  const isAlreadyInProject = projectTags.some(pt => pt.id === tag.id);
                  return (
                    <div
                      key={tag.id}
                      className={`rounded-full px-3 py-1 text-sm border flex items-center gap-2 ${
                        isAlreadyInProject 
                          ? 'border-green-300 bg-green-50 text-green-800'
                          : 'border-blue-300 bg-blue-100 text-blue-800 cursor-pointer hover:bg-blue-200'
                      }`}
                      onClick={() => {
                        if (!isAlreadyInProject) {
                          setProjectTags([...projectTags, tag]);
                          if (projectId > 0) {
                            try {
                              apiRequest("POST", `/api/projects/${projectId}/tags`, { tagId: tag.id });
                            } catch (error) {
                              console.error("Failed to add tag:", error);
                            }
                          }
                        }
                      }}
                    >
                      {tag.name}
                      {isAlreadyInProject && (
                        <span className="text-xs">✓</span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
          
          <div className="space-y-4">
            {["style", "industry", "deliverable", "budget"].map((category) => {
              const availableTags = Array.isArray(allTags) 
                ? allTags.filter((tag: Tag) => 
                    (tag.category === category || tag.category.toLowerCase() === category) && 
                    !projectTags.some(pt => pt.id === tag.id))
                : [];
                
              if (availableTags.length === 0) {
                return null;
              }
              
              return (
                <div key={category} className="space-y-2">
                  <h5 className="text-sm font-medium capitalize">{category}</h5>
                  
                  <div className="flex flex-wrap gap-2">
                    {availableTags.map((tag: Tag) => (
                      <button
                        key={tag.id}
                        type="button"
                        onClick={() => {
                          setProjectTags([...projectTags, tag]);
                          
                          if (projectId > 0) {
                            try {
                              apiRequest("POST", `/api/projects/${projectId}/tags`, { tagId: tag.id });
                            } catch (error) {
                              console.error("Failed to add tag:", error);
                            }
                          }
                        }}
                        className="rounded-full px-3 py-1 text-sm border border-gray-300 text-gray-800 bg-white hover:bg-gray-50"
                      >
                        {tag.name}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
          
          <div className="flex justify-end mt-4">
            <Button 
              type="button"
              variant="outline" 
              onClick={() => {
                toast({
                  title: "Create tag",
                  description: "Tag creation will be implemented soon",
                });
              }}
            >
              Create New Tag
            </Button>
          </div>
        </div>
      </div>
      
      <div className="flex justify-end mt-6">
        <Button 
          type="submit" 
          disabled={saveProject.isPending}
        >
          {saveProject.isPending ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Saving...
            </>
          ) : (
            'Save Draft'
          )}
        </Button>
      </div>
    </div>
  );
};

// Extend the project schema with validation
const projectFormSchema = z.object({
  title: z.string().min(3, 'Title must be at least 3 characters'),
  description: z.string().min(10, 'Description must be at least 10 characters'),
  
  // Main brief fields
  brief: z.string().optional(),
  background: z.string().optional(),
  businessChallenge: z.string().optional(),
  campaignObjectives: z.string().optional(),
  targetAudience: z.string().optional(),
  keyInsights: z.string().optional(),
  campaignProposition: z.string().optional(),
  toneAndManner: z.string().optional(),
  creativeDirection: z.string().optional(),
  
  // Technical details
  creativeLinks: z.array(z.string()).optional(),
  deliverables: z.array(z.string()).optional(),
  deliverablesString: z.string().optional(),
  timing: z.string().optional(),
  budgetMin: z.number().optional(),
  budgetMax: z.number().optional(),
  projectType: z.array(z.string()).optional(),
  location: z.string().optional(),
  
  // Build requirements
  buildRequired: z.boolean().optional(),
  fullProductionBid: z.boolean().optional(),
  prelightDays: z.number().optional(),
  
  // Project tracking
  measurementCriteria: z.string().optional(),
  additionalConsiderations: z.string().optional(),
  notes: z.string().optional(),
  deadline: z.string().optional(),
  awardDate: z.string().optional(),
  creativeLinksString: z.string().optional(),
  status: z.enum(["draft", "pending_review", "matching", "shortlisting", "selection", "completed", "cancelled"], {
    required_error: "Please select a project status",
  }).default("draft"),
  
  // Tags
  projectTags: z.array(z.any()).optional(),
  
  // Multi-role selection fields
  rolesNeeded: z.array(z.string()).optional().default([]),
  roleSelectionCompleted: z.boolean().optional().default(false),
});

type ProjectFormValues = z.infer<typeof projectFormSchema>;

const CreateProjectPage: React.FC = () => {
  const [location, setLocation] = useLocation();
  const params = useParams<{ id: string }>();
  const existingProjectId = params?.id ? parseInt(params.id) : 0;
  const [isEditMode, setIsEditMode] = useState(Boolean(existingProjectId));
  const { toast } = useToast();
  
  // NUCLEAR FIX: Force clear briefText localStorage immediately for fresh projects
  React.useEffect(() => {
    if (!existingProjectId && typeof window !== 'undefined') {
      // Get current user ID from any existing localStorage pattern
      const keys = Object.keys(localStorage);
      const briefTextKeys = keys.filter(key => key.startsWith('briefText_'));
      briefTextKeys.forEach(key => {
        console.log(`🗑️ NUCLEAR CLEAR: Removing ${key} from localStorage`);
        localStorage.removeItem(key);
      });
    }
  }, [existingProjectId]);
  
  // For new projects, create a projectId immediately on form load
  const [currentProjectId, setCurrentProjectId] = useState<number>(existingProjectId);
  

  
  // State for managing project tags
  const [projectTags, setProjectTags] = useState<Tag[]>([]);
  const [savedProject, setSavedProject] = useState<any>(null);
  
  // Removed legacy step system - using single page form now
  
  // AI document processing state
  const [showAIProcessor, setShowAIProcessor] = useState(false);
  const [extractedDataRaw, setExtractedDataRaw] = useState<any>(null);
  
  // Wrapped setter with debugging to trace all calls
  const setExtractedData = useCallback((data: any) => {
    console.log("🔍 TRACE - setExtractedData called with:", data);
    console.trace("🔍 TRACE - Call stack:");
    setExtractedDataRaw(data);
  }, []);
  
  const extractedData = extractedDataRaw;
  const [uploadedFilesFromExtraction, setUploadedFilesFromExtraction] = useState<any[]>([]);
  
  // Reference document state
  const [creativeDecks, setCreativeDecks] = useState<{id: string, name: string, size: number, type: string, thumbnail?: string}[]>([]);
  const [productionDocs, setProductionDocs] = useState<{id: string, name: string, size: number, type: string, thumbnail?: string}[]>([]);
  
  // Helper function to format date range objects
  const formatDateRange = (obj: any): string => {
    if (!obj || typeof obj !== 'object') return '';
    
    // If it's just a string, return it
    if (typeof obj === 'string') return obj;
    
    const parts = [];
    
    // Handle start-end date ranges
    if (obj.start && obj.end) {
      if (obj.start === obj.end) {
        parts.push(obj.start);
      } else {
        parts.push(`${obj.start} to ${obj.end}`);
      }
    } else if (obj.start) {
      parts.push(`from ${obj.start}`);
    } else if (obj.end) {
      parts.push(`until ${obj.end}`);
    } else if (obj.due) {
      // Handle 'due' field from treatmentsAndBidsDue objects
      parts.push(`due ${obj.due}`);
    }
    
    // Add additional info like days or note/notes
    if (obj.days) {
      parts.push(`(${obj.days} days)`);
    }
    
    // Handle both 'note' (singular) and 'notes' (plural)
    const noteText = obj.note || obj.notes;
    if (noteText) {
      parts.push(`- ${noteText}`);
    }
    
    return parts.join(' ');
  };

  // Utility function to validate string values before form population
  const isValidStringValue = (value: any): value is string => {
    return value && 
           typeof value === 'string' && 
           value.trim() !== '' && 
           value !== '[object Object]' &&
           !value.includes('[object Object]');
  };

  // Utility functions for data extraction
  const getValue = (field: any): string => {
    // Early returns for simple types
    if (typeof field === 'string') return field;
    if (field === null || field === undefined) return '';
    if (typeof field === 'number') return String(field);
    if (typeof field === 'boolean') return String(field);
    
    // Handle ExtractedField format with value property - this should be prioritized
    if (field && typeof field === 'object' && field.hasOwnProperty('value')) {
      // Extract the value property and handle null/undefined cases
      const valueProperty = field.value;
      if (valueProperty === null || valueProperty === undefined) {
        return '';
      }
      const extractedValue = getValue(valueProperty); // Recursively process the value
      return extractedValue;
    }
    
    // Handle objects by converting to readable text
    if (typeof field === 'object') {
      // If it's an array, join the elements
      if (Array.isArray(field)) {
        const processedItems = field.map(item => getValue(item)).filter(Boolean);
        return processedItems.join(', ');
      }
      
      // For plain objects, create intelligent text representation
      try {
        // Check if object has a summary field and use it
        if (field.summary && typeof field.summary === 'string') {
          console.log("🔍 getValue - Using summary field:", field.summary);
          return field.summary;
        }
        
        // Enhanced handling for timeline objects with date-like structure
        if (field.emailDate || field.preBid || field.award || field.shoot || field.shootWindow || field.shootDates || field.directorCalls || field.treatmentsAndBidsDue || field.suggestions || field.overallStart || field.overallEnd || field.rawMentions) {
          const timelineParts = [];
          
          // Handle simple date fields
          if (field.emailDate) timelineParts.push(`emailDate: ${field.emailDate}`);
          if (field.preBid) timelineParts.push(`preBid: ${field.preBid}`);
          if (field.award) timelineParts.push(`award: ${field.award}`);
          if (field.overallStart) timelineParts.push(`overallStart: ${field.overallStart}`);
          if (field.overallEnd) timelineParts.push(`overallEnd: ${field.overallEnd}`);
          
          // Handle complex date range objects
          if (field.directorCalls) {
            const calls = formatDateRange(field.directorCalls);
            if (calls) timelineParts.push(`directorCalls: ${calls}`);
          }
          if (field.treatmentsAndBidsDue) {
            const treatments = formatDateRange(field.treatmentsAndBidsDue);
            if (treatments) timelineParts.push(`treatmentsAndBidsDue: ${treatments}`);
          }
          if (field.shoot) {
            const shoot = formatDateRange(field.shoot);
            if (shoot) timelineParts.push(`shoot: ${shoot}`);
          }
          if (field.shootDates) {
            const shootDates = formatDateRange(field.shootDates);
            if (shootDates) timelineParts.push(`shootDates: ${shootDates}`);
          }
          if (field.shootWindow) timelineParts.push(`shootWindow: ${field.shootWindow}`);
          
          // Handle suggestions array
          if (field.suggestions && Array.isArray(field.suggestions)) {
            const suggestionTexts = field.suggestions
              .map((suggestion: any) => {
                if (suggestion.label) return suggestion.label;
                if (suggestion.rawText) return suggestion.rawText;
                return getValue(suggestion);
              })
              .filter(Boolean)
              .slice(0, 3); // Limit to first 3 suggestions to avoid overwhelming output
            if (suggestionTexts.length > 0) {
              timelineParts.push(`suggestions: ${suggestionTexts.join('; ')}`);
            }
          }
          
          // Handle raw mentions
          if (field.rawMentions) {
            if (Array.isArray(field.rawMentions)) {
              const mentions = field.rawMentions.slice(0, 5).join(', '); // Limit to first 5 mentions
              timelineParts.push(`rawMentions: ${mentions}`);
            } else if (typeof field.rawMentions === 'string') {
              timelineParts.push(`rawMentions: ${field.rawMentions}`);
            }
          }
          
          const result = timelineParts.join(', ');
          console.log("🔍 getValue - Timeline object converted:", result);
          return result;
        }
        
        // Special handling for date range objects (directorCalls, shoot, etc.)
        if (field && typeof field === 'object' && (field.start || field.end)) {
          return formatDateRange(field);
        }
        
        // Enhanced handling for business challenge, objectives, insights, proposition
        if (field.challenge || field.objective || field.description || field.content || field.insight || field.proposition) {
          const content = field.challenge || field.objective || field.description || field.content || field.insight || field.proposition;
          const result = getValue(content);
          console.log("🔍 getValue - Business object converted:", result);
          return result;
        }
        
        // Special handling for budget objects
        if (field.min !== undefined || field.max !== undefined || field.value !== undefined) {
          if (field.value !== undefined && field.value !== null) {
            if (typeof field.value === 'number') {
              return `$${field.value.toLocaleString()}`;
            } else if (typeof field.value === 'object' && field.value.min !== undefined && field.value.max !== undefined) {
              return `$${field.value.min.toLocaleString()} - $${field.value.max.toLocaleString()}`;
            }
          }
          if (field.min !== undefined && field.max !== undefined) {
            return `$${field.min.toLocaleString()} - $${field.max.toLocaleString()}`;
          }
          if (field.min !== undefined) return `From $${field.min.toLocaleString()}`;
          if (field.max !== undefined) return `Up to $${field.max.toLocaleString()}`;
        }
        
        // Enhanced fallback: look for any meaningful string properties
        const meaningfulKeys = ['text', 'name', 'title', 'label', 'message', 'note', 'details'];
        for (const key of meaningfulKeys) {
          if (field[key] && typeof field[key] === 'string') {
            console.log(`🔍 getValue - Using ${key} property:`, field[key]);
            return field[key];
          }
        }
        
        // Filter out internal properties like confidence, confidenceScore for legacy support
        const filteredEntries = Object.entries(field).filter(([key]) => 
          !['confidence', 'confidenceScore', 'summary', 'metadata', '__typename'].includes(key)
        );
        
        // If only metadata or empty, return empty
        if (filteredEntries.length === 0) {
          console.log("🔍 getValue - Object has no meaningful content, returning empty");
          return '';
        }
        
        // Convert key-value pairs to readable text instead of JSON
        const readableText = filteredEntries
          .map(([key, value]) => {
            const processedValue = getValue(value);
            if (!processedValue) return null;
            
            // For very short keys, include them in the output
            if (key.length <= 15 && !meaningfulKeys.includes(key)) {
              return `${key}: ${processedValue}`;
            } else {
              return processedValue;
            }
          })
          .filter(Boolean)
          .join(', ');
        
        console.log("🔍 getValue - Object converted to readable text:", readableText);
        return readableText || '';
        
      } catch (error) {
        console.warn('🚨 getValue - Failed to convert object to string:', field, error);
        // Enhanced fallback - try multiple approaches
        if (typeof field === 'object') {
          // Try to get any string values
          const stringValues = Object.values(field).filter(v => typeof v === 'string' && v.length > 0);
          if (stringValues.length > 0) {
            return stringValues.join(', ');
          }
          
          // Try to get any number values
          const numberValues = Object.values(field).filter(v => typeof v === 'number');
          if (numberValues.length > 0) {
            return numberValues.map(v => String(v)).join(', ');
          }
          
          // Absolute fallback - just get the keys to show structure
          const keys = Object.keys(field);
          if (keys.length > 0) {
            console.warn(`🚨 getValue - Fallback: showing object structure with keys: ${keys.join(', ')}`);
            return `[Object with keys: ${keys.join(', ')}]`;
          }
        }
        return '';
      }
    }
    
    return String(field || '');
  };

  const getArrayValue = (field: any): string[] => {
    if (Array.isArray(field)) return field.map(item => getValue(item));
    if (typeof field === 'string') return [field];
    if (field && typeof field === 'object' && field.value !== undefined) {
      return getArrayValue(field.value); // Recursively process the value
    }
    if (field === null || field === undefined) return [];
    return [getValue(field)];
  };

  // Convert natural language date to YYYY-MM-DD format
  const parseDateString = (dateStr: string): string | null => {
    try {
      // Handle formats like "June 26", "July 21st", "July 2"
      const currentYear = new Date().getFullYear();
      
      // Clean up ordinal indicators (st, nd, rd, th)
      const cleanDateStr = dateStr.replace(/(\d+)(?:st|nd|rd|th)/i, '$1');
      
      // Try parsing with current year
      const withYear = `${cleanDateStr}, ${currentYear}`;
      const parsed = new Date(withYear);
      
      // Check if the date is valid and not in the past (assuming project dates are future)
      if (!isNaN(parsed.getTime())) {
        // If the parsed date is more than 30 days in the past, assume it's next year
        const now = new Date();
        const daysDiff = (parsed.getTime() - now.getTime()) / (1000 * 60 * 60 * 24);
        
        if (daysDiff < -30) {
          const nextYear = `${cleanDateStr}, ${currentYear + 1}`;
          const parsedNextYear = new Date(nextYear);
          if (!isNaN(parsedNextYear.getTime())) {
            return parsedNextYear.toISOString().split('T')[0];
          }
        }
        
        return parsed.toISOString().split('T')[0];
      }
    } catch (error) {
      console.warn('Failed to parse date:', dateStr, error);
    }
    
    return null;
  };

  const parseTimelineDates = (timelineText: string): { deadline?: string; awardDate?: string } => {
    const result: { deadline?: string; awardDate?: string } = {};
    
    // Look for deadline patterns
    const deadlinePatterns = [
      /deadline[:\s]+([^,;\n]+)/i,
      /due[:\s]+([^,;\n]+)/i,
      /delivery[:\s]+([^,;\n]+)/i
    ];
    
    // Look for award date patterns
    const awardPatterns = [
      /award[:\s]+([^,;\n]+)/i,
      /decision[:\s]+([^,;\n]+)/i,
      /selection[:\s]+([^,;\n]+)/i
    ];
    
    for (const pattern of deadlinePatterns) {
      const match = timelineText.match(pattern);
      if (match) {
        const parsed = parseDateString(match[1].trim());
        if (parsed) {
          result.deadline = parsed;
          break;
        }
      }
    }
    
    for (const pattern of awardPatterns) {
      const match = timelineText.match(pattern);
      if (match) {
        const parsed = parseDateString(match[1].trim());
        if (parsed) {
          result.awardDate = parsed;
          break;
        }
      }
    }
    
    return result;
  };

  // handleExtractedData will be declared after form is initialized
  
  // Get all available tags
  const { tags: allTags = [], isLoadingTags, tagsError } = useTags();

  // Remove any dynamically injected test buttons
  useEffect(() => {
    const removeTestButtons = () => {
      const testButtons = document.querySelectorAll('button');
      testButtons.forEach(button => {
        if (button.textContent?.includes('🔧') && 
            button.textContent?.includes('TEST') && 
            button.textContent?.includes('Populate Form')) {
          console.log("🧹 Removing injected test button:", button.textContent);
          button.remove();
        }
      });
    };
    
    // Remove on mount and set up periodic cleanup
    removeTestButtons();
    const interval = setInterval(removeTestButtons, 2000);
    
    return () => clearInterval(interval);
  }, []);

  // Process extracted tags when both extractedData and allTags are available
  useEffect(() => {
    console.log("🔍 TAG DEBUG - useEffect triggered:", {
      hasExtractedData: !!extractedData,
      isLoadingTags,
      allTagsCount: allTags.length,
      projectTagsCount: projectTags.length,
      extractedDataKeys: extractedData ? Object.keys(extractedData) : []
    });

    if (extractedData && !isLoadingTags && allTags.length > 0) {
      console.log("🔍 TAG DEBUG - ExtractedData in useEffect:", {
        extractedData: extractedData,
        mapped_tags: extractedData.mapped_tags,
        canonicalTags: extractedData.canonicalTags,
        dataType: typeof extractedData,
        dataKeys: Object.keys(extractedData)
      });
      
      const extractedTags = extractedData.mapped_tags || extractedData.canonicalTags || [];
      
      console.log("🔍 TAG DEBUG - Extracted tags found:", {
        mapped_tags: extractedData.mapped_tags,
        canonicalTags: extractedData.canonicalTags,
        finalExtractedTags: extractedTags
      });
      
      if (extractedTags.length > 0) {
        console.log("🔍 TAG DEBUG - Processing extracted tags:", extractedTags);
        
        // Find existing tags that match the extracted ones
        const tagsToAdd: Tag[] = [];
        const tagsToCreate: string[] = [];
        const allSuggestedTags: Tag[] = []; // For UI display
        
        extractedTags.forEach((tagName: string) => {
          console.log(`🔍 TAG DEBUG - Looking for existing tag: "${tagName}"`);
          const existingTag = allTags.find((tag: Tag) => 
            tag.name.toLowerCase() === tagName.toLowerCase()
          );
          
          if (existingTag) {
            console.log(`🔍 TAG DEBUG - Found existing tag:`, existingTag);
            // Always add to suggested tags for UI display
            allSuggestedTags.push(existingTag);
            
            // Only add to tagsToAdd if not already in project (prevent duplicates)
            if (!projectTags.some(pt => pt.id === existingTag.id)) {
              tagsToAdd.push(existingTag);
              console.log(`🔍 TAG DEBUG - Will add existing tag: ${existingTag.name}`);
            } else {
              console.log(`🔍 TAG DEBUG - Tag already in project: ${existingTag.name} (but still showing in suggestions)`);
            }
          } else {
            console.log(`🔍 TAG DEBUG - Tag not found, will create: ${tagName}`);
            tagsToCreate.push(tagName);
          }
        });
        
        // Add all found tags to the project
        if (tagsToAdd.length > 0) {
          console.log("🔍 TAG DEBUG - Adding existing tags to project:", tagsToAdd.map(t => t.name));
          setProjectTags(prev => {
            const newTags = [...prev, ...tagsToAdd];
            console.log("🔍 TAG DEBUG - Project tags after adding existing:", newTags.map(t => t.name));
            return newTags;
          });
        } else {
          console.log("🔍 TAG DEBUG - No existing tags to add");
        }
        
        // Add unmapped tags to Creative Notes instead of creating new tags
        if (tagsToCreate.length > 0) {
          console.log("🔍 TAG DEBUG - Adding unmapped tags to Creative Notes:", tagsToCreate);
          
          const currentNotes = form.getValues("notes") || "";
          const tagSection = `\n\n--- AI Detected Tags ---\nAdditional style elements identified: ${tagsToCreate.join(", ")}`;
          
          // Only append if not already present
          if (!currentNotes.includes("--- AI Detected Tags ---")) {
            const updatedNotes = currentNotes + tagSection;
            form.setValue("notes", updatedNotes);
            console.log("🔍 TAG DEBUG - Updated Creative Notes with unmapped tags");
          } else {
            console.log("🔍 TAG DEBUG - AI tags already added to Creative Notes");
          }
        } else {
          console.log("🔍 TAG DEBUG - No unmapped tags to add to Creative Notes");
        }
        
        // Store suggested tags for UI display
        if (allSuggestedTags.length > 0) {
          console.log("🔍 TAG DEBUG - AI suggested tags for display:", allSuggestedTags.map(t => t.name));
          setAiSuggestedTags(allSuggestedTags);
        }
      } else {
        console.log("🔍 TAG DEBUG - No extracted tags found");
      }
    } else {
      console.log("🔍 TAG DEBUG - Conditions not met:", {
        hasExtractedData: !!extractedData,
        isLoadingTags,
        hasAllTags: allTags.length > 0
      });
    }
  }, [extractedData, allTags, isLoadingTags, projectTags]);
  
  // State for AI suggested tags
  const [aiSuggestedTags, setAiSuggestedTags] = useState<Tag[]>([]);
  
  // Allow users to create custom tags
  const allowCustomTags = true; // This could be dynamic based on user role

  const defaultValues = {
    title: '',
    description: '',
    
    // Main brief fields
    brief: '',
    background: '',
    businessChallenge: '',
    campaignObjectives: '',
    targetAudience: '',
    keyInsights: '',
    campaignProposition: '',
    toneAndManner: '',
    creativeDirection: '',
    
    // Technical details
    creativeLinks: [],
    deliverables: [],
    deliverablesString: '',
    timing: '',
    budgetMin: 0,
    budgetMax: 0,
    projectType: [],
    location: '',
    
    // Build requirements
    buildRequired: false as boolean,
    fullProductionBid: false as boolean,
    prelightDays: 0,
    
    // Project tracking
    measurementCriteria: '',
    additionalConsiderations: '',
    notes: '',
    deadline: '',
    creativeLinksString: '',
    status: 'draft' as const,
    
    // Role selection fields
    rolesNeeded: [] as string[],
    roleSelectionCompleted: false
  };

  const form = useForm<ProjectFormValues>({
    resolver: zodResolver(projectFormSchema),
    defaultValues,
  });

  // Function to detect and map project types from AI extraction data
  const detectProjectTypes = useCallback((data: any): string[] => {
    const detectedTypes: string[] = [];
    
    // Get all text content to analyze
    const analysisText = [
      getValue(data.fields?.title || data.title),
      getValue(data.fields?.description || data.description), 
      getValue(data.fields?.briefSummary || data.briefSummary),
      getValue(data.fields?.background || data.background)
    ].filter(Boolean).join(' ').toLowerCase();
    
    console.log("🔍 PROJECT TYPE DETECTION - Analyzing text:", analysisText.substring(0, 200) + "...");
    
    // Project type detection patterns - maps detected patterns to formal PROJECT_TYPES
    const typePatterns = {
      "Television Commercial": [
        "tv commercial", "television commercial", "tv spot", "tv ad", 
        "commercial spot", "broadcast commercial", ":60", ":30", ":15", 
        "anthem olv", "olv spot", "tv/olv"
      ],
      "Social Media Campaign": [
        "social media", "instagram", "facebook", "twitter", "tiktok", 
        "youtube", "social campaign", "digital campaign", "social content"
      ],
      "Brand Film": [
        "brand film", "branded content", "brand video", "brand story",
        "corporate film", "anthem film"
      ],
      "Web Series": [
        "web series", "digital series", "online series", "episodic content",
        "streaming series"
      ],
      "Product Launch": [
        "product launch", "launch campaign", "new product", "product reveal",
        "launch video", "product introduction"
      ],
      "Corporate Video": [
        "corporate video", "company video", "internal video", "training video",
        "corporate communication", "employee video"
      ],
      "Music Video": [
        "music video", "mv", "artist video", "song video", "performance video"
      ],
      "Documentary": [
        "documentary", "doc", "documentary film", "docu-style", "documentary style",
        "real stories", "behind the scenes"
      ]
    };
    
    // Check each project type for matches
    for (const [projectType, patterns] of Object.entries(typePatterns)) {
      const hasMatch = patterns.some(pattern => 
        analysisText.includes(pattern)
      );
      
      if (hasMatch) {
        detectedTypes.push(projectType);
        console.log(`🔍 PROJECT TYPE DETECTION - Found "${projectType}" via pattern match`);
      }
    }
    
    // Special case: Look for specific format indicators
    if (analysisText.includes("cinematic") && analysisText.includes("anthem")) {
      if (!detectedTypes.includes("Television Commercial") && 
          (analysisText.includes(":60") || analysisText.includes("olv"))) {
        detectedTypes.push("Television Commercial");
        console.log("🔍 PROJECT TYPE DETECTION - Found 'Television Commercial' via cinematic anthem + :60/OLV");
      }
    }
    
    console.log("🔍 PROJECT TYPE DETECTION - Final detected types:", detectedTypes);
    return detectedTypes;
  }, [getValue]);

  // Handle extracted data from AI processing - now after form is declared
  const handleExtractedData = useCallback((data: any) => {
    console.log("🔍 HANDLE EXTRACTED DATA - Called with:", data);
    
    // Enhanced validation and edge case handling
    if (!data || !form) {
      console.log("🔍 HANDLE EXTRACTED DATA - No data or form available");
      toast({
        title: "Extraction error",
        description: "No data received from extraction process. Please try again.",
        variant: "destructive",
      });
      return;
    }

    // Check if we received error data instead of extraction results
    if (data.error || data.success === false) {
      console.log("🔍 HANDLE EXTRACTED DATA - Received error data:", data);
      toast({
        title: "Extraction failed",
        description: data.error || "Extraction process failed. Please try again.",
        variant: "destructive",
      });
      return;
    }

    // Validate data structure and provide user feedback
    const hasFields = data.fields && typeof data.fields === 'object';
    const hasAnyContent = hasFields || data.title || data.description || data.campaignObjectives;
    
    if (!hasAnyContent) {
      console.log("🔍 HANDLE EXTRACTED DATA - No extractable content found");
      toast({
        title: "No content extracted",
        description: "We couldn't find any extractable content in your document. Please try a different approach or add more detailed information.",
        variant: "destructive",
      });
      return;
    }

    let fieldsUpdated = 0;
    
    try {

    // Enhanced mapping with all new fields from improved prompt
    
    // Core project information - with validation check before repopulating
    if (data.fields?.title || data.title) {
      const titleField = data.fields?.title || data.title;
      const titleValue = getValue(titleField);
      
      // VALIDATION CHECK: Only populate if we have a valid string value
      if (isValidStringValue(titleValue)) {
        console.log("🔍 SETTING TITLE (validated):", titleValue);
        form.setValue('title', titleValue);
        fieldsUpdated++;
      } else {
        console.log("🔍 SKIPPING TITLE - Invalid value:", titleValue, "type:", typeof titleValue);
      }
    }
    if (data.fields?.description || data.description) {
      const descValue = getValue(data.fields?.description || data.description);
      
      // VALIDATION CHECK: Only populate if we have a valid string value
      if (isValidStringValue(descValue)) {
        console.log("🔍 SETTING DESCRIPTION (validated):", descValue);
        form.setValue('description', descValue);
        fieldsUpdated++;
      } else {
        console.log("🔍 SKIPPING DESCRIPTION - Invalid value:", descValue, "type:", typeof descValue);
      }
    }
    
    // Brief Summary - enhanced with better creative specifics detection
    if (data.fields?.briefSummary || data.briefSummary) {
      form.setValue('brief', getValue(data.fields?.briefSummary || data.briefSummary));
      fieldsUpdated++;
    }
    
    // Context and background
    if (data.fields?.background || data.background) {
      form.setValue('background', getValue(data.fields?.background || data.background));
    }
    if (data.fields?.businessChallenge || data.businessChallenge) {
      const rawValue = data.fields?.businessChallenge || data.businessChallenge;
      const processedValue = getValue(rawValue);
      console.log("🔍 BUSINESS CHALLENGE DEBUG:", {
        raw: rawValue,
        processed: processedValue,
        type: typeof rawValue
      });
      
      // AI Intelligence Enhancement: If we got a meaningful business challenge, auto-populate related fields
      if (processedValue && processedValue.length > 20) {
        // VALIDATION CHECK: Only populate if we have a valid string value
        if (isValidStringValue(processedValue)) {
          form.setValue('businessChallenge', processedValue);
          console.log("🔍 AI INTELLIGENCE - Business challenge populated (validated):", processedValue);
          
          // If no campaign objectives are set yet, try to infer from business challenge
          const currentObjectives = form.getValues('campaignObjectives');
          if (!currentObjectives || currentObjectives.length < 10) {
            if (processedValue.toLowerCase().includes('awareness')) {
              form.setValue('campaignObjectives', 'Drive brand awareness and consideration\nIncrease market share\nStrengthen brand positioning');
              console.log("🔍 AI INTELLIGENCE - Inferred awareness-focused objectives");
            } else if (processedValue.toLowerCase().includes('sales') || processedValue.toLowerCase().includes('conversion')) {
              form.setValue('campaignObjectives', 'Drive sales and conversions\nIncrease customer acquisition\nBoost purchase intent');
              console.log("🔍 AI INTELLIGENCE - Inferred sales-focused objectives");
            }
          }
        } else {
          console.log("🔍 SKIPPING BUSINESS CHALLENGE - Invalid value:", processedValue, "type:", typeof processedValue);
        }
      } else {
        // VALIDATION CHECK: Only populate if we have a valid string value
        if (isValidStringValue(processedValue)) {
          form.setValue('businessChallenge', processedValue);
          console.log("🔍 SETTING BUSINESS CHALLENGE (validated):", processedValue);
        } else {
          console.log("🔍 SKIPPING BUSINESS CHALLENGE - Invalid value:", processedValue, "type:", typeof processedValue);
        }
      }
    }
    
    // Campaign strategy - enhanced to ensure intelligent expansion populates
    if (data.fields?.campaignObjectives || data.campaignObjectives) {
      const objectives = getArrayValue(data.fields?.campaignObjectives || data.campaignObjectives);
      if (objectives.length > 0) {
        const objectivesText = objectives.join('\n');
        form.setValue('campaignObjectives', objectivesText);
        console.log("🔍 FORM POPULATION - Campaign objectives set:", objectivesText);
        fieldsUpdated++;
      }
    }
    if (data.fields?.targetAudience || data.targetAudience) {
      const rawValue = data.fields?.targetAudience || data.targetAudience;
      const processedValue = getValue(rawValue);
      console.log("🔍 TARGET AUDIENCE DEBUG:", {
        raw: rawValue,
        processed: processedValue,
        type: typeof rawValue
      });
      
      // VALIDATION CHECK: Only populate if we have a valid string value
      if (isValidStringValue(processedValue)) {
        console.log("🔍 SETTING TARGET AUDIENCE (validated):", processedValue);
        form.setValue('targetAudience', processedValue);
        fieldsUpdated++;
      } else {
        console.log("🔍 SKIPPING TARGET AUDIENCE - Invalid value:", processedValue, "type:", typeof processedValue);
      }
    }
    
    // Enhanced strategic fields with better extraction
    if (data.fields?.keyInsights || data.keyInsights) {
      const rawValue = data.fields?.keyInsights || data.keyInsights;
      const processedValue = getValue(rawValue);
      console.log("🔍 KEY INSIGHTS DEBUG:", {
        raw: rawValue,
        processed: processedValue,
        type: typeof rawValue
      });
      
      // VALIDATION CHECK: Only populate if we have a valid string value
      if (isValidStringValue(processedValue)) {
        console.log("🔍 SETTING KEY INSIGHTS (validated):", processedValue);
        form.setValue('keyInsights', processedValue);
      } else {
        console.log("🔍 SKIPPING KEY INSIGHTS - Invalid value:", processedValue, "type:", typeof processedValue);
      }
    }
    if (data.fields?.campaignProposition || data.campaignProposition) {
      const rawValue = data.fields?.campaignProposition || data.campaignProposition;
      const processedValue = getValue(rawValue);
      console.log("🔍 CAMPAIGN PROPOSITION DEBUG:", {
        raw: rawValue,
        processed: processedValue,
        type: typeof rawValue
      });
      form.setValue('campaignProposition', processedValue);
    }
    
    // Creative direction with enhanced tone detection
    if (data.fields?.toneAndManner || data.toneAndManner) {
      form.setValue('toneAndManner', getValue(data.fields?.toneAndManner || data.toneAndManner));
    }
    if (data.fields?.creativeDirection || data.creativeDirection) {
      form.setValue('creativeDirection', getValue(data.fields?.creativeDirection || data.creativeDirection));
    }
    
    // Project specifications - enhanced to ensure intelligent deliverables populate
    if (data.fields?.deliverables || data.deliverables) {
      const deliverables = getArrayValue(data.fields?.deliverables || data.deliverables);
      if (deliverables.length > 0) {
        const deliverablesText = deliverables.join('\n');
        form.setValue('deliverablesString', deliverablesText);
        console.log("🔍 FORM POPULATION - Deliverables set:", deliverablesText);
      }
    }
    
    // Creative reference links - populate from extracted URLs
    if (data.fields?.creativeLinks || data.creativeLinks) {
      const creativeLinks = getArrayValue(data.fields?.creativeLinks || data.creativeLinks);
      if (creativeLinks.length > 0) {
        const creativeLinksText = creativeLinks.join('\n');
        form.setValue('creativeLinksString', creativeLinksText);
        console.log("🔍 FORM POPULATION - Creative Links set:", creativeLinksText);
        fieldsUpdated++;
      }
    }
    if (data.fields?.timeline || data.timing) {
      form.setValue('timing', getValue(data.fields?.timeline || data.timing));
    }
    
    // Project type mapping - new field from enhanced prompt
    if (data.fields?.projectType || data.projectType) {
      const projectType = getValue(data.fields?.projectType || data.projectType);
      // Map common project types to form fields
      if (projectType.toLowerCase().includes('commercial')) {
        form.setValue('description', form.getValues('description') + (form.getValues('description') ? ' ' : '') + '[TV Commercial]');
      }
    }
    
    // Enhanced budget handling - fix for single value extraction
    console.log("🔍 BUDGET DEBUG - Full data object:", data);
    console.log("🔍 BUDGET DEBUG - Budget field specifically:", data.fields?.budget);
    console.log("🔍 BUDGET DEBUG - Budget at top level:", { budget: data.budget, budgetMin: data.budgetMin, budgetMax: data.budgetMax });
    
    if (data.fields?.budget || data.budget || data.budgetMin || data.budgetMax) {
      const budget = data.fields?.budget || data.budget || {};
      // Handle both old format (budget.value.min) and new enhanced format (budget.min)
      let budgetMin = budget.min || budget.value?.min || data.budgetMin;
      let budgetMax = budget.max || budget.value?.max || data.budgetMax;
      
      // Fix: If only max is provided, set min to 0 to ensure budget displays
      if (!budgetMin && budgetMax) {
        budgetMin = 0;
        console.log("🔍 BUDGET DEBUG - Only max provided, setting min to 0 for display");
      }
      
      // Fix: If only min is provided, set max equal to min
      if (budgetMin && !budgetMax) {
        budgetMax = budgetMin;
        console.log("🔍 BUDGET DEBUG - Only min provided, setting max equal to min");
      }
      
      console.log("🔍 BUDGET DEBUG - Final values:", { budgetMin, budgetMax });
      
      if (budgetMin !== undefined && budgetMin >= 0) {
        form.setValue('budgetMin', Number(budgetMin));
        console.log("🔍 BUDGET DEBUG - Setting budgetMin:", budgetMin);
      }
      if (budgetMax && budgetMax > 0) {
        form.setValue('budgetMax', Number(budgetMax));
        console.log("🔍 BUDGET DEBUG - Setting budgetMax:", budgetMax);
      }
    } else {
      console.log("🔍 BUDGET DEBUG - No budget data found in response");
    }
    
    if (data.fields?.location || data.location) {
      const location = getArrayValue(data.fields?.location || data.location);
      form.setValue('location', location.join(', '));
    }
    
    // Enhanced timeline parsing to extract specific dates
    if (data.fields?.timeline || data.timeline || data.timing) {
      const rawTimeline = data.fields?.timeline || data.timeline || data.timing;
      console.log("🔍 TIMELINE DEBUG - Raw timeline data:", rawTimeline);
      
      let timelineText;
      
      // Handle both string and object timeline formats
      if (typeof rawTimeline === 'object' && rawTimeline !== null) {
        // Check if it's an ExtractedField with a value property
        if (rawTimeline.value && typeof rawTimeline.value === 'object') {
          // Convert nested object to readable text, but safely handle complex objects
          const timelineEntries = Object.entries(rawTimeline.value)
            .map(([key, value]) => {
              // Skip complex objects and specific problematic keys that would become "[object Object]"
              if (typeof value === 'object' && value !== null) {
                return null; // Skip this entry
              }
              // Skip known problematic keys
              if (['suggestions', 'metadata', 'reference', 'data', 'items'].includes(key)) {
                return null;
              }
              return `${key}: ${value}`;
            })
            .filter(entry => entry !== null) // Remove null entries
            .join(', ');
          timelineText = timelineEntries;
        } else if (rawTimeline.value && typeof rawTimeline.value === 'string') {
          // Use the string value directly
          timelineText = rawTimeline.value;
        } else {
          // Convert object to readable text, but safely handle complex objects
          const timelineEntries = Object.entries(rawTimeline)
            .map(([key, value]) => {
              // Skip complex objects and specific problematic keys that would become "[object Object]"
              if (typeof value === 'object' && value !== null) {
                return null; // Skip this entry
              }
              // Skip known problematic keys
              if (['suggestions', 'metadata', 'reference', 'data', 'items'].includes(key)) {
                return null;
              }
              return `${key}: ${value}`;
            })
            .filter(entry => entry !== null) // Remove null entries
            .join(', ');
          timelineText = timelineEntries;
        }
      } else {
        timelineText = getValue(rawTimeline);
      }
      
      console.log("🔍 TIMELINE DEBUG - Processed timeline text:", timelineText);
      
      if (timelineText) {
        // Parse dates from timeline text
        const parsedDates = parseTimelineDates(timelineText);
        console.log("🔍 TIMELINE DEBUG - Parsed dates:", parsedDates);
        
        if (parsedDates.deadline) {
          form.setValue('deadline', parsedDates.deadline);
          console.log("🔍 TIMELINE DEBUG - Setting deadline:", parsedDates.deadline);
        }
        if (parsedDates.awardDate) {
          (form.setValue as any)('awardDate', parsedDates.awardDate);
          console.log("🔍 TIMELINE DEBUG - Setting award date:", parsedDates.awardDate);
        }
        
        // Set the full timeline text in timing field as well
        form.setValue('timing', timelineText);
      }
    }
    
    if (data.additionalConsiderations) {
      form.setValue('additionalConsiderations', getValue(data.additionalConsiderations));
    }
    
    // Notes field - catch-all for script examples and creative content
    if (data.fields?.notes || data.notes) {
      form.setValue('notes', getValue(data.fields?.notes || data.notes));
    }
    
    // Preserve all tag fields from the API response
    // Project Type Detection - Detect and auto-select project types based on AI analysis
    const detectedProjectTypes = detectProjectTypes(data);
    if (detectedProjectTypes.length > 0) {
      console.log("🔍 PROJECT TYPE DEBUG - Detected types:", detectedProjectTypes);
      const currentTypes = form.getValues('projectType') || [];
      const updatedTypes = [...new Set([...currentTypes, ...detectedProjectTypes])]; // Remove duplicates
      form.setValue('projectType', updatedTypes);
      console.log("🔍 PROJECT TYPE DEBUG - Updated form with types:", updatedTypes);
      fieldsUpdated++;
    } else {
      console.log("🔍 PROJECT TYPE DEBUG - No project types detected from AI extraction");
    }
    
    console.log("🔍 EXECUTION DEBUG - Just before TAG DEBUG, we made it this far!");
    console.log("🔍 TAG DEBUG - Raw data from API:", data);
    console.log("🔍 TAG DEBUG - Full data object keys:", Object.keys(data));
    console.log("🔍 TAG DEBUG - Tag fields in data:", {
      mapped_tags: data.mapped_tags,
      canonicalTags: data.canonicalTags,
      rawTagInsights: data.rawTagInsights,
      raw_tag_insights: data.raw_tag_insights
    });
    
    // The tag data comes from the AI Brief Helper component
    // We need to use the original data object that contains the tags
    setExtractedData(data);
    
    // Store uploaded files from brief extraction to process after project creation
    if (data.uploadedFiles && Array.isArray(data.uploadedFiles)) {
      console.log("🔍 UPLOAD DEBUG - Storing uploaded files from extraction:", data.uploadedFiles);
      setUploadedFilesFromExtraction(data.uploadedFiles);
    }
    
    setShowAIProcessor(false);
    
    // Provide user feedback about extraction results
    const successMessage = fieldsUpdated > 0 
      ? `Successfully populated ${fieldsUpdated} fields from your brief`
      : "Brief processed, but no specific fields were extracted. You can manually fill in the form.";
    
    toast({
      title: "Extraction completed",
      description: successMessage,
    });
    
    } catch (error) {
      console.error("🔍 HANDLE EXTRACTED DATA - Error processing extracted data:", error);
      toast({
        title: "Processing error",
        description: "There was an issue processing the extracted data. Some fields may not have been populated correctly.",
        variant: "destructive",
      });
    }
  }, [form, setExtractedData, setUploadedFilesFromExtraction, setShowAIProcessor, toast]);

  // Query to fetch existing project data when in edit mode
  const { data: existingProject, isLoading: isLoadingProject } = useQuery({
    queryKey: [API_ROUTES.PROJECT(existingProjectId || '')],
    enabled: isEditMode,
  }) as { data: any, isLoading: boolean };

  // Query to fetch project tags if in edit mode
  const { data: projectTagsData } = useQuery({
    queryKey: ['/api/projects', currentProjectId, 'tags'],
    queryFn: () => apiRequest('GET', `/api/projects/${currentProjectId}/tags`),
    enabled: isEditMode && !!currentProjectId,
  });

  // Lift briefText state to parent level to survive component remounts
  const briefTextRef = useRef('');
  const [briefText, setBriefText] = useState(() => {
    // NEVER restore from localStorage for fresh projects (when no existingProjectId)
    if (!existingProjectId) {
      console.log('🧹 PREVENTING localStorage restoration for fresh project');
      return '';
    }
    // Only restore from localStorage in edit mode
    return '';
  });
  
  // Get current user for localStorage keys
  const { data: authData } = useQuery({
    queryKey: ['/api/me'],
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
  const currentUser = (authData as any)?.user;
  
  // Global flag across ALL browser tabs using localStorage
  const draftCreationKey = `draftCreation_${currentUser?.id}`;
  const briefTextKey = `briefText_${currentUser?.id}`;
  
  // Sync brief text handler for child component and localStorage
  const handleBriefTextChange = useCallback((value: string) => {
    briefTextRef.current = value;
    setBriefText(value);
    // Persist to localStorage so it survives tab switches and component remounts
    if (typeof window !== 'undefined' && currentUser?.id && briefTextKey) {
      localStorage.setItem(briefTextKey, value);
      console.log('💾 Brief text saved to localStorage:', {
        briefTextKey,
        textLength: value.length
      });
    }
  }, [briefTextKey, currentUser?.id]);
  
  // IMMEDIATE CLEAR: Clear localStorage for fresh projects the moment we know it's not edit mode
  useEffect(() => {
    if (typeof window !== 'undefined' && currentUser?.id && briefTextKey) {
      const savedBriefText = localStorage.getItem(briefTextKey);
      
      console.log('🔍 IMMEDIATE LOCALSTORAGE CHECK:', {
        briefTextKey,
        savedBriefText: savedBriefText ? `${savedBriefText.substring(0, 50)}...` : null,
        currentUser: currentUser.id,
        isEditMode,
        existingProjectId,
        clearing: !existingProjectId
      });
      
      // Clear immediately if no existing project ID (fresh project)
      if (!existingProjectId && savedBriefText) {
        localStorage.removeItem(briefTextKey);
        console.log('🧹 IMMEDIATE CLEAR: Removed briefText from localStorage (fresh project)');
        briefTextRef.current = '';
        setBriefText('');
      } else if (existingProjectId && savedBriefText) {
        // Only restore if we have an existing project ID (edit mode)
        briefTextRef.current = savedBriefText;
        setBriefText(savedBriefText);
        console.log('✅ Brief text restored from localStorage (edit mode)');
      }
    }
  }, [briefTextKey, currentUser?.id, existingProjectId]);
  
  // Create a draft project immediately for new projects
  const createDraftProject = useMutation({
    mutationFn: async () => {
      const draftProject = {
        title: 'Untitled Project',
        description: 'Draft project created for document uploads',
        status: 'draft' as const,
        clientId: undefined // Will be set by server based on authenticated user
      };
      
      const response = await apiRequest('POST', API_ROUTES.PROJECTS, draftProject);
      return response;
    },
    onSuccess: (data) => {
      console.log(`📝 Created draft project with ID: ${data.id} for document uploads`);
      setCurrentProjectId(data.id);
      setSavedProject(data);
      setIsEditMode(true); // Switch to edit mode after draft creation
      console.log('🔍 LOCALSTORAGE SUCCESS - State updated:', {
        newProjectId: data.id,
        currentProjectId: data.id,
        timestamp: new Date().toISOString()
      });
    },
    onError: (error) => {
      console.error('Failed to create draft project:', error);
      // Reset the localStorage flag on error so user can retry
      if (typeof window !== 'undefined') {
        localStorage.removeItem(draftCreationKey);
      }
    }
  });
  
  // Create draft project ONLY ONCE across ALL browser tabs
  useLayoutEffect(() => {
    if (typeof window === 'undefined') return;
    
    const draftCreationTime = localStorage.getItem(draftCreationKey);
    const now = Date.now();
    const fiveMinutesAgo = now - (5 * 60 * 1000); // 5 minutes
    
    console.log('🔍 GLOBAL LOCALSTORAGE DRAFT CHECK:', {
      isEditMode,
      currentProjectId, 
      isPending: createDraftProject.isPending,
      draftCreationTime: draftCreationTime ? new Date(parseInt(draftCreationTime)) : null,
      isRecentCreation: draftCreationTime && parseInt(draftCreationTime) > fiveMinutesAgo,
      shouldCreate: !isEditMode && currentProjectId === 0 && (!draftCreationTime || parseInt(draftCreationTime) <= fiveMinutesAgo)
    });
    
    // Only create draft if:
    // 1. Not in edit mode
    // 2. No current project ID
    // 3. No recent draft creation (within 5 minutes) across ANY tab
    // 4. Not currently pending
    if (!isEditMode && currentProjectId === 0 && !createDraftProject.isPending) {
      if (!draftCreationTime || parseInt(draftCreationTime) <= fiveMinutesAgo) {
        console.log('🚀 LOCALSTORAGE: Creating draft project (GLOBAL COORDINATION)...');
        localStorage.setItem(draftCreationKey, now.toString());
        createDraftProject.mutate();
      } else {
        console.log('⏭️ LOCALSTORAGE: Skipping draft creation - recent creation detected');
      }
    }
  }, [isEditMode, currentProjectId, createDraftProject.isPending, draftCreationKey]);

  // Query to fetch project documents when we have a valid project ID
  const { data: projectDocuments } = useQuery({
    queryKey: ['/api/projects', currentProjectId, 'documents'],
    queryFn: () => apiRequest('GET', `/api/projects/${currentProjectId}/documents`),
    enabled: !!currentProjectId && currentProjectId > 0,
  });

  // Update project tags when data is loaded
  React.useEffect(() => {
    if (projectTagsData && Array.isArray(projectTagsData)) {
      setProjectTags(projectTagsData);
    }
  }, [projectTagsData]);

  // Update reference documents when project documents are loaded
  React.useEffect(() => {
    if (isEditMode && projectDocuments && Array.isArray(projectDocuments)) {
      const creativeDecksFromDB = projectDocuments
        .filter(doc => doc.documentType === 'creative_deck')
        .map(doc => ({
          id: doc.id.toString(),
          name: doc.fileName,
          size: doc.fileSize || 0,
          type: doc.fileType || 'application/pdf',
          thumbnail: undefined
        }));
      
      const productionDocsFromDB = projectDocuments
        .filter(doc => doc.documentType === 'schedule')
        .map(doc => ({
          id: doc.id.toString(),
          name: doc.fileName,
          size: doc.fileSize || 0,
          type: doc.fileType || 'application/pdf',
          thumbnail: undefined
        }));
      
      setCreativeDecks(creativeDecksFromDB);
      setProductionDocs(productionDocsFromDB);
    }
  }, [isEditMode, projectDocuments]);

  // Helper function to clean up "[object Object]" values from database
  const cleanObjectString = (value: string | null | undefined): string => {
    if (!value) return '';
    if (value === '[object Object]' || value === 'null' || value === 'undefined') {
      return '';
    }
    return value;
  };

  // Update form with existing project data when available
  React.useEffect(() => {
    if (isEditMode && existingProject) {
      
      // Also set the savedProject state to handle document uploads
      setSavedProject(existingProject);
      
      // Convert arrays back to strings for form display
      const creativeLinksString = existingProject.creativeLinks ? 
        existingProject.creativeLinks.join('\n') : '';
      const deliverablesString = existingProject.deliverables ? 
        existingProject.deliverables.join('\n') : '';
      
      // Format deadline properly if it exists
      let formattedDeadline = existingProject.deadline;
      if (existingProject.deadline) {
        try {
          // Ensure the deadline is in ISO format
          const deadlineDate = new Date(existingProject.deadline);
          if (!isNaN(deadlineDate.getTime())) {
            formattedDeadline = deadlineDate.toISOString();
            console.log("Loading deadline from DB:", formattedDeadline);
          }
        } catch (e) {
          console.error("Failed to parse deadline from database:", e);
        }
      }
      
      // Reset form with existing values, ensuring null values become empty strings
      // and cleaning up any "[object Object]" values from previous extractions
      form.reset({
        title: existingProject.title || '',
        description: existingProject.description || '',
        brief: cleanObjectString(existingProject.brief),
        background: cleanObjectString(existingProject.background),
        businessChallenge: cleanObjectString(existingProject.businessChallenge),
        campaignObjectives: cleanObjectString(existingProject.campaignObjectives),
        targetAudience: cleanObjectString(existingProject.targetAudience),
        keyInsights: cleanObjectString(existingProject.keyInsights),
        campaignProposition: cleanObjectString(existingProject.campaignProposition),
        toneAndManner: cleanObjectString(existingProject.toneAndManner),
        creativeDirection: cleanObjectString(existingProject.creativeDirection),
        timing: cleanObjectString(existingProject.timing),
        projectType: existingProject.projectType || [],
        location: cleanObjectString(existingProject.location),
        measurementCriteria: cleanObjectString(existingProject.measurementCriteria),
        additionalConsiderations: cleanObjectString(existingProject.additionalConsiderations),
        notes: cleanObjectString(existingProject.notes),
        budgetMin: existingProject.budgetMin || undefined,
        budgetMax: existingProject.budgetMax || undefined,
        buildRequired: existingProject.buildRequired || false,
        prelightDays: existingProject.prelightDays || undefined,
        fullProductionBid: existingProject.fullProductionBid || false,
        status: existingProject.status || 'draft',
        creativeLinksString,
        deliverablesString,
        deadline: formattedDeadline,
        projectTags: projectTags,
        rolesNeeded: existingProject.rolesNeeded || [],
        roleSelectionCompleted: Boolean(existingProject.roleSelectionCompleted),
      });
    }
  }, [isEditMode, existingProject, form, projectTags, setSavedProject]);

  const saveProject = useMutation({
    mutationFn: async (data: ProjectFormValues) => {
      // Create a simplified object with only the bare minimum fields to avoid any update issues
      const baseProjectData: Record<string, any> = {
        title: data.title || '',
        description: data.description || '',
        brief: data.brief || null,
        background: data.background || null,
        businessChallenge: data.businessChallenge || null,
        campaignObjectives: data.campaignObjectives || null,
        targetAudience: data.targetAudience || null,
        keyInsights: data.keyInsights || null,
        campaignProposition: data.campaignProposition || null,
        toneAndManner: data.toneAndManner || null,
        timing: data.timing || null,
        projectType: Array.isArray(data.projectType) ? data.projectType : [],
        location: data.location || null,
        measurementCriteria: data.measurementCriteria || null,
        additionalConsiderations: data.additionalConsiderations || null,
        notes: data.notes || null,
        
        // Boolean fields as booleans
        buildRequired: Boolean(data.buildRequired),
        fullProductionBid: Boolean(data.fullProductionBid),
        
        // Convert numeric fields
        budgetMin: data.budgetMin ? Number(data.budgetMin) : null,
        budgetMax: data.budgetMax ? Number(data.budgetMax) : null,
        prelightDays: data.prelightDays ? Number(data.prelightDays) : null,
        
        // Status field
        status: data.status || 'draft',
        
        // Role selection fields
        rolesNeeded: data.rolesNeeded || [],
        roleSelectionCompleted: Boolean(data.roleSelectionCompleted)
      };
      
      // Handle arrays for creative links and deliverables
      const projectData = {
        ...baseProjectData,
        creativeLinks: data.creativeLinksString 
          ? data.creativeLinksString
              .split('\n')
              .map(link => link.trim())
              .filter(Boolean)
          : [],
        deliverables: data.deliverablesString
          ? data.deliverablesString
              .split('\n')
              .map(item => item.trim())
              .filter(Boolean)
          : [],
      };
      
      // CRITICAL: Only exclude auto-generated timestamp fields
      // but DO include user-editable date fields like deadline
      if (isEditMode) {
        // Only exclude auto timestamps, not user-editable deadline
        delete (projectData as any).createdAt;
        delete (projectData as any).updatedAt;
        
        // Handle deadline for updates - send as string
        if (data.deadline) {
          try {
            // Make sure we send an ISO-formatted date - server expects this format
            if (typeof data.deadline === 'string') {
              if (data.deadline.includes('T')) {
                // Already in ISO format
                (projectData as any).deadline = data.deadline;
              } else {
                // It's a date string but not ISO format (like from date input)
                const dateObj = new Date(data.deadline);
                if (!isNaN(dateObj.getTime())) {
                  (projectData as any).deadline = dateObj.toISOString();
                } else {
                  (projectData as any).deadline = null;
                }
              }
            } else {
              // It's already a Date object
              (projectData as any).deadline = new Date(data.deadline).toISOString();
            }
            console.log("Using deadline for update:", (projectData as any).deadline);
          } catch (e) {
            console.error("Error formatting deadline:", e);
            (projectData as any).deadline = null;
          }
        } else {
          // If deadline is empty or null in the form, set it to null in the database
          (projectData as any).deadline = null;
        }
      } 
      // For create operations 
      else if (data.deadline) {
        try {
          // Standardize date format to ISO string which the server can parse
          const dateObj = new Date(data.deadline);
          if (!isNaN(dateObj.getTime())) {
            (projectData as any).deadline = dateObj.toISOString();
            console.log("Using deadline from form data:", (projectData as any).deadline);
          } else {
            console.warn("Invalid date format received, setting to null");
            (projectData as any).deadline = null;
          }
        } catch (e) {
          console.error("Error parsing deadline date:", e);
          (projectData as any).deadline = null;
        }
      }
      
      // Add reference documents to the project data
      const submissionData = {
        ...projectData,
        creativeDecks: creativeDecks.map(doc => ({
          name: doc.name,
          url: `/uploads/${doc.id}`, // Use the uploaded file path
          size: doc.size,
          type: doc.type
        })),
        productionDocs: productionDocs.map(doc => ({
          name: doc.name,
          url: `/uploads/${doc.id}`, // Use the uploaded file path
          size: doc.size,
          type: doc.type
        }))
      };
      
      console.log('Submitting data:', submissionData);
      
      try {
        let responseData;
        if (isEditMode) {
          // Update existing project
          responseData = await apiRequest('PUT', API_ROUTES.PROJECT(currentProjectId?.toString() || ''), submissionData);
        } else {
          // Create new project
          responseData = await apiRequest('POST', API_ROUTES.PROJECTS, submissionData);
        }
        
        // Handle saving tags after project is created/updated
        if (projectTags.length > 0) {
          try {
            // First, remove all existing tags for the project
            await apiRequest(
              'DELETE',
              `/api/projects/${responseData.id}/tags`
            );
            
            // Then add each tag
            for (const tag of projectTags) {
              await apiRequest(
                'POST',
                `/api/projects/${responseData.id}/tags`,
                { tagId: tag.id }
              );
            }
          } catch (tagError) {
            console.error('Error saving project tags:', tagError);
            // Don't fail the whole operation if tags fail
          }
        }
        
        return responseData;
      } catch (error) {
        console.error('API request error:', error);
        throw error;
      }
    },
    onSuccess: async (data) => {
      // Set the saved project in state so we can use it for document uploads
      setSavedProject(data);
      
      // Process uploaded files from brief extraction if this is a new project
      if (!isEditMode && uploadedFilesFromExtraction.length > 0) {
        console.log("🔍 UPLOAD DEBUG - Processing uploaded files after project creation:", {
          projectId: data.id,
          files: uploadedFilesFromExtraction
        });
        
        try {
          const response = await apiRequest('POST', `/api/projects/process-documents`, {
            projectId: data.id,
            uploadedFiles: uploadedFilesFromExtraction
          });
          
          console.log("🔍 UPLOAD DEBUG - Documents processed successfully:", response);
          
          // Clear the uploaded files from state after processing
          setUploadedFilesFromExtraction([]);
          
          // Invalidate project query to refresh document list
          queryClient.invalidateQueries({ queryKey: ['/api/projects', data.id, 'documents'] });
        } catch (error) {
          console.error("Failed to process uploaded documents:", error);
          // Don't show error to user - documents are already extracted, this is just for storage
        }
      }
      
      toast({
        title: isEditMode ? 'Project Updated' : 'Project Created',
        description: isEditMode 
          ? 'Your project has been updated successfully.' 
          : 'Your project has been created successfully.',
      });
      // Invalidate all relevant queries
      queryClient.invalidateQueries({ queryKey: [API_ROUTES.PROJECTS] });
      queryClient.invalidateQueries({ queryKey: [API_ROUTES.PROJECT(data.id)] });
      queryClient.invalidateQueries({ queryKey: ['/api/projects', data.id, 'tags'] });
      queryClient.invalidateQueries({ queryKey: ['/api/tags'] });
      queryClient.invalidateQueries({ queryKey: ['/api/client/dashboard'] });
      setLocation(`/projects/${data.id}`);
    },
    onError: (error: any) => {
      // Try to extract a meaningful error message
      let errorMessage = '';
      
      if (error instanceof Error) {
        errorMessage = error.message;
      } else if (typeof error === 'string') {
        errorMessage = error;
      } else if (error && typeof error === 'object') {
        errorMessage = error.message || JSON.stringify(error);
      }
      
      toast({
        title: 'Error',
        description: isEditMode 
          ? `Failed to update project: ${errorMessage}` 
          : `Failed to create project: ${errorMessage}`,
        variant: 'destructive',
      });
      console.error(`Error ${isEditMode ? 'updating' : 'creating'} project:`, error);
    },
  });

  const onSubmit = (values: ProjectFormValues) => {
    console.log('Form submitted with values:', values);
    try {
      // Sanitize all form values to ensure no objects are passed as strings
      const sanitizedValues = Object.keys(values).reduce((acc, key) => {
        const value = (values as any)[key];
        
        // Handle specific field types that should remain as-is
        if (key === 'projectTags' || key === 'rolesNeeded' || key === 'deliverables' || key === 'creativeLinks') {
          acc[key] = value; // Keep arrays as arrays
        } else if (key === 'budgetMin' || key === 'budgetMax' || key === 'prelightDays') {
          acc[key] = value; // Keep numbers as numbers
        } else if (key === 'buildRequired' || key === 'fullProductionBid' || key === 'roleSelectionCompleted') {
          acc[key] = value; // Keep booleans as booleans
        } else {
          // Convert all other fields to strings using our getValue utility
          acc[key] = getValue(value);
        }
        
        return acc;
      }, {} as any);
      
      console.log('Sanitized form values:', sanitizedValues);
      
      // Include reference documents in submission
      const projectData = {
        ...sanitizedValues,
        creativeDecks,
        productionDocs
      };
      saveProject.mutate(projectData);
    } catch (error) {
      console.error('Error submitting form:', error);
      toast({
        title: 'Error',
        description: 'Failed to submit form. See console for details.',
        variant: 'destructive',
      });
    }
  };

  // Show loading state when in edit mode and data is being fetched
  if (isEditMode && isLoadingProject) {
    return (
      <div className="container py-10 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-10 w-10 animate-spin mx-auto mb-4" />
          <h2 className="text-xl">Loading project data...</h2>
        </div>
      </div>
    );
  }

  // Removed legacy step navigation functions

  return (
    <div className="container py-10">
      <div className="mb-8">
        <p className="text-muted-foreground">
          {isEditMode 
            ? 'Update your project details' 
            : 'Enter the details of your project to find the perfect director'
          }
        </p>
      </div>
      
      {/* Removed legacy step progress indicator */}

      {/* Action buttons at top of form */}
      <div className="w-full mb-6">
        <div className="flex flex-col sm:flex-row gap-3 justify-end">
          {/* When editing a draft project, show submit for review button */}
          {isEditMode && existingProject?.status === 'draft' && (
            <Button 
              type="button"
              onClick={async () => {
                const formData = form.getValues();
                
                // Check if title is still "Untitled Project"
                if (formData.title === 'Untitled Project') {
                  // Set error on title field
                  form.setError('title', {
                    type: 'manual',
                    message: 'Please give your project a unique name'
                  });
                  
                  // Scroll to title field
                  const titleElement = document.querySelector('input[name="title"]');
                  if (titleElement) {
                    titleElement.scrollIntoView({ 
                      behavior: 'smooth', 
                      block: 'center' 
                    });
                    (titleElement as HTMLElement).focus();
                  }
                  
                  toast({
                    title: "Project Name Required",
                    description: "Please give your project a unique name before submitting.",
                    variant: "destructive",
                  });
                  
                  return;
                }
                
                saveProject.mutate({
                  ...formData,
                  status: 'pending_review'
                });
              }}
              disabled={saveProject.isPending}
            >
              {saveProject.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Submitting...
                </>
              ) : (
                'Submit for Review'
              )}
            </Button>
          )}
          
          {/* When creating a new project, offer both save as draft and submit for review options */}
          {!isEditMode && (
            <>
              <Button 
                type="button"
                variant="outline"
                onClick={() => {
                  const formData = form.getValues();
                  saveProject.mutate({
                    ...formData,
                    status: 'draft' as const
                  });
                }}
                disabled={saveProject.isPending}
              >
                {saveProject.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  'Save as Draft'
                )}
              </Button>
              <Button 
                type="button"
                onClick={async () => {
                  console.log("🔍 Top Submit for Review clicked - validating form...");
                  const formData = form.getValues();
                  console.log("🔍 Form data:", formData);
                  
                  // Check if title is still "Untitled Project"
                  if (formData.title === 'Untitled Project') {
                    // Set error on title field
                    form.setError('title', {
                      type: 'manual',
                      message: 'Please give your project a unique name'
                    });
                    
                    // Scroll to title field
                    const titleElement = document.querySelector('input[name="title"]');
                    if (titleElement) {
                      titleElement.scrollIntoView({ 
                        behavior: 'smooth', 
                        block: 'center' 
                      });
                      (titleElement as HTMLElement).focus();
                    }
                    
                    toast({
                      title: "Project Name Required",
                      description: "Please give your project a unique name before submitting.",
                      variant: "destructive",
                    });
                    
                    return;
                  }
                  
                  try {
                    const isValid = await form.trigger();
                    console.log("🔍 Form validation result:", isValid);
                    
                    if (isValid) {
                      console.log("✅ Form valid, submitting for review...");
                      saveProject.mutate({
                        ...formData,
                        status: 'pending_review' as const
                      }, {
                        onSuccess: () => {
                          toast({
                            title: "Success", 
                            description: "Project submitted for review successfully!",
                          });
                          setLocation('/projects');
                        },
                        onError: (error) => {
                          console.error("❌ Submit for review failed:", error);
                          toast({
                            title: "Error",
                            description: "Failed to submit project for review. Please try again.",
                            variant: "destructive",
                          });
                        }
                      });
                    } else {
                      console.log("❌ Form validation failed");
                      const errors = form.formState.errors;
                      console.log("🔍 Form errors:", errors);
                      toast({
                        title: "Validation Error",
                        description: "Please fill in all required fields before submitting.",
                        variant: "destructive",
                      });
                    }
                  } catch (error) {
                    console.error("❌ Form validation error:", error);
                  }
                }}
                disabled={saveProject.isPending}
              >
                {saveProject.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Submitting...
                  </>
                ) : (
                  'Submit for Review'
                )}
              </Button>
            </>
          )}
          
          {/* When editing a project that's not in draft status */}
          {isEditMode && existingProject?.status !== 'draft' && (
            <Button 
              type="button"
              onClick={() => {
                const formData = form.getValues();
                saveProject.mutate(formData);
              }}
              disabled={saveProject.isPending}
            >
              {saveProject.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Updating...
                </>
              ) : (
                'Update Project'
              )}
            </Button>
          )}
        </div>
      </div>

      <div className="w-full">
        <div>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
              {/* Document upload section - available in both create and edit modes */}
              {form && (
                <div className="space-y-6">
                  <SpotBriefHelper 
                    onExtractedData={handleExtractedData} 
                    projectId={currentProjectId}
                    briefText={briefText}
                    onBriefTextChange={handleBriefTextChange}
                  />
                  
                  {/* REMOVED: Old test button for debugging - no longer needed */}
                </div>
              )}
              
              {/* Reference document uploaders - only in edit mode when we have a valid projectId */}
              {isEditMode && currentProjectId && (
                <div className="space-y-6">
                  <CreativeDecksUploader 
                    onDocumentsChange={setCreativeDecks}
                    documents={creativeDecks}
                    projectId={currentProjectId}
                  />
                  <ProductionRequirementsUploader 
                    onDocumentsChange={setProductionDocs}
                    documents={productionDocs}
                    projectId={currentProjectId}
                  />
                </div>
              )}
              
              <Card>
                <CardHeader>
                  <CardTitle>Basic Information</CardTitle>
                  <CardDescription>
                    Provide the essential details about your project
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <FormField
                    control={form.control}
                    name="title"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Project Title</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g., Summer Campaign Commercial" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="description"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Short Description</FormLabel>
                        <FormControl>
                          <Textarea 
                            placeholder="A brief summary of your project (1-2 sentences)" 
                            {...field} 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="projectType"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Project Type</FormLabel>
                        <FormControl>
                          <ProjectTypeSelector
                            selectedTypes={field.value || []}
                            onChange={field.onChange}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="location"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Shooting Location</FormLabel>
                          <FormControl>
                            <Input placeholder="e.g., New York, NY" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="deadline"
                      render={({ field }) => (
                        <FormItem className="flex flex-col">
                          <FormLabel>Project Deadline</FormLabel>
                          <FormControl>
                            <div className="relative">
                              <Input 
                                type="date" 
                                {...field} 
                                value={field.value ? 
                                  // Convert to YYYY-MM-DD format needed by input[type="date"]
                                  new Date(field.value).toISOString().split('T')[0] 
                                  : ''
                                }
                                onChange={(e) => {
                                  const value = e.target.value;
                                  if (value) {
                                    // For date fields, we'll store as ISO string and handle parsing
                                    // on the server side. This is more reliable across timezones.
                                    field.onChange(value);
                                  } else {
                                    field.onChange('');
                                  }
                                }}
                              />
                            </div>
                          </FormControl>
                          {field.value && (
                            <div className="text-xs text-muted-foreground mt-1">
                              Selected: {field.value ? field.value : 'No date set'}
                            </div>
                          )}
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </CardContent>
              </Card>

              {/* Role Selection Card */}
              <Card>
                <CardHeader>
                  <CardTitle>Team Roles Needed</CardTitle>
                  <CardDescription>
                    Select which creative professionals you need for this project
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <FormField
                    control={form.control}
                    name="rolesNeeded"
                    render={({ field }) => (
                      <FormItem>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                          {[
                            { value: "director", label: "Director", description: "Commercial & content direction" },
                            { value: "photographer", label: "Photographer", description: "Photography & stills" },
                            { value: "editor", label: "Editor", description: "Post-production & editing" },
                            { value: "creator", label: "Creator", description: "Content creation & social" }
                          ].map((role) => (
                            <div key={role.value} className="relative">
                              <label className="flex flex-col items-start space-y-2 p-4 border rounded-lg cursor-pointer hover:bg-gray-50 has-[:checked]:bg-blue-50 has-[:checked]:border-blue-300">
                                <div className="flex items-center space-x-2">
                                  <Checkbox
                                    checked={field.value?.includes(role.value) || false}
                                    onCheckedChange={(checked) => {
                                      const currentRoles = field.value || [];
                                      if (checked) {
                                        field.onChange([...currentRoles, role.value]);
                                      } else {
                                        field.onChange(currentRoles.filter((r: string) => r !== role.value));
                                      }
                                      // Mark role selection as completed when user interacts
                                      form.setValue("roleSelectionCompleted", true);
                                    }}
                                  />
                                  <span className="font-medium">{role.label}</span>
                                </div>
                                <span className="text-sm text-muted-foreground text-left">
                                  {role.description}
                                </span>
                              </label>
                            </div>
                          ))}
                        </div>
                        <FormDescription className="mt-4">
                          Select all roles you need for your project. This helps us match you with the right talent.
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Project Tags</CardTitle>
                  <CardDescription>
                    Select tags that best describe your project's style, industry, and requirements
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <FormField
                      control={form.control}
                      name="projectTags"
                      render={({ field }) => (
                        <FormItem>
                          <FormControl>
                            <div className="w-full">
                              <TagSelectorUI 
                                projectTags={projectTags}
                                setProjectTags={(tags) => {
                                  setProjectTags(tags);
                                  form.setValue('projectTags', tags);
                                }}
                                allTags={allTags}
                                projectId={currentProjectId || 0}
                                saveProject={saveProject}
                                aiSuggestedTags={aiSuggestedTags}
                              />
                            </div>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Creative Brief Overview</CardTitle>
                  <CardDescription>
                    Provide an overview of your creative brief
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <FormField
                    control={form.control}
                    name="brief"
                    render={({ field }) => (
                      <FormItem>
                        <div className="flex items-center justify-between">
                          <FormLabel>Brief Summary</FormLabel>
                          <FieldEnhancementButton
                            projectId={currentProjectId || 0}
                            fieldKey="brief"
                            currentValue={field.value || ''}
                            onValueChange={(newValue) => {
                              field.onChange(newValue);
                              // Don't auto-save when AI enhancement is used - let user save manually
                              toast({
                                title: "Field Enhanced",
                                description: "Brief has been enhanced with AI suggestions. Remember to save your changes.",
                                variant: "default"
                              });
                            }}
                            size="sm"
                            variant="outline"
                          />
                        </div>
                        <FormControl>
                          <Textarea 
                            placeholder="Provide a general overview of your brief" 
                            className="min-h-[120px]"
                            {...field} 
                          />
                        </FormControl>
                        <FormDescription>
                          This will be the main summary of your brief that directors will see first.
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="background"
                    render={({ field }) => (
                      <FormItem>
                        <div className="flex items-center justify-between">
                          <FormLabel>Background</FormLabel>
                          <FieldEnhancementButton
                            projectId={currentProjectId || 0}
                            fieldKey="background"
                            currentValue={field.value || ''}
                            onValueChange={(newValue) => {
                              field.onChange(newValue);
                              // Don't auto-save when AI enhancement is used - let user save manually
                              toast({
                                title: "Field Enhanced",
                                description: "Background has been enhanced with AI suggestions. Remember to save your changes.",
                                variant: "default"
                              });
                            }}
                            size="sm"
                            variant="outline"
                          />
                        </div>
                        <FormControl>
                          <Textarea 
                            placeholder="Provide relevant company/brand background" 
                            {...field} 
                          />
                        </FormControl>
                        <FormDescription>
                          Include company information, brand values, and relevant history.
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader>
                  <CardTitle>Campaign Details</CardTitle>
                  <CardDescription>
                    Define the goals and specifics of your campaign
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <FormField
                    control={form.control}
                    name="businessChallenge"
                    render={({ field }) => (
                      <FormItem>
                        <div className="flex items-center justify-between">
                          <FormLabel>Business Challenge</FormLabel>
                          <FieldEnhancementButton
                            projectId={currentProjectId || 0}
                            fieldKey="businessChallenge"
                            currentValue={field.value || ''}
                            onValueChange={(newValue) => {
                              field.onChange(newValue);
                              // Don't auto-save when AI enhancement is used - let user save manually
                              toast({
                                title: "Field Enhanced",
                                description: "Business Challenge has been enhanced with AI suggestions. Remember to save your changes.",
                                variant: "default"
                              });
                            }}
                            size="sm"
                            variant="outline"
                          />
                        </div>
                        <FormControl>
                          <Textarea 
                            placeholder="What business challenge does this project address?" 
                            {...field} 
                          />
                        </FormControl>
                        <FormDescription>
                          Describe the specific challenge or problem this project aims to solve.
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="campaignObjectives"
                    render={({ field }) => (
                      <FormItem>
                        <div className="flex items-center justify-between">
                          <FormLabel>Campaign Objectives</FormLabel>
                          <FieldEnhancementButton
                            projectId={currentProjectId || 0}
                            fieldKey="campaignObjectives"
                            currentValue={field.value || ''}
                            onValueChange={(newValue) => {
                              field.onChange(newValue);
                              // Don't auto-save when AI enhancement is used - let user save manually
                              toast({
                                title: "Field Enhanced",
                                description: "Campaign Objectives has been enhanced with AI suggestions. Remember to save your changes.",
                                variant: "default"
                              });
                            }}
                            size="sm"
                            variant="outline"
                          />
                        </div>
                        <FormControl>
                          <Textarea 
                            placeholder="What are the key objectives of this campaign?" 
                            {...field} 
                          />
                        </FormControl>
                        <FormDescription>
                          Define specific, measurable goals for this campaign/project.
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="targetAudience"
                    render={({ field }) => (
                      <FormItem>
                        <div className="flex items-center justify-between">
                          <FormLabel>Target Audience</FormLabel>
                          <FieldEnhancementButton
                            projectId={currentProjectId || 0}
                            fieldKey="targetAudience"
                            currentValue={field.value || ''}
                            onValueChange={(newValue) => {
                              field.onChange(newValue);
                              // Don't auto-save when AI enhancement is used - let user save manually
                              toast({
                                title: "Field Enhanced", 
                                description: "Target Audience has been enhanced with AI suggestions. Remember to save your changes.",
                                variant: "default"
                              });
                            }}
                            size="sm"
                            variant="outline"
                          />
                        </div>
                        <FormControl>
                          <Textarea 
                            placeholder="Who is this campaign's primary and secondary audience?" 
                            {...field} 
                          />
                        </FormControl>
                        <FormDescription>
                          Include demographics, psychographics, and audience insights.
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="keyInsights"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Key Insights</FormLabel>
                        <FormControl>
                          <Textarea 
                            placeholder="What key customer or market insights inform this campaign?" 
                            {...field} 
                          />
                        </FormControl>
                        <FormDescription>
                          Share research findings or observations that influenced the project direction.
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader>
                  <CardTitle>Creative Direction</CardTitle>
                  <CardDescription>
                    Define the creative approach and style for your project
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <FormField
                    control={form.control}
                    name="campaignProposition"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Campaign Proposition</FormLabel>
                        <FormControl>
                          <Textarea 
                            placeholder="What is the core proposition or message?" 
                            {...field} 
                          />
                        </FormControl>
                        <FormDescription>
                          Define the central message or value proposition of the campaign.
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="toneAndManner"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Tone and Manner</FormLabel>
                        <FormControl>
                          <Textarea 
                            placeholder="What tone, style, and approach should the director take?" 
                            {...field} 
                          />
                        </FormControl>
                        <FormDescription>
                          Describe the creative style, mood, and emotional tone of the project.
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="creativeLinksString"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Reference Links</FormLabel>
                        <FormControl>
                          <Textarea 
                            placeholder="Add one reference link per line (videos, images, websites, etc.)" 
                            {...field}
                          />
                        </FormControl>
                        <FormDescription>
                          Add one reference link per line. These can be videos, images, or other websites that inspire your vision.
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader>
                  <CardTitle>Production Requirements</CardTitle>
                  <CardDescription>
                    Specify deliverables and project timing
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <FormField
                    control={form.control}
                    name="deliverablesString"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Deliverables</FormLabel>
                        <FormControl>
                          <Textarea 
                            placeholder="List one deliverable per line (e.g., '30-second TVC', '15-second cutdown', etc.)" 
                            {...field}
                          />
                        </FormControl>
                        <FormDescription>
                          Specify all required deliverables. Add one per line.
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="timing"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Project Timeline</FormLabel>
                        <FormControl>
                          <Textarea 
                            placeholder="Describe key milestones and dates for the production" 
                            {...field}
                          />
                        </FormControl>
                        <FormDescription>
                          Include key milestone dates and the overall production schedule.
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>

              {/* Additional Materials Upload Section */}
              <Card>
                <CardHeader>
                  <CardTitle>Additional Materials</CardTitle>
                  <CardDescription>
                    Upload supporting documents like storyboards, sample scripts, schedules, and calendars
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* Project Brief PDF Upload - Available for all projects */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="text-sm font-medium">Project Brief Document</h4>
                      <Badge variant="secondary" className="text-xs">
                        PDF thumbnails auto-generated
                      </Badge>
                    </div>
                    <div className="border-2 border-dashed border-gray-300 rounded-lg p-6">
                      <div className="text-center">
                        <div className="mx-auto h-12 w-12 text-gray-400">
                          <svg className="mx-auto h-12 w-12 text-gray-400" stroke="currentColor" fill="none" viewBox="0 0 48 48" aria-hidden="true">
                            <path d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8m-12 4h.02" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        </div>
                        <div className="mt-4">
                          <label htmlFor="brief-pdf-upload" className="cursor-pointer">
                            <span className="mt-2 block text-sm font-medium text-gray-900">
                              Upload project brief PDF to auto-generate thumbnails
                            </span>
                            <span className="mt-1 block text-xs text-gray-500">
                              PDF files up to 50MB will be processed to create project thumbnails
                            </span>
                          </label>
                          <input
                            id="brief-pdf-upload"
                            name="brief-pdf-upload"
                            type="file"
                            accept=".pdf"
                            className="sr-only"
                            onChange={async (e) => {
                              const file = e.target.files?.[0];
                              if (file && file.type === 'application/pdf') {
                                try {
                                  // Trigger the same AI extraction workflow as SpotBriefHelper
                                  console.log("🔍 MANUAL PDF UPLOAD - Processing file:", file.name);
                                  
                                  const formData = new FormData();
                                  formData.append('file', file);
                                  formData.append('text', 'Manual PDF upload for thumbnail generation');
                                  formData.append('projectId', (savedProject?.id || currentProjectId || 0).toString());
                                  
                                  const response = await fetch('/api/ai/extract-brief', {
                                    method: 'POST',
                                    body: formData,
                                  });
                                  
                                  if (response.ok) {
                                    const result = await response.json();
                                    console.log("🔍 MANUAL PDF UPLOAD - Success:", result);
                                    
                                    // Store the uploaded file info for processing after project creation
                                    if (result.uploadedFiles) {
                                      setUploadedFilesFromExtraction(prev => [...prev, ...result.uploadedFiles]);
                                    }
                                    
                                    toast({
                                      title: "PDF Uploaded Successfully",
                                      description: "Project thumbnail will be generated from your PDF",
                                    });
                                  } else {
                                    throw new Error('Upload failed');
                                  }
                                } catch (error) {
                                  console.error("❌ MANUAL PDF UPLOAD - Error:", error);
                                  toast({
                                    title: "Upload Failed",
                                    description: "Failed to process PDF. Please try again.",
                                    variant: "destructive",
                                  });
                                }
                              }
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Show upload components immediately - they'll handle the project creation automatically */}
                  <CreativeDecksUploader 
                    onDocumentsChange={setCreativeDecks}
                    documents={creativeDecks}
                    projectId={savedProject?.id || currentProjectId || 0}
                    allowTempUpload={true}
                    onProjectCreated={(project) => setSavedProject(project)}
                  />
                  <ProductionRequirementsUploader 
                    onDocumentsChange={setProductionDocs}
                    documents={productionDocs}
                    projectId={savedProject?.id || currentProjectId || 0}
                    allowTempUpload={true}
                    onProjectCreated={(project) => setSavedProject(project)}
                  />
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Budget & Requirements</CardTitle>
                  <CardDescription>
                    Specify your budget range and production requirements
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="budgetMin"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Minimum Budget</FormLabel>
                          <FormControl>
                            <Input 
                              type="number" 
                              placeholder="e.g., 50000" 
                              value={field.value === 0 ? "0" : field.value || ""}
                              onChange={e => field.onChange(e.target.value ? parseInt(e.target.value) : 0)}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="budgetMax"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Maximum Budget</FormLabel>
                          <FormControl>
                            <Input 
                              type="number" 
                              placeholder="e.g., 75000" 
                              value={field.value === 0 ? "0" : field.value || ""}
                              onChange={e => field.onChange(e.target.value ? parseInt(e.target.value) : 0)}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="buildRequired"
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                          <FormControl>
                            <Checkbox
                              checked={field.value === true}
                              onCheckedChange={v => field.onChange(Boolean(v))}
                            />
                          </FormControl>
                          <div className="space-y-1 leading-none">
                            <FormLabel>Build Required</FormLabel>
                            <FormDescription>
                              Check if your project requires set building
                            </FormDescription>
                          </div>
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="fullProductionBid"
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                          <FormControl>
                            <Checkbox
                              checked={field.value === true}
                              onCheckedChange={v => field.onChange(Boolean(v))}
                            />
                          </FormControl>
                          <div className="space-y-1 leading-none">
                            <FormLabel>Full Production Bid</FormLabel>
                            <FormDescription>
                              Check if you need full production services
                            </FormDescription>
                          </div>
                        </FormItem>
                      )}
                    />
                  </div>
                  
                  <FormField
                    control={form.control}
                    name="prelightDays"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Pre-Light Days</FormLabel>
                        <FormControl>
                          <Input 
                            type="number" 
                            placeholder="e.g., 1" 
                            value={field.value === 0 ? "0" : field.value || ""}
                            onChange={e => field.onChange(e.target.value ? parseInt(e.target.value) : 0)}
                          />
                        </FormControl>
                        <FormDescription>
                          Number of days needed for pre-lighting (if applicable)
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader>
                  <CardTitle>Success Metrics & Additional Info</CardTitle>
                  <CardDescription>
                    Define how project success will be measured
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <FormField
                    control={form.control}
                    name="measurementCriteria"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Success Metrics</FormLabel>
                        <FormControl>
                          <Textarea 
                            placeholder="How will the success of this project be measured?" 
                            {...field}
                          />
                        </FormControl>
                        <FormDescription>
                          Define KPIs and how you'll measure the project's success.
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="additionalConsiderations"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Additional Considerations</FormLabel>
                        <FormControl>
                          <Textarea 
                            placeholder="Any other important details directors should know" 
                            {...field}
                          />
                        </FormControl>
                        <FormDescription>
                          Include any other relevant information, constraints, or special requirements.
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="notes"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Creative Notes & Script Examples</FormLabel>
                        <FormControl>
                          <Textarea 
                            placeholder="Script examples, creative executions, or additional creative content" 
                            {...field}
                            className="min-h-[120px]"
                          />
                        </FormControl>
                        <FormDescription>
                          Capture script examples, spot concepts, or other creative elements that don't fit in specific fields above.
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
                <CardFooter className="border-t pt-6 flex justify-between">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setLocation('/projects')}
                  >
                    Cancel
                  </Button>
                  <div className="flex gap-2">
                    {/* Show the submit for review button if editing a draft project */}
                    {isEditMode && existingProject?.status === 'draft' && (
                      <Button 
                        type="button"
                        variant="secondary"
                        onClick={() => {
                          // Submit the current form data with the status set to pending_review
                          const formData = form.getValues();
                          saveProject.mutate({
                            ...formData,
                            status: 'pending_review' as const
                          });
                        }}
                      >
                        Submit for Review
                      </Button>
                    )}
                    

                    
                    {/* When creating a new project, offer both save as draft and submit for review options */}
                    {!isEditMode && (
                      <>
                        <Button 
                          type="submit" 
                          variant="outline"
                          disabled={saveProject.isPending}
                        >
                          {saveProject.isPending ? (
                            <>
                              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                              Saving...
                            </>
                          ) : (
                            'Save as Draft'
                          )}
                        </Button>
                        <Button 
                          type="button"
                          onClick={async () => {
                            // Submit the current form data with the status set to pending_review
                            console.log("🔍 Submit for Review clicked - validating form...");
                            const formData = form.getValues();
                            console.log("🔍 Form data:", formData);
                            
                            // Check if title is still "Untitled Project"
                            if (formData.title === 'Untitled Project') {
                              // Set error on title field
                              form.setError('title', {
                                type: 'manual',
                                message: 'Please give your project a unique name'
                              });
                              
                              // Scroll to title field
                              const titleElement = document.querySelector('input[name="title"]');
                              if (titleElement) {
                                titleElement.scrollIntoView({ 
                                  behavior: 'smooth', 
                                  block: 'center' 
                                });
                                (titleElement as HTMLElement).focus();
                              }
                              
                              toast({
                                title: "Project Name Required",
                                description: "Please give your project a unique name before submitting.",
                                variant: "destructive",
                              });
                              
                              return;
                            }
                            
                            try {
                              const isValid = await form.trigger();
                              console.log("🔍 Form validation result:", isValid);
                              
                              if (isValid) {
                                console.log("✅ Form valid, submitting for review...");
                                saveProject.mutate({
                                  ...formData,
                                  status: 'pending_review' as const
                                }, {
                                  onSuccess: () => {
                                    toast({
                                      title: "Success",
                                      description: "Project submitted for review successfully!",
                                    });
                                    setLocation('/projects');
                                  },
                                  onError: (error) => {
                                    console.error("❌ Submit for review failed:", error);
                                    toast({
                                      title: "Error",
                                      description: "Failed to submit project for review. Please try again.",
                                      variant: "destructive",
                                    });
                                  }
                                });
                              } else {
                                console.log("❌ Form validation failed");
                                const errors = form.formState.errors;
                                console.log("🔍 Form errors:", errors);
                                toast({
                                  title: "Validation Error",
                                  description: "Please fill in all required fields before submitting.",
                                  variant: "destructive",
                                });
                              }
                            } catch (error) {
                              console.error("❌ Form validation error:", error);
                            }
                          }}
                          disabled={saveProject.isPending}
                        >
                          {saveProject.isPending ? (
                            <>
                              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                              Submitting...
                            </>
                          ) : (
                            'Submit for Review'
                          )}
                        </Button>
                      </>
                    )}
                    
                    {/* When editing a project that's not in draft status */}
                    {isEditMode && existingProject?.status !== 'draft' && (
                      <Button type="submit" disabled={saveProject.isPending}>
                        {saveProject.isPending ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Updating...
                          </>
                        ) : (
                          'Update Project'
                        )}
                      </Button>
                    )}
                  </div>
                </CardFooter>
              </Card>
            </form>
          </Form>
          
          {/* Document upload section - shown when we have a valid project ID */}
          {currentProjectId > 0 && (
            <Card className="mt-8">
              <CardHeader>
                <CardTitle>Project Documents</CardTitle>
                <CardDescription>
                  Upload documents related to your project such as briefs, decks, mood boards, and references
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="border-b pb-6">
                  <h3 className="text-lg font-medium mb-3">Add More Documents/References</h3>
                  <DocumentUpload 
                    projectId={currentProjectId || 0} 
                  />
                </div>
                
                <div>
                  <h3 className="text-lg font-medium mb-3">All Project Documents</h3>
                  <ProjectDocumentList 
                    projectId={currentProjectId || 0}
                  />
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
};

// Wrap the CreateProjectPage with ClientLayout to ensure the sidebar is visible
import ClientLayout from "@/components/client/layout";

function WrappedCreateProjectPage() {
  return (
    <ClientLayout title="Create New Project">
      <CreateProjectPage />
    </ClientLayout>
  );
}

export default WrappedCreateProjectPage;