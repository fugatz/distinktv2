import { useState } from "react";
import { useLocation } from "wouter";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { DistinktWordmark } from "@/components/ui/logo";
import { ROUTES } from "@/lib/constants";
import { Loader2, User, Users } from "lucide-react";

export default function SelectRole() {
  const [isLoading, setIsLoading] = useState(false);
  const [selectedRole, setSelectedRole] = useState<"client" | "director" | null>(null);
  const [, navigate] = useLocation();

  const handleRoleSelection = async (role: "client" | "director") => {
    try {
      setIsLoading(true);
      setSelectedRole(role);
      
      // Send the selected role to the server
      const response = await fetch("/api/auth/provider/set-role", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ role }),
      });
      
      if (!response.ok) {
        throw new Error("Failed to set role");
      }
      
      // Redirect to the appropriate registration page
      if (role === "client") {
        navigate(ROUTES.REGISTER_CLIENT);
      } else {
        navigate(ROUTES.REGISTER_DIRECTOR);
      }
    } catch (error) {
      console.error("Error setting role:", error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-[calc(100vh-200px)] py-12 px-4 sm:px-6 lg:px-8 bg-gray-50">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-3">
          <div className="flex justify-center mb-2">
            <DistinktWordmark width={180} height={45} />
          </div>
          <CardTitle className="text-2xl font-bold text-center">Choose Your Role</CardTitle>
          <CardDescription className="text-center">
            Select how you'd like to use Distinkt.co
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Button
              variant={selectedRole === "client" ? "default" : "outline"}
              onClick={() => handleRoleSelection("client")}
              className="h-auto py-6 flex flex-col items-center justify-center gap-2"
              disabled={isLoading}
            >
              <Users className="h-10 w-10 mb-2" />
              <span className="text-lg font-semibold">I'm a Client</span>
              <span className="text-xs text-center">Looking to hire directors for projects</span>
            </Button>
            
            <Button
              variant={selectedRole === "director" ? "default" : "outline"}
              onClick={() => handleRoleSelection("director")}
              className="h-auto py-6 flex flex-col items-center justify-center gap-2"
              disabled={isLoading}
            >
              <User className="h-10 w-10 mb-2" />
              <span className="text-lg font-semibold">I'm a Director</span>
              <span className="text-xs text-center">Looking to showcase work and get hired</span>
            </Button>
          </div>
        </CardContent>
        <CardFooter className="flex justify-center">
          {isLoading && (
            <div className="flex items-center gap-2">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Processing...</span>
            </div>
          )}
        </CardFooter>
      </Card>
    </div>
  );
}