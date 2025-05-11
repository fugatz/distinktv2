import { useState, useEffect, useMemo } from "react";
import { useAuth } from "@/lib/auth";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { ROUTES, API_ROUTES } from "@/lib/constants";
import { PortfolioCategory } from "@shared/schema";
import { customUrlValidation } from "@/lib/validation-utils";

import DirectorLayout from "@/components/director/layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { Loader2, Save, ArrowLeft, Tag as TagIcon, PlusCircle, X, Edit, Trash2, FileVideo, Image as ImageIcon, Download, Music, Upload, User } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";

// Define the form schema
const directProfileSchema = z.object({
  bio: z.string().optional(),
  location: z.string().optional(),
  website: customUrlValidation("Please enter a valid website domain"),
  availableForWork: z.boolean().optional(),
  experienceLevel: z.string().optional(),
  reelUrl: customUrlValidation("Please enter a valid URL for your reel"),
  gender: z.string().optional(),
  nationality: z.string().optional(),
  territories: z.string().optional(),
  dayRate: z.coerce.number().optional(),
  instagramUrl: customUrlValidation("Please enter a valid Instagram URL"),
  snapchatUrl: customUrlValidation("Please enter a valid Snapchat URL"),
  phoneNumber: z.string().optional(),
  immigrationStatus: z.string().optional(),
  // Spotify fields
  spotifyUsername: z.string().optional().or(z.literal("")),
  allowPlaylistAnalysis: z.boolean().optional(),
  // Reel metadata fields
  reelVisualStyle: z.string().optional(),
  reelTheme: z.string().optional(),
  reelMood: z.string().optional(),
  reelPacing: z.string().optional(),
  reelColorPalette: z.string().optional(),
  reelLighting: z.string().optional(),
  reelCamerawork: z.string().optional(),
  reelNarrativeElements: z.string().optional(),
  reelSoundDesign: z.string().optional(),
});

type DirectorProfileFormValues = z.infer<typeof directProfileSchema>;

// Define a type for the tag
type Tag = {
  id: number;
  name: string;
  category: string;
};

// Define a type for portfolio items
import { BudgetTier, CreativeCategory, DirectorRole, VisualStyleTag } from "@shared/schema";

type PortfolioItem = {
  id: number;
  title: string;
  description?: string;
  imageUrl?: string;
  videoUrl?: string;
  thumbnailUrl?: string;
  clientName?: string;
  year?: number;
  category?: PortfolioCategory;
  // Visual and creative metadata fields
  visualStyle?: string;
  theme?: string;
  mood?: string;
  narrativeElements?: string;
  pacing?: string;
  colorPalette?: string;
  lighting?: string;
  camerawork?: string;
  soundDesign?: string;
  // Additional metadata fields from feature request
  creativeIntent?: string;
  technicalApproach?: string;
  clientContext?: string;
  directorRole?: DirectorRole;
  budgetTier?: BudgetTier;
  productionChallenges?: string;
  creativeCategories?: CreativeCategory[];
  visualStyles?: VisualStyleTag[];
};

// Define a type for the director profile
type DirectorProfileType = { 
  id: number;
  bio?: string;
  location?: string;
  website?: string;
  availableForWork?: boolean;
  experienceLevel?: string;
  reelUrl?: string;
  reelThumbnailUrl?: string;
  photoUrl?: string;
  gender?: string;
  nationality?: string;
  territories?: string;
  dayRate?: number;
  instagramUrl?: string;
  snapchatUrl?: string;
  phoneNumber?: string;
  immigrationStatus?: string;
  portfolio?: PortfolioItem[];
  // Spotify-related fields
  spotifyUsername?: string;
  allowPlaylistAnalysis?: boolean;
  // Reel metadata fields
  reelVisualStyle?: string;
  reelTheme?: string;
  reelMood?: string;
  reelPacing?: string;
  reelColorPalette?: string;
  reelLighting?: string;
  reelCamerawork?: string;
  reelNarrativeElements?: string;
  reelSoundDesign?: string;
};

