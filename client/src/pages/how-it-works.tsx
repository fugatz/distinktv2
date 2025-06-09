import { Button } from "@/components/ui/button";
import { useLocation } from "wouter";
import { ROUTES } from "@/lib/constants";
import { 
  CheckCircle, Sparkles, Users, FileText, Search, Star, Award, Building2,
  Video, Zap, Brain
} from "lucide-react";
import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Helmet } from 'react-helmet';

export default function HowItWorks() {
  const [, navigate] = useLocation();
  const [activeTab, setActiveTab] = useState<string>("client");
  
  return (
    <>
      <Helmet>
        <title>How It Works | Distinkt.co</title>
      </Helmet>
      
      <div className="min-h-screen bg-[#6a8d8d]">
        {/* Hero Section */}
        <div className="mx-auto max-w-7xl px-6 py-16 sm:py-24 lg:px-8">
          <div className="text-center mb-16">
            <h1 className="text-4xl md:text-5xl font-bold mb-8 text-black">
              HOW DISTINKT.CO WORKS
            </h1>
            <p className="text-xl text-black max-w-3xl mx-auto leading-relaxed">
              Our AI-powered platform streamlines the process of connecting brands with exceptional creative talent, 
              making it faster and more precise than ever before.
            </p>
          </div>

          {/* Process Steps */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mb-16">
            <div className="text-center">
              <div className="w-16 h-16 bg-black rounded-full flex items-center justify-center mx-auto mb-6">
                <FileText className="w-8 h-8 text-[#6a8d8d]" />
              </div>
              <h3 className="text-xl font-bold text-black mb-4">1. SUBMIT YOUR BRIEF</h3>
              <p className="text-black leading-relaxed">
                Upload your creative brief and let our AI analyze your project requirements, style preferences, and budget parameters.
              </p>
            </div>
            
            <div className="text-center">
              <div className="w-16 h-16 bg-black rounded-full flex items-center justify-center mx-auto mb-6">
                <Brain className="w-8 h-8 text-[#6a8d8d]" />
              </div>
              <h3 className="text-xl font-bold text-black mb-4">2. AI MATCHING</h3>
              <p className="text-black leading-relaxed">
                Our advanced algorithm matches your project with creatives whose portfolios and expertise align perfectly with your vision.
              </p>
            </div>

            <div className="text-center">
              <div className="w-16 h-16 bg-black rounded-full flex items-center justify-center mx-auto mb-6">
                <Award className="w-8 h-8 text-[#6a8d8d]" />
              </div>
              <h3 className="text-xl font-bold text-black mb-4">3. EXPERT CURATION</h3>
              <p className="text-black leading-relaxed">
                Our Producers' decades of experience powers intelligent curation that goes beyond algorithms to deliver talent recommendations you can trust.
              </p>
            </div>
            
            <div className="text-center">
              <div className="w-16 h-16 bg-black rounded-full flex items-center justify-center mx-auto mb-6">
                <Star className="w-8 h-8 text-[#6a8d8d]" />
              </div>
              <h3 className="text-xl font-bold text-black mb-4">4. CONNECT & CREATE</h3>
              <p className="text-black leading-relaxed">
                Review curated matches, connect with your chosen creatives, and bring your vision to life with the perfect team.
              </p>
            </div>
          </div>

          {/* Tabs Section */}
          <div className="max-w-4xl mx-auto">
            <Tabs defaultValue="client" onValueChange={setActiveTab} className="w-full">
              <div className="flex justify-center mb-8">
                <TabsList className="grid grid-cols-2 bg-black p-1 gap-1 w-full max-w-2xl">
                <TabsTrigger 
                  value="client" 
                  className="text-white data-[state=active]:bg-[#6a8d8d] data-[state=active]:text-black"
                >
                  <Building2 className="w-5 h-5 mr-2" />
                  For Clients
                </TabsTrigger>
                <TabsTrigger 
                  value="director" 
                  className="text-white data-[state=active]:bg-[#6a8d8d] data-[state=active]:text-black"
                >
                  <Video className="w-5 h-5 mr-2" />
                  For Creative Partners
                </TabsTrigger>
              </TabsList>
              </div>

              <TabsContent value="client" className="space-y-8">
                <div className="bg-black p-8 rounded-lg">
                  <h3 className="text-2xl font-bold text-[#6a8d8d] mb-6">Client Journey</h3>
                  <div className="space-y-8">
                    <div className="flex items-start gap-4">
                      <CheckCircle className="w-6 h-6 text-[#6a8d8d] mt-1 flex-shrink-0" />
                      <div>
                        <h4 className="font-semibold text-white mb-3">1. Upload Your Creative Brief</h4>
                        <h5 className="text-[#6a8d8d] font-medium mb-2">Share Your Vision with Confidence</h5>
                        <ul className="text-white/80 space-y-1 text-sm">
                          <li>• Submit your project goals, timeline, budget parameters, and creative vision through our streamlined platform</li>
                          <li>• <strong className="text-white">Set your budget upfront</strong> - define your price range and only see talent who will work within it</li>
                          <li>• Include reference materials, style preferences, and specific requirements</li>
                          <li>• Define your ideal outcomes and any must-have criteria</li>
                          <li>• Rest assured knowing your brief is reviewed by industry professionals who understand your needs</li>
                        </ul>
                      </div>
                    </div>
                    
                    <div className="flex items-start gap-4">
                      <CheckCircle className="w-6 h-6 text-[#6a8d8d] mt-1 flex-shrink-0" />
                      <div>
                        <h4 className="font-semibold text-white mb-3">2. AI-Powered Analysis & Expert Curation</h4>
                        <h5 className="text-[#6a8d8d] font-medium mb-2">Where Technology Meets Human Expertise</h5>
                        <ul className="text-white/80 space-y-1 text-sm">
                          <li>• Our advanced AI system instantly analyzes your project requirements against our talent database</li>
                          <li>• <strong className="text-white">Every creative is pre-vetted</strong> - we personally review each portfolio and reel before they join our platform</li>
                          <li>• We verify past work, client testimonials, and professional credentials</li>
                          <li>• <strong className="text-white">Real-time availability matching</strong> ensures we only present talent who can meet your deadlines</li>
                          <li>• <strong className="text-white">Budget-aligned filtering</strong> - we only show creatives who have agreed to work within your price range</li>
                          <li>• Our team adds a human touch, considering nuanced factors AI might miss</li>
                        </ul>
                      </div>
                    </div>
                    
                    <div className="flex items-start gap-4">
                      <CheckCircle className="w-6 h-6 text-[#6a8d8d] mt-1 flex-shrink-0" />
                      <div>
                        <h4 className="font-semibold text-white mb-3">3. Curated Matches Delivered Fast</h4>
                        <h5 className="text-[#6a8d8d] font-medium mb-2">Quality Options, Not Endless Browsing</h5>
                        <ul className="text-white/80 space-y-1 text-sm">
                          <li>• Receive an availability list of 3-7 perfectly matched creatives within days, not weeks</li>
                          <li>• Each match includes availability confirmation aligned with your project timeline</li>
                          <li>• View comprehensive profiles including relevant work samples, rates, and availability</li>
                          <li>• <strong className="text-white">No surprise fee negotiations</strong> - all presented talent have already agreed to your budget parameters</li>
                          <li>• <strong className="text-white">No overwhelming searches</strong> - we present only the most relevant options</li>
                          <li>• Compare candidates side-by-side with clear differentiators</li>
                        </ul>
                      </div>
                    </div>
                    
                    <div className="flex items-start gap-4">
                      <CheckCircle className="w-6 h-6 text-[#6a8d8d] mt-1 flex-shrink-0" />
                      <div>
                        <h4 className="font-semibold text-white mb-3">4. Review & Connect with Confidence</h4>
                        <h5 className="text-[#6a8d8d] font-medium mb-2">Seamless Communication, Guaranteed Quality</h5>
                        <ul className="text-white/80 space-y-1 text-sm">
                          <li>• Initiate direct communication with pre-qualified talent through our secure platform</li>
                          <li>• <strong className="text-white">Skip the awkward budget talks</strong> - pricing is already agreed upon</li>
                          <li>• Schedule interviews or request additional work samples with one click</li>
                          <li>• Access our project management tools to streamline collaboration</li>
                          <li>• Benefit from our quality guarantee - if a match doesn't work out, we'll find alternatives immediately</li>
                          <li>• Enjoy ongoing support from our team throughout your project</li>
                        </ul>
                      </div>
                    </div>

                    <div className="mt-8 pt-6 border-t border-gray-700">
                      <h4 className="font-semibold text-[#6a8d8d] mb-4">Why This Works</h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                        <div className="text-white/80">
                          <strong className="text-white">Speed:</strong> Matches delivered in days, not weeks
                        </div>
                        <div className="text-white/80">
                          <strong className="text-white">Quality:</strong> Every creative personally vetted by our team
                        </div>
                        <div className="text-white/80">
                          <strong className="text-white">Reliability:</strong> Real-time availability ensures no delays
                        </div>
                        <div className="text-white/80">
                          <strong className="text-white">Transparency:</strong> Set your price, see only talent who accept it - no surprises
                        </div>
                        <div className="text-white/80 md:col-span-2">
                          <strong className="text-white">Efficiency:</strong> Curated options mean less time searching, more time creating
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="director" className="space-y-8">
                <div className="bg-black p-8 rounded-lg">
                  <h3 className="text-2xl font-bold text-[#6a8d8d] mb-6">Creative Talent Journey</h3>
                  <div className="space-y-8">
                    <div className="flex items-start gap-4">
                      <CheckCircle className="w-6 h-6 text-[#6a8d8d] mt-1 flex-shrink-0" />
                      <div>
                        <h4 className="font-semibold text-white mb-3">1. Join a Vetted Community</h4>
                        <h5 className="text-[#6a8d8d] font-medium mb-2">Your Work Gets the Respect It Deserves</h5>
                        <ul className="text-white/80 space-y-1 text-sm">
                          <li>• Submit your portfolio once - no repetitive applications for every project</li>
                          <li>• Get verified by industry professionals who understand your craft</li>
                          <li>• Join an exclusive community of serious creatives, not a crowded marketplace</li>
                          <li>• Set your rates and availability upfront - work on your terms</li>
                          <li>• Build a profile that showcases your best work, not just keywords</li>
                          <li>• <strong className="text-white">Zero upfront costs</strong> - it's free to join and create your profile</li>
                        </ul>
                      </div>
                    </div>
                    
                    <div className="flex items-start gap-4">
                      <CheckCircle className="w-6 h-6 text-[#6a8d8d] mt-1 flex-shrink-0" />
                      <div>
                        <h4 className="font-semibold text-white mb-3">2. Receive Quality Matches Only</h4>
                        <h5 className="text-[#6a8d8d] font-medium mb-2">No More Wasting Time on Bad Fits</h5>
                        <ul className="text-white/80 space-y-1 text-sm">
                          <li>• <strong className="text-white">Only see projects within your rate range</strong> - no insulting lowball offers</li>
                          <li>• Get matched with clients whose budgets align with your worth</li>
                          <li>• Receive detailed creative briefs before committing any time</li>
                          <li>• <strong className="text-white">Pre-qualified clients only</strong> - we verify they're serious and funded</li>
                          <li>• Focus on 3-7 quality opportunities instead of 100 time-wasters</li>
                        </ul>
                      </div>
                    </div>
                    
                    <div className="flex items-start gap-4">
                      <CheckCircle className="w-6 h-6 text-[#6a8d8d] mt-1 flex-shrink-0" />
                      <div>
                        <h4 className="font-semibold text-white mb-3">3. Pitch with Purpose, Not Desperation</h4>
                        <h5 className="text-[#6a8d8d] font-medium mb-2">Equal Footing, Real Opportunities</h5>
                        <ul className="text-white/80 space-y-1 text-sm">
                          <li>• <strong className="text-white">Shortlisted means genuinely considered</strong> - when you pitch, you're one of 3-7 pre-selected creatives</li>
                          <li>• No spec work or free "test projects" required</li>
                          <li>• <strong className="text-white">Matched by talent and availability</strong>, not just lowest bid</li>
                          <li>• Clients approach you because your style fits their vision</li>
                          <li>• Direct communication without intermediary confusion</li>
                          <li>• Every creative in the pitch has been vetted and matches the brief</li>
                        </ul>
                      </div>
                    </div>
                    
                    <div className="flex items-start gap-4">
                      <CheckCircle className="w-6 h-6 text-[#6a8d8d] mt-1 flex-shrink-0" />
                      <div>
                        <h4 className="font-semibold text-white mb-3">4. Work with Confidence</h4>
                        <h5 className="text-[#6a8d8d] font-medium mb-2">Professional Projects, Protected Payments</h5>
                        <ul className="text-white/80 space-y-1 text-sm">
                          <li>• Clear project scope and timeline from day one</li>
                          <li>• <strong className="text-white">No surprise budget negotiations</strong> - rates are pre-agreed</li>
                          <li>• <strong className="text-white">It costs you nothing unless you get paid</strong> - we only succeed when you do</li>
                          <li>• Payment terms secured through our platform</li>
                          <li>• Professional clients who value creative work</li>
                          <li>• Build long-term relationships, not one-off gigs</li>
                        </ul>
                      </div>
                    </div>
                    
                    <div className="flex items-start gap-4">
                      <CheckCircle className="w-6 h-6 text-[#6a8d8d] mt-1 flex-shrink-0" />
                      <div>
                        <h4 className="font-semibold text-white mb-3">5. Grow Your Career</h4>
                        <h5 className="text-[#6a8d8d] font-medium mb-2">Beyond Just Another Gig</h5>
                        <ul className="text-white/80 space-y-1 text-sm">
                          <li>• Access to premium clients and interesting projects</li>
                          <li>• Build a reputation within a quality network</li>
                          <li>• Get discovered for your actual talent, not SEO skills</li>
                          <li>• Expand your portfolio with diverse, well-funded projects</li>
                          <li>• Connect with other top-tier creatives in the community</li>
                        </ul>
                      </div>
                    </div>

                    <div className="mt-8 pt-6 border-t border-gray-700">
                      <h4 className="font-semibold text-[#6a8d8d] mb-4">Why Top Creatives Choose Us</h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                        <div className="text-white/80">
                          <strong className="text-white">No Risk:</strong> Zero fees until you book and complete projects
                        </div>
                        <div className="text-white/80">
                          <strong className="text-white">Respect:</strong> Your time and talent are valued appropriately
                        </div>
                        <div className="text-white/80">
                          <strong className="text-white">Efficiency:</strong> Spend time creating, not pitching endlessly
                        </div>
                        <div className="text-white/80">
                          <strong className="text-white">Transparency:</strong> Know the budget before you engage
                        </div>
                        <div className="text-white/80">
                          <strong className="text-white">Quality:</strong> Work with clients who understand creative value
                        </div>
                        <div className="text-white/80">
                          <strong className="text-white">Growth:</strong> Build a sustainable creative business, not just find gigs
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </TabsContent>
            </Tabs>
          </div>

          {/* CTA Section */}
          <div className="text-center mt-16">
            <h2 className="text-3xl font-bold text-black mb-8">Ready to Get Started?</h2>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button 
                onClick={() => {
                  setTimeout(() => {
                    navigate(ROUTES.REGISTER_CLIENT);
                    window.scrollTo(0, 0);
                  }, 200);
                }}
                className="bg-black text-[#6a8d8d] hover:bg-gray-800 px-8 py-3 text-lg"
              >
                I'm a Client
              </Button>
              <Button 
                onClick={() => {
                  setTimeout(() => {
                    navigate(ROUTES.REGISTER_DIRECTOR);
                    window.scrollTo(0, 0);
                  }, 200);
                }}
                variant="outline"
                className="border-black text-black hover:bg-black hover:text-[#6a8d8d] px-8 py-3 text-lg"
              >
                I'm Talent
              </Button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}