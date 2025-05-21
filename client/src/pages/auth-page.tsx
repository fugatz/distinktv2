import React from "react";
import { useLocation, Redirect } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/components/auth-provider";
import { Loader2 } from "lucide-react";
import { DistinktWordmark } from "@/components/ui/logo";

export default function AuthPage() {
  const [location] = useLocation();
  const { user, isLoading, login } = useAuth();
  
  // Redirect to home if already logged in
  if (user && !isLoading) {
    return <Redirect to="/" />;
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-background to-muted/30">
      <div className="container flex flex-col lg:flex-row items-center justify-center gap-16 py-8">
        <div className="flex flex-col justify-center max-w-md">
          <DistinktWordmark className="h-10 mb-8" />
          <h1 className="text-4xl font-bold tracking-tight mb-4">
            Sign in to Distinkt.co
          </h1>
          <p className="text-muted-foreground mb-8">
            The global platform connecting commercial directors with clients through intelligent project matching and comprehensive digital agreement management.
          </p>

          <Card className="w-full">
            <CardHeader>
              <CardTitle>Welcome</CardTitle>
              <CardDescription>
                Sign in to access your account or create a new one
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {isLoading ? (
                  <div className="flex justify-center py-4">
                    <Loader2 className="h-6 w-6 animate-spin text-primary" />
                  </div>
                ) : (
                  <Button
                    className="w-full"
                    size="lg"
                    onClick={login}
                  >
                    Sign in with Replit
                  </Button>
                )}
              </div>
            </CardContent>
            <CardFooter className="flex flex-col space-y-4">
              <div className="text-sm text-muted-foreground">
                By signing in, you agree to our{" "}
                <a href="/terms" className="underline underline-offset-4 hover:text-primary">
                  Terms of Service
                </a>{" "}
                and{" "}
                <a href="/privacy" className="underline underline-offset-4 hover:text-primary">
                  Privacy Policy
                </a>
              </div>
            </CardFooter>
          </Card>
        </div>

        <div className="hidden lg:block flex-1 max-w-lg">
          <div className="rounded-2xl bg-gradient-to-br from-primary/20 via-primary/10 to-background p-8 shadow-lg">
            <h2 className="text-2xl font-bold mb-4">Connect with top commercial directors globally</h2>
            <ul className="space-y-3 mb-6">
              <li className="flex items-center">
                <div className="rounded-full bg-primary/10 p-1 mr-3">
                  <svg className="h-5 w-5 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <span>AI-powered project matching</span>
              </li>
              <li className="flex items-center">
                <div className="rounded-full bg-primary/10 p-1 mr-3">
                  <svg className="h-5 w-5 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <span>Digital agreement management</span>
              </li>
              <li className="flex items-center">
                <div className="rounded-full bg-primary/10 p-1 mr-3">
                  <svg className="h-5 w-5 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <span>Team collaboration features</span>
              </li>
              <li className="flex items-center">
                <div className="rounded-full bg-primary/10 p-1 mr-3">
                  <svg className="h-5 w-5 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <span>Secure messaging and project sharing</span>
              </li>
            </ul>
            <div className="text-sm text-muted-foreground">
              Join thousands of filmmakers and brands on the platform dedicated to commercial production talent
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}