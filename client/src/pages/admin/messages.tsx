import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Mail, Send, User, Search, Filter, MessageSquare, Plus, Eye, UserCheck } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import AdminLayout from "@/components/admin/layout";

interface Message {
  id: number;
  fromUserId: number;
  toUserId: number;
  projectId?: number;
  content: string;
  createdAt: string;
  read: boolean;
  flagged: boolean;
  moderated: boolean;
  messageType: string;
  actionUrl?: string;
}

interface User {
  id: number;
  name: string;
  email: string;
  role: string;
}

interface Conversation {
  participants: number[];
  lastMessage: Message;
  projectId?: number;
  unreadCount: number;
  messageCount: number;
  user1?: User;
  user2?: User;
}

interface NewMessage {
  toUserId: string;
  content: string;
  projectId?: string;
  messageType: string;
}

function AdminMessagesContent() {
  const [searchTerm, setSearchTerm] = useState("");
  const [filterRole, setFilterRole] = useState("all");
  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);
  const [conversationMessages, setConversationMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState<NewMessage>({
    toUserId: "",
    content: "",
    projectId: "",
    messageType: "direct"
  });
  const [showNewMessageDialog, setShowNewMessageDialog] = useState(false);
  const [availableUsers, setAvailableUsers] = useState<User[]>([]);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch conversations
  const { data: conversations = [], isLoading, error } = useQuery({
    queryKey: ['/api/admin/conversations'],
    staleTime: 0,
    gcTime: 0,
  });

  // Fetch all users for message composition
  const { data: users = [] } = useQuery({
    queryKey: ['/api/admin/users'],
    staleTime: 300000, // 5 minutes
  });

  // Send message mutation
  const sendMessageMutation = useMutation({
    mutationFn: async (messageData: NewMessage) => {
      const response = await fetch('/api/admin/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({
          toUserId: parseInt(messageData.toUserId),
          content: messageData.content,
          projectId: messageData.projectId ? parseInt(messageData.projectId) : null,
          messageType: messageData.messageType
        })
      });
      
      if (!response.ok) {
        throw new Error('Failed to send message');
      }
      
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Message sent successfully",
        description: "Your message has been delivered.",
      });
      setNewMessage({ toUserId: "", content: "", projectId: "", messageType: "direct" });
      setShowNewMessageDialog(false);
      queryClient.invalidateQueries({ queryKey: ['/api/admin/conversations'] });
    },
    onError: (error) => {
      toast({
        title: "Failed to send message",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  const handleSendMessage = () => {
    if (!newMessage.toUserId || !newMessage.content.trim()) {
      toast({
        title: "Please fill in required fields",
        description: "Recipient and message content are required.",
        variant: "destructive",
      });
      return;
    }
    
    sendMessageMutation.mutate(newMessage);
  };

  const loadConversationMessages = async (conversation: Conversation) => {
    // This would normally fetch messages for the specific conversation
    // For now, we'll use the lastMessage as a placeholder
    setConversationMessages([conversation.lastMessage]);
  };

  const getRoleColor = (role: string) => {
    switch (role) {
      case "director": return "bg-blue-100 text-blue-800";
      case "photographer": return "bg-green-100 text-green-800";
      case "editor": return "bg-purple-100 text-purple-800";
      case "creator": return "bg-orange-100 text-orange-800";
      case "client": return "bg-gray-100 text-gray-800";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  const filteredConversations = conversations.filter((conversation: Conversation) => {
    if (!conversation.user1 || !conversation.user2) return false;
    
    const matchesSearch = 
      conversation.user1.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      conversation.user2.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      conversation.lastMessage.content.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesRole = filterRole === "all" || 
      conversation.user1.role === filterRole || 
      conversation.user2.role === filterRole;
    
    return matchesSearch && matchesRole;
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center gap-4 mb-8">
          <MessageSquare className="h-8 w-8 text-primary" />
          <h1 className="text-3xl font-bold">Messages</h1>
        </div>
        <Card>
          <CardContent className="p-8 text-center">
            <div className="text-red-500 mb-4">
              <MessageSquare className="h-16 w-16 mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">Unable to load messages</h3>
              <p className="text-gray-600">There was an error loading the messaging system. Please try again later.</p>
            </div>
            <Button onClick={() => window.location.reload()} className="mt-4">
              Retry
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-4">
          <MessageSquare className="h-8 w-8 text-primary" />
          <h1 className="text-3xl font-bold">Messages</h1>
        </div>
        
        <Dialog open={showNewMessageDialog} onOpenChange={setShowNewMessageDialog}>
          <DialogTrigger asChild>
            <Button className="flex items-center gap-2">
              <Plus className="h-4 w-4" />
              New Message
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle>Send New Message</DialogTitle>
              <DialogDescription>
                Send a message to any user on the platform
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="recipient" className="text-right">
                  To
                </Label>
                <Select value={newMessage.toUserId} onValueChange={(value) => setNewMessage({...newMessage, toUserId: value})}>
                  <SelectTrigger className="col-span-3">
                    <SelectValue placeholder="Select recipient" />
                  </SelectTrigger>
                  <SelectContent>
                    {users.map((user: User) => (
                      <SelectItem key={user.id} value={user.id.toString()}>
                        <div className="flex items-center gap-2">
                          <span>{user.name}</span>
                          <Badge variant="secondary" className={getRoleColor(user.role)}>
                            {user.role}
                          </Badge>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="messageType" className="text-right">
                  Type
                </Label>
                <Select value={newMessage.messageType} onValueChange={(value) => setNewMessage({...newMessage, messageType: value})}>
                  <SelectTrigger className="col-span-3">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="direct">Direct Message</SelectItem>
                    <SelectItem value="project">Project Message</SelectItem>
                    <SelectItem value="notification">Notification</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="projectId" className="text-right">
                  Project ID
                </Label>
                <Input
                  id="projectId"
                  value={newMessage.projectId}
                  onChange={(e) => setNewMessage({...newMessage, projectId: e.target.value})}
                  placeholder="Optional"
                  className="col-span-3"
                />
              </div>
              
              <div className="grid grid-cols-4 items-start gap-4">
                <Label htmlFor="content" className="text-right pt-2">
                  Message
                </Label>
                <Textarea
                  id="content"
                  value={newMessage.content}
                  onChange={(e) => setNewMessage({...newMessage, content: e.target.value})}
                  placeholder="Enter your message here..."
                  className="col-span-3"
                  rows={4}
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowNewMessageDialog(false)}>
                Cancel
              </Button>
              <Button onClick={handleSendMessage} disabled={sendMessageMutation.isPending}>
                {sendMessageMutation.isPending ? "Sending..." : "Send Message"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Conversations List */}
        <div className="lg:col-span-1">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Conversations</CardTitle>
              
              {/* Search and Filter */}
              <div className="space-y-2">
                <div className="relative">
                  <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search conversations..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-8"
                  />
                </div>
                <Select value={filterRole} onValueChange={setFilterRole}>
                  <SelectTrigger>
                    <SelectValue placeholder="Filter by role" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Roles</SelectItem>
                    <SelectItem value="director">Directors</SelectItem>
                    <SelectItem value="photographer">Photographers</SelectItem>
                    <SelectItem value="editor">Editors</SelectItem>
                    <SelectItem value="creator">Creators</SelectItem>
                    <SelectItem value="client">Clients</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <div className="space-y-0">
                {filteredConversations.length === 0 ? (
                  <div className="p-8 text-center text-gray-500">
                    <MessageSquare className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                    <p>No conversations found</p>
                  </div>
                ) : (
                  filteredConversations.map((conversation: Conversation, index: number) => (
                    <div
                      key={index}
                      className={`p-4 border-b cursor-pointer hover:bg-gray-50 transition-colors ${
                        selectedConversation === conversation ? 'bg-blue-50' : ''
                      }`}
                      onClick={() => {
                        setSelectedConversation(conversation);
                        loadConversationMessages(conversation);
                      }}
                    >
                      <div className="flex items-start gap-3">
                        <Avatar className="h-10 w-10">
                          <AvatarFallback>
                            {conversation.user1?.name ? conversation.user1.name.split(' ').map(n => n[0]).join('') : '??'}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <span className={`font-medium ${conversation.unreadCount > 0 ? 'font-bold' : ''}`}>
                              {conversation.user1?.name || 'Unknown'} ↔ {conversation.user2?.name || 'Unknown'}
                            </span>
                            {conversation.unreadCount > 0 && (
                              <Badge variant="destructive" className="text-xs">
                                {conversation.unreadCount}
                              </Badge>
                            )}
                          </div>
                          <div className="flex items-center gap-2 mb-1">
                            <Badge variant="secondary" className={getRoleColor(conversation.user1?.role || '')}>
                              {conversation.user1?.role || 'unknown'}
                            </Badge>
                            <Badge variant="secondary" className={getRoleColor(conversation.user2?.role || '')}>
                              {conversation.user2?.role || 'unknown'}
                            </Badge>
                          </div>
                          <p className={`text-sm ${conversation.unreadCount > 0 ? 'font-semibold' : 'text-gray-600'} truncate`}>
                            {conversation.lastMessage.content}
                          </p>
                          <p className="text-xs text-gray-500 mt-1">
                            {new Date(conversation.lastMessage.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Conversation Detail */}
        <div className="lg:col-span-2">
          {selectedConversation ? (
            <Card>
              <CardHeader>
                <div className="flex items-center gap-3">
                  <Avatar className="h-12 w-12">
                    <AvatarFallback>
                      {selectedConversation.user1?.name ? selectedConversation.user1.name.split(' ').map(n => n[0]).join('') : '??'}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold">
                        {selectedConversation.user1?.name || 'Unknown'} ↔ {selectedConversation.user2?.name || 'Unknown'}
                      </h3>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="secondary" className={getRoleColor(selectedConversation.user1?.role || '')}>
                        {selectedConversation.user1?.role || 'unknown'}
                      </Badge>
                      <Badge variant="secondary" className={getRoleColor(selectedConversation.user2?.role || '')}>
                        {selectedConversation.user2?.role || 'unknown'}
                      </Badge>
                    </div>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {conversationMessages.map((message, index) => (
                    <div key={index} className="p-4 bg-gray-50 rounded-lg">
                      <div className="flex items-start gap-3">
                        <Avatar className="h-8 w-8">
                          <AvatarFallback className="text-xs">
                            {message.fromUserId === selectedConversation.user1?.id ? 
                              selectedConversation.user1?.name.split(' ').map(n => n[0]).join('') : 
                              selectedConversation.user2?.name.split(' ').map(n => n[0]).join('')
                            }
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="font-medium text-sm">
                              {message.fromUserId === selectedConversation.user1?.id ? 
                                selectedConversation.user1?.name : 
                                selectedConversation.user2?.name
                              }
                            </span>
                            <span className="text-xs text-gray-500">
                              {new Date(message.createdAt).toLocaleString()}
                            </span>
                          </div>
                          <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent className="flex items-center justify-center h-96">
                <div className="text-center">
                  <MessageSquare className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-gray-600 mb-2">No Conversation Selected</h3>
                  <p className="text-gray-500">Select a conversation to view messages</p>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

export default function AdminMessages() {
  return (
    <AdminLayout title="Messages">
      <AdminMessagesContent />
    </AdminLayout>
  );
}