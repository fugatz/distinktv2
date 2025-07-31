import React from 'react';
import { cn } from '@/lib/utils';

interface VideoPlayerProps {
  url: string;
  title?: string;
  className?: string;
  autoplay?: boolean;
  muted?: boolean;
  controls?: boolean;
  embedCode?: string; // Pre-fetched embed HTML for platforms like TikTok
}

export function VideoPlayer({ 
  url, 
  title = "Portfolio video", 
  className,
  autoplay = false,
  muted = true,
  controls = true,
  embedCode
}: VideoPlayerProps) {
  const [embedUrl, setEmbedUrl] = React.useState<string>('');
  const [provider, setProvider] = React.useState<'vimeo' | 'youtube' | 'tiktok' | 'direct'>('direct');
  const [tiktokEmbed, setTiktokEmbed] = React.useState<string>('');
  const tiktokRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    console.log('VideoPlayer props:', { url, embedCode: embedCode ? embedCode.substring(0, 100) + '...' : null });
    
    // Parse video URL and generate proper embed URL
    if (url.includes('tiktok.com')) {
      // Use pre-fetched embed code if available, otherwise fetch it
      if (embedCode) {
        console.log('Using pre-fetched embedCode for TikTok');
        setTiktokEmbed(embedCode);
        setProvider('tiktok');
      } else {
        // Handle TikTok URLs by fetching oEmbed data
        const fetchTiktokEmbed = async () => {
          try {
            const response = await fetch(`https://www.tiktok.com/oembed?url=${encodeURIComponent(url)}`);
            const data = await response.json();
            setTiktokEmbed(data.html);
            setProvider('tiktok');
          } catch (error) {
            console.error('Failed to fetch TikTok embed:', error);
            // Fallback to direct embed attempt
            setEmbedUrl(url);
            setProvider('direct');
          }
        };
        fetchTiktokEmbed();
      }
    } else if (url.includes('vimeo.com')) {
      const vimeoId = url.match(/vimeo\.com\/(\d+)/)?.[1];
      if (vimeoId) {
        const params = new URLSearchParams({
          autoplay: autoplay ? '1' : '0',
          muted: muted ? '1' : '0',
          controls: controls ? '1' : '0',
          title: '0',
          byline: '0',
          portrait: '0'
        });
        setEmbedUrl(`https://player.vimeo.com/video/${vimeoId}?${params.toString()}`);
        setProvider('vimeo');
      }
    } else if (url.includes('youtube.com') || url.includes('youtu.be')) {
      const youtubeId = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&\n?#]+)/)?.[1];
      if (youtubeId) {
        const params = new URLSearchParams({
          autoplay: autoplay ? '1' : '0',
          mute: muted ? '1' : '0',
          controls: controls ? '1' : '0',
          rel: '0',
          modestbranding: '1'
        });
        setEmbedUrl(`https://www.youtube-nocookie.com/embed/${youtubeId}?${params.toString()}`);
        setProvider('youtube');
      }
    } else {
      // Direct video URL
      setEmbedUrl(url);
      setProvider('direct');
    }
  }, [url, autoplay, muted, controls]);

  // Load TikTok embed script and process embeds (must be outside conditional to maintain hooks order)
  React.useEffect(() => {
    if (provider === 'tiktok' && tiktokEmbed && tiktokRef.current) {
      console.log('Processing TikTok embed with DOM element');
      
      // Function to process TikTok embeds
      const processEmbed = () => {
        try {
          // Remove existing scripts to ensure fresh load
          const existingScripts = document.querySelectorAll('script[src*="tiktok.com"], script[src*="iframely.net"]');
          existingScripts.forEach(script => script.remove());
          
          // Load TikTok embed script
          const script = document.createElement('script');
          script.async = true;
          script.src = 'https://www.tiktok.com/embed.js';
          script.onload = () => {
            console.log('TikTok script loaded successfully');
            // Try to trigger embed processing
            if ((window as any).tiktok && (window as any).tiktok.embed) {
              (window as any).tiktok.embed.process();
            }
          };
          script.onerror = () => {
            console.log('TikTok script failed, trying alternative approach...');
            // Try to manually trigger embed processing
            setTimeout(() => {
              const event = new Event('DOMContentLoaded');
              document.dispatchEvent(event);
            }, 500);
          };
          document.head.appendChild(script);
        } catch (error) {
          console.error('Error processing TikTok embed:', error);
        }
      };
      
      // Process embed after a short delay to ensure DOM is ready
      setTimeout(processEmbed, 200);
    }
  }, [provider, tiktokEmbed]);

  if (provider === 'tiktok') {
    console.log('TikTok provider rendering, tiktokEmbed length:', tiktokEmbed ? tiktokEmbed.length : 0);
    console.log('TikTok embedCode preview:', tiktokEmbed ? tiktokEmbed.substring(0, 200) : 'None');
    
    return (
      <div className={cn("w-full h-full", className)}>
        {tiktokEmbed ? (
          <div className="w-full h-full">
            {/* Use the embed HTML with proper script processing */}
            <div 
              ref={tiktokRef}
              dangerouslySetInnerHTML={{ __html: tiktokEmbed }}
              className="w-full h-full flex items-center justify-center"
              style={{ minHeight: '400px' }}
            />
          </div>
        ) : (
          <div className="w-full h-full flex items-center justify-center text-gray-500">
            Loading TikTok video...
          </div>
        )}
      </div>
    );
  }

  if (provider === 'direct') {
    return (
      <video
        src={embedUrl}
        className={cn("w-full h-full object-cover", className)}
        autoPlay={autoplay}
        muted={muted}
        controls={controls}
        playsInline
      />
    );
  }

  return (
    <iframe
      src={embedUrl}
      title={title}
      className={cn("w-full h-full", className)}
      frameBorder="0"
      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
      allowFullScreen
      loading="lazy"
    />
  );
}