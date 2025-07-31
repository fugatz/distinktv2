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
  iframelyKey?: string; // Optional Iframely API key
}

export function VideoPlayer({ 
  url, 
  title = "Portfolio video", 
  className,
  autoplay = false,
  muted = true,
  controls = true,
  embedCode,
  iframelyKey = '3a195bbc8b08dac9e0b84b70e7ff5632' // Default key from your example
}: VideoPlayerProps) {
  const [embedUrl, setEmbedUrl] = React.useState<string>('');
  const [provider, setProvider] = React.useState<'vimeo' | 'youtube' | 'tiktok-iframely' | 'tiktok-native' | 'direct'>('direct');
  const [processedEmbed, setProcessedEmbed] = React.useState<string>('');
  const embedContainerRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    console.log('VideoPlayer processing URL:', url);
    
    if (url.includes('tiktok.com')) {
      // If embed code is provided and contains iframe.ly, use it directly
      if (embedCode && embedCode.includes('iframe.ly')) {
        console.log('Using provided Iframely embed code');
        setProvider('tiktok-iframely');
        setProcessedEmbed(embedCode);
      } else {
        // Generate Iframely iframe URL for TikTok
        console.log('Generating Iframely URL for TikTok');
        const iframelyUrl = `https://cdn.iframe.ly/api/iframe?app=1&url=${encodeURIComponent(url)}&key=${iframelyKey}`;
        setEmbedUrl(iframelyUrl);
        setProvider('tiktok-iframely');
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
  }, [url, embedCode, iframelyKey, autoplay, muted, controls]);

  // Handle embed code injection
  React.useEffect(() => {
    if (provider === 'tiktok-iframely' && processedEmbed && embedContainerRef.current) {
      console.log('Injecting Iframely embed HTML');
      embedContainerRef.current.innerHTML = processedEmbed;
      
      // Load Iframely script if not already loaded
      if (!document.querySelector('script[src*="iframe.ly/embed.js"]')) {
        const script = document.createElement('script');
        script.async = true;
        script.src = 'https://cdn.iframe.ly/embed.js';
        script.charset = 'utf-8';
        document.body.appendChild(script);
      }
    }
  }, [provider, processedEmbed]);

  // Render Iframely iframe directly (when generating URL)
  if (provider === 'tiktok-iframely' && !processedEmbed && embedUrl) {
    return (
      <div className={cn("w-full h-full", className)}>
        <div style={{ maxWidth: '605px', width: '100%', margin: '0 auto' }}>
          <div style={{ 
            left: 0, 
            width: '100%', 
            height: 0, 
            position: 'relative', 
            paddingBottom: '105%', 
            paddingTop: '120px' 
          }}>
            <iframe 
              src={embedUrl}
              style={{ 
                top: 0, 
                left: 0, 
                width: '100%', 
                height: '100%', 
                position: 'absolute', 
                border: 0 
              }}
              allowFullScreen
              title={title}
              loading="lazy"
            />
          </div>
        </div>
      </div>
    );
  }

  // Render injected embed code
  if (provider === 'tiktok-iframely' && processedEmbed) {
    return (
      <div className={cn("w-full h-full", className)}>
        <div 
          ref={embedContainerRef}
          className="w-full h-full flex items-center justify-center"
        />
      </div>
    );
  }

  // Direct video files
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