import crypto from 'crypto';

/**
 * Generate a secure unsubscribe token for a user
 */
export function generateUnsubscribeToken(email: string, userId: number): string {
  return crypto.createHash('sha256')
    .update(`${email}:${userId}:unsubscribe`)
    .digest('hex')
    .substring(0, 32);
}

/**
 * Generate a complete unsubscribe URL for email templates
 */
export function generateUnsubscribeUrl(email: string, userId: number, baseUrl: string = 'https://distinkt.co'): string {
  const token = generateUnsubscribeToken(email, userId);
  return `${baseUrl}/unsubscribe?email=${encodeURIComponent(email)}&token=${token}`;
}

/**
 * Verify an unsubscribe token
 */
export function verifyUnsubscribeToken(email: string, userId: number, token: string): boolean {
  const expectedToken = generateUnsubscribeToken(email, userId);
  return token === expectedToken;
}

/**
 * Generate a manage preferences URL for email templates
 */
export function generateManagePreferencesUrl(baseUrl: string = 'https://distinkt.co'): string {
  return `${baseUrl}/manage-preferences`;
}