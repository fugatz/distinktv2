/**
 * Format a date string to a more readable format
 * @param dateString - A valid date string
 * @returns A formatted date string (e.g., "Apr 15, 2025")
 */
export function formatDate(dateString: string | Date): string {
  if (!dateString) return 'N/A';
  
  const date = new Date(dateString);
  
  // Return 'Invalid Date' if the date is not valid
  if (isNaN(date.getTime())) return 'Invalid Date';
  
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

/**
 * Format a date to a relative time format (e.g., "2 days ago")
 * @param dateString - A valid date string
 * @returns A formatted relative time string
 */
export function formatRelativeTime(dateString: string | Date): string {
  if (!dateString) return 'N/A';
  
  const date = new Date(dateString);
  const now = new Date();
  
  // Return 'Invalid Date' if the date is not valid
  if (isNaN(date.getTime())) return 'Invalid Date';
  
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);
  
  if (diffInSeconds < 60) {
    return `${diffInSeconds} second${diffInSeconds !== 1 ? 's' : ''} ago`;
  }
  
  const diffInMinutes = Math.floor(diffInSeconds / 60);
  if (diffInMinutes < 60) {
    return `${diffInMinutes} minute${diffInMinutes !== 1 ? 's' : ''} ago`;
  }
  
  const diffInHours = Math.floor(diffInMinutes / 60);
  if (diffInHours < 24) {
    return `${diffInHours} hour${diffInHours !== 1 ? 's' : ''} ago`;
  }
  
  const diffInDays = Math.floor(diffInHours / 24);
  if (diffInDays < 30) {
    return `${diffInDays} day${diffInDays !== 1 ? 's' : ''} ago`;
  }
  
  const diffInMonths = Math.floor(diffInDays / 30);
  if (diffInMonths < 12) {
    return `${diffInMonths} month${diffInMonths !== 1 ? 's' : ''} ago`;
  }
  
  const diffInYears = Math.floor(diffInMonths / 12);
  return `${diffInYears} year${diffInYears !== 1 ? 's' : ''} ago`;
}

/**
 * Format a date to show specific time (e.g., "Apr 15, 2025 at 3:45 PM")
 * @param dateString - A valid date string
 * @returns A formatted date string with time
 */
export function formatDateTime(dateString: string | Date): string {
  if (!dateString) return 'N/A';
  
  const date = new Date(dateString);
  
  // Return 'Invalid Date' if the date is not valid
  if (isNaN(date.getTime())) return 'Invalid Date';
  
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
    hour12: true,
  }).format(date);
}