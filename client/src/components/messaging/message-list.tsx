import React from "react";
import { useAuth } from "@/lib/auth";
import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { format } from "date-fns";
import { getInitials } from "@/lib/utils";
import { 
  Card, 
  CardContent 
} from "@/components/ui/card";
import { 
  Avatar, 
  AvatarFallback, 
  AvatarImage 
} from "@/components/ui/avatar";
import { 
  ScrollArea 
} from "@/components/ui/scroll-area";
import { 
  Loader2,
  MessageSquare, 
  AlertCircle 
} from "lucide-react";
import { Badge } from "@/components/ui/badge";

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

interface MessageWithUser {
  user: User;
  latestMessage: Message;
  unreadCount: number;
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
  
  // Fetch all messages
  const { 
    data: messages = [], 
    isLoading,
    isError,
    error
  } = useQuery({
    queryKey: ["/api/messages", projectId],
    queryFn: async () => {
      try {
        const res = await apiRequest(
          "GET",
          `/api/messages${projectId ? `?projectId=${projectId}` : ""}`
        );
        if (!res.ok) {
          throw new Error("Failed to fetch messages");
        }
        const data = await res.json() as Message[];
        return data || [];
      } catch (error) {
        // Don't log this error anymore
        return []; // Return empty array instead of throwing
      }
    },
    enabled: !!user,
    refetchInterval: 10000, // Refresh every 10 seconds
  });
  
  // Query to get all users
  const { data: users = [] } = useQuery({
    queryKey: ["/api/auth/users"],
    queryFn: async () => {
      const res = await apiRequest("GET", "/api/auth/users");
      return await res.json() as User[];
    },
    enabled: !!user,
  });
  
  // Get user details for a specific user ID
  const getUserDetails = (userId: number): User => {
    const foundUser = users.find(u => u.id === userId);
    if (!foundUser) {
      // Return a placeholder if user not found
      return {
        id: userId,
        name: "Unknown User",
        profileImageUrl: null,
      };
    }
    return foundUser;
  };
  
  // Group messages by conversation (by other user)
  const conversations = React.useMemo(() => {
    if (!user || !messages || !messages.length) return [];
    
    const conversationMap = new Map<number, MessageWithUser>();
    
    // Process all messages to find latest per conversation
    messages.forEach(message => {
      // Determine the other user in the conversation
      const otherUserId = message.fromUserId === user.id 
        ? message.toUserId 
        : message.fromUserId;
      
      // Skip if it's a message to self
      if (otherUserId === user.id) return;
      
      // If project ID filter is applied, only include messages for that project
      if (projectId !== undefined && message.projectId !== projectId) return;
      
      const existing = conversationMap.get(otherUserId);
      const otherUser = getUserDetails(otherUserId);
      
      // Count unread messages where the other user is the sender
      const isUnread = !message.read && message.fromUserId === otherUserId;
      
      if (!existing || new Date(message.createdAt) > new Date(existing.latestMessage.createdAt)) {
        // This is a new conversation or a newer message
        conversationMap.set(otherUserId, {
          user: otherUser,
          latestMessage: message,
          unreadCount: isUnread ? 1 : 0
        });
      } else if (isUnread) {
        // Update unread count for existing conversation
        conversationMap.set(otherUserId, {
          ...existing,
          unreadCount: existing.unreadCount + 1
        });
      }
    });
    
    // Convert map to array and sort by latest message date
    return Array.from(conversationMap.values())
      .sort((a, b) => 
        new Date(b.latestMessage.createdAt).getTime() - 
        new Date(a.latestMessage.createdAt).getTime()
      );
  }, [messages, user, users, projectId]);
  
  if (!user) return null;
  
  // Truncate message content for preview
  const truncateMessage = (content: string, maxLength = 40) => {
    if (content.length <= maxLength) return content;
    return `${content.substring(0, maxLength)}...`;
  };
  
  return (
    <Card className={`h-[600px] flex flex-col ${className}`}>
      <CardContent className="p-0">
        {isLoading ? (
          <div className="flex justify-center items-center h-full">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : isError && error ? (
          <div className="flex justify-center items-center h-full text-center p-6">
            <div className="flex flex-col items-center">
              <AlertCircle className="h-10 w-10 text-destructive mb-2" />
              <p>Failed to load messages</p>
            </div>
          </div>
        ) : conversations.length === 0 ? (
          <div className="flex flex-col justify-center items-center h-full text-center p-6">
            <MessageSquare className="h-10 w-10 text-muted-foreground mb-2" />
            <p className="text-muted-foreground">No conversations yet</p>
          </div>
        ) : (
          <ScrollArea className="h-[600px]">
            <div className="divide-y">
              {conversations.map(({ user: otherUser, latestMessage, unreadCount }) => {
                const messageTime = new Date(latestMessage.createdAt);
                const isFromCurrentUser = latestMessage.fromUserId === user.id;
                
                return (
                  <div
                    key={otherUser.id}
                    className={`p-4 cursor-pointer hover:bg-accent/50 transition-colors ${
                      unreadCount > 0 ? "bg-accent/20" : ""
                    }`}
                    onClick={() => onSelectUser(otherUser)}
                  >
                    <div className="flex items-start gap-3">
                      <Avatar className="h-10 w-10">
                        <AvatarImage src={otherUser.profileImageUrl || undefined} />
                        <AvatarFallback>{getInitials(otherUser.name)}</AvatarFallback>
                      </Avatar>
                      
                      <div className="flex-1 min-w-0">
                        <div className="flex justify-between items-start mb-1">
                          <span className="font-medium truncate">
                            {otherUser.name}
                          </span>
                          <span className="text-xs text-muted-foreground whitespace-nowrap ml-2">
                            {format(messageTime, "MMM d, h:mm a")}
                          </span>
                        </div>
                        
                        <div className="flex justify-between items-center">
                          <p className="text-sm text-muted-foreground truncate">
                            {isFromCurrentUser && <span className="text-xs mr-1 opacity-70">You: </span>}
                            {truncateMessage(latestMessage.content)}
                          </p>
                          
                          <div className="flex gap-1 ml-2">
                            {unreadCount > 0 && (
                              <Badge variant="default" className="h-5 text-xs">
                                {unreadCount}
                              </Badge>
                            )}
                            
                            {latestMessage.flagged && (
                              <span className="text-xs bg-red-100 text-red-800 px-1.5 py-0.5 rounded-full">
                                Flagged
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </ScrollArea>
        )}
      </CardContent>
    </Card>
  );
};