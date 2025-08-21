import React from 'react';
import { cn } from '@/lib/utils';
import DOMPurify from 'isomorphic-dompurify';

// Mave Player Component
interface MavePlayerProps {
  embed: string;
  autoplay?: boolean;
  muted?: boolean;
  controls?: boolean;
  color?: string;
  className?: string;
}

function MavePlayer({
  embed,
  autoplay = false,
  muted = true,
  controls = true,
  color = "#0d9488",
  className
}: MavePlayerProps) {
  const [ready, setReady] = React.useState(false);

  React.useEffect(() => {
    let canceled = false;
    (async () => {
      try {
        // Load the web component only in the browser
        // @ts-ignore: Dynamic import of ESM web component
        await import("https://cdn.video-dns.com/npm/@maveio/components/+esm");
        if (!canceled) setReady(true);
      } catch (e) {
        console.error("Mave load failed", e);
      }
    })();
    return () => { canceled = true; };
  }, []);

  if (!ready) {
    return (
      <div 
        style={{ aspectRatio: "16/9", width: "100%", background: "#eee", borderRadius: 12 }} 
        className={cn("flex items-center justify-center text-gray-500", className)}
      >
        Loading Mave player...
      </div>
    );
  }

  // @ts-ignore: custom element provided by the ESM above
  return React.createElement('mave-player', {
    embed,
    autoplay,
    muted,
    controls,
    color,
    className,
    style: { width: "100%", maxWidth: 960, margin: "0 auto", borderRadius: 12, overflow: "hidden" }
  });
}

interface VideoPlayerProps {
  url: string;
  title?: string;
  className?: string;
  autoplay?: boolean;
  muted?: boolean;
  controls?: boolean;
  embedCode?: string;
  iframelyKey?: string; // Optional Iframely API key (use environment variable in production)
}

