import React from 'react';
import { cn } from '@/lib/utils';
import AILoadingOrbWebGL from './ai-loading-orb-webgl';

interface AILoadingInlineWebGLProps {
  size?: 'sm' | 'md' | 'lg';
  hue?: number;
  message?: string;
  className?: string;
}

export function AILoadingInlineWebGL({ 
  size = 'sm', 
  hue = 280,
  message = 'AI Processing...',
  className 
}: AILoadingInlineWebGLProps) {
  return (
    <div className={cn("inline-flex items-center gap-3", className)}>
      <div className="relative">
        <AILoadingOrbWebGL
          size={size}
          hue={hue}
          hoverIntensity={0.08}
          forceHoverState={true}
          rotateOnHover={false}
          message=""
        />
      </div>
      {message && (
        <span className="text-sm text-muted-foreground animate-pulse">
          {message}
        </span>
      )}
    </div>
  );
}

export default AILoadingInlineWebGL;