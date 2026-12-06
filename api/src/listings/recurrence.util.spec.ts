import { describe, expect, it } from '@jest/globals';
import { isValidCron, nextCronDate } from './recurrence.util.js';

describe('recurrence utilities', () => {
  it('validates five-field cron expressions', () => {
    expect(isValidCron('0 15 * * *')).toBe(true);
    expect(isValidCron('not-a-cron')).toBe(false);
  });

  it('finds the next cron occurrence after the supplied time', () => {
    const next = nextCronDate('0 15 * * *', new Date('2026-12-01T10:00:00Z'), 'UTC');
    expect(next).toBeInstanceOf(Date);
    expect(next?.getTime()).toBeGreaterThan(new Date('2026-12-01T10:00:00Z').getTime());
  });
});
