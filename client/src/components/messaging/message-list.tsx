import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { apiRequest } from "@/lib/query-client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { MessageSquare, AlertTriangle, Check } from "lucide-react";
import { format } from "date-fns";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";

interface User {
  id: number;
  name: string;
  profileImageUrl: string | null;
}

interface Message {
  id: number;
  fromUserId: number;
  toUserId: number;
  projectId: number | null;
  content: string;
  createdAt: string;
  read: boolean | null;
  flagged: boolean | null;
  moderated: boolean | null;
}

interface MessageListProps {
  onSelectUser: (user: User) => void;
  projectId?: number;
  className?: string;
}

export const MessageList: React.FC<MessageListProps> = ({ 
  onSelectUser, 
  projectId, 
  className = "" 
}) => {
  const { user } = useAuth();
  const [selectedUserId, setSelectedUserId] = useState<number | null>(null);

  // Query to fetch all messages for current user
  const { data: messages, isLoading } = useQuery({
    queryKey: ["/api/messages"],
    queryFn: async () => {
      const res = await apiRequest("GET", "/api/messages");
      return await res.json() as Message[];
    },
    enabled: !!user,
    refetchInterval: 15000, // Poll every 15 seconds for new messages
  });

  // Get unique conversation partners
  const getUniqueUsers = () => {
    if (!messages || !user) return [];
    
    const userMap = new Map<number, {
      userId: number;
      latestMessage: Message;
      unreadCount: number;
    }>();
    
    // Group by conversation partner and find latest message
    messages.forEach(message => {
      const otherUserId = message.fromUserId === user.id 
        ? message.toUserId 
        : message.fromUserId;
      
      // Only include messages for this project if projectId is specified
      if (projectId !== undefined && message.projectId !== projectId) {
        return;
      }
      
      if (!userMap.has(otherUserId) || 
          new Date(message.createdAt) > new Date(userMap.get(otherUserId)!.latestMessage.createdAt)) {
        
        const unreadCount = messages.filter(m => 
          m.toUserId === user.id && 
          m.fromUserId === otherUserId && 
          !m.read &&
          (projectId === undefined || m.projectId === projectId)
        ).length;
        
        userMap.set(otherUserId, {
          userId: otherUserId,
          latestMessage: message,
          unreadCount
        });
      }
    });
    
    return Array.from(userMap.values());
  };

  // Get user details by userId
  const getUserDetails = (userId: number): User => {
    // This would typically fetch user details from an API or cache
    // For now, we'll create a simple placeholder
    
    // In a real implementation, you would use this from your user cache or make an API call
    return {
      id: userId,
      name: `User ${userId}`, // Placeholder
      profileImageUrl: null
    };
  };

  // Format date for display
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    
    if (date.toDateString() === today.toDateString()) {
      return format(date, "h:mm a");
    } else if (date.toDateString() === yesterday.toDateString()) {
      return "Yesterday";
    } else {
      return format(date, "MMM d");
    }
  };

  // Get initials for avatar
  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase();
  };

  const conversationUsers = getUniqueUsers();

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle>Messages</CardTitle>
        <CardDescription>
          {projectId 
            ? "Project conversations" 
            : "Your conversations with other users"}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ScrollArea className="h-[400px] pr-4">
          {isLoading ? (
            // Loading state
            <div className="space-y-4">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="flex items-center space-x-4">
                  <Skeleton className="h-12 w-12 rounded-full" />
                  <div className="space-y-2">
                    <Skeleton className="h-4 w-[250px]" />
                    <Skeleton className="h-4 w-[200px]" />
                  </div>
                </div>
              ))}
            </div>
          ) : conversationUsers.length === 0 ? (
            // Empty state
            <div className="flex flex-col items-center justify-center h-[300px]">
              <MessageSquare className="h-12 w-12 text-muted-foreground mb-2" />
              <p className="text-muted-foreground">No messages yet</p>
            </div>
          ) : (
            // List of conversations
            <div className="space-y-2">
              {conversationUsers.map(({ userId, latestMessage, unreadCount }) => {
                const otherUser = getUserDetails(userId);
                const isFromUser = latestMessage.fromUserId === user?.id;
                
                return (
                  <Button
                    key={userId}
                    variant={selectedUserId === userId ? "default" : "outline"}
                    className="w-full justify-start h-auto py-3"
                    onClick={() => {
                      setSelectedUserId(userId);
                      onSelectUser(otherUser);
                    }}
                  >
                    <div className="flex items-center w-full">
                      <Avatar className="h-10 w-10 mr-3">
                        {otherUser.profileImageUrl ? (
                          <AvatarImage src={otherUser.profileImageUrl} alt={otherUser.name} />
                        ) : (
                          <AvatarFallback>{getInitials(otherUser.name)}</AvatarFallback>
                        )}
                      </Avatar>
                      <div className="flex-1 overflow-hidden">
                        <div className="flex justify-between items-center">
                          <span className="font-medium truncate">{otherUser.name}</span>
                          <span className="text-xs text-muted-foreground">
                            {formatDate(latestMessage.createdAt)}
                          </span>
                        </div>
                        <div className="flex justify-between items-center mt-1">
                          <span className="text-sm text-muted-foreground truncate max-w-[180px]">
                            {isFromUser && <span className="text-xs text-muted-foreground mr-1">You: </span>}
                            {latestMessage.content}
                          </span>
                          <div className="flex items-center space-x-1">
                            {unreadCount > 0 && (
                              <Badge variant="destructive" className="text-xs">
                                {unreadCount}
                              </Badge>
                            )}
                            {latestMessage.read && isFromUser && (
                              <Check className="h-3 w-3 text-primary" />
                            )}
                            {latestMessage.flagged && (
                              <AlertTriangle className="h-3 w-3 text-destructive" />
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </Button>
                );
              })}
            </div>
          )}
        </ScrollArea>
      </CardContent>
    </Card>
  );
};