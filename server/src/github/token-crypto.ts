import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'crypto';

/**
 * AES-256-GCM for GitHub PATs at rest. The key is derived from a server secret
 * (GITHUB_TOKEN_SECRET, falling back to JWT_ACCESS_SECRET) so tokens in the DB are
 * useless without the server env. Format: iv:tag:ciphertext, each base64.
 */
export function encryptToken(plain: string, secret: string): string {
  const key = createHash('sha256').update(secret).digest();
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return [iv, tag, encrypted].map((b) => b.toString('base64')).join(':');
}

/** Inverse of {@link encryptToken}. Returns null when the payload is malformed or the key changed. */
export function decryptToken(payload: string, secret: string): string | null {
  const parts = payload.split(':');
  if (parts.length !== 3) return null;
  try {
    const key = createHash('sha256').update(secret).digest();
    const [iv, tag, encrypted] = parts.map((p) => Buffer.from(p, 'base64'));
    const decipher = createDecipheriv('aes-256-gcm', key, iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(encrypted), decipher.final()]).toString('utf8');
  } catch {
    return null;
  }
}
