import React from 'react';
import { Helmet } from 'react-helmet';

interface SEOProps {
  title?: string;
  description?: string;
  keywords?: string[];
  image?: string;
  url?: string;
  type?: string;
}

export const SEO: React.FC<SEOProps> = ({
  title = 'Distinkt.co - Global Creative Talent Matching Platform',
  description = 'Connect with top creative talent worldwide. Distinkt.co matches clients with the perfect directors, photographers, editors, and creators for their commercial projects through our AI-powered platform.',
  keywords = ['creative talent matching', 'commercial directors', 'photographers', 'video editors', 'content creators', 'creative projects', 'video production', 'commercial production platform', 'talent-brand matching service', 'creative talent marketplace'],
  image = '/og-image.jpg', // Default image path - you'll need to create this
  url = 'https://distinkt.co', // Replace with your actual domain
  type = 'website',
}) => {
  const siteTitle = 'Distinkt.co';
  const fullTitle = title === siteTitle ? siteTitle : `${title} | ${siteTitle}`;
  
  return (
    <Helmet>
      {/* Basic metadata */}
      <title>{fullTitle}</title>
      <meta name="description" content={description} />
      <meta name="keywords" content={keywords.join(', ')} />
      
      {/* Open Graph / Facebook */}
      <meta property="og:type" content={type} />
      <meta property="og:url" content={url} />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={description} />
      <meta property="og:image" content={image} />
      
      {/* Twitter */}
      <meta property="twitter:card" content="summary_large_image" />
      <meta property="twitter:url" content={url} />
      <meta property="twitter:title" content={fullTitle} />
      <meta property="twitter:description" content={description} />
      <meta property="twitter:image" content={image} />
      
      {/* Canonical URL */}
      <link rel="canonical" href={url} />
    </Helmet>
  );
};

export default SEO;