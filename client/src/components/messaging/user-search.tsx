import React, { useState, useEffect } from "react";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { getInitials } from "@/lib/utils";
import { Search, X } from "lucide-react";
import { cn } from "@/lib/utils";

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
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  
  // Filter users based on search query
  console.log("User search component - available users:", users.length);
  
  const filteredUsers = searchQuery
    ? users.filter(user =>
        user.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (user.role && user.role.toLowerCase().includes(searchQuery.toLowerCase()))
      )
    : users;
    
  console.log("User search component - filtered users:", filteredUsers.length);

  const selectedUser = users.find(user => user.id.toString() === value);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
    setHighlightedIndex(-1);
    setIsOpen(true);
  };

  const handleSelectUser = (user: UserOption) => {
    onChange(user.id.toString());
    setSearchQuery("");
    setIsOpen(false);
  };

  const handleInputFocus = () => {
    setIsOpen(true);
  };

  const handleInputBlur = () => {
    // Delay closing to allow click events to fire
    setTimeout(() => {
      setIsOpen(false);
    }, 200);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlightedIndex(prev => 
        prev < filteredUsers.length - 1 ? prev + 1 : prev
      );
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlightedIndex(prev => (prev > 0 ? prev - 1 : prev));
    } else if (e.key === "Enter" && highlightedIndex >= 0) {
      e.preventDefault();
      const user = filteredUsers[highlightedIndex];
      if (user) {
        handleSelectUser(user);
      }
    } else if (e.key === "Escape") {
      e.preventDefault();
      setIsOpen(false);
    }
  };

  const clearSelection = (e: React.MouseEvent) => {
    e.stopPropagation();
    onChange("");
  };

  return (
    <div className="relative w-full">
      <div className="relative">
        {selectedUser ? (
          <div className="flex items-center border rounded-md p-2 pr-8 bg-white">
            <Avatar className="h-6 w-6 mr-2">
              <AvatarImage src={selectedUser.profileImageUrl || ""} alt={selectedUser.name} />
              <AvatarFallback>{getInitials(selectedUser.name)}</AvatarFallback>
            </Avatar>
            <span>{selectedUser.name}</span>
            {selectedUser.role && (
              <span className="ml-2 text-xs text-muted-foreground">({selectedUser.role})</span>
            )}
            <button 
              className="absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
              onClick={clearSelection}
              type="button"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <div className="relative">
            <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
              <Search className="w-4 h-4 text-gray-400" />
            </div>
            <input
              type="text"
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 pl-10 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              placeholder={placeholder}
              value={searchQuery}
              onChange={handleInputChange}
              onFocus={handleInputFocus}
              onBlur={handleInputBlur}
              onKeyDown={handleKeyDown}
            />
          </div>
        )}
      </div>

      {/* Dropdown menu */}
      {isOpen && !selectedUser && (
        <div className="absolute z-10 w-full mt-1 bg-white border rounded-md shadow-lg max-h-60 overflow-auto">
          {filteredUsers.length === 0 ? (
            <div className="p-2 text-center text-sm text-gray-500">No users found</div>
          ) : (
            <ul>
              {filteredUsers.map((user, index) => (
                <li
                  key={user.id}
                  className={cn(
                    "flex items-center px-3 py-2 cursor-pointer hover:bg-gray-100",
                    index === highlightedIndex && "bg-gray-100"
                  )}
                  onClick={() => handleSelectUser(user)}
                >
                  <Avatar className="h-6 w-6 mr-2">
                    <AvatarImage src={user.profileImageUrl || ""} alt={user.name} />
                    <AvatarFallback>{getInitials(user.name)}</AvatarFallback>
                  </Avatar>
                  <span>{user.name}</span>
                  {user.role && (
                    <span className="ml-2 text-xs text-gray-500">({user.role})</span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}