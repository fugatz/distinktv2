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
                <h2 className="text-2xl lg:text-3xl font-bold mb-8 text-white">The Evolution of Story</h2>
                <div className="space-y-6 text-white">
                  <p className="text-lg leading-relaxed">
                    From the Lumière brothers' first screening to the AI-driven tools reshaping creativity today, visual storytelling has never stopped evolving—and neither have we.
                  </p>
                  
                  <p className="text-lg leading-relaxed font-medium">
                    So why trust us with your brand's story?
                  </p>
                  
                  <p className="text-lg leading-relaxed">
                    It shouldn't be because we've won Cannes Lions, Clios, D&ADs, while producing award-winning campaigns for brands like Adidas, Nike, Apple, BMW, Amazon, Coca-Cola, Warner Bros., Halo 5, Microsoft, Honda, AB InBev, and Chase—or created groundbreaking branded entertainment for Mountain Dew and Regal Cinemas.
                  </p>
                  
                  <p className="text-lg leading-relaxed">
                    Or because we've spent decades collaborating with visionary directors like David Fincher, James L. Brooks, and Cameron Crowe—legendary cinematographers like Darius Khondji, Janusz Kamiński, Phedon Papamichael, Sven Nykvist, Ed Lachman, Tak Fujimoto, Ueli Steiger, Amir Mokri, and Haskell Wexler—master photographers like Annie Leibovitz, Gregory Crewdson, and David LaChapelle—and award-winning editors like Walter Murch, Thelma Schoonmaker, and Angus Wall. We've learned from the best and delivered at the highest levels.
                  </p>
                  
                  <p className="text-lg leading-relaxed">
                    It's not just because we've founded and led ad agencies and production companies, or pioneered social-first, multi-discipline studios that embrace global talent—from directors and photographers to editors and digital creators. Or because we've scaled companies into international networks—launching offices in São Paulo, Moscow, Prague, Stockholm, Shanghai, Tokyo, Paris, Berlin, London, and Los Angeles—serving clients across entertainment, advertising, music, and the arts.
                  </p>
                  
                  <p className="text-lg leading-relaxed">
                    Or even because we've launched platforms to develop emerging directors, photographers, and creators, working alongside storytellers like Wim Wenders, Colin Firth, Paul Schrader, and Bill Pullman. We've produced and sold feature films that premiered at Sundance and Tribeca. And with every technological shift—from film to digital, from broadcast to social—we've stayed ahead of the curve.
                  </p>
                  
                  <p className="text-lg leading-relaxed font-medium">
                    No—you should trust us because we believe storytelling is always in motion—from cave walls to iPhone screens. The medium changes, but the mission doesn't.
                  </p>
                  
                  <p className="text-lg leading-relaxed">
                    At Distinkt.co, we bring this belief—and a deep well of experience—into the AI era. We're not tech bros hopped up on hype. We're seasoned producers connecting exceptional Creative Partners—directors, photographers, editors, and creators—with brands that believe in bold, honest storytelling. Our platform makes it easier to find the right creative match—so you can spend less time searching, and more time telling stories that matter.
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