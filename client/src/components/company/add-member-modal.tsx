import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useCompany } from "@/hooks/use-company";
import { User } from "@shared/schema";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, Search } from "lucide-react";

const addMemberSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
  role: z.enum(["member", "admin", "owner"], {
    required_error: "Please select a role",
  }),
});

type AddMemberFormData = z.infer<typeof addMemberSchema>;

interface AddMemberModalProps {
  companyId: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function AddMemberModal({ companyId, open, onOpenChange }: AddMemberModalProps) {
  const { addCompanyMemberMutation } = useCompany();
  const [loading, setLoading] = useState(false);
  const [searchEmail, setSearchEmail] = useState("");
  const [searchResults, setSearchResults] = useState<User[]>([]);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [searchLoading, setSearchLoading] = useState(false);

  const form = useForm<AddMemberFormData>({
    resolver: zodResolver(addMemberSchema),
    defaultValues: {
      email: "",
      role: "member",
    },
  });

  const onSubmit = async (data: AddMemberFormData) => {
    if (!selectedUser) return;
    
    setLoading(true);
    try {
      await addCompanyMemberMutation.mutateAsync({
        companyId,
        data: {
          userId: selectedUser.id,
          role: data.role
        }
      });
      form.reset();
      setSelectedUser(null);
      setSearchEmail("");
      setSearchResults([]);
      onOpenChange(false);
    } catch (error) {
      console.error("Error adding member:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async () => {
    if (!searchEmail || searchEmail.length < 3) return;

    setSearchLoading(true);
    try {
      const res = await apiRequest("GET", `/api/users/search?email=${encodeURIComponent(searchEmail)}`);
      if (!res.ok) {
        setSearchResults([]);
        return;
      }
      
      const data = await res.json();
      setSearchResults(data);
      
      // If only one result, auto-select it
      if (data.length === 1) {
        setSelectedUser(data[0]);
        form.setValue("email", data[0].email);
      }
    } catch (error) {
      console.error("Error searching users:", error);
      setSearchResults([]);
    } finally {
      setSearchLoading(false);
    }
  };

  const selectUser = (user: User) => {
    setSelectedUser(user);
    form.setValue("email", user.email);
    setSearchResults([]);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Add Company Member</DialogTitle>
          <DialogDescription>
            Add a user to your company team. They will be able to manage company resources.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem className="relative">
                  <FormLabel>User Email</FormLabel>
                  <FormControl>
                    <div className="flex items-center space-x-2">
                      <div className="relative flex-1">
                        <Input 
                          placeholder="Enter email address"
                          value={searchEmail}
                          onChange={(e) => {
                            setSearchEmail(e.target.value);
                            field.onChange(e.target.value);
                            setSelectedUser(null);
                          }}
                        />
                        {selectedUser && (
                          <div className="absolute right-2 top-1/2 transform -translate-y-1/2 bg-primary text-primary-foreground text-xs px-2 py-1 rounded-full">
                            Selected
                          </div>
                        )}
                      </div>
                      <Button 
                        type="button" 
                        variant="outline" 
                        size="icon"
                        onClick={handleSearch}
                        disabled={!searchEmail || searchEmail.length < 3 || searchLoading}
                      >
                        {searchLoading ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Search className="h-4 w-4" />
                        )}
                      </Button>
                    </div>
                  </FormControl>
                  <FormMessage />
                  
                  {/* Search results */}
                  {searchResults.length > 0 && !selectedUser && (
                    <div className="mt-1 border rounded-md shadow-sm bg-background max-h-40 overflow-y-auto">
                      <ul className="py-1">
                        {searchResults.map((user) => (
                          <li 
                            key={user.id}
                            className="px-3 py-2 hover:bg-accent cursor-pointer"
                            onClick={() => selectUser(user)}
                          >
                            <div className="font-medium">{user.name}</div>
                            <div className="text-xs text-muted-foreground">{user.email}</div>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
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
                      <SelectItem value="member">Member</SelectItem>
                      <SelectItem value="admin">Admin</SelectItem>
                      <SelectItem value="owner">Owner</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter>
              <Button 
                type="button" 
                variant="outline" 
                onClick={() => onOpenChange(false)}
                disabled={loading}
              >
                Cancel
              </Button>
              <Button 
                type="submit" 
                disabled={loading || !selectedUser}
              >
                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Add Member
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}