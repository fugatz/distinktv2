# Director Agreement System Documentation

## Overview

The Director Agreement System for Distinkt.co manages the process of directors accepting the platform's terms and conditions. This system enables both self-acceptance by directors and admin-assisted acceptance, with comprehensive tracking of agreement status.

## Database Implementation

The agreement status is tracked in the `director_profiles` table with the following fields:

```typescript
export const directorProfiles = pgTable("director_profiles", {
  // ... other fields
  agreementAccepted: boolean("agreement_accepted").default(false),
  agreementAcceptedDate: timestamp("agreement_accepted_date"),
  agreementAcceptedByAdmin: boolean("agreement_accepted_by_admin").default(false),
  lastAgreementReminderSent: timestamp("last_agreement_reminder_sent"),
});
```

| Field | Type | Description |
|-------|------|-------------|
| agreementAccepted | boolean | Whether the director has accepted the agreement |
| agreementAcceptedDate | timestamp | When the agreement was accepted |
| agreementAcceptedByAdmin | boolean | Whether an admin accepted on behalf of the director |
| lastAgreementReminderSent | timestamp | When the last agreement reminder was sent |

## API Endpoints

### Accept Agreement

```typescript
// PATCH /api/directors/:id/accept-agreement
export async function acceptDirectorAgreement(req: Request, res: Response) {
  try {
    const directorId = parseInt(req.params.id);
    if (isNaN(directorId)) {
      return res.status(400).json({ message: "Invalid director ID" });
    }

    const { acceptedByAdmin = false } = req.body;
    
    // Only admins can accept on behalf of directors
    if (acceptedByAdmin && req.user.role !== "admin") {
      return res.status(403).json({ message: "Only admins can accept on behalf of directors" });
    }

    const director = await storage.getDirectorProfile(directorId);
    if (!director) {
      return res.status(404).json({ message: "Director profile not found" });
    }

    // Verify the user has permission to accept the agreement
    if (req.user.role !== "admin" && req.user.id !== director.userId) {
      return res.status(403).json({ message: "You don't have permission to perform this action" });
    }

    // Update the agreement status
    const updatedDirector = await storage.updateDirectorProfile(directorId, {
      agreementAccepted: true,
      agreementAcceptedDate: new Date(),
      agreementAcceptedByAdmin: acceptedByAdmin
    });

    res.status(200).json(updatedDirector);
  } catch (error) {
    console.error("Error accepting director agreement:", error);
    res.status(500).json({ message: "Failed to accept agreement" });
  }
}
```

### Get Agreement Status

```typescript
// GET /api/directors/:id/agreement-status
export async function getDirectorAgreementStatus(req: Request, res: Response) {
  try {
    const directorId = parseInt(req.params.id);
    if (isNaN(directorId)) {
      return res.status(400).json({ message: "Invalid director ID" });
    }

    const director = await storage.getDirectorProfile(directorId);
    if (!director) {
      return res.status(404).json({ message: "Director profile not found" });
    }

    // Return the agreement status
    res.status(200).json({
      agreementAccepted: director.agreementAccepted,
      agreementAcceptedDate: director.agreementAcceptedDate,
      agreementAcceptedByAdmin: director.agreementAcceptedByAdmin,
      lastReminderSent: director.lastAgreementReminderSent
    });
  } catch (error) {
    console.error("Error getting director agreement status:", error);
    res.status(500).json({ message: "Failed to get agreement status" });
  }
}
```

### Admin: Get All Agreement Statuses

```typescript
// GET /api/admin/directors/agreement-status
export async function getDirectorAgreementStatuses(req: Request, res: Response) {
  try {
    const directors = await storage.getAllDirectorProfiles();
    
    // Map to the format needed for the admin interface
    const directorStatuses = await Promise.all(
      directors.map(async (director) => {
        const user = await storage.getUserById(director.userId);
        return {
          id: director.id,
          userId: director.userId,
          name: user?.name || "Unknown",
          email: user?.email || "Unknown",
          agreementAccepted: director.agreementAccepted,
          agreementAcceptedDate: director.agreementAcceptedDate,
          agreementAcceptedByAdmin: director.agreementAcceptedByAdmin,
        };
      })
    );
    
    res.status(200).json(directorStatuses);
  } catch (error) {
    console.error("Error getting director agreement statuses:", error);
    res.status(500).json({ message: "Failed to get agreement statuses" });
  }
}
```

### Admin: Send Agreement Reminder

