import React, { useState, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { 
  Scissors, 
  Plus, 
  Trash2, 
  Edit, 
  Search, 
  Monitor, 
  Headphones, 
  Palette,
  Zap,
  Star,
  Settings
} from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useAuth } from "@/lib/auth";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import EditorLayout from "@/components/editor/layout";

// Types
interface EditorProfile {
  id: number;
  userId: number;
  bio: string;
  location: string;
  website?: string;
  specialties: string[];
  experienceLevel: string;
  softwareProficiency: { [key: string]: string | number };
  hardwareSetup?: string;
  colorGradingCapable: boolean;
  motionGraphicsCapable: boolean;
  soundDesignCapable: boolean;
  remoteCapable: boolean;
}

// Constants
const SOFTWARE_OPTIONS = [
  // Video Editing
  { name: "Adobe Premiere Pro", category: "Video Editing", icon: "🎬" },
  { name: "Final Cut Pro", category: "Video Editing", icon: "🎬" },
  { name: "Avid Media Composer", category: "Video Editing", icon: "🎬" },
  { name: "DaVinci Resolve", category: "Video Editing", icon: "🎬" },
  { name: "Adobe After Effects", category: "Motion Graphics", icon: "✨" },
  
  // Audio
  { name: "Pro Tools", category: "Audio", icon: "🎵" },
  { name: "Logic Pro", category: "Audio", icon: "🎵" },
  { name: "Ableton Live", category: "Audio", icon: "🎵" },
  { name: "Adobe Audition", category: "Audio", icon: "🎵" },
  
  // Color & Graphics
  { name: "DaVinci Resolve (Color)", category: "Color Grading", icon: "🎨" },
  { name: "Adobe Photoshop", category: "Graphics", icon: "🖼️" },
  { name: "Adobe Illustrator", category: "Graphics", icon: "🖼️" },
  { name: "Cinema 4D", category: "3D/Motion", icon: "🧊" },
  { name: "Blender", category: "3D/Motion", icon: "🧊" },
  
  // Specialized
  { name: "Motion", category: "Motion Graphics", icon: "⚡" },
  { name: "Nuke", category: "Compositing", icon: "🔥" },
  { name: "Maya", category: "3D/Motion", icon: "🧊" },
  { name: "Houdini", category: "3D/Motion", icon: "🧊" },
];

const PROFICIENCY_LEVELS = [
  { value: 1, label: "Beginner", description: "Basic knowledge", color: "bg-red-100 text-red-800" },
  { value: 2, label: "Learning", description: "Some experience", color: "bg-orange-100 text-orange-800" },
  { value: 3, label: "Intermediate", description: "Comfortable using", color: "bg-yellow-100 text-yellow-800" },
  { value: 4, label: "Advanced", description: "Very skilled", color: "bg-blue-100 text-blue-800" },
  { value: 5, label: "Expert", description: "Master level", color: "bg-green-100 text-green-800" },
];

const CATEGORIES = [
  { name: "Video Editing", icon: <Monitor className="h-4 w-4" />, color: "bg-blue-50 border-blue-200" },
  { name: "Audio", icon: <Headphones className="h-4 w-4" />, color: "bg-purple-50 border-purple-200" },
  { name: "Color Grading", icon: <Palette className="h-4 w-4" />, color: "bg-pink-50 border-pink-200" },
  { name: "Motion Graphics", icon: <Zap className="h-4 w-4" />, color: "bg-yellow-50 border-yellow-200" },
  { name: "3D/Motion", icon: <Star className="h-4 w-4" />, color: "bg-indigo-50 border-indigo-200" },
  { name: "Graphics", icon: <Edit className="h-4 w-4" />, color: "bg-green-50 border-green-200" },
  { name: "Compositing", icon: <Settings className="h-4 w-4" />, color: "bg-red-50 border-red-200" },
];

// Helper functions
function getProficiencyLevel(level: number) {
  return PROFICIENCY_LEVELS.find(p => p.value === level) || PROFICIENCY_LEVELS[0];
}

function getProficiencyColor(level: number) {
  const proficiency = getProficiencyLevel(level);
  return proficiency.color;
}

// Components
interface SkillsHeaderProps {
  editorProfile: EditorProfile;
  totalSkills: number;
  averageProficiency: number;
}

