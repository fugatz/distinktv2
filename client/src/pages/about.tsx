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
                    From the Lumière brothers' first public screening to today's AI-driven creative landscape, visual storytelling has undergone a remarkable transformation. In this ever-changing world of story, we've seen and done a lot.
                  </p>
                  
                  <p className="text-lg leading-relaxed">
                    Why trust us with your brand's story? It's not just because we've spent decades working with and collaborating with visionary filmmakers like David Fincher, James Brooks, and Cameron Crowe alongside master cinematographers such as Darius Khondji, Janusz Kaminski, Phedon Papamichael, Sven Nykvist, Ed Lachman, Tak Fujimoto, Ueli Steiger, Amir Mokri, and Haskell Wexler. We've learned from masters and delivered at the highest levels.
                  </p>
                  
                  <p className="text-lg leading-relaxed">
                    Or that we've founded and helmed agencies, built pioneering digital agencies and production companies. Or that we've earned Cannes Lions and Clio Awards for groundbreaking work with Maverick Records and 20th Century Fox, while employing creative talent around the world. Our global production networks have delivered award-winning campaigns for Toyota, Coca-Cola, Anheuser-Busch, and AT&T—shooting everywhere from Prague, Czechoslovakia to Beckley, West Virginia, from Tidewater, Virginia to Calexico, California.
                  </p>
                  
                  <p className="text-lg leading-relaxed">
                    We've produced and sold feature films that premiered at Sundance and Tribeca, created innovative content for major studios like Sony Pictures and Universal, and adapted to each technological shift that has reshaped our industry.
                  </p>
                  
                  <p className="text-lg leading-relaxed">
                    It's because we understand that storytelling has always been evolving—from cave art to AI. How we tell stories is never stagnant, and neither are we.
                  </p>
                  
                  <p className="text-lg leading-relaxed">
                    At Distinkt.co, we're bringing this deep experience to the AI era. We're not tech bros hopped up on Adderall—we're seasoned producers connecting exceptional Creative Partners with brands that share our commitment to brave, authentic storytelling. We want to make it easier to find the right partner, so you can focus your efforts on great storytelling instead of finding talent or your next job.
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