import {
  createHash,
  randomBytes,
  randomInt,
  timingSafeEqual,
} from 'node:crypto';

const PICKUP_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/** SHA-256 is sufficient for high-entropy tokens (refresh tokens, pickup codes). */
export function sha256(value: string): string {
  return createHash('sha256').update(value, 'utf8').digest('hex');
}

export function generatePickupCode(length = 10): string {
  let code = '';
  for (let i = 0; i < length; i += 1) {
    code += PICKUP_ALPHABET[randomInt(0, PICKUP_ALPHABET.length)];
  }
  return code;
}

export function generateOpaqueToken(): string {
  return randomBytes(48).toString('base64url');
}

export function safeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  try {
    return timingSafeEqual(Buffer.from(a, 'hex'), Buffer.from(b, 'hex'));
  } catch {
    return false;
  }
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}
