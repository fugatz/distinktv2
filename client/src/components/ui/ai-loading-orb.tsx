import React from 'react';
import { cn } from '@/lib/utils';

interface AILoadingOrbProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  hue?: number; // 0-360 for hue rotation
  intensity?: 'low' | 'medium' | 'high';
  message?: string;
  className?: string;
}

const sizeMap = {
  sm: 'w-16 h-16',
  md: 'w-24 h-24', 
  lg: 'w-32 h-32',
  xl: 'w-48 h-48'
};

const intensityMap = {
  low: 'animate-pulse',
  medium: 'animate-spin',
  high: 'animate-bounce'
};

export default function AILoadingOrb({ 
  size = 'lg', 
  hue = 280, 
  intensity = 'medium',
  message = 'AI is processing...',
  className 
}: AILoadingOrbProps) {
  const sizeClass = `ai-orb-${size}`;
  const intensityClass = `ai-orb-intensity-${intensity}`;

  return (
    <div className={cn("flex flex-col items-center justify-center gap-4 p-8", className)}>
      {/* Enhanced CSS/Tailwind Animated Orb */}
      <div className="relative flex items-center justify-center">
        {/* Outer glow ring */}
        <div 
          className={cn(
            sizeMap[size],
            "absolute rounded-full opacity-30 animate-ping",
            "bg-gradient-to-r from-purple-500 via-blue-500 to-cyan-500"
          )}
          style={{ 
            filter: `hue-rotate(${hue}deg)`,
            animationDuration: intensity === 'low' ? '3s' : intensity === 'high' ? '1s' : '2s'
          }}
        />
        
        {/* Middle rotating ring */}
        <div 
          className={cn(
            sizeMap[size],
            "absolute rounded-full opacity-60 animate-spin",
            "bg-gradient-conic from-purple-500 via-blue-500 via-cyan-500 via-blue-500 to-purple-500"
          )}
          style={{
            filter: `hue-rotate(${hue}deg)`,
            animationDuration: intensity === 'low' ? '4s' : intensity === 'high' ? '1.5s' : '3s',
            maskImage: 'radial-gradient(circle, transparent 40%, black 50%, black 60%, transparent 70%)',
            WebkitMaskImage: 'radial-gradient(circle, transparent 40%, black 50%, black 60%, transparent 70%)'
          }}
        />
        
        {/* Inner orb core with enhanced effects */}
        <div 
          className={cn(
            sizeMap[size],
            "relative rounded-full overflow-hidden transform transition-transform hover:scale-105",
            "bg-gradient-radial from-purple-400/80 via-blue-500/60 to-cyan-600/40",
            "shadow-2xl shadow-purple-500/50"
          )}
          style={{ 
            filter: `hue-rotate(${hue}deg)`,
            background: `
              radial-gradient(circle at 30% 30%, 
                hsl(${280 + hue}, 70%, 65%) 0%,
                hsl(${210 + hue}, 70%, 60%) 35%,
                hsl(${180 + hue}, 70%, 55%) 70%,
                hsl(${150 + hue}, 70%, 50%) 100%
              )
            `
          }}
        >
          {/* Enhanced noise texture overlay */}
          <div 
            className="absolute inset-0 opacity-40 mix-blend-overlay animate-pulse"
            style={{
              background: `
                radial-gradient(circle at 20% 30%, rgba(255,255,255,0.4) 0%, transparent 40%),
                radial-gradient(circle at 80% 20%, rgba(255,255,255,0.3) 0%, transparent 30%),
                radial-gradient(circle at 60% 80%, rgba(255,255,255,0.5) 0%, transparent 50%)
              `,
              animationDuration: intensity === 'low' ? '3s' : intensity === 'high' ? '1s' : '2s',
            }}
          />
          
          {/* Enhanced flowing energy streams */}
          <div 
            className="absolute inset-0 opacity-70 animate-spin"
            style={{
              background: `
                conic-gradient(
                  from 0deg,
                  transparent 0deg,
                  hsla(${280 + hue}, 70%, 65%, 0.6) 60deg,
                  hsla(${210 + hue}, 70%, 70%, 0.8) 120deg,
                  hsla(${180 + hue}, 70%, 65%, 0.6) 180deg,
                  transparent 240deg,
                  transparent 360deg
                )
              `,
              animationDuration: intensity === 'low' ? '5s' : intensity === 'high' ? '2s' : '4s',
              animationDirection: 'reverse'
            }}
          />
          
          {/* Central bright core with shimmer */}
          <div 
            className="absolute inset-3 rounded-full bg-gradient-to-br from-white/50 to-transparent animate-pulse"
            style={{ 
              animationDuration: intensity === 'low' ? '2s' : intensity === 'high' ? '0.8s' : '1.5s',
              background: `
                radial-gradient(circle at 40% 40%, 
                  rgba(255, 255, 255, 0.6) 0%, 
                  rgba(255, 255, 255, 0.2) 40%, 
                  transparent 70%
                )
              `
            }}
          />
        </div>

        {/* Enhanced floating particles */}
        <div className="absolute inset-0 pointer-events-none">
          {[...Array(8)].map((_, i) => (
            <div
              key={i}
              className="absolute w-1 h-1 rounded-full bg-white/80 animate-bounce"
              style={{
                left: `${15 + (i * 10)}%`,
                top: `${10 + (i * 8)}%`,
                animationDuration: intensity === 'low' ? '3s' : intensity === 'high' ? '1s' : '2s',
                animationDelay: `${i * 0.2}s`,
                transform: `rotate(${i * 45}deg) translateY(-${size === 'xl' ? '100px' : size === 'lg' ? '70px' : size === 'md' ? '50px' : '35px'})`,
                filter: `hue-rotate(${hue}deg)`,
                boxShadow: `0 0 4px hsla(${280 + hue}, 70%, 70%, 0.8)`
              }}
            />
          ))}
        </div>
      </div>

      {/* Loading message */}
      {message && (
        <div className="text-center space-y-2">
          <p className="text-lg font-medium text-foreground animate-pulse">
            {message}
          </p>
          <div className="flex justify-center gap-1">
            {[...Array(3)].map((_, i) => (
              <div
                key={i}
                className="w-2 h-2 rounded-full bg-purple-500 animate-bounce"
                style={{
                  animationDelay: `${i * 0.15}s`,
                  animationDuration: '0.6s',
                  filter: `hue-rotate(${hue}deg)`
                }}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// Utility component for inline usage
export function AILoadingInline({ 
  size = 'sm', 
  className 
}: Pick<AILoadingOrbProps, 'size' | 'className'>) {
  return (
    <div className={cn("inline-flex items-center gap-2", className)}>
      <div className="relative">
        <div 
          className={cn(
            sizeMap[size],
            "rounded-full bg-gradient-conic from-purple-500 via-blue-500 to-cyan-500 animate-spin opacity-80"
          )}
          style={{ animationDuration: '2s' }}
        />
        <div 
          className={cn(
            sizeMap[size],
            "absolute inset-1 rounded-full bg-gradient-radial from-purple-400/60 to-blue-600/40"
          )}
        />
      </div>
      <span className="text-sm text-muted-foreground animate-pulse">
        AI Processing...
      </span>
    </div>
  );
}