import crypto from 'node:crypto';

/**
 * Generate a URL-safe, cryptographically random public report identifier.
 * 16 random bytes => 128 bits of entropy (~22 base64url characters).
 * Prevents enumeration of public reports and avoids exposing internal UUIDs.
 */
export function generatePublicId() {
  return crypto.randomBytes(16).toString('base64url');
}
