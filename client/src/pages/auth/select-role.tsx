import { useState } from "react";
import { useLocation, useRoute } from "wouter";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { apiRequest } from "@/lib/queryClient";
import { toast } from "@/hooks/use-toast";

export default function SelectRolePage() {
  const [, setLocation] = useLocation();
  const [role, setRole] = useState<"director" | "client" | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!role) {
      toast({
        title: "Please select a role",
        description: "You need to select whether you are a director or a client",
        variant: "destructive",
      });
      return;
    }
    
    setIsSubmitting(true);
    
    try {
      const response = await apiRequest("POST", "/api/auth/provider/set-role", { role });
      const data = await response.json();
      
      if (data.success) {
        toast({
          title: "Role selected successfully",
          description: `You are now registered as a ${role}`,
        });
        setLocation(data.redirectTo || "/");
      } else {
        throw new Error(data.message || "Failed to set role");
      }
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to set role",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-indigo-50 to-white flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-1">
          <CardTitle className="text-2xl font-bold text-center">Welcome to Distinkt.co</CardTitle>
          <CardDescription className="text-center">
            Please select your role to continue
          </CardDescription>
        </CardHeader>
        <form onSubmit={handleSubmit}>
          <CardContent className="space-y-4">
            <RadioGroup value={role || ""} onValueChange={(value) => setRole(value as "director" | "client")}>
              <div className="flex items-start space-x-3 space-y-0 rounded-md border p-4 hover:bg-muted/50 cursor-pointer">
                <RadioGroupItem value="director" id="role-director" className="mt-1" />
                <div className="flex-1">
                  <Label htmlFor="role-director" className="text-base font-medium">Director</Label>
                  <p className="text-sm text-muted-foreground">
                    I'm a director looking to showcase my work and connect with potential clients
                  </p>
                </div>
              </div>
              <div className="flex items-start space-x-3 space-y-0 rounded-md border p-4 hover:bg-muted/50 cursor-pointer">
                <RadioGroupItem value="client" id="role-client" className="mt-1" />
                <div className="flex-1">
                  <Label htmlFor="role-client" className="text-base font-medium">Client</Label>
                  <p className="text-sm text-muted-foreground">
                    I'm a client looking to find the perfect director for my project
                  </p>
                </div>
              </div>
            </RadioGroup>
          </CardContent>
          <CardFooter>
            <Button type="submit" className="w-full" disabled={!role || isSubmitting}>
              {isSubmitting ? "Processing..." : "Continue"}
            </Button>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}