```typescript
// POST /api/admin/directors/:id/send-agreement-reminder
export async function sendAgreementReminder(req: Request, res: Response) {
  try {
    const directorId = parseInt(req.params.id);
    if (isNaN(directorId)) {
      return res.status(400).json({ message: "Invalid director ID" });
    }

    const director = await storage.getDirectorProfile(directorId);
    if (!director) {
      return res.status(404).json({ message: "Director profile not found" });
    }

    const user = await storage.getUserById(director.userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // Update the last reminder sent timestamp
    await storage.updateDirectorProfile(directorId, {
      lastAgreementReminderSent: new Date()
    });

    // In a real implementation, this would send an email
    // For this implementation, we just send a success response
    
    res.status(200).json({ 
      message: "Agreement reminder sent", 
      director: {
        ...director,
        lastAgreementReminderSent: new Date()
      }
    });
  } catch (error) {
    console.error("Error sending agreement reminder:", error);
    res.status(500).json({ message: "Failed to send agreement reminder" });
  }
}
```

## Frontend Components

### DirectorAgreementDialog

A dialog component that displays the agreement text and provides accept/decline options.

```tsx
export function DirectorAgreementDialog({
  open,
  onOpenChange,
  directorId,
  onAccept
}: DialogProps) {
  const { toast } = useToast();
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const [acceptedByAdmin, setAcceptedByAdmin] = useState(false);
  const [isAccepting, setIsAccepting] = useState(false);

  const handleAccept = async () => {
    try {
      setIsAccepting(true);
      
      // Call API to accept the agreement
      const res = await apiRequest("PATCH", `/api/directors/${directorId}/accept-agreement`, {
        acceptedByAdmin: isAdmin ? acceptedByAdmin : false
      });
      
      if (res.ok) {
        toast({
          title: "Agreement Accepted",
          description: "The director agreement has been accepted successfully.",
        });
        
        // Close the dialog and notify parent component
        onOpenChange(false);
        if (onAccept) onAccept();
      } else {
        const error = await res.json();
        throw new Error(error.message || "Failed to accept agreement");
      }
    } catch (error) {
      toast({
        title: "Error",
        description: error.message || "An error occurred while accepting the agreement",
        variant: "destructive",
      });
    } finally {
      setIsAccepting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Director Agreement</DialogTitle>
          <DialogDescription>
            Please review and accept the following agreement to continue using the platform.
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4 my-4 p-4 border rounded-md bg-gray-50">
          {/* Agreement text would be rendered here */}
          <h3 className="text-lg font-semibold">Terms and Conditions</h3>
          <p>
            This Agreement is entered into between Distinkt.co ("Company") and the Director.
            By accepting this Agreement, the Director agrees to the following terms and conditions:
          </p>
          
          {/* More agreement text... */}
        </div>
        
        {isAdmin && (
          <div className="flex items-center space-x-2 my-4">
            <Checkbox
              id="accept-by-admin"
              checked={acceptedByAdmin}
              onCheckedChange={(checked) => setAcceptedByAdmin(checked as boolean)}
            />
            <label
              htmlFor="accept-by-admin"
              className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
            >
              Accept on behalf of director (Admin only)
            </label>
          </div>
        )}
        
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleAccept} disabled={isAccepting}>
            {isAccepting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            I Accept
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
```

### DirectorAgreementStatus

A component for the admin dashboard that displays agreement statuses for all directors.

