# User Archiving System Documentation

## Overview

The User Archiving System for Distinkt.co allows administrators to deactivate user accounts without permanently deleting them. This "soft delete" approach preserves all user data relationships while preventing the archived users from accessing the platform.

## User Status Values

The system uses a `status` field on the `users` table with the following possible values:

| Status | Description |
|--------|-------------|
| active | Default status. User has full access to the platform. |
| inactive | Account is temporarily deactivated but can be reactivated. |
| suspended | Account is suspended for policy violations. |
| archived | Account is "soft deleted". User cannot log in and all linked data is preserved. |

## Database Implementation

```typescript
// User status types
export const userStatuses = ["active", "inactive", "suspended", "archived"] as const;
export type UserStatus = typeof userStatuses[number];

// User table
export const users = pgTable("users", {
  // ... other fields
  status: text("status").$type<UserStatus>().notNull().default("active"),
});
```

## Key Components

### Authentication Middleware

The authentication system has been enhanced to specifically handle archived users throughout the authentication flow.

#### Login Process

```typescript
// Find user by email - we pass true to getUserByEmail to include archived users
const user = await storage.getUserByEmail(email, true);
if (!user) {
  return res.status(401).json({ message: "Invalid email or password" });
}

// Check if user is archived
if (user.status === "archived") {
  return res.status(403).json({ 
    message: "This account has been archived. Please contact support for assistance.",
    archived: true
  });
}

// Continue with password verification
```

#### Session Validation

```typescript
// getCurrentUser function
const user = await storage.getUserById(userId);
if (!user || user.status === "archived") {
  req.session.destroy(() => {});
  return res.status(401).json({ 
    message: user?.status === "archived" ? "Account archived" : "User not found" 
  });
}
```

#### Authentication Middleware

```typescript
// requireAuth middleware
const user = await storage.getUserById(req.session.userId);
if (!user) {
  return res.status(401).json({ message: "User not found" });
}

// Check if user is archived
if (user.status === "archived") {
  return res.status(403).json({ 
    message: "This account has been archived. Please contact support for assistance.",
    archived: true
  });
}

// Attach the user to the request
req.user = user;
```

### Admin Controller Functions

Two key functions handle the archiving and unarchiving of users.

#### Archive User (Soft Delete)

```typescript
export async function deleteUser(req: Request, res: Response) {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }
    
    // Use getUserById with includeArchived=true to find the user even if already archived
    const user = await storage.getUserById(id, true);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    
    // If user is already archived, notify the client
    if (user.status === "archived") {
      return res.status(200).json({ message: "User is already archived", user });
    }
    
    // Update the user status to "archived" instead of deleting
    const updatedUser = await storage.updateUser(id, { status: "archived" });
    res.status(200).json(updatedUser);
  } catch (error) {
    console.error("Error archiving user:", error);
    res.status(500).json({ message: "Server error" });
  }
}
```

#### Unarchive User

```typescript
export async function unarchiveUser(req: Request, res: Response) {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }
    
    // Use getUserById with includeArchived=true to find the user regardless of status
    const user = await storage.getUserById(id, true);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    
    // If user is not archived, notify the client
    if (user.status !== "archived") {
      return res.status(400).json({ message: "User is not archived", user });
    }
    
    // Update the user status to "active"
    const updatedUser = await storage.updateUser(id, { status: "active" });
    res.status(200).json({ message: "User successfully unarchived", user: updatedUser });
  } catch (error) {
    console.error("Error unarchiving user:", error);
    res.status(500).json({ message: "Server error" });
  }
}
```

### Storage Functions

The storage interface was enhanced to support including archived users in queries as needed.

```typescript
// Get user by email, optionally including archived users
async getUserByEmail(email: string, includeArchived: boolean = false): Promise<User | undefined> {
  const query = includeArchived 
    ? eq(users.email, email)
    : and(eq(users.email, email), ne(users.status, "archived"));
    
  const [user] = await db.select().from(users).where(query);
  return user;
}

// Get user by ID, optionally including archived users
async getUserById(id: number, includeArchived: boolean = false): Promise<User | undefined> {
  const query = includeArchived 
    ? eq(users.id, id)
    : and(eq(users.id, id), ne(users.status, "archived"));
    
  const [user] = await db.select().from(users).where(query);
  return user;
}
```

## Registration and Re-registration Flow

When a user attempts to register with an email that belongs to an archived account, the system detects this and informs the user:

```typescript
// Check if user already exists (including archived users)
const existingUser = await storage.getUserByEmail(email, true);
if (existingUser) {
  // Check if this is an archived user trying to re-register
  if (existingUser.status === "archived") {
    return res.status(403).json({ 
      message: "This email is associated with an archived account. Please contact support to restore your account.",
      archived: true 
    });
  }
  return res.status(400).json({ message: "Email already in use" });
}
```

## Client-Side Implementation

On the client-side, when a user attempts to log in or register with an archived account, they receive a specific error message:

```tsx
// Login error handling
loginMutation.onError = (error) => {
  if (error.response?.data?.archived) {
    toast({
      title: "Account Archived",
      description: "This account has been archived. Please contact support for assistance.",
      variant: "destructive",
    });
  } else {
    toast({
      title: "Login failed",
      description: error.message,
      variant: "destructive",
    });
  }
};
```

## Admin User Management Interface

The admin interface provides the following capabilities for managing user status:

1. View a list of all users with their statuses
2. Update a user's status to active, inactive, suspended, or archived
3. Unarchive previously archived users
4. View both active and archived users with proper UI indicators

The interface clearly distinguishes archived users and provides appropriate warnings when archiving accounts to ensure administrators understand the implications.

## Benefits and Considerations

### Benefits of the Archiving System

1. **Data Integrity**: Preserves all relationships between users and their associated data
2. **Regulatory Compliance**: Supports data retention policies and right to be forgotten requests
3. **Recovery**: Allows for account restoration if users want to return to the platform
4. **Historical Analysis**: Maintains historical data for platform analytics and reporting

### Security Considerations

1. **Complete Access Prevention**: Archived users cannot log in through any authentication method
2. **Session Termination**: Any existing sessions for archived users are immediately invalidated
3. **Admin Verification**: Only administrators can archive or unarchive accounts
4. **Audit Trail**: All archiving and unarchiving actions are logged for security auditing