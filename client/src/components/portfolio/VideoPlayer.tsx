import React from 'react';
import { cn } from '@/lib/utils';

// TikTok global object declarations
declare global {
  interface Window {
    TikTok?: {
      Embed?: {
        render(): void;
      };
    };
    tiktok?: {
      embed?: {
        process(): void;
      };
    };
  }
}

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
  const [isLoading, setIsLoading] = React.useState(false);
  const [error, setError] = React.useState<string>('');
  const tiktokRef = React.useRef<HTMLDivElement>(null);
  const scriptLoadedRef = React.useRef<boolean>(false);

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

  // Enhanced TikTok embed with proper timing and API usage
  React.useEffect(() => {
    if (provider === 'tiktok' && tiktokEmbed && tiktokRef.current) {
      console.log('Loading TikTok embed with proper timing...');
      setIsLoading(true);
      setError('');
      
      // Function to create fallback embed if oEmbed is not available
      const createFallbackEmbed = (videoUrl: string): string => {
        const videoIdMatch = videoUrl.match(/\/video\/(\d+)/);
        const videoId = videoIdMatch ? videoIdMatch[1] : '';
        const usernameMatch = videoUrl.match(/@([^/]+)/);
        const username = usernameMatch ? usernameMatch[1] : 'tiktok';
        
        return `
          <blockquote class="tiktok-embed" cite="${videoUrl}" data-video-id="${videoId}" style="max-width: 605px; min-width: 325px;">
            <section>
              <a target="_blank" title="@${username}" href="https://www.tiktok.com/@${username}">@${username}</a>
              <p>Watch this video on TikTok</p>
              <a target="_blank" title="♬ original sound" href="${videoUrl}">♬ original sound</a>
            </section>
          </blockquote>
        `;
      };
      
      // Set the embed HTML first
      const currentRef = tiktokRef.current;
      if (currentRef) {
        // Use provided embed or create fallback
        const embedHtml = tiktokEmbed || createFallbackEmbed(url);
        currentRef.innerHTML = embedHtml;
        
        // Function to load and process TikTok script
        const loadTikTokScript = () => {
          if (scriptLoadedRef.current) {
            console.log('TikTok script already loaded, processing embeds...');
            processTikTokEmbeds();
            return;
          }
          
          // Check if script is already in DOM
          const existingScript = document.querySelector('script[src*="tiktok.com/embed.js"]');
          if (existingScript) {
            scriptLoadedRef.current = true;
            processTikTokEmbeds();
            return;
          }
          
          // Create and load the TikTok embed script
          const script = document.createElement('script');
          script.async = true;
          script.crossOrigin = 'anonymous';
          script.src = 'https://www.tiktok.com/embed.js';
          
          script.onload = () => {
            console.log('✅ TikTok embed script loaded successfully');
            scriptLoadedRef.current = true;
            setTimeout(processTikTokEmbeds, 500); // Give script time to initialize
          };
          
          script.onerror = (error) => {
            console.error('❌ Failed to load TikTok embed script:', error);
            setError('Failed to load TikTok player');
            setIsLoading(false);
          };
          
          // Append to body (TikTok's preferred location)
          document.body.appendChild(script);
          console.log('TikTok script element added to body');
        };
        
        // Function to process TikTok embeds using correct API
        const processTikTokEmbeds = () => {
          try {
            console.log('Processing TikTok embeds with multiple methods...');
            
            // Method 1: Use window.TikTok.Embed.render()
            if (window.TikTok && window.TikTok.Embed && window.TikTok.Embed.render) {
              console.log('Using TikTok.Embed.render()');
              window.TikTok.Embed.render();
              setIsLoading(false);
              return;
            }
            
            // Method 2: Use window.tiktok.embed.process()
            if (window.tiktok && window.tiktok.embed && window.tiktok.embed.process) {
              console.log('Using tiktok.embed.process()');
              window.tiktok.embed.process();
              setIsLoading(false);
              return;
            }
            
            // Method 3: Dispatch DOMContentLoaded event
            console.log('Fallback: Dispatching DOMContentLoaded event');
            const event = new Event('DOMContentLoaded', { bubbles: true, cancelable: true });
            document.dispatchEvent(event);
            
            setTimeout(() => setIsLoading(false), 2000);
            
          } catch (error) {
            console.error('Error processing TikTok embeds:', error);
            setError('Error loading TikTok video');
            setIsLoading(false);
          }
        };
        
        // Load script after DOM is ready
        setTimeout(loadTikTokScript, 200);
      }
      
      // Cleanup function
      return () => {
        if (currentRef) {
          currentRef.innerHTML = '';
        }
      };
    }
  }, [provider, tiktokEmbed, url]);

  if (provider === 'tiktok') {
    console.log('TikTok provider rendering, tiktokEmbed length:', tiktokEmbed ? tiktokEmbed.length : 0);
    
    return (
      <div className={cn("w-full h-full", className)}>
        <div className="w-full h-full flex items-center justify-center">
          {error ? (
            <div className="text-center p-6">
              <div className="text-red-500 mb-2">⚠️ {error}</div>
              <a 
                href={url} 
                target="_blank" 
                rel="noopener noreferrer"
                className="text-blue-600 hover:text-blue-800 underline"
              >
                View on TikTok
              </a>
            </div>
          ) : (
            <div className="w-full max-w-md relative">
              {isLoading && (
                <div className="absolute inset-0 flex items-center justify-center bg-white bg-opacity-75 z-10">
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 border-2 border-pink-500 border-t-transparent rounded-full animate-spin"></div>
                    Loading TikTok video...
                  </div>
                </div>
              )}
              {/* TikTok embed container */}
              <div 
                ref={tiktokRef}
                className="w-full"
                style={{ 
                  minHeight: '600px', // TikTok videos are tall
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              />
            </div>
          )}
        </div>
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