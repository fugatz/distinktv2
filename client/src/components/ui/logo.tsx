import React from 'react';

interface LogoProps {
  className?: string;
  color?: string;
  dotColor?: string;
  width?: number;
  height?: number;
}

export const DistinktLogo: React.FC<LogoProps> = ({
  className = "",
  color = "#333333",
  dotColor = "#6A8D8D",
  width = 200,
  height = 60
}) => {
  return (
    <svg
      viewBox="0 0 200 60"
      width={width}
      height={height}
      className={className}
      xmlns="http://www.w3.org/2000/svg"
    >
      <g fill="none">
        <path
          d="M0 5.6C0 2.5 2.5 0 5.6 0h8.4C25.6 0 34 8.4 34 20s-8.4 20-20 20H5.6C2.5 40 0 37.5 0 34.4V5.6zm14 5.6c-4.9 0-9 4-9 9v4.8c0 4.9 4.1 9 9 9 4.9 0 9-4.1 9-9s-4.1-9-9-9zM35 1.2C35 .5 35.5 0 36.2 0c.3 0 .5.1.7.3l16.6 21.3V1.2c0-.7.5-1.2 1.2-1.2s1.3.5 1.3 1.2v37.6c0 .7-.6 1.2-1.3 1.2-.3 0-.5-.1-.7-.3L37.5 18.4v20.4c0 .7-.6 1.2-1.3 1.2-.7 0-1.2-.5-1.2-1.2V1.2zm32 0c0-.7.5-1.2 1.2-1.2.3 0 .6.1.8.3l9.5 12.5L87 .3c.2-.2.5-.3.8-.3.7 0 1.2.5 1.2 1.2v37.6c0 .7-.5 1.2-1.2 1.2s-1.2-.5-1.2-1.2V5.3L78.5 17c-.2.2-.5.4-.8.4-.3 0-.6-.2-.8-.4L68.8 5.3v33.5c0 .7-.5 1.2-1.2 1.2s-1.3-.5-1.3-1.2V1.2zM100 5.6c0-3.1 2.5-5.6 5.6-5.6h2.8c3.1 0 5.6 2.5 5.6 5.6v28.8c0 3.1-2.5 5.6-5.6 5.6h-2.8c-3.1 0-5.6-2.5-5.6-5.6V5.6zm10.9-.9h-5.3c-.3 0-.6.3-.6.6v29.4c0 .3.3.6.6.6h5.3c.4 0 .7-.3.7-.6V5.3c0-.3-.3-.6-.7-.6zm25.8 9.1L126.2.3c-.2-.2-.5-.3-.8-.3-.7 0-1.2.5-1.2 1.2v37.6c0 .7.5 1.2 1.2 1.2s1.2-.5 1.2-1.2V5.3l10.2 11.7c.2.2.5.4.8.4.3 0 .6-.2.8-.4l10-11.7v33.5c0 .7.6 1.2 1.3 1.2.7 0 1.2-.5 1.2-1.2V1.2c0-.7-.5-1.2-1.2-1.2-.3 0-.6.1-.8.3l-9.5 12.5-2.5-3zm36.3-8.2c0-.3-.3-.6-.7-.6h-14.5c-.7 0-1.2.5-1.2 1.2s.5 1.3 1.2 1.3h6v31.3c0 .7.6 1.2 1.3 1.2.7 0 1.2-.5 1.2-1.2V7.8h6c.4 0 .7-.3.7-.6V5.6zm3.4 23c0-6.3 5.1-11.4 11.4-11.4s11.4 5.1 11.4 11.4-5.1 11.4-11.4 11.4-11.4-5.1-11.4-11.4zm6-2c0 3 2.4 5.4 5.4 5.4s5.4-2.4 5.4-5.4-2.4-5.4-5.4-5.4-5.4 2.4-5.4 5.4zm-8.9 23v-7.2c0-3.1 2.5-5.6 5.6-5.6h15.2c3.1 0 5.6 2.5 5.6 5.6v7.2c0 3.1-2.5 5.6-5.6 5.6H175c-3.1 0-5.6-2.5-5.6-5.6zm5.6-10.4c-.3 0-.6.3-.6.6v9.4c0 .4.3.7.6.7h15.2c.3 0 .6-.3.6-.7v-9.4c0-.3-.3-.6-.6-.6H175z"
          fill={color}
        />
        <circle cx="184" cy="38" r="5" fill={dotColor} />
      </g>
    </svg>
  );
};

export const DistinktWordmark: React.FC<LogoProps> = ({
  className = "",
  color = "#333333",
  dotColor = "#6A8D8D",
  width = 240,
  height = 60
}) => {
  return (
    <svg
      viewBox="0 0 432 80"
      width={width}
      height={height}
      className={className}
      xmlns="http://www.w3.org/2000/svg"
    >
      <text
        x="0"
        y="65" 
        fontFamily="Arial, sans-serif"
        fontSize="80"
        fontWeight="bold"
        fill={color}
      >
        Distinkt
        <tspan fill={color}>.co</tspan>
      </text>
      <circle cx="100" cy="24" r="10" fill={dotColor} />
    </svg>
  );
};