import React from 'react';
import { AppHeader } from '@/components/layout/app-header';
import { Footer } from '@/components/layout/footer';

interface PublicLayoutProps {
  children: React.ReactNode;
}

export default function PublicLayout({ children }: PublicLayoutProps) {
  return (
    <>
      <AppHeader />
      <main className="flex-grow">
        {children}
      </main>
      <Footer />
    </>
  );
}