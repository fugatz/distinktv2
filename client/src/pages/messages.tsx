import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { MessageList } from "@/components/messaging/message-list";
import { MessageInterface } from "@/components/messaging/message-interface";
import Layout from "@/components/layout";
import { MessageSquare } from "lucide-react";
import { apiRequest } from "@/lib/query-client";

interface User {
  id: number;
  name: string;
  profileImageUrl: string | null;
}

const MessagesPage = () => {
  const { user } = useAuth();
  const [selectedUser, setSelectedUser] = useState<User | null>(null);

  // Query to fetch user details for conversation partners
  // This would typically fetch all users or recent contacts
  const { data: userDetails } = useQuery({
    queryKey: ["/api/users"],
    queryFn: async () => {
      const res = await apiRequest("GET", "/api/users");
      return await res.json();
    },
    enabled: !!user && !!selectedUser,
  });

  // Update user details from server data if available
  const getUpdatedUserDetails = (userId: number): User => {
    if (userDetails && userDetails.find((u: any) => u.id === userId)) {
      const userData = userDetails.find((u: any) => u.id === userId);
      return {
        id: userId,
        name: userData.name,
        profileImageUrl: userData.profileImageUrl
      };
    }
    
    // Return the basic user info we have
    return selectedUser && selectedUser.id === userId
      ? selectedUser
      : { id: userId, name: `User ${userId}`, profileImageUrl: null };
  };
  
  const handleSelectUser = (user: User) => {
    setSelectedUser(user);
  };

  return (
    <Layout>
      <div className="container max-w-7xl mx-auto py-8 px-4">
        <h1 className="text-3xl font-bold mb-6">Messages</h1>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-1">
            <MessageList 
              onSelectUser={handleSelectUser} 
              className="h-full"
            />
          </div>
          
          <div className="md:col-span-2">
            {selectedUser ? (
              <MessageInterface 
                otherUser={getUpdatedUserDetails(selectedUser.id)}
              />
            ) : (
              <div className="flex flex-col items-center justify-center h-[600px] border rounded-lg bg-card">
                <MessageSquare className="h-16 w-16 text-muted-foreground mb-4" />
                <h2 className="text-2xl font-medium mb-2">Your Messages</h2>
                <p className="text-muted-foreground text-center max-w-md">
                  Select a conversation from the list or start a new one to begin messaging.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
};

export default MessagesPage;