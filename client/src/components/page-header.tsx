import React, { ReactNode } from "react";
import { cn } from "@/lib/utils"; // Assuming you have a cn utility for className merging

interface BreadcrumbItem {
  label: string;
  href?: string;
  onClick?: () => void;
}

interface PageHeaderProps {
  // Core props
  heading: string;
  description?: string;

  // Visual customization
  size?: "sm" | "md" | "lg";
  variant?: "default" | "gradient" | "minimal";
  className?: string;
  headingClassName?: string;
  descriptionClassName?: string;

  // Additional content
  icon?: ReactNode;
  badge?: ReactNode;
  breadcrumbs?: BreadcrumbItem[];
  actions?: ReactNode;
  children?: ReactNode;

  // States
  loading?: boolean;

  // Behavior
  sticky?: boolean;
  divider?: boolean;
}

export function PageHeader({
  heading,
  description,
  size = "md",
  variant = "default",
  className,
  headingClassName,
  descriptionClassName,
  icon,
  badge,
  breadcrumbs,
  actions,
  children,
  loading = false,
  sticky = false,
  divider = true,
}: PageHeaderProps) {
  // Size variants for heading
  const sizeClasses = {
    sm: "text-xl",
    md: "text-2xl",
    lg: "text-3xl md:text-4xl",
  };

  // Variant styles
  const variantClasses = {
    default: "",
    gradient:
      "bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text text-transparent",
    minimal: "font-medium",
  };

  // Container padding based on size
  const paddingClasses = {
    sm: "pb-3",
    md: "pb-4",
    lg: "pb-6",
  };

  return (
    <header
      className={cn(
        "relative",
        sticky &&
          "sticky top-0 z-40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60",
        className,
      )}
    >
      {/* Breadcrumbs */}
      {breadcrumbs && breadcrumbs.length > 0 && (
        <nav aria-label="Breadcrumb" className="mb-4">
          <ol className="flex items-center gap-2 text-sm text-muted-foreground">
            {breadcrumbs.map((item, index) => (
              <li key={index} className="flex items-center gap-2">
                {index > 0 && <span aria-hidden="true">/</span>}
                {item.href ? (
                  <a
                    href={item.href}
                    className="hover:text-foreground transition-colors"
                    onClick={item.onClick}
                  >
                    {item.label}
                  </a>
                ) : item.onClick ? (
                  <button
                    type="button"
                    className="hover:text-foreground transition-colors"
                    onClick={item.onClick}
                  >
                    {item.label}
                  </button>
                ) : (
                  <span className="text-foreground">{item.label}</span>
                )}
              </li>
            ))}
          </ol>
        </nav>
      )}

      {/* Main header content */}
      <div
        className={cn(
          "flex flex-col md:flex-row md:items-start justify-between gap-4",
          paddingClasses[size],
          divider && "border-b",
        )}
      >
        <div className="space-y-1.5 flex-1">
          {/* Heading with icon and badge */}
          <div className="flex items-center gap-3">
            {icon && (
              <div className={cn("shrink-0", size === "lg" && "scale-125")}>
                {icon}
              </div>
            )}

            <h1
              className={cn(
                "font-bold tracking-tight",
                sizeClasses[size],
                variantClasses[variant],
                loading && "animate-pulse bg-muted rounded w-48 h-8",
                headingClassName,
              )}
            >
              {loading ? "" : heading}
            </h1>

            {badge && !loading && <div className="ml-2">{badge}</div>}
          </div>

          {/* Description */}
          {description && (
            <p
              className={cn(
                "text-muted-foreground",
                size === "lg" && "text-lg",
                loading && "animate-pulse bg-muted rounded w-96 h-4 mt-2",
                descriptionClassName,
              )}
            >
              {loading ? "" : description}
            </p>
          )}

          {/* Additional content */}
          {children && !loading && <div className="mt-4">{children}</div>}
        </div>

        {/* Actions */}
        {actions && !loading && (
          <div
            className={cn(
              "flex items-center gap-2 md:ml-auto",
              sticky && "md:sticky md:top-2",
            )}
          >
            {actions}
          </div>
        )}
      </div>
    </header>
  );
}

// Compound components for better composition
PageHeader.Title = function PageHeaderTitle({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <h1 className={cn("text-2xl font-bold tracking-tight", className)}>
      {children}
    </h1>
  );
};

PageHeader.Description = function PageHeaderDescription({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return <p className={cn("text-muted-foreground", className)}>{children}</p>;
};

PageHeader.Actions = function PageHeaderActions({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex items-center gap-2", className)}>{children}</div>
  );
};
