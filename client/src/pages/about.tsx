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
            <h1 className="text-4xl md:text-5xl font-bold mb-12 text-center text-black">ABOUT DISTINKT.CO</h1>
            
            <div className="space-y-8 text-black">
              <div>
                <h2 className="text-2xl font-bold mb-6 text-black">The Evolution of Vision</h2>
                <p className="text-lg leading-relaxed mb-6">
                  From the Lumière brothers' first public screening to today's AI-driven creative landscape, 
                  the art of visual storytelling has undergone a remarkable transformation. Our founders have 
                  been an integral part of this journey, collaborating with visionary filmmakers like David Fincher, 
                  James Brooks, and Cameron Crowe alongside master cinematographers such as Darius Khondji, 
                  Janusz Kaminski, and Phedon Papamichael.
                </p>
                
                <p className="text-lg leading-relaxed mb-6">
                  This rich legacy includes building pioneering digital agencies in the 1990s, earning Clio Awards 
                  for groundbreaking work with Maverick Records and 20th Century Fox, and developing global production 
                  networks that delivered award-winning campaigns for Toyota, Coca-Cola, Anheuser-Busch, and AT&T.
                </p>
                
                <p className="text-lg leading-relaxed mb-6">
                  Our evolution continued through producing feature films that premiered at Sundance and Tribeca, 
                  creating innovative content for major studios like Sony Pictures and Universal, and consistently 
                  embracing each technological revolution that has reshaped our industry.
                </p>
                
                <p className="text-lg leading-relaxed">
                  Now, with Distinkt.co, we're harnessing artificial intelligence to connect exceptional directorial 
                  vision with brands that share our commitment to brave, authentic storytelling—writing the next 
                  chapter in media's ongoing evolution.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}