import React from 'react';
import { cn } from '@/lib/utils';

interface VideoPlayerProps {
  url: string;
  title?: string;
  className?: string;
  autoplay?: boolean;
  muted?: boolean;
  controls?: boolean;
  embedCode?: string;
}

declare global {
  interface Window {
    TikTok?: {
      Embed?: {
        render: () => void;
      };
    };
  }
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
  const [error, setError] = React.useState<string | null>(null);
  const tiktokContainerRef = React.useRef<HTMLDivElement>(null);
  const scriptLoadedRef = React.useRef(false);

  React.useEffect(() => {
    console.log('VideoPlayer props:', { url, embedCode: embedCode ? 'provided' : 'not provided' });
    
    if (url.includes('tiktok.com')) {
      setProvider('tiktok');
      
      if (embedCode) {
        console.log('Using pre-fetched embedCode for TikTok');
        setTiktokEmbed(embedCode);
      } else {
        // Extract video ID from TikTok URL
        const videoIdMatch = url.match(/video\/(\d+)/);
        const videoId = videoIdMatch ? videoIdMatch[1] : null;
        
        if (videoId) {
          // Create a simple embed structure if we can't fetch from oEmbed
          const fallbackEmbed = `
            <blockquote class="tiktok-embed" 
              cite="${url}" 
              data-video-id="${videoId}" 
              style="max-width: 605px; min-width: 325px;">
              <section>
                <a target="_blank" title="TikTok Video" href="${url}">View on TikTok</a>
              </section>
            </blockquote>
          `;
          setTiktokEmbed(fallbackEmbed);
        } else {
          setError('Invalid TikTok URL');
        }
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
      setEmbedUrl(url);
      setProvider('direct');
    }
  }, [url, autoplay, muted, controls, embedCode]);

  // Load and process TikTok embed
  React.useEffect(() => {
    if (provider === 'tiktok' && tiktokEmbed && tiktokContainerRef.current) {
      console.log('Processing TikTok embed');
      setIsLoading(true);
      
      const loadTikTokScript = () => {
        // Check if script is already loaded  
        if (scriptLoadedRef.current) {
          console.log('TikTok script already loaded, triggering render');
          if (window.TikTok?.Embed?.render) {
            window.TikTok.Embed.render();
            setIsLoading(false);
          }
          return;
        }

        // Remove any existing TikTok scripts to ensure fresh load
        const existingScripts = document.querySelectorAll('script[src*="tiktok.com/embed.js"]');
        existingScripts.forEach(script => script.remove());

        const script = document.createElement('script');
        script.async = true;
        script.crossOrigin = 'anonymous';
        script.src = 'https://www.tiktok.com/embed.js';
        
        script.onload = () => {
          console.log('✅ TikTok script loaded successfully');
          scriptLoadedRef.current = true;
          
          // Give TikTok script time to initialize and register its methods
          setTimeout(() => {
            if (window.TikTok?.Embed?.render) {
              console.log('🎬 Calling TikTok.Embed.render()');
              try {
                window.TikTok.Embed.render();
                setIsLoading(false);
              } catch (err) {
                console.error('Error calling TikTok.Embed.render():', err);
                setError('Failed to render TikTok video');
                setIsLoading(false);
              }
            } else {
              console.error('❌ TikTok.Embed.render not available after script load');
              console.log('Available TikTok methods:', window.TikTok);
              setError('TikTok player not available');
              setIsLoading(false);
            }
          }, 500); // Increased delay to ensure TikTok script initializes
        };
        
        script.onerror = (error) => {
          console.error('❌ Failed to load TikTok script:', error);
          setError('Failed to load TikTok video');
          setIsLoading(false);
        };

        // Append to body (TikTok's preferred location)
        document.body.appendChild(script);
        console.log('📜 TikTok script element added to body');
      };

      // Set the HTML first, then load the script
      if (tiktokContainerRef.current) {
        console.log('📝 Setting TikTok embed HTML first...');
        tiktokContainerRef.current.innerHTML = tiktokEmbed;
        
        // Load script after DOM is ready
        setTimeout(loadTikTokScript, 100);
      }
    }

    // Cleanup function
    return () => {
      if (provider === 'tiktok' && tiktokContainerRef.current) {
        tiktokContainerRef.current.innerHTML = '';
      }
    };
  }, [provider, tiktokEmbed]);

  if (error) {
    return (
      <div className={cn("w-full h-full flex items-center justify-center", className)}>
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
      </div>
    );
  }

  if (provider === 'tiktok') {
    return (
      <div className={cn("w-full h-full overflow-hidden", className)}>
        <div className="w-full h-full flex items-center justify-center">
          <div className="w-full max-w-md relative">
            {isLoading && (
              <div className="absolute inset-0 flex items-center justify-center bg-white bg-opacity-75 z-10">
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 border-2 border-pink-500 border-t-transparent rounded-full animate-spin"></div>
                  Loading TikTok video...
                </div>
              </div>
            )}
            <div 
              ref={tiktokContainerRef}
              className="tiktok-embed-container"
              style={{ 
                width: '100%',
                maxWidth: '605px',
                minHeight: '700px', // TikTok videos are tall
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            />
          </div>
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