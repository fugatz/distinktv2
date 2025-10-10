import { useEffect, useState } from "react";
import { useLocation as useRouterLocation } from "wouter";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { CheckCircle2, XCircle, Loader2, Mail } from "lucide-react";

export default function EmailChangeConfirm() {
  const [, navigate] = useRouterLocation();
  const [token, setToken] = useState<string | null>(null);
  const [autoConfirmed, setAutoConfirmed] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tokenParam = params.get("token");
    setToken(tokenParam);
  }, []);

  const confirmMutation = useMutation({
    mutationFn: async (token: string) => {
      return await apiRequest("POST", "/api/account/email-change/confirm", { token });
    },
    onSuccess: () => {
      setAutoConfirmed(true);
      setTimeout(() => {
        navigate("/login");
      }, 3000);
    },
  });

  useEffect(() => {
    if (token && !autoConfirmed && !confirmMutation.isPending && !confirmMutation.isSuccess && !confirmMutation.isError) {
      confirmMutation.mutate(token);
    }
  }, [token]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900 p-4">
      <Card className="w-full max-w-md" data-testid="card-email-confirm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Mail className="h-5 w-5" />
            Email Verification
          </CardTitle>
          <CardDescription>
            Confirming your new email address
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {confirmMutation.isPending && (
            <Alert>
              <Loader2 className="h-4 w-4 animate-spin" />
              <AlertDescription>
                Verifying your new email address...
              </AlertDescription>
            </Alert>
          )}

          {confirmMutation.isSuccess && (
            <Alert className="border-green-200 bg-green-50 dark:bg-green-900/20">
              <CheckCircle2 className="h-4 w-4 text-green-600 dark:text-green-400" />
              <AlertDescription className="text-green-800 dark:text-green-200">
                <strong>Email address updated successfully!</strong>
                <p className="mt-2">
                  Your email has been changed. Please log in with your new email address.
                </p>
                <p className="mt-2 text-sm">
                  Redirecting to login page in 3 seconds...
                </p>
              </AlertDescription>
            </Alert>
          )}

          {confirmMutation.isError && (
            <Alert variant="destructive">
              <XCircle className="h-4 w-4" />
              <AlertDescription>
                <strong>Verification failed</strong>
                <p className="mt-2">
                  {(confirmMutation.error as Error)?.message || "The verification link is invalid or has expired."}
                </p>
              </AlertDescription>
            </Alert>
          )}

          {!token && !confirmMutation.isPending && (
            <Alert variant="destructive">
              <XCircle className="h-4 w-4" />
              <AlertDescription>
                <strong>Invalid verification link</strong>
                <p className="mt-2">
                  No verification token found. Please check your email for the correct link.
                </p>
              </AlertDescription>
            </Alert>
          )}

          <div className="flex gap-2">
            {confirmMutation.isSuccess && (
              <Button
                onClick={() => navigate("/login")}
                className="w-full"
                data-testid="button-go-to-login"
              >
                Go to Login
              </Button>
            )}
            
            {(confirmMutation.isError || !token) && (
              <Button
                onClick={() => navigate("/")}
                variant="outline"
                className="w-full"
                data-testid="button-back-home"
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
