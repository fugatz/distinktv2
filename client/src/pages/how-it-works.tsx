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

export default function HowItWorks() {
  const [, navigate] = useLocation();
  const [activeTab, setActiveTab] = useState<string>("client");
  
  return (
    <PageContainer>
      {/* Hero Section */}
      <div className="bg-white rounded-lg shadow-sm overflow-hidden">
        <div className="px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <div className="text-center">
            <div className="mb-6">
              <h2 className="text-base text-[#6A8D8D] font-semibold tracking-wide uppercase mb-2">
                Our Approach
              </h2>
              <h1 className="text-4xl font-extrabold text-gray-900 sm:text-5xl sm:tracking-tight lg:text-6xl flex items-center justify-center gap-3">
                Why 
                <img 
                  src="/distinklogo.png" 
                  alt="Distinkt.co" 
                  className="h-14 sm:h-16 lg:h-20 inline-block"
                />
                Works
              </h1>
              <div className="h-1 w-24 bg-[#6A8D8D] mx-auto mt-4"></div>
            </div>
            
            <div className="max-w-5xl mx-auto mt-10 mb-10 relative">
              <img 
                src="/matching-visualization.png" 
                alt="AI matching visualization with camera and storyboard" 
                className="rounded-lg shadow-lg w-full max-w-4xl mx-auto"
              />
            </div>
            
            <div className="max-w-4xl mx-auto mt-8 text-gray-600">
              <p className="text-base leading-relaxed text-justify">
                In today's production landscape, an unprecedented number of directors are seeking creative opportunities, while commercial demands from brands have reached an all-time high. This convergence stems from technological evolution—digital filmmaking equipment and editing software have democratized the once-exclusive world of directing, dramatically lowering barriers to entry. Simultaneously, the fragmentation of the media ecosystem through platforms like YouTube, TikTok, and streaming services has transformed how brands reach consumers, creating demand for more diverse and specialized content.
              </p>
              <p className="text-base leading-relaxed text-justify mt-4">
                Yet despite these fundamental shifts, the process for connecting creative talent with commercial projects remains stubbornly outdated—relying on personal networks, traditional agencies, and inefficient discovery methods. This disconnect creates a paradox: abundant talent and opportunity exist in the same industry, yet struggle to find each other.
              </p>
              <p className="text-base leading-relaxed text-justify mt-4">
                Enter Distinkt.co—founded by award-winning commercial producers with over 40 years of industry experience, our team brings unparalleled expertise to this challenge. We've built a comprehensive platform that handles projects of every scale—from quick social media assets to high-end broadcast commercials and everything in between. By combining advanced AI matching technology with our decades of production wisdom, we've created a revolutionary service that seamlessly connects visionary directors with brands seeking their perfect creative partner, regardless of project scope or budget.
              </p>
            </div>
            
            <p className="max-w-3xl mx-auto mt-10 text-xl text-gray-500">
              Our AI-powered platform makes it easy to connect the right directors with the right projects.
              Select your path below to learn more.
            </p>
            
            <div className="mt-4">
              <Tabs defaultValue="client" onValueChange={setActiveTab} className="max-w-md mx-auto">
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="client" className="text-base">
                    <Building2 className="w-4 h-4 mr-2" />
                    I'm a Client
                  </TabsTrigger>
                  <TabsTrigger value="director" className="text-base">
                    <Video className="w-4 h-4 mr-2" />
                    I'm a Director
                  </TabsTrigger>
                </TabsList>
              </Tabs>
            </div>
          </div>
        </div>
      </div>

      {/* Timeline Process Section - Both Paths */}
      <div className="mt-4 bg-white rounded-lg shadow-sm overflow-hidden">
        <div className="px-4 py-10 sm:px-6 lg:px-8">
          <div className="text-center mb-8">
            <h2 className="text-base text-[#6A8D8D] font-semibold tracking-wide uppercase">
              {activeTab === "client" ? "For Clients" : "For Directors"}
            </h2>
            <p className="mt-1 text-3xl font-extrabold text-gray-900 sm:text-4xl">
              Simple, Effective Process
            </p>
          </div>

          <div className="relative">
            {/* Timeline line */}
            <div className="hidden md:block absolute left-1/2 transform -translate-x-1/2 h-full w-0.5 bg-gray-200"></div>

            {activeTab === "client" ? (
              <>
                {/* CLIENT STEPS */}
                {/* Step 1 */}
                <div className="relative md:flex items-center mb-12">
                  <div className="md:w-1/2 md:pr-8 text-right md:text-right">
                    <h3 className="text-xl font-bold text-gray-900">Submit Your Brief</h3>
                    <p className="mt-2 text-gray-600">
                      Share your project requirements, including creative direction, budget, timeline, and any specific preferences.
                    </p>
                  </div>
                  <div className="hidden md:flex absolute left-1/2 transform -translate-x-1/2 items-center justify-center">
                    <div className="rounded-full h-12 w-12 flex items-center justify-center bg-[#6A8D8D] text-white text-xl font-bold">1</div>
                  </div>
                  <div className="md:w-1/2 md:pl-8"></div>
                </div>

                {/* Step 2 */}
                <div className="relative md:flex items-center mb-12">
                  <div className="md:w-1/2 md:pr-8"></div>
                  <div className="hidden md:flex absolute left-1/2 transform -translate-x-1/2 items-center justify-center">
                    <div className="rounded-full h-12 w-12 flex items-center justify-center bg-[#6A8D8D] text-white text-xl font-bold">2</div>
                  </div>
                  <div className="md:w-1/2 md:pl-8 text-left md:text-left">
                    <h3 className="text-xl font-bold text-gray-900">AI Matching</h3>
                    <p className="mt-2 text-gray-600">
                      Our algorithm analyzes your requirements and identifies the most suitable directors from our curated network.
                    </p>
                  </div>
                </div>

                {/* Step 3 */}
                <div className="relative md:flex items-center mb-12">
                  <div className="md:w-1/2 md:pr-8 text-right md:text-right">
                    <h3 className="text-xl font-bold text-gray-900">Expert Curation</h3>
                    <p className="mt-2 text-gray-600">
                      Our team reviews the algorithmic matches and refines the selection based on industry expertise and creative judgment.
                    </p>
                  </div>
                  <div className="hidden md:flex absolute left-1/2 transform -translate-x-1/2 items-center justify-center">
                    <div className="rounded-full h-12 w-12 flex items-center justify-center bg-[#6A8D8D] text-white text-xl font-bold">3</div>
                  </div>
                  <div className="md:w-1/2 md:pl-8"></div>
                </div>

                {/* Step 4 */}
                <div className="relative md:flex items-center mb-12">
                  <div className="md:w-1/2 md:pr-8"></div>
                  <div className="hidden md:flex absolute left-1/2 transform -translate-x-1/2 items-center justify-center">
                    <div className="rounded-full h-12 w-12 flex items-center justify-center bg-[#6A8D8D] text-white text-xl font-bold">4</div>
                  </div>
                  <div className="md:w-1/2 md:pl-8 text-left md:text-left">
                    <h3 className="text-xl font-bold text-gray-900">Review Shortlist</h3>
                    <p className="mt-2 text-gray-600">
                      Receive a curated shortlist of directors tailored to your project's needs, review their portfolios, and select your favorites.
                    </p>
                  </div>
                </div>

                {/* Step 5 */}
                <div className="relative md:flex items-center">
                  <div className="md:w-1/2 md:pr-8 text-right md:text-right">
                    <h3 className="text-xl font-bold text-gray-900">Connect & Create</h3>
                    <p className="mt-2 text-gray-600">
                      Engage with selected directors, review their custom treatments, and collaborate to bring your vision to life.
                    </p>
                  </div>
                  <div className="hidden md:flex absolute left-1/2 transform -translate-x-1/2 items-center justify-center">
                    <div className="rounded-full h-12 w-12 flex items-center justify-center bg-[#6A8D8D] text-white text-xl font-bold">5</div>
                  </div>
                  <div className="md:w-1/2 md:pl-8"></div>
                </div>
              </>
            ) : (
              <>
                {/* DIRECTOR STEPS */}
                {/* Step 1 */}
                <div className="relative md:flex items-center mb-12">
                  <div className="md:w-1/2 md:pr-8 text-right md:text-right">
                    <h3 className="text-xl font-bold text-gray-900">Create Your Profile</h3>
                    <p className="mt-2 text-gray-600">
                      Build a comprehensive profile showcasing your experience, style, and portfolio to attract the right clients.
                    </p>
                  </div>
                  <div className="hidden md:flex absolute left-1/2 transform -translate-x-1/2 items-center justify-center">
                    <div className="rounded-full h-12 w-12 flex items-center justify-center bg-[#6A8D8D] text-white text-xl font-bold">1</div>
                  </div>
                  <div className="md:w-1/2 md:pl-8"></div>
                </div>

                {/* Step 2 */}
                <div className="relative md:flex items-center mb-12">
                  <div className="md:w-1/2 md:pr-8"></div>
                  <div className="hidden md:flex absolute left-1/2 transform -translate-x-1/2 items-center justify-center">
                    <div className="rounded-full h-12 w-12 flex items-center justify-center bg-[#6A8D8D] text-white text-xl font-bold">2</div>
                  </div>
                  <div className="md:w-1/2 md:pl-8 text-left md:text-left">
                    <h3 className="text-xl font-bold text-gray-900">Upload Your Portfolio</h3>
                    <p className="mt-2 text-gray-600">
                      Showcase your best work with video embeds, images, and descriptions that highlight your unique directorial style.
                    </p>
                  </div>
                </div>

                {/* Step 3 */}
                <div className="relative md:flex items-center mb-12">
                  <div className="md:w-1/2 md:pr-8 text-right md:text-right">
                    <h3 className="text-xl font-bold text-gray-900">Set Your Preferences</h3>
                    <p className="mt-2 text-gray-600">
                      Define your availability, project preferences, budget ranges, and geographical constraints to improve match accuracy.
                    </p>
                  </div>
                  <div className="hidden md:flex absolute left-1/2 transform -translate-x-1/2 items-center justify-center">
                    <div className="rounded-full h-12 w-12 flex items-center justify-center bg-[#6A8D8D] text-white text-xl font-bold">3</div>
                  </div>
                  <div className="md:w-1/2 md:pl-8"></div>
                </div>

                {/* Step 4 */}
                <div className="relative md:flex items-center mb-12">
                  <div className="md:w-1/2 md:pr-8"></div>
                  <div className="hidden md:flex absolute left-1/2 transform -translate-x-1/2 items-center justify-center">
                    <div className="rounded-full h-12 w-12 flex items-center justify-center bg-[#6A8D8D] text-white text-xl font-bold">4</div>
                  </div>
                  <div className="md:w-1/2 md:pl-8 text-left md:text-left">
                    <h3 className="text-xl font-bold text-gray-900">Receive Project Matches</h3>
                    <p className="mt-2 text-gray-600">
                      Get notified when our AI matching system identifies projects that align with your skills, experience, and preferences.
                    </p>
                  </div>
                </div>

                {/* Step 5 */}
                <div className="relative md:flex items-center">
                  <div className="md:w-1/2 md:pr-8 text-right md:text-right">
                    <h3 className="text-xl font-bold text-gray-900">Submit Treatments & Collaborate</h3>
                    <p className="mt-2 text-gray-600">
                      Create compelling treatments for shortlisted projects and collaborate with clients to bring their vision to life.
                    </p>
                  </div>
                  <div className="hidden md:flex absolute left-1/2 transform -translate-x-1/2 items-center justify-center">
                    <div className="rounded-full h-12 w-12 flex items-center justify-center bg-[#6A8D8D] text-white text-xl font-bold">5</div>
                  </div>
                  <div className="md:w-1/2 md:pl-8"></div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Detailed Process Section - Client Journey */}
      {activeTab === "client" && (
        <div className="mt-16">
          <div className="text-center mb-12">
            <h2 className="text-base text-[#6A8D8D] font-semibold tracking-wide uppercase">For Clients</h2>
            <p className="mt-2 text-3xl font-extrabold text-gray-900 sm:text-4xl">Detailed Client Journey</p>
            <p className="mt-4 max-w-2xl mx-auto text-xl text-gray-500">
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
                <div className="mt-10 lg:mt-0 lg:w-1/2">
                  <img 
                    src="https://images.unsplash.com/photo-1596524430615-b46475ddff6e?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80" 
                    alt="Select and connect with directors" 
                    className="rounded-lg shadow-lg object-cover h-80 w-full"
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
          <div className="text-center mb-12">
            <h2 className="text-base text-[#6A8D8D] font-semibold tracking-wide uppercase">For Directors</h2>
            <p className="mt-2 text-3xl font-extrabold text-gray-900 sm:text-4xl">Detailed Director Journey</p>
            <p className="mt-4 max-w-2xl mx-auto text-xl text-gray-500">
              How to showcase your work and connect with clients
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {/* Card 1 */}
            <div className="bg-white shadow rounded-lg overflow-hidden">
              <div className="p-6">
                <div className="flex items-center">
                  <div className="flex items-center justify-center h-10 w-10 rounded-md bg-[#6A8D8D] text-white">
                    <span className="font-bold">1</span>
                  </div>
                  <h3 className="ml-3 text-lg font-medium text-gray-900">Create Your Profile</h3>
                </div>
                <p className="mt-4 text-gray-600">
                  Build a comprehensive profile showcasing your experience, style, and portfolio. 
                  The more complete your profile, the better our AI can match you with relevant projects.
                </p>
              </div>
            </div>

            {/* Card 2 */}
            <div className="bg-white shadow rounded-lg overflow-hidden">
              <div className="p-6">
                <div className="flex items-center">
                  <div className="flex items-center justify-center h-10 w-10 rounded-md bg-[#6A8D8D] text-white">
                    <span className="font-bold">2</span>
                  </div>
                  <h3 className="ml-3 text-lg font-medium text-gray-900">Upload Your Portfolio</h3>
                </div>
                <p className="mt-4 text-gray-600">
                  Upload your best work, demo reels, and previous projects. Tag your content 
                  appropriately to enhance discoverability and improve matching accuracy.
                </p>
              </div>
            </div>

            {/* Card 3 */}
            <div className="bg-white shadow rounded-lg overflow-hidden">
              <div className="p-6">
                <div className="flex items-center">
                  <div className="flex items-center justify-center h-10 w-10 rounded-md bg-[#6A8D8D] text-white">
                    <span className="font-bold">3</span>
                  </div>
                  <h3 className="ml-3 text-lg font-medium text-gray-900">Set Your Preferences</h3>
                </div>
                <p className="mt-4 text-gray-600">
                  Specify your availability, project preferences, budget ranges, and geographical 
                  constraints to enhance matching accuracy and increase opportunities.
                </p>
              </div>
            </div>

            {/* Card 4 */}
            <div className="bg-white shadow rounded-lg overflow-hidden">
              <div className="p-6">
                <div className="flex items-center">
                  <div className="flex items-center justify-center h-10 w-10 rounded-md bg-[#6A8D8D] text-white">
                    <span className="font-bold">4</span>
                  </div>
                  <h3 className="ml-3 text-lg font-medium text-gray-900">Receive Match Notifications</h3>
                </div>
                <p className="mt-4 text-gray-600">
                  Get notified when our AI matching system identifies potential projects that 
                  align with your skills, experience, and preferences.
                </p>
              </div>
            </div>

            {/* Card 5 */}
            <div className="bg-white shadow rounded-lg overflow-hidden">
              <div className="p-6">
                <div className="flex items-center">
                  <div className="flex items-center justify-center h-10 w-10 rounded-md bg-[#6A8D8D] text-white">
                    <span className="font-bold">5</span>
                  </div>
                  <h3 className="ml-3 text-lg font-medium text-gray-900">Submit Project Treatments</h3>
                </div>
                <p className="mt-4 text-gray-600">
                  Create personalized treatments for projects you've been shortlisted for, 
                  demonstrating your unique vision and approach.
                </p>
              </div>
            </div>

            {/* Card 6 */}
            <div className="bg-white shadow rounded-lg overflow-hidden">
              <div className="p-6">
                <div className="flex items-center">
                  <div className="flex items-center justify-center h-10 w-10 rounded-md bg-[#6A8D8D] text-white">
                    <span className="font-bold">6</span>
                  </div>
                  <h3 className="ml-3 text-lg font-medium text-gray-900">Collaborate & Deliver</h3>
                </div>
                <p className="mt-4 text-gray-600">
                  Once selected, use our platform to manage communication, track milestones, and 
                  deliver exceptional creative content that exceeds client expectations.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CTA */}
      <div className="mt-20 text-center">
        <h2 className="text-3xl font-extrabold text-gray-900">Ready to get started?</h2>
        <p className="mt-4 max-w-2xl mx-auto text-xl text-gray-500">
          Join the Distinkt.co community today and revolutionize your creative process.
        </p>
        <div className="mt-8 flex justify-center">
          <Button onClick={() => navigate(ROUTES.REGISTER)} size="lg">
            Create an Account
          </Button>
        </div>
      </div>
    </PageContainer>
  );
}