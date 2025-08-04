import { Button } from "@/components/ui/button";
import { useLocation } from "wouter";
import { ROUTES } from "@/lib/constants";
import { ArrowDown, Play, Users, Target, Zap, Award } from "lucide-react";
import { useEffect, useState } from "react";
import { trackEvent } from "@/lib/analytics";
import { useAuth } from "@/hooks/useAuth";

export default function Home() {
  const [, navigate] = useLocation();
  const [showDirectors, setShowDirectors] = useState(false);
  const [showPhotographers, setShowPhotographers] = useState(false);
  const [showEditors, setShowEditors] = useState(false);
  const { user, isLoading } = useAuth();

  // Redirect authenticated users to their dashboard
  useEffect(() => {
    console.log('🔍 Home page auth check:', { user, isLoading, role: user?.role });
    
    if (!isLoading && user) {
      const role = user.role;
      console.log('✅ Redirecting user with role:', role);
      
      // Redirect to appropriate dashboard based on user role
      switch (role) {
        case 'director':
          console.log('📍 Navigating to director dashboard:', ROUTES.DIRECTOR_DASHBOARD);
          navigate(ROUTES.DIRECTOR_DASHBOARD);
          return;
        case 'photographer':
          console.log('📍 Navigating to photographer dashboard:', ROUTES.PHOTOGRAPHER_DASHBOARD);
          navigate(ROUTES.PHOTOGRAPHER_DASHBOARD);
          return;
        case 'editor':
          console.log('📍 Navigating to editor dashboard:', ROUTES.EDITOR_DASHBOARD);
          navigate(ROUTES.EDITOR_DASHBOARD);
          return;
        case 'creator':
          console.log('📍 Navigating to creator dashboard:', ROUTES.CREATOR_DASHBOARD);
          navigate(ROUTES.CREATOR_DASHBOARD);
          return;
        case 'client':
          console.log('📍 Navigating to client dashboard:', ROUTES.CLIENT_DASHBOARD);
          navigate(ROUTES.CLIENT_DASHBOARD);
          return;
        case 'admin':
          console.log('📍 Navigating to admin dashboard:', ROUTES.ADMIN);
          navigate(ROUTES.ADMIN);
          return;
        default:
          console.log('⚠️ Unknown role, staying on home page:', role);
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
    <div className="min-h-screen bg-[#6a8d8d]">
      {/* Hero Section */}
      <div className="relative">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8 lg:py-32 pt-[118px] pb-[118px]">
          <div className="mx-auto max-w-4xl text-left">
            <h1 className="font-bold tracking-tight text-black text-3xl sm:text-4xl md:text-5xl lg:text-6xl xl:text-7xl 2xl:text-8xl leading-tight">
              CONNECTING<br />
              BRANDS TO:<br />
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
              AI-Powered Creative Talent Matching
            </h2>
            <p className="text-xl text-white leading-relaxed">
              The fastest, smartest way to hire exceptional creative talent. Distinkt.co uses advanced AI to match brands with the right directors, photographers, editors, and creators—based on your goals, aesthetic, and real creative nuance. Whether you're launching a global campaign or a rapid-turn social spot, we deliver the perfect partner to bring your vision to life.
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
    </div>
  );
}