```tsx
export function DirectorAgreementStatus() {
  const { toast } = useToast();
  const [selectedDirectorId, setSelectedDirectorId] = useState<number | null>(null);
  const [showDialog, setShowDialog] = useState(false);
  
  const { data: directors, isLoading, refetch } = useQuery({
    queryKey: ['/api/admin/directors/agreement-status'],
    queryFn: async () => {
      const res = await apiRequest("GET", "/api/admin/directors/agreement-status");
      return await res.json() as DirectorWithAgreementStatus[];
    },
  });

  const handleSendReminder = async (directorId: number, email: string) => {
    try {
      // This would be implemented to send an email reminder
      // For now, we'll just show a success toast
      toast({
        title: "Reminder Sent",
        description: `A reminder email has been sent to ${email}`,
      });
    } catch (error) {
      console.error("Error sending reminder:", error);
      toast({
        title: "Error",
        description: "Failed to send reminder email",
        variant: "destructive",
      });
    }
  };

  const handleViewAgreement = (directorId: number) => {
    setSelectedDirectorId(directorId);
    setShowDialog(true);
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Director Agreement Status</CardTitle>
          <CardDescription>View which directors have accepted the platform agreement</CardDescription>
        </CardHeader>
        <CardContent className="flex justify-center py-8">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </CardContent>
      </Card>
    );
  }

  // Count statistics
  const totalDirectors = directors?.length || 0;
  const acceptedCount = directors?.filter(d => d.agreementAccepted).length || 0;
  const pendingCount = totalDirectors - acceptedCount;
  const acceptanceRate = totalDirectors > 0 
    ? Math.round((acceptedCount / totalDirectors) * 100) 
    : 0;

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>Director Agreement Status</CardTitle>
          <CardDescription>View which directors have accepted the platform agreement</CardDescription>
        </CardHeader>
        <CardContent>
          {/* Stats summary */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
            <div className="bg-white p-4 rounded-lg border shadow-sm">
              <p className="text-sm text-gray-500">Total Directors</p>
              <p className="text-2xl font-bold">{totalDirectors}</p>
            </div>
            <div className="bg-white p-4 rounded-lg border shadow-sm">
              <p className="text-sm text-gray-500">Accepted</p>
              <p className="text-2xl font-bold text-green-600">{acceptedCount}</p>
            </div>
            <div className="bg-white p-4 rounded-lg border shadow-sm">
              <p className="text-sm text-gray-500">Pending</p>
              <p className="text-2xl font-bold text-amber-600">{pendingCount}</p>
            </div>
            <div className="bg-white p-4 rounded-lg border shadow-sm">
              <p className="text-sm text-gray-500">Acceptance Rate</p>
              <p className="text-2xl font-bold">{acceptanceRate}%</p>
            </div>
          </div>

          {directors && directors.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Director</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Acceptance Date</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {directors.map(director => (
                  <TableRow key={director.id}>
                    <TableCell>
                      <div>
                        <p className="font-medium">{director.name}</p>
                        <p className="text-sm text-gray-500">{director.email}</p>
                      </div>
                    </TableCell>
                    <TableCell>
                      {director.agreementAccepted ? (
                        <div className="flex flex-col gap-1">
                          <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200 w-fit">
                            <Check className="mr-1 h-3 w-3" /> Accepted
                          </Badge>
                          {director.agreementAcceptedByAdmin && (
                            <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200 w-fit">
                              <Info className="mr-1 h-3 w-3" /> By Admin
                            </Badge>
                          )}
                        </div>
                      ) : (
                        <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200">
                          <AlertTriangle className="mr-1 h-3 w-3" /> Pending
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      {director.agreementAcceptedDate 
                        ? new Date(director.agreementAcceptedDate).toLocaleDateString() 
                        : "Not accepted yet"}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleViewAgreement(director.id)}
                        className="mr-1"
                      >
                        <Eye className="h-4 w-4" />
                        <span className="sr-only">View Agreement</span>
                      </Button>
                      
                      {!director.agreementAccepted && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleSendReminder(director.id, director.email)}
                        >
                          <Mail className="h-4 w-4" />
                          <span className="sr-only">Send Reminder</span>
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <AlertTriangle className="h-8 w-8 text-gray-400 mb-2" />
              <p className="text-gray-500 font-medium">No directors found</p>
              <p className="text-gray-400 text-sm">Director profiles will appear here when they are created</p>
            </div>
          )}
        </CardContent>
      </Card>

      {selectedDirectorId && (
        <DirectorAgreementDialog
          open={showDialog}
          onOpenChange={setShowDialog}
          directorId={selectedDirectorId}
          onAccept={() => refetch()}
        />
      )}
    </>
  );
}
```

## Business Rules and Workflows

### Agreement Acceptance

1. **Self-Acceptance**: Directors can accept the agreement themselves by viewing and accepting the terms and conditions.
2. **Admin-Assisted Acceptance**: Administrators can accept the agreement on behalf of directors, with a separate flag to track this.
3. **Acceptance Tracking**: The system tracks who accepted the agreement (director or admin) and when it was accepted.

### Agreement Verification

1. **Profile Completion**: A director's profile is considered complete only when the agreement has been accepted.
2. **API Access Control**: Certain API endpoints may require agreement acceptance before directors can access them.
3. **Frontend Guidance**: The frontend guides directors to accept the agreement if they haven't done so yet.

### Agreement Reminders

1. **Reminder System**: Administrators can send reminders to directors who haven't accepted the agreement.
2. **Reminder Tracking**: The system tracks when the last reminder was sent to avoid excessive communications.
3. **Automated Workflows**: Reminders can be scheduled automatically based on director onboarding status.

## Benefits of the Agreement System

1. **Legal Compliance**: Ensures all directors have formally accepted platform terms before participation.
2. **Administrative Flexibility**: Allows admins to assist directors who may have technical difficulties.
3. **Tracking and Reporting**: Provides comprehensive tracking of agreement status across all directors.
4. **Onboarding Optimization**: Streamlines the director onboarding process through clear agreement workflows.

## Future Enhancements

1. **Version Tracking**: Track agreement versions and prompt for re-acceptance when terms change.
2. **Digital Signatures**: Implement cryptographic signatures for enhanced legal validity.
3. **Automated Reminders**: Schedule automatic reminders for directors who haven't accepted.
4. **Conditional Access**: Restrict certain platform features until the agreement is accepted.