import { useState, useEffect } from 'react';

const directorWords = [
  '감독', // Korean
  'der Regisseur', // German
  'le réalisateur', // French
  'il regista', // Italian
  '导演', // Chinese
  'DIRECTORS' // English (final)
];

interface AnimatedDirectorTextProps {
  shouldStart: boolean;
  className?: string;
}

export default function AnimatedDirectorText({ shouldStart, className = '' }: AnimatedDirectorTextProps) {
  const [currentWordIndex, setCurrentWordIndex] = useState(0);
  const [isVisible, setIsVisible] = useState(false);
  const [hasCompleted, setHasCompleted] = useState(false);

  useEffect(() => {
    if (!shouldStart || hasCompleted) return;

    const animationSequence = async () => {
      // Start the animation
      setIsVisible(true);
      
      // Cycle through foreign words
      for (let i = 0; i < directorWords.length - 1; i++) {
        setCurrentWordIndex(i);
        await new Promise(resolve => setTimeout(resolve, 800)); // Show each word for 800ms
        
        // Fade out
        setIsVisible(false);
        await new Promise(resolve => setTimeout(resolve, 200)); // Fade out duration
        
        // Fade in next word
        setIsVisible(true);
        await new Promise(resolve => setTimeout(resolve, 100)); // Brief pause
      }
      
      // Final transition to DIRECTORS
      setIsVisible(false);
      await new Promise(resolve => setTimeout(resolve, 300));
      setCurrentWordIndex(directorWords.length - 1);
      setIsVisible(true);
      setHasCompleted(true);
    };

    animationSequence();
  }, [shouldStart, hasCompleted]);

  return (
    <span 
      className={`inline-block transition-all duration-300 ease-in-out ${
        isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2'
      } ${className}`}
      style={{
        minWidth: '400px', // Prevent layout shift
        textAlign: 'left',
        display: 'inline-block'
      }}
    >
      {directorWords[currentWordIndex]}
    </span>
  );
}