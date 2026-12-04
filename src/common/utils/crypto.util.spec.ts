import { describe, expect, it } from '@jest/globals';
import {
  generateOpaqueToken,
  generatePickupCode,
  normalizeEmail,
  sha256,
} from './crypto.util.js';

describe('crypto utilities', () => {
  it('normalizes email casing and whitespace', () => {
    expect(normalizeEmail('  Amina@Example.COM ')).toBe('amina@example.com');
  });

  it('generates a stable sha256 hex digest', () => {
    expect(sha256('food-surplus')).toHaveLength(64);
  });

  it('generates URL-safe opaque tokens', () => {
    const token = generateOpaqueToken();
    expect(token).toBeTruthy();
    expect(token.replace(/[^A-Za-z0-9_-]/g, '')).toBe(token);
  });

  it('generates short uppercase alphanumeric pickup codes', () => {
    const code = generatePickupCode(8);
    expect(code).toMatch(/^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]+$/);
    expect(code).toHaveLength(8);
  });

  it('produces unique codes', () => {
    const codes = new Set(Array.from({ length: 25 }, () => generatePickupCode(8)));
    expect(codes.size).toBe(25);
  });
});
