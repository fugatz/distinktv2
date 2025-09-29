import PageContainer from "@/components/layout/page-container";
import { Button } from "@/components/ui/button";
import { useLocation } from "wouter";
import { ROUTES } from "@/lib/constants";
import { CheckCircle, Zap, Users, FileText, Brain, Star, Globe } from "lucide-react";
import { Helmet } from 'react-helmet';

export default function Services() {
  const [, navigate] = useLocation();
  
  return (
    <>
      <Helmet>
        <title>Hire Director for Brand Campaign | Advertising Production Services | Distinkt.co</title>
        <meta name="description" content="Hire director for brand campaign and access professional advertising production services. Best production company for commercials with video content production agency expertise and campaign creative talent marketplace." />
        <meta name="keywords" content="hire director for brand campaign, advertising production services, best production company for commercials, video content production agency, brand storytelling services, campaign creative talent marketplace" />
        
        {/* Open Graph tags */}
        <meta property="og:title" content="Hire Director for Brand Campaign | Advertising Production Services" />
        <meta property="og:description" content="Professional advertising production services to hire director for brand campaigns. Access the best production company expertise for commercials." />
        <meta property="og:type" content="website" />
      </Helmet>
      <PageContainer>
      {/* Hero Section */}
      <div className="max-w-7xl mx-auto py-16">
        <div className="flex flex-col md:flex-row items-center">
          <div className="md:w-2/3 lg:pr-16">
            <div className="space-y-8">
              <div>
                <h1 className="text-5xl font-extrabold text-gray-900 mb-4">
                  Hire Director for <span className="text-gray-900">Brand Campaign</span> <br /> 
                  <span className="text-[#6A8D8D]">Advertising Production Services</span>
                </h1>
                <p className="text-lg text-gray-600 max-w-2xl mt-6">
                  The best production company for commercials and advertising production services. We help brands hire director for brand campaign needs through our video content production agency expertise. Connect with top commercial talent through our campaign creative talent marketplace designed for brand storytelling services.
                </p>
              </div>
              
              <div className="flex flex-wrap gap-4 pt-4">
                <Button 
                  size="lg" 
                  onClick={() => {
                    setTimeout(() => {
                      navigate(ROUTES.REGISTER);
                    }, 200);
                  }}
                  className="bg-[#6A8D8D] hover:bg-[#5a7a7a] text-white px-8"
                >
                  Get started
                </Button>
                <Button 
                  variant="outline" 
                  size="lg"
                  onClick={() => {
                    setTimeout(() => {
                      navigate(ROUTES.HOW_IT_WORKS);
                    }, 200);
                  }}
                  className="border-gray-300 text-gray-700"
                >
                  Learn more
                </Button>
              </div>
            </div>
          </div>
          <div className="md:w-1/3 hidden md:block">
            {/* Placeholder for a hero image if needed */}
          </div>
        </div>
      </div>
      {/* Introduction Section */}
      <div className="max-w-7xl mx-auto py-12">
        <h2 className="text-sm text-[#6A8D8D] font-semibold tracking-wide uppercase mb-2">FEATURED</h2>
        <h3 className="text-3xl font-bold mb-6">The Best Production Company for Commercials</h3>
        <div className="text-gray-600 space-y-4">
          <p>
            When you need to hire director for brand campaign, our advertising production services eliminate traditional discovery headaches. We solve the frustration of being presented with unavailable talent or creators outside your budget range. Our video content production agency approach connects you only with interested professionals who match your project requirements.
          </p>
          <p>
            As the best production company for commercials, we provide brand storytelling services that go beyond basic matching. Submit your brief and instantly access our campaign creative talent marketplace where talent meets your specific requirements—budget, timeline, location, and creative style. Our platform filters out unsuitable matches, delivering only available, interested creative professionals ready for your advertising production services needs.
          </p>
        </div>
      </div>
      {/* Services Grid */}
      <div className="max-w-7xl mx-auto py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Service 1 */}
          <div className="flex flex-col">
            <div className="w-14 h-14 bg-[#6A8D8D] rounded-md flex items-center justify-center mb-5">
              <Brain className="h-7 w-7 text-white" />
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-3">AI-Powered Matching</h3>
            <p className="text-gray-600">
              Our intelligent algorithms match your project requirements with talent capabilities for optimal results.
            </p>
          </div>

          {/* Service 2 */}
          <div className="flex flex-col">
            <div className="w-14 h-14 bg-[#6A8D8D] rounded-md flex items-center justify-center mb-5">
              <Users className="h-7 w-7 text-white" />
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-3">Global Talent Pool</h3>
            <p className="text-gray-600">
              Access a curated network of creative professionals from around the world, spanning various styles, experiences, and expertise levels.
            </p>
          </div>

          {/* Service 3 */}
          <div className="flex flex-col">
            <div className="w-14 h-14 bg-[#6A8D8D] rounded-md flex items-center justify-center mb-5">
              <FileText className="h-7 w-7 text-white" />
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-3">Brief Management</h3>
            <p className="text-gray-600">
              Submit your project brief in any format, and our platform intelligently processes it to extract key requirements.
            </p>
          </div>

          {/* Service 4 */}
          <div className="flex flex-col">
            <div className="w-14 h-14 bg-[#6A8D8D] rounded-md flex items-center justify-center mb-5">
              <Star className="h-7 w-7 text-white" />
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-3">Customized Treatments</h3>
            <p className="text-gray-600">
              Receive tailored creative treatments from your shortlisted talent to evaluate their unique vision for your project.
            </p>
          </div>
        </div>
      </div>
      {/* Process Section */}
      <div className="max-w-7xl mx-auto py-12 border-t border-gray-100">
        <h2 className="text-sm text-[#6A8D8D] font-semibold tracking-wide uppercase mb-2">HOW IT WORKS</h2>
        <h3 className="text-3xl font-bold mb-10">Simple, Effective Process</h3>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          <div className="flex flex-col">
            <div className="rounded-full h-12 w-12 flex items-center justify-center bg-[#6A8D8D] text-white text-xl font-bold mb-5">1</div>
            <h4 className="text-xl font-bold text-gray-900 mb-3">Submit Your Brief</h4>
            <p className="text-gray-600">
              Share your project requirements, including creative direction, budget, timeline, and any specific preferences.
            </p>
          </div>
          
          <div className="flex flex-col">
            <div className="rounded-full h-12 w-12 flex items-center justify-center bg-[#6A8D8D] text-white text-xl font-bold mb-5">2</div>
            <h4 className="text-xl font-bold text-gray-900 mb-3">AI Matching</h4>
            <p className="text-gray-600">
              Our algorithm analyzes your requirements and identifies the most suitable talent from our curated network.
            </p>
          </div>

          <div className="flex flex-col">
            <div className="rounded-full h-12 w-12 flex items-center justify-center bg-[#6A8D8D] text-white text-xl font-bold mb-5">3</div>
            <h4 className="text-xl font-bold text-gray-900 mb-3">Expert Curation</h4>
            <p className="text-gray-600">
              Our industry experts review the AI matches and curate a refined shortlist based on project nuances and talent availability.
            </p>
          </div>
          
          <div className="flex flex-col">
            <div className="rounded-full h-12 w-12 flex items-center justify-center bg-[#6A8D8D] text-white text-xl font-bold mb-5">4</div>
            <h4 className="text-xl font-bold text-gray-900 mb-3">Get Connected</h4>
            <p className="text-gray-600">
              Review our expertly curated shortlist, select your favorites, and connect directly with the perfect talent for your project.
            </p>
          </div>
        </div>
      </div>
      {/* CTA Section */}
      <div className="max-w-7xl mx-auto py-16">
        <div className="bg-primary rounded-lg py-12 px-8 md:px-16 flex flex-col md:flex-row items-center justify-between">
          <div className="md:w-2/3 text-white mb-8 md:mb-0">
            <h2 className="text-3xl font-bold mb-4">Ready to Transform Your Creative Process?</h2>
            <p className="text-lg opacity-90">Join Distinkt.co today and connect with extraordinary talent worldwide.</p>
          </div>
          <div className="md:w-1/3 flex justify-center md:justify-end">
            <Button 
              size="lg"
              onClick={() => {
                setTimeout(() => {
                  navigate(ROUTES.REGISTER);
                  window.scrollTo(0, 0);
                }, 200);
              }}
              className="bg-white text-primary hover:bg-gray-100 px-8"
            >
              Get Started
            </Button>
          </div>
        </div>
      </div>
    </PageContainer>
    </>
  );
}