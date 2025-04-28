import React from 'react';
import { Helmet } from 'react-helmet';
import { Container } from '@/components/ui/container';

export default function AboutPage() {
  return (
    <>
      <Helmet>
        <title>About Us | Distinkt</title>
      </Helmet>
      
      <Container>
        <div className="py-12 md:py-16 max-w-3xl mx-auto">
          <h1 className="text-3xl md:text-4xl font-bold mb-8 text-center">ABOUT US</h1>
          
          <div className="prose prose-lg max-w-none">
            <h2 className="text-2xl font-bold mb-6">The Evolution of Vision</h2>
            
            <p>
              From the Lumière brothers' first public screening to today's AI-driven creative landscape, 
              the art of visual storytelling has undergone a remarkable transformation. Our founders have 
              been an integral part of this journey, collaborating with visionary filmmakers like David Fincher, 
              James Brooks, and Cameron Crowe alongside master cinematographers such as Darius Khondji, 
              Janusz Kaminski, and Phedon Papamichael.
            </p>
            
            <p>
              This rich legacy includes building pioneering digital agencies in the 1990s, earning Clio Awards 
              for groundbreaking work with Maverick Records and 20th Century Fox, and developing global production 
              networks that delivered award-winning campaigns for Toyota, Coca-Cola, Anheuser-Busch, and AT&T.
            </p>
            
            <p>
              Our evolution continued through producing feature films that premiered at Sundance and Tribeca, 
              creating innovative content for major studios like Sony Pictures and Universal, and consistently 
              embracing each technological revolution that has reshaped our industry.
            </p>
            
            <p>
              Now, with Distinkt.co, we're harnessing artificial intelligence to connect exceptional directorial 
              vision with brands that share our commitment to brave, authentic storytelling—writing the next 
              chapter in media's ongoing evolution.
            </p>
          </div>
        </div>
      </Container>
    </>
  );
}