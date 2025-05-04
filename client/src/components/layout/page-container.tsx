import React from 'react';

interface PageContainerProps {
  children: React.ReactNode;
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | 'full';
  className?: string;
  title?: string;
}

const PageContainer: React.FC<PageContainerProps> = ({ 
  children, 
  maxWidth = 'lg',
  className = '',
  title,
}) => {
  const getMaxWidthClass = () => {
    switch (maxWidth) {
      case 'sm': return 'max-w-screen-sm';
      case 'md': return 'max-w-screen-md';
      case 'lg': return 'max-w-screen-lg';
      case 'xl': return 'max-w-screen-xl';
      case '2xl': return 'max-w-screen-2xl';
      case 'full': return 'max-w-full';
      default: return 'max-w-screen-lg';
    }
  };

  return (
    <div className={`container mx-auto px-4 pt-1 pb-4 ${getMaxWidthClass()} ${className}`}>
      {title && (
        <h1 className="text-3xl font-bold mb-6">{title}</h1>
      )}
      {children}
    </div>
  );
};

export default PageContainer;