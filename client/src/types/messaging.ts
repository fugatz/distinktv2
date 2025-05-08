// Shared messaging types
export interface UserOption {
  id: number;
  name: string;
  role?: string;
  profileImageUrl?: string | null;
}

export interface Message {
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