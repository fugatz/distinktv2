import React from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/components/auth-provider";
import { useLocation, Link } from "wouter";
import { DistinktWordmark } from "@/components/ui/logo";
import { Loader2, ArrowRight } from "lucide-react";

export default function ReplitAuthLanding() {
  const { user, isLoading, login, logout } = useAuth();
  const [, navigate] = useLocation();

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-b from-background to-muted/30 p-6">
      <div className="max-w-md w-full">
        <div className="flex flex-col justify-center">
          <DistinktWordmark className="h-10 mb-8 mx-auto" />
          
          <Card className="w-full">
            <CardHeader className="text-center">
              <CardTitle className="text-2xl">Welcome to Distinkt.co</CardTitle>
              <CardDescription>
                Connect with top commercial directors through our AI-powered platform
              </CardDescription>
            </CardHeader>
            
            <CardContent className="space-y-4">
              {isLoading ? (
                <div className="flex justify-center py-4">
                  <Loader2 className="h-6 w-6 animate-spin text-primary" />
                </div>
              ) : user ? (
                <div className="space-y-4">
                  <div className="bg-primary/10 p-4 rounded-lg text-center">
                    <p className="font-medium">Logged in as:</p>
                    <p className="text-lg">{user.email || user.name}</p>
                  </div>
                  
                  <div className="space-y-2">
                    <Button 
                      variant="default" 
                      className="w-full" 
                      onClick={() => navigate("/replit-protected")}
                    >
                      View Protected Page
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </Button>
                    
                    <Button 
                      variant="outline" 
                      className="w-full" 
                      onClick={() => logout()}
                    >
                      Sign Out
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <p className="text-center text-muted-foreground">
                    Sign in with Replit to access the Distinkt.co platform
                  </p>
                  
                  <Button 
                    className="w-full" 
                    size="lg"
                    onClick={login}
                  >
                    Sign in with Replit
                  </Button>
                </div>
              )}
            </CardContent>
            
            <CardFooter className="flex flex-col space-y-4">
              <div className="text-sm text-muted-foreground text-center">
                By signing in, you agree to our{" "}
                <Link href="/terms" className="underline underline-offset-4 hover:text-primary">
                  Terms of Service
                </Link>{" "}
                and{" "}
                <Link href="/privacy" className="underline underline-offset-4 hover:text-primary">
                  Privacy Policy
                </Link>
              </div>
            </CardFooter>
          </Card>
        </div>
      </div>
    </div>
  );
}