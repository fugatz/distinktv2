import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Mail, Send, User, Search, Filter, MessageSquare } from "lucide-react";

interface Message {
  id: number;
  fromUserId: number;
  toUserId: number;
  subject: string;
  body: string;
  isRead: boolean;
  createdAt: string;
  fromUser: {
    id: number;
    name: string;
    email: string;
    role: string;
  };
  toUser: {
    id: number;
    name: string;
    email: string;
    role: string;
  };
}

export default function SimpleMessages() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [selectedMessage, setSelectedMessage] = useState<Message | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterRole, setFilterRole] = useState("all");
  const [newMessage, setNewMessage] = useState({
    toUserId: "",
    subject: "",
    body: ""
  });
  const [isComposing, setIsComposing] = useState(false);
  const [loading, setLoading] = useState(true);

  // Mock data for demonstration - in production this would come from API
  useEffect(() => {
    const mockMessages: Message[] = [
      {
        id: 1,
        fromUserId: 2,
        toUserId: 1,
        subject: "Project Inquiry",
        body: "Hello, I'm interested in discussing a potential commercial project. Could we schedule a call?",
        isRead: false,
        createdAt: "2025-01-15T10:00:00Z",
        fromUser: {
          id: 2,
          name: "John Director",
          email: "john@example.com",
          role: "director"
        },
        toUser: {
          id: 1,
          name: "Admin User",
          email: "admin@distinkt.co",
          role: "admin"
        }
      },
      {
        id: 2,
        fromUserId: 3,
        toUserId: 1,
        subject: "Portfolio Review",
        body: "My portfolio has been updated with new work. Please review when you have a chance.",
        isRead: true,
        createdAt: "2025-01-14T15:30:00Z",
        fromUser: {
          id: 3,
          name: "Sarah Photographer",
          email: "sarah@example.com",
          role: "photographer"
        },
        toUser: {
          id: 1,
          name: "Admin User",
          email: "admin@distinkt.co",
          role: "admin"
        }
      }
    ];

    setMessages(mockMessages);
    setLoading(false);
  }, []);

  const filteredMessages = messages.filter(message => {
    const matchesSearch = message.subject.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         message.fromUser.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         message.body.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesRole = filterRole === "all" || message.fromUser.role === filterRole;
    return matchesSearch && matchesRole;
  });

  const handleSendMessage = () => {
    // In production, this would send to API
    console.log("Sending message:", newMessage);
    setNewMessage({ toUserId: "", subject: "", body: "" });
    setIsComposing(false);
  };

  const handleMarkAsRead = (messageId: number) => {
    setMessages(messages.map(msg => 
      msg.id === messageId ? { ...msg, isRead: true } : msg
    ));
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

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex items-center gap-4 mb-8">
        <MessageSquare className="h-8 w-8 text-primary" />
        <h1 className="text-3xl font-bold">Messages</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Messages List */}
        <div className="lg:col-span-1">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg">Messages</CardTitle>
                <Button 
                  onClick={() => setIsComposing(true)}
                  size="sm"
                  className="flex items-center gap-2"
                >
                  <Send className="h-4 w-4" />
                  Compose
                </Button>
              </div>
              
              {/* Search and Filter */}
              <div className="space-y-2">
                <div className="relative">
                  <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search messages..."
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
                {filteredMessages.map((message) => (
                  <div
                    key={message.id}
                    className={`p-4 border-b cursor-pointer hover:bg-gray-50 transition-colors ${
                      selectedMessage?.id === message.id ? 'bg-blue-50' : ''
                    }`}
                    onClick={() => {
                      setSelectedMessage(message);
                      if (!message.isRead) {
                        handleMarkAsRead(message.id);
                      }
                    }}
                  >
                    <div className="flex items-start gap-3">
                      <Avatar className="h-10 w-10">
                        <AvatarFallback>
                          {message.fromUser.name.split(' ').map(n => n[0]).join('')}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className={`font-medium ${!message.isRead ? 'font-bold' : ''}`}>
                            {message.fromUser.name}
                          </span>
                          <Badge variant="secondary" className={getRoleColor(message.fromUser.role)}>
                            {message.fromUser.role}
                          </Badge>
                          {!message.isRead && (
                            <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                          )}
                        </div>
                        <p className={`text-sm ${!message.isRead ? 'font-semibold' : 'text-gray-600'} truncate`}>
                          {message.subject}
                        </p>
                        <p className="text-xs text-gray-500 mt-1">
                          {new Date(message.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Message Detail or Compose */}
        <div className="lg:col-span-2">
          {isComposing ? (
            <Card>
              <CardHeader>
                <CardTitle>Compose New Message</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label className="text-sm font-medium mb-2 block">To User ID</label>
                  <Input
                    placeholder="Enter user ID"
                    value={newMessage.toUserId}
                    onChange={(e) => setNewMessage({...newMessage, toUserId: e.target.value})}
                  />
                </div>
                <div>
                  <label className="text-sm font-medium mb-2 block">Subject</label>
                  <Input
                    placeholder="Enter subject"
                    value={newMessage.subject}
                    onChange={(e) => setNewMessage({...newMessage, subject: e.target.value})}
                  />
                </div>
                <div>
                  <label className="text-sm font-medium mb-2 block">Message</label>
                  <Textarea
                    placeholder="Enter your message"
                    value={newMessage.body}
                    onChange={(e) => setNewMessage({...newMessage, body: e.target.value})}
                    rows={8}
                  />
                </div>
                <div className="flex gap-2">
                  <Button onClick={handleSendMessage} disabled={!newMessage.subject || !newMessage.body}>
                    <Send className="h-4 w-4 mr-2" />
                    Send Message
                  </Button>
                  <Button variant="outline" onClick={() => setIsComposing(false)}>
                    Cancel
                  </Button>
                </div>
              </CardContent>
            </Card>
          ) : selectedMessage ? (
            <Card>
              <CardHeader>
                <div className="flex items-center gap-3">
                  <Avatar className="h-12 w-12">
                    <AvatarFallback>
                      {selectedMessage.fromUser.name.split(' ').map(n => n[0]).join('')}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold">{selectedMessage.fromUser.name}</h3>
                      <Badge variant="secondary" className={getRoleColor(selectedMessage.fromUser.role)}>
                        {selectedMessage.fromUser.role}
                      </Badge>
                    </div>
                    <p className="text-sm text-gray-600">{selectedMessage.fromUser.email}</p>
                  </div>
                </div>
                <div className="border-t pt-4">
                  <h2 className="text-xl font-bold">{selectedMessage.subject}</h2>
                  <p className="text-sm text-gray-500">
                    {new Date(selectedMessage.createdAt).toLocaleString()}
                  </p>
                </div>
              </CardHeader>
              <CardContent>
                <div className="whitespace-pre-wrap">{selectedMessage.body}</div>
                <div className="mt-6 pt-4 border-t">
                  <Button onClick={() => setIsComposing(true)} className="flex items-center gap-2">
                    <Mail className="h-4 w-4" />
                    Reply
                  </Button>
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent className="flex items-center justify-center h-96">
                <div className="text-center">
                  <MessageSquare className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-gray-600 mb-2">No Message Selected</h3>
                  <p className="text-gray-500">Select a message to view its contents</p>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}