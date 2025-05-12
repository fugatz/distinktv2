import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Check, X, Mail, Eye, AlertTriangle, Loader2, Info } from "lucide-react";
import { DirectorAgreementDialog } from "../director/director-agreement-dialog";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface DirectorWithAgreementStatus {
  id: number;
  name: string;
  email: string;
  agreementAccepted: boolean;
  agreementAcceptedDate: string | null;
  agreementAcceptedByAdmin: boolean;
  userId: number;
}

export function DirectorAgreementStatus() {
  const { toast } = useToast();
  const [selectedDirectorId, setSelectedDirectorId] = useState<number | null>(null);
  const [showDialog, setShowDialog] = useState(false);
  
  const { data: directors, isLoading, refetch } = useQuery({
    queryKey: ['/api/admin/directors/agreement-status'],
    queryFn: async () => {
      // apiRequest already returns the parsed JSON response, so we don't need to call .json() again
      return await apiRequest("GET", "/api/admin/directors/agreement-status") as DirectorWithAgreementStatus[];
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