declare namespace Express {
  interface User {
    id: number;
    email: string;
    role: 'admin' | 'client' | 'director' | 'photographer' | 'editor' | 'creator' | 'team_member';
    name: string;
    profileImageUrl?: string | null;
    verified?: boolean | null;
    status?: 'active' | 'inactive' | 'suspended';
  }

  interface Request {
    user?: User;
  }
}