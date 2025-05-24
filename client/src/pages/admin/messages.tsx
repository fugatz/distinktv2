import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/components/auth-provider";
import { apiRequest } from "@/lib/queryClient";
import AdminLayout from "@/components/admin/layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { MessageInterface } from "@/components/messaging/message-interface";
import { MessageSquare, AlertTriangle, Shield, User, Calendar } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import { format } from "date-fns";

interface Conversation {
  participants: number[];
  user1: {
    id: number;
    name: string;
    role: string;
  } | null;
  user2: {
    id: number;
    name: string;
    role: string;
  } | null;
  lastMessage: {
    id: number;
    content: string;
    createdAt: string;
    fromUserId: number;
    toUserId: number;
    projectId: number | null;
    read: boolean | null;
    flagged: boolean | null;
    moderated: boolean | null;
  };
  projectId: number | null;
  unreadCount: number;
  messageCount: number;
}

const MessagesPage = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);
  const [activeTab, setActiveTab] = useState("all");

  const { data: conversations, isLoading } = useQuery({
    queryKey: ["/api/admin/conversations"],
    queryFn: async () => {
      const data = await apiRequest("GET", "/api/admin/conversations");
      return data as Conversation[];
    },
    enabled: !!user && user.role === "admin",
  });

  // Filter conversations based on active tab
  const filteredConversations = conversations?.filter((conversation) => {
    if (activeTab === "all") return true;
    if (activeTab === "flagged") return conversation.lastMessage.flagged;
    if (activeTab === "moderated") return conversation.lastMessage.moderated;
    if (activeTab === "unread") return conversation.unreadCount > 0;
    return true;
  });

  const getOtherUser = (conversation: Conversation) => {
    // Return user details for the conversation partner to display in the list
    if (!user) return null;
    
    return conversation.user1?.id === user.id
      ? conversation.user2
      : conversation.user1;
  };

  // Format date for display
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    
    if (date.toDateString() === today.toDateString()) {
      return format(date, "'Today at' h:mm a");
    } else if (date.toDateString() === yesterday.toDateString()) {
      return format(date, "'Yesterday at' h:mm a");
    } else {
      return format(date, "MMM d, yyyy 'at' h:mm a");
    }
  };

  return (
    <AdminLayout title="Messages & Moderation">
      <div className="flex flex-col space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Messages</h1>
            <p className="text-muted-foreground">
              Monitor and moderate messages between users.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="col-span-1">
            <CardHeader>
              <CardTitle>Conversations</CardTitle>
              <CardDescription>
                View and manage conversations between users
              </CardDescription>
              <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                <TabsList className="grid grid-cols-4 w-full">
                  <TabsTrigger value="all">All</TabsTrigger>
                  <TabsTrigger value="flagged">
                    <AlertTriangle className="w-4 h-4" />
                    <span className="sr-only">Flagged</span>
                  </TabsTrigger>
                  <TabsTrigger value="moderated">
                    <Shield className="w-4 h-4" />
                    <span className="sr-only">Moderated</span>
                  </TabsTrigger>
                  <TabsTrigger value="unread">
                    <MessageSquare className="w-4 h-4" />
                    <span className="sr-only">Unread</span>
                  </TabsTrigger>
                </TabsList>
              </Tabs>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[600px] pr-4">
                {isLoading ? (
                  <div className="space-y-4">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <div key={i} className="flex items-center space-x-4">
                        <Skeleton className="h-12 w-12 rounded-full" />
                        <div className="space-y-2">
                          <Skeleton className="h-4 w-[200px]" />
                          <Skeleton className="h-4 w-[160px]" />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : filteredConversations && filteredConversations.length > 0 ? (
                  <div className="space-y-4">
                    {filteredConversations.map((conversation) => {
                      const otherUser = getOtherUser(conversation);
                      
                      if (!otherUser && conversation.user1 && conversation.user2) {
                        // If admin is not part of the conversation, show both users
                        return (
                          <Button
                            key={`${conversation.participants[0]}-${conversation.participants[1]}-${conversation.projectId || 'null'}`}
                            variant={selectedConversation === conversation ? "default" : "outline"}
                            className="w-full justify-start"
                            onClick={() => setSelectedConversation(conversation)}
                          >
                            <div className="flex items-center w-full">
                              <div className="flex-1">
                                <div className="font-medium flex items-center">
                                  <User className="h-4 w-4 mr-1" />
                                  {conversation.user1.name} & {conversation.user2.name}
                                  {conversation.unreadCount > 0 && (
                                    <Badge className="ml-2" variant="destructive">
                                      {conversation.unreadCount}
                                    </Badge>
                                  )}
                                </div>
                                <div className="text-sm text-muted-foreground truncate">
                                  {conversation.lastMessage.content.length > 30
                                    ? conversation.lastMessage.content.substring(0, 30) + "..."
                                    : conversation.lastMessage.content}
                                </div>
                                <div className="text-xs text-muted-foreground flex items-center mt-1">
                                  <Calendar className="h-3 w-3 mr-1" />
                                  {formatDate(conversation.lastMessage.createdAt)}
                                </div>
                              </div>
                              <div className="flex flex-col items-end">
                                {conversation.lastMessage.flagged && (
                                  <AlertTriangle className="h-4 w-4 text-destructive" />
                                )}
                                {conversation.lastMessage.moderated && (
                                  <Shield className="h-4 w-4 text-muted-foreground" />
                                )}
                              </div>
                            </div>
                          </Button>
                        );
                      }
                      
                      return null;
                    })}
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center h-40">
                    <MessageSquare className="h-8 w-8 text-muted-foreground mb-2" />
                    <p className="text-muted-foreground">No conversations found</p>
                  </div>
                )}
              </ScrollArea>
            </CardContent>
          </Card>
          
          <Card className="col-span-1 lg:col-span-2">
            {selectedConversation ? (
              <>
                {selectedConversation.user1 && selectedConversation.user2 && (
                  <MessageInterface 
                    otherUser={{
                      id: selectedConversation.user2.id,
                      name: `${selectedConversation.user1.name} & ${selectedConversation.user2.name}`,
                      profileImageUrl: null
                    }}
                    projectId={selectedConversation.projectId || undefined}
                  />
                )}
              </>
            ) : (
              <div className="flex flex-col items-center justify-center h-[600px]">
                <MessageSquare className="h-16 w-16 text-muted-foreground mb-2" />
                <h3 className="text-xl font-medium">No Conversation Selected</h3>
                <p className="text-muted-foreground mt-2">
                  Select a conversation from the list to view and moderate messages.
                </p>
              </div>
            )}
          </Card>
        </div>
      </div>
    </AdminLayout>
  );
};

export default MessagesPage;