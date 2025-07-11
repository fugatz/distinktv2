import React from 'react';

interface StarBorderProps {
  as?: React.ElementType;
  className?: string;
  color?: string;
  speed?: string;
  thickness?: number;
  children: React.ReactNode;
  style?: React.CSSProperties;
  isActive?: boolean;
  [key: string]: any;
}

const StarBorder: React.FC<StarBorderProps> = ({
  as: Component = "button",
  className = "",
  color = "#6A8D8D",
  speed = "4s",
  thickness = 1,
  children,
  isActive = false,
  ...rest
}) => {
  if (!isActive) {
    return (
      <Component 
        className={className}
        {...rest}
      >
        {children}
      </Component>
    );
  }

  return (
    <Component 
      className={`relative inline-block overflow-hidden rounded-md ${className}`} 
      style={{
        padding: `${thickness}px 0`,
        ...rest.style
      }}
      {...rest}
    >
      <div
        className="absolute w-[300%] h-[50%] opacity-50 bottom-[-11px] right-[-250%] rounded-full animate-star-movement-bottom z-0"
        style={{
          background: `radial-gradient(circle, ${color}, transparent 10%)`,
          animationDuration: speed,
        }}
      />
      <div
        className="absolute w-[300%] h-[50%] opacity-50 top-[-10px] left-[-250%] rounded-full animate-star-movement-top z-0"
        style={{
          background: `radial-gradient(circle, ${color}, transparent 10%)`,
          animationDuration: speed,
        }}
      />
      <div className="relative z-10 pl-[10px] pr-[10px] pt-[1px] pb-[1px]">
        {children}
      </div>
    </Component>
  );
};

export default StarBorder;