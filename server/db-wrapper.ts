import { db } from './db';

/**
 * Database wrapper with retry logic and error handling
 * Prevents crashes from database connection issues
 */
export class DatabaseWrapper {
  private static maxRetries = 3;
  private static retryDelay = 1000; // 1 second

  /**
   * Execute a database operation with retry logic
   */
  static async executeWithRetry<T>(
    operation: () => Promise<T>,
    operationName: string = 'database operation'
  ): Promise<T> {
    let lastError: Error | undefined;

    for (let attempt = 1; attempt <= this.maxRetries; attempt++) {
      try {
        return await operation();
      } catch (error) {
        lastError = error as Error;
        
        console.warn(`⚠️ ${operationName} failed (attempt ${attempt}/${this.maxRetries}):`, error);

        // Don't retry on certain types of errors
        if (this.isNonRetryableError(error)) {
          console.error(`❌ Non-retryable error for ${operationName}:`, error);
          throw error;
        }

        // Wait before retrying (exponential backoff)
        if (attempt < this.maxRetries) {
          const delay = this.retryDelay * Math.pow(2, attempt - 1);
          console.log(`⏳ Retrying ${operationName} in ${delay}ms...`);
          await this.sleep(delay);
        }
      }
    }

    console.error(`🔥 ${operationName} failed after ${this.maxRetries} attempts:`, lastError);
    throw lastError;
  }

  /**
   * Check if an error should not be retried
   */
  private static isNonRetryableError(error: any): boolean {
    const errorMessage = error.message?.toLowerCase() || '';
    
    // Don't retry on:
    // - Authentication errors
    // - Syntax errors
    // - Constraint violations
    // - Permission errors
    return (
      errorMessage.includes('authentication') ||
      errorMessage.includes('syntax error') ||
      errorMessage.includes('constraint') ||
      errorMessage.includes('permission denied') ||
      errorMessage.includes('duplicate key') ||
      errorMessage.includes('violates') ||
      error.code === '23505' || // Unique violation
      error.code === '23503' || // Foreign key violation
      error.code === '42601' || // Syntax error
      error.code === '42501'    // Insufficient privilege
    );
  }

  /**
   * Sleep utility for delays
   */
  private static sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Wrapper for SELECT operations
   */
  static async select<T>(
    operation: () => Promise<T>,
    operationName: string = 'SELECT query'
  ): Promise<T> {
    return this.executeWithRetry(operation, operationName);
  }

  /**
   * Wrapper for INSERT operations
   */
  static async insert<T>(
    operation: () => Promise<T>,
    operationName: string = 'INSERT query'
  ): Promise<T> {
    return this.executeWithRetry(operation, operationName);
  }

  /**
   * Wrapper for UPDATE operations
   */
  static async update<T>(
    operation: () => Promise<T>,
    operationName: string = 'UPDATE query'
  ): Promise<T> {
    return this.executeWithRetry(operation, operationName);
  }

  /**
   * Wrapper for DELETE operations
   */
  static async delete<T>(
    operation: () => Promise<T>,
    operationName: string = 'DELETE query'
  ): Promise<T> {
    return this.executeWithRetry(operation, operationName);
  }

  /**
   * Wrapper for transaction operations
   */
  static async transaction<T>(
    operation: () => Promise<T>,
    operationName: string = 'TRANSACTION'
  ): Promise<T> {
    return this.executeWithRetry(operation, operationName);
  }
}

// Export the database instance for direct use when needed
export { db };