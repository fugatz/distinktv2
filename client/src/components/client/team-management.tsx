import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Loader2, Plus, UserPlus, X, Edit, Trash2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useTeam } from "@/hooks/use-team";
import { useToast } from "@/hooks/use-toast";

// Define form schema for adding team members
const teamMemberSchema = z.object({
  userId: z.coerce.number().optional(),
  clientProfileId: z.coerce.number(),
  role: z.string().min(1, "Role is required"),
  email: z.string().email("Invalid email address"),
  name: z.string().min(1, "Name is required"),
  permissions: z.array(z.string()).optional(),
});

type TeamMemberFormValues = z.infer<typeof teamMemberSchema>;

interface TeamManagementProps {
  clientProfileId: number;
}

export default function TeamManagement({ clientProfileId }: TeamManagementProps) {
  const { teamMembers, isLoadingTeamMembers, addTeamMember, updateTeamMember, removeTeamMember } = useTeam();
  const { toast } = useToast();
  const [isAddingMember, setIsAddingMember] = useState(false);
  const [editingMemberId, setEditingMemberId] = useState<number | null>(null);
  const [isConfirmDeleteOpen, setIsConfirmDeleteOpen] = useState(false);
  const [memberToDelete, setMemberToDelete] = useState<number | null>(null);

  // Initialize form
  const form = useForm<TeamMemberFormValues>({
    resolver: zodResolver(teamMemberSchema),
    defaultValues: {
      clientProfileId,
      role: "Team Member",
      email: "",
      name: "",
      permissions: ["view_reels", "view_treatments"],
    },
  });

  // Handle form submission for adding team members
  const onSubmit = async (values: TeamMemberFormValues) => {
    try {
      await addTeamMember({
        userId: 0, // This will be created on the server
        clientProfileId,
        role: values.role,
        permissions: values.permissions || [],
      });
      setIsAddingMember(false);
      form.reset();
    } catch (error) {
      console.error("Error adding team member:", error);
    }
  };

  // Handle edit form submission
  const handleUpdateMember = async (id: number, data: { role: string, permissions: string[] }) => {
    try {
      await updateTeamMember(id, data);
      setEditingMemberId(null);
    } catch (error) {
      console.error("Error updating team member:", error);
      toast({
        title: "Error",
        description: "Failed to update team member",
        variant: "destructive",
      });
    }
  };

  // Handle delete confirmation
  const confirmDelete = (id: number) => {
    setMemberToDelete(id);
    setIsConfirmDeleteOpen(true);
  };

  // Handle actual deletion
  const handleDelete = async () => {
    if (memberToDelete) {
      try {
        await removeTeamMember(memberToDelete);
        setIsConfirmDeleteOpen(false);
        setMemberToDelete(null);
      } catch (error) {
        console.error("Error removing team member:", error);
        toast({
          title: "Error",
          description: "Failed to remove team member",
          variant: "destructive",
        });
      }
    }
  };

  // Load permissions options
  const permissionOptions = [
    { id: "view_reels", label: "View Reels" },
    { id: "rate_reels", label: "Rate Reels" },
    { id: "view_treatments", label: "View Treatments" },
    { id: "rate_treatments", label: "Rate Treatments" },
    { id: "view_projects", label: "View Projects" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">Team Management</h2>
        <Button 
          onClick={() => setIsAddingMember(true)} 
          disabled={isAddingMember}
        >
          <UserPlus className="h-4 w-4 mr-2" /> 
          Add Team Member
        </Button>
      </div>

      {isLoadingTeamMembers ? (
        <div className="flex justify-center py-8">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      ) : teamMembers && teamMembers.length > 0 ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {teamMembers.map((member) => (
            <Card key={member.id} className="overflow-hidden">
              <CardHeader className="pb-2">
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle>{member.name || `Team Member ${member.id}`}</CardTitle>
                    <CardDescription>{member.role}</CardDescription>
                  </div>
                  <div className="flex space-x-1">
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      onClick={() => setEditingMemberId(editingMemberId === member.id ? null : member.id)}
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      onClick={() => confirmDelete(member.id)}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {editingMemberId === member.id ? (
                  <div className="space-y-4 pt-2">
                    <div>
                      <Label>Role</Label>
                      <Input 
                        id={`member-${member.id}-role`}
                        defaultValue={member.role}
                      />
                    </div>
                    <div>
                      <Label>Permissions</Label>
                      <div className="grid grid-cols-1 gap-2 mt-2">
                        {permissionOptions.map((permission) => (
                          <div className="flex items-center space-x-2" key={permission.id}>
                            <Checkbox 
                              id={`perm-${member.id}-${permission.id}`} 
                              defaultChecked={member.permissions?.includes(permission.id)}
                            />
                            <label 
                              htmlFor={`perm-${member.id}-${permission.id}`}
                              className="text-sm"
                            >
                              {permission.label}
                            </label>
                          </div>
                        ))}
                      </div>
                    </div>
                    <div className="flex justify-end space-x-2 pt-2">
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => setEditingMemberId(null)}
                      >
                        Cancel
                      </Button>
                      <Button 
                        size="sm"
                        onClick={() => {
                          // Get all checked permissions
                          const permissions = permissionOptions
                            .filter(p => {
                              const checkbox = document.getElementById(`perm-${member.id}-${p.id}`) as HTMLInputElement;
                              return checkbox && checkbox.checked;
                            })
                            .map(p => p.id);
                          
                          // Get updated role
                          const roleInput = document.querySelector(`#member-${member.id}-role`) as HTMLInputElement;
                          const role = roleInput ? roleInput.value : member.role;
                          
                          handleUpdateMember(member.id, { role, permissions });
                        }}
                      >
                        Save
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="pt-2">
                    <p className="text-sm font-medium mb-1">Permissions:</p>
                    <div className="flex flex-wrap gap-1">
                      {member.permissions && member.permissions.length > 0 ? (
                        member.permissions.map((perm) => (
                          <Badge key={perm} variant="outline" className="text-xs">
                            {perm.replace(/_/g, ' ')}
                          </Badge>
                        ))
                      ) : (
                        <span className="text-sm text-muted-foreground">No permissions set</span>
                      )}
                    </div>
                  </div>
                )}
              </CardContent>
              <CardFooter className="border-t pt-3 bg-muted/30">
                <div className="w-full text-sm">
                  <div className="flex justify-between text-muted-foreground">
                    <span>Invitation status:</span>
                    <span>{member.invitationAccepted ? 'Accepted' : 'Pending'}</span>
                  </div>
                </div>
              </CardFooter>
            </Card>
          ))}
        </div>
      ) : (
        <div className="text-center py-8 border rounded-lg bg-muted/30">
          <p className="text-muted-foreground mb-4">No team members added yet</p>
          <Button 
            variant="outline" 
            onClick={() => setIsAddingMember(true)}
          >
            <Plus className="h-4 w-4 mr-2" /> 
            Add Team Member
          </Button>
        </div>
      )}

      {/* Add team member dialog */}
      {isAddingMember && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <Card className="w-full max-w-md mx-4">
            <CardHeader>
              <div className="flex justify-between items-center">
                <CardTitle>Add Team Member</CardTitle>
                <Button variant="ghost" size="sm" onClick={() => setIsAddingMember(false)}>
                  <X className="h-4 w-4" />
                </Button>
              </div>
              <CardDescription>Invite someone to collaborate on your projects</CardDescription>
            </CardHeader>
            <CardContent>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Name</FormLabel>
                        <FormControl>
                          <Input placeholder="John Doe" {...field} />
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
                          <Input type="email" placeholder="john@example.com" {...field} />
                        </FormControl>
                        <FormDescription>
                          They'll receive an invitation email to join your team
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
                          defaultValue={field.value}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select a role" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="Team Member">Team Member</SelectItem>
                            <SelectItem value="Project Manager">Project Manager</SelectItem>
                            <SelectItem value="Creative Director">Creative Director</SelectItem>
                            <SelectItem value="Producer">Producer</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="permissions"
                    render={() => (
                      <FormItem>
                        <div className="mb-2">
                          <FormLabel>Permissions</FormLabel>
                        </div>
                        <div className="grid grid-cols-1 gap-2">
                          {permissionOptions.map((permission) => (
                            <FormField
                              key={permission.id}
                              control={form.control}
                              name="permissions"
                              render={({ field }) => {
                                return (
                                  <FormItem
                                    key={permission.id}
                                    className="flex flex-row items-start space-x-2 space-y-0"
                                  >
                                    <FormControl>
                                      <Checkbox
                                        checked={field.value?.includes(permission.id)}
                                        onCheckedChange={(checked) => {
                                          const currentVal = field.value || [];
                                          if (checked) {
                                            field.onChange([...currentVal, permission.id]);
                                          } else {
                                            field.onChange(currentVal.filter((value) => value !== permission.id));
                                          }
                                        }}
                                      />
                                    </FormControl>
                                    <FormLabel className="font-normal cursor-pointer">
                                      {permission.label}
                                    </FormLabel>
                                  </FormItem>
                                );
                              }}
                            />
                          ))}
                        </div>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <div className="flex justify-end space-x-2 pt-4">
                    <Button 
                      type="button" 
                      variant="outline" 
                      onClick={() => setIsAddingMember(false)}
                    >
                      Cancel
                    </Button>
                    <Button 
                      type="submit" 
                      disabled={form.formState.isSubmitting}
                    >
                      {form.formState.isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                      Add Team Member
                    </Button>
                  </div>
                </form>
              </Form>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Confirm delete dialog */}
      <AlertDialog open={isConfirmDeleteOpen} onOpenChange={setIsConfirmDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently remove this team member from your projects. 
              They will no longer have access to your project data.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}