// Performance monitoring utilities
export class PerformanceMonitor {
  private static measurements: Map<string, number> = new Map();

  static startMeasurement(name: string): void {
    this.measurements.set(name, performance.now());
    console.log(`⏱️ Started measuring: ${name}`);
  }

  static endMeasurement(name: string): number {
    const startTime = this.measurements.get(name);
    if (!startTime) {
      console.warn(`No start measurement found for: ${name}`);
      return 0;
    }

    const duration = performance.now() - startTime;
    this.measurements.delete(name);
    
    const color = duration > 2000 ? '🔴' : duration > 1000 ? '🟡' : '🟢';
    console.log(`${color} Measurement: ${name} took ${duration.toFixed(2)}ms`);
    
    return duration;
  }

  static measureAsync<T>(name: string, fn: () => Promise<T>): Promise<T> {
    return new Promise(async (resolve, reject) => {
      this.startMeasurement(name);
      try {
        const result = await fn();
        this.endMeasurement(name);
        resolve(result);
      } catch (error) {
        this.endMeasurement(name);
        reject(error);
      }
    });
  }

  static measurePageLoad(): void {
    // Measure page load performance
    window.addEventListener('load', () => {
      const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
      
      if (navigation) {
        const metrics = {
          'DNS Lookup': navigation.domainLookupEnd - navigation.domainLookupStart,
          'Connection': navigation.connectEnd - navigation.connectStart,
          'Request': navigation.responseStart - navigation.requestStart,
          'Response': navigation.responseEnd - navigation.responseStart,
          'DOM Processing': navigation.domContentLoadedEventEnd - navigation.responseEnd,
          'Resource Loading': navigation.loadEventEnd - navigation.domContentLoadedEventEnd,
          'Total Load Time': navigation.loadEventEnd - navigation.navigationStart
        };

        console.group('📊 Page Load Performance');
        Object.entries(metrics).forEach(([name, time]) => {
          const color = time > 1000 ? '🔴' : time > 500 ? '🟡' : '🟢';
          console.log(`${color} ${name}: ${time.toFixed(2)}ms`);
        });
        console.groupEnd();
      }
    });
  }

  static measureAPICall<T>(url: string, fn: () => Promise<T>): Promise<T> {
    return this.measureAsync(`API Call: ${url}`, fn);
  }

  static measureComponentRender(componentName: string): () => void {
    this.startMeasurement(`Component Render: ${componentName}`);
    return () => this.endMeasurement(`Component Render: ${componentName}`);
  }
}

// Hook for measuring component render time
export function usePerformanceMonitor(componentName: string) {
  const startTime = performance.now();
  
  return {
    endMeasurement: () => {
      const duration = performance.now() - startTime;
      const color = duration > 100 ? '🔴' : duration > 50 ? '🟡' : '🟢';
      console.log(`${color} Component: ${componentName} rendered in ${duration.toFixed(2)}ms`);
    }
  };
}

// Initialize page load monitoring
if (typeof window !== 'undefined') {
  PerformanceMonitor.measurePageLoad();
}