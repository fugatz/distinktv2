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
  const [error, setError] = React.useState<string | null>(null);
  const tiktokContainerRef = React.useRef<HTMLDivElement>(null);
  const scriptRef = React.useRef<HTMLScriptElement | null>(null);

  React.useEffect(() => {
    console.log('VideoPlayer props:', { url, embedCode: embedCode ? 'provided' : 'not provided' });
    
    if (url.includes('tiktok.com')) {
      setProvider('tiktok');
      
      if (embedCode) {
        console.log('Using pre-fetched embedCode for TikTok');
        // Extract just the blockquote portion if the embedCode includes script tags
        const blockquoteMatch = embedCode.match(/<blockquote[^>]*>[\s\S]*?<\/blockquote>/);
        if (blockquoteMatch) {
          setTiktokEmbed(blockquoteMatch[0]);
        } else {
          setTiktokEmbed(embedCode);
        }
      } else {
        // Create a minimal embed structure based on the working example
        const videoIdMatch = url.match(/video\/(\d+)/);
        const videoId = videoIdMatch ? videoIdMatch[1] : null;
        
        if (videoId) {
          // Create embed structure matching the working example
          const fallbackEmbed = `<blockquote class="tiktok-embed" cite="${url}" data-video-id="${videoId}" data-embed-from="oembed" style="max-width:605px; min-width:325px;">
            <section>
              <a target="_blank" title="TikTok Video" href="${url}">View on TikTok</a>
            </section>
          </blockquote>`;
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
      
      // Clean up any existing scripts
      if (scriptRef.current) {
        scriptRef.current.remove();
        scriptRef.current = null;
      }

      // Set the blockquote HTML
      tiktokContainerRef.current.innerHTML = tiktokEmbed;

      // Create and append the script exactly like the working example
      const script = document.createElement('script');
      script.async = true;
      script.src = 'https://www.tiktok.com/embed.js';
      
      // Add the fallback onerror handler from the working example
      script.onerror = () => {
        console.log('TikTok script failed, loading Iframely fallback');
        const fallbackScript = document.createElement('script');
        fallbackScript.src = 'https://iframely.net/files/tiktok-embed.js';
        document.body.appendChild(fallbackScript);
      };

      // Store reference for cleanup
      scriptRef.current = script;
      
      // Append script immediately after the container (like in the working example)
      if (tiktokContainerRef.current.parentNode) {
        tiktokContainerRef.current.parentNode.insertBefore(script, tiktokContainerRef.current.nextSibling);
      } else {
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
  }, [provider, tiktokEmbed]);

  if (error) {
    return (
      <div className={cn("w-full h-full flex items-center justify-center", className)}>
        <div className="text-red-500">{error}</div>
      </div>
    );
  }

  if (provider === 'tiktok') {
    return (
      <div className={cn("w-full h-full overflow-hidden", className)}>
        <div className="w-full h-full flex items-center justify-center">
          <div 
            ref={tiktokContainerRef}
            className="tiktok-embed-container"
            style={{ 
              width: '100%',
              maxWidth: '605px',
              minHeight: '700px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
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