function SkillsHeader({ editorProfile, totalSkills, averageProficiency }: SkillsHeaderProps) {
  // Convert numeric average back to descriptive level for display
  const getAverageDescription = (avg: number): string => {
    if (avg >= 4.5) return "Expert";
    if (avg >= 3.5) return "Advanced";
    if (avg >= 2.5) return "Intermediate";
    if (avg >= 1.5) return "Novice";
    return "Beginner";
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Software & Skills</h1>
        <p className="text-muted-foreground">
          Manage your software proficiencies and technical capabilities
        </p>
      </div>
      
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Skills</CardTitle>
            <Scissors className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalSkills}</div>
            <p className="text-xs text-muted-foreground">software proficiencies</p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Average Level</CardTitle>
            <Star className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{getAverageDescription(averageProficiency)}</div>
            <p className="text-xs text-muted-foreground">{averageProficiency.toFixed(1)}/5 average</p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Remote Work</CardTitle>
            <Monitor className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{editorProfile.remoteCapable ? "Yes" : "No"}</div>
            <p className="text-xs text-muted-foreground">remote capable</p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Specializations</CardTitle>
            <Settings className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{editorProfile.specialties?.length || 0}</div>
            <p className="text-xs text-muted-foreground">editing specialties</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

interface SoftwareSkillCardProps {
  software: string;
  proficiency: number;
  category: string;
  onEdit: (software: string, proficiency: number) => void;
  onDelete: (software: string) => void;
}

function SoftwareSkillCard({ software, proficiency, category, onEdit, onDelete }: SoftwareSkillCardProps) {
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const proficiencyData = getProficiencyLevel(proficiency);
  const softwareData = SOFTWARE_OPTIONS.find(s => s.name === software);
  
  return (
    <>
      <Card className="transition-all duration-200 hover:shadow-md">
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-2">
                <span className="text-lg">{softwareData?.icon || "⚙️"}</span>
                <div>
                  <h3 className="font-medium">{software}</h3>
                  <p className="text-sm text-muted-foreground">{category}</p>
                </div>
              </div>
              
              <div className="flex items-center gap-2">
                <Badge className={getProficiencyColor(proficiency)}>
                  {proficiencyData.label}
                </Badge>
                <span className="text-sm text-muted-foreground">
                  {proficiencyData.description}
                </span>
              </div>
            </div>
            
            <div className="flex gap-1">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onEdit(software, proficiency)}
                className="text-muted-foreground hover:text-foreground"
              >
                <Edit className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowDeleteDialog(true)}
                className="text-destructive hover:text-destructive hover:bg-destructive/10"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove Software Skill</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to remove {software} from your skills? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={() => {
                onDelete(software);
                setShowDeleteDialog(false);
              }}
              className="bg-destructive hover:bg-destructive/90"
            >
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

interface AddEditSkillDialogProps {
  editorId: number;
  editingSoftware?: string;
  editingProficiency?: number;
  onSuccess: () => void;
  onClose: () => void;
  existingSkills: { [key: string]: number };
}

function AddEditSkillDialog({ 
  editorId, 
  editingSoftware, 
  editingProficiency, 
  onSuccess, 
  onClose,
  existingSkills 
}: AddEditSkillDialogProps) {
  const [selectedSoftware, setSelectedSoftware] = useState(editingSoftware || "");
  const [customSoftware, setCustomSoftware] = useState("");
  const [proficiency, setProficiency] = useState(editingProficiency || 3);
  const [isCustom, setIsCustom] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const updateSkillsMutation = useMutation({
    mutationFn: async (updatedProficiencies: { [key: string]: number }) => {
      return apiRequest('PATCH', `/api/editors/${editorId}`, {
        softwareProficiency: updatedProficiencies
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/editors/${editorId}`] });
      onSuccess();
      onClose();
      toast({
        title: "Success",
        description: editingSoftware 
          ? "Software skill updated successfully" 
          : "Software skill added successfully",
      });
    },
    onError: (error: Error) => {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "Failed to update skills",
      });
    },
  });

  const handleSubmit = () => {
    const softwareName = isCustom ? customSoftware.trim() : selectedSoftware;
    
    console.log('🔍 Form submission debug:', {
      isCustom,
      customSoftware,
      selectedSoftware,
      softwareName,
      proficiency
    });
    
    if (!softwareName) {
      console.log('❌ Validation failed: No software name');
      toast({
        variant: "destructive",
        title: "Error",
        description: "Please select or enter a software name",
      });
      return;
    }

    if (!editingSoftware && existingSkills[softwareName]) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "This software is already in your skills list",
      });
      return;
    }

    const updatedSkills = { ...existingSkills };
    
    // If editing, remove the old key if the name changed
    if (editingSoftware && editingSoftware !== softwareName) {
      delete updatedSkills[editingSoftware];
    }
    
    updatedSkills[softwareName] = proficiency;
    updateSkillsMutation.mutate(updatedSkills);
  };

  const availableSoftware = SOFTWARE_OPTIONS.filter(
    s => !existingSkills[s.name] || s.name === editingSoftware
  );

  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {editingSoftware ? "Edit Software Skill" : "Add Software Skill"}
          </DialogTitle>
          <DialogDescription>
            {editingSoftware 
              ? "Update your proficiency level for this software"
              : "Add a new software to your skills and set your proficiency level"
            }
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Software</Label>
            {!editingSoftware && (
              <div className="flex gap-2 mb-2">
                <Button
                  type="button"
                  variant={!isCustom ? "default" : "outline"}
                  size="sm"
                  onClick={() => setIsCustom(false)}
                >
                  Select from List
                </Button>
                <Button
                  type="button"
                  variant={isCustom ? "default" : "outline"}
                  size="sm"
                  onClick={() => setIsCustom(true)}
                >
                  Custom Software
                </Button>
              </div>
            )}
            
            {editingSoftware ? (
              <Input value={editingSoftware} disabled />
            ) : isCustom ? (
              <Input
                placeholder="Enter software name"
                value={customSoftware}
                onChange={(e) => setCustomSoftware(e.target.value)}
              />
            ) : (
              <Select value={selectedSoftware} onValueChange={setSelectedSoftware}>
                <SelectTrigger>
                  <SelectValue placeholder="Select software" />
                </SelectTrigger>
                <SelectContent>
                  {availableSoftware.map((software) => (
                    <SelectItem key={software.name} value={software.name}>
                      <div className="flex items-center gap-2">
                        <span>{software.icon}</span>
                        <span>{software.name}</span>
                        <Badge variant="outline" className="text-xs">
                          {software.category}
                        </Badge>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>
          
          <div className="space-y-2">
            <Label>Proficiency Level</Label>
            <Select value={proficiency.toString()} onValueChange={(value) => setProficiency(parseInt(value))}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PROFICIENCY_LEVELS.map((level) => (
                  <SelectItem key={level.value} value={level.value.toString()}>
                    <div className="flex items-center gap-2">
                      <Badge className={level.color}>
                        {level.label}
                      </Badge>
                      <span>{level.description}</span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          
          <div className="flex gap-2 pt-4">
            <Button variant="outline" onClick={onClose} className="flex-1">
              Cancel
            </Button>
            <Button 
              onClick={handleSubmit}
              disabled={updateSkillsMutation.isPending}
              className="flex-1"
            >
              {updateSkillsMutation.isPending 
                ? (editingSoftware ? "Updating..." : "Adding...") 
                : (editingSoftware ? "Update Skill" : "Add Skill")
              }
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default function EditorSkillsPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [editingSkill, setEditingSkill] = useState<{ software: string; proficiency: number } | null>(null);

  // Get editor profile data first
  const { data: editorData } = useQuery<any>({
    queryKey: [`/api/editors/user/${user?.id}`],
    enabled: !!user?.id && user.role === "editor",
  });

  const editorId = editorData?.id;
  
  // Get detailed editor profile
  const { data: editorProfile, isLoading, error } = useQuery<any>({
    queryKey: [`/api/editors/${editorId}`],
    enabled: !!editorId,
  });

  const deleteSkillMutation = useMutation({
    mutationFn: async (softwareToDelete: string) => {
      const updatedSkills = { ...(editorProfile?.softwareProficiency || {}) };
      delete updatedSkills[softwareToDelete];
      return apiRequest('PATCH', `/api/editors/${editorId}`, {
        softwareProficiency: updatedSkills
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/editors/${editorId}`] });
      toast({
        title: "Success",
        description: "Software skill removed successfully",
      });
    },
    onError: (error: Error) => {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "Failed to remove skill",
      });
    },
  });

  // Convert descriptive proficiency levels back to numbers for calculation
  const convertProficiencyToNumber = (proficiency: string | number): number => {
    if (typeof proficiency === 'number') return proficiency;
    
    const proficiencyMap: { [key: string]: number } = {
      'beginner': 1,
      'novice': 2,
      'intermediate': 3,
      'advanced': 4,
      'expert': 5
    };
    
    return proficiencyMap[proficiency.toLowerCase()] || 3; // Default to intermediate
  };

  const skills = useMemo(() => {
    if (!editorProfile?.softwareProficiency) return [];
    
    return Object.entries(editorProfile.softwareProficiency).map(([software, proficiency]) => {
      const softwareData = SOFTWARE_OPTIONS.find(s => s.name === software);
      return {
        software,
        proficiency: convertProficiencyToNumber(proficiency as string | number),
        category: softwareData?.category || "Other",
        icon: softwareData?.icon || "⚙️"
      };
    });
  }, [editorProfile?.softwareProficiency]);

  const filteredSkills = useMemo(() => {
    return skills.filter(skill => {
      const matchesSearch = skill.software.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCategory = selectedCategory === "All" || skill.category === selectedCategory;
      return matchesSearch && matchesCategory;
    });
  }, [skills, searchTerm, selectedCategory]);

  const skillsByCategory = useMemo(() => {
    const grouped: { [key: string]: typeof skills } = {};
    filteredSkills.forEach(skill => {
      if (!grouped[skill.category]) {
        grouped[skill.category] = [];
      }
      grouped[skill.category].push(skill);
    });
    return grouped;
  }, [filteredSkills]);

  const totalSkills = skills.length;
  const averageProficiency = totalSkills > 0 
    ? skills.reduce((sum, skill) => sum + skill.proficiency, 0) / totalSkills 
    : 0;

  const handleEditSkill = (software: string, proficiency: number) => {
    setEditingSkill({ software, proficiency });
  };

  const handleDeleteSkill = (software: string) => {
    deleteSkillMutation.mutate(software);
  };

  if (isLoading) {
    return (
      <EditorLayout>
        <div className="space-y-6">
          <div className="space-y-4">
            <div className="h-8 bg-muted rounded w-1/3" />
            <div className="h-4 bg-muted rounded w-2/3" />
          </div>
          <div className="grid gap-4 md:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-24 bg-muted rounded" />
            ))}
          </div>
        </div>
      </EditorLayout>
    );
  }

  if (error || !editorProfile) {
    return (
      <EditorLayout>
        <div className="space-y-6">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Software & Skills</h1>
            <p className="text-muted-foreground">Manage your software proficiencies</p>
          </div>
          <Card>
            <CardContent className="text-center py-12">
              <p className="text-muted-foreground">
                {error ? "Failed to load editor profile" : "Editor profile not found"}
              </p>
            </CardContent>
          </Card>
        </div>
      </EditorLayout>
    );
  }

  return (
    <EditorLayout>
      <div className="space-y-6">
        <SkillsHeader 
          editorProfile={editorProfile || {} as EditorProfile} 
          totalSkills={totalSkills}
          averageProficiency={averageProficiency}
        />
        
        <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
          <div className="flex-1 flex gap-4">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
              <Input
                placeholder="Search software..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={selectedCategory} onValueChange={setSelectedCategory}>
              <SelectTrigger className="w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="All">All Categories</SelectItem>
                {CATEGORIES.map((category) => (
                  <SelectItem key={category.name} value={category.name}>
                    <div className="flex items-center gap-2">
                      {category.icon}
                      {category.name}
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Button onClick={() => setShowAddDialog(true)} className="gap-2">
            <Plus className="h-4 w-4" />
            Add Software
          </Button>
        </div>
        
        {totalSkills === 0 ? (
          <Card>
            <CardContent className="text-center py-12">
              <Scissors className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">No software skills added yet</h3>
              <p className="text-muted-foreground mb-4">
                Start building your technical profile by adding the software you're proficient with.
                This helps clients understand your capabilities and match you with suitable projects.
              </p>
              <Button onClick={() => setShowAddDialog(true)} className="gap-2">
                <Plus className="h-4 w-4" />
                Add Your First Software
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-6">
            {Object.entries(skillsByCategory).map(([category, categorySkills]) => {
              const categoryData = CATEGORIES.find(c => c.name === category);
              return (
                <div key={category}>
                  <div className="flex items-center gap-3 mb-4">
                    <div className={`p-2 rounded-lg border ${categoryData?.color || "bg-gray-50 border-gray-200"}`}>
                      {categoryData?.icon || <Settings className="h-4 w-4" />}
                    </div>
                    <h2 className="text-xl font-semibold">{category}</h2>
                    <Badge variant="outline">{categorySkills.length}</Badge>
                  </div>
                  <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {categorySkills.map((skill) => (
                      <SoftwareSkillCard
                        key={skill.software}
                        software={skill.software}
                        proficiency={skill.proficiency}
                        category={skill.category}
                        onEdit={handleEditSkill}
                        onDelete={handleDeleteSkill}
                      />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
        
        {showAddDialog && (
          <AddEditSkillDialog
            editorId={editorId}
            onSuccess={() => {}}
            onClose={() => setShowAddDialog(false)}
            existingSkills={editorProfile?.softwareProficiency || {}}
          />
        )}
        
        {editingSkill && (
          <AddEditSkillDialog
            editorId={editorId}
            editingSoftware={editingSkill.software}
            editingProficiency={editingSkill.proficiency}
            onSuccess={() => {}}
            onClose={() => setEditingSkill(null)}
            existingSkills={editorProfile?.softwareProficiency || {}}
          />
        )}
      </div>
    </EditorLayout>
  );
}