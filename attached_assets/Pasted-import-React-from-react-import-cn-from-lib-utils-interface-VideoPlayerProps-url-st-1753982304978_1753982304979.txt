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
  embedType?: 'native' | 'iframely'; // Specify embed type
}

export function VideoPlayer({ 
  url, 
  title = "Portfolio video", 
  className,
  autoplay = false,
  muted = true,
  controls = true,
  embedCode,
  embedType = 'native'
}: VideoPlayerProps) {
  const [embedUrl, setEmbedUrl] = React.useState<string>('');
  const [provider, setProvider] = React.useState<'vimeo' | 'youtube' | 'tiktok' | 'iframely' | 'direct'>('direct');
  const [processedEmbed, setProcessedEmbed] = React.useState<string>('');
  const [error, setError] = React.useState<string | null>(null);
  const embedContainerRef = React.useRef<HTMLDivElement>(null);
  const scriptRef = React.useRef<HTMLScriptElement | null>(null);

  React.useEffect(() => {
    console.log('VideoPlayer props:', { 
      url, 
      embedCode: embedCode ? 'provided' : 'not provided',
      embedType 
    });
    
    if (url.includes('tiktok.com')) {
      // Check if we have Iframely embed code
      if (embedCode && embedCode.includes('iframe.ly')) {
        setProvider('iframely');
        setProcessedEmbed(embedCode);
      } else {
        setProvider('tiktok');
        
        if (embedCode) {
          // Extract blockquote if present
          const blockquoteMatch = embedCode.match(/<blockquote[^>]*>[\s\S]*?<\/blockquote>/);
          if (blockquoteMatch) {
            setProcessedEmbed(blockquoteMatch[0]);
          } else {
            setProcessedEmbed(embedCode);
          }
        } else {
          // Create minimal TikTok embed
          const videoIdMatch = url.match(/video\/(\d+)/);
          const videoId = videoIdMatch ? videoIdMatch[1] : null;
          
          if (videoId) {
            if (embedType === 'iframely') {
              // Generate Iframely iframe URL
              const iframelyUrl = `https://cdn.iframe.ly/api/iframe?app=1&url=${encodeURIComponent(url)}&key=3a195bbc8b08dac9e0b84b70e7ff5632`;
              setEmbedUrl(iframelyUrl);
              setProvider('iframely');
            } else {
              // Native TikTok embed
              const fallbackEmbed = `<blockquote class="tiktok-embed" cite="${url}" data-video-id="${videoId}" data-embed-from="oembed" style="max-width:605px; min-width:325px;">
                <section>
                  <a target="_blank" title="TikTok Video" href="${url}">View on TikTok</a>
                </section>
              </blockquote>`;
              setProcessedEmbed(fallbackEmbed);
            }
          } else {
            setError('Invalid TikTok URL');
          }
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
  }, [url, autoplay, muted, controls, embedCode, embedType]);

  // Load scripts for embeds
  React.useEffect(() => {
    if (!embedContainerRef.current) return;

    // Clean up any existing scripts
    if (scriptRef.current) {
      scriptRef.current.remove();
      scriptRef.current = null;
    }

    if (provider === 'tiktok' && processedEmbed) {
      console.log('Processing native TikTok embed');
      
      // Set the blockquote HTML
      embedContainerRef.current.innerHTML = processedEmbed;

      // Create TikTok script with Iframely fallback
      const script = document.createElement('script');
      script.async = true;
      script.src = 'https://www.tiktok.com/embed.js';
      
      script.onerror = () => {
        console.log('TikTok script failed, loading Iframely fallback');
        const fallbackScript = document.createElement('script');
        fallbackScript.src = 'https://iframely.net/files/tiktok-embed.js';
        document.body.appendChild(fallbackScript);
      };

      scriptRef.current = script;
      
      if (embedContainerRef.current.parentNode) {
        embedContainerRef.current.parentNode.insertBefore(script, embedContainerRef.current.nextSibling);
      } else {
        document.body.appendChild(script);
      }
    } else if (provider === 'iframely' && processedEmbed) {
      console.log('Processing Iframely embed');
      
      // Set the Iframely HTML
      embedContainerRef.current.innerHTML = processedEmbed;

      // Check if we need to load Iframely script
      if (!document.querySelector('script[src*="iframe.ly/embed.js"]')) {
        const script = document.createElement('script');
        script.async = true;
        script.src = 'https://cdn.iframe.ly/embed.js';
        script.charset = 'utf-8';
        
        scriptRef.current = script;
        document.body.appendChild(script);
      }
    }

    // Cleanup function
    return () => {
      if (scriptRef.current) {
        scriptRef.current.remove();
        scriptRef.current = null;
      }
    };
  }, [provider, processedEmbed]);

  if (error) {
    return (
      <div className={cn("w-full h-full flex items-center justify-center", className)}>
        <div className="text-red-500">{error}</div>
      </div>
    );
  }

  // Iframely iframe (when no embed code provided but using iframely type)
  if (provider === 'iframely' && !processedEmbed && embedUrl) {
    return (
      <div className={cn("w-full h-full", className)}>
        <div style={{ maxWidth: '605px', margin: '0 auto' }}>
          <div style={{ left: 0, width: '100%', height: 0, position: 'relative', paddingBottom: '105%', paddingTop: '120px' }}>
            <iframe 
              src={embedUrl}
              style={{ top: 0, left: 0, width: '100%', height: '100%', position: 'absolute', border: 0 }}
              allowFullScreen
              title={title}
            />
          </div>
        </div>
      </div>
    );
  }

  // Native TikTok or Iframely with provided embed code
  if ((provider === 'tiktok' || provider === 'iframely') && processedEmbed) {
    return (
      <div className={cn("w-full h-full overflow-hidden", className)}>
        <div className="w-full h-full flex items-center justify-center">
          <div 
            ref={embedContainerRef}
            className="embed-container"
            style={{ 
              width: '100%',
              maxWidth: '605px',
              minHeight: provider === 'tiktok' ? '700px' : 'auto'
            }}
          />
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

  // YouTube and Vimeo iframes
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