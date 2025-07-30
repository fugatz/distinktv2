// Performance monitoring utilities
export class PerformanceMonitor {
  private static measurements: Map<string, number> = new Map();

  static startMeasurement(name: string): void {
    this.measurements.set(name, performance.now());

  }

  static endMeasurement(name: string): number {
    const startTime = this.measurements.get(name);
    if (!startTime) {
      console.warn(`No start measurement found for: ${name}`);
      return 0;
    }

    const duration = performance.now() - startTime;
    this.measurements.delete(name);
    

    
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
    // Performance monitoring disabled to reduce console noise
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

    }
  };
}

// Initialize page load monitoring
if (typeof window !== 'undefined') {
  PerformanceMonitor.measurePageLoad();
}