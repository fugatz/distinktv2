import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Company, User } from "@shared/schema";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Loader2, ChevronLeft, UserPlus, MoreHorizontal, UserX } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { API_ROUTES } from "@/lib/constants";
import { useCompany } from "@/hooks/use-company";
import { AddMemberModal } from "./add-member-modal";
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
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/avatar";

interface CompanyMember extends User {
  role: string;
  joinedAt: Date;
}

interface CompanyMembersProps {
  companyId: number;
  company: Company;
  onBack: () => void;
}

export function CompanyMembers({ companyId, company, onBack }: CompanyMembersProps) {
  const { toast } = useToast();
  const { removeCompanyMemberMutation } = useCompany();
  const [addMemberModalOpen, setAddMemberModalOpen] = useState(false);
  const [memberToRemove, setMemberToRemove] = useState<CompanyMember | null>(null);

  // Fetch company members
  const { data: members, isLoading, error, refetch } = useQuery<CompanyMember[]>({
    queryKey: [API_ROUTES.COMPANY_MEMBERS(companyId)],
    queryFn: async () => {
      const res = await fetch(API_ROUTES.COMPANY_MEMBERS(companyId));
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
        memberId: memberToRemove.id,
      });
      
      toast({
        title: "Member removed",
        description: `${memberToRemove.name} has been removed from ${company.name}`,
      });
      
      refetch();
      setMemberToRemove(null);
    } catch (error) {
      toast({
        title: "Failed to remove member",
        description: error instanceof Error ? error.message : "Please try again later",
        variant: "destructive",
      });
    }
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(part => part.charAt(0))
      .join('')
      .toUpperCase()
      .slice(0, 2);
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
      <div className="bg-destructive/10 p-4 rounded-md">
        <p className="text-destructive">Error loading members: {error.message}</p>
        <Button 
          variant="outline" 
          className="mt-2"
          onClick={() => refetch()}
        >
          Retry
        </Button>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center mb-6">
        <Button 
          variant="ghost" 
          size="sm" 
          onClick={onBack}
          className="mr-4"
        >
          <ChevronLeft className="mr-2 h-4 w-4" />
          Back
        </Button>
        <div>
          <h2 className="text-2xl font-bold">{company.name} Team</h2>
          <p className="text-muted-foreground">
            Manage your team members and permissions
          </p>
        </div>
      </div>

      <div className="flex justify-between items-center mb-6">
        <p className="text-sm text-muted-foreground">
          {members?.length || 0} {members?.length === 1 ? 'member' : 'members'}
        </p>
        <Button onClick={() => setAddMemberModalOpen(true)}>
          <UserPlus className="mr-2 h-4 w-4" />
          Add Member
        </Button>
      </div>

      {members && members.length > 0 ? (
        <div className="grid gap-4">
          {members.map((member) => (
            <Card key={member.id} className="overflow-hidden">
              <CardHeader className="pb-3">
                <div className="flex justify-between items-start">
                  <div className="flex items-center">
                    <Avatar className="h-10 w-10 mr-3">
                      <AvatarImage 
                        src={member.profileImageUrl || undefined} 
                        alt={member.name || "Team member"} 
                      />
                      <AvatarFallback>{getInitials(member.name || "")}</AvatarFallback>
                    </Avatar>
                    <div>
                      <CardTitle className="text-lg">{member.name}</CardTitle>
                      <CardDescription className="text-sm">{member.email}</CardDescription>
                    </div>
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon">
                        <MoreHorizontal className="h-4 w-4" />
                        <span className="sr-only">Menu</span>
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuLabel>Actions</DropdownMenuLabel>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem 
                        className="text-destructive focus:text-destructive"
                        onClick={() => setMemberToRemove(member)}
                      >
                        <UserX className="mr-2 h-4 w-4" />
                        Remove
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-sm">
                  <span className="text-muted-foreground">Role: </span>
                  <span className="font-medium">{member.role || "Team Member"}</span>
                </div>
                {member.joinedAt && (
                  <div className="text-sm mt-1">
                    <span className="text-muted-foreground">Joined: </span>
                    <span>{new Date(member.joinedAt).toLocaleDateString()}</span>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="bg-muted/40 rounded-lg p-8 text-center">
          <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-muted mb-4">
            <UserPlus className="h-6 w-6" />
          </div>
          <h3 className="text-lg font-medium mb-2">No team members yet</h3>
          <p className="text-muted-foreground mb-6 max-w-md mx-auto">
            Invite team members to collaborate on projects, access shared resources, and manage your company's account.
          </p>
          <Button onClick={() => setAddMemberModalOpen(true)}>
            <UserPlus className="mr-2 h-4 w-4" />
            Add First Member
          </Button>
        </div>
      )}

      <AddMemberModal 
        companyId={companyId}
        companyName={company.name}
        open={addMemberModalOpen} 
        onOpenChange={setAddMemberModalOpen} 
        onSuccess={() => refetch()}
      />

      <AlertDialog 
        open={!!memberToRemove} 
        onOpenChange={(open) => !open && setMemberToRemove(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove Team Member</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to remove {memberToRemove?.name} from {company.name}? They will no longer have access to company resources or projects.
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