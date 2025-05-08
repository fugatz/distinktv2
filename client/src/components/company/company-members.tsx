import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { CompanyMember, Company, User } from "@shared/schema";
import { useCompany } from "@/hooks/use-company";
import { useAuth } from "@/hooks/use-auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { ChevronLeft, MoreVertical, Plus, UserPlus2 } from "lucide-react";
import { AddMemberModal } from "./add-member-modal";

type CompanyMemberWithUser = CompanyMember & {
  user: {
    id: number;
    name: string;
    email: string;
    profileImageUrl: string | null;
  };
};

interface CompanyMembersProps {
  companyId: number;
  company: Company | undefined;
  onBack: () => void;
}

export function CompanyMembers({ companyId, company, onBack }: CompanyMembersProps) {
  const { user } = useAuth();
  const { removeCompanyMemberMutation, updateCompanyMemberRoleMutation } = useCompany();
  const [addMemberOpen, setAddMemberOpen] = useState(false);
  const [memberToRemove, setMemberToRemove] = useState<{id: number, name: string} | null>(null);

  // Fetch members for this company
  const { data: members, isLoading } = useQuery<CompanyMemberWithUser[]>({
    queryKey: [`/api/companies/${companyId}/members`],
    queryFn: async ({ queryKey }) => {
      const res = await apiRequest("GET", queryKey[0].toString());
      if (!res.ok) {
        if (res.status === 404) return [];
        throw new Error("Failed to fetch company members");
      }
      return await res.json();
    },
  });

  // Check if current user is an owner of the company
  const currentUserRole = members?.find(m => m.user.id === user?.id)?.role || null;
  const isOwner = currentUserRole === 'owner' || user?.role === 'admin';
  const isAdmin = currentUserRole === 'admin' || user?.role === 'admin';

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

  const handleRoleChange = async (memberId: number, role: string) => {
    try {
      await updateCompanyMemberRoleMutation.mutateAsync({
        companyId,
        memberId,
        role
      });
    } catch (error) {
      console.error("Error updating member role:", error);
    }
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .substring(0, 2);
  };

  return (
    <div>
      <div className="flex items-center mb-6">
        <Button variant="ghost" size="sm" onClick={onBack} className="mr-2">
          <ChevronLeft className="h-4 w-4 mr-1" />
          Back
        </Button>
        <h2 className="text-2xl font-bold flex-1">
          {company?.name}: Members
        </h2>
        <Button onClick={() => setAddMemberOpen(true)}>
          <UserPlus2 className="mr-2 h-4 w-4" />
          Add Member
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Company Members</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-4">
              {[1, 2, 3].map(i => (
                <div key={i} className="flex items-center space-x-4">
                  <Skeleton className="h-12 w-12 rounded-full" />
                  <div className="space-y-2">
                    <Skeleton className="h-4 w-48" />
                    <Skeleton className="h-4 w-32" />
                  </div>
                </div>
              ))}
            </div>
          ) : members && members.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {members.map(member => (
                  <TableRow key={member.id}>
                    <TableCell>
                      <div className="flex items-center space-x-3">
                        <Avatar>
                          {member.user.profileImageUrl ? (
                            <AvatarImage src={member.user.profileImageUrl} alt={member.user.name} />
                          ) : (
                            <AvatarFallback>{getInitials(member.user.name)}</AvatarFallback>
                          )}
                        </Avatar>
                        <span className="font-medium">{member.user.name}</span>
                      </div>
                    </TableCell>
                    <TableCell>{member.user.email}</TableCell>
                    <TableCell>
                      {isOwner && member.user.id !== user?.id ? (
                        <Select
                          value={member.role}
                          onValueChange={(value) => handleRoleChange(member.id, value)}
                          disabled={!isOwner}
                        >
                          <SelectTrigger className="w-32">
                            <SelectValue placeholder="Select role" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="member">Member</SelectItem>
                            <SelectItem value="admin">Admin</SelectItem>
                            <SelectItem value="owner">Owner</SelectItem>
                          </SelectContent>
                        </Select>
                      ) : (
                        <span className="capitalize">{member.role}</span>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      {(isOwner || isAdmin || member.user.id === user?.id) && member.role !== 'owner' && (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="sm">
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem 
                              onClick={() => setMemberToRemove({ 
                                id: member.id, 
                                name: member.user.name 
                              })}
                              className="text-destructive"
                            >
                              Remove
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="text-center py-6">
              <p className="text-muted-foreground">No members found.</p>
            </div>
          )}
        </CardContent>
      </Card>

      <AddMemberModal
        companyId={companyId}
        open={addMemberOpen}
        onOpenChange={setAddMemberOpen}
      />

      <AlertDialog open={!!memberToRemove} onOpenChange={(open) => !open && setMemberToRemove(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove Member</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to remove {memberToRemove?.name} from this company?
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleRemoveMember} className="bg-destructive text-destructive-foreground">
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}