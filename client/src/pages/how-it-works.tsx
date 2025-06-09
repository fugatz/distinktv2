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
          <div className="grid grid-cols-1 md:grid-cols-3 gap-12 mb-16">
            <div className="text-center">
              <div className="w-16 h-16 bg-black rounded-full flex items-center justify-center mx-auto mb-6">
                <FileText className="w-8 h-8 text-[#6a8d8d]" />
              </div>
              <h3 className="text-xl font-bold text-black mb-4">1. SUBMIT YOUR BRIEF</h3>
              <p className="text-black leading-relaxed">
                Share your project details and creative vision with our AI system for intelligent analysis.
              </p>
            </div>
            
            <div className="text-center">
              <div className="w-16 h-16 bg-black rounded-full flex items-center justify-center mx-auto mb-6">
                <Brain className="w-8 h-8 text-[#6a8d8d]" />
              </div>
              <h3 className="text-xl font-bold text-black mb-4">2. AI MATCHING</h3>
              <p className="text-black leading-relaxed">
                Our advanced algorithms analyze your needs and match you with the perfect creative talent.
              </p>
            </div>
            
            <div className="text-center">
              <div className="w-16 h-16 bg-black rounded-full flex items-center justify-center mx-auto mb-6">
                <Star className="w-8 h-8 text-[#6a8d8d]" />
              </div>
              <h3 className="text-xl font-bold text-black mb-4">3. CONNECT & CREATE</h3>
              <p className="text-black leading-relaxed">
                Review curated matches and connect directly with your ideal Creative Partner, photographer, or editor.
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
                  className="text-white data-[state=active]:bg-[#6a8d8d] data-[state=active]:text-black flex-1 flex items-center justify-center"
                >
                  <Building2 className="w-5 h-5 mr-2" />
                  For Clients
                </TabsTrigger>
                <TabsTrigger 
                  value="director" 
                  className="text-white data-[state=active]:bg-[#6a8d8d] data-[state=active]:text-black flex-1 flex items-center justify-center"
                >
                  <Video className="w-5 h-5 mr-2" />
                  For Creative Partners
                </TabsTrigger>
              </TabsList>
              </div>

              <TabsContent value="client" className="space-y-8">
                <div className="bg-black p-8 rounded-lg">
                  <h3 className="text-2xl font-bold text-[#6a8d8d] mb-6">Client Journey</h3>
                  <div className="space-y-6">
                    <div className="flex items-start gap-4">
                      <CheckCircle className="w-6 h-6 text-[#6a8d8d] mt-1 flex-shrink-0" />
                      <div>
                        <h4 className="font-semibold text-white mb-2">Upload Your Creative Brief</h4>
                        <p className="text-white/80">Share your project goals, timeline, and creative vision</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-4">
                      <CheckCircle className="w-6 h-6 text-[#6a8d8d] mt-1 flex-shrink-0" />
                      <div>
                        <h4 className="font-semibold text-white mb-2">AI Analysis & Matching</h4>
                        <p className="text-white/80">Our system analyzes your needs and finds perfect creative matches</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-4">
                      <CheckCircle className="w-6 h-6 text-[#6a8d8d] mt-1 flex-shrink-0" />
                      <div>
                        <h4 className="font-semibold text-white mb-2">Review & Connect</h4>
                        <p className="text-white/80">Browse curated talent profiles and initiate direct communication</p>
                      </div>
                    </div>
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="director" className="space-y-8">
                <div className="bg-black p-8 rounded-lg">
                  <h3 className="text-2xl font-bold text-[#6a8d8d] mb-6">Director Journey</h3>
                  <div className="space-y-6">
                    <div className="flex items-start gap-4">
                      <CheckCircle className="w-6 h-6 text-[#6a8d8d] mt-1 flex-shrink-0" />
                      <div>
                        <h4 className="font-semibold text-white mb-2">Create Your Profile</h4>
                        <p className="text-white/80">Showcase your portfolio, style, and creative expertise</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-4">
                      <CheckCircle className="w-6 h-6 text-[#6a8d8d] mt-1 flex-shrink-0" />
                      <div>
                        <h4 className="font-semibold text-white mb-2">Get Matched</h4>
                        <p className="text-white/80">Receive notifications about projects that align with your skills</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-4">
                      <CheckCircle className="w-6 h-6 text-[#6a8d8d] mt-1 flex-shrink-0" />
                      <div>
                        <h4 className="font-semibold text-white mb-2">Build Your Network</h4>
                        <p className="text-white/80">Connect with brands and expand your creative opportunities</p>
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