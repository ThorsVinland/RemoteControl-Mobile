import * as Crypto from 'expo-crypto';

/**
 * Generates a random UUID v4 using expo-crypto.
 */
export function generateUUID(): string {
  return Crypto.randomUUID();
}