export default function DirectorProfileEdit() {
  const { user, isLoading: authLoading } = useAuth();
  const [selectedTags, setSelectedTags] = useState<Tag[]>([]);
  const [availableTags, setAvailableTags] = useState<Tag[]>([]);
  const [activeTab, setActiveTab] = useState("basic");
  const [_location, setLocation] = useLocation();
  const { toast } = useToast();
  
  // Portfolio state management
  const [portfolioItems, setPortfolioItems] = useState<PortfolioItem[]>([]);
  const [editingPortfolioItem, setEditingPortfolioItem] = useState<PortfolioItem | null>(null);
  const [isPortfolioDialogOpen, setIsPortfolioDialogOpen] = useState(false);
  const [fetchingThumbnail, setFetchingThumbnail] = useState(false);
  const [reelThumbnailUrl, setReelThumbnailUrl] = useState<string | null>(null);
  const [profilePhotoUrl, setProfilePhotoUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  // Fetch the director profile ID directly from the questionnaire endpoint
  const {
    data: directorQuestionnaireData,
    isLoading: userProfileLoading,
    error: userProfileError,
  } = useQuery({
    queryKey: [API_ROUTES.DIRECTOR_QUESTIONNAIRE(user?.id || 0)],
    queryFn: async () => {
      // Check if we're a director first
      if (!user || user.role !== "director") {
        throw new Error("User is not a director");
      }
      
      // Use the questionnaire endpoint which has the director profile ID
      const res = await fetch(
        API_ROUTES.DIRECTOR_QUESTIONNAIRE(user.id), 
        { credentials: "include" }
      );
      
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || "Failed to fetch director profile");
      }
      
      return await res.json();
    },
    enabled: !!user && user.role === "director",
  });
  
  // Extract the profile ID from the questionnaire data
  const userDirectorProfile = useMemo(() => {
    if (directorQuestionnaireData?.questionnaire) {
      return { id: directorQuestionnaireData.questionnaire.directorId };
    }
    return null;
  }, [directorQuestionnaireData]);
  
  // Now fetch the detailed director profile using the profile ID
  const {
    data: directorProfile,
    isLoading: profileLoading,
    error: profileError,
  } = useQuery({
    queryKey: [API_ROUTES.DIRECTOR(userDirectorProfile?.id || 0)],
    enabled: !!userDirectorProfile?.id,
  });
  
  // Create a typed version of directorProfile to satisfy TypeScript
  const typedDirectorProfile = directorProfile as DirectorProfileType | undefined;

  // Fetch tags data
  const {
    data: tagsData,
    isLoading: tagsLoading,
    error: tagsError,
  } = useQuery({
    queryKey: [API_ROUTES.DIRECTOR_TAGS(userDirectorProfile?.id || 0)],
    enabled: !!userDirectorProfile?.id,
  });

  // Fetch all available tags for selection
  const {
    data: allTags,
    isLoading: allTagsLoading,
  } = useQuery({
    queryKey: [API_ROUTES.TAGS],
    enabled: !!user && user.role === "director",
  });

  // Set up form with default values from the director profile
  const form = useForm<DirectorProfileFormValues>({
    resolver: zodResolver(directProfileSchema),
    defaultValues: {
      bio: "",
      location: "",
      website: "",
      availableForWork: true,
      experienceLevel: "",
      reelUrl: "",
      gender: "",
      nationality: "",
      territories: "",
      dayRate: undefined,
      instagramUrl: "",
      snapchatUrl: "",
      phoneNumber: "",
      immigrationStatus: "",
      // Spotify fields
      spotifyUsername: "",
      allowPlaylistAnalysis: false,
      // Reel metadata fields
      reelVisualStyle: "",
      reelTheme: "",
      reelMood: "",
      reelPacing: "",
      reelColorPalette: "",
      reelLighting: "",
      reelCamerawork: "",
      reelNarrativeElements: "",
      reelSoundDesign: "",
    },
  });

  // Initialize form values when director profile data is loaded
  // Initialize profile photo URL when profile data is loaded
  useEffect(() => {
    if (typedDirectorProfile && typedDirectorProfile.photoUrl) {
      setProfilePhotoUrl(typedDirectorProfile.photoUrl);
    }
  }, [typedDirectorProfile]);
  
  // Update profile photo mutation
  const updatePhotoMutation = useMutation({
    mutationFn: async (photoUrl: string) => {
      // Make sure we have a valid directorProfile with ID
      if (!typedDirectorProfile || !typedDirectorProfile.id) {
        throw new Error("Director profile not found. Please refresh and try again.");
      }
      
      const res = await apiRequest(
        "PATCH",
        API_ROUTES.DIRECTOR_PHOTO(typedDirectorProfile.id),
        { photoUrl }
      );
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || "Failed to update profile photo");
      }
      return await res.json();
    },
    onSuccess: () => {
      toast({
        title: "Profile Photo Updated",
        description: "Your profile photo has been successfully updated.",
      });
      // Invalidate profile query to reflect the updated photo
      queryClient.invalidateQueries({ queryKey: [API_ROUTES.DIRECTOR(userDirectorProfile?.id || 0)] });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });
  
  // Handle profile photo upload
  const handleProfilePhotoUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    
    // Validate file is an image
    if (!file.type.startsWith('image/')) {
      toast({
        title: "Invalid File Type",
        description: "Please upload an image file (JPG, PNG, etc.)",
        variant: "destructive",
      });
      return;
    }
    
    // Make sure we have a valid directorProfile with ID
    if (!typedDirectorProfile || !typedDirectorProfile.id) {
      toast({
        title: "Error",
        description: "Director profile not found. Please refresh and try again.",
        variant: "destructive",
      });
      return;
    }
    
    try {
      setUploading(true);
      
      // Create form data
      const formData = new FormData();
      formData.append('photo', file);
      
      // Upload the photo
      const uploadResponse = await fetch(
        API_ROUTES.DIRECTOR_PHOTO_UPLOAD(typedDirectorProfile.id),
        {
          method: 'POST',
          credentials: 'include',
          body: formData,
        }
      );
      
      if (!uploadResponse.ok) {
        const errorData = await uploadResponse.json();
        throw new Error(errorData.message || "Failed to upload photo");
      }
      
      const { photoUrl } = await uploadResponse.json();
      
      // Update the profile with the new photo URL
      setProfilePhotoUrl(photoUrl);
      updatePhotoMutation.mutate(photoUrl);
      
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to upload photo",
        variant: "destructive",
      });
    } finally {
      setUploading(false);
    }
  };

  useEffect(() => {
    if (typedDirectorProfile) {
      form.reset({
        bio: typedDirectorProfile.bio || "",
        location: typedDirectorProfile.location || "",
        website: typedDirectorProfile.website || "",
        availableForWork: typedDirectorProfile.availableForWork !== undefined ? typedDirectorProfile.availableForWork : true,
        experienceLevel: typedDirectorProfile.experienceLevel || "",
        reelUrl: typedDirectorProfile.reelUrl || "",
        gender: typedDirectorProfile.gender || "",
        nationality: typedDirectorProfile.nationality || "",
        territories: typedDirectorProfile.territories || "",
        dayRate: typedDirectorProfile.dayRate || undefined,
        instagramUrl: typedDirectorProfile.instagramUrl || "",
        snapchatUrl: typedDirectorProfile.snapchatUrl || "",
        phoneNumber: typedDirectorProfile.phoneNumber || "",
        immigrationStatus: typedDirectorProfile.immigrationStatus || "",
        // Spotify fields
        spotifyUsername: typedDirectorProfile.spotifyUsername || "",
        allowPlaylistAnalysis: typedDirectorProfile.allowPlaylistAnalysis || false,
        // Reel metadata fields
        reelVisualStyle: typedDirectorProfile.reelVisualStyle || "",
        reelTheme: typedDirectorProfile.reelTheme || "",
        reelMood: typedDirectorProfile.reelMood || "",
        reelPacing: typedDirectorProfile.reelPacing || "",
        reelColorPalette: typedDirectorProfile.reelColorPalette || "",
        reelLighting: typedDirectorProfile.reelLighting || "",
        reelCamerawork: typedDirectorProfile.reelCamerawork || "",
        reelNarrativeElements: typedDirectorProfile.reelNarrativeElements || "",
        reelSoundDesign: typedDirectorProfile.reelSoundDesign || "",
      });
      
      // Load reel thumbnail if available
      if (typedDirectorProfile.reelThumbnailUrl) {
        setReelThumbnailUrl(typedDirectorProfile.reelThumbnailUrl);
      }
      
      // Load portfolio items if available
      if (typedDirectorProfile.portfolio && Array.isArray(typedDirectorProfile.portfolio)) {
        setPortfolioItems(typedDirectorProfile.portfolio);
      } else {
        // If no portfolio is included in the profile data, 
        // we could add a dedicated fetch for portfolio items here if needed in future
        setPortfolioItems([]);
      }
    }
  }, [typedDirectorProfile, form]);

  // Initialize selected tags when tags data is loaded
  useEffect(() => {
    if (tagsData) {
      // Ensure tagsData is an array
      const directorTags = Array.isArray(tagsData) ? tagsData as Tag[] : [];
      setSelectedTags(directorTags);
    }
  }, [tagsData]);

  // Update available tags when all tags are loaded
  useEffect(() => {
    if (allTags && Array.isArray(allTags) && tagsData) {
      // Filter out tags that are already selected
      // Ensure tagsData is an array before using map
      const directorTags = Array.isArray(tagsData) ? tagsData as Tag[] : [];
      const selectedTagIds = directorTags.map(tag => tag.id);
      
      // Filter available tags:
      // 1. Remove tags that are already selected
      // 2. For directors (non-admins), also remove curator tags
      const available = allTags.filter(tag => {
        const isNotSelected = !selectedTagIds.includes(tag.id);
        
        // If user is an admin, show all unselected tags
        if (user?.role === "admin") {
          return isNotSelected;
        }
        
        // For directors, only show 'self' type tags that aren't already selected
        return isNotSelected && tag.type === "self";
      }) as Tag[];
      
      setAvailableTags(available);
    }
  }, [allTags, tagsData, user?.role]);

  // Update profile mutation
  const updateProfileMutation = useMutation({
    mutationFn: async (data: DirectorProfileFormValues) => {
      // Make sure we have a valid directorProfile with ID
      if (!typedDirectorProfile || !typedDirectorProfile.id) {
        throw new Error("Director profile not found. Please refresh and try again.");
      }
      
      const res = await apiRequest(
        "PATCH",
        API_ROUTES.DIRECTOR(typedDirectorProfile.id),
        data
      );
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || "Failed to update profile");
      }
      return await res.json();
    },
    onSuccess: () => {
      toast({
        title: "Profile Updated",
        description: "Your profile has been successfully updated.",
      });
      // Invalidate both profile queries to ensure everything is updated
      queryClient.invalidateQueries({ queryKey: [API_ROUTES.DIRECTOR(userDirectorProfile?.id || 0)] });
      queryClient.invalidateQueries({ queryKey: [API_ROUTES.DIRECTOR_QUESTIONNAIRE(user?.id || 0)] });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });
  
  // Update reel thumbnail mutation
  const updateReelThumbnailMutation = useMutation({
    mutationFn: async (thumbnailUrl: string) => {
      // Make sure we have a valid directorProfile with ID
      if (!typedDirectorProfile || !typedDirectorProfile.id) {
        throw new Error("Director profile not found. Please refresh and try again.");
      }
      
      const res = await apiRequest(
        "PATCH",
        API_ROUTES.DIRECTOR_REEL_THUMBNAIL(typedDirectorProfile.id),
        { reelThumbnailUrl: thumbnailUrl }
      );
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || "Failed to update reel thumbnail");
      }
      return await res.json();
    },
    onSuccess: () => {
      toast({
        title: "Thumbnail Saved",
        description: "Your reel thumbnail has been successfully saved.",
      });
      // Invalidate profile query to reflect the updated thumbnail
      queryClient.invalidateQueries({ queryKey: [API_ROUTES.DIRECTOR(userDirectorProfile?.id || 0)] });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Add tag mutation
  const addTagMutation = useMutation({
    mutationFn: async (tagId: number) => {
      // Make sure we have a valid directorProfile with ID
      if (!typedDirectorProfile || !typedDirectorProfile.id) {
        throw new Error("Director profile not found. Please refresh and try again.");
      }
      
      const res = await apiRequest(
        "POST",
        API_ROUTES.DIRECTOR_TAGS(typedDirectorProfile.id),
        { tagId }
      );
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || "Failed to add tag");
      }
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [API_ROUTES.DIRECTOR_TAGS(userDirectorProfile?.id || 0)] });
      toast({
        title: "Tag Added",
        description: "The tag has been added to your profile.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Remove tag mutation
  const removeTagMutation = useMutation({
    mutationFn: async (tagId: number) => {
      // Make sure we have a valid directorProfile with ID
      if (!typedDirectorProfile || !typedDirectorProfile.id) {
        throw new Error("Director profile not found. Please refresh and try again.");
      }
      
      const res = await apiRequest(
        "DELETE",
        API_ROUTES.DIRECTOR_TAG(typedDirectorProfile.id, tagId)
      );
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || "Failed to remove tag");
      }
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [API_ROUTES.DIRECTOR_TAGS(userDirectorProfile?.id || 0)] });
      toast({
        title: "Tag Removed",
        description: "The tag has been removed from your profile.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Handle form submission
  const onSubmit = (data: DirectorProfileFormValues) => {
    updateProfileMutation.mutate(data);
  };

  // Handle adding a tag
  const handleAddTag = (tagId: number) => {
    addTagMutation.mutate(tagId);
  };

  // Handle removing a tag
  const handleRemoveTag = (tagId: number) => {
    removeTagMutation.mutate(tagId);
  };
  
  // Add portfolio item mutation
  const addPortfolioItemMutation = useMutation({
    mutationFn: async (item: Omit<PortfolioItem, "id">) => {
      // Make sure we have a valid directorProfile with ID
      if (!typedDirectorProfile || !typedDirectorProfile.id) {
        throw new Error("Director profile not found. Please refresh and try again.");
      }
      
      const res = await apiRequest(
        "POST",
        API_ROUTES.DIRECTOR_PORTFOLIO(typedDirectorProfile.id),
        item
      );
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || "Failed to add portfolio item");
      }
      return await res.json();
    },
    onSuccess: () => {
      toast({
        title: "Portfolio Item Added",
        description: "Your portfolio item has been successfully added.",
      });
      // Invalidate profile query to ensure everything is updated
      queryClient.invalidateQueries({ queryKey: [API_ROUTES.DIRECTOR(userDirectorProfile?.id || 0)] });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });
  
  // Remove portfolio item mutation
  const removePortfolioItemMutation = useMutation({
    mutationFn: async (itemId: number) => {
      // Make sure we have a valid directorProfile with ID
      if (!typedDirectorProfile || !typedDirectorProfile.id) {
        throw new Error("Director profile not found. Please refresh and try again.");
      }
      
      const res = await apiRequest(
        "DELETE",
        API_ROUTES.DIRECTOR_PORTFOLIO_ITEM(typedDirectorProfile.id, itemId)
      );
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || "Failed to remove portfolio item");
      }
      return true;
    },
    onSuccess: () => {
      toast({
        title: "Portfolio Item Removed",
        description: "Your portfolio item has been successfully removed.",
      });
      // Invalidate profile query to ensure everything is updated
      queryClient.invalidateQueries({ queryKey: [API_ROUTES.DIRECTOR(userDirectorProfile?.id || 0)] });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Handle adding a portfolio item
  const handleAddPortfolioItem = (item: Omit<PortfolioItem, "id">) => {
    addPortfolioItemMutation.mutate(item, {
      onSuccess: (newItem) => {
        const updatedItems = [...portfolioItems, newItem];
        setPortfolioItems(updatedItems);
        setIsPortfolioDialogOpen(false);
      }
    });
  };
  
  // Fetch thumbnail from Vimeo
  const fetchVimeoThumbnail = async () => {
    if (!editingPortfolioItem?.videoUrl) {
      toast({
        title: "Video URL Required",
        description: "Please enter a Vimeo URL first",
        variant: "destructive",
      });
      return;
    }
    
    const videoUrl = editingPortfolioItem.videoUrl;
    
    if (!videoUrl.includes('vimeo.com')) {
      toast({
        title: "Invalid URL",
        description: "This feature currently only supports Vimeo videos",
        variant: "destructive",
      });
      return;
    }
    
    setFetchingThumbnail(true);
    
    try {
      const params = new URLSearchParams({ 
        url: videoUrl,
        type: 'portfolio' // Specify this is for a portfolio thumbnail (no play button needed)
      });
      const res = await fetch(`/api/vimeo/thumbnail?${params.toString()}`);
      
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || "Failed to fetch thumbnail");
      }
      
      const data = await res.json();
      
      if (data.success && data.thumbnailUrl) {
        // Update the editing portfolio item with the thumbnail URL
        // Save to thumbnailUrl field to properly differentiate from manually uploaded images
        setEditingPortfolioItem({
          ...editingPortfolioItem,
          thumbnailUrl: data.thumbnailUrl, // Use thumbnailUrl instead of imageUrl for Vimeo thumbnails
        });
        
        toast({
          title: "Thumbnail Retrieved",
          description: "The video thumbnail has been successfully fetched from Vimeo.",
        });
      } else {
        throw new Error("No thumbnail found for this video");
      }
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to fetch thumbnail",
        variant: "destructive",
      });
    } finally {
      setFetchingThumbnail(false);
    }
  };
  
  // Handle editing a portfolio item
  const handleUpdatePortfolioItem = (item: PortfolioItem) => {
    // For now, we'll handle edits by removing and re-adding
    // In the future, we could add a proper PUT endpoint
    removePortfolioItemMutation.mutate(item.id, {
      onSuccess: () => {
        // Remove the item
        const itemsWithoutEdited = portfolioItems.filter(existing => existing.id !== item.id);
        setPortfolioItems(itemsWithoutEdited);
        
        // Then add the edited version
        const { id, ...itemData } = item;
        addPortfolioItemMutation.mutate(itemData, {
          onSuccess: (newItem) => {
            setPortfolioItems([...itemsWithoutEdited, newItem]);
            setIsPortfolioDialogOpen(false);
          }
        });
      }
    });
  };
  
  // Handle removing a portfolio item
  const handleRemovePortfolioItem = (id: number) => {
    removePortfolioItemMutation.mutate(id, {
      onSuccess: () => {
        const updatedItems = portfolioItems.filter(item => item.id !== id);
        setPortfolioItems(updatedItems);
      }
    });
  };
  
  // Open the dialog for adding a new portfolio item
  const openAddPortfolioDialog = () => {
    // Initialize with an empty portfolio item including all metadata fields
    setEditingPortfolioItem({
      id: 0, // Temporary ID for new items
      title: '',
      description: '',
      imageUrl: '',
      videoUrl: '',
      thumbnailUrl: '',
      clientName: '',
      category: 'commercials', // Default category
      year: new Date().getFullYear(),
      
      // Basic visual metadata fields
      visualStyle: '',
      theme: '',
      mood: '',
      narrativeElements: '',
      pacing: '',
      colorPalette: '',
      lighting: '',
      camerawork: '',
      soundDesign: '',
      
      // Enhanced metadata fields
      creativeIntent: '',
      technicalApproach: '',
      clientContext: '',
      directorRole: undefined,
      budgetTier: undefined,
      productionChallenges: '',
      creativeCategories: [],
      visualStyles: []
    });
    setIsPortfolioDialogOpen(true);
  };
  
  // Open the dialog for editing an existing portfolio item
  const openEditPortfolioDialog = (item: PortfolioItem) => {
    setEditingPortfolioItem(item);
    setIsPortfolioDialogOpen(true);
  };

  // Group tags by category for display
  const groupTagsByCategory = (tags: Tag[] | null | undefined) => {
    // Return empty object if tags is null, undefined or not an array
    if (!tags || !Array.isArray(tags)) {
      return {} as Record<string, Tag[]>;
    }
    
    return tags.reduce((acc, tag) => {
      // Make sure tag and tag.category exist
      if (tag && tag.category) {
        if (!acc[tag.category]) {
          acc[tag.category] = [];
        }
        acc[tag.category].push(tag);
      }
      return acc;
    }, {} as Record<string, Tag[]>);
  };

  if (authLoading || profileLoading || userProfileLoading || !user) {
    return (
      <DirectorLayout>
        <div className="flex justify-center items-center h-[60vh]">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </DirectorLayout>
    );
  }

  if (userProfileError) {
    return (
      <DirectorLayout>
        <div className="flex flex-col items-center justify-center h-[60vh]">
          <h1 className="text-2xl font-bold text-red-500">Error loading user profile</h1>
          <p className="text-muted-foreground">
            {userProfileError instanceof Error ? userProfileError.message : "Unknown error occurred"}
          </p>
          <Button onClick={() => setLocation(ROUTES.DIRECTOR_DASHBOARD)} className="mt-4">
            Return to Dashboard
          </Button>
        </div>
      </DirectorLayout>
    );
  }
  
  if (profileError) {
    return (
      <DirectorLayout>
        <div className="flex flex-col items-center justify-center h-[60vh]">
          <h1 className="text-2xl font-bold text-red-500">Error loading profile</h1>
          <p className="text-muted-foreground">
            {profileError instanceof Error ? profileError.message : "Unknown error occurred"}
          </p>
          <Button onClick={() => setLocation(ROUTES.DIRECTOR_DASHBOARD)} className="mt-4">
            Return to Dashboard
          </Button>
        </div>
      </DirectorLayout>
    );
  }

  // Group the tags by category
  const groupedSelectedTags = selectedTags ? groupTagsByCategory(selectedTags) : {};
  const groupedAvailableTags = availableTags ? groupTagsByCategory(availableTags) : {};

  return (
    <DirectorLayout>
      <div className="space-y-6 pb-8">
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setLocation(ROUTES.DIRECTOR_DASHBOARD)}
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <h1 className="text-3xl font-bold tracking-tight">Edit Director Profile</h1>
          </div>
          <Button
            type="submit"
            onClick={form.handleSubmit(onSubmit)}
            disabled={updateProfileMutation.isPending}
          >
            {updateProfileMutation.isPending ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Save className="h-4 w-4 mr-2" />
            )}
            Save Changes
          </Button>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="mb-6">
            <TabsTrigger value="basic">Basic Information</TabsTrigger>
            <TabsTrigger value="professional">Professional Details</TabsTrigger>
            <TabsTrigger value="reel">Demo Reel</TabsTrigger>
            <TabsTrigger value="portfolio">Portfolio</TabsTrigger>
            <TabsTrigger value="tags">Tags & Categories</TabsTrigger>
            <TabsTrigger value="spotify">Spotify</TabsTrigger>
          </TabsList>

          <Form {...form}>
            <TabsContent value="basic">
              <Card>
                <CardHeader>
                  <CardTitle>Basic Information</CardTitle>
                  <CardDescription>
                    Update your basic profile information.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* Profile Photo Upload */}
                  <div className="mb-6">
                    <h3 className="text-lg font-medium mb-4">Profile Photo</h3>
                    <div className="flex flex-col sm:flex-row items-center gap-6">
                      <div className="relative w-32 h-32 rounded-full overflow-hidden border border-border bg-muted">
                        {profilePhotoUrl ? (
                          <img 
                            src={profilePhotoUrl} 
                            alt="Profile" 
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="flex items-center justify-center w-full h-full text-muted-foreground">
                            <User className="w-12 h-12" />
                          </div>
                        )}
                      </div>
                      <div className="flex flex-col gap-2">
                        <p className="text-sm text-muted-foreground max-w-md">
                          Upload a profile photo to make your profile more personable. 
                          We recommend using a well-lit, professional headshot.
                        </p>
                        <div className="flex gap-2">
                          <label htmlFor="photo-upload" className="cursor-pointer">
                            <div className={cn(
                              "inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground hover:bg-primary/90 h-9 px-3 py-2",
                              uploading && "opacity-50 cursor-not-allowed"
                            )}>
                              {uploading ? (
                                <>
                                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                  Uploading...
                                </>
                              ) : (
                                <>
                                  <Upload className="w-4 h-4 mr-2" />
                                  {profilePhotoUrl ? "Change Photo" : "Upload Photo"}
                                </>
                              )}
                            </div>
                            <input
                              id="photo-upload"
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={handleProfilePhotoUpload}
                              disabled={uploading}
                            />
                          </label>
                          {profilePhotoUrl && (
                            <Button 
                              variant="outline" 
                              size="sm"
                              onClick={() => {
                                setProfilePhotoUrl(null);
                                updatePhotoMutation.mutate("");
                              }}
                              disabled={uploading}
                            >
                              <Trash2 className="w-4 h-4 mr-2" />
                              Remove
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                  <Separator className="my-6" />
                  <FormField
                    control={form.control}
                    name="bio"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Biography</FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder="Tell clients about yourself, your style, and your approach to directing..."
                            className="min-h-32"
                            {...field}
                          />
                        </FormControl>
                        <FormDescription>
                          A concise biography that highlights your unique directing style and approach.
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <FormField
                      control={form.control}
                      name="location"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Location</FormLabel>
                          <FormControl>
                            <Input placeholder="e.g. Los Angeles, CA" {...field} />
                          </FormControl>
                          <FormDescription>
                            Your primary location or base of operations.
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="nationality"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Nationality</FormLabel>
                          <FormControl>
                            <Input placeholder="e.g. United States" {...field} />
                          </FormControl>
                          <FormDescription>
                            Your country of origin.
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <FormField
                      control={form.control}
                      name="gender"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Gender</FormLabel>
                          <Select
                            onValueChange={field.onChange}
                            defaultValue={field.value}
                            value={field.value}
                          >
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select gender" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="male">Male</SelectItem>
                              <SelectItem value="female">Female</SelectItem>
                              <SelectItem value="non-binary">Non-binary</SelectItem>
                              <SelectItem value="prefer-not-to-say">Prefer not to say</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormDescription>
                            Optional information for diversity tracking.
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="phoneNumber"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Phone Number</FormLabel>
                          <FormControl>
                            <Input placeholder="e.g. +1 (555) 123-4567" {...field} />
                          </FormControl>
                          <FormDescription>
                            Your contact phone number.
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <FormField
                    control={form.control}
                    name="territories"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Territories</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g. North America, Europe" {...field} />
                        </FormControl>
                        <FormDescription>
                          The territories you're able to work in.
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="immigrationStatus"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Immigration Status</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g. US Citizen, EU Work Permit" {...field} />
                        </FormControl>
                        <FormDescription>
                          Your work authorization status for international projects.
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
                <CardFooter className="flex justify-end">
                  <Button
                    type="submit"
                    onClick={form.handleSubmit(onSubmit)}
                    disabled={updateProfileMutation.isPending}
                  >
                    {updateProfileMutation.isPending ? (
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    ) : (
                      <Save className="h-4 w-4 mr-2" />
                    )}
                    Save Changes
                  </Button>
                </CardFooter>
              </Card>
            </TabsContent>

            <TabsContent value="professional">
              <Card>
                <CardHeader>
                  <CardTitle>Professional Details</CardTitle>
                  <CardDescription>
                    Update your professional information and social media links.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <FormField
                    control={form.control}
                    name="website"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Website</FormLabel>
                        <FormControl>
                          <Input placeholder="https://yourwebsite.com" {...field} />
                        </FormControl>
                        <FormDescription>
                          Your professional website or portfolio.
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <FormField
                      control={form.control}
                      name="instagramUrl"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Instagram</FormLabel>
                          <FormControl>
                            <Input placeholder="https://instagram.com/yourhandle" {...field} />
                          </FormControl>
                          <FormDescription>
                            Your Instagram profile.
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="snapchatUrl"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Snapchat</FormLabel>
                          <FormControl>
                            <Input placeholder="https://snapchat.com/add/yourhandle" {...field} />
                          </FormControl>
                          <FormDescription>
                            Your Snapchat profile.
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <FormField
                      control={form.control}
                      name="experienceLevel"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Experience Level</FormLabel>
                          <Select
                            onValueChange={field.onChange}
                            defaultValue={field.value}
                            value={field.value}
                          >
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select experience level" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="emerging">Emerging (1-3 years)</SelectItem>
                              <SelectItem value="established">Established (4-10 years)</SelectItem>
                              <SelectItem value="veteran">Veteran (10+ years)</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormDescription>
                            Your level of professional experience.
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="dayRate"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Day Rate (USD)</FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              placeholder="e.g. 5000"
                              {...field}
                              onChange={(e) => {
                                const value = e.target.value;
                                field.onChange(value === "" ? undefined : Number(value));
                              }}
                            />
                          </FormControl>
                          <FormDescription>
                            Your average day rate for directing services.
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <FormField
                    control={form.control}
                    name="availableForWork"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                        <div className="space-y-0.5">
                          <FormLabel className="text-base">Available for Work</FormLabel>
                          <FormDescription>
                            Set your availability status for new projects.
                          </FormDescription>
                        </div>
                        <FormControl>
                          <Switch
                            checked={field.value}
                            onCheckedChange={field.onChange}
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                </CardContent>
                <CardFooter className="flex justify-end">
                  <Button
                    type="submit"
                    onClick={form.handleSubmit(onSubmit)}
                    disabled={updateProfileMutation.isPending}
                  >
                    {updateProfileMutation.isPending ? (
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    ) : (
                      <Save className="h-4 w-4 mr-2" />
                    )}
                    Save Changes
                  </Button>
                </CardFooter>
              </Card>
            </TabsContent>

            <TabsContent value="reel">
              <Card>
                <CardHeader>
                  <CardTitle>Reels</CardTitle>
                  <CardDescription>
                    Set your main Hero reel that will be featured prominently on your profile.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <FormField
                    control={form.control}
                    name="reelUrl"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Reel URL</FormLabel>
                        <div className="mb-1 flex space-x-2">
                          <FormControl>
                            <Input placeholder="https://vimeo.com/yourreel" {...field} />
                          </FormControl>
                          {field.value && (
                            <Button 
                              type="button" 
                              variant="destructive"
                              onClick={() => {
                                // Clear the field value
                                field.onChange("");
                                // Clear the thumbnail
                                setReelThumbnailUrl(null);
                                
                                toast({
                                  title: "Reel Removed",
                                  description: "Your demo reel has been removed.",
                                });
                              }}
                            >
                              <X className="h-4 w-4 mr-1" />
                              Remove
                            </Button>
                          )}
                          <Button 
                            type="button" 
                            variant="outline"
                            onClick={async () => {
                              if (!field.value) {
                                toast({
                                  title: "No video URL",
                                  description: "Please enter a Vimeo URL first.",
                                  variant: "destructive",
                                });
                                return;
                              }

                              toast({
                                title: "Fetching thumbnail",
                                description: "Getting thumbnail from Vimeo...",
                              });

                              try {
                                const params = new URLSearchParams({ 
                                  url: field.value,
                                  type: 'reel' // Specify this is for a reel thumbnail
                                });
                                const response = await fetch(`/api/vimeo/thumbnail?${params.toString()}`);
                                const data = await response.json();
                                
                                if (data.success && data.thumbnailUrl) {
                                  // Set a state with the reel thumbnail URL
                                  setReelThumbnailUrl(data.thumbnailUrl);
                                  
                                  // Save the thumbnail URL to the database
                                  updateReelThumbnailMutation.mutate(data.thumbnailUrl);
                                  
                                  toast({
                                    title: "Success",
                                    description: "Thumbnail fetched and saved successfully!",
                                  });
                                } else {
                                  toast({
                                    title: "Error",
                                    description: data.message || "Failed to fetch thumbnail.",
                                    variant: "destructive",
                                  });
                                }
                              } catch (error) {
                                console.error("Error fetching thumbnail:", error);
                                toast({
                                  title: "Error",
                                  description: "Failed to fetch thumbnail. Please try again.",
                                  variant: "destructive",
                                });
                              }
                            }}
                          >
                            Get from Vimeo
                          </Button>
                        </div>
                        <FormDescription>
                          <p className="mb-1">Enter the URL of your Vimeo reel. This should be your best work that represents your style and capabilities.</p>
                          <ul className="list-disc pl-5 text-xs">
                            <li>Format should be: https://vimeo.com/123456789</li>
                            <li>Click "Get from Vimeo" to fetch a thumbnail preview</li>
                            <li>Click "Remove" to clear the current reel</li>
                            <li>Remember to save changes using the button at the bottom</li>
                          </ul>
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  {reelThumbnailUrl && (
                    <div className="mt-6">
                      <h3 className="text-sm font-medium mb-2">Reel Thumbnail</h3>
                      <div className="aspect-video bg-black rounded-md overflow-hidden relative">
                        <img 
                          src={reelThumbnailUrl} 
                          alt="Reel thumbnail" 
                          className="w-full h-full object-cover" 
                        />
                      </div>
                    </div>
                  )}
                  
                  {form.watch("reelUrl") && (
                    <div className="mt-6">
                      <h3 className="text-sm font-medium mb-2">Reel Preview</h3>
                      <div className="aspect-video bg-black rounded-md overflow-hidden">
                        <iframe 
                          src={form.watch("reelUrl")?.replace("vimeo.com/", "player.vimeo.com/video/") || ""} 
                          className="w-full h-full" 
                          allow="autoplay; fullscreen" 
                          allowFullScreen
                        ></iframe>
                      </div>
                    </div>
                  )}
                  
                  {/* Reel Metadata Section */}
                  {form.watch("reelUrl") && (
                    <div className="mt-8 space-y-6 border-t pt-6">
                      <h3 className="text-base font-medium">Reel Metadata</h3>
                      <p className="text-sm text-muted-foreground">
                        Add descriptive information about your reel to help our AI better understand your style and approach.
                      </p>
                      
                      <div className="grid gap-4">
                        {/* Visual Style */}
                        <FormField
                          control={form.control}
                          name="reelVisualStyle"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Visual Style</FormLabel>
                              <Select 
                                onValueChange={field.onChange} 
                                defaultValue={field.value}
                                value={field.value || ""}
                              >
                                <FormControl>
                                  <SelectTrigger>
                                    <SelectValue placeholder="Select a visual style" />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  <SelectItem value="Cinematic/filmic">Cinematic/filmic</SelectItem>
                                  <SelectItem value="Documentary/observational">Documentary/observational</SelectItem>
                                  <SelectItem value="Highly stylized/design-focused">Highly stylized/design-focused</SelectItem>
                                  <SelectItem value="Naturalistic/authentic">Naturalistic/authentic</SelectItem>
                                  <SelectItem value="Experimental/avant-garde">Experimental/avant-garde</SelectItem>
                                  <SelectItem value="Comedy/humorous">Comedy/humorous</SelectItem>
                                  <SelectItem value="Emotionally driven">Emotionally driven</SelectItem>
                                  <SelectItem value="Narrative-focused">Narrative-focused</SelectItem>
                                  <SelectItem value="VFX/technically innovative">VFX/technically innovative</SelectItem>
                                  <SelectItem value="Minimalist/simple">Minimalist/simple</SelectItem>
                                </SelectContent>
                              </Select>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      
                        {/* Theme */}
                        <FormField
                          control={form.control}
                          name="reelTheme"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Theme</FormLabel>
                              <FormControl>
                                <Input
                                  placeholder="e.g. Coming of age, Achievement, Innovation"
                                  {...field}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      
                        {/* Mood */}
                        <FormField
                          control={form.control}
                          name="reelMood"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Mood</FormLabel>
                              <FormControl>
                                <Input
                                  placeholder="e.g. Uplifting, Melancholic, Tense"
                                  {...field}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      
                        {/* Grid for second row of metadata fields */}
                        <div className="grid grid-cols-2 gap-4">
                          {/* Pacing */}
                          <FormField
                            control={form.control}
                            name="reelPacing"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Pacing</FormLabel>
                                <FormControl>
                                  <Input
                                    placeholder="e.g. Fast, Rhythmic, Deliberate"
                                    {...field}
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                      
                          {/* Color Palette */}
                          <FormField
                            control={form.control}
                            name="reelColorPalette"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Color Palette</FormLabel>
                                <FormControl>
                                  <Input
                                    placeholder="e.g. Warm, Monochromatic, Vibrant"
                                    {...field}
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>
                      
                        {/* Grid for third row of metadata fields */}
                        <div className="grid grid-cols-2 gap-4">
                          {/* Lighting */}
                          <FormField
                            control={form.control}
                            name="reelLighting"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Lighting</FormLabel>
                                <FormControl>
                                  <Input
                                    placeholder="e.g. Natural, Dramatic, High-key"
                                    {...field}
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                      
                          {/* Camerawork */}
                          <FormField
                            control={form.control}
                            name="reelCamerawork"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Camerawork</FormLabel>
                                <FormControl>
                                  <Input
                                    placeholder="e.g. Handheld, Steady, Tracking"
                                    {...field}
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>
                      
                        {/* Narrative Elements */}
                        <FormField
                          control={form.control}
                          name="reelNarrativeElements"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Narrative Elements</FormLabel>
                              <FormControl>
                                <Textarea
                                  placeholder="Describe storytelling techniques used (e.g. non-linear, metaphorical, documentary)"
                                  rows={3}
                                  {...field}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      
                        {/* Sound Design */}
                        <FormField
                          control={form.control}
                          name="reelSoundDesign"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Sound Design</FormLabel>
                              <FormControl>
                                <Input
                                  placeholder="e.g. Atmospheric, Minimal, Music-driven"
                                  {...field}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                    </div>
                  )}
                </CardContent>
                <CardFooter className="flex justify-end">
                  <Button
                    type="submit"
                    onClick={form.handleSubmit(onSubmit)}
                    disabled={updateProfileMutation.isPending}
                  >
                    {updateProfileMutation.isPending ? (
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    ) : (
                      <Save className="h-4 w-4 mr-2" />
                    )}
                    Save Changes
                  </Button>
                </CardFooter>
              </Card>
            </TabsContent>
            
            <TabsContent value="portfolio">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <div>
                    <CardTitle>Portfolio</CardTitle>
                    <CardDescription>
                      Add and manage your portfolio items to showcase your work to clients.
                    </CardDescription>
                  </div>
                  <Button onClick={openAddPortfolioDialog}>
                    <PlusCircle className="h-4 w-4 mr-2" />
                    Add Item
                  </Button>
                </CardHeader>
                <CardContent>
                  {portfolioItems.length > 0 ? (
                    <div className="space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {portfolioItems.map((item) => (
                          <div key={item.id} className="group relative rounded-md border overflow-hidden">
                            <div className={`${item.videoUrl?.toLowerCase().includes('vertical') || item.title?.toLowerCase().includes('vertical') ? 'aspect-[9/16]' : 'aspect-video'} bg-black relative overflow-hidden`}>
                              {item.thumbnailUrl || item.imageUrl ? (
                                <img 
                                  src={item.thumbnailUrl || item.imageUrl} 
                                  alt={item.title} 
                                  className="w-full h-full object-cover"
                                  onError={(e) => {
                                    console.error("Image failed to load:", item.thumbnailUrl || item.imageUrl);
                                    e.currentTarget.style.display = 'none';
                                  }}
                                />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center bg-gray-900">
                                  {item.videoUrl ? (
                                    <FileVideo className="h-8 w-8 text-white/30" />
                                  ) : (
                                    <ImageIcon className="h-8 w-8 text-white/30" />
                                  )}
                                </div>
                              )}
                              
                              {/* Category Badge */}
                              {item.category && (
                                <div className="absolute top-2 left-2">
                                  <Badge variant="secondary" className="bg-black/70 text-white border-none text-xs">
                                    {item.category === 'music_videos' ? 'Music Video' : 
                                     item.category.charAt(0).toUpperCase() + item.category.slice(1).replace(/_/g, ' ')}
                                  </Badge>
                                </div>
                              )}
                              
                              {/* Overlay with actions */}
                              <div className="absolute inset-0 bg-black/60 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                <div className="flex gap-2">
                                  <Button 
                                    size="sm" 
                                    variant="secondary"
                                    onClick={() => openEditPortfolioDialog(item)}
                                  >
                                    <Edit className="h-4 w-4 mr-1" />
                                    Edit
                                  </Button>
                                  <Button 
                                    size="sm" 
                                    variant="destructive"
                                    onClick={() => handleRemovePortfolioItem(item.id)}
                                  >
                                    <Trash2 className="h-4 w-4 mr-1" />
                                    Delete
                                  </Button>
                                </div>
                              </div>
                            </div>
                            
                            <div className="p-3">
                              <h3 className="font-medium">{item.title}</h3>
                              {item.clientName && (
                                <p className="text-sm text-muted-foreground">
                                  Client: {item.clientName}
                                </p>
                              )}
                              {item.year && (
                                <p className="text-sm text-muted-foreground">
                                  Year: {item.year}
                                </p>
                              )}
                              {item.description && (
                                <p className="text-sm mt-2 line-clamp-2">
                                  {item.description}
                                </p>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="text-center py-12 border rounded-md bg-muted/20">
                      <FileVideo className="h-10 w-10 mx-auto text-muted-foreground mb-3" />
                      <h3 className="text-lg font-medium mb-1">No Portfolio Items</h3>
                      <p className="text-muted-foreground mb-4 max-w-md mx-auto">
                        Add videos, images, and work samples to showcase your directing style and abilities.
                      </p>
                      <Button onClick={openAddPortfolioDialog}>
                        <PlusCircle className="h-4 w-4 mr-2" />
                        Add Your First Item
                      </Button>
                    </div>
                  )}
                </CardContent>
                <CardFooter className="flex justify-end">
                  <Button
                    type="button"
                    onClick={openAddPortfolioDialog}
                  >
                    <PlusCircle className="h-4 w-4 mr-2" />
                    Add Item
                  </Button>
                </CardFooter>
              </Card>
              
              {/* Portfolio Item Dialog */}
              <Dialog open={isPortfolioDialogOpen} onOpenChange={setIsPortfolioDialogOpen}>
                <DialogContent className="sm:max-w-[550px]">
                  <DialogHeader>
                    <DialogTitle>
                      {editingPortfolioItem?.id !== 0 ? "Edit Portfolio Item" : "Add Portfolio Item"}
                    </DialogTitle>
                    <DialogDescription>
                      {editingPortfolioItem?.id !== 0
                        ? "Update the details of your existing portfolio item" 
                        : "Add a new video, image, or work sample to your portfolio"}
                    </DialogDescription>
                  </DialogHeader>
                  
                  <div className="grid gap-4 py-4">
                    <div className="grid gap-2">
                      <label htmlFor="title" className="text-sm font-medium">
                        Title <span className="text-red-500">*</span>
                      </label>
                      <Input 
                        id="title"
                        placeholder="e.g. Apple - iPhone 15 Commercial"
                        value={editingPortfolioItem?.title || ""}
                        onChange={(e) => {
                          if (editingPortfolioItem) {
                            setEditingPortfolioItem({
                              ...editingPortfolioItem,
                              title: e.target.value,
                            });
                          } else {
                            setEditingPortfolioItem({
                              id: 0, // Temporary ID, will be set upon saving
                              title: e.target.value,
                            });
                          }
                        }}
                      />
                    </div>
                    
                    <div className="grid gap-2">
                      <label htmlFor="description" className="text-sm font-medium">
                        Description
                      </label>
                      <Textarea 
                        id="description"
                        placeholder="Briefly describe this piece"
                        value={editingPortfolioItem?.description || ""}
                        onChange={(e) => {
                          if (editingPortfolioItem) {
                            setEditingPortfolioItem({
                              ...editingPortfolioItem,
                              description: e.target.value,
                            });
                          } else {
                            setEditingPortfolioItem({
                              ...(editingPortfolioItem || { id: 0, title: "" }),
                              description: e.target.value,
                            });
                          }
                        }}
                      />
                    </div>
                    
                    <div className="grid gap-2">
                      <label htmlFor="category" className="text-sm font-medium">
                        Category <span className="text-red-500">*</span>
                      </label>
                      <Select
                        value={editingPortfolioItem?.category || "commercials"}
                        onValueChange={(value) => {
                          if (editingPortfolioItem) {
                            setEditingPortfolioItem({
                              ...editingPortfolioItem,
                              category: value as PortfolioCategory,
                            });
                          } else {
                            setEditingPortfolioItem({
                              ...(editingPortfolioItem || { id: 0, title: "" }),
                              category: value as PortfolioCategory,
                            });
                          }
                        }}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select a category" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="features">Features</SelectItem>
                          <SelectItem value="commercials">Commercials</SelectItem>
                          <SelectItem value="music_videos">Music Videos</SelectItem>
                          <SelectItem value="short_films">Short Films</SelectItem>
                          <SelectItem value="documentaries">Documentaries</SelectItem>
                          <SelectItem value="social">Social</SelectItem>
                          <SelectItem value="stills">Stills</SelectItem>
                          <SelectItem value="press">Press</SelectItem>
                          <SelectItem value="other">Other</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4">
                      <div className="grid gap-2">
                        <label htmlFor="clientName" className="text-sm font-medium">
                          Client Name
                        </label>
                        <Input 
                          id="clientName"
                          placeholder="e.g. Apple"
                          value={editingPortfolioItem?.clientName || ""}
                          onChange={(e) => {
                            if (editingPortfolioItem) {
                              setEditingPortfolioItem({
                                ...editingPortfolioItem,
                                clientName: e.target.value,
                              });
                            } else {
                              setEditingPortfolioItem({
                                ...(editingPortfolioItem || { id: 0, title: "" }),
                                clientName: e.target.value,
                              });
                            }
                          }}
                        />
                      </div>
                      
                      <div className="grid gap-2">
                        <label htmlFor="year" className="text-sm font-medium">
                          Year
                        </label>
                        <Input 
                          id="year"
                          type="number"
                          placeholder="e.g. 2024"
                          value={editingPortfolioItem?.year || ""}
                          onChange={(e) => {
                            const year = parseInt(e.target.value);
                            if (editingPortfolioItem) {
                              setEditingPortfolioItem({
                                ...editingPortfolioItem,
                                year: isNaN(year) ? undefined : year,
                              });
                            } else {
                              setEditingPortfolioItem({
                                ...(editingPortfolioItem || { id: 0, title: "" }),
                                year: isNaN(year) ? undefined : year,
                              });
                            }
                          }}
                        />
                      </div>
                    </div>
                    
                    <div className="grid gap-2">
                      <label htmlFor="videoUrl" className="text-sm font-medium">
                        Video URL (Vimeo or YouTube)
                      </label>
                      <Input 
                        id="videoUrl"
                        placeholder="e.g. https://vimeo.com/123456789"
                        value={editingPortfolioItem?.videoUrl || ""}
                        onChange={(e) => {
                          if (editingPortfolioItem) {
                            setEditingPortfolioItem({
                              ...editingPortfolioItem,
                              videoUrl: e.target.value,
                            });
                          } else {
                            setEditingPortfolioItem({
                              ...(editingPortfolioItem || { id: 0, title: "" }),
                              videoUrl: e.target.value,
                            });
                          }
                        }}
                      />
                      <p className="text-sm text-muted-foreground">
                        To indicate a vertical video, include "vertical" in the title or URL
                      </p>
                    </div>
                    
                    <div className="grid gap-2">
                      <div className="flex justify-between items-center">
                        <label htmlFor="imageUrl" className="text-sm font-medium">
                          Image or Thumbnail
                        </label>
                        {editingPortfolioItem?.videoUrl?.includes('vimeo.com') && (
                          <Button 
                            type="button" 
                            variant="outline" 
                            size="sm"
                            onClick={fetchVimeoThumbnail}
                            disabled={fetchingThumbnail}
                            className="text-xs"
                          >
                            {fetchingThumbnail ? (
                              <>
                                <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                                Fetching...
                              </>
                            ) : (
                              <>
                                <Download className="h-3 w-3 mr-1" />
                                Get from Vimeo
                              </>
                            )}
                          </Button>
                        )}
                      </div>

                      {/* Image preview if exists */}
                      {editingPortfolioItem?.imageUrl && (
                        <div className="aspect-video bg-gray-100 rounded-md overflow-hidden relative mb-2">
                          <img 
                            src={editingPortfolioItem.imageUrl} 
                            alt="Preview" 
                            className="w-full h-full object-cover" 
                          />
                          <Button
                            type="button"
                            variant="destructive"
                            size="icon"
                            className="absolute top-2 right-2 h-7 w-7"
                            onClick={() => {
                              if (editingPortfolioItem) {
                                setEditingPortfolioItem({
                                  ...editingPortfolioItem,
                                  imageUrl: "",
                                });
                              }
                            }}
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      )}
                      
                      {/* Option 1: Enter URL */}
                      <Input 
                        id="imageUrl"
                        placeholder="Enter image URL (e.g. https://example.com/image.jpg)"
                        value={editingPortfolioItem?.imageUrl || ""}
                        onChange={(e) => {
                          if (editingPortfolioItem) {
                            setEditingPortfolioItem({
                              ...editingPortfolioItem,
                              imageUrl: e.target.value,
                              thumbnailUrl: e.target.value, // Set both for consistency
                            });
                          } else {
                            setEditingPortfolioItem({
                              ...(editingPortfolioItem || { id: 0, title: "" }),
                              imageUrl: e.target.value,
                              thumbnailUrl: e.target.value, // Set both for consistency
                            });
                          }
                        }}
                      />
                      
                      {/* Divider */}
                      <div className="relative my-2">
                        <div className="absolute inset-0 flex items-center">
                          <span className="w-full border-t" />
                        </div>
                        <div className="relative flex justify-center text-xs">
                          <span className="bg-background px-2 text-muted-foreground">OR</span>
                        </div>
                      </div>
                      
                      {/* Option 2: Upload file */}
                      <div className="mt-1">
                        <label 
                          htmlFor="image-upload" 
                          className="flex justify-center px-6 pt-5 pb-6 border-2 border-dashed rounded-md cursor-pointer hover:bg-muted/30 transition-colors"
                        >
                          <div className="space-y-1 text-center">
                            <Upload className="mx-auto h-8 w-8 text-muted-foreground" />
                            <div className="text-sm text-muted-foreground">
                              <span>Upload an image</span>
                              <p className="text-xs">PNG, JPG, WebP up to 10MB</p>
                            </div>
                          </div>
                          <input
                            id="image-upload"
                            type="file"
                            className="sr-only"
                            accept="image/*"
                            onChange={async (e) => {
                              const file = e.target.files?.[0];
                              if (!file) return;
                              
                              // Validate file is an image
                              if (!file.type.startsWith('image/')) {
                                toast({
                                  title: "Invalid File Type",
                                  description: "Please upload an image file (JPG, PNG, etc.)",
                                  variant: "destructive",
                                });
                                return;
                              }
                              
                              // Upload the image
                              try {
                                setFetchingThumbnail(true);
                                
                                // Create form data
                                const formData = new FormData();
                                formData.append('image', file);
                                
                                // Make sure we have a valid directorProfile with ID
                                if (!typedDirectorProfile || !typedDirectorProfile.id) {
                                  throw new Error("Director profile not found. Please refresh and try again.");
                                }
                                
                                // Upload the photo
                                const uploadResponse = await fetch(
                                  API_ROUTES.DIRECTOR_PORTFOLIO_IMAGE_UPLOAD(typedDirectorProfile.id),
                                  {
                                    method: 'POST',
                                    credentials: 'include',
                                    body: formData,
                                  }
                                );
                                
                                if (!uploadResponse.ok) {
                                  const errorData = await uploadResponse.json();
                                  throw new Error(errorData.message || "Failed to upload image");
                                }
                                
                                const { imageUrl } = await uploadResponse.json();
                                
                                // Update the portfolio item with the new image URL
                                // For manually uploaded images, set both imageUrl and thumbnailUrl
                                // for better compatibility and failover behavior
                                if (editingPortfolioItem) {
                                  setEditingPortfolioItem({
                                    ...editingPortfolioItem,
                                    imageUrl: imageUrl,
                                    thumbnailUrl: imageUrl,  // Set both for consistency
                                  });
                                } else {
                                  setEditingPortfolioItem({
                                    ...(editingPortfolioItem || { id: 0, title: "" }),
                                    imageUrl: imageUrl,
                                    thumbnailUrl: imageUrl,  // Set both for consistency
                                  });
                                }
                                
                                // Reset the file input
                                e.target.value = '';
                                
                                toast({
                                  title: "Image Uploaded",
                                  description: "Your image has been uploaded successfully.",
                                });
                              } catch (error) {
                                console.error('Error uploading image:', error);
                                toast({
                                  title: "Upload Failed",
                                  description: error instanceof Error ? error.message : "Failed to upload image",
                                  variant: "destructive",
                                });
                              } finally {
                                setFetchingThumbnail(false);
                              }
                            }}
                          />
                        </label>
                      </div>
                      
                      {editingPortfolioItem?.videoUrl?.includes('vimeo.com') && !fetchingThumbnail && !editingPortfolioItem?.imageUrl && (
                        <p className="text-xs text-muted-foreground mt-1">
                          Click "Get from Vimeo" to automatically fetch the video thumbnail
                        </p>
                      )}
                    </div>

                    {/* Metadata Fields Section */}
                    <div className="mt-6 space-y-4">
                      <h3 className="font-medium text-base">Visual Style & Creative Details</h3>
                      <p className="text-sm text-muted-foreground mb-4">
                        Add additional metadata to help clients understand your creative approach in this work.
                      </p>

                      {/* Visual Style */}
                      <div className="grid gap-2">
                        <label htmlFor="visualStyle" className="text-sm font-medium">Visual Style</label>
                        <Select
                          value={editingPortfolioItem?.visualStyle || ""}
                          onValueChange={(value) => {
                            if (editingPortfolioItem) {
                              setEditingPortfolioItem({
                                ...editingPortfolioItem,
                                visualStyle: value,
                              });
                            } else {
                              setEditingPortfolioItem({
                                ...(editingPortfolioItem || { id: 0, title: "" }),
                                visualStyle: value,
                              });
                            }
                          }}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select a visual style" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Cinematic/filmic">Cinematic/filmic</SelectItem>
                            <SelectItem value="Documentary/observational">Documentary/observational</SelectItem>
                            <SelectItem value="Highly stylized/design-focused">Highly stylized/design-focused</SelectItem>
                            <SelectItem value="Naturalistic/authentic">Naturalistic/authentic</SelectItem>
                            <SelectItem value="Experimental/avant-garde">Experimental/avant-garde</SelectItem>
                            <SelectItem value="Comedy/humorous">Comedy/humorous</SelectItem>
                            <SelectItem value="Emotionally driven">Emotionally driven</SelectItem>
                            <SelectItem value="Narrative-focused">Narrative-focused</SelectItem>
                            <SelectItem value="VFX/technically innovative">VFX/technically innovative</SelectItem>
                            <SelectItem value="Minimalist/simple">Minimalist/simple</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      {/* Theme */}
                      <div className="grid gap-2">
                        <label htmlFor="theme" className="text-sm font-medium">Theme</label>
                        <Input
                          id="theme"
                          placeholder="e.g. Coming of age, Achievement, Innovation"
                          value={editingPortfolioItem?.theme || ""}
                          onChange={(e) => {
                            if (editingPortfolioItem) {
                              setEditingPortfolioItem({
                                ...editingPortfolioItem,
                                theme: e.target.value,
                              });
                            } else {
                              setEditingPortfolioItem({
                                ...(editingPortfolioItem || { id: 0, title: "" }),
                                theme: e.target.value,
                              });
                            }
                          }}
                        />
                      </div>

                      {/* Mood */}
                      <div className="grid gap-2">
                        <label htmlFor="mood" className="text-sm font-medium">Mood</label>
                        <Input
                          id="mood"
                          placeholder="e.g. Uplifting, Melancholic, Tense"
                          value={editingPortfolioItem?.mood || ""}
                          onChange={(e) => {
                            if (editingPortfolioItem) {
                              setEditingPortfolioItem({
                                ...editingPortfolioItem,
                                mood: e.target.value,
                              });
                            } else {
                              setEditingPortfolioItem({
                                ...(editingPortfolioItem || { id: 0, title: "" }),
                                mood: e.target.value,
                              });
                            }
                          }}
                        />
                      </div>

                      {/* Grid for second row of metadata fields */}
                      <div className="grid grid-cols-2 gap-4">
                        {/* Pacing */}
                        <div className="grid gap-2">
                          <label htmlFor="pacing" className="text-sm font-medium">Pacing</label>
                          <Input
                            id="pacing"
                            placeholder="e.g. Fast, Rhythmic, Deliberate"
                            value={editingPortfolioItem?.pacing || ""}
                            onChange={(e) => {
                              if (editingPortfolioItem) {
                                setEditingPortfolioItem({
                                  ...editingPortfolioItem,
                                  pacing: e.target.value,
                                });
                              } else {
                                setEditingPortfolioItem({
                                  ...(editingPortfolioItem || { id: 0, title: "" }),
                                  pacing: e.target.value,
                                });
                              }
                            }}
                          />
                        </div>

                        {/* Color Palette */}
                        <div className="grid gap-2">
                          <label htmlFor="colorPalette" className="text-sm font-medium">Color Palette</label>
                          <Input
                            id="colorPalette"
                            placeholder="e.g. Warm, Monochromatic, Vibrant"
                            value={editingPortfolioItem?.colorPalette || ""}
                            onChange={(e) => {
                              if (editingPortfolioItem) {
                                setEditingPortfolioItem({
                                  ...editingPortfolioItem,
                                  colorPalette: e.target.value,
                                });
                              } else {
                                setEditingPortfolioItem({
                                  ...(editingPortfolioItem || { id: 0, title: "" }),
                                  colorPalette: e.target.value,
                                });
                              }
                            }}
                          />
                        </div>
                      </div>

                      {/* Grid for third row of metadata fields */}
                      <div className="grid grid-cols-2 gap-4">
                        {/* Lighting */}
                        <div className="grid gap-2">
                          <label htmlFor="lighting" className="text-sm font-medium">Lighting</label>
                          <Input
                            id="lighting"
                            placeholder="e.g. Natural, Dramatic, High-key"
                            value={editingPortfolioItem?.lighting || ""}
                            onChange={(e) => {
                              if (editingPortfolioItem) {
                                setEditingPortfolioItem({
                                  ...editingPortfolioItem,
                                  lighting: e.target.value,
                                });
                              } else {
                                setEditingPortfolioItem({
                                  ...(editingPortfolioItem || { id: 0, title: "" }),
                                  lighting: e.target.value,
                                });
                              }
                            }}
                          />
                        </div>

                        {/* Camerawork */}
                        <div className="grid gap-2">
                          <label htmlFor="camerawork" className="text-sm font-medium">Camerawork</label>
                          <Input
                            id="camerawork"
                            placeholder="e.g. Handheld, Steady, Tracking"
                            value={editingPortfolioItem?.camerawork || ""}
                            onChange={(e) => {
                              if (editingPortfolioItem) {
                                setEditingPortfolioItem({
                                  ...editingPortfolioItem,
                                  camerawork: e.target.value,
                                });
                              } else {
                                setEditingPortfolioItem({
                                  ...(editingPortfolioItem || { id: 0, title: "" }),
                                  camerawork: e.target.value,
                                });
                              }
                            }}
                          />
                        </div>
                      </div>

                      {/* Narrative Elements */}
                      <div className="grid gap-2">
                        <label htmlFor="narrativeElements" className="text-sm font-medium">Narrative Elements</label>
                        <Textarea
                          id="narrativeElements"
                          placeholder="Describe storytelling techniques used (e.g. non-linear, metaphorical, documentary)"
                          value={editingPortfolioItem?.narrativeElements || ""}
                          onChange={(e) => {
                            if (editingPortfolioItem) {
                              setEditingPortfolioItem({
                                ...editingPortfolioItem,
                                narrativeElements: e.target.value,
                              });
                            } else {
                              setEditingPortfolioItem({
                                ...(editingPortfolioItem || { id: 0, title: "" }),
                                narrativeElements: e.target.value,
                              });
                            }
                          }}
                        />
                      </div>

                      {/* Sound Design */}
                      <div className="grid gap-2">
                        <label htmlFor="soundDesign" className="text-sm font-medium">Sound Design</label>
                        <Input
                          id="soundDesign"
                          placeholder="e.g. Atmospheric, Minimal, Music-driven"
                          value={editingPortfolioItem?.soundDesign || ""}
                          onChange={(e) => {
                            if (editingPortfolioItem) {
                              setEditingPortfolioItem({
                                ...editingPortfolioItem,
                                soundDesign: e.target.value,
                              });
                            } else {
                              setEditingPortfolioItem({
                                ...(editingPortfolioItem || { id: 0, title: "" }),
                                soundDesign: e.target.value,
                              });
                            }
                          }}
                        />
                      </div>
                      
                      {/* Separator */}
                      <Separator className="my-4" />
                      
                      {/* New metadata fields section */}
                      <h3 className="font-medium text-base mt-8">Project & Production Details</h3>
                      <p className="text-sm text-muted-foreground mb-4">
                        Provide additional context about your role and the production specifics.
                      </p>
                      
                      {/* Creative Intent */}
                      <div className="grid gap-2">
                        <div className="flex justify-between items-center">
                          <label htmlFor="creativeIntent" className="text-sm font-medium">
                            Creative Intent <span className="text-rose-500">*</span>
                          </label>
                          <span className="text-xs text-muted-foreground">
                            {editingPortfolioItem?.creativeIntent?.length || 0}/150
                          </span>
                        </div>
                        <Textarea
                          id="creativeIntent"
                          placeholder="Describe your vision/concept for this piece"
                          value={editingPortfolioItem?.creativeIntent || ""}
                          maxLength={150}
                          onChange={(e) => {
                            if (editingPortfolioItem) {
                              setEditingPortfolioItem({
                                ...editingPortfolioItem,
                                creativeIntent: e.target.value,
                              });
                            } else {
                              setEditingPortfolioItem({
                                ...(editingPortfolioItem || { id: 0, title: "" }),
                                creativeIntent: e.target.value,
                              });
                            }
                          }}
                        />
                        <p className="text-xs text-muted-foreground">
                          Your statement about the vision and creative concept (150 chars max)
                        </p>
                      </div>
                      
                      {/* Technical Approach */}
                      <div className="grid gap-2">
                        <div className="flex justify-between items-center">
                          <label htmlFor="technicalApproach" className="text-sm font-medium">
                            Technical Approach <span className="text-rose-500">*</span>
                          </label>
                          <span className="text-xs text-muted-foreground">
                            {editingPortfolioItem?.technicalApproach?.length || 0}/150
                          </span>
                        </div>
                        <Textarea
                          id="technicalApproach"
                          placeholder="Describe production techniques, equipment choices, visual style"
                          value={editingPortfolioItem?.technicalApproach || ""}
                          maxLength={150}
                          onChange={(e) => {
                            if (editingPortfolioItem) {
                              setEditingPortfolioItem({
                                ...editingPortfolioItem,
                                technicalApproach: e.target.value,
                              });
                            } else {
                              setEditingPortfolioItem({
                                ...(editingPortfolioItem || { id: 0, title: "" }),
                                technicalApproach: e.target.value,
                              });
                            }
                          }}
                        />
                        <p className="text-xs text-muted-foreground">
                          Production techniques, equipment choices, visual approach (150 chars max)
                        </p>
                      </div>
                      
                      {/* Client/Brand Context */}
                      <div className="grid gap-2">
                        <div className="flex justify-between items-center">
                          <label htmlFor="clientContext" className="text-sm font-medium">
                            Client/Brand Context
                          </label>
                          <span className="text-xs text-muted-foreground">
                            {editingPortfolioItem?.clientContext?.length || 0}/100
                          </span>
                        </div>
                        <Textarea
                          id="clientContext"
                          placeholder="Industry, campaign goals, target audience"
                          value={editingPortfolioItem?.clientContext || ""}
                          maxLength={100}
                          onChange={(e) => {
                            if (editingPortfolioItem) {
                              setEditingPortfolioItem({
                                ...editingPortfolioItem,
                                clientContext: e.target.value,
                              });
                            } else {
                              setEditingPortfolioItem({
                                ...(editingPortfolioItem || { id: 0, title: "" }),
                                clientContext: e.target.value,
                              });
                            }
                          }}
                        />
                        <p className="text-xs text-muted-foreground">
                          Industry, campaign goals, target audience (100 chars max)
                        </p>
                      </div>
                      
                      {/* Row for Director Role and Budget Tier */}
                      <div className="grid grid-cols-2 gap-4 mt-2">
                        {/* Director Role */}
                        <div className="grid gap-2">
                          <label htmlFor="directorRole" className="text-sm font-medium">Director's Role</label>
                          <Select
                            value={editingPortfolioItem?.directorRole || ""}
                            onValueChange={(value: DirectorRole) => {
                              if (editingPortfolioItem) {
                                setEditingPortfolioItem({
                                  ...editingPortfolioItem,
                                  directorRole: value,
                                });
                              } else {
                                setEditingPortfolioItem({
                                  ...(editingPortfolioItem || { id: 0, title: "" }),
                                  directorRole: value,
                                });
                              }
                            }}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Select your role" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="director_only">Director only</SelectItem>
                              <SelectItem value="director_dp">Director + DP</SelectItem>
                              <SelectItem value="director_editor">Director + Editor</SelectItem>
                              <SelectItem value="full_creative_lead">Full Creative Lead</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        
                        {/* Budget Tier */}
                        <div className="grid gap-2">
                          <label htmlFor="budgetTier" className="text-sm font-medium">Budget Tier</label>
                          <Select
                            value={editingPortfolioItem?.budgetTier || ""}
                            onValueChange={(value: BudgetTier) => {
                              if (editingPortfolioItem) {
                                setEditingPortfolioItem({
                                  ...editingPortfolioItem,
                                  budgetTier: value,
                                });
                              } else {
                                setEditingPortfolioItem({
                                  ...(editingPortfolioItem || { id: 0, title: "" }),
                                  budgetTier: value,
                                });
                              }
                            }}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Select budget level" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="low_budget">Low Budget</SelectItem>
                              <SelectItem value="mid_range">Mid-Range</SelectItem>
                              <SelectItem value="high_end">High-End</SelectItem>
                              <SelectItem value="premium">Premium</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                      
                      {/* Production Challenges */}
                      <div className="grid gap-2 mt-2">
                        <div className="flex justify-between items-center">
                          <label htmlFor="productionChallenges" className="text-sm font-medium">
                            Production Challenges
                          </label>
                          <span className="text-xs text-muted-foreground">
                            {editingPortfolioItem?.productionChallenges?.length || 0}/150
                          </span>
                        </div>
                        <Textarea
                          id="productionChallenges"
                          placeholder="Describe obstacles you overcame during production"
                          value={editingPortfolioItem?.productionChallenges || ""}
                          maxLength={150}
                          onChange={(e) => {
                            if (editingPortfolioItem) {
                              setEditingPortfolioItem({
                                ...editingPortfolioItem,
                                productionChallenges: e.target.value,
                              });
                            } else {
                              setEditingPortfolioItem({
                                ...(editingPortfolioItem || { id: 0, title: "" }),
                                productionChallenges: e.target.value,
                              });
                            }
                          }}
                        />
                        <p className="text-xs text-muted-foreground">
                          Obstacles overcome during production (150 chars max)
                        </p>
                      </div>
                      
                      {/* Creative Categories */}
                      <div className="grid gap-2 mt-4">
                        <label htmlFor="creativeCategories" className="text-sm font-medium">
                          Creative Categories
                        </label>
                        <div className="border rounded-md p-3 bg-muted/20">
                          <div className="flex flex-wrap gap-2">
                            {/* Display selected creative categories */}
                            {editingPortfolioItem?.creativeCategories?.map((category) => (
                              <Badge 
                                key={category} 
                                variant="secondary"
                                className="flex items-center gap-1"
                              >
                                {category.replace('_', ' ')}
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  className="h-4 w-4 rounded-full hover:bg-muted"
                                  onClick={() => {
                                    if (editingPortfolioItem) {
                                      setEditingPortfolioItem({
                                        ...editingPortfolioItem,
                                        creativeCategories: editingPortfolioItem.creativeCategories?.filter(
                                          (c) => c !== category
                                        ) || [],
                                      });
                                    }
                                  }}
                                >
                                  <X className="h-3 w-3" />
                                </Button>
                              </Badge>
                            ))}
                            
                            {/* Show a message if no categories are selected */}
                            {(!editingPortfolioItem?.creativeCategories || editingPortfolioItem.creativeCategories.length === 0) && (
                              <p className="text-sm text-muted-foreground">
                                No categories selected. Select from the options below.
                              </p>
                            )}
                          </div>
                          
                          {/* Category options */}
                          <div className="mt-2 pt-2 border-t">
                            <p className="text-xs font-medium text-muted-foreground mb-2">
                              Select categories that best describe this work:
                            </p>
                            <div className="flex flex-wrap gap-2">
                              {["narrative", "documentary", "comedy", "beauty", "automotive", 
                                "lifestyle", "emotional", "conceptual", "action", 
                                "product_focused", "dialogue_driven", "testimonial"].map((category) => (
                                <Badge
                                  key={category}
                                  variant="outline"
                                  className="cursor-pointer hover:bg-muted"
                                  onClick={() => {
                                    if (editingPortfolioItem) {
                                      const currentCategories = editingPortfolioItem.creativeCategories || [];
                                      // Only add if not already included
                                      if (!currentCategories.includes(category as CreativeCategory)) {
                                        setEditingPortfolioItem({
                                          ...editingPortfolioItem,
                                          creativeCategories: [...currentCategories, category as CreativeCategory],
                                        });
                                      }
                                    } else {
                                      setEditingPortfolioItem({
                                        ...(editingPortfolioItem || { id: 0, title: "" }),
                                        creativeCategories: [category as CreativeCategory],
                                      });
                                    }
                                  }}
                                >
                                  {category.replace('_', ' ')}
                                </Badge>
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>
                      
                      {/* Visual Styles */}
                      <div className="grid gap-2 mt-4">
                        <label htmlFor="visualStyles" className="text-sm font-medium">
                          Visual Styles
                        </label>
                        <div className="border rounded-md p-3 bg-muted/20">
                          <div className="flex flex-wrap gap-2">
                            {/* Display selected visual styles */}
                            {editingPortfolioItem?.visualStyles?.map((style) => (
                              <Badge 
                                key={style} 
                                variant="secondary"
                                className="flex items-center gap-1"
                              >
                                {style.replace('_', '/')}
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  className="h-4 w-4 rounded-full hover:bg-muted"
                                  onClick={() => {
                                    if (editingPortfolioItem) {
                                      setEditingPortfolioItem({
                                        ...editingPortfolioItem,
                                        visualStyles: editingPortfolioItem.visualStyles?.filter(
                                          (s) => s !== style
                                        ) || [],
                                      });
                                    }
                                  }}
                                >
                                  <X className="h-3 w-3" />
                                </Button>
                              </Badge>
                            ))}
                            
                            {/* Show a message if no styles are selected */}
                            {(!editingPortfolioItem?.visualStyles || editingPortfolioItem.visualStyles.length === 0) && (
                              <p className="text-sm text-muted-foreground">
                                No visual styles selected. Select from the options below.
                              </p>
                            )}
                          </div>
                          
                          {/* Style options */}
                          <div className="mt-2 pt-2 border-t">
                            <p className="text-xs font-medium text-muted-foreground mb-2">
                              Select visual styles that best describe this work:
                            </p>
                            <div className="flex flex-wrap gap-2">
                              {["cinematic", "raw_authentic", "stylized", "minimalist", 
                                "vibrant", "moody", "futuristic", "vintage", 
                                "high_contrast", "whimsical", "gritty", "elegant", "surreal"].map((style) => (
                                <Badge
                                  key={style}
                                  variant="outline"
                                  className="cursor-pointer hover:bg-muted"
                                  onClick={() => {
                                    if (editingPortfolioItem) {
                                      const currentStyles = editingPortfolioItem.visualStyles || [];
                                      // Only add if not already included
                                      if (!currentStyles.includes(style as VisualStyleTag)) {
                                        setEditingPortfolioItem({
                                          ...editingPortfolioItem,
                                          visualStyles: [...currentStyles, style as VisualStyleTag],
                                        });
                                      }
                                    } else {
                                      setEditingPortfolioItem({
                                        ...(editingPortfolioItem || { id: 0, title: "" }),
                                        visualStyles: [style as VisualStyleTag],
                                      });
                                    }
                                  }}
                                >
                                  {style.replace('_', '/')}
                                </Badge>
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  <DialogFooter>
                    <Button 
                      variant="outline" 
                      onClick={() => setIsPortfolioDialogOpen(false)}
                    >
                      Cancel
                    </Button>
                    <Button 
                      type="submit"
                      disabled={!editingPortfolioItem?.title || addPortfolioItemMutation.isPending || removePortfolioItemMutation.isPending}
                      onClick={() => {
                        if (!editingPortfolioItem?.title) return;
                        
                        if (!editingPortfolioItem.id) {
                          // Adding a new item
                          const newItem = { ...editingPortfolioItem, id: undefined };
                          handleAddPortfolioItem(newItem);
                        } else {
                          // Updating existing item
                          handleUpdatePortfolioItem(editingPortfolioItem);
                        }
                      }}
                    >
                      {addPortfolioItemMutation.isPending || removePortfolioItemMutation.isPending ? (
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      ) : null}
                      {editingPortfolioItem?.id ? "Update" : "Add"}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </TabsContent>

            <TabsContent value="tags">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Your Tags</CardTitle>
                    <CardDescription>
                      These tags help clients find your profile and match you with relevant projects.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    {tagsLoading ? (
                      <div className="flex justify-center py-8">
                        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                      </div>
                    ) : selectedTags.length === 0 ? (
                      <div className="text-center py-8 text-muted-foreground">
                        <TagIcon className="h-12 w-12 mx-auto mb-2 opacity-20" />
                        <p>You haven't added any tags yet.</p>
                        <p className="text-sm">Tags help clients discover your profile.</p>
                      </div>
                    ) : (
                      Object.entries(groupedSelectedTags).map(([category, tags]) => (
                        <div key={category} className="space-y-2">
                          <h3 className="text-sm font-medium text-muted-foreground capitalize">{category}</h3>
                          <div className="flex flex-wrap gap-2">
                            {tags.map((tag) => (
                              <Badge 
                                key={tag.id} 
                                variant="outline"
                                className="flex items-center gap-1 group"
                              >
                                {tag.name}
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  className="h-4 w-4 rounded-full opacity-50 group-hover:opacity-100"
                                  onClick={() => handleRemoveTag(tag.id)}
                                >
                                  <span className="sr-only">Remove</span>
                                  <svg
                                    xmlns="http://www.w3.org/2000/svg"
                                    fill="none"
                                    viewBox="0 0 24 24"
                                    strokeWidth={1.5}
                                    stroke="currentColor"
                                    className="h-3 w-3"
                                  >
                                    <path
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                      d="M6 18L18 6M6 6l12 12"
                                    />
                                  </svg>
                                </Button>
                              </Badge>
                            ))}
                          </div>
                        </div>
                      ))
                    )}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Available Tags</CardTitle>
                    <CardDescription>
                      Add relevant tags to your profile to improve your matching.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    {allTagsLoading ? (
                      <div className="flex justify-center py-8">
                        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                      </div>
                    ) : availableTags.length === 0 ? (
                      <div className="text-center py-8 text-muted-foreground">
                        <TagIcon className="h-12 w-12 mx-auto mb-2 opacity-20" />
                        <p>No more tags available.</p>
                        <p className="text-sm">You've added all available tags.</p>
                      </div>
                    ) : (
                      Object.entries(groupedAvailableTags).map(([category, tags]) => (
                        <div key={category} className="space-y-2">
                          <h3 className="text-sm font-medium text-muted-foreground capitalize">{category}</h3>
                          <div className="flex flex-wrap gap-2">
                            {tags.map((tag) => (
                              <Badge 
                                key={tag.id} 
                                variant="secondary"
                                className="cursor-pointer hover:bg-secondary/80"
                                onClick={() => handleAddTag(tag.id)}
                              >
                                {tag.name}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      ))
                    )}
                  </CardContent>
                </Card>
              </div>
              <div className="flex justify-end mt-6">
                <Button
                  type="submit"
                  onClick={form.handleSubmit(onSubmit)}
                  disabled={updateProfileMutation.isPending}
                >
                  {updateProfileMutation.isPending ? (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4 mr-2" />
                  )}
                  Save Changes
                </Button>
              </div>
            </TabsContent>

            <TabsContent value="spotify">
              <Card>
                <CardHeader>
                  <CardTitle>Spotify Integration</CardTitle>
                  <CardDescription>
                    Connect your Spotify account for music-based project matching.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="h-10 w-10 rounded-full bg-green-500 flex items-center justify-center">
                      <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-white">
                        <path d="M9 18V5l12-2v13"></path>
                        <circle cx="6" cy="18" r="3"></circle>
                        <circle cx="18" cy="16" r="3"></circle>
                      </svg>
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold">Music-based Matching</h3>
                      <p className="text-sm text-muted-foreground">
                        Share your musical taste to enhance our AI-powered director matching
                      </p>
                    </div>
                  </div>

                  <div className="bg-slate-50 p-4 rounded-lg border border-slate-200 mb-6">
                    <p className="text-sm mb-2">
                      <strong>Why connect Spotify?</strong>
                    </p>
                    <p className="text-sm text-slate-700 mb-4">
                      By sharing your Spotify username and allowing playlist analysis, our AI can better understand your music taste and match you with projects that align with your aesthetic sensibilities. Music is a powerful way to communicate creative vision.
                    </p>
                    <p className="text-xs text-slate-500">
                      We never access your private Spotify data without permission, and you can revoke access at any time.
                    </p>
                  </div>

                  {/* Super Simple Static Form for Debugging */}
                  <div className="border border-slate-200 rounded-lg p-4 mb-6 bg-slate-50">
                    <h4 className="font-medium mb-3">Direct Spotify Connection (Debug Version)</h4>
                    <form 
                      action="/api/directors/17/music-preferences"
                      method="POST"
                      encType="application/x-www-form-urlencoded"
                      className="space-y-4"
                    >
                      <div className="space-y-2">
                        <label htmlFor="spotifyUsername" className="text-sm font-medium">
                          Spotify Username
                        </label>
                        <input
                          type="text"
                          id="spotifyUsername"
                          name="spotifyUsername"
                          className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm"
                          placeholder="your_spotify_username"
                        />
                        <p className="text-xs text-muted-foreground">
                          Enter your Spotify username to enable music-based project matching
                        </p>
                      </div>
                      
                      <div className="flex items-start space-x-3 space-y-0 rounded-md border p-4">
                        {/* Add a hidden field to ensure the field is always sent in the form */}
                        <input 
                          type="hidden" 
                          name="allowPlaylistAnalysis" 
                          value="false" 
                        />
                        <input
                          type="checkbox"
                          id="allowPlaylistAnalysis"
                          name="allowPlaylistAnalysis"
                          value="true"
                          className="h-4 w-4 mt-1 rounded"
                        />
                        <div className="space-y-1 leading-none">
                          <label htmlFor="allowPlaylistAnalysis" className="text-sm font-medium">
                            Allow Playlist Analysis
                          </label>
                          <p className="text-xs text-muted-foreground">
                            Permit our AI to analyze your public playlists for better creative matching.
                          </p>
                        </div>
                      </div>
                      
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            const usernameEl = document.getElementById('spotifyUsername') as HTMLInputElement | null;
                            const checkboxEl = document.getElementById('allowPlaylistAnalysis') as HTMLInputElement | null;
                            
                            console.log("Form state:", {
                              directorId: 17,
                              spotifyUsername: usernameEl?.value || "",
                              allowPlaylistAnalysis: checkboxEl?.checked || false
                            });
                            
                            alert("Debug info logged to console. Submitting form now...");
                            
                            const form = document.querySelector('form[action*="music-preferences"]');
                            if (form) {
                              (form as HTMLFormElement).submit();
                            }
                          }}
                          className="inline-flex items-center justify-center rounded-md text-sm font-medium bg-slate-500 text-white h-9 px-4 py-2"
                        >
                          Debug & Submit
                        </button>
                        
                        <button
                          type="submit"
                          className="inline-flex items-center justify-center rounded-md text-sm font-medium bg-primary text-primary-foreground h-9 px-4 py-2"
                        >
                          Save Spotify Preferences
                        </button>
                      </div>
                    </form>
                  </div>

                  {/* Super Simple Hardcoded Form */}
                  <div className="border border-primary/20 rounded-lg p-4 mb-8 mt-4 bg-primary/5">
                    <h3 className="text-lg font-semibold mb-2">Debug Form - Direct API Post</h3>
                    <p className="text-sm text-muted-foreground mb-4">This is a simplified version that posts directly to the API endpoint.</p>
                    
                    <form action="/api/directors/17/music-preferences" method="POST">
                      <div className="space-y-4">
                        <div>
                          <label htmlFor="spotifyUsername_debug" className="block text-sm font-medium mb-1">
                            Spotify Username
                          </label>
                          <input
                            type="text"
                            id="spotifyUsername_debug"
                            name="spotifyUsername"
                            className="w-full p-2 border rounded-md"
                            placeholder="your_spotify_username"
                          />
                        </div>
                        
                        <div className="flex items-center space-x-2">
                          <input
                            type="hidden"
                            name="allowPlaylistAnalysis"
                            value="false"
                          />
                          <input
                            type="checkbox"
                            id="allowPlaylistAnalysis_debug"
                            name="allowPlaylistAnalysis"
                            value="true"
                            className="h-4 w-4"
                          />
                          <label htmlFor="allowPlaylistAnalysis_debug" className="text-sm">
                            Allow Playlist Analysis
                          </label>
                        </div>
                        
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              const username = (document.getElementById('spotifyUsername_debug') as HTMLInputElement).value;
                              const allowAnalysis = (document.getElementById('allowPlaylistAnalysis_debug') as HTMLInputElement).checked;
                              
                              console.log("Debug form data:", {
                                spotifyUsername: username,
                                allowPlaylistAnalysis: allowAnalysis
                              });
                              
                              alert("Form data logged to console. Submitting now...");
                              
                              const debugForm = document.querySelector('form[action*="music-preferences"]');
                              if (debugForm) {
                                (debugForm as HTMLFormElement).submit();
                              }
                            }}
                            className="bg-yellow-600 hover:bg-yellow-700 text-white px-4 py-2 rounded text-sm"
                          >
                            Debug & Submit
                          </button>
                          <button
                            type="submit"
                            className="bg-primary hover:bg-primary/90 text-white px-4 py-2 rounded text-sm"
                          >
                            Save Spotify Settings
                          </button>
                        </div>
                      </div>
                    </form>
                  </div>
                  
                  <FormField
                    control={form.control}
                    name="spotifyUsername"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Spotify Username</FormLabel>
                        <FormControl>
                          <Input 
                            placeholder="your_spotify_username" 
                            {...field} 
                          />
                        </FormControl>
                        <FormDescription>
                          Enter your Spotify username to enable music-based project matching
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="allowPlaylistAnalysis"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                        <FormControl>
                          <Checkbox
                            checked={field.value}
                            onCheckedChange={field.onChange}
                          />
                        </FormControl>
                        <div className="space-y-1 leading-none">
                          <FormLabel>Allow Playlist Analysis</FormLabel>
                          <FormDescription>
                            Permit our AI to analyze your public playlists for better creative matching. This helps us understand your musical preferences and aesthetic sensibilities.
                          </FormDescription>
                        </div>
                      </FormItem>
                    )}
                  />
                </CardContent>
                <CardFooter className="flex justify-end">
                  <Button
                    type="submit"
                    onClick={form.handleSubmit(onSubmit)}
                    disabled={updateProfileMutation.isPending}
                  >
                    {updateProfileMutation.isPending ? (
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    ) : (
                      <Save className="h-4 w-4 mr-2" />
                    )}
                    Save Changes
                  </Button>
                </CardFooter>
              </Card>
            </TabsContent>
          </Form>
        </Tabs>
      </div>
    </DirectorLayout>
  );
}