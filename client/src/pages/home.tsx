import { Button } from "@/components/ui/button";
import { useLocation } from "wouter";
import { ROUTES } from "@/lib/constants";
import { ArrowDown, Play, Users, Target, Zap, Award } from "lucide-react";
import { useEffect, useState } from "react";
import { trackEvent } from "@/lib/analytics";
import { useAuth } from "@/hooks/useAuth";
import { Helmet } from 'react-helmet';
import heroImage from '@assets/homepage_hero_image_1761077962316.gif';

export default function Home() {
  const [, navigate] = useLocation();
  const [showDirectors, setShowDirectors] = useState(false);
  const [showPhotographers, setShowPhotographers] = useState(false);
  const [showEditors, setShowEditors] = useState(false);
  const { user, isLoading } = useAuth();

  // Redirect authenticated users to their dashboard
  useEffect(() => {
    if (!isLoading && user) {
      const role = user.role;
      
      // Redirect to appropriate dashboard based on user role
      switch (role) {
        case 'director':
          navigate(ROUTES.DIRECTOR_DASHBOARD);
          return;
        case 'photographer':
          navigate(ROUTES.PHOTOGRAPHER_DASHBOARD);
          return;
        case 'editor':
          navigate(ROUTES.EDITOR_DASHBOARD);
          return;
        case 'creator':
          navigate(ROUTES.CREATOR_DASHBOARD);
          return;
        case 'client':
          navigate(ROUTES.CLIENT_DASHBOARD);
          return;
        case 'admin':
          navigate(ROUTES.ADMIN);
          return;
        default:
          // Keep on home page for unknown roles
          break;
      }
    }
  }, [user, isLoading, navigate]);

  useEffect(() => {
    // Start animations after page load
    const timer1 = setTimeout(() => setShowDirectors(true), 800);
    const timer2 = setTimeout(() => setShowPhotographers(true), 1200);
    const timer3 = setTimeout(() => setShowEditors(true), 1600);

    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
      clearTimeout(timer3);
    };
  }, []);

  return (
    <>
      <Helmet>
        <title>The Fastest Way to Hire Proven Creative Talent for Brands and Agencies | Distinkt.co</title>
        <meta name="description" content="The fastest way to hire proven creative talent for brands and agencies. Connect with top commercial directors, photographers, video editors, and content creators through AI-powered matching and expert curation." />
        <meta name="keywords" content="hire creative talent, creative talent marketplace, hire commercial directors, hire photographers, hire video editors, hire content creators, brand creative services, agency creative talent, AI talent matching" />
        
        {/* Open Graph tags */}
        <meta property="og:title" content="The Fastest Way to Hire Proven Creative Talent for Brands and Agencies" />
        <meta property="og:description" content="Connect with top commercial directors, photographers, video editors, and content creators through AI-powered matching and expert curation. Trusted by leading brands and agencies." />
        <meta property="og:type" content="website" />
      </Helmet>
      <div className="min-h-screen bg-[#6a8d8d]">
      {/* Hero Section */}
      <div className="relative">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8 lg:py-32 pt-[118px] pb-[118px]">
          <div className="mx-auto max-w-4xl text-left">
            <h1 className="font-bold tracking-tight text-black text-3xl sm:text-4xl md:text-5xl lg:text-6xl xl:text-7xl 2xl:text-8xl leading-tight">
              CREATIVE TALENT<br />
              MARKETPLACE FOR:<br />
              <span 
                className={`inline-block transition-all duration-700 ${
                  showDirectors ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
                }`}
              >DIRECTORS,</span><br />
              <span 
                className={`inline-block transition-all duration-700 ${
                  showPhotographers ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
                }`}
              >
                PHOTOGRAPHERS,
              </span><br />
              <span 
                className={`inline-block transition-all duration-700 ${
                  showEditors ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
                }`}
              >EDITORS, CREATORS</span>
            </h1>
            
            {/* Scroll indicator */}
            <div className="mt-20 flex justify-center">
              <div className="w-12 h-12 border-2 border-black rounded-full flex items-center justify-center animate-bounce">
                <ArrowDown className="w-6 h-6 text-black" />
              </div>
            </div>
          </div>
        </div>
      </div>
      {/* About Section */}
      <div id="about" className="py-24 bg-black pt-[50px] pb-[50px]">
        <div className="mx-auto max-w-7xl px-6 lg:px-8">
          <div className="mx-auto max-w-4xl">
            <h2 className="text-4xl font-bold text-[#6a8d8d] mb-8">
              The Fastest Way to Hire Proven Creative Talent for Brands and Agencies
            </h2>
            <p className="text-xl text-white leading-relaxed">
              The leading creative talent marketplace to hire commercial directors online, advertising photographers, video editors, and content creators. Our AI-powered platform matches brands with the perfect creative talent based on your campaign goals, visual style, and budget. Whether you need a commercial director for advertising or want to hire video editors for commercial projects, we connect you with vetted professionals ready to bring your vision to life.
            </p>
          </div>
        </div>
      </div>
      {/* How It Works Section */}
      <div id="how-it-works" className="py-24 bg-[#6a8d8d] pt-[50px] pb-[50px]">
        <div className="mx-auto max-w-7xl px-6 lg:px-8">
          <div className="mx-auto max-w-4xl">
            <h2 className="text-4xl font-bold text-black mb-16 text-center">
              HOW IT WORKS
            </h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
              <div className="text-center">
                <div className="w-16 h-16 bg-black rounded-full flex items-center justify-center mx-auto mb-6">
                  <Target className="w-8 h-8 text-[#6a8d8d]" />
                </div>
                <h3 className="text-xl font-bold text-black mb-4">1. SUBMIT YOUR BRIEF</h3>
                <p className="text-black min-h-[80px] flex items-center justify-center">
                  Upload your creative brief and let our AI analyze your project requirements, 
                  style preferences, and budget parameters.
                </p>
              </div>
              
              <div className="text-center">
                <div className="w-16 h-16 bg-black rounded-full flex items-center justify-center mx-auto mb-6">
                  <Zap className="w-8 h-8 text-[#6a8d8d]" />
                </div>
                <h3 className="text-xl font-bold text-black mb-4">2. AI<br/>MATCHING</h3>
                <p className="text-black min-h-[80px] flex items-center justify-center">
                  Our advanced algorithm matches your project with creatives whose 
                  portfolios and expertise align perfectly with your vision.
                </p>
              </div>
              
              <div className="text-center">
                <div className="w-16 h-16 bg-black rounded-full flex items-center justify-center mx-auto mb-6">
                  <Award className="w-8 h-8 text-[#6a8d8d]" />
                </div>
                <h3 className="text-xl font-bold text-black mb-4">3. EXPERT CURATION</h3>
                <p className="text-black min-h-[80px] flex items-center justify-center">
                  Our Producers' decades of experience powers intelligent curation that goes 
                  beyond algorithms to deliver talent recommendations you can trust.
                </p>
              </div>
              
              <div className="text-center">
                <div className="w-16 h-16 bg-black rounded-full flex items-center justify-center mx-auto mb-6">
                  <Users className="w-8 h-8 text-[#6a8d8d]" />
                </div>
                <h3 className="text-xl font-bold text-black mb-4">4. CONNECT & CREATE</h3>
                <p className="text-black min-h-[80px] flex items-center justify-center">
                  Review curated matches, connect with your chosen creatives, 
                  and bring your vision to life with the perfect team.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
      {/* CTA Section */}
      <div className="py-24 bg-black pt-[50px] pb-[50px]">
        <div className="mx-auto max-w-7xl px-6 lg:px-8">
          <div className="mx-auto max-w-4xl text-center">
            <h2 className="text-5xl font-bold text-[#6a8d8d] mb-8">
              READY TO START?
            </h2>
            <p className="text-xl text-white mb-12">
              Join brands and creatives who trust Distinkt.co for their most important projects.
            </p>
            <Button
              onClick={() => {
                // Track CTA click event
                trackEvent('cta_click', 'conversion', 'home_get_started');
                setTimeout(() => {
                  navigate(ROUTES.REGISTER);
                  window.scrollTo(0, 0);
                }, 200);
              }}
              className="bg-[#6a8d8d] text-black hover:bg-[#FFA500] px-12 py-4 text-xl font-bold"
            >
              GET STARTED TODAY
            </Button>
          </div>
        </div>
      </div>
      
      {/* Footer with Hero Image */}
      <div className="bg-white py-16">
        <div className="mx-auto max-w-7xl px-6 lg:px-8">
          <div className="flex justify-center">
            <img 
              src={heroImage} 
              alt="Creative talent" 
              className="max-w-2xl w-full h-auto"
            />
          </div>
        </div>
      </div>
    </div>
    </>
  );
}