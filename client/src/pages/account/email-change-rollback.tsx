import { useEffect, useState } from "react";
import { useLocation as useRouterLocation } from "wouter";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { CheckCircle2, XCircle, Loader2, ShieldAlert } from "lucide-react";

export default function EmailChangeRollback() {
  const [, navigate] = useRouterLocation();
  const [token, setToken] = useState<string | null>(null);
  const [autoCancelled, setAutoCancelled] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tokenParam = params.get("token");
    setToken(tokenParam);
  }, []);

  const rollbackMutation = useMutation({
    mutationFn: async (token: string) => {
      return await apiRequest("POST", "/api/account/email-change/rollback", { token });
    },
    onSuccess: () => {
      setAutoCancelled(true);
    },
  });

  useEffect(() => {
    if (token && !autoCancelled && !rollbackMutation.isPending && !rollbackMutation.isSuccess && !rollbackMutation.isError) {
      rollbackMutation.mutate(token);
    }
  }, [token]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900 p-4">
      <Card className="w-full max-w-md" data-testid="card-email-rollback">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShieldAlert className="h-5 w-5" />
            Cancel Email Change
          </CardTitle>
          <CardDescription>
            Cancelling your email change request
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {rollbackMutation.isPending && (
            <Alert>
              <Loader2 className="h-4 w-4 animate-spin" />
              <AlertDescription>
                Cancelling your email change request...
              </AlertDescription>
            </Alert>
          )}

          {rollbackMutation.isSuccess && (
            <Alert className="border-green-200 bg-green-50 dark:bg-green-900/20">
              <CheckCircle2 className="h-4 w-4 text-green-600 dark:text-green-400" />
              <AlertDescription className="text-green-800 dark:text-green-200">
                <strong>Email change cancelled successfully!</strong>
                <p className="mt-2">
                  Your email change request has been cancelled. Your email address remains unchanged.
                </p>
                <p className="mt-2 text-sm">
                  Your account is secure.
                </p>
              </AlertDescription>
            </Alert>
          )}

          {rollbackMutation.isError && (
            <Alert variant="destructive">
              <XCircle className="h-4 w-4" />
              <AlertDescription>
                <strong>Cancellation failed</strong>
                <p className="mt-2">
                  {(rollbackMutation.error as Error)?.message || "The cancellation link is invalid or has expired."}
                </p>
              </AlertDescription>
            </Alert>
          )}

          {!token && !rollbackMutation.isPending && (
            <Alert variant="destructive">
              <XCircle className="h-4 w-4" />
              <AlertDescription>
                <strong>Invalid cancellation link</strong>
                <p className="mt-2">
                  No cancellation token found. Please check your email for the correct link.
                </p>
              </AlertDescription>
            </Alert>
          )}

          <div className="flex gap-2">
            {rollbackMutation.isSuccess && (
              <Button
                onClick={() => navigate("/")}
                className="w-full"
                data-testid="button-back-home"
              >
                Back to Home
              </Button>
            )}
            
            {(rollbackMutation.isError || !token) && (
              <Button
                onClick={() => navigate("/")}
                variant="outline"
                className="w-full"
                data-testid="button-back-home-error"
              >
                Back to Home
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
