import React, { ReactNode } from 'react';

interface PageHeaderProps {
  heading: string;
  description?: string;
  actions?: ReactNode;
  children?: ReactNode;
}

export function PageHeader({ heading, description, actions, children }: PageHeaderProps) {
  return (
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight">{heading}</h1>
        {description && (
          <p className="text-muted-foreground">{description}</p>
        )}
        {children}
      </div>
      {actions && (
        <div className="flex items-center gap-2 md:ml-auto">
          {actions}
        </div>
      )}
    </div>
  );
}