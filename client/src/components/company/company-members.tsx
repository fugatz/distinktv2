import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Company } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Card, 
  CardContent, 
  CardHeader, 
  CardTitle, 
  CardDescription 
} from "@/components/ui/card";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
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
import { Loader2, ArrowLeft, UserPlus, MoreHorizontal, Send, Trash2, Crown } from "lucide-react";
import { API_ROUTES } from "@/lib/constants";
import { useCompany } from "@/hooks/use-company";
import { AddMemberModal } from "./add-member-modal";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface CompanyMembersProps {
  companyId: number;
  company: Company;
  onBack: () => void;
}

// CompanyMember interface
interface CompanyMember {
  id: number;
  userId: number;
  companyId: number;
  role: string;
  joinedAt: string;
  email: string;
  name: string;
}

export function CompanyMembers({ companyId, company, onBack }: CompanyMembersProps) {
  const { removeCompanyMemberMutation } = useCompany();
  const [addMemberOpen, setAddMemberOpen] = useState(false);
  const [memberToRemove, setMemberToRemove] = useState<{id: number, name: string} | null>(null);
  
  // Fetch company members
  const { data: members, isLoading, error } = useQuery<CompanyMember[]>({
    queryKey: [API_ROUTES.COMPANY_MEMBERS(companyId)],
    queryFn: async ({ queryKey }) => {
      const res = await fetch(queryKey[0].toString());
      if (!res.ok) {
        if (res.status === 404) return [];
        throw new Error("Failed to fetch company members");
      }
      return await res.json();
    },
  });

  const handleRemoveMember = async () => {
    if (!memberToRemove) return;
    
    try {
      await removeCompanyMemberMutation.mutateAsync({
        companyId, 
        memberId: memberToRemove.id
      });
      setMemberToRemove(null);
    } catch (error) {
      console.error("Error removing member:", error);
    }
  };

  // Role badge color mapping
  const getRoleBadgeVariant = (role: string) => {
    switch (role.toLowerCase()) {
      case 'owner':
        return 'default';
      case 'admin':
        return 'secondary';
      default:
        return 'outline';
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex justify-center items-center h-64">
        <p className="text-destructive">Error loading company members: {error.message}</p>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center mb-6">
        <Button 
          variant="ghost" 
          onClick={onBack} 
          className="mr-4"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back
        </Button>
        <div>
          <h2 className="text-2xl font-bold">{company.name} Team</h2>
          <p className="text-muted-foreground">Manage team members and permissions</p>
        </div>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Team Members</CardTitle>
            <CardDescription>
              {members?.length || 0} {members?.length === 1 ? 'member' : 'members'} in this company
            </CardDescription>
          </div>
          <Button onClick={() => setAddMemberOpen(true)}>
            <UserPlus className="mr-2 h-4 w-4" />
            Add Member
          </Button>
        </CardHeader>
        <CardContent>
          {members && members.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Joined</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {members.map((member) => (
                  <TableRow key={member.id}>
                    <TableCell className="font-medium">
                      <div className="flex items-center">
                        {member.role.toLowerCase() === 'owner' && (
                          <Crown className="h-4 w-4 mr-2 text-amber-500" />
                        )}
                        {member.name}
                      </div>
                    </TableCell>
                    <TableCell>{member.email}</TableCell>
                    <TableCell>
                      <Badge variant={getRoleBadgeVariant(member.role)}>
                        {member.role}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {new Date(member.joinedAt).toLocaleDateString()}
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon">
                            <MoreHorizontal className="h-4 w-4" />
                            <span className="sr-only">Open menu</span>
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuLabel>Actions</DropdownMenuLabel>
                          <DropdownMenuItem 
                            onClick={() => {
                              // Would connect to email or messaging
                              console.log("Message member", member.id);
                            }}
                          >
                            <Send className="mr-2 h-4 w-4" />
                            Message
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            className="text-destructive focus:text-destructive"
                            onClick={() => setMemberToRemove({ id: member.id, name: member.name })}
                          >
                            <Trash2 className="mr-2 h-4 w-4" />
                            Remove
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="text-center py-12">
              <p className="text-muted-foreground">No team members yet</p>
              <Button 
                onClick={() => setAddMemberOpen(true)} 
                variant="outline" 
                className="mt-4"
              >
                <UserPlus className="mr-2 h-4 w-4" />
                Add your first team member
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      <AddMemberModal 
        companyId={companyId}
        open={addMemberOpen}
        onOpenChange={setAddMemberOpen}
      />

      <AlertDialog 
        open={!!memberToRemove} 
        onOpenChange={(open) => !open && setMemberToRemove(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove Team Member</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to remove {memberToRemove?.name} from the team?
              They will no longer have access to this company's resources.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleRemoveMember}
              className="bg-destructive text-destructive-foreground"
            >
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}