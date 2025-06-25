import React from 'react';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import AILoadingOrb from './ai-loading-orb';
import AILoadingOrbWebGL from './ai-loading-orb-webgl';
import { cn } from '@/lib/utils';

interface AILoadingModalProps {
  isOpen: boolean;
  onOpenChange?: (open: boolean) => void;
  title?: string;
  message?: string;
  progress?: number; // 0-100
  allowClose?: boolean;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  hue?: number;
  useWebGL?: boolean;
}

export default function AILoadingModal({
  isOpen,
  onOpenChange,
  title = "AI Processing",
  message = "Please wait while AI analyzes your request...",
  progress,
  allowClose = false,
  size = 'lg',
  hue = 280,
  useWebGL = true
}: AILoadingModalProps) {
  return (
    <Dialog open={isOpen} onOpenChange={allowClose ? onOpenChange : undefined}>
      <DialogContent 
        className={cn(
          "max-w-md border-none bg-[#6a8d8d] backdrop-blur-md shadow-2xl",
          !allowClose && "pointer-events-none"
        )}
        hideCloseButton={!allowClose}
      >
        <div className="flex flex-col items-center justify-center p-6 space-y-6">
          {/* Title */}
          <div className="text-center space-y-2">
            <h2 className="text-2xl font-semibold text-white">
              {title}
            </h2>
            <p className="text-gray-200 max-w-sm">
              {message}
            </p>
          </div>

          {/* Loading Orb */}
          {useWebGL ? (
            <AILoadingOrbWebGL 
              size={size} 
              hue={hue}
              hoverIntensity={0.11}
              forceHoverState={true}
              message=""
            />
          ) : (
            <AILoadingOrb 
              size={size} 
              hue={hue}
              intensity="medium"
              message=""
            />
          )}

          {/* Progress Bar (if provided) */}
          {typeof progress === 'number' && (
            <div className="w-full space-y-2">
              <div className="flex justify-between text-sm text-gray-200">
                <span>Progress</span>
                <span className="text-white font-medium">{Math.round(progress)}%</span>
              </div>
              <div className="w-full bg-black/20 rounded-full h-2 overflow-hidden">
                <div 
                  className="h-full bg-gradient-to-r from-purple-500 to-cyan-500 transition-all duration-500 ease-out"
                  style={{ 
                    width: `${Math.max(0, Math.min(100, progress))}%`,
                    filter: `hue-rotate(${hue}deg)`
                  }}
                />
              </div>
            </div>
          )}

          {/* Additional info */}
          <p className="text-xs text-gray-300 text-center max-w-xs">
            This may take a few moments depending on the complexity of your request.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// Hook for managing AI loading states
export function useAILoading() {
  const [isLoading, setIsLoading] = React.useState(false);
  const [progress, setProgress] = React.useState(0);
  const [message, setMessage] = React.useState('');

  const startLoading = (initialMessage?: string) => {
    setIsLoading(true);
    setProgress(0);
    setMessage(initialMessage || '');
  };

  const updateProgress = (newProgress: number, newMessage?: string) => {
    setProgress(newProgress);
    if (newMessage) setMessage(newMessage);
  };

  const stopLoading = () => {
    setIsLoading(false);
    setProgress(0);
    setMessage('');
  };

  return {
    isLoading,
    progress,
    message,
    startLoading,
    updateProgress,
    stopLoading
  };
}