import React from "react";

interface PageContainerProps {
  children: React.ReactNode;
  title?: string;
  description?: string;
  className?: string;
}

export function PageContainer({
  children,
  title,
  description,
  className = "",
}: PageContainerProps) {
  return (
    <div className="py-10 bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {(title || description) && (
          <div className="pb-5 border-b border-gray-200 mb-8">
            {title && <h1 className="text-3xl font-bold leading-tight text-gray-900">{title}</h1>}
            {description && <p className="mt-2 text-sm text-gray-600">{description}</p>}
          </div>
        )}
        <div className={className}>{children}</div>
      </div>
    </div>
  );
}
