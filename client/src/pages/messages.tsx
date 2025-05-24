import React, { useState } from "react";
import { useAuth } from "@/components/auth-provider";
import { MessageList } from "@/components/messaging/message-list";
import { MessageInterface } from "@/components/messaging/message-interface";
import { Button } from "@/components/ui/button";
import { MessageSquare, User, Users, Plus } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { UserSearch } from "@/components/messaging/user-search";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { UserOption } from "@/types/messaging";
// Keeping this import for server-side use
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

// Import layouts
import AdminLayout from "@/components/admin/layout";
import DirectorLayout from "@/components/director/layout";
import ClientLayout from "@/components/client/layout";

const MessagesPage = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedUser, setSelectedUser] = useState<UserOption | null>(null);
  const [composeOpen, setComposeOpen] = useState(false);
  const [recipientId, setRecipientId] = useState<string>("");
  const [newMessage, setNewMessage] = useState("");
  
  // Fetch message recipients (all users except current user)
  const { data: recipients = [], isLoading: isLoadingUsers } = useQuery<UserOption[]>({
    queryKey: ["/api/messages/recipients"],
    enabled: !!user,
    staleTime: 300000, // 5 minutes
    refetchOnWindowFocus: false,
    refetchInterval: false
  });
  
  // Log recipient information for debugging
  console.log("Current user:", user?.id, "Message recipients:", recipients);
  console.log("Potential recipients count:", recipients.length);
  
  // Mutation to send a message
  const sendMessageMutation = useMutation({
    mutationFn: async () => {
      if (!recipientId || !newMessage.trim()) {
        throw new Error("Recipient and message are required");
      }
      
      const data = await apiRequest("POST", "/api/messages", {
        fromUserId: user?.id,
        toUserId: parseInt(recipientId),
        content: newMessage.trim(),
        projectId: null,
      });
      
      return data;
    },
    onSuccess: () => {
      setNewMessage("");
      setRecipientId("");
      setComposeOpen(false);
      queryClient.invalidateQueries({ queryKey: ["/api/messages"] });
      
      toast({
        title: "Message sent",
        description: "Your message has been sent successfully.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to send message",
        description: error.message,
        variant: "destructive",
      });
    },
  });
  
  const handleSendMessage = () => {
    sendMessageMutation.mutate();
  };
  
  const handleSelectUser = (user: UserOption) => {
    setSelectedUser(user);
  };
  
  // Prepare message content
  const messageContent = (
    <>
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold">Messages</h1>
          <p className="text-muted-foreground">
            View and manage your conversations
          </p>
        </div>
        
        <Dialog open={composeOpen} onOpenChange={setComposeOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              New Message
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>Compose New Message</DialogTitle>
              <DialogDescription>
                Send a message to start a new conversation
              </DialogDescription>
            </DialogHeader>
            
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="recipient">Select Recipient</Label>
                {isLoadingUsers ? (
                  <div className="flex items-center gap-2 h-10 px-3 py-2 border rounded-md bg-background">
                    <div className="animate-spin h-4 w-4 border-2 border-primary border-t-transparent rounded-full" />
                    <span className="text-muted-foreground">Loading users...</span>
                  </div>
                ) : recipients.length === 0 ? (
                  <div className="flex items-center gap-2 h-10 px-3 py-2 border rounded-md bg-background">
                    <span className="text-muted-foreground">No users available</span>
                  </div>
                ) : (
                  <UserSearch
                    users={recipients}
                    value={recipientId}
                    onChange={setRecipientId}
                    placeholder="Search for a user..."
                  />
                )}
                <div className="text-xs text-muted-foreground">
                  {!isLoadingUsers && `${recipients.length} users available`}
                </div>
              </div>
              
              <div className="grid gap-2">
                <Label htmlFor="message">Message</Label>
                <Textarea
                  id="message"
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  placeholder="Type your message here"
                  className="min-h-[120px]"
                />
              </div>
            </div>
            
            <DialogFooter>
              <Button variant="outline" onClick={() => setComposeOpen(false)}>
                Cancel
              </Button>
              <Button 
                onClick={handleSendMessage}
                disabled={!recipientId || !newMessage.trim() || sendMessageMutation.isPending}
              >
                {sendMessageMutation.isPending ? (
                  <div className="animate-spin h-4 w-4 mr-2 border-2 border-primary-foreground border-t-transparent rounded-full" />
                ) : (
                  <MessageSquare className="h-4 w-4 mr-2" />
                )}
                Send Message
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <MessageList onSelectUser={handleSelectUser} />
        
        <div className="col-span-1 md:col-span-2">
          {selectedUser ? (
            <MessageInterface otherUser={selectedUser} />
          ) : (
            <div className="flex flex-col items-center justify-center h-[500px] border rounded-lg p-8 text-center">
              <MessageSquare className="h-16 w-16 text-muted-foreground mb-4" />
              <h3 className="text-xl font-medium mb-2">No Conversation Selected</h3>
              <p className="text-muted-foreground max-w-md mb-6">
                Select a conversation from the list or start a new one by clicking the "New Message" button.
              </p>
              <Button
                variant="outline"
                onClick={() => setComposeOpen(true)}
              >
                <Plus className="h-4 w-4 mr-2" />
                New Message
              </Button>
            </div>
          )}
        </div>
      </div>
    </>
  );

  // Render the appropriate layout based on user role
  if (!user) {
    return (
      <div className="flex justify-center items-center h-screen">
        <div className="animate-spin h-6 w-6 border-2 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  if (user.role === "admin") {
    return (
      <AdminLayout title="Messages">
        {messageContent}
      </AdminLayout>
    );
  } else if (user.role === "director") {
    return (
      <DirectorLayout title="Messages">
        {messageContent}
      </DirectorLayout>
    );
  } else {
    return (
      <ClientLayout title="Messages">
        {messageContent}
      </ClientLayout>
    );
  }
};

export default MessagesPage;