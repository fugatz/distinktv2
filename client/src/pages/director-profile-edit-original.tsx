/*
 * ⚠️  DEPRECATED FILE - DO NOT USE ⚠️
 * 
 * This file contains the old director profile edit logic with incorrect image priority.
 * 
 * ISSUE: Components were checking directorProfile.photoUrl before user.profileImageUrl
 * FIXED IN: client/src/pages/director-profile-edit.tsx
 * 
 * This file is kept for reference only. All development should use the main file.
 * Date deprecated: August 5, 2025
 */

import { useState, useEffect } from "react";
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

import { customUrlValidation } from "@/lib/validation-utils";



import DirectorLayout from "@/components/director/layout";
import { SpotifyOAuthForm } from "@/components/questionnaire/spotify-oauth-form";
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
import { ChangePasswordForm } from "@/components/auth/change-password-form";
import { LocationPreferenceSelector } from "@/components/location/LocationPreferenceSelector";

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
  territories: z.array(z.string()).optional(),
  dayRate: z.coerce.number().optional(),
  instagramUrl: customUrlValidation("Please enter a valid Instagram URL"),
  snapchatUrl: customUrlValidation("Please enter a valid Snapchat URL"),
  phoneNumber: z.string().optional(),
  immigrationStatus: z.string().optional(),
  // Location preference fields
  locationStrategy: z.enum(["anywhere", "inclusive", "exclusive", "home_base_only"]).optional(),
  preferredCountries: z.array(z.string()).optional(),
  excludedCountries: z.array(z.string()).optional(),
  homeBaseCountry: z.string().optional(),
  homeBaseCity: z.string().optional(),
  homeBaseLat: z.number().optional(),
  homeBaseLng: z.number().optional(),
  maxTravelDistance: z.number().optional(),
  remoteWorkAvailable: z.boolean().optional(),
  locationNotes: z.string().optional(),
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
  territories?: string[];
  dayRate?: number;
  instagramUrl?: string;
  snapchatUrl?: string;
  phoneNumber?: string;
  immigrationStatus?: string;

  // Location preference fields
  locationStrategy?: "anywhere" | "inclusive" | "exclusive" | "home_base_only";
  preferredCountries?: string[];
  excludedCountries?: string[];
  homeBaseCountry?: string;
  homeBaseCity?: string;
  homeBaseLat?: number;
  homeBaseLng?: number;
  maxTravelDistance?: number;
  remoteWorkAvailable?: boolean;
  locationNotes?: string;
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
  

  const [fetchingThumbnail, setFetchingThumbnail] = useState(false);
  const [reelThumbnailUrl, setReelThumbnailUrl] = useState<string | null>(null);
  const [profilePhotoUrl, setProfilePhotoUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  // Debug authentication state
  console.log("Authentication state:", { 
    user: user ? { id: user.id, role: user.role, email: user.email } : null,
    isAuthenticated: !!user,
    isDirector: user?.role === "director"
  });

  // Fetch the current user's director profile using the proper endpoint
  const {
    data: userDirectorProfile,
    isLoading: userProfileLoading,
    error: userProfileError,
  } = useQuery({
    queryKey: ["/api/director/profile/current"],
    queryFn: async () => {
      console.log("Making request to /api/director/profile/current");
      const res = await fetch("/api/director/profile/current", {
        method: "GET",
        credentials: "include",
      });
      
      if (!res.ok) {
        const errorText = await res.text();
        console.error("Director profile fetch failed:", res.status, errorText);
        throw new Error(`Failed to fetch director profile: ${res.status}`);
      }
      
      const data = await res.json();
      console.log("Director profile data received:", data);
      return data;
    },
    enabled: !!user && user.role === "director",
  });
  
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
      territories: [],
      dayRate: undefined,
      instagramUrl: "",
      snapchatUrl: "",
      phoneNumber: "",
      immigrationStatus: "",
      // Location preference fields
      locationStrategy: "anywhere" as const,
      preferredCountries: [],
      excludedCountries: [],
      homeBaseCountry: "",
      homeBaseCity: "",
      homeBaseLat: undefined,
      homeBaseLng: undefined,
      maxTravelDistance: 500,
      remoteWorkAvailable: false,
      locationNotes: "",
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
      
      return await apiRequest(
        "PATCH",
        API_ROUTES.DIRECTOR_PHOTO(typedDirectorProfile.id),
        { photoUrl }
      );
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
        territories: typedDirectorProfile.territories || [],
        dayRate: typedDirectorProfile.dayRate || undefined,
        instagramUrl: typedDirectorProfile.instagramUrl || "",
        snapchatUrl: typedDirectorProfile.snapchatUrl || "",
        phoneNumber: typedDirectorProfile.phoneNumber || "",
        immigrationStatus: typedDirectorProfile.immigrationStatus || "",
        // Location preference fields
        locationStrategy: typedDirectorProfile.locationStrategy || "anywhere",
        preferredCountries: typedDirectorProfile.preferredCountries || [],
        excludedCountries: typedDirectorProfile.excludedCountries || [],
        homeBaseCountry: typedDirectorProfile.homeBaseCountry || "",
        homeBaseCity: typedDirectorProfile.homeBaseCity || "",
        homeBaseLat: typedDirectorProfile.homeBaseLat || undefined,
        homeBaseLng: typedDirectorProfile.homeBaseLng || undefined,
        maxTravelDistance: typedDirectorProfile.maxTravelDistance || 500,
        remoteWorkAvailable: typedDirectorProfile.remoteWorkAvailable || false,
        locationNotes: typedDirectorProfile.locationNotes || "",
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
        return isNotSelected && tag.type?.toLowerCase() === "self";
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
      
      return await apiRequest(
        "PATCH",
        API_ROUTES.DIRECTOR(typedDirectorProfile.id),
        data
      );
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
      
      return await apiRequest(
        "POST",
        API_ROUTES.DIRECTOR_TAGS(typedDirectorProfile.id),
        { tagId }
      );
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
    console.log('🔍 Form submission data:', JSON.stringify(data, null, 2));
    console.log('🔍 Location preference fields being submitted:', {
      locationStrategy: data.locationStrategy,
      preferredCountries: data.preferredCountries,
      excludedCountries: data.excludedCountries,
      homeBaseCountry: data.homeBaseCountry,
      homeBaseCity: data.homeBaseCity,
      homeBaseLat: data.homeBaseLat,
      homeBaseLng: data.homeBaseLng,
      maxTravelDistance: data.maxTravelDistance,
      remoteWorkAvailable: data.remoteWorkAvailable,
      locationNotes: data.locationNotes,
    });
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
            <TabsTrigger value="location">Location Preferences</TabsTrigger>
            <TabsTrigger value="tags">Tags & Categories</TabsTrigger>
            <TabsTrigger value="spotify">Spotify</TabsTrigger>
            <TabsTrigger value="security">Security</TabsTrigger>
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
                          <Input 
                            placeholder="e.g. North America, Europe" 
                            value={Array.isArray(field.value) ? field.value.join(', ') : field.value || ''}
                            onChange={(e) => {
                              const value = e.target.value;
                              const territories = value.split(',').map(t => t.trim()).filter(Boolean);
                              field.onChange(territories);
                            }}
                          />
                        </FormControl>
                        <FormDescription>
                          The territories you're able to work in (comma-separated).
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

            <TabsContent value="location">
              <Card>
                <CardHeader>
                  <CardTitle>Location Preferences</CardTitle>
                  <CardDescription>
                    Configure where you're available to work and your travel preferences. This helps us match you with projects in suitable locations.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <LocationPreferenceSelector
                    strategy={form.watch("locationStrategy") || "anywhere"}
                    preferredCountries={form.watch("preferredCountries") || []}
                    excludedCountries={form.watch("excludedCountries") || []}
                    homeBaseCountry={form.watch("homeBaseCountry") || ""}
                    homeBaseCity={form.watch("homeBaseCity") || ""}
                    maxTravelDistance={form.watch("maxTravelDistance") || 500}
                    remoteWorkAvailable={form.watch("remoteWorkAvailable") || false}
                    onStrategyChange={(strategy) => form.setValue("locationStrategy", strategy as any)}
                    onCountriesChange={(preferred, excluded) => {
                      form.setValue("preferredCountries", preferred);
                      form.setValue("excludedCountries", excluded);
                    }}
                    onHomeBaseChange={(country, city) => {
                      form.setValue("homeBaseCountry", country);
                      form.setValue("homeBaseCity", city);
                    }}
                    onMaxTravelDistanceChange={(distance) => form.setValue("maxTravelDistance", distance)}
                    onRemoteWorkChange={(available) => form.setValue("remoteWorkAvailable", available)}
                    talentType="director"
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

                  <SpotifyOAuthForm 
                    directorId={typedDirectorProfile?.id || 0}
                    initialData={null}
                    onSubmit={() => {}}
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

            <TabsContent value="security">
              <Card>
                <CardHeader>
                  <CardTitle>Security Settings</CardTitle>
                  <CardDescription>
                    Manage your account security and password
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex justify-center">
                    <ChangePasswordForm />
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Form>
        </Tabs>
      </div>
    </DirectorLayout>
  );
}