"use client";

import {
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  AnimatePresence,
} from "framer-motion";
import {
  Children,
  cloneElement,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

interface AnimatedTabItem {
  value: string;
  label: string;
  icon?: React.ReactNode;
  className?: string;
}

interface AnimatedTabsProps {
  items: AnimatedTabItem[];
  value: string;
  onValueChange: (value: string) => void;
  className?: string;
  spring?: { mass: number; stiffness: number; damping: number };
  magnification?: number;
  distance?: number;
  panelHeight?: number;
  baseItemSize?: number;
}

function AnimatedTabItem({
  children,
  className = "",
  onClick,
  mouseX,
  spring,
  distance,
  magnification,
  baseItemSize,
  isActive,
}: {
  children: React.ReactNode;
  className?: string;
  onClick: () => void;
  mouseX: any;
  spring: any;
  distance: number;
  magnification: number;
  baseItemSize: number;
  isActive: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const isHovered = useMotionValue(0);

  const mouseDistance = useTransform(mouseX, (val) => {
    const rect = ref.current?.getBoundingClientRect() ?? {
      x: 0,
      width: baseItemSize,
    };
    return val - rect.x - baseItemSize / 2;
  });

  const targetWidth = useTransform(
    mouseDistance,
    [-distance, 0, distance],
    [baseItemSize, magnification, baseItemSize]
  );
  const width = useSpring(targetWidth, spring);

  return (
    <motion.div
      ref={ref}
      style={{
        width: width,
        minWidth: baseItemSize,
      }}
      onHoverStart={() => isHovered.set(1)}
      onHoverEnd={() => isHovered.set(0)}
      onFocus={() => isHovered.set(1)}
      onBlur={() => isHovered.set(0)}
      onClick={onClick}
      className={cn(
        "relative flex items-center justify-center cursor-pointer rounded-md transition-colors duration-200",
        "hover:bg-accent hover:text-accent-foreground",
        isActive && "bg-background text-foreground shadow-sm border",
        !isActive && "text-muted-foreground",
        "overflow-hidden",
        className
      )}
      tabIndex={0}
      role="tab"
      aria-selected={isActive}
    >
      {Children.map(children, (child) =>
        cloneElement(child as React.ReactElement<any>, { isHovered })
      )}
    </motion.div>
  );
}

function AnimatedTabLabel({ 
  children, 
  className = "", 
  isHovered 
}: { 
  children: React.ReactNode; 
  className?: string;
  isHovered?: any;
}) {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    if (!isHovered) return;
    const unsubscribe = isHovered.on("change", (latest: number) => {
      setIsVisible(latest === 1);
    });
    return () => unsubscribe();
  }, [isHovered]);

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ opacity: 0, y: 0 }}
          animate={{ opacity: 1, y: -10 }}
          exit={{ opacity: 0, y: 0 }}
          transition={{ duration: 0.2 }}
          className={cn(
            "absolute -top-8 left-1/2 transform -translate-x-1/2",
            "bg-popover text-popover-foreground px-2 py-1 rounded-md text-sm",
            "border shadow-md z-50 whitespace-nowrap",
            className
          )}
          role="tooltip"
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function AnimatedTabContent({ 
  children, 
  className = "",
  icon
}: { 
  children: React.ReactNode; 
  className?: string;
  icon?: React.ReactNode;
}) {
  return (
    <div className={cn("flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium whitespace-nowrap w-full h-full", className)}>
      {icon && <span className="w-4 h-4 flex-shrink-0">{icon}</span>}
      <span className="hidden sm:inline tracking-wide flex-grow text-center">{children}</span>
      {icon && <span className="sm:hidden w-4 h-4 flex-shrink-0">{icon}</span>}
    </div>
  );
}

export default function AnimatedTabs({
  items,
  value,
  onValueChange,
  className = "",
  spring = { mass: 0.1, stiffness: 150, damping: 12 },
  magnification = 140,
  distance = 120,
  panelHeight = 48,
  baseItemSize = 100,
}: AnimatedTabsProps) {
  const mouseX = useMotionValue(Infinity);
  const isHovered = useMotionValue(0);

  return (
    <motion.div
      className={cn("w-full", className)}
    >
      <motion.div
        onMouseMove={({ pageX }) => {
          isHovered.set(1);
          mouseX.set(pageX);
        }}
        onMouseLeave={() => {
          isHovered.set(0);
          mouseX.set(Infinity);
        }}
        className={cn(
          "inline-flex items-center justify-center rounded-lg bg-muted p-1.5 gap-1",
          "h-12 text-muted-foreground"
        )}
        style={{ height: panelHeight, minHeight: 48 }}
        role="tablist"
        aria-label="Project filters"
      >
        {items.map((item, index) => (
          <AnimatedTabItem
            key={item.value}
            onClick={() => onValueChange(item.value)}
            className={item.className}
            mouseX={mouseX}
            spring={spring}
            distance={distance}
            magnification={magnification}
            baseItemSize={baseItemSize}
            isActive={value === item.value}
          >
            <AnimatedTabContent icon={item.icon}>
              {item.label}
            </AnimatedTabContent>
            <AnimatedTabLabel>{item.label}</AnimatedTabLabel>
          </AnimatedTabItem>
        ))}
      </motion.div>
    </motion.div>
  );
}