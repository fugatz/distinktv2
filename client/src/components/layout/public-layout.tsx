import React from 'react';
import { AppHeader } from '@/components/layout/app-header';
import { Footer } from '@/components/layout/footer';
import SEO from '@/components/layout/seo-head';

interface PublicLayoutProps {
  children: React.ReactNode;
  title?: string;
  description?: string; 
  keywords?: string[];
  image?: string;
  url?: string;
  type?: string;
}

export default function PublicLayout({ 
  children, 
  title,
  description,
  keywords,
  image,
  url,
  type
}: PublicLayoutProps) {
  return (
    <>
      <SEO 
        title={title}
        description={description}
        keywords={keywords}
        image={image}
        url={url}
        type={type}
      />
      <AppHeader />
      <main className="flex-grow">
        {children}
      </main>
      <Footer />
    </>
  );
}