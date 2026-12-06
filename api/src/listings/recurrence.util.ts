import { CronExpressionParser } from 'cron-parser';

export function nextCronDate(
  cron: string,
  after: Date,
  timezone = 'UTC',
): Date | null {
  try {
    const interval = CronExpressionParser.parse(cron, {
      currentDate: after,
      tz: timezone,
    });
    if (!interval.hasNext()) return null;
    return interval.next().toDate();
  } catch {
    return null;
  }
}

export function isValidCron(cron: string, timezone = 'UTC'): boolean {
  try {
    CronExpressionParser.parse(cron, { tz: timezone });
    return true;
  } catch {
    return false;
  }
}
