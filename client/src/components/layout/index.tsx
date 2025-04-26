import React from 'react';

interface LayoutProps {
  children: React.ReactNode;
}

// This is now just a container component without header or footer
// since those are already included in App.tsx
const Layout: React.FC<LayoutProps> = ({ children }) => {
  return (
    <div className="w-full">
      {children}
    </div>
  );
};

export default Layout;