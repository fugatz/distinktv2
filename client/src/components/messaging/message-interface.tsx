import React, { useEffect, useRef, useState } from "react";
import { useAuth } from "@/lib/auth";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Loader2, Send, Flag, CheckCircle } from "lucide-react";
import { format } from "date-fns";
import { getInitials } from "@/lib/utils";

interface User {
  id: number;
  name: string;
  role?: string;
  profileImageUrl?: string | null;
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

interface MessageInterfaceProps {
  otherUser: User;
  projectId?: number;
}

export const MessageInterface: React.FC<MessageInterfaceProps> = ({
  otherUser,
  projectId,
}) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [newMessage, setNewMessage] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  // Fetch conversation
  const {
    data: messages = [],
    isLoading,
    isError,
  } = useQuery({
    queryKey: ["/api/messages/conversation", otherUser.id, projectId],
    queryFn: async () => {
      const res = await apiRequest(
        "GET",
        `/api/messages/conversation/${otherUser.id}${projectId ? `?projectId=${projectId}` : ""}`
      );
      return await res.json() as Message[];
    },
    enabled: !!user && !!otherUser,
    refetchInterval: 5000, // Refresh every 5 seconds
  });
  
  // Mark messages as read
  useEffect(() => {
    // Find unread messages sent by the other user
    const unreadMessages = messages.filter(
      (message) => !message.read && message.fromUserId === otherUser.id
    );
    
    // Mark each message as read
    unreadMessages.forEach((message) => {
      markAsReadMutation.mutate(message.id);
    });
  }, [messages]);
  
  // Scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);
  
  // Mutation to send a message
  const sendMessageMutation = useMutation({
    mutationFn: async () => {
      if (!newMessage.trim()) {
        throw new Error("Message cannot be empty");
      }
      
      const res = await apiRequest("POST", "/api/messages", {
        fromUserId: user?.id,
        toUserId: otherUser.id,
        content: newMessage.trim(),
        projectId: projectId || null,
      });
      
      return await res.json();
    },
    onSuccess: () => {
      setNewMessage("");
      queryClient.invalidateQueries({ 
        queryKey: ["/api/messages/conversation", otherUser.id, projectId] 
      });
      queryClient.invalidateQueries({ queryKey: ["/api/messages"] });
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
      const res = await apiRequest("PUT", `/api/messages/${messageId}/read`);
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ 
        queryKey: ["/api/messages/conversation", otherUser.id, projectId] 
      });
      queryClient.invalidateQueries({ queryKey: ["/api/messages"] });
    },
  });
  
  // Mutation to flag a message
  const flagMessageMutation = useMutation({
    mutationFn: async (messageId: number) => {
      const res = await apiRequest("PUT", `/api/messages/${messageId}/flag`);
      return await res.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Message flagged",
        description: "An admin will review this message shortly.",
      });
      queryClient.invalidateQueries({ 
        queryKey: ["/api/messages/conversation", otherUser.id, projectId] 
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
  
  const handleSendMessage = () => {
    if (newMessage.trim() && user) {
      sendMessageMutation.mutate();
    }
  };
  
  const handleFlagMessage = (messageId: number) => {
    flagMessageMutation.mutate(messageId);
  };
  
  if (!user) return null;
  
  return (
    <Card className="h-[600px] flex flex-col">
      <CardHeader>
        <div className="flex items-center">
          <Avatar className="h-10 w-10 mr-3">
            <AvatarImage src={otherUser.profileImageUrl || undefined} />
            <AvatarFallback>{getInitials(otherUser.name)}</AvatarFallback>
          </Avatar>
          <div>
            <CardTitle>{otherUser.name}</CardTitle>
            <CardDescription>
              {projectId ? "Project-related conversation" : "Direct message"}
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="flex-1 overflow-y-auto">
        {isLoading ? (
          <div className="flex justify-center items-center h-full">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : isError ? (
          <div className="flex justify-center items-center h-full text-center">
            <p className="text-destructive">
              Failed to load messages. Please try again.
            </p>
          </div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col justify-center items-center h-full text-center">
            <p className="text-muted-foreground mb-2">
              No messages yet. Start the conversation!
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {messages.map((message) => {
              const isFromCurrentUser = message.fromUserId === user.id;
              const senderName = isFromCurrentUser ? user.name : otherUser.name;
              const messageDate = new Date(message.createdAt);
              
              return (
                <div
                  key={message.id}
                  className={`flex ${
                    isFromCurrentUser ? "justify-end" : "justify-start"
                  }`}
                >
                  <div
                    className={`max-w-[80%] ${
                      isFromCurrentUser
                        ? "bg-primary text-primary-foreground"
                        : "bg-secondary"
                    } rounded-lg px-4 py-2 shadow`}
                  >
                    <div className="flex justify-between items-center mb-1">
                      <span className="text-xs font-medium">
                        {isFromCurrentUser ? "You" : senderName}
                      </span>
                      <span className="text-xs opacity-70">
                        {format(messageDate, "MMM d, h:mm a")}
                      </span>
                    </div>
                    
                    <p className="whitespace-pre-wrap break-words">
                      {message.content}
                    </p>
                    
                    <div className="flex justify-end items-center gap-2 mt-1">
                      {message.read && isFromCurrentUser && (
                        <CheckCircle className="h-3 w-3 text-green-300" />
                      )}
                      
                      {!isFromCurrentUser && !message.flagged && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-6 w-6"
                          onClick={() => handleFlagMessage(message.id)}
                          title="Flag for admin review"
                        >
                          <Flag className="h-3 w-3" />
                        </Button>
                      )}
                      
                      {message.flagged && (
                        <span className="text-xs text-red-500">Flagged</span>
                      )}
                      
                      {message.moderated && (
                        <span className="text-xs text-yellow-500">Moderated</span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
            <div ref={messagesEndRef} />
          </div>
        )}
      </CardContent>
      
      <CardFooter className="border-t pt-4">
        <div className="flex w-full gap-2">
          <Textarea
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            placeholder="Type your message here..."
            className="resize-none"
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSendMessage();
              }
            }}
          />
          <Button
            onClick={handleSendMessage}
            disabled={!newMessage.trim() || sendMessageMutation.isPending}
            className="shrink-0"
          >
            {sendMessageMutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
          </Button>
        </div>
      </CardFooter>
    </Card>
  );
};