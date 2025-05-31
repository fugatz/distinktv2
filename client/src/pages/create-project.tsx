import React, { useState, useEffect, useCallback, useRef } from 'react';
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
import { insertProjectSchema, ProjectDocument } from '@shared/schema';
import { Loader2, FileText, Upload, ChevronLeft, ChevronRight } from 'lucide-react';
import { TagSelector } from '@/components/tags/tag-selector';
import { useTags, type Tag } from '@/hooks/use-tags';
import { DocumentUpload, ProjectDocumentList } from '@/components/project/document-upload';
import { ProjectTypeSelector } from '@/components/selectors/project-type-selector';
import { AIBriefHelper } from '@/components/project/ai-brief-helper';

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
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="border rounded-lg p-4 h-full">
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
              {/* Dynamically get all unique categories from project tags */}
              {Array.from(new Set(projectTags.map(tag => tag.category || 'Uncategorized'))).map((category) => {
                const tagsInCategory = projectTags.filter(tag => 
                  (tag.category || 'Uncategorized') === category
                );
                
                const getCategoryDescription = (cat: string) => {
                  const lowerCat = cat.toLowerCase();
                  if (lowerCat.includes('curator') || lowerCat.includes('staff') || lowerCat.includes('curated')) {
                    return 'This tag is applied by our staff to certain director profiles, the AI has identified this as a good match for your brief';
                  } else if (lowerCat.includes('style') || lowerCat.includes('ai') || lowerCat.includes('identified')) {
                    return 'This is what the AI has identified based on your brief';
                  } else if (lowerCat.includes('self') || lowerCat.includes('director') || lowerCat.includes('personal')) {
                    return 'This is a tag a director has added to their profile and the AI uses this to look for directors who have added this tag';
                  } else {
                    return 'Tags that help match your project with suitable directors';
                  }
                };

                return (
                  <div key={category} className="space-y-2">
                    <div className="space-y-1">
                      <h4 className="text-sm font-medium capitalize">{category}</h4>
                      <p className="text-xs text-muted-foreground">{getCategoryDescription(category)}</p>
                    </div>
                    
                    <div className="flex flex-wrap gap-2">
                      {tagsInCategory.map((tag) => (
                        <div 
                          key={tag.id} 
                          className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-sm
                          bg-gray-100 text-gray-800 border border-gray-300"
                        >
                          <span>{tag.name}</span>
                          <button
                            type="button"
                            onClick={() => {
                              const updatedTags = projectTags.filter(t => t.id !== tag.id);
                              setProjectTags(updatedTags);
                              
                              // Remove the tag via API if project exists
                              if (projectId > 0) {
                                try {
                                  apiRequest(
                                    "DELETE", 
                                    `/api/projects/${projectId}/tags/${tag.id}`
                                  );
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
        
        <div className="border rounded-lg p-4 h-full">
          <h3 className="text-lg font-medium mb-2">Available Tags</h3>
          <p className="text-sm text-muted-foreground mb-4">
            Click tags to add them to your project
          </p>
          
          <div className="space-y-6">
            {/* AI Suggestions Section */}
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
              <h4 className="text-sm font-medium">Current Tags</h4>
              
              {["style", "industry", "deliverable", "budget"].map((category) => {
                // Get available tags that aren't already selected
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
                            // Add tag to local state
                            setProjectTags([...projectTags, tag]);
                            
                            // Add tag via API if project exists
                            if (projectId > 0) {
                              try {
                                apiRequest(
                                  "POST", 
                                  `/api/projects/${projectId}/tags`, 
                                  { tagId: tag.id }
                                );
                              } catch (error) {
                                console.error("Failed to add tag:", error);
                              }
                            }
                          }}
                          className="rounded-full px-3 py-1 text-sm border 
                            border-gray-300 text-gray-800 bg-white hover:bg-gray-50"
                        >
                          {tag.name}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
            
            {/* Create New Tag button */}
            <div className="flex justify-end mt-4">
              <Button 
                type="button"
                variant="outline" 
                onClick={() => {
                  // Dialog for creating new tag would go here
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
            'Save Project'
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
  deadline: z.string().optional(),
  creativeLinksString: z.string().optional(),
  status: z.enum(["draft", "pending_review", "matching", "shortlisting", "selection", "completed", "cancelled"], {
    required_error: "Please select a project status",
  }).default("draft"),
  
  // Tags
  projectTags: z.array(z.any()).optional(),
});

type ProjectFormValues = z.infer<typeof projectFormSchema>;

const CreateProjectPage: React.FC = () => {
  const [location, setLocation] = useLocation();
  const params = useParams<{ id: string }>();
  const projectId = params?.id ? parseInt(params.id) : 0;
  const isEditMode = Boolean(projectId);
  const { toast } = useToast();
  
  // State for managing project tags
  const [projectTags, setProjectTags] = useState<Tag[]>([]);
  const [savedProject, setSavedProject] = useState<any>(null);
  
  // State for tracking the current step in the multi-step form
  const [currentStep, setCurrentStep] = useState(1);
  const totalSteps = 5;
  
  // AI document processing state
  const [showAIProcessor, setShowAIProcessor] = useState(false);
  const [extractedData, setExtractedData] = useState<any>(null);
  
  // Handle AI extracted data - Use useRef to ensure callback persists across re-renders
  const handleExtractedDataRef = useRef<((data: any) => void) | null>(null);
  
  const handleExtractedData = (data: any) => {
    console.log("🔍 FORM MAPPING DEBUG - handleExtractedData called with:", data);
    
    // Helper function to safely extract values from AI response
    const getValue = (field: any) => {
      if (!field) return '';
      return field.value || field;
    };

    const getArrayValue = (field: any) => {
      if (!field) return [];
      const value = field.value || field;
      return Array.isArray(value) ? value : [value];
    };

    // Update form with extracted data
    if (data.fields?.title || data.title) {
      form.setValue('title', getValue(data.fields?.title || data.title));
    }
    if (data.fields?.description || data.description) {
      form.setValue('description', getValue(data.fields?.description || data.description));
    }
    // Handle Brief Summary - populate the brief field with AI-generated summary
    if (data.fields?.briefSummary || data.briefSummary) {
      form.setValue('brief', getValue(data.fields?.briefSummary || data.briefSummary));
    }
    if (data.fields?.background || data.background) {
      form.setValue('background', getValue(data.fields?.background || data.background));
    }
    if (data.fields?.businessChallenge || data.businessChallenge) {
      form.setValue('businessChallenge', getValue(data.fields?.businessChallenge || data.businessChallenge));
    }
    if (data.fields?.campaignObjectives || data.campaignObjectives) {
      const objectives = getArrayValue(data.fields?.campaignObjectives || data.campaignObjectives);
      form.setValue('campaignObjectives', objectives.join('\n'));
    }
    if (data.fields?.targetAudience || data.targetAudience) {
      form.setValue('targetAudience', getValue(data.fields?.targetAudience || data.targetAudience));
    }
    // Handle strategic fields from enhanced AI extraction
    if (data.fields?.keyInsights || data.keyInsights) {
      form.setValue('keyInsights', getValue(data.fields?.keyInsights || data.keyInsights));
    }
    if (data.fields?.campaignProposition || data.campaignProposition) {
      form.setValue('campaignProposition', getValue(data.fields?.campaignProposition || data.campaignProposition));
    }
    if (data.fields?.toneAndManner || data.toneAndManner) {
      form.setValue('toneAndManner', getValue(data.fields?.toneAndManner || data.toneAndManner));
    }
    if (data.fields?.creativeDirection || data.creativeDirection) {
      form.setValue('creativeDirection', getValue(data.fields?.creativeDirection || data.creativeDirection));
    }
    if (data.fields?.deliverables || data.deliverables) {
      const deliverables = getArrayValue(data.fields?.deliverables || data.deliverables);
      form.setValue('deliverablesString', deliverables.join('\n'));
    }
    if (data.fields?.timeline || data.timing) {
      form.setValue('timing', getValue(data.fields?.timeline || data.timing));
    }
    // Enhanced budget handling with detailed debugging
    console.log("🔍 BUDGET DEBUG - Full data object:", data);
    console.log("🔍 BUDGET DEBUG - Budget field specifically:", data.fields?.budget);
    console.log("🔍 BUDGET DEBUG - Budget at top level:", { budget: data.budget, budgetMin: data.budgetMin, budgetMax: data.budgetMax });
    
    if (data.fields?.budget || data.budget || data.budgetMin || data.budgetMax) {
      const budget = data.fields?.budget || data.budget || {};
      // Handle both old format (budget.value.min) and new enhanced format (budget.min)
      const budgetMin = budget.min || budget.value?.min || data.budgetMin;
      const budgetMax = budget.max || budget.value?.max || data.budgetMax;
      
      console.log("🔍 BUDGET DEBUG - Extracted values:", { budgetMin, budgetMax });
      
      if (budgetMin && budgetMin > 0) {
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
    if (data.additionalConsiderations) {
      form.setValue('additionalConsiderations', getValue(data.additionalConsiderations));
    }
    

    
    // Preserve all tag fields from the API response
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
    
    setShowAIProcessor(false);
  };
  
  // Get all available tags
  const { tags: allTags = [], isLoadingTags, tagsError } = useTags();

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
        
        // Create new tags for any that don't exist yet
        if (tagsToCreate.length > 0) {
          console.log("🔍 TAG DEBUG - Creating new tags:", tagsToCreate);
          tagsToCreate.forEach(async (tagName: string) => {
            try {
              console.log(`🔍 TAG DEBUG - API call to create tag: ${tagName}`);
              const newTagResponse = await apiRequest("POST", "/api/tags", {
                name: tagName,
                category: "style",
                type: "style",
                description: `Auto-detected creative tag: ${tagName}`
              });
              
              if (!newTagResponse.ok) {
                console.error(`🔍 TAG DEBUG - Failed to create tag ${tagName}:`, newTagResponse.status, newTagResponse.statusText);
                return;
              }
              
              const newTag = await newTagResponse.json();
              console.log(`🔍 TAG DEBUG - New tag created:`, newTag);
              
              // Add new tag to project tags
              setProjectTags(prev => {
                if (!prev.some(pt => pt.id === newTag.id)) {
                  console.log(`🔍 TAG DEBUG - Adding newly created tag: ${newTag.name}`);
                  const updatedTags = [...prev, newTag];
                  console.log("🔍 TAG DEBUG - Project tags after adding new tag:", updatedTags.map(t => t.name));
                  return updatedTags;
                } else {
                  console.log(`🔍 TAG DEBUG - New tag already exists in project: ${newTag.name}`);
                  return prev;
                }
              });
            } catch (error) {
              console.error(`🔍 TAG DEBUG - Error creating tag "${tagName}":`, error);
            }
          });
        } else {
          console.log("🔍 TAG DEBUG - No new tags to create");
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
    deadline: '',
    creativeLinksString: '',
    status: 'draft'
  };

  const form = useForm<ProjectFormValues>({
    resolver: zodResolver(projectFormSchema),
    defaultValues,
  });

  // Query to fetch existing project data when in edit mode
  const { data: existingProject, isLoading: isLoadingProject } = useQuery({
    queryKey: [API_ROUTES.PROJECT(projectId || '')],
    enabled: isEditMode,
  });

  // Query to fetch project tags if in edit mode
  const { data: projectTagsData } = useQuery({
    queryKey: ['/api/projects', projectId, 'tags'],
    queryFn: () => apiRequest('GET', `/api/projects/${projectId}/tags`),
    enabled: isEditMode && !!projectId,
  });

  // Update project tags when data is loaded
  React.useEffect(() => {
    if (projectTagsData && Array.isArray(projectTagsData)) {
      setProjectTags(projectTagsData);
    }
  }, [projectTagsData]);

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
      
      // Reset form with existing values
      form.reset({
        ...existingProject,
        creativeLinksString,
        deliverablesString,
        deadline: formattedDeadline,
        projectTags: projectTags,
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
        projectType: data.projectType || null,
        location: data.location || null,
        measurementCriteria: data.measurementCriteria || null,
        additionalConsiderations: data.additionalConsiderations || null,
        
        // Boolean fields as booleans
        buildRequired: Boolean(data.buildRequired),
        fullProductionBid: Boolean(data.fullProductionBid),
        
        // Convert numeric fields
        budgetMin: data.budgetMin ? Number(data.budgetMin) : null,
        budgetMax: data.budgetMax ? Number(data.budgetMax) : null,
        prelightDays: data.prelightDays ? Number(data.prelightDays) : null,
        
        // Status field
        status: data.status || 'draft'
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
        delete projectData.createdAt;
        delete projectData.updatedAt;
        
        // Handle deadline for updates - send as string
        if (data.deadline) {
          try {
            // Make sure we send an ISO-formatted date - server expects this format
            if (typeof data.deadline === 'string') {
              if (data.deadline.includes('T')) {
                // Already in ISO format
                projectData.deadline = data.deadline;
              } else {
                // It's a date string but not ISO format (like from date input)
                const dateObj = new Date(data.deadline);
                if (!isNaN(dateObj.getTime())) {
                  projectData.deadline = dateObj.toISOString();
                } else {
                  projectData.deadline = null;
                }
              }
            } else {
              // It's already a Date object
              projectData.deadline = new Date(data.deadline).toISOString();
            }
            console.log("Using deadline for update:", projectData.deadline);
          } catch (e) {
            console.error("Error formatting deadline:", e);
            projectData.deadline = null;
          }
        } else {
          // If deadline is empty or null in the form, set it to null in the database
          projectData.deadline = null;
        }
      } 
      // For create operations 
      else if (data.deadline) {
        try {
          // Standardize date format to ISO string which the server can parse
          const dateObj = new Date(data.deadline);
          if (!isNaN(dateObj.getTime())) {
            projectData.deadline = dateObj.toISOString();
            console.log("Using deadline from form data:", projectData.deadline);
          } else {
            console.warn("Invalid date format received, setting to null");
            projectData.deadline = null;
          }
        } catch (e) {
          console.error("Error parsing deadline date:", e);
          projectData.deadline = null;
        }
      }
      
      console.log('Submitting data:', projectData);
      
      try {
        let responseData;
        if (isEditMode) {
          // Update existing project
          responseData = await apiRequest('PUT', API_ROUTES.PROJECT(projectId || ''), projectData);
        } else {
          // Create new project
          responseData = await apiRequest('POST', API_ROUTES.PROJECTS, projectData);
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
    onSuccess: (data) => {
      // Set the saved project in state so we can use it for document uploads
      setSavedProject(data);
      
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
      saveProject.mutate(values);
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

  // Helper functions for the multi-step form
  const nextStep = () => {
    if (currentStep < totalSteps) {
      setCurrentStep(currentStep + 1);
      window.scrollTo(0, 0);
    }
  };
  
  const prevStep = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
      window.scrollTo(0, 0);
    }
  };
  
  // Handle partial save before navigating to the next step
  const handlePartialSave = async () => {
    try {
      // Validate current step fields first
      const currentValues = form.getValues();
      
      // If we're in edit mode with an existing project, save the partial data
      if (projectId) {
        await saveProject.mutateAsync(currentValues);
        toast({
          title: "Progress Saved",
          description: "Your project has been saved. You can continue editing."
        });
      }
      // For new projects, only save once we reach the final step
      else if (currentStep === totalSteps) {
        await saveProject.mutateAsync(currentValues);
      }
      
      // Proceed to next step if not on the last step
      if (currentStep < totalSteps) {
        nextStep();
      }
    } catch (error) {
      console.error("Error saving partial data:", error);
      toast({
        title: "Error",
        description: "Failed to save your progress. Please try again.",
        variant: "destructive"
      });
    }
  };

  return (
    <div className="container py-10">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            {isEditMode ? 'Edit Project' : 'Create New Project'}
          </h1>
          <p className="text-muted-foreground mt-1">
            {isEditMode 
              ? 'Update your project details' 
              : 'Enter the details of your project to find the perfect director'
            }
          </p>
        </div>
      </div>
      
      {/* Progress indicator */}
      <div className="mb-8">
        <div className="flex justify-between mb-2">
          {Array.from({ length: totalSteps }).map((_, index) => (
            <div
              key={index}
              className={`text-sm font-medium ${
                currentStep >= index + 1 ? "text-primary" : "text-muted-foreground"
              }`}
            >
              Step {index + 1}
            </div>
          ))}
        </div>
        <div className="w-full bg-gray-200 rounded-full h-2.5">
          <div
            className="bg-primary h-2.5 rounded-full transition-all duration-300"
            style={{ width: `${(currentStep / totalSteps) * 100}%` }}
          ></div>
        </div>
        <div className="flex justify-between mt-2">
          <div className="text-sm font-medium text-primary">
            {currentStep === 1 && "Basic Information"}
            {currentStep === 2 && "Project Brief"}
            {currentStep === 3 && "Creative Direction"}
            {currentStep === 4 && "Budget & Production"}
            {currentStep === 5 && "Tags & Documents"}
          </div>
          <div className="text-sm text-muted-foreground">
            Step {currentStep} of {totalSteps}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
              {/* AI Brief Helper - Always render to maintain callback reference */}
              {currentStep === 1 && !isEditMode && (
                <AIBriefHelper onExtractedData={handleExtractedDataRef.current || handleExtractedData} />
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
                                projectId={projectId}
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
                        <FormLabel>Brief Summary</FormLabel>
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
                        <FormLabel>Background</FormLabel>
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
                        <FormLabel>Business Challenge</FormLabel>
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
                        <FormLabel>Campaign Objectives</FormLabel>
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
                        <FormLabel>Target Audience</FormLabel>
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
                            status: 'pending_review'
                          });
                        }}
                      >
                        Submit for Review
                      </Button>
                    )}
                    
                    {/* Development testing button - not for production */}
                    {process.env.NODE_ENV === 'development' && (
                      <Button 
                        type="button" 
                        variant="secondary"
                        onClick={() => {
                          const testValues = {
                            title: "Test Project " + Date.now(),
                            description: "This is a test project for debugging form submission",
                            brief: "Test brief content",
                            projectType: PROJECT_TYPES[0] || "Commercial",
                            status: "draft",
                            creativeLinks: [],
                            deliverables: []
                          };
                          console.log('Submitting test data:', testValues);
                          saveProject.mutate(testValues as any);
                        }}
                      >
                        Create Test Project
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
                          onClick={() => {
                            // Submit the current form data with the status set to pending_review
                            const formData = form.getValues();
                            const isValid = form.trigger();
                            isValid.then(valid => {
                              if (valid) {
                                saveProject.mutate({
                                  ...formData,
                                  status: 'pending_review'
                                });
                              }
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
          
          {/* Document upload section - only shown when in edit mode or after successful save */}
          {(isEditMode || savedProject) && (
            <Card className="mt-8">
              <CardHeader>
                <CardTitle>Project Documents</CardTitle>
                <CardDescription>
                  Upload documents related to your project such as briefs, decks, mood boards, and references
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="border-b pb-6">
                  <h3 className="text-lg font-medium mb-3">Upload New Document</h3>
                  <DocumentUpload 
                    projectId={isEditMode && existingProject?.id ? existingProject.id : (savedProject?.id || 0)} 
                  />
                </div>
                
                <div>
                  <h3 className="text-lg font-medium mb-3">Project Documents</h3>
                  <ProjectDocumentList 
                    projectId={isEditMode && existingProject?.id ? existingProject.id : (savedProject?.id || 0)}
                  />
                </div>
              </CardContent>
            </Card>
          )}
        </div>
        
        <div>
          <Card>
            <CardHeader>
              <CardTitle>How It Works</CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="space-y-2">
                <h3 className="font-medium">1. Create Your Project</h3>
                <p className="text-sm text-muted-foreground">
                  Fill out the details of your project including the brief, budget, and requirements.
                </p>
              </div>
              
              <Separator />
              
              <div className="space-y-2">
                <h3 className="font-medium">2. Match with Directors</h3>
                <p className="text-sm text-muted-foreground">
                  Our AI will match your project with the most suitable directors based on your requirements.
                </p>
              </div>
              
              <Separator />
              
              <div className="space-y-2">
                <h3 className="font-medium">3. Review Shortlist</h3>
                <p className="text-sm text-muted-foreground">
                  Review the shortlisted directors and their portfolios to find the perfect match.
                </p>
              </div>
              
              <Separator />
              
              <div className="space-y-2">
                <h3 className="font-medium">4. Select Directors</h3>
                <p className="text-sm text-muted-foreground">
                  Invite your selected directors to create treatments for your project.
                </p>
              </div>
              
              <Separator />
              
              <div className="space-y-2">
                <h3 className="font-medium">5. Review Treatments</h3>
                <p className="text-sm text-muted-foreground">
                  Review the treatments and select the winning director to produce your project.
                </p>
              </div>
            </CardContent>
          </Card>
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