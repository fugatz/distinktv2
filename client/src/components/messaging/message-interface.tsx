import React, { useState, useEffect, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/query-client";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { MessageSquare, Flag, Shield, Send, CheckCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

// Message type definition
interface Message {
  id: number;
  projectId: number | null;
  fromUserId: number;
  toUserId: number;
  content: string;
  createdAt: string;
  read: boolean | null;
  flagged: boolean | null;
  moderated: boolean | null;
}

interface User {
  id: number;
  name: string;
  profileImageUrl: string | null;
}

interface MessageInterfaceProps {
  otherUser: User;
  projectId?: number;
  className?: string;
}

export const MessageInterface: React.FC<MessageInterfaceProps> = ({
  otherUser,
  projectId,
  className = "",
}) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [newMessage, setNewMessage] = useState("");

  // Query to fetch conversation
  const { data: messages, isLoading } = useQuery({
    queryKey: ["/api/messages/conversation", otherUser.id, projectId],
    queryFn: async () => {
      const url = `/api/messages/conversation/${otherUser.id}${projectId ? `?projectId=${projectId}` : ''}`;
      const res = await apiRequest("GET", url);
      return await res.json() as Message[];
    },
    enabled: !!user && !!otherUser,
    refetchInterval: 10000, // Poll every 10 seconds for new messages
  });

  // Mutation to send a message
  const sendMessageMutation = useMutation({
    mutationFn: async (content: string) => {
      const res = await apiRequest("POST", "/api/messages", {
        fromUserId: user?.id,
        toUserId: otherUser.id,
        content,
        projectId: projectId || null,
      });
      return await res.json();
    },
    onSuccess: () => {
      setNewMessage("");
      queryClient.invalidateQueries({ queryKey: ["/api/messages/conversation", otherUser.id, projectId] });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to send message",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Mutation to mark a message as read
  const markAsReadMutation = useMutation({
    mutationFn: async (messageId: number) => {
      const res = await apiRequest("PUT", `/api/messages/${messageId}/read`, {});
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/messages/conversation", otherUser.id, projectId] });
    },
  });

  // Mutation to flag a message
  const flagMessageMutation = useMutation({
    mutationFn: async ({ messageId, flagged }: { messageId: number; flagged: boolean }) => {
      const res = await apiRequest("PUT", `/api/messages/${messageId}/flag`, { flagged });
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/messages/conversation", otherUser.id, projectId] });
      toast({
        title: "Message flagged",
        description: "An admin will review this message.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to flag message",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Admin only - mutation to moderate a message
  const moderateMessageMutation = useMutation({
    mutationFn: async ({ messageId, moderated }: { messageId: number; moderated: boolean }) => {
      const res = await apiRequest("PUT", `/api/admin/messages/${messageId}/moderate`, { moderated });
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/messages/conversation", otherUser.id, projectId] });
      toast({
        title: "Message moderated",
        description: "Message has been marked as moderated.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to moderate message",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Auto-scroll to the bottom when new messages are added
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages]);

  // Mark messages as read when viewed
  useEffect(() => {
    if (messages && user) {
      const unreadMessages = messages.filter(
        (msg) => !msg.read && msg.toUserId === user.id
      );
      unreadMessages.forEach((msg) => {
        markAsReadMutation.mutate(msg.id);
      });
    }
  }, [messages, user, markAsReadMutation]);

  // Handle send message
  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (newMessage.trim() && user) {
      sendMessageMutation.mutate(newMessage.trim());
    }
  };

  // Format timestamp
  const formatTime = (timestamp: string) => {
    const date = new Date(timestamp);
    return new Intl.DateTimeFormat("en-US", {
      hour: "numeric",
      minute: "numeric",
      hour12: true,
      month: "short",
      day: "numeric",
    }).format(date);
  };

  // Generate avatar fallback text
  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase();
  };

  return (
    <Card className={`flex flex-col h-[600px] ${className}`}>
      <CardHeader className="px-4 py-2 border-b">
        <CardTitle className="flex items-center text-lg font-medium">
          <Avatar className="h-8 w-8 mr-2">
            {otherUser.profileImageUrl ? (
              <AvatarImage src={otherUser.profileImageUrl} alt={otherUser.name} />
            ) : (
              <AvatarFallback>{getInitials(otherUser.name)}</AvatarFallback>
            )}
          </Avatar>
          <span>{otherUser.name}</span>
          {projectId && (
            <Badge variant="outline" className="ml-2">
              Project
            </Badge>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex-1 overflow-y-auto p-4 space-y-4">
        {isLoading ? (
          <div className="flex justify-center items-center h-full">
            <div className="animate-spin h-6 w-6 border-2 border-primary border-t-transparent rounded-full" />
          </div>
        ) : messages?.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
            <MessageSquare className="h-12 w-12 mb-2" />
            <p>No messages yet. Start the conversation!</p>
          </div>
        ) : (
          <>
            {messages?.map((message) => {
              const isFromCurrentUser = message.fromUserId === user?.id;
              
              return (
                <div
                  key={message.id}
                  className={`flex ${isFromCurrentUser ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`relative max-w-[80%] rounded-lg p-3 ${
                      isFromCurrentUser
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted"
                    }`}
                  >
                    {message.moderated && (
                      <div className="absolute -top-3 -right-2">
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Shield className="h-4 w-4 text-destructive" />
                            </TooltipTrigger>
                            <TooltipContent>
                              <p>Moderated by admin</p>
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      </div>
                    )}
                    
                    <div className="prose prose-sm dark:prose-invert">
                      {message.content}
                    </div>
                    <div className="flex items-center justify-between mt-1 text-xs opacity-70">
                      <span>{formatTime(message.createdAt)}</span>
                      {message.read && isFromCurrentUser && (
                        <CheckCircle className="h-3 w-3 ml-1" />
                      )}
                    </div>
                    
                    {!isFromCurrentUser && (
                      <div className="absolute -bottom-4 -right-4">
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-6 w-6"
                                onClick={() => 
                                  flagMessageMutation.mutate({ 
                                    messageId: message.id, 
                                    flagged: !message.flagged 
                                  })
                                }
                              >
                                <Flag 
                                  className={`h-3 w-3 ${message.flagged ? "text-destructive fill-destructive" : ""}`} 
                                />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>
                              <p>{message.flagged ? "Unflag message" : "Flag inappropriate content"}</p>
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      </div>
                    )}
                    
                    {/* Admin only - moderate button */}
                    {user?.role === "admin" && (
                      <div className="absolute -bottom-4 -left-4">
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-6 w-6"
                                onClick={() => 
                                  moderateMessageMutation.mutate({ 
                                    messageId: message.id, 
                                    moderated: !message.moderated 
                                  })
                                }
                              >
                                <Shield 
                                  className={`h-3 w-3 ${message.moderated ? "text-destructive" : ""}`} 
                                />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>
                              <p>{message.moderated ? "Remove moderation" : "Moderate message"}</p>
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
            <div ref={messagesEndRef} />
          </>
        )}
      </CardContent>
      <CardFooter className="p-4 pt-2">
        <form onSubmit={handleSendMessage} className="flex w-full space-x-2">
          <Textarea
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            placeholder="Type your message..."
            className="flex-1 min-h-[60px] max-h-[120px]"
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                if (newMessage.trim()) {
                  handleSendMessage(e);
                }
              }
            }}
          />
          <Button 
            type="submit" 
            size="icon" 
            disabled={!newMessage.trim() || sendMessageMutation.isPending}
          >
            {sendMessageMutation.isPending ? (
              <div className="animate-spin h-4 w-4 border-2 border-primary-foreground border-t-transparent rounded-full" />
            ) : (
              <Send className="h-5 w-5" />
            )}
          </Button>
        </form>
      </CardFooter>
    </Card>
  );
};