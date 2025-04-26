import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { Check, ChevronsUpDown, User } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { getInitials } from "@/lib/utils";

interface UserOption {
  id: number;
  name: string;
  profileImageUrl: string | null;
  role?: string;
}

interface UserSearchProps {
  users: UserOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

export function UserSearch({ users, value, onChange, placeholder = "Select a user..." }: UserSearchProps) {
  const [open, setOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [internalUsers, setInternalUsers] = useState<UserOption[]>(users);
  
  // Update internal users when the external users prop changes
  useEffect(() => {
    setInternalUsers(users);
  }, [users]);
  
  // Filter users based on search query
  const filteredUsers = searchQuery 
    ? internalUsers.filter(user => 
        user.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (user.role && user.role.toLowerCase().includes(searchQuery.toLowerCase()))
      )
    : internalUsers;

  const selectedUser = internalUsers.find(user => user.id.toString() === value);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className="w-full justify-between"
        >
          {selectedUser ? (
            <div className="flex items-center">
              <Avatar className="h-6 w-6 mr-2">
                <AvatarImage src={selectedUser.profileImageUrl || ""} alt={selectedUser.name} />
                <AvatarFallback>{getInitials(selectedUser.name)}</AvatarFallback>
              </Avatar>
              <span>{selectedUser.name}</span>
              {selectedUser.role && (
                <span className="ml-2 text-xs text-muted-foreground">({selectedUser.role})</span>
              )}
            </div>
          ) : (
            <span className="text-muted-foreground">{placeholder}</span>
          )}
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[300px] p-0">
        <Command>
          <CommandInput 
            placeholder="Search users..." 
            value={searchQuery}
            onValueChange={setSearchQuery}
          />
          <CommandEmpty>No users found.</CommandEmpty>
          <CommandGroup className="max-h-[300px] overflow-auto">
            {filteredUsers.map((user) => (
              <CommandItem
                key={user.id}
                value={user.id.toString()}
                onSelect={() => {
                  onChange(user.id.toString());
                  setOpen(false);
                  setSearchQuery("");
                }}
              >
                <div className="flex items-center">
                  <Avatar className="h-6 w-6 mr-2">
                    <AvatarImage src={user.profileImageUrl || ""} alt={user.name} />
                    <AvatarFallback>{getInitials(user.name)}</AvatarFallback>
                  </Avatar>
                  <span>{user.name}</span>
                  {user.role && (
                    <span className="ml-2 text-xs text-muted-foreground">({user.role})</span>
                  )}
                </div>
                <Check
                  className={cn(
                    "ml-auto h-4 w-4",
                    value === user.id.toString() ? "opacity-100" : "opacity-0"
                  )}
                />
              </CommandItem>
            ))}
          </CommandGroup>
        </Command>
      </PopoverContent>
    </Popover>
  );
}