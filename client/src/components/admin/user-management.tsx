import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { User, userRoles, userStatuses } from "@shared/schema";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Search, Plus, Edit, Trash2, Filter, Lock, Unlock, 
  CheckCircle, XCircle, UserPlus, AlertTriangle, Power, UserCog,
  Archive, ArchiveRestore, Image, Tag as TagIcon, Eye, Music
} from "lucide-react";
import { useLocation } from "wouter";
import DirectorPhotoDialog from "./director-photo-dialog";
import TagManagement from "./tag-management";
import { useTags, type Tag } from "@/hooks/use-tags";
import { 
  Table, 
  TableBody, 
  TableCaption, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { format } from "date-fns";
import { Switch } from "@/components/ui/switch";

// Form schema for editing user
const userFormSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters."),
  email: z.string().email("Invalid email address."),
  role: z.enum(userRoles),
  verified: z.boolean().optional(),
  status: z.enum(userStatuses).optional(),
  password: z.string().optional().refine(
    (val) => !val || val.length >= 6,
    "Password must be at least 6 characters."
  ),
});

type UserFormValues = z.infer<typeof userFormSchema>;

export default function UserManagement() {
  const { toast } = useToast();
  const [, navigate] = useLocation();
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isArchiveDialogOpen, setIsArchiveDialogOpen] = useState(false);
  const [isPhotoDialogOpen, setIsPhotoDialogOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [selectedDirectorId, setSelectedDirectorId] = useState<number | null>(null);
  const [selectedDirectorName, setSelectedDirectorName] = useState<string>("");
  const [currentPhotoUrl, setCurrentPhotoUrl] = useState<string | null>(null);
  const [showTagManagement, setShowTagManagement] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("all");
  const [verifiedFilter, setVerifiedFilter] = useState<string>("any");
  const [activeTab, setActiveTab] = useState("all");
  const [includeArchived, setIncludeArchived] = useState(false);

  // Invalidate cache when component mounts (matching photographer admin pattern)
  useEffect(() => {
    queryClient.invalidateQueries({ queryKey: ['/api/admin/users'] });
    queryClient.invalidateQueries({ queryKey: ['/api/admin/music-analysis/users'] });
  }, []);

  // Fetch Spotify connection data for directors (with proper auth pattern)
  const { data: spotifyUsers = [] } = useQuery({
    queryKey: ['/api/admin/music-analysis/users'],
    staleTime: 0, // Always fetch fresh data
    gcTime: 0,    // Don't cache the data
    refetchOnMount: true,
    refetchOnWindowFocus: true,
    retry: 1
  });

  // Helper function to check if user has Spotify connected
  const getUserSpotifyStatus = (userId: number) => {
    const spotifyUser = spotifyUsers.find((su: any) => su.userId === userId);
    return spotifyUser?.spotifyConnected || false;
  };

  // Fetch users (with proper auth pattern matching photographer admin)
  const { 
    data: users = [], // Provide empty array as default value
    isLoading,
    isError,
    error 
  } = useQuery<User[]>({
    queryKey: ['/api/admin/users', searchQuery, roleFilter, verifiedFilter, activeTab, includeArchived],
    staleTime: 0, // Always fetch fresh data
    gcTime: 0,    // Don't cache the data (renamed from cacheTime in v5)
    refetchOnMount: true,
    refetchOnWindowFocus: true,
    retry: 1
  });

  // Form for editing users
  const form = useForm<UserFormValues>({
    resolver: zodResolver(userFormSchema),
    defaultValues: {
      name: "",
      email: "",
      role: "client",
      verified: false,
    }
  });

  // Reset form when dialog closes
  const resetForm = () => {
    form.reset({
      name: "",
      email: "",
      role: "client",
      verified: false,
      status: "active",
      password: "",
    });
  };

  // Set form values for editing
  const setupEditForm = (user: User) => {
    form.reset({
      name: user.name,
      email: user.email,
      role: user.role as any,
      verified: user.verified as boolean,
      status: (user.status as any) || "active",
      password: "",
    });
    setSelectedUser(user);
    setIsEditDialogOpen(true);
  };

  // Update user mutation
  const updateUser = useMutation({
    mutationFn: (data: UserFormValues & { id: number }) => {
      const updateData: any = {
        name: data.name,
        email: data.email,
        role: data.role,
        verified: data.verified,
        status: data.status,
      };
      
      // Only include password if it was provided
      if (data.password) {
        updateData.password = data.password;
      }
      
      return apiRequest(
        'PATCH',
        `/api/admin/users/${data.id}`,
        updateData
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/users'] });
      toast({
        title: "Success",
        description: "User updated successfully",
      });
      setIsEditDialogOpen(false);
      resetForm();
      setSelectedUser(null);
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update user",
        variant: "destructive",
      });
    }
  });

  // Toggle user verification mutation
  const toggleUserVerification = useMutation({
    mutationFn: ({ id, verified }: { id: number, verified: boolean }) => {
      return apiRequest(
        'PATCH',
        `/api/admin/users/${id}/verify`, 
        { verified }
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/users'] });
      toast({
        title: "Success",
        description: "User verification updated",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update user verification",
        variant: "destructive",
      });
    }
  });

  // Archive user mutation (soft delete)
  const archiveUser = useMutation({
    mutationFn: (id: number) => {
      return apiRequest(
        'DELETE',
        `/api/admin/users/${id}`
      );
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/users'] });
      toast({
        title: "Success",
        description: "User archived successfully",
      });
      setIsArchiveDialogOpen(false);
      setSelectedUser(null);
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to archive user",
        variant: "destructive",
      });
    }
  });

  // Generate music analysis mutation
  const generateMusicAnalysis = useMutation({
    mutationFn: (userId: number) => {
      return apiRequest(
        'POST',
        `/api/admin/users/${userId}/generate-music-analysis`
      );
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Music analysis generated successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to generate music analysis",
        variant: "destructive",
      });
    }
  });

  // Unarchive user mutation
  const unarchiveUser = useMutation({
    mutationFn: (id: number) => {
      return apiRequest(
        'PATCH',
        `/api/admin/users/${id}/unarchive`
      );
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/users'] });
      toast({
        title: "Success",
        description: "User unarchived successfully",
      });
      setSelectedUser(null);
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to unarchive user",
        variant: "destructive",
      });
    }
  });

  // Create user mutation
  const createUser = useMutation({
    mutationFn: (data: UserFormValues) => {
      return apiRequest(
        'POST',
        '/api/admin/users', 
        {
          name: data.name,
          email: data.email,
          password: data.password,
          role: data.role,
          verified: data.verified,
          status: data.status || "active"
        }
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/users'] });
      toast({
        title: "Success",
        description: "User created successfully",
      });
      setIsEditDialogOpen(false);
      resetForm();
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create user",
        variant: "destructive",
      });
    }
  });
  
  // We don't need the tag query anymore as the TagManagement component handles this internally

  // Handle form submission (edit or create)
  const onEditSubmit = (data: UserFormValues) => {
    if (selectedUser) {
      updateUser.mutate({ ...data, id: selectedUser.id });
    } else {
      createUser.mutate(data);
    }
  };

  // Handle archive confirmation
  const confirmArchive = () => {
    if (selectedUser) {
      archiveUser.mutate(selectedUser.id);
    }
  };

  // Filter users based on search and filters
  const getFilteredUsers = () => {
    if (!users) return [];

    return users
      .filter((user: User) => {
        const matchesSearch = searchQuery === "" || 
          user.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          user.email.toLowerCase().includes(searchQuery.toLowerCase());
          
        const matchesRole = roleFilter === "all" || user.role === roleFilter;
        
        const matchesVerified = verifiedFilter === "any" || 
          (verifiedFilter === "verified" && user.verified) ||
          (verifiedFilter === "unverified" && !user.verified);
        
        const matchesTab = activeTab === "all" || 
          (activeTab === "directors" && user.role === "director") ||
          (activeTab === "photographers" && user.role === "photographer") ||
          (activeTab === "editors" && user.role === "editor") ||
          (activeTab === "creators" && user.role === "creator") ||
          (activeTab === "clients" && user.role === "client") ||
          (activeTab === "admins" && user.role === "admin") ||
          (activeTab === "archived" && user.status === "inactive");
        
        return matchesSearch && matchesRole && matchesVerified && matchesTab;
      })
      // Sort users by ID to ensure consistent ordering
      .sort((a: User, b: User) => a.id - b.id);
  };

  const filteredUsers = getFilteredUsers();

  // Get user counts for tabs
  const getUserCounts = () => {
    if (!users) return { all: 0, directors: 0, photographers: 0, editors: 0, creators: 0, clients: 0, admins: 0, archived: 0 };
    
    return {
      all: users.length,
      directors: users.filter((u: User) => u.role === "director").length,
      photographers: users.filter((u: User) => u.role === "photographer").length,
      editors: users.filter((u: User) => u.role === "editor").length,
      creators: users.filter((u: User) => u.role === "creator").length,
      clients: users.filter((u: User) => u.role === "client").length,
      admins: users.filter((u: User) => u.role === "admin").length,
      archived: users.filter((u: User) => u.status === "inactive").length,
    };
  };
  
  const userCounts = getUserCounts();

  if (isLoading) {
    return <div className="flex justify-center items-center h-64">Loading users...</div>;
  }

  if (isError) {
    return (
      <div className="text-center text-red-500">
        Error loading users: {(error as Error).message}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold">User Management</h2>
          <p className="text-muted-foreground">
            Manage users, their roles, and account status.
          </p>
        </div>
        {!showTagManagement && (
          <Button
            onClick={() => {
              resetForm();
              setSelectedUser(null);
              setIsEditDialogOpen(true);
            }}
          >
            <UserPlus className="h-4 w-4 mr-2" />
            Add New User
          </Button>
        )}
      </div>

      <Separator />
      
      {/* User List */}
      {!showTagManagement && (
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="mb-4">
            <TabsTrigger value="all">
              All Users
              <Badge variant="outline" className="ml-2">{userCounts.all}</Badge>
            </TabsTrigger>
            <TabsTrigger value="directors">
              Directors
              <Badge variant="outline" className="ml-2">{userCounts.directors}</Badge>
            </TabsTrigger>
            <TabsTrigger value="photographers">
              Photographers
              <Badge variant="outline" className="ml-2">{userCounts.photographers}</Badge>
            </TabsTrigger>
            <TabsTrigger value="editors">
              Editors
              <Badge variant="outline" className="ml-2">{userCounts.editors}</Badge>
            </TabsTrigger>
            <TabsTrigger value="creators">
              Creators
              <Badge variant="outline" className="ml-2">{userCounts.creators}</Badge>
            </TabsTrigger>
            <TabsTrigger value="clients">
              Clients
              <Badge variant="outline" className="ml-2">{userCounts.clients}</Badge>
            </TabsTrigger>
            <TabsTrigger value="admins">
              Admins
              <Badge variant="outline" className="ml-2">{userCounts.admins}</Badge>
            </TabsTrigger>
            <TabsTrigger value="archived">
              Archived
              <Badge variant="outline" className="ml-2">{userCounts.archived}</Badge>
            </TabsTrigger>
          </TabsList>
        
          {/* Search and Filters */}
          <div className="flex flex-col md:flex-row gap-4 mb-4">
            <div className="flex-1 relative">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search users by name or email..."
                className="pl-8"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            
            <div className="flex gap-4">
              <Select value={roleFilter} onValueChange={setRoleFilter}>
                <SelectTrigger className="w-40">
                  <SelectValue placeholder="All Roles" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Roles</SelectItem>
                  {userRoles.map((role) => (
                    <SelectItem key={role} value={role}>
                      {role.charAt(0).toUpperCase() + role.slice(1)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              
              <Select value={verifiedFilter} onValueChange={setVerifiedFilter}>
                <SelectTrigger className="w-40">
                  <SelectValue placeholder="Any Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="any">Any Status</SelectItem>
                  <SelectItem value="verified">Verified</SelectItem>
                  <SelectItem value="unverified">Unverified</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          
          {/* Users Table */}
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[300px]">User</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Joined</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredUsers.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                      {searchQuery || roleFilter || verifiedFilter
                        ? "No users match your filters"
                        : "No users found"}
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredUsers.map((user: User) => (
                    <TableRow key={user.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Avatar>
                            <AvatarImage src={user.profileImageUrl || ""} />
                            <AvatarFallback>
                              {user.name.substring(0, 2).toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <div className="font-medium">{user.name}</div>
                            <div className="text-sm text-muted-foreground">{user.email}</div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge 
                          variant={
                            user.role === "admin"
                              ? "destructive"
                              : user.role === "director"
                              ? "default"
                              : "outline"
                          }
                        >
                          {user.role}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col gap-1">
                          <div className="flex items-center gap-2">
                            {user.verified ? (
                              <>
                                <CheckCircle className="h-4 w-4 text-green-500" />
                                <span>Verified</span>
                              </>
                            ) : (
                              <>
                                <XCircle className="h-4 w-4 text-red-500" />
                                <span>Unverified</span>
                              </>
                            )}
                          </div>
                          <div className="flex items-center gap-2">
                            <Badge 
                              variant={
                                user.status === "active" 
                                  ? "default" 
                                  : user.status === "inactive" 
                                  ? "secondary" 
                                  : "destructive"
                              }
                              className="text-xs py-0 px-2"
                            >
                              {user.status === "active" && (
                                <>
                                  <span className="mr-1 h-1.5 w-1.5 rounded-full bg-green-500 inline-block"></span>
                                  Active
                                </>
                              )}
                              {user.status === "inactive" && (
                                <>
                                  <span className="mr-1 h-1.5 w-1.5 rounded-full bg-gray-400 inline-block"></span>
                                  Inactive
                                </>
                              )}
                              {user.status === "suspended" && (
                                <>
                                  <span className="mr-1 h-1.5 w-1.5 rounded-full bg-red-500 inline-block"></span>
                                  Suspended
                                </>
                              )}
                            </Badge>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        {user.createdAt 
                          ? format(new Date(user.createdAt), 'MMM d, yyyy') 
                          : "Unknown"}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setupEditForm(user)}
                        >
                          <Edit className="h-4 w-4" />
                          <span className="sr-only">Edit</span>
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            toggleUserVerification.mutate({ 
                              id: user.id, 
                              verified: !user.verified
                            });
                          }}
                        >
                          {user.verified ? (
                            <Lock className="h-4 w-4" />
                          ) : (
                            <Unlock className="h-4 w-4" />
                          )}
                          <span className="sr-only">
                            {user.verified ? "Revoke Verification" : "Verify User"}
                          </span>
                        </Button>
                        
                        {user.role === "director" && (
                          <>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                // Fetch director profile
                                const fetchDirectorProfile = async () => {
                                  try {
                                    const response = await fetch(`/api/users/${user.id}/director-profile`);
                                    if (!response.ok) throw new Error("Failed to fetch profile");
                                    
                                    const profile = await response.json();
                                    setSelectedDirectorId(profile.id);
                                    setSelectedDirectorName(user.name);
                                    setCurrentPhotoUrl(profile.photoUrl);
                                    setIsPhotoDialogOpen(true);
                                  } catch (error) {
                                    toast({
                                      title: "Error",
                                      description: "Could not load director profile",
                                      variant: "destructive",
                                    });
                                  }
                                };
                                fetchDirectorProfile();
                              }}
                            >
                              <Image className="h-4 w-4" />
                              <span className="sr-only">Update Photo</span>
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                // Fetch director profile for tag management
                                const fetchDirectorProfile = async () => {
                                  try {
                                    const response = await fetch(`/api/users/${user.id}/director-profile`);
                                    if (!response.ok) throw new Error("Failed to fetch profile");
                                    
                                    const profile = await response.json();
                                    setSelectedDirectorId(profile.id);
                                    setSelectedDirectorName(user.name);
                                    
                                    // Show the tag management section
                                    setShowTagManagement(true);
                                  } catch (error) {
                                    toast({
                                      title: "Error",
                                      description: "Could not load director profile for tag management",
                                      variant: "destructive",
                                    });
                                  }
                                };
                                fetchDirectorProfile();
                              }}
                            >
                              <TagIcon className="h-4 w-4" />
                              <span className="sr-only">Manage Tags</span>
                            </Button>
                            
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                console.log('🔍 DEBUG: View Profile clicked for director:', user);
                                // Navigate to admin director detail page using proper user ID mapping
                                const fetchDirectorProfile = async () => {
                                  try {
                                    console.log('🔍 DEBUG: Fetching director profile for user ID:', user.id);
                                    const response = await fetch(`/api/users/${user.id}/director-profile`, {
                                      credentials: 'include',
                                      headers: {
                                        'Content-Type': 'application/json',
                                      },
                                    });
                                    console.log('🔍 DEBUG: Director response status:', response.status);
                                    
                                    if (!response.ok) {
                                      const errorText = await response.text();
                                      console.error('🔍 DEBUG: Director response error:', errorText);
                                      throw new Error(`Failed to fetch profile: ${response.status} ${errorText}`);
                                    }
                                    
                                    const profile = await response.json();
                                    console.log('🔍 DEBUG: Director profile fetched:', profile);
                                    console.log('🔍 DEBUG: Navigating to /admin/directors/', profile.id);
                                    navigate(`/admin/directors/${profile.id}`);
                                  } catch (error) {
                                    console.error('🔍 DEBUG: Error fetching director profile:', error);
                                    toast({
                                      title: "Error",
                                      description: `Could not load director profile: ${error.message}`,
                                      variant: "destructive",
                                    });
                                  }
                                };
                                fetchDirectorProfile();
                              }}
                            >
                              <Eye className="h-4 w-4" />
                              <span className="sr-only">View Profile</span>
                            </Button>
                            
                            {getUserSpotifyStatus(user.id) && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                  // Navigate to music analysis page with pre-selected director
                                  navigate(`/admin/music-analysis?selectedUserId=${user.id}`);
                                }}
                                title={`View Music Analysis for ${user.name}`}
                              >
                                <Music className="h-4 w-4 text-green-600" />
                                <span className="sr-only">Music Analysis for {user.name}</span>
                              </Button>
                            )}
                          </>
                        )}
                        
                        {user.role === "creator" && (
                          <>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                // Fetch creator profile
                                const fetchCreatorProfile = async () => {
                                  try {
                                    const response = await fetch(`/api/users/${user.id}/creator-profile`);
                                    if (!response.ok) throw new Error("Failed to fetch profile");
                                    
                                    const profile = await response.json();
                                    setSelectedDirectorId(profile.id);
                                    setSelectedDirectorName(user.name);
                                    setCurrentPhotoUrl(profile.photoUrl);
                                    setIsPhotoDialogOpen(true);
                                  } catch (error) {
                                    toast({
                                      title: "Error",
                                      description: "Could not load creator profile",
                                      variant: "destructive",
                                    });
                                  }
                                };
                                fetchCreatorProfile();
                              }}
                            >
                              <Image className="h-4 w-4" />
                              <span className="sr-only">Update Photo</span>
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                // Fetch creator profile for tag management
                                const fetchCreatorProfile = async () => {
                                  try {
                                    const response = await fetch(`/api/users/${user.id}/creator-profile`);
                                    if (!response.ok) throw new Error("Failed to fetch profile");
                                    
                                    const profile = await response.json();
                                    setSelectedDirectorId(profile.id);
                                    setSelectedDirectorName(user.name);
                                    
                                    // Show the tag management section
                                    setShowTagManagement(true);
                                  } catch (error) {
                                    toast({
                                      title: "Error",
                                      description: "Could not load creator profile for tag management",
                                      variant: "destructive",
                                    });
                                  }
                                };
                                fetchCreatorProfile();
                              }}
                            >
                              <TagIcon className="h-4 w-4" />
                              <span className="sr-only">Manage Tags</span>
                            </Button>
                            
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                // Navigate to admin creator detail page using proper user ID mapping
                                const fetchCreatorProfile = async () => {
                                  try {
                                    console.log('🔍 DEBUG: Creator Profile View Button Clicked');
                                    console.log('🔍 DEBUG: User Object:', user);
                                    console.log('🔍 DEBUG: User ID:', user.id);
                                    console.log('🔍 DEBUG: User Email:', user.email);
                                    console.log('🔍 DEBUG: User Role:', user.role);
                                    console.log('🔍 DEBUG: Starting creator profile fetch for user ID:', user.id);
                                    
                                    const apiUrl = `/api/users/${user.id}/creator-profile`;
                                    console.log('🔍 DEBUG: API URL:', apiUrl);
                                    
                                    const response = await fetch(apiUrl, {
                                      credentials: 'include',
                                      headers: {
                                        'Content-Type': 'application/json',
                                      },
                                    });
                                    
                                    console.log('🔍 DEBUG: Response status:', response.status);
                                    console.log('🔍 DEBUG: Response ok:', response.ok);
                                    
                                    if (!response.ok) {
                                      const errorText = await response.text();
                                      console.error('🔍 DEBUG: Error response text:', errorText);
                                      console.error('🔍 DEBUG: Response headers:', response.headers);
                                      
                                      // Check if it's an authentication error
                                      if (response.status === 401) {
                                        console.error('🔍 DEBUG: Authentication failed - redirecting to login');
                                        window.location.href = '/login';
                                        return;
                                      }
                                      
                                      throw new Error(`Failed to fetch profile: ${response.status} ${errorText}`);
                                    }
                                    
                                    const profile = await response.json();
                                    console.log('🔍 DEBUG: Creator profile fetched successfully:', profile);
                                    console.log('🔍 DEBUG: Profile ID:', profile.id);
                                    
                                    const targetUrl = `/admin/creators/${profile.id}`;
                                    console.log('🔍 DEBUG: Navigating to:', targetUrl);
                                    navigate(targetUrl);
                                  } catch (error) {
                                    console.error('🔍 DEBUG: Error in creator profile fetch:', error);
                                    toast({
                                      title: "Error",
                                      description: `Could not load creator profile: ${error.message}`,
                                      variant: "destructive",
                                    });
                                  }
                                };
                                fetchCreatorProfile();
                              }}
                            >
                              <Eye className="h-4 w-4" />
                              <span className="sr-only">View Profile</span>
                            </Button>
                            
                            {getUserSpotifyStatus(user.id) && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                  // Navigate to music analysis page with pre-selected creator
                                  navigate(`/admin/music-analysis?selectedUserId=${user.id}`);
                                }}
                                title={`View Music Analysis for ${user.name}`}
                              >
                                <Music className="h-4 w-4 text-green-600" />
                                <span className="sr-only">Music Analysis for {user.name}</span>
                              </Button>
                            )}
                          </>
                        )}
                        
                        {user.role === "photographer" && (
                          <>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                // Fetch photographer profile
                                const fetchPhotographerProfile = async () => {
                                  try {
                                    const response = await fetch(`/api/users/${user.id}/photographer-profile`);
                                    if (!response.ok) throw new Error("Failed to fetch profile");
                                    
                                    const profile = await response.json();
                                    setSelectedDirectorId(profile.id);
                                    setSelectedDirectorName(user.name);
                                    setCurrentPhotoUrl(profile.photoUrl);
                                    setIsPhotoDialogOpen(true);
                                  } catch (error) {
                                    toast({
                                      title: "Error",
                                      description: "Could not load photographer profile",
                                      variant: "destructive",
                                    });
                                  }
                                };
                                fetchPhotographerProfile();
                              }}
                            >
                              <Image className="h-4 w-4" />
                              <span className="sr-only">Update Photo</span>
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                // Fetch photographer profile for tag management
                                const fetchPhotographerProfile = async () => {
                                  try {
                                    const response = await fetch(`/api/users/${user.id}/photographer-profile`);
                                    if (!response.ok) throw new Error("Failed to fetch profile");
                                    
                                    const profile = await response.json();
                                    setSelectedDirectorId(profile.id);
                                    setSelectedDirectorName(user.name);
                                    
                                    // Show the tag management section
                                    setShowTagManagement(true);
                                  } catch (error) {
                                    toast({
                                      title: "Error",
                                      description: "Could not load photographer profile for tag management",
                                      variant: "destructive",
                                    });
                                  }
                                };
                                fetchPhotographerProfile();
                              }}
                            >
                              <TagIcon className="h-4 w-4" />
                              <span className="sr-only">Manage Tags</span>
                            </Button>
                            
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                console.log('🔍 DEBUG: Photographer Profile View Button Clicked');
                                console.log('🔍 DEBUG: User Object:', user);
                                console.log('🔍 DEBUG: User ID:', user.id);
                                console.log('🔍 DEBUG: User Email:', user.email);
                                console.log('🔍 DEBUG: User Role:', user.role);
                                
                                // Navigate to admin photographer detail page using proper user ID mapping
                                const fetchPhotographerProfile = async () => {
                                  try {
                                    console.log('🔍 DEBUG: Starting photographer profile fetch for user ID:', user.id);
                                    const apiUrl = `/api/users/${user.id}/photographer-profile`;
                                    console.log('🔍 DEBUG: API URL:', apiUrl);
                                    
                                    const response = await fetch(apiUrl, {
                                      credentials: 'include',
                                      headers: {
                                        'Content-Type': 'application/json',
                                      },
                                    });
                                    
                                    console.log('🔍 DEBUG: Response status:', response.status);
                                    console.log('🔍 DEBUG: Response ok:', response.ok);
                                    
                                    if (!response.ok) {
                                      const errorText = await response.text();
                                      console.error('🔍 DEBUG: Error response text:', errorText);
                                      console.error('🔍 DEBUG: Response headers:', response.headers);
                                      
                                      // Check if it's an authentication error
                                      if (response.status === 401) {
                                        console.error('🔍 DEBUG: Authentication failed - redirecting to login');
                                        window.location.href = '/login';
                                        return;
                                      }
                                      
                                      throw new Error(`Failed to fetch profile: ${response.status} ${errorText}`);
                                    }
                                    
                                    const profile = await response.json();
                                    console.log('🔍 DEBUG: Photographer profile fetched successfully:', profile);
                                    console.log('🔍 DEBUG: Profile ID:', profile.id);
                                    
                                    const targetUrl = `/admin/photographers/${profile.id}`;
                                    console.log('🔍 DEBUG: Navigating to:', targetUrl);
                                    navigate(targetUrl);
                                  } catch (error) {
                                    console.error('🔍 DEBUG: Error in photographer profile fetch:', error);
                                    toast({
                                      title: "Error",
                                      description: `Could not load photographer profile: ${error.message}`,
                                      variant: "destructive",
                                    });
                                  }
                                };
                                fetchPhotographerProfile();
                              }}
                            >
                              <Eye className="h-4 w-4" />
                              <span className="sr-only">View Profile</span>
                            </Button>
                          </>
                        )}
                        
                        {user.role === "editor" && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              // Navigate to admin editor detail page using proper user ID mapping
                              const fetchEditorProfile = async () => {
                                try {
                                  console.log('🔍 DEBUG: Editor Profile View Button Clicked');
                                  console.log('🔍 DEBUG: User Object:', user);
                                  console.log('🔍 DEBUG: User ID:', user.id);
                                  console.log('🔍 DEBUG: User Email:', user.email);
                                  console.log('🔍 DEBUG: User Role:', user.role);
                                  console.log('🔍 DEBUG: Starting editor profile fetch for user ID:', user.id);
                                  
                                  const apiUrl = `/api/users/${user.id}/editor-profile`;
                                  console.log('🔍 DEBUG: API URL:', apiUrl);
                                  
                                  const response = await fetch(apiUrl, {
                                    credentials: 'include',
                                    headers: {
                                      'Content-Type': 'application/json',
                                    },
                                  });
                                  
                                  console.log('🔍 DEBUG: Response status:', response.status);
                                  console.log('🔍 DEBUG: Response ok:', response.ok);
                                  
                                  if (!response.ok) {
                                    const errorText = await response.text();
                                    console.error('🔍 DEBUG: Error response text:', errorText);
                                    console.error('🔍 DEBUG: Response headers:', response.headers);
                                    
                                    // Check if it's an authentication error
                                    if (response.status === 401) {
                                      console.error('🔍 DEBUG: Authentication failed - redirecting to login');
                                      window.location.href = '/login';
                                      return;
                                    }
                                    
                                    throw new Error(`Failed to fetch profile: ${response.status} ${errorText}`);
                                  }
                                  
                                  const profile = await response.json();
                                  console.log('🔍 DEBUG: Editor profile fetched successfully:', profile);
                                  console.log('🔍 DEBUG: Profile ID:', profile.id);
                                  
                                  const targetUrl = `/admin/editors/${profile.id}`;
                                  console.log('🔍 DEBUG: Navigating to:', targetUrl);
                                  navigate(targetUrl);
                                } catch (error) {
                                  console.error('🔍 DEBUG: Error in editor profile fetch:', error);
                                  toast({
                                    title: "Error",
                                    description: `Could not load editor profile: ${error.message}`,
                                    variant: "destructive",
                                  });
                                }
                              };
                              fetchEditorProfile();
                            }}
                          >
                            <Eye className="h-4 w-4" />
                            <span className="sr-only">View Profile</span>
                          </Button>
                        )}
                        
                        {user.role === "client" && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              // Navigate to admin client detail page using proper user ID mapping
                              const fetchClientProfile = async () => {
                                try {
                                  console.log('🔍 DEBUG: Client Profile View Button Clicked');
                                  console.log('🔍 DEBUG: User Object:', user);
                                  console.log('🔍 DEBUG: User ID:', user.id);
                                  console.log('🔍 DEBUG: User Email:', user.email);
                                  console.log('🔍 DEBUG: User Role:', user.role);
                                  console.log('🔍 DEBUG: Starting client profile fetch for user ID:', user.id);
                                  
                                  const apiUrl = `/api/users/${user.id}/client-profile`;
                                  console.log('🔍 DEBUG: API URL:', apiUrl);
                                  
                                  const response = await fetch(apiUrl, {
                                    credentials: 'include',
                                    headers: {
                                      'Content-Type': 'application/json',
                                    },
                                  });
                                  
                                  console.log('🔍 DEBUG: Response status:', response.status);
                                  console.log('🔍 DEBUG: Response ok:', response.ok);
                                  
                                  if (!response.ok) {
                                    throw new Error(`HTTP error! status: ${response.status}`);
                                  }
                                  
                                  const clientProfile = await response.json();
                                  console.log('🔍 DEBUG: Client profile fetched successfully:', clientProfile);
                                  console.log('🔍 DEBUG: Profile ID:', clientProfile.id);
                                  console.log('🔍 DEBUG: Navigating to:', `/admin/clients/${clientProfile.id}`);
                                  
                                  navigate(`/admin/clients/${clientProfile.id}`);
                                } catch (error) {
                                  console.error('🔍 DEBUG: Error fetching client profile:', error);
                                  toast({
                                    title: "Error",
                                    description: "Failed to load client profile. Please try again.",
                                    variant: "destructive",
                                  });
                                }
                              };
                              fetchClientProfile();
                            }}
                          >
                            <Eye className="h-4 w-4" />
                            <span className="sr-only">View Profile</span>
                          </Button>
                        )}
                        
                        {user.status === "inactive" ? (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              unarchiveUser.mutate(user.id);
                            }}
                          >
                            <ArchiveRestore className="h-4 w-4" />
                            <span className="sr-only">Unarchive</span>
                          </Button>
                        ) : (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setSelectedUser(user);
                              setIsArchiveDialogOpen(true);
                            }}
                          >
                            <Archive className="h-4 w-4" />
                            <span className="sr-only">Archive</span>
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </Tabs>
      )}
      
      {/* Edit User Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>{selectedUser ? "Edit User" : "Create New User"}</DialogTitle>
            <DialogDescription>
              {selectedUser 
                ? "Update user information and permissions." 
                : "Fill out the form below to create a new user."}
            </DialogDescription>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onEditSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Name</FormLabel>
                    <FormControl>
                      <Input placeholder="Enter user name" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email</FormLabel>
                    <FormControl>
                      <Input placeholder="Enter email address" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Password</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="Leave blank to keep current password" 
                        type="password" 
                        {...field} 
                      />
                    </FormControl>
                    <FormDescription>
                      Only enter a password if you want to change it.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="role"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Role</FormLabel>
                    <Select 
                      onValueChange={field.onChange} 
                      value={field.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select a role" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {userRoles.map((role) => (
                          <SelectItem key={role} value={role}>
                            {role.charAt(0).toUpperCase() + role.slice(1)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormDescription>
                      Determines what actions the user can perform on the platform.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="status"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Account Status</FormLabel>
                    <Select 
                      onValueChange={field.onChange} 
                      value={field.value || "active"}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select account status" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {userStatuses.map((status) => (
                          <SelectItem key={status} value={status}>
                            {status.charAt(0).toUpperCase() + status.slice(1)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormDescription>
                      Inactive accounts cannot log in, suspended accounts are under review.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="verified"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm">
                    <div className="space-y-0.5">
                      <FormLabel>Verified Status</FormLabel>
                      <FormDescription>
                        Mark this user as verified on the platform.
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
              
              <DialogFooter>
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => {
                    setIsEditDialogOpen(false);
                    resetForm();
                  }}
                >
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  disabled={selectedUser ? updateUser.isPending : createUser.isPending}
                >
                  {selectedUser 
                    ? (updateUser.isPending ? "Updating..." : "Update User")
                    : (createUser.isPending ? "Creating..." : "Create User")
                  }
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
      
      {/* Director Photo Dialog */}
      <DirectorPhotoDialog
        open={isPhotoDialogOpen}
        onOpenChange={setIsPhotoDialogOpen}
        directorId={selectedDirectorId}
        directorName={selectedDirectorName}
        currentPhotoUrl={currentPhotoUrl}
      />
      
      {/* Archive User Dialog */}
      <Dialog open={isArchiveDialogOpen} onOpenChange={setIsArchiveDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Archive User</DialogTitle>
            <DialogDescription>
              This will set the user's status to "inactive". They will no longer be able to log in, but their data will be preserved.
            </DialogDescription>
          </DialogHeader>
          
          {selectedUser && (
            <div className="py-4">
              <p className="mb-2">You are about to archive:</p>
              <div className="flex items-center gap-3 p-2 border rounded-md">
                <Avatar>
                  <AvatarImage src={selectedUser.profileImageUrl || ""} />
                  <AvatarFallback>
                    {selectedUser.name.substring(0, 2).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <div className="font-medium">{selectedUser.name}</div>
                  <div className="text-sm text-muted-foreground">{selectedUser.email}</div>
                </div>
              </div>
              <p className="mt-4 text-sm">
                Archiving maintains all relationships with projects, tags, and other data. The user will not be able to log in until reactivated by an admin.
              </p>
            </div>
          )}
          
          <DialogFooter>
            <Button 
              type="button" 
              variant="outline" 
              onClick={() => {
                setIsArchiveDialogOpen(false);
                setSelectedUser(null);
              }}
            >
              Cancel
            </Button>
            <Button 
              type="button" 
              variant="secondary" 
              onClick={confirmArchive}
              disabled={archiveUser.isPending}
            >
              {archiveUser.isPending ? "Archiving..." : "Archive User"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      {/* Show tag management when a director is selected */}
      {showTagManagement && selectedDirectorId && (
        <div className="mt-8 space-y-4">
          <div className="flex justify-between items-center">
            <div>
              <h3 className="text-xl font-bold">Managing Tags for {selectedDirectorName}</h3>
              <p className="text-sm text-muted-foreground">Configure AI matching tags for this director</p>
            </div>
            <Button 
              onClick={() => {
                setShowTagManagement(false);
                setSelectedDirectorId(null);
                setSelectedDirectorName("");
              }}
            >
              Back to User List
            </Button>
          </div>
          <Separator />
          <TagManagement 
            directorId={selectedDirectorId} 
            directorName={selectedDirectorName} 
          />
        </div>
      )}
    </div>
  );
}