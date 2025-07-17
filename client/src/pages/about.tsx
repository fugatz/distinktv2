import React from 'react';
import { Helmet } from 'react-helmet';

export default function AboutPage() {
  return (
    <>
      <Helmet>
        <title>About Us | Distinkt.co</title>
      </Helmet>
      <div className="min-h-screen bg-[#6a8d8d]">
        <div className="mx-auto max-w-7xl px-6 py-16 sm:py-24 lg:px-8">
          <div className="mx-auto max-w-4xl">
            
            
            <div className="space-y-12">
              {/* Main content section with dark background */}
              <div className="bg-black rounded-lg p-8 lg:p-12 shadow-xl">
                <h2 className="text-2xl lg:text-3xl font-bold mb-8 text-white">The Evolution of Storytelling—And Us</h2>
                <div className="space-y-6 text-white">
                  <p className="text-lg leading-relaxed">
                    From the Lumière brothers to AI-driven tools, storytelling has never stopped evolving—and neither have we.
                  </p>
                  
                  <p className="text-lg leading-relaxed">
                    You shouldn't trust us just because we've won Cannes Lions, Clios, and D&ADs, or crafted campaigns for brands like Nike, Apple, BMW, Amazon, and Coca-Cola.
                  </p>
                  
                  <p className="text-lg leading-relaxed">
                    Or because we've collaborated with visionary directors, legendary cinematographers, iconic photographers, and Oscar-winning editors.
                  </p>
                  
                  <p className="text-lg leading-relaxed">
                    Or because we've built and led agencies, launched global studios, produced Sundance films, and developed emerging talent alongside the likes of Wim Wenders and Paul Schrader.
                  </p>
                  
                  <p className="text-lg leading-relaxed font-medium">
                    You should trust us because we believe storytelling is in constant motion—from cave walls to iPhones. The tools change, but the purpose doesn't.
                  </p>
                  
                  <p className="text-lg leading-relaxed">
                    At Distinkt.co, we bring decades of high-level experience into the AI era—connecting bold brands with exceptional Creative Partners. Directors, photographers, editors, creators. All curated. No hype. Just story.
                  </p>
                </div>
              </div>

              {/* Additional sections with alternating backgrounds */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="bg-white rounded-lg p-8 shadow-xl">
                  <h3 className="text-xl font-bold mb-4 text-black">Our Mission</h3>
                  <p className="text-black leading-relaxed">
                    To revolutionize creative matchmaking by connecting visionary Creative Partners with forward-thinking 
                    brands through intelligent technology and deep industry expertise.
                  </p>
                </div>
                
                <div className="bg-black rounded-lg p-8 shadow-xl">
                  <h3 className="text-xl font-bold mb-4 text-white">Our Vision</h3>
                  <p className="text-white leading-relaxed">
                    A future where every creative project finds its perfect Creative Partner match, fostering 
                    authentic storytelling that resonates across cultures and generations.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}