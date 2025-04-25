import { PageContainer } from "@/components/layout/page-container";
import { Button } from "@/components/ui/button";
import { useLocation } from "wouter";
import { ROUTES } from "@/lib/constants";
import { CheckCircle, Sparkles, Users, FileText, Search, Star, Award } from "lucide-react";

export default function HowItWorks() {
  const [, navigate] = useLocation();
  
  return (
    <PageContainer>
      {/* Hero Section */}
      <div className="bg-white rounded-lg shadow-sm overflow-hidden">
        <div className="px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <div className="text-center">
            <h1 className="text-4xl font-extrabold text-gray-900 sm:text-5xl sm:tracking-tight lg:text-6xl">
              How Distinkt.co Works
            </h1>
            <p className="max-w-3xl mx-auto mt-5 text-xl text-gray-500">
              Our AI-powered platform makes it easy to find the perfect director for your project.
              Here's how it works.
            </p>
          </div>
        </div>
      </div>

      {/* Process Section - Client Journey */}
      <div className="mt-16">
        <div className="text-center mb-12">
          <h2 className="text-base text-primary font-semibold tracking-wide uppercase">For Clients</h2>
          <p className="mt-2 text-3xl font-extrabold text-gray-900 sm:text-4xl">The Client Journey</p>
          <p className="mt-4 max-w-2xl mx-auto text-xl text-gray-500">
            How to find and hire the perfect director for your project
          </p>
        </div>

        <div className="relative">
          {/* Process steps */}
          <div className="relative z-10">
            {/* Step 1 */}
            <div className="relative pb-12">
              <div className="lg:flex lg:items-center lg:space-x-12">
                <div className="lg:w-1/2">
                  <div className="bg-white shadow rounded-lg overflow-hidden">
                    <div className="px-6 py-8">
                      <div className="flex items-center">
                        <div className="flex items-center justify-center h-12 w-12 rounded-md bg-primary text-white">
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
            <div className="relative pb-12">
              <div className="lg:flex lg:items-center lg:flex-row-reverse lg:space-x-12 lg:space-x-reverse">
                <div className="lg:w-1/2">
                  <div className="bg-white shadow rounded-lg overflow-hidden">
                    <div className="px-6 py-8">
                      <div className="flex items-center">
                        <div className="flex items-center justify-center h-12 w-12 rounded-md bg-primary text-white">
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
            <div className="relative pb-12">
              <div className="lg:flex lg:items-center lg:space-x-12">
                <div className="lg:w-1/2">
                  <div className="bg-white shadow rounded-lg overflow-hidden">
                    <div className="px-6 py-8">
                      <div className="flex items-center">
                        <div className="flex items-center justify-center h-12 w-12 rounded-md bg-primary text-white">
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
            <div className="relative">
              <div className="lg:flex lg:items-center lg:flex-row-reverse lg:space-x-12 lg:space-x-reverse">
                <div className="lg:w-1/2">
                  <div className="bg-white shadow rounded-lg overflow-hidden">
                    <div className="px-6 py-8">
                      <div className="flex items-center">
                        <div className="flex items-center justify-center h-12 w-12 rounded-md bg-primary text-white">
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
      </div>

      {/* Process Section - Director Journey */}
      <div className="mt-20">
        <div className="text-center mb-12">
          <h2 className="text-base text-primary font-semibold tracking-wide uppercase">For Directors</h2>
          <p className="mt-2 text-3xl font-extrabold text-gray-900 sm:text-4xl">The Director Journey</p>
          <p className="mt-4 max-w-2xl mx-auto text-xl text-gray-500">
            How to showcase your work and connect with clients
          </p>
        </div>

        <div className="space-y-12">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {/* Card 1 */}
            <div className="bg-white shadow rounded-lg overflow-hidden">
              <div className="p-6">
                <div className="flex items-center">
                  <div className="flex items-center justify-center h-10 w-10 rounded-md bg-primary text-white">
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
                  <div className="flex items-center justify-center h-10 w-10 rounded-md bg-primary text-white">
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
                  <div className="flex items-center justify-center h-10 w-10 rounded-md bg-primary text-white">
                    <span className="font-bold">3</span>
                  </div>
                  <h3 className="ml-3 text-lg font-medium text-gray-900">Set Your Preferences</h3>
                </div>
                <p className="mt-4 text-gray-600">
                  Specify your availability, project preferences, budget ranges, and geographical 
                  constraints to ensure you're matched with the most suitable opportunities.
                </p>
              </div>
            </div>

            {/* Card 4 */}
            <div className="bg-white shadow rounded-lg overflow-hidden">
              <div className="p-6">
                <div className="flex items-center">
                  <div className="flex items-center justify-center h-10 w-10 rounded-md bg-primary text-white">
                    <span className="font-bold">4</span>
                  </div>
                  <h3 className="ml-3 text-lg font-medium text-gray-900">Get Matched</h3>
                </div>
                <p className="mt-4 text-gray-600">
                  Receive notifications about relevant project opportunities based on your profile 
                  and portfolio. Our AI works to find the perfect projects for your unique style.
                </p>
              </div>
            </div>

            {/* Card 5 */}
            <div className="bg-white shadow rounded-lg overflow-hidden">
              <div className="p-6">
                <div className="flex items-center">
                  <div className="flex items-center justify-center h-10 w-10 rounded-md bg-primary text-white">
                    <span className="font-bold">5</span>
                  </div>
                  <h3 className="ml-3 text-lg font-medium text-gray-900">Submit Treatments</h3>
                </div>
                <p className="mt-4 text-gray-600">
                  When shortlisted for a project, you'll have the opportunity to submit treatments
                  and pitch your vision directly to clients through our secure platform.
                </p>
              </div>
            </div>

            {/* Card 6 */}
            <div className="bg-white shadow rounded-lg overflow-hidden">
              <div className="p-6">
                <div className="flex items-center">
                  <div className="flex items-center justify-center h-10 w-10 rounded-md bg-primary text-white">
                    <span className="font-bold">6</span>
                  </div>
                  <h3 className="ml-3 text-lg font-medium text-gray-900">Collaborate & Grow</h3>
                </div>
                <p className="mt-4 text-gray-600">
                  Work with clients to bring their vision to life. After project completion, 
                  receive feedback and build your reputation within the Distinkt.co community.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* The Distinkt Difference */}
      <div className="mt-20 bg-white shadow rounded-lg overflow-hidden">
        <div className="px-6 py-10 sm:px-10 sm:py-16">
          <div className="text-center mb-10">
            <h2 className="text-3xl font-extrabold text-gray-900">The Distinkt Difference</h2>
            <p className="mt-4 max-w-2xl mx-auto text-xl text-gray-500">
              What makes our platform unique in the industry
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="flex">
              <div className="flex-shrink-0">
                <div className="flex items-center justify-center h-12 w-12 rounded-md bg-primary text-white">
                  <Sparkles className="h-6 w-6" />
                </div>
              </div>
              <div className="ml-4">
                <h3 className="text-lg font-medium text-gray-900">AI-Powered Matching</h3>
                <p className="mt-2 text-gray-600">
                  Our proprietary algorithm goes beyond simple keyword matching, using 
                  advanced machine learning to understand the nuances of creative work.
                </p>
              </div>
            </div>

            <div className="flex">
              <div className="flex-shrink-0">
                <div className="flex items-center justify-center h-12 w-12 rounded-md bg-primary text-white">
                  <Award className="h-6 w-6" />
                </div>
              </div>
              <div className="ml-4">
                <h3 className="text-lg font-medium text-gray-900">Curated Talent</h3>
                <p className="mt-2 text-gray-600">
                  All directors are verified and vetted by our team, ensuring a high-quality 
                  pool of professional talent for your projects.
                </p>
              </div>
            </div>

            <div className="flex">
              <div className="flex-shrink-0">
                <div className="flex items-center justify-center h-12 w-12 rounded-md bg-primary text-white">
                  <Search className="h-6 w-6" />
                </div>
              </div>
              <div className="ml-4">
                <h3 className="text-lg font-medium text-gray-900">Dual Tagging System</h3>
                <p className="mt-2 text-gray-600">
                  Our unique dual tagging system combines self-identified tags with expert 
                  curation for more accurate and nuanced matching.
                </p>
              </div>
            </div>

            <div className="flex">
              <div className="flex-shrink-0">
                <div className="flex items-center justify-center h-12 w-12 rounded-md bg-primary text-white">
                  <Users className="h-6 w-6" />
                </div>
              </div>
              <div className="ml-4">
                <h3 className="text-lg font-medium text-gray-900">Global Network</h3>
                <p className="mt-2 text-gray-600">
                  Access a worldwide community of directors, breaking down geographical 
                  barriers to find the perfect creative partner for your project.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* CTA */}
      <div className="mt-20 text-center">
        <h2 className="text-3xl font-extrabold text-gray-900">Ready to get started?</h2>
        <p className="mt-4 max-w-2xl mx-auto text-xl text-gray-500">
          Join the Distinkt.co community today and revolutionize your creative process.
        </p>
        <div className="mt-8 flex justify-center space-x-4">
          <Button onClick={() => navigate(ROUTES.REGISTER)} size="lg">
            Create an Account
          </Button>
          <Button variant="outline" onClick={() => navigate(ROUTES.DIRECTORS)} size="lg">
            Browse Directors
          </Button>
        </div>
      </div>
    </PageContainer>
  );
}
