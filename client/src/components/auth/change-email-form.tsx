import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useAuth } from "@/lib/auth";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@/components/ui/alert";
import { Mail, Eye, EyeOff, AlertCircle, CheckCircle2, Clock } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";

const changeEmailSchema = z.object({
  newEmail: z.string().email("Please enter a valid email address"),
  currentPassword: z.string().min(1, "Password is required for verification"),
});

type ChangeEmailFormData = z.infer<typeof changeEmailSchema>;

interface PendingEmailChangeRequest {
  id: number;
  status: "pending" | "confirmed" | "cancelled" | "expired";
  newEmail: string;
  createdAt: string;
  expiresAt: string;
}

export function ChangeEmailForm() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [showPassword, setShowPassword] = useState(false);

  const { data: pendingRequest, refetch: refetchPendingRequest } = useQuery<PendingEmailChangeRequest | null>({
    queryKey: ["/api/account/email-change/status"],
    enabled: !!user,
  });

  const form = useForm<ChangeEmailFormData>({
    resolver: zodResolver(changeEmailSchema),
    defaultValues: {
      newEmail: "",
      currentPassword: "",
    },
  });

  const initiateEmailChangeMutation = useMutation({
    mutationFn: async (data: ChangeEmailFormData) => {
      return await apiRequest("POST", "/api/account/email-change/initiate", data);
    },
    onSuccess: () => {
      toast({
        title: "Verification emails sent",
        description: "Please check your old and new email addresses to complete the change.",
      });
      form.reset();
      refetchPendingRequest();
    },
    onError: (error: any) => {
      toast({
        title: "Failed to initiate email change",
        description: error.message || "Please try again later.",
        variant: "destructive",
      });
    },
  });

  const cancelEmailChangeMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest("POST", "/api/account/email-change/rollback", {});
    },
    onSuccess: () => {
      toast({
        title: "Email change cancelled",
        description: "Your email change request has been cancelled.",
      });
      refetchPendingRequest();
    },
    onError: (error: any) => {
      toast({
        title: "Failed to cancel",
        description: error.message || "Please try again later.",
        variant: "destructive",
      });
    },
  });

  const onSubmit = async (data: ChangeEmailFormData) => {
    if (data.newEmail.toLowerCase() === user?.email?.toLowerCase()) {
      toast({
        title: "Same email address",
        description: "Your new email must be different from your current email.",
        variant: "destructive",
      });
      return;
    }
    
    await initiateEmailChangeMutation.mutateAsync(data);
  };

  const hasPendingRequest = pendingRequest?.status === "pending";

  return (
    <Card className="w-full max-w-md" data-testid="card-change-email">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Mail className="h-5 w-5" />
          Change Email Address
        </CardTitle>
        <CardDescription>
          Update the email address associated with your account
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {hasPendingRequest && (
          <Alert data-testid="alert-pending-email-change">
            <Clock className="h-4 w-4" />
            <AlertTitle>Email Change Pending</AlertTitle>
            <AlertDescription className="space-y-2">
              <p>
                You have a pending email change to{" "}
                <span className="font-semibold">{pendingRequest.newEmail}</span>.
              </p>
              <p className="text-sm text-muted-foreground">
                Please check both your current and new email addresses for verification links.
                The request will expire in 24 hours.
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => cancelEmailChangeMutation.mutate()}
                disabled={cancelEmailChangeMutation.isPending}
                className="mt-2"
                data-testid="button-cancel-email-change"
              >
                {cancelEmailChangeMutation.isPending ? "Cancelling..." : "Cancel Request"}
              </Button>
            </AlertDescription>
          </Alert>
        )}

        <div className="space-y-2">
          <label className="text-sm font-medium">Current Email</label>
          <Input
            value={user?.email || ""}
            disabled
            className="bg-muted"
            data-testid="input-current-email"
          />
        </div>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="newEmail"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>New Email Address</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      type="email"
                      placeholder="Enter new email address"
                      disabled={initiateEmailChangeMutation.isPending || hasPendingRequest}
                      data-testid="input-new-email"
                    />
                  </FormControl>
                  <FormDescription>
                    You'll receive verification emails at both addresses
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="currentPassword"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Confirm Password</FormLabel>
                  <FormControl>
                    <div className="relative">
                      <Input
                        {...field}
                        type={showPassword ? "text" : "password"}
                        placeholder="Enter your password"
                        disabled={initiateEmailChangeMutation.isPending || hasPendingRequest}
                        data-testid="input-password"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                        onClick={() => setShowPassword(!showPassword)}
                        disabled={initiateEmailChangeMutation.isPending || hasPendingRequest}
                        data-testid="button-toggle-password"
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </Button>
                    </div>
                  </FormControl>
                  <FormDescription>
                    For security, please confirm your current password
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <Button
              type="submit"
              className="w-full"
              disabled={initiateEmailChangeMutation.isPending || hasPendingRequest}
              data-testid="button-submit-email-change"
            >
              {initiateEmailChangeMutation.isPending
                ? "Sending verification emails..."
                : "Change Email Address"}
            </Button>
          </form>
        </Form>

        <Alert variant="default" className="mt-4">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription className="text-sm">
            <strong>Important:</strong> Check both email addresses. Your current email will receive a security alert, and your new email will receive a verification link to complete the change.
          </AlertDescription>
        </Alert>
      </CardContent>
    </Card>
  );
}
