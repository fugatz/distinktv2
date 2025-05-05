import { useLocation } from "wouter";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { ROUTES } from "@/lib/constants";
import { Film, Building2, ChevronRight, VideoIcon } from "lucide-react";
import { DistinktWordmark } from "@/components/ui/logo";
import AccountTypeSelector from "@/components/auth/account-type-selector";

export default function Register() {
  const [, navigate] = useLocation();

  const navigateToDirectorRegister = () => {
    navigate(ROUTES.REGISTER_DIRECTOR);
  };

  const navigateToClientRegister = () => {
    navigate(ROUTES.REGISTER_CLIENT);
  };

  return (
    <div className="flex items-center justify-center min-h-[calc(100vh-200px)] py-12 px-4 sm:px-6 lg:px-8 bg-[#f9f7f3]">
      <div className="w-full max-w-4xl">
        <div className="text-center mb-10">
          <div className="flex justify-center mb-4">
            <DistinktWordmark width={200} height={50} />
          </div>
          <h1 className="text-4xl font-bold tracking-tight text-gray-900 mb-3">Join the Community</h1>
          <p className="text-xl text-gray-600">Select the account type that best describes you</p>
        </div>
        
        <div className="mb-12">
          <AccountTypeSelector />
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <Card className="w-full transition-all duration-300 hover:shadow-lg border border-[#6A8D8D]/20 bg-white">
            <CardHeader className="text-center pb-2">
              <Film className="h-16 w-16 mx-auto text-[#6A8D8D] mb-2" />
              <CardTitle className="text-2xl">Director Benefits</CardTitle>
              <CardDescription>
                Connect with clients, showcase your work, get matched to projects
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 px-6">
              <ul className="space-y-3">
                <li className="flex items-start">
                  <ChevronRight className="h-5 w-5 text-[#6A8D8D] flex-shrink-0 mt-0.5 mr-2" />
                  <span>Build a comprehensive profile showcasing your unique style and expertise</span>
                </li>
                <li className="flex items-start">
                  <ChevronRight className="h-5 w-5 text-[#6A8D8D] flex-shrink-0 mt-0.5 mr-2" />
                  <span>Get matched with relevant commercial projects that align with your creative vision</span>
                </li>
                <li className="flex items-start">
                  <ChevronRight className="h-5 w-5 text-[#6A8D8D] flex-shrink-0 mt-0.5 mr-2" />
                  <span>Connect directly with top brands and agencies worldwide</span>
                </li>
                <li className="flex items-start">
                  <ChevronRight className="h-5 w-5 text-[#6A8D8D] flex-shrink-0 mt-0.5 mr-2" />
                  <span><strong>Profiles that are 100% complete are more likely to get on shortlists</strong></span>
                </li>
              </ul>
            </CardContent>
          </Card>

          <Card className="w-full transition-all duration-300 hover:shadow-lg border border-[#6A8D8D]/20 bg-white">
            <CardHeader className="text-center pb-2">
              <Building2 className="h-16 w-16 mx-auto text-[#6A8D8D] mb-2" />
              <CardTitle className="text-2xl">Client Benefits</CardTitle>
              <CardDescription>
                Find the perfect director for your project, manage production easily
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 px-6">
              <ul className="space-y-3">
                <li className="flex items-start">
                  <ChevronRight className="h-5 w-5 text-[#6A8D8D] flex-shrink-0 mt-0.5 mr-2" />
                  <span>Access our curated network of talented commercial directors</span>
                </li>
                <li className="flex items-start">
                  <ChevronRight className="h-5 w-5 text-[#6A8D8D] flex-shrink-0 mt-0.5 mr-2" />
                  <span>Use AI-powered matching to find directors who align with your project needs</span>
                </li>
                <li className="flex items-start">
                  <ChevronRight className="h-5 w-5 text-[#6A8D8D] flex-shrink-0 mt-0.5 mr-2" />
                  <span>Streamline your production process from brief to final delivery</span>
                </li>
                <li className="flex items-start">
                  <ChevronRight className="h-5 w-5 text-[#6A8D8D] flex-shrink-0 mt-0.5 mr-2" />
                  <span>Receive personalized support throughout your project</span>
                </li>
              </ul>
            </CardContent>
          </Card>
        </div>

        <div className="mt-8 text-center">
          <p className="text-sm text-gray-600">
            Already have an account?{" "}
            <Link href={ROUTES.LOGIN} className="text-primary hover:underline font-medium">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
