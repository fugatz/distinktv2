import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { ChevronRight, Play, Users, Zap, Shield } from "lucide-react";
import { ROUTES } from "@/lib/constants";
import directorImage from "../assets/director-image.png";
import directorCollage from "../assets/director-collage.png";
import AccountTypeSelector from "@/components/auth/account-type-selector";

export default function Home() {
  const [, navigate] = useLocation();

  return (
    <div className="bg-gray-50">
      {/* Hero Section */}
      <div className="relative overflow-hidden">
        <div className="max-w-7xl mx-auto">
          <div className="relative z-10 pb-8 bg-gray-50 sm:pb-16 md:pb-20 lg:max-w-2xl lg:w-full lg:pb-28 xl:pb-32">
            <main className="mt-10 mx-auto max-w-7xl px-4 sm:mt-12 sm:px-6 md:mt-16 lg:mt-20 lg:px-8 xl:mt-28">
              <div className="sm:text-center lg:text-left">
                <h1 className="text-4xl tracking-tight font-extrabold text-gray-900 sm:text-5xl md:text-6xl">
                  <span className="block xl:inline">Find the perfect</span>{" "}
                  <span className="block text-[#6A8D8D] xl:inline">director for your project</span>
                </h1>
                <p className="mt-3 text-base text-gray-500 sm:mt-5 sm:text-lg sm:max-w-xl sm:mx-auto md:mt-5 md:text-xl lg:mx-0">
                  Distinkt.co connects commercial directors with clients through
                  AI-powered matching based on your project requirements and director capabilities.
                </p>
                <div className="mt-5 sm:mt-8 sm:flex sm:justify-center lg:justify-start">
                  <div className="rounded-md shadow">
                    <Button
                      onClick={() => navigate(ROUTES.REGISTER)}
                      className="w-full px-8 py-3 md:py-4 md:text-lg md:px-10"
                    >
                      Get started
                    </Button>
                  </div>
                  <div className="mt-3 sm:mt-0 sm:ml-3">
                    <Button
                      variant="outline"
                      onClick={() => navigate(ROUTES.HOW_IT_WORKS)}
                      className="w-full px-8 py-3 md:py-4 md:text-lg md:px-10"
                    >
                      Learn more
                      <ChevronRight className="ml-2 h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            </main>
          </div>
        </div>
        <div className="lg:absolute lg:inset-y-0 lg:right-0 lg:w-1/2">
          <picture>
            <img
              className="h-56 w-full object-cover sm:h-72 md:h-96 lg:w-full lg:h-full"
              src={directorImage}
              alt="Film directors working on set"
              loading="eager"
              decoding="async"
              sizes="(max-width: 1024px) 100vw, 50vw"
            />
          </picture>
        </div>
      </div>

      {/* Features Section */}
      <div className="py-12 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="lg:text-center">
            <h2 className="text-base text-[#6A8D8D] font-semibold tracking-wide uppercase">
              Features
            </h2>
            <p className="mt-2 text-3xl leading-8 font-extrabold tracking-tight text-gray-900 sm:text-4xl">
              A better way to find directors
            </p>
            <p className="mt-4 max-w-2xl text-xl text-gray-500 lg:mx-auto">
              Our platform streamlines the process of connecting talented directors
              with the perfect projects.
            </p>
          </div>

          <div className="mt-10">
            <div className="space-y-10 md:space-y-0 md:grid md:grid-cols-3 md:gap-x-8 md:gap-y-10">
              <div className="flex flex-col items-center md:items-start">
                <div className="flex items-center justify-center h-12 w-12 rounded-md bg-[#6A8D8D] text-white">
                  <Zap className="h-6 w-6" />
                </div>
                <div className="mt-5 md:ml-4 md:mt-0 lg:ml-0 lg:mt-5 text-center md:text-left">
                  <h3 className="text-lg font-medium text-gray-900">AI-Powered Matching</h3>
                  <p className="mt-2 text-base text-gray-500">
                    Our intelligent algorithms match your project requirements with
                    director capabilities for optimal results.
                  </p>
                </div>
              </div>

              <div className="flex flex-col items-center md:items-start">
                <div className="flex items-center justify-center h-12 w-12 rounded-md bg-[#6A8D8D] text-white">
                  <Users className="h-6 w-6" />
                </div>
                <div className="mt-5 md:ml-4 md:mt-0 lg:ml-0 lg:mt-5 text-center md:text-left">
                  <h3 className="text-lg font-medium text-gray-900">Global Talent Pool</h3>
                  <p className="mt-2 text-base text-gray-500">
                    Access a curated network of directors from around the world,
                    spanning various styles and experience levels.
                  </p>
                </div>
              </div>

              <div className="flex flex-col items-center md:items-start">
                <div className="flex items-center justify-center h-12 w-12 rounded-md bg-[#6A8D8D] text-white">
                  <Shield className="h-6 w-6" />
                </div>
                <div className="mt-5 md:ml-4 md:mt-0 lg:ml-0 lg:mt-5 text-center md:text-left">
                  <h3 className="text-lg font-medium text-gray-900">Verified Professionals</h3>
                  <p className="mt-2 text-base text-gray-500">
                    All directors are carefully vetted and verified to ensure
                    quality and professionalism.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* How It Works Section */}
      <div className="py-20 relative overflow-hidden" style={{ minHeight: '700px' }}>
        {/* Optimized background image */}
        <div className="absolute inset-0">
          <img
            src={directorCollage}
            alt=""
            className="w-full h-full object-cover"
            loading="lazy"
            decoding="async"
          />
          <div className="absolute inset-0 bg-black bg-opacity-60"></div>
        </div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="lg:text-center">
            <h2 className="text-base text-[#6A8D8D] font-semibold tracking-wide uppercase text-white">
              Process
            </h2>
            <p className="mt-2 text-3xl leading-8 font-extrabold tracking-tight text-white sm:text-4xl">
              How Distinkt.co Works
            </p>
            <p className="mt-4 max-w-2xl text-xl text-gray-200 lg:mx-auto">
              Our streamlined process makes finding the right director simple and efficient.
            </p>
          </div>

          <div className="mt-10">
            <div className="space-y-10 md:space-y-0 md:grid md:grid-cols-3 md:gap-x-8 md:gap-y-10">
              <div className="relative bg-black bg-opacity-50 p-6 rounded-lg shadow-lg">
                <div className="flex items-center justify-center h-12 w-12 rounded-full bg-[#6A8D8D] text-white font-bold mb-4">
                  1
                </div>
                <div>
                  <h3 className="text-lg font-medium text-white">Submit Your Brief</h3>
                  <p className="mt-2 text-base text-gray-200">
                    Create a detailed project brief with your requirements, budget,
                    and timeline.
                  </p>
                </div>
              </div>

              <div className="relative bg-black bg-opacity-50 p-6 rounded-lg shadow-lg">
                <div className="flex items-center justify-center h-12 w-12 rounded-full bg-[#6A8D8D] text-white font-bold mb-4">
                  2
                </div>
                <div>
                  <h3 className="text-lg font-medium text-white">Get Matched</h3>
                  <p className="mt-2 text-base text-gray-200">
                    Our AI analyzes your brief and matches you with the most
                    suitable directors.
                  </p>
                </div>
              </div>

              <div className="relative bg-black bg-opacity-50 p-6 rounded-lg shadow-lg">
                <div className="flex items-center justify-center h-12 w-12 rounded-full bg-[#6A8D8D] text-white font-bold mb-4">
                  3
                </div>
                <div>
                  <h3 className="text-lg font-medium text-white">Select & Collaborate</h3>
                  <p className="mt-2 text-base text-gray-200">
                    Review shortlisted directors, connect with your favorites,
                    and choose the perfect match.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* CTA Section */}
      <div className="bg-[#f9f7f3]">
        <div className="max-w-7xl mx-auto py-12 px-4 sm:px-6 lg:py-16 lg:px-8">
          <div className="text-center mb-10">
            <h2 className="text-3xl font-extrabold tracking-tight text-gray-900 sm:text-4xl">
              <span className="block">Ready to get started?</span>
              <span className="block text-[#6A8D8D]">Join Distinkt.co today.</span>
            </h2>
            <p className="mt-4 max-w-2xl mx-auto text-lg text-gray-600">
              Select the type of account that best describes you to begin your journey with Distinkt.co
            </p>
          </div>
          
          <AccountTypeSelector className="mt-8" />
          
          <div className="mt-8 text-center">
            <p className="text-sm text-gray-600">
              Already have an account?{" "}
              <Button 
                variant="link" 
                onClick={() => navigate(ROUTES.LOGIN)}
                className="text-[#6A8D8D] hover:text-[#5a7a7a] font-medium p-0"
              >
                Sign in
              </Button>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
