import PageContainer from "@/components/layout/page-container";
import { Button } from "@/components/ui/button";
import { useLocation } from "wouter";
import { ROUTES } from "@/lib/constants";
import { 
  CheckCircle, Sparkles, Users, FileText, Search, Star, Award, Building2,
  Video, Zap, Brain
} from "lucide-react";
import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import contactImage from "@/assets/contact.jpg";
import shortlistImage from "@/assets/shortlist.jpg";

export default function HowItWorks() {
  const [, navigate] = useLocation();
  const [activeTab, setActiveTab] = useState<string>("client");
  
  return (
    <PageContainer>
      {/* Hero Section */}
      <div className="bg-gradient-to-b from-white to-gray-50 rounded-xl shadow-sm overflow-hidden">
        <div className="px-4 py-10 sm:px-8 lg:px-12 lg:py-16">
          <div className="text-center">
            <div className="mb-6">
              <h2 className="text-base text-[#6A8D8D] font-semibold tracking-wide uppercase mb-1">
                Our Approach
              </h2>
              <h1 className="text-4xl font-extrabold text-gray-900 sm:text-5xl sm:tracking-tight lg:text-6xl flex items-center justify-center gap-4">
                Why 
                <img 
                  src="/distinklogo.png" 
                  alt="Distinkt.co" 
                  className="h-14 sm:h-16 lg:h-20 inline-block"
                />
                Works
              </h1>
              <div className="h-1 w-32 bg-[#6A8D8D] mx-auto mt-6"></div>
            </div>
            
            <div className="max-w-5xl mx-auto mt-12 mb-16 relative">
              <div className="absolute -inset-1 bg-gradient-to-r from-[#6A8D8D]/20 to-blue-500/20 rounded-xl blur-lg"></div>
              <img 
                src="/matching-visualization.png" 
                alt="AI matching visualization with camera and storyboard" 
                className="relative rounded-xl shadow-xl w-full max-w-4xl mx-auto border border-gray-200"
              />
            </div>
            
            <div className="max-w-4xl mx-auto mt-12 text-gray-600">
              <p className="text-lg leading-relaxed text-justify">
                In today's production landscape, an unprecedented number of directors are seeking creative opportunities, while commercial demands from brands have reached an all-time high. This convergence stems from technological evolution—digital filmmaking equipment and editing software have democratized the once-exclusive world of directing, dramatically lowering barriers to entry. Simultaneously, the fragmentation of the media ecosystem through platforms like YouTube, TikTok, and streaming services has transformed how brands reach consumers, creating demand for more diverse and specialized content.
              </p>
              <p className="text-lg leading-relaxed text-justify mt-5">
                Yet despite these fundamental shifts, the process for connecting creative talent with commercial projects remains stubbornly outdated—relying on personal networks, traditional agencies, and inefficient discovery methods. This disconnect creates a paradox: abundant talent and opportunity exist in the same industry, yet struggle to find each other.
              </p>
              <p className="text-lg leading-relaxed text-justify mt-5">
                Enter Distinkt.co—founded by award-winning commercial producers with over 40 years of industry experience, our team brings unparalleled expertise to this challenge. We've built a comprehensive platform that handles projects of every scale—from quick social media assets to high-end broadcast commercials and everything in between. By combining advanced AI matching technology with our decades of production wisdom, we've created a revolutionary service that seamlessly connects visionary directors with brands seeking their perfect creative partner, regardless of project scope or budget.
              </p>
            </div>
            
            <div className="max-w-3xl mx-auto mt-14 mb-8 px-5 py-6 bg-[#6A8D8D]/10 rounded-lg">
              <p className="text-xl text-gray-700 font-medium">
                Our AI-powered platform makes it easy to connect the right directors with the right projects.
                <span className="block mt-2">Select your path below to learn more.</span>
              </p>
            </div>
            
            <div className="mt-6">
              <Tabs defaultValue="client" onValueChange={setActiveTab} className="max-w-md mx-auto">
                <TabsList className="grid w-full grid-cols-2 p-1 bg-gray-100 shadow-inner">
                  <TabsTrigger value="client" className="text-base font-medium py-3 data-[state=active]:bg-white data-[state=active]:text-[#6A8D8D] data-[state=active]:shadow-md">
                    <Building2 className="w-5 h-5 mr-2" />
                    I'm a Client
                  </TabsTrigger>
                  <TabsTrigger value="director" className="text-base font-medium py-3 data-[state=active]:bg-white data-[state=active]:text-[#6A8D8D] data-[state=active]:shadow-md">
                    <Video className="w-5 h-5 mr-2" />
                    I'm a Director
                  </TabsTrigger>
                </TabsList>
              </Tabs>
            </div>
          </div>
        </div>
      </div>

      {/* Timeline Process Section - Both Paths */}
      <div className="mt-8 bg-white rounded-xl shadow-sm overflow-hidden">
        <div className="px-4 py-12 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-base text-[#6A8D8D] font-semibold tracking-wide uppercase mb-2">
              {activeTab === "client" ? "For Clients" : "For Directors"}
            </h2>
            <p className="mt-1 text-3xl font-extrabold text-gray-900 sm:text-4xl">
              The {activeTab === "client" ? "Director Match" : "Director"} Journey
            </p>
            <div className="h-1 w-24 bg-[#6A8D8D] mx-auto mt-4"></div>
          </div>

          {activeTab === "client" ? (
            <div className="max-w-5xl mx-auto">
              <div className="space-y-8">
                {/* Step 1 */}
                <div className="relative pl-16 pb-10 border-l-2 border-[#6A8D8D] before:content-[''] before:absolute before:w-6 before:h-6 before:rounded-full before:bg-[#6A8D8D] before:top-1.5 before:left-[-12px] before:shadow-md before:border-2 before:border-white">
                  <div className="absolute left-3 top-0 bg-[#6A8D8D] text-white font-bold h-10 w-10 flex items-center justify-center rounded-full shadow-md">1</div>
                  <h3 className="text-2xl font-bold text-gray-900 mb-2">Submit Your Brief</h3>
                  <p className="text-gray-600 leading-relaxed">
                    Share your creative vision with us. Tell us about your project's creative direction, budget, timeline, and any specific preferences. Our smart brief form captures all the important details to find your perfect director match.
                  </p>
                </div>
                
                {/* Step 2 */}
                <div className="relative pl-16 pb-10 border-l-2 border-[#6A8D8D] before:content-[''] before:absolute before:w-6 before:h-6 before:rounded-full before:bg-[#6A8D8D] before:top-1.5 before:left-[-12px] before:shadow-md before:border-2 before:border-white">
                  <div className="absolute left-3 top-0 bg-[#6A8D8D] text-white font-bold h-10 w-10 flex items-center justify-center rounded-full shadow-md">2</div>
                  <h3 className="text-2xl font-bold text-gray-900 mb-2">AI Matching</h3>
                  <p className="text-gray-600 leading-relaxed">
                    Our intelligent matching system instantly analyzes your project requirements and identifies directors whose skills, style, and experience align with your vision. We look beyond basic credentials to find directors with the perfect creative sensibility for your specific project.
                  </p>
                </div>
                
                {/* Step 3 */}
                <div className="relative pl-16 pb-10 border-l-2 border-[#6A8D8D] before:content-[''] before:absolute before:w-6 before:h-6 before:rounded-full before:bg-[#6A8D8D] before:top-1.5 before:left-[-12px] before:shadow-md before:border-2 before:border-white">
                  <div className="absolute left-3 top-0 bg-[#6A8D8D] text-white font-bold h-10 w-10 flex items-center justify-center rounded-full shadow-md">3</div>
                  <h3 className="text-2xl font-bold text-gray-900 mb-2">Expert Curation</h3>
                  <p className="text-gray-600 leading-relaxed">
                    Our industry professionals review the AI-suggested matches and refine the selections. This human touch ensures that beyond the data points, we're considering nuanced factors that only experienced professionals can evaluate. We'll present you with only the most suitable candidates.
                  </p>
                </div>
                
                {/* Step 4 */}
                <div className="relative pl-16 pb-10 border-l-2 border-[#6A8D8D] before:content-[''] before:absolute before:w-6 before:h-6 before:rounded-full before:bg-[#6A8D8D] before:top-1.5 before:left-[-12px] before:shadow-md before:border-2 before:border-white">
                  <div className="absolute left-3 top-0 bg-[#6A8D8D] text-white font-bold h-10 w-10 flex items-center justify-center rounded-full shadow-md">4</div>
                  <h3 className="text-2xl font-bold text-gray-900 mb-2">Review Selected Directors</h3>
                  <p className="text-gray-600 leading-relaxed mb-6">
                    Explore our curated selection of directors tailored to your project. Browse their portfolios, compare their work styles, and discover which directors truly connect with your creative vision. Our intuitive interface makes it easy to evaluate each director's unique strengths.
                  </p>
                  <div className="flex justify-center mt-4">
                    <img 
                      src={shortlistImage} 
                      alt="Review and shortlist directors" 
                      className="rounded-lg shadow-lg h-auto w-4/5 max-w-xl"
                    />
                  </div>
                </div>
                
                {/* Step 5 */}
                <div className="relative pl-16 pb-10 border-l-2 border-[#6A8D8D] before:content-[''] before:absolute before:w-6 before:h-6 before:rounded-full before:bg-[#6A8D8D] before:top-1.5 before:left-[-12px] before:shadow-md before:border-2 before:border-white">
                  <div className="absolute left-3 top-0 bg-[#6A8D8D] text-white font-bold h-10 w-10 flex items-center justify-center rounded-full shadow-md">5</div>
                  <h3 className="text-2xl font-bold text-gray-900 mb-2">Create Shortlist</h3>
                  <p className="text-gray-600 leading-relaxed">
                    Choose your favorites from our recommended directors to create your shortlist. These selected directors will each prepare a custom treatment for your project. Our platform makes it simple to manage your shortlist and communicate your specific needs to each director.
                  </p>
                </div>
                
                {/* Step 6 */}
                <div className="relative pl-16 pb-10 border-l-2 border-[#6A8D8D] before:content-[''] before:absolute before:w-6 before:h-6 before:rounded-full before:bg-[#6A8D8D] before:top-1.5 before:left-[-12px] before:shadow-md before:border-2 before:border-white">
                  <div className="absolute left-3 top-0 bg-[#6A8D8D] text-white font-bold h-10 w-10 flex items-center justify-center rounded-full shadow-md">6</div>
                  <h3 className="text-2xl font-bold text-gray-900 mb-2">Pick Winning Treatment</h3>
                  <p className="text-gray-600 leading-relaxed">
                    Review the thoughtful treatments submitted by your shortlisted directors. Compare their creative approaches, evaluate how they've interpreted your brief, and select the winning treatment that best captures your vision. We provide tools to help you make this crucial decision with confidence.
                  </p>
                </div>
                
                {/* Step 7 */}
                <div className="relative pl-16 border-l-2 border-[#6A8D8D] before:content-[''] before:absolute before:w-6 before:h-6 before:rounded-full before:bg-[#6A8D8D] before:top-1.5 before:left-[-12px] before:shadow-md before:border-2 before:border-white">
                  <div className="absolute left-3 top-0 bg-[#6A8D8D] text-white font-bold h-10 w-10 flex items-center justify-center rounded-full shadow-md">7</div>
                  <h3 className="text-2xl font-bold text-gray-900 mb-2">Connect & Create</h3>
                  <p className="text-gray-600 leading-relaxed">
                    Begin your creative partnership with your chosen director. Our platform facilitates seamless communication, file sharing, and project tracking to ensure a smooth collaboration from kickoff to final delivery. We're here to support your creative journey every step of the way.
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="max-w-5xl mx-auto">
              <div className="space-y-8">
                {/* Step 1 */}
                <div className="relative pl-16 pb-10 border-l-2 border-[#6A8D8D] before:content-[''] before:absolute before:w-6 before:h-6 before:rounded-full before:bg-[#6A8D8D] before:top-1.5 before:left-[-12px] before:shadow-md before:border-2 before:border-white">
                  <div className="absolute left-3 top-0 bg-[#6A8D8D] text-white font-bold h-10 w-10 flex items-center justify-center rounded-full shadow-md">1</div>
                  <h3 className="text-2xl font-bold text-gray-900 mb-2">Create Your Profile</h3>
                  <p className="text-gray-600 leading-relaxed">
                    Showcase your unique directorial voice. Upload your portfolio, highlight your technical specialties, and share your creative approach. Our intelligent profile builder helps you stand out to clients seeking your specific talents.
                  </p>
                </div>
                
                {/* Step 2 */}
                <div className="relative pl-16 pb-10 border-l-2 border-[#6A8D8D] before:content-[''] before:absolute before:w-6 before:h-6 before:rounded-full before:bg-[#6A8D8D] before:top-1.5 before:left-[-12px] before:shadow-md before:border-2 before:border-white">
                  <div className="absolute left-3 top-0 bg-[#6A8D8D] text-white font-bold h-10 w-10 flex items-center justify-center rounded-full shadow-md">2</div>
                  <h3 className="text-2xl font-bold text-gray-900 mb-2">Be Discovered Through AI Matching</h3>
                  <p className="text-gray-600 leading-relaxed">
                    Our sophisticated matching system analyzes project briefs and connects you with clients whose creative needs align with your directorial strengths. Our technology goes beyond basic tagging to understand the nuance of your work, ensuring relevant opportunities come your way.
                  </p>
                </div>
                
                {/* Step 3 */}
                <div className="relative pl-16 pb-10 border-l-2 border-[#6A8D8D] before:content-[''] before:absolute before:w-6 before:h-6 before:rounded-full before:bg-[#6A8D8D] before:top-1.5 before:left-[-12px] before:shadow-md before:border-2 before:border-white">
                  <div className="absolute left-3 top-0 bg-[#6A8D8D] text-white font-bold h-10 w-10 flex items-center justify-center rounded-full shadow-md">3</div>
                  <h3 className="text-2xl font-bold text-gray-900 mb-2">Selected By Experts</h3>
                  <p className="text-gray-600 leading-relaxed">
                    Industry professionals review AI matches and refine selections based on their expertise. This human curation step ensures your work is properly understood and presented to the right clients for your specific creative sensibilities.
                  </p>
                </div>
                
                {/* Step 4 */}
                <div className="relative pl-16 pb-10 border-l-2 border-[#6A8D8D] before:content-[''] before:absolute before:w-6 before:h-6 before:rounded-full before:bg-[#6A8D8D] before:top-1.5 before:left-[-12px] before:shadow-md before:border-2 before:border-white">
                  <div className="absolute left-3 top-0 bg-[#6A8D8D] text-white font-bold h-10 w-10 flex items-center justify-center rounded-full shadow-md">4</div>
                  <h3 className="text-2xl font-bold text-gray-900 mb-2">Client Review</h3>
                  <p className="text-gray-600 leading-relaxed">
                    When your profile is presented to clients, they'll see a thoughtfully curated representation of your work that highlights why you're an excellent fit for their specific project. Your strengths and relevant experience are showcased to help clients understand your unique directorial approach.
                  </p>
                </div>
                
                {/* Step 5 */}
                <div className="relative pl-16 pb-10 border-l-2 border-[#6A8D8D] before:content-[''] before:absolute before:w-6 before:h-6 before:rounded-full before:bg-[#6A8D8D] before:top-1.5 before:left-[-12px] before:shadow-md before:border-2 before:border-white">
                  <div className="absolute left-3 top-0 bg-[#6A8D8D] text-white font-bold h-10 w-10 flex items-center justify-center rounded-full shadow-md">5</div>
                  <h3 className="text-2xl font-bold text-gray-900 mb-2">Shortlist Invitation</h3>
                  <p className="text-gray-600 leading-relaxed">
                    If a client is interested in your work, you'll receive an invitation to join their shortlist. You'll get access to their comprehensive brief and be invited to prepare a treatment. You can accept or decline based on your interest and availability.
                  </p>
                </div>
                
                {/* Step 6 */}
                <div className="relative pl-16 pb-10 border-l-2 border-[#6A8D8D] before:content-[''] before:absolute before:w-6 before:h-6 before:rounded-full before:bg-[#6A8D8D] before:top-1.5 before:left-[-12px] before:shadow-md before:border-2 before:border-white">
                  <div className="absolute left-3 top-0 bg-[#6A8D8D] text-white font-bold h-10 w-10 flex items-center justify-center rounded-full shadow-md">6</div>
                  <h3 className="text-2xl font-bold text-gray-900 mb-2">Submit Your Treatment</h3>
                  <p className="text-gray-600 leading-relaxed">
                    Share your creative vision for the project through our streamlined treatment submission process. Our platform makes it easy to present your ideas professionally and communicate how you'd bring the client's vision to life in your distinctive style.
                  </p>
                </div>
                
                {/* Step 7 */}
                <div className="relative pl-16 border-l-2 border-[#6A8D8D] before:content-[''] before:absolute before:w-6 before:h-6 before:rounded-full before:bg-[#6A8D8D] before:top-1.5 before:left-[-12px] before:shadow-md before:border-2 before:border-white">
                  <div className="absolute left-3 top-0 bg-[#6A8D8D] text-white font-bold h-10 w-10 flex items-center justify-center rounded-full shadow-md">7</div>
                  <h3 className="text-2xl font-bold text-gray-900 mb-2">Win Projects & Create</h3>
                  <p className="text-gray-600 leading-relaxed">
                    If your treatment is selected, you'll move forward with the client to bring the project to life. Our platform facilitates seamless communication, file sharing, and project tracking, allowing you to focus on what you do best—creating exceptional work.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Detailed Process Section - Client Journey */}
      {activeTab === "client" && (
        <div className="mt-16">
          <div className="text-center mb-16">
            <div className="inline-block bg-[#6A8D8D]/10 px-4 py-1 rounded-full mb-2">
              <h2 className="text-base text-[#6A8D8D] font-semibold tracking-wide uppercase">For Clients</h2>
            </div>
            <p className="mt-2 text-3xl font-extrabold text-gray-900 sm:text-5xl">Detailed Client Journey</p>
            <div className="h-1 w-32 bg-[#6A8D8D] mx-auto mt-6 mb-4"></div>
            <p className="mt-6 max-w-2xl mx-auto text-xl text-gray-600 leading-relaxed">
              How to find and hire the perfect director for your project
            </p>
          </div>

          <div className="space-y-16">
            {/* Step 1 */}
            <div>
              <div className="lg:flex lg:items-center lg:space-x-12">
                <div className="lg:w-1/2">
                  <div className="bg-white shadow rounded-lg overflow-hidden">
                    <div className="px-6 py-8">
                      <div className="flex items-center">
                        <div className="flex items-center justify-center h-12 w-12 rounded-md bg-[#6A8D8D] text-white">
                          <FileText className="h-6 w-6" />
                        </div>
                        <h3 className="ml-3 text-xl font-bold text-gray-900">1. Create a Project Brief</h3>
                      </div>
                      <p className="mt-4 text-lg text-gray-500">
                        Submit a detailed project brief that describes your vision, requirements, 
                        timeline, and budget. The more information you provide, the better our AI 
                        can match you with the right directors.
                      </p>
                      <div className="mt-6">
                        <ul className="space-y-3">
                          <li className="flex items-start">
                            <CheckCircle className="h-5 w-5 text-green-500 mt-0.5 mr-2" />
                            <span className="text-gray-600">Define your project type and scope</span>
                          </li>
                          <li className="flex items-start">
                            <CheckCircle className="h-5 w-5 text-green-500 mt-0.5 mr-2" />
                            <span className="text-gray-600">Set your budget range</span>
                          </li>
                          <li className="flex items-start">
                            <CheckCircle className="h-5 w-5 text-green-500 mt-0.5 mr-2" />
                            <span className="text-gray-600">Specify timeline and delivery requirements</span>
                          </li>
                          <li className="flex items-start">
                            <CheckCircle className="h-5 w-5 text-green-500 mt-0.5 mr-2" />
                            <span className="text-gray-600">Select relevant style and genre tags</span>
                          </li>
                        </ul>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="mt-10 lg:mt-0 lg:w-1/2">
                  <img 
                    src="https://images.unsplash.com/photo-1551288049-bebda4e38f71?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80" 
                    alt="Creating a project brief" 
                    className="rounded-lg shadow-lg object-cover h-80 w-full"
                  />
                </div>
              </div>
            </div>

            {/* Step 2 */}
            <div>
              <div className="lg:flex lg:items-center lg:flex-row-reverse lg:space-x-12 lg:space-x-reverse">
                <div className="lg:w-1/2">
                  <div className="bg-white shadow rounded-lg overflow-hidden">
                    <div className="px-6 py-8">
                      <div className="flex items-center">
                        <div className="flex items-center justify-center h-12 w-12 rounded-md bg-[#6A8D8D] text-white">
                          <Sparkles className="h-6 w-6" />
                        </div>
                        <h3 className="ml-3 text-xl font-bold text-gray-900">2. AI Matching Process</h3>
                      </div>
                      <p className="mt-4 text-lg text-gray-500">
                        Our proprietary AI engine analyzes your brief and matches it against our 
                        database of verified directors. The AI considers style, expertise, experience, 
                        and past performance to find the best matches.
                      </p>
                      <div className="mt-6">
                        <ul className="space-y-3">
                          <li className="flex items-start">
                            <CheckCircle className="h-5 w-5 text-green-500 mt-0.5 mr-2" />
                            <span className="text-gray-600">Brief analyzed using natural language processing</span>
                          </li>
                          <li className="flex items-start">
                            <CheckCircle className="h-5 w-5 text-green-500 mt-0.5 mr-2" />
                            <span className="text-gray-600">Multi-dimensional matching algorithm</span>
                          </li>
                          <li className="flex items-start">
                            <CheckCircle className="h-5 w-5 text-green-500 mt-0.5 mr-2" />
                            <span className="text-gray-600">Administrator review for quality assurance</span>
                          </li>
                          <li className="flex items-start">
                            <CheckCircle className="h-5 w-5 text-green-500 mt-0.5 mr-2" />
                            <span className="text-gray-600">Confidence scores for each match</span>
                          </li>
                        </ul>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="mt-10 lg:mt-0 lg:w-1/2">
                  <img 
                    src="https://images.unsplash.com/photo-1620712943543-bcc4688e7485?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80" 
                    alt="AI Matching Process" 
                    className="rounded-lg shadow-lg object-cover h-80 w-full"
                  />
                </div>
              </div>
            </div>

            {/* Step 3 */}
            <div>
              <div className="lg:flex lg:items-center lg:space-x-12">
                <div className="lg:w-1/2">
                  <div className="bg-white shadow rounded-lg overflow-hidden">
                    <div className="px-6 py-8">
                      <div className="flex items-center">
                        <div className="flex items-center justify-center h-12 w-12 rounded-md bg-[#6A8D8D] text-white">
                          <Users className="h-6 w-6" />
                        </div>
                        <h3 className="ml-3 text-xl font-bold text-gray-900">3. Review & Shortlist</h3>
                      </div>
                      <p className="mt-4 text-lg text-gray-500">
                        Receive a curated shortlist of directors matched to your project. 
                        Browse their portfolios, reels, and previous work to find the perfect fit.
                      </p>
                      <div className="mt-6">
                        <ul className="space-y-3">
                          <li className="flex items-start">
                            <CheckCircle className="h-5 w-5 text-green-500 mt-0.5 mr-2" />
                            <span className="text-gray-600">View detailed director profiles</span>
                          </li>
                          <li className="flex items-start">
                            <CheckCircle className="h-5 w-5 text-green-500 mt-0.5 mr-2" />
                            <span className="text-gray-600">Watch demo reels and past projects</span>
                          </li>
                          <li className="flex items-start">
                            <CheckCircle className="h-5 w-5 text-green-500 mt-0.5 mr-2" />
                            <span className="text-gray-600">Compare match scores and expertise</span>
                          </li>
                          <li className="flex items-start">
                            <CheckCircle className="h-5 w-5 text-green-500 mt-0.5 mr-2" />
                            <span className="text-gray-600">Create your final shortlist</span>
                          </li>
                        </ul>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="mt-10 lg:mt-0 lg:w-1/2">
                  <img 
                    src="https://images.unsplash.com/photo-1531538606174-0f90ff5dce83?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80" 
                    alt="Review and shortlist directors" 
                    className="rounded-lg shadow-lg object-cover h-80 w-full"
                  />
                </div>
              </div>
            </div>

            {/* Step 4 */}
            <div>
              <div className="lg:flex lg:items-center lg:flex-row-reverse lg:space-x-12 lg:space-x-reverse">
                <div className="lg:w-1/2">
                  <div className="bg-white shadow rounded-lg overflow-hidden">
                    <div className="px-6 py-8">
                      <div className="flex items-center">
                        <div className="flex items-center justify-center h-12 w-12 rounded-md bg-[#6A8D8D] text-white">
                          <Star className="h-6 w-6" />
                        </div>
                        <h3 className="ml-3 text-xl font-bold text-gray-900">4. Select & Connect</h3>
                      </div>
                      <p className="mt-4 text-lg text-gray-500">
                        Choose your preferred director and connect directly through our platform. 
                        From there, you can discuss the project, review treatments, and finalize details.
                      </p>
                      <div className="mt-6">
                        <ul className="space-y-3">
                          <li className="flex items-start">
                            <CheckCircle className="h-5 w-5 text-green-500 mt-0.5 mr-2" />
                            <span className="text-gray-600">Direct messaging with directors</span>
                          </li>
                          <li className="flex items-start">
                            <CheckCircle className="h-5 w-5 text-green-500 mt-0.5 mr-2" />
                            <span className="text-gray-600">Treatment submission and review</span>
                          </li>
                          <li className="flex items-start">
                            <CheckCircle className="h-5 w-5 text-green-500 mt-0.5 mr-2" />
                            <span className="text-gray-600">Project tracking and management</span>
                          </li>
                          <li className="flex items-start">
                            <CheckCircle className="h-5 w-5 text-green-500 mt-0.5 mr-2" />
                            <span className="text-gray-600">Secure contracting and payment options</span>
                          </li>
                        </ul>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="mt-10 lg:mt-0 lg:w-1/2 flex justify-center">
                  <img 
                    src={contactImage} 
                    alt="Select and connect with directors" 
                    className="rounded-lg shadow-lg h-auto w-4/5"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Detailed Process Section - Director Journey */}
      {activeTab === "director" && (
        <div className="mt-16">
          <div className="text-center mb-16">
            <div className="inline-block bg-[#6A8D8D]/10 px-4 py-1 rounded-full mb-2">
              <h2 className="text-base text-[#6A8D8D] font-semibold tracking-wide uppercase">For Directors</h2>
            </div>
            <p className="mt-2 text-3xl font-extrabold text-gray-900 sm:text-5xl">How Our Platform Works</p>
            <div className="h-1 w-32 bg-[#6A8D8D] mx-auto mt-6 mb-4"></div>
            <p className="mt-6 max-w-2xl mx-auto text-xl text-gray-600 leading-relaxed">
              The Director Selection Process
            </p>
          </div>
          
          <div className="space-y-16">
            {/* Section 1: Intelligent Matching Technology */}
            <div>
              <div className="lg:flex lg:items-center lg:space-x-12">
                <div className="lg:w-1/2">
                  <div className="bg-white shadow rounded-lg overflow-hidden">
                    <div className="px-6 py-8">
                      <div className="flex items-center">
                        <div className="flex items-center justify-center h-12 w-12 rounded-md bg-[#6A8D8D] text-white">
                          <Brain className="h-6 w-6" />
                        </div>
                        <h3 className="ml-3 text-xl font-bold text-gray-900">Intelligent Matching Technology</h3>
                      </div>
                      <p className="mt-4 text-lg text-gray-500">
                        Our AI matching system goes beyond basic keyword matching. It analyzes the unique qualities of your work, including:
                      </p>
                      <div className="mt-6">
                        <ul className="space-y-3">
                          <li className="flex items-start">
                            <CheckCircle className="h-5 w-5 text-green-500 mt-0.5 mr-2" />
                            <span className="text-gray-600"><strong>Visual Style Analysis:</strong> We identify your distinctive visual aesthetics, color palettes, composition techniques, and camera movements</span>
                          </li>
                          <li className="flex items-start">
                            <CheckCircle className="h-5 w-5 text-green-500 mt-0.5 mr-2" />
                            <span className="text-gray-600"><strong>Storytelling Approach:</strong> Our system recognizes your narrative strengths, pacing preferences, and emotional tone</span>
                          </li>
                          <li className="flex items-start">
                            <CheckCircle className="h-5 w-5 text-green-500 mt-0.5 mr-2" />
                            <span className="text-gray-600"><strong>Technical Capabilities:</strong> We catalog your technical skills, equipment experience, and production approaches</span>
                          </li>
                          <li className="flex items-start">
                            <CheckCircle className="h-5 w-5 text-green-500 mt-0.5 mr-2" />
                            <span className="text-gray-600"><strong>Industry Experience:</strong> Your work history across different sectors provides valuable context for relevant matching</span>
                          </li>
                          <li className="flex items-start">
                            <CheckCircle className="h-5 w-5 text-green-500 mt-0.5 mr-2" />
                            <span className="text-gray-600"><strong>Creative Tendencies:</strong> Our optional music preference analysis provides additional insights into your creative sensibilities</span>
                          </li>
                        </ul>
                      </div>
                      <p className="mt-6 text-lg text-gray-500">
                        When a client submits a brief, our system analyzes these elements alongside the project requirements to find directors whose creative approach aligns with the project needs. This ensures you're connected with opportunities where your unique vision is exactly what the client is seeking.
                      </p>
                    </div>
                  </div>
                </div>
                <div className="mt-10 lg:mt-0 lg:w-1/2">
                  <img 
                    src="https://images.unsplash.com/photo-1593508512255-86ab42a8e620?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80" 
                    alt="AI matching technology visualization" 
                    className="rounded-lg shadow-lg object-cover h-80 w-full"
                  />
                </div>
              </div>
            </div>
            
            {/* Section 2: Expert Human Curation */}
            <div>
              <div className="lg:flex lg:items-center lg:flex-row-reverse lg:space-x-12 lg:space-x-reverse">
                <div className="lg:w-1/2">
                  <div className="bg-white shadow rounded-lg overflow-hidden">
                    <div className="px-6 py-8">
                      <div className="flex items-center">
                        <div className="flex items-center justify-center h-12 w-12 rounded-md bg-[#6A8D8D] text-white">
                          <Users className="h-6 w-6" />
                        </div>
                        <h3 className="ml-3 text-xl font-bold text-gray-900">Expert Human Curation</h3>
                      </div>
                      <p className="mt-4 text-lg text-gray-500">
                        After our AI identifies potential matches, industry professionals review the selections. These experts bring years of production experience to refine the matches, considering nuanced factors that technology alone might miss. This combination of technology and human expertise ensures the most appropriate directors are presented to clients.
                      </p>
                    </div>
                  </div>
                </div>
                <div className="mt-10 lg:mt-0 lg:w-1/2">
                  <img 
                    src="https://images.unsplash.com/photo-1600880292203-757bb62b4baf?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80" 
                    alt="Expert curation of director selection" 
                    className="rounded-lg shadow-lg object-cover h-80 w-full"
                  />
                </div>
              </div>
            </div>

            {/* Section 3: Investment and Return */}
            <div>
              <div className="lg:flex lg:items-center lg:space-x-12">
                <div className="lg:w-1/2">
                  <div className="bg-white shadow rounded-lg overflow-hidden">
                    <div className="px-6 py-8">
                      <div className="flex items-center">
                        <div className="flex items-center justify-center h-12 w-12 rounded-md bg-[#6A8D8D] text-white">
                          <Zap className="h-6 w-6" />
                        </div>
                        <h3 className="ml-3 text-xl font-bold text-gray-900">Investment and Return</h3>
                      </div>
                      <p className="mt-4 text-lg text-gray-500 font-semibold">
                        Platform Fee Structure
                      </p>
                      <p className="mt-2 text-lg text-gray-500">
                        Our platform operates on a simple, transparent fee structure: we charge a 10% commission on the director's fee when a project is successfully completed. There are no upfront costs, monthly fees, or charges for being presented to clients or submitting treatments.
                      </p>
                      <div className="mt-4">
                        <ul className="space-y-3">
                          <li className="flex items-start">
                            <CheckCircle className="h-5 w-5 text-green-500 mt-0.5 mr-2" />
                            <span className="text-gray-600">You only pay when you earn</span>
                          </li>
                          <li className="flex items-start">
                            <CheckCircle className="h-5 w-5 text-green-500 mt-0.5 mr-2" />
                            <span className="text-gray-600">We're incentivized to find you well-paying, suitable projects</span>
                          </li>
                          <li className="flex items-start">
                            <CheckCircle className="h-5 w-5 text-green-500 mt-0.5 mr-2" />
                            <span className="text-gray-600">Your success is directly tied to our success</span>
                          </li>
                        </ul>
                      </div>
                      
                      <p className="mt-6 text-lg text-gray-500 font-semibold">
                        Time Investment
                      </p>
                      <p className="mt-2 text-lg text-gray-500">
                        We respect your time as a creative professional. Our platform is designed to minimize wasted effort:
                      </p>
                      <div className="mt-4">
                        <ul className="space-y-3">
                          <li className="flex items-start">
                            <CheckCircle className="h-5 w-5 text-green-500 mt-0.5 mr-2" />
                            <span className="text-gray-600">You'll only receive project opportunities that match your creative approach</span>
                          </li>
                          <li className="flex items-start">
                            <CheckCircle className="h-5 w-5 text-green-500 mt-0.5 mr-2" />
                            <span className="text-gray-600">Comprehensive briefs give you the information needed to determine if a project is right for you</span>
                          </li>
                          <li className="flex items-start">
                            <CheckCircle className="h-5 w-5 text-green-500 mt-0.5 mr-2" />
                            <span className="text-gray-600">Our treatment submission tools streamline the presentation process</span>
                          </li>
                        </ul>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="mt-10 lg:mt-0 lg:w-1/2">
                  <img 
                    src="https://images.unsplash.com/photo-1561414927-6d86591d0c4f?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80" 
                    alt="Investment and return visual" 
                    className="rounded-lg shadow-lg object-cover h-80 w-full mb-4"
                  />
                </div>
              </div>
            </div>
            
            {/* Section 4: The Competitive Landscape */}
            <div>
              <div className="lg:flex lg:items-center lg:flex-row-reverse lg:space-x-12 lg:space-x-reverse">
                <div className="lg:w-1/2">
                  <div className="bg-white shadow rounded-lg overflow-hidden">
                    <div className="px-6 py-8">
                      <div className="flex items-center">
                        <div className="flex items-center justify-center h-12 w-12 rounded-md bg-[#6A8D8D] text-white">
                          <Award className="h-6 w-6" />
                        </div>
                        <h3 className="ml-3 text-xl font-bold text-gray-900">The Competitive Landscape</h3>
                      </div>
                      
                      <p className="mt-4 text-lg text-gray-500 font-semibold">
                        Focused Shortlists
                      </p>
                      <p className="mt-2 text-lg text-gray-500">
                        Unlike traditional processes where dozens of directors might be considered, our platform creates focused shortlists. Typically, only 3-5 directors are invited to submit treatments for any given project. This significantly increases your chances when shortlisted compared to conventional approaches.
                      </p>
                      
                      <p className="mt-6 text-lg text-gray-500 font-semibold">
                        Emphasis on Uniqueness
                      </p>
                      <p className="mt-2 text-lg text-gray-500">
                        Our system is designed to recognize what makes your directorial voice distinct. Rather than pitting you against directors with similar styles, we highlight your unique strengths to clients seeking your specific approach. We believe every director offers something different, and our matching process celebrates these differences rather than forcing comparison on generic terms.
                      </p>
                      
                      <p className="mt-6 text-lg text-gray-500 font-semibold">
                        Quality Over Quantity
                      </p>
                      <p className="mt-2 text-lg text-gray-500">
                        We focus on presenting you with fewer, more relevant opportunities rather than flooding you with project notifications. This approach respects your time and increases the likelihood of successful matches when you are presented to clients.
                      </p>
                    </div>
                  </div>
                </div>
                <div className="mt-10 lg:mt-0 lg:w-1/2">
                  <img 
                    src="https://images.unsplash.com/photo-1522202176988-66273c2fd55f?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80" 
                    alt="Competitive landscape visualization" 
                    className="rounded-lg shadow-lg object-cover h-80 w-full"
                  />
                </div>
              </div>
            </div>
            
            {/* Section 5: Getting Started */}
            <div>
              <div className="lg:flex lg:items-center lg:space-x-12">
                <div className="lg:w-1/2">
                  <div className="bg-white shadow rounded-lg overflow-hidden">
                    <div className="px-6 py-8">
                      <div className="flex items-center">
                        <div className="flex items-center justify-center h-12 w-12 rounded-md bg-[#6A8D8D] text-white">
                          <Video className="h-6 w-6" />
                        </div>
                        <h3 className="ml-3 text-xl font-bold text-gray-900">Getting Started</h3>
                      </div>
                      <p className="mt-4 text-lg text-gray-500">
                        Join our platform to be discovered by clients looking for exactly what you offer. Our onboarding process guides you through creating a profile that authentically represents your directorial vision and ensures our system understands the nuances of your work for better matching.
                      </p>
                      <div className="mt-6">
                        <Button 
                          className="w-full"
                          size="lg"
                          onClick={() => navigate(ROUTES.REGISTER_DIRECTOR)}
                        >
                          Create Director Account
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="mt-10 lg:mt-0 lg:w-1/2">
                  <img 
                    src="https://images.unsplash.com/photo-1540655037529-dec987208707?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80" 
                    alt="Director creating profile" 
                    className="rounded-lg shadow-lg object-cover h-80 w-full"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CTA */}
      <div className="mt-24 mb-12 bg-gradient-to-r from-gray-50 to-gray-100 rounded-xl shadow-sm overflow-hidden">
        <div className="px-8 py-16 max-w-7xl mx-auto">
          <div className="text-center">
            <h2 className="text-4xl font-extrabold text-gray-900 tracking-tight">Ready to get started?</h2>
            <div className="h-1 w-24 bg-[#6A8D8D] mx-auto mt-4 mb-6"></div>
            <p className="mt-6 max-w-3xl mx-auto text-xl leading-relaxed text-gray-500">
              Join the Distinkt.co community today and revolutionize your creative process.
              Experience the future of director-client matchmaking.
            </p>
            <div className="mt-10 flex justify-center gap-4">
              <Button 
                onClick={() => navigate(ROUTES.REGISTER)} 
                size="lg" 
                className="bg-[#6A8D8D] hover:bg-[#5A7D7D] text-white px-8 py-3 text-lg"
              >
                Create an Account
              </Button>
              <Button 
                onClick={() => navigate(ROUTES.LOGIN)} 
                size="lg" 
                variant="outline"
                className="border-[#6A8D8D] text-[#6A8D8D] hover:bg-[#6A8D8D]/10 px-8 py-3 text-lg"
              >
                Sign In
              </Button>
            </div>
          </div>
        </div>
      </div>
    </PageContainer>
  );
}