export function VideoPlayer({ 
  url, 
  title = "Portfolio video", 
  className,
  autoplay = false,
  muted = true,
  controls = true,
  embedCode,
  iframelyKey = import.meta.env.VITE_IFRAMELY_API_KEY || '' // Use environment variable
}: VideoPlayerProps) {
  const [embedUrl, setEmbedUrl] = React.useState<string>('');
  const [provider, setProvider] = React.useState<'vimeo' | 'youtube' | 'tiktok-iframely' | 'tiktok-native' | 'mave' | 'direct'>('direct');
  const [processedEmbed, setProcessedEmbed] = React.useState<string>('');
  const [maveEmbedId, setMaveEmbedId] = React.useState<string>('');
  const embedContainerRef = React.useRef<HTMLDivElement>(null);

  // Enhanced URL validation function with strict security
  const isValidVideoUrl = (url: string): boolean => {
    try {
      const urlObj = new URL(url);
      const allowedDomains = [
        'player.vimeo.com',
        'www.youtube-nocookie.com', 
        'cdn.iframe.ly',
        'iframe.ly',
        'cdn.video-dns.com',
        'space-*.video-dns.com'
      ];
      
      // Additional security: check protocol is HTTPS
      if (urlObj.protocol !== 'https:') {
        return false;
      }
      
      // Check against allowed domains
      return allowedDomains.some(domain => urlObj.hostname === domain || urlObj.hostname.endsWith(`.${domain}`));
    } catch {
      return false;
    }
  };

  React.useEffect(() => {
    console.log('VideoPlayer processing URL: [URL REDACTED FOR SECURITY]');
    
    // Validate that we have an API key for TikTok
    if (url.includes('tiktok.com') && !iframelyKey) {
      console.warn('TikTok videos require VITE_IFRAMELY_API_KEY environment variable');
      setProvider('direct');
      return;
    }
    
    if (url.includes('tiktok.com')) {
      // If embed code is provided and contains iframe.ly, sanitize and use it
      if (embedCode && embedCode.includes('iframe.ly')) {
        console.log('Using provided Iframely embed code');
        setProvider('tiktok-iframely');
        // Sanitize the embed code to prevent XSS
        const sanitizedEmbed = DOMPurify.sanitize(embedCode, { 
          ALLOWED_TAGS: ['iframe', 'div', 'script'],
          ALLOWED_ATTR: ['src', 'width', 'height', 'frameborder', 'allowfullscreen', 'style', 'data-iframely-url']
        });
        setProcessedEmbed(sanitizedEmbed);
      } else {
        // Generate Iframely iframe URL for TikTok
        console.log('Generating Iframely URL for TikTok');
        const iframelyUrl = `https://cdn.iframe.ly/api/iframe?app=1&url=${encodeURIComponent(url)}&key=${iframelyKey}`;
        setEmbedUrl(iframelyUrl);
        setProvider('tiktok-iframely');
      }
    } else if (url.includes('mave.io') || url.includes('video-dns.com')) {
      // Handle Mave videos - extract embed ID from various URL formats
      let embedId = '';
      
      // Format: https://player.mave.io/NHraaE7qYl
      // Format: https://space-123.video-dns.com/v/NHraaE7qYl
      // Format: https://cdn.video-dns.com/embed/NHraaE7qYl
      const maveMatch = url.match(/(?:player\.mave\.io\/|video-dns\.com\/(?:v\/|embed\/)?)([A-Za-z0-9_-]+)/);
      
      if (maveMatch && maveMatch[1]) {
        embedId = maveMatch[1];
        console.log('Detected Mave video with embed ID:', embedId);
        setMaveEmbedId(embedId);
        setProvider('mave');
      } else {
        console.warn('Could not extract Mave embed ID from URL:', url);
        setProvider('direct');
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
      // For direct videos, validate URL before setting
      if (isValidVideoUrl(url) || url.startsWith('/api/')) {
        setEmbedUrl(url);
        setProvider('direct');
      } else {
        console.error('Invalid direct video URL provided');
        setProvider('direct');
        setEmbedUrl(''); // Clear unsafe URL
      }
    }
  }, [url, embedCode, iframelyKey, autoplay, muted, controls]);

  // Handle embed code injection with strict security controls
  React.useEffect(() => {
    if (provider === 'tiktok-iframely' && processedEmbed && embedContainerRef.current) {
      console.log('Processing Iframely embed with security validation');
      
      // Security: Clear container first and remove all children safely
      while (embedContainerRef.current.firstChild) {
        embedContainerRef.current.removeChild(embedContainerRef.current.firstChild);
      }
      
      // Security: Use DOMParser instead of innerHTML to prevent XSS
      const parser = new DOMParser();
      const doc = parser.parseFromString(processedEmbed, 'text/html');
      
      // Only process iframe elements with strict validation
      const iframes = doc.querySelectorAll('iframe');
      iframes.forEach(iframe => {
        const src = iframe.getAttribute('src');
        // Strict validation: only allow trusted Iframely domains
        if (src && (src.startsWith('https://cdn.iframe.ly/') || src.startsWith('https://iframe.ly/'))) {
          // Create new iframe with controlled attributes
          const newIframe = document.createElement('iframe');
          newIframe.src = src;
          newIframe.title = iframe.getAttribute('title') || 'Video content';
          newIframe.style.width = '100%';
          newIframe.style.height = '100%';
          newIframe.style.border = '0';
          newIframe.setAttribute('allowfullscreen', '');
          newIframe.setAttribute('loading', 'lazy');
          newIframe.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-presentation');
          embedContainerRef.current?.appendChild(newIframe);
        }
      });
      
      // SECURITY: Removed automatic script injection for better security
      // Third-party scripts should be loaded through secure, controlled methods
    }
  }, [provider, processedEmbed]);

  // Render Iframely iframe directly (when generating URL)
  if (provider === 'tiktok-iframely' && !processedEmbed && embedUrl) {
    // Validate the embed URL before rendering
    if (!isValidVideoUrl(embedUrl)) {
      console.error('Invalid or unsafe embed URL:', embedUrl);
      return (
        <div className={cn("w-full h-full flex items-center justify-center text-gray-500", className)}>
          Video unavailable - invalid URL
        </div>
      );
    }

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
              sandbox="allow-scripts allow-same-origin allow-presentation"
            />
          </div>
        </div>
      </div>
    );
  }

  // Render Mave player
  if (provider === 'mave' && maveEmbedId) {
    return (
      <div className={cn("w-full h-full", className)}>
        <MavePlayer
          embed={maveEmbedId}
          autoplay={autoplay}
          muted={muted}
          controls={controls}
          className="w-full h-full"
        />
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

  // Direct video files with security validation
  if (provider === 'direct') {
    // Security: Don't render video if URL is empty or invalid
    if (!embedUrl) {
      return (
        <div className={cn("w-full h-full flex items-center justify-center text-gray-500", className)}>
          Video unavailable
        </div>
      );
    }
    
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

  // YouTube and Vimeo iframes with security validation
  if (!isValidVideoUrl(embedUrl)) {
    console.error('Invalid or unsafe video URL:', embedUrl);
    return (
      <div className={cn("w-full h-full flex items-center justify-center text-gray-500", className)}>
        Video unavailable - invalid URL
      </div>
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
      sandbox="allow-scripts allow-same-origin allow-presentation"
    />
  );
}