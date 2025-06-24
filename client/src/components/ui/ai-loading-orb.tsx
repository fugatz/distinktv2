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
  const orbStyle = {
    '--hue': hue,
    filter: `hue-rotate(${hue}deg)`,
  } as React.CSSProperties;

  return (
    <div className={cn("flex flex-col items-center justify-center gap-4 p-8", className)}>
      {/* Animated Orb */}
      <div className="relative flex items-center justify-center">
        {/* Outer glow ring */}
        <div 
          className={cn(
            sizeMap[size],
            "absolute rounded-full opacity-30 animate-ping",
            "bg-gradient-to-r from-purple-500 via-blue-500 to-cyan-500"
          )}
          style={orbStyle}
        />
        
        {/* Middle rotating ring */}
        <div 
          className={cn(
            sizeMap[size],
            "absolute rounded-full opacity-60 animate-spin",
            "bg-gradient-conic from-purple-500 via-blue-500 via-cyan-500 via-blue-500 to-purple-500"
          )}
          style={{
            ...orbStyle,
            animationDuration: '3s',
            maskImage: 'radial-gradient(circle, transparent 40%, black 50%, black 60%, transparent 70%)',
            WebkitMaskImage: 'radial-gradient(circle, transparent 40%, black 50%, black 60%, transparent 70%)'
          }}
        />
        
        {/* Inner orb core */}
        <div 
          className={cn(
            sizeMap[size],
            "relative rounded-full overflow-hidden",
            "bg-gradient-radial from-purple-400/80 via-blue-500/60 to-cyan-600/40",
            "shadow-2xl shadow-purple-500/50"
          )}
          style={orbStyle}
        >
          {/* Animated noise texture overlay */}
          <div 
            className="absolute inset-0 opacity-40 mix-blend-overlay animate-pulse"
            style={{
              background: `
                radial-gradient(circle at 20% 30%, rgba(255,255,255,0.3) 0%, transparent 50%),
                radial-gradient(circle at 80% 70%, rgba(255,255,255,0.2) 0%, transparent 50%),
                radial-gradient(circle at 40% 80%, rgba(255,255,255,0.4) 0%, transparent 30%)
              `,
              animationDuration: '2s',
            }}
          />
          
          {/* Flowing energy streams */}
          <div 
            className="absolute inset-0 opacity-60 animate-spin"
            style={{
              background: `
                conic-gradient(
                  from 0deg,
                  transparent 0deg,
                  rgba(147, 51, 234, 0.6) 60deg,
                  rgba(59, 130, 246, 0.8) 120deg,
                  rgba(6, 182, 212, 0.6) 180deg,
                  transparent 240deg,
                  transparent 360deg
                )
              `,
              animationDuration: '4s',
              animationDirection: 'reverse'
            }}
          />
          
          {/* Central bright core */}
          <div 
            className="absolute inset-4 rounded-full bg-gradient-to-br from-white/40 to-transparent animate-pulse"
            style={{ animationDuration: '1.5s' }}
          />
        </div>

        {/* Floating particles */}
        <div className="absolute inset-0 pointer-events-none">
          {[...Array(6)].map((_, i) => (
            <div
              key={i}
              className={cn(
                "absolute w-1 h-1 rounded-full bg-white/60 animate-bounce",
                `animate-delay-${i * 200}`
              )}
              style={{
                left: `${20 + (i * 12)}%`,
                top: `${15 + (i * 8)}%`,
                animationDuration: '2s',
                animationDelay: `${i * 0.3}s`,
                transform: `rotate(${i * 60}deg) translateY(-${size === 'xl' ? '80px' : size === 'lg' ? '60px' : size === 'md' ? '40px' : '30px'})`
              }}
            />
          ))}
        </div>
      </div>

      {/* Loading message */}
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
                animationDuration: '0.6s'
              }}
            />
          ))}
        </div>
      </div>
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