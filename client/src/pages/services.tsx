import PageContainer from "@/components/layout/page-container";
import { Button } from "@/components/ui/button";
import { useLocation } from "wouter";
import { ROUTES } from "@/lib/constants";
import { CheckCircle, Zap, Users, FileText, Brain, Star, Globe } from "lucide-react";

export default function Services() {
  const [, navigate] = useLocation();
  
  return (
    <PageContainer>
      {/* Hero Section */}
      <div className="bg-white rounded-lg shadow-sm overflow-hidden">
        <div className="px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
          <div className="text-center">
            <h1 className="text-4xl font-extrabold text-gray-900 sm:text-5xl sm:tracking-tight lg:text-6xl">
              Our Services
            </h1>
            <p className="max-w-3xl mx-auto mt-2 text-xl text-gray-500">
              Connecting visionary brands with extraordinary directors worldwide
            </p>
          </div>
        </div>
      </div>

      {/* Introduction Section */}
      <div className="mt-6 bg-white rounded-lg shadow-sm overflow-hidden">
        <div className="px-4 py-6 sm:px-6 lg:px-8">
          <div className="prose prose-lg max-w-none">
            <p>
              Distinkt.co bridges the talent gap in commercial production, connecting visionary brands with extraordinary directors worldwide. We don't just provide access—we curate excellence. Our unique approach combines sophisticated AI matching with expert human curation, as our team personally evaluates hundreds of directors, assessing their unique style, technical prowess, and creative approach.
            </p>
            <p>
              Our streamlined process eliminates the traditional headaches of director discovery for both sides of the equation. For clients, we solve the frustration of being presented with talent who are unavailable, outside your budget range, or uninterested in your project type. For directors, we end the endless cycle of unsuitable project inquiries.
              Submit your brief, and our platform instantly identifies directors who meet your specific requirements—budget, timeline, location, style, and experience level—while filtering out those who aren't a viable match. Review our expertly curated shortlist containing only available, interested directors within your budget parameters, select your favorites, and receive custom treatments tailored to your project vision.
            </p>
            <p>
              Transform your creative production journey with Distinkt.co.
            </p>
          </div>
        </div>
      </div>

      {/* Services Grid */}
      <div className="mt-10">
        <div className="text-center mb-6">
          <h2 className="text-base text-primary font-semibold tracking-wide uppercase">What We Offer</h2>
          <p className="mt-1 text-3xl font-extrabold text-gray-900 sm:text-4xl">Comprehensive Services</p>
          <p className="mt-1 max-w-2xl mx-auto text-xl text-gray-500">
            End-to-end solutions for your commercial production needs
          </p>
        </div>

        <div className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {/* Service 1 */}
          <div className="bg-white shadow-sm rounded-lg overflow-hidden hover:shadow-md transition-shadow duration-300">
            <div className="p-5">
              <div className="w-12 h-12 rounded-md flex items-center justify-center bg-primary bg-opacity-10 mb-4">
                <Brain className="h-6 w-6 text-primary" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">AI-Powered Matching</h3>
              <p className="text-gray-600">
                Our proprietary algorithm analyzes your project requirements and matches them with the perfect director from our curated network, saving you time and ensuring optimal creative alignment.
              </p>
            </div>
          </div>

          {/* Service 2 */}
          <div className="bg-white shadow-sm rounded-lg overflow-hidden hover:shadow-md transition-shadow duration-300">
            <div className="p-6">
              <div className="w-12 h-12 rounded-md flex items-center justify-center bg-primary bg-opacity-10 mb-4">
                <Users className="h-6 w-6 text-primary" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">Expert Curation</h3>
              <p className="text-gray-600">
                Our team of industry veterans personally evaluates each director, ensuring only the highest quality talent is available on our platform. We assess style, technical ability, and past work.
              </p>
            </div>
          </div>

          {/* Service 3 */}
          <div className="bg-white shadow-sm rounded-lg overflow-hidden hover:shadow-md transition-shadow duration-300">
            <div className="p-6">
              <div className="w-12 h-12 rounded-md flex items-center justify-center bg-primary bg-opacity-10 mb-4">
                <FileText className="h-6 w-6 text-primary" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">Brief Management</h3>
              <p className="text-gray-600">
                Submit your project brief in any format, and our platform intelligently processes it to extract key requirements. We accommodate email conversations, structured documents, and more.
              </p>
            </div>
          </div>

          {/* Service 4 */}
          <div className="bg-white shadow-sm rounded-lg overflow-hidden hover:shadow-md transition-shadow duration-300">
            <div className="p-6">
              <div className="w-12 h-12 rounded-md flex items-center justify-center bg-primary bg-opacity-10 mb-4">
                <Star className="h-6 w-6 text-primary" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">Customized Treatments</h3>
              <p className="text-gray-600">
                Receive tailored creative treatments from your shortlisted directors, allowing you to evaluate their unique vision for your project before making a final selection.
              </p>
            </div>
          </div>

          {/* Service 5 */}
          <div className="bg-white shadow-sm rounded-lg overflow-hidden hover:shadow-md transition-shadow duration-300">
            <div className="p-6">
              <div className="w-12 h-12 rounded-md flex items-center justify-center bg-primary bg-opacity-10 mb-4">
                <Globe className="h-6 w-6 text-primary" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">Global Network</h3>
              <p className="text-gray-600">
                Access directors from around the world, with filters for location, languages, and cultural expertise to ensure your project has the right perspective and local knowledge.
              </p>
            </div>
          </div>

          {/* Service 6 */}
          <div className="bg-white shadow-sm rounded-lg overflow-hidden hover:shadow-md transition-shadow duration-300">
            <div className="p-6">
              <div className="w-12 h-12 rounded-md flex items-center justify-center bg-primary bg-opacity-10 mb-4">
                <Zap className="h-6 w-6 text-primary" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">Streamlined Production</h3>
              <p className="text-gray-600">
                From initial concept to final delivery, our platform helps manage the entire production process with tools for communication, file sharing, and milestone tracking.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Process Section */}
      <div className="mt-12 bg-white rounded-lg shadow-sm overflow-hidden">
        <div className="px-4 py-8 sm:px-6 lg:px-8">
          <div className="text-center mb-6">
            <h2 className="text-base text-primary font-semibold tracking-wide uppercase">How It Works</h2>
            <p className="mt-1 text-3xl font-extrabold text-gray-900 sm:text-4xl">Simple, Effective Process</p>
          </div>

          <div className="relative">
            {/* Timeline line */}
            <div className="hidden md:block absolute left-1/2 transform -translate-x-1/2 h-full w-0.5 bg-gray-200"></div>

            {/* Step 1 */}
            <div className="relative md:flex items-center mb-8">
              <div className="md:w-1/2 md:pr-8 text-right md:text-right">
                <h3 className="text-xl font-bold text-gray-900">Submit Your Brief</h3>
                <p className="mt-1 text-gray-600">
                  Share your project requirements, including creative direction, budget, timeline, and any specific preferences.
                </p>
              </div>
              <div className="hidden md:flex absolute left-1/2 transform -translate-x-1/2 items-center justify-center">
                <div className="rounded-full h-12 w-12 flex items-center justify-center bg-primary text-white text-xl font-bold">1</div>
              </div>
              <div className="md:w-1/2 md:pl-8"></div>
            </div>

            {/* Step 2 */}
            <div className="relative md:flex items-center mb-8">
              <div className="md:w-1/2 md:pr-8"></div>
              <div className="hidden md:flex absolute left-1/2 transform -translate-x-1/2 items-center justify-center">
                <div className="rounded-full h-12 w-12 flex items-center justify-center bg-primary text-white text-xl font-bold">2</div>
              </div>
              <div className="md:w-1/2 md:pl-8 text-left md:text-left">
                <h3 className="text-xl font-bold text-gray-900">AI Matching</h3>
                <p className="mt-1 text-gray-600">
                  Our algorithm analyzes your requirements and identifies the most suitable directors from our curated network.
                </p>
              </div>
            </div>

            {/* Step 3 */}
            <div className="relative md:flex items-center mb-8">
              <div className="md:w-1/2 md:pr-8 text-right md:text-right">
                <h3 className="text-xl font-bold text-gray-900">Expert Curation</h3>
                <p className="mt-1 text-gray-600">
                  Our team reviews the algorithmic matches and refines the selection based on industry expertise and creative judgment.
                </p>
              </div>
              <div className="hidden md:flex absolute left-1/2 transform -translate-x-1/2 items-center justify-center">
                <div className="rounded-full h-12 w-12 flex items-center justify-center bg-primary text-white text-xl font-bold">3</div>
              </div>
              <div className="md:w-1/2 md:pl-8"></div>
            </div>

            {/* Step 4 */}
            <div className="relative md:flex items-center mb-8">
              <div className="md:w-1/2 md:pr-8"></div>
              <div className="hidden md:flex absolute left-1/2 transform -translate-x-1/2 items-center justify-center">
                <div className="rounded-full h-12 w-12 flex items-center justify-center bg-primary text-white text-xl font-bold">4</div>
              </div>
              <div className="md:w-1/2 md:pl-8 text-left md:text-left">
                <h3 className="text-xl font-bold text-gray-900">Review Shortlist</h3>
                <p className="mt-1 text-gray-600">
                  Receive a curated shortlist of directors tailored to your project's needs, review their portfolios, and select your favorites.
                </p>
              </div>
            </div>

            {/* Step 5 */}
            <div className="relative md:flex items-center">
              <div className="md:w-1/2 md:pr-8 text-right md:text-right">
                <h3 className="text-xl font-bold text-gray-900">Connect & Create</h3>
                <p className="mt-1 text-gray-600">
                  Engage with selected directors, review their custom treatments, and collaborate to bring your vision to life.
                </p>
              </div>
              <div className="hidden md:flex absolute left-1/2 transform -translate-x-1/2 items-center justify-center">
                <div className="rounded-full h-12 w-12 flex items-center justify-center bg-primary text-white text-xl font-bold">5</div>
              </div>
              <div className="md:w-1/2 md:pl-8"></div>
            </div>
          </div>
        </div>
      </div>

      {/* CTA Section */}
      <div className="mt-10 bg-primary text-white rounded-lg shadow-sm overflow-hidden">
        <div className="px-4 py-8 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl font-extrabold">Ready to Transform Your Creative Process?</h2>
          <p className="mt-3 text-xl">Join Distinkt.co today and connect with extraordinary directors worldwide.</p>
          <div className="mt-6 flex justify-center">
            <Button 
              variant="secondary" 
              size="lg"
              onClick={() => navigate(ROUTES.REGISTER)}
              className="mr-4"
            >
              Sign Up
            </Button>
            <Button 
              variant="outline" 
              size="lg"
              onClick={() => navigate(ROUTES.HOW_IT_WORKS)}
              className="bg-transparent border-white text-white hover:bg-white hover:text-primary"
            >
              Learn More
            </Button>
          </div>
        </div>
      </div>
    </PageContainer>
  );
}