import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Redirect } from "wouter";
import { Loader2 } from "lucide-react";

export default function AuthPage() {
  const { user, isLoading } = useAuth();
  
  // Redirect to home if already logged in
  if (user) {
    return <Redirect to="/" />;
  }

  const handleLogin = () => {
    window.location.href = "/api/login";
  };

  return (
    <div className="flex min-h-screen">
      {/* Left column with form */}
      <div className="w-full lg:w-1/2 p-12 flex flex-col justify-center">
        <div className="max-w-md mx-auto space-y-8">
          <div className="text-center">
            <h1 className="text-3xl font-bold">Welcome to Distinkt.co</h1>
            <p className="text-muted-foreground mt-2">
              The premier platform for connecting commercial directors with clients
            </p>
          </div>

          <div className="space-y-4">
            <Button
              className="w-full py-6 text-lg"
              size="lg"
              onClick={handleLogin}
              disabled={isLoading}
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Please wait
                </>
              ) : (
                "Sign in with Replit"
              )}
            </Button>
          </div>
        </div>
      </div>

      {/* Right column with hero section */}
      <div className="hidden lg:block w-1/2 bg-gray-100">
        <div className="h-full flex flex-col items-center justify-center p-12 bg-gradient-to-br from-primary/10 to-primary/30">
          <div className="max-w-lg text-center">
            <h2 className="text-4xl font-bold mb-6">Find Your Perfect Director Match</h2>
            <p className="text-lg mb-6">
              Our AI-powered platform connects you with top commercial directors based on your specific project needs.
            </p>
            <div className="grid grid-cols-2 gap-6 mt-12">
              <div className="p-6 bg-white rounded-lg shadow-md">
                <h3 className="font-bold text-xl mb-2">For Clients</h3>
                <p>Discover directors perfectly matched to your creative vision and budget</p>
              </div>
              <div className="p-6 bg-white rounded-lg shadow-md">
                <h3 className="font-bold text-xl mb-2">For Directors</h3>
                <p>Get connected to projects that align with your creative strengths</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}