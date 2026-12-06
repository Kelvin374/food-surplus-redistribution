import {
  ClaimStatus,
  FoodCategory,
  FoodUnit,
  ListingStatus,
  NotificationType,
  OrganizationStatus,
  ReportStatus,
  Role,
} from '@/types/api';

export const CATEGORY_LABELS: Record<FoodCategory, string> = {
  [FoodCategory.BAKERY]: 'Bakery & Pastries',
  [FoodCategory.PRODUCE]: 'Fresh Produce',
  [FoodCategory.PREPARED_MEALS]: 'Prepared Meals',
  [FoodCategory.DAIRY]: 'Dairy & Eggs',
  [FoodCategory.MEAT_SEAFOOD]: 'Meat & Seafood',
  [FoodCategory.PANTRY]: 'Pantry Staples',
  [FoodCategory.BEVERAGES]: 'Beverages',
  [FoodCategory.OTHER]: 'Other',
};

export const UNIT_LABELS: Record<FoodUnit, string> = {
  [FoodUnit.KG]: 'kg',
  [FoodUnit.G]: 'g',
  [FoodUnit.L]: 'L',
  [FoodUnit.ML]: 'mL',
  [FoodUnit.ITEMS]: 'items',
  [FoodUnit.PORTIONS]: 'portions',
  [FoodUnit.BOXES]: 'boxes',
  [FoodUnit.BAGS]: 'bags',
};

export const LISTING_STATUS_META: Record<
  ListingStatus,
  { label: string; badgeClass: string; dotClass: string }
> = {
  [ListingStatus.AVAILABLE]: {
    label: 'Available',
    badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    dotClass: 'bg-emerald-500',
  },
  [ListingStatus.PARTIALLY_CLAIMED]: {
    label: 'Partially Claimed',
    badgeClass: 'bg-amber-100 text-amber-800 border-amber-200',
    dotClass: 'bg-amber-500',
  },
  [ListingStatus.CLAIMED]: {
    label: 'Claimed',
    badgeClass: 'bg-blue-100 text-blue-800 border-blue-200',
    dotClass: 'bg-blue-500',
  },
  [ListingStatus.PICKED_UP]: {
    label: 'Picked Up',
    badgeClass: 'bg-teal-100 text-teal-800 border-teal-200',
    dotClass: 'bg-teal-600',
  },
  [ListingStatus.EXPIRED]: {
    label: 'Expired',
    badgeClass: 'bg-slate-200 text-slate-700 border-slate-300',
    dotClass: 'bg-slate-500',
  },
  [ListingStatus.CANCELLED]: {
    label: 'Cancelled',
    badgeClass: 'bg-rose-100 text-rose-800 border-rose-200',
    dotClass: 'bg-rose-500',
  },
};

export const CLAIM_STATUS_META: Record<
  ClaimStatus,
  { label: string; badgeClass: string }
> = {
  [ClaimStatus.PENDING]: {
    label: 'Pending Confirmation',
    badgeClass: 'bg-amber-100 text-amber-800 border-amber-200',
  },
  [ClaimStatus.CONFIRMED]: {
    label: 'Confirmed — Ready for Pickup',
    badgeClass: 'bg-blue-100 text-blue-800 border-blue-200',
  },
  [ClaimStatus.COMPLETED]: {
    label: 'Completed',
    badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  },
  [ClaimStatus.CANCELLED]: {
    label: 'Cancelled',
    badgeClass: 'bg-slate-200 text-slate-700 border-slate-300',
  },
  [ClaimStatus.EXPIRED]: {
    label: 'Expired',
    badgeClass: 'bg-orange-100 text-orange-800 border-orange-200',
  },
  [ClaimStatus.NO_SHOW]: {
    label: 'No-Show',
    badgeClass: 'bg-rose-100 text-rose-800 border-rose-200',
  },
};

export const ORG_STATUS_META: Record<
  OrganizationStatus,
  { label: string; badgeClass: string }
> = {
  [OrganizationStatus.PENDING]: {
    label: 'Pending Review',
    badgeClass: 'bg-amber-100 text-amber-800 border-amber-200',
  },
  [OrganizationStatus.APPROVED]: {
    label: 'Verified & Approved',
    badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  },
  [OrganizationStatus.REJECTED]: {
    label: 'Rejected',
    badgeClass: 'bg-rose-100 text-rose-800 border-rose-200',
  },
};

export const REPORT_STATUS_META: Record<
  ReportStatus,
  { label: string; badgeClass: string }
> = {
  [ReportStatus.OPEN]: {
    label: 'Open',
    badgeClass: 'bg-rose-100 text-rose-800 border-rose-200',
  },
  [ReportStatus.UNDER_REVIEW]: {
    label: 'Under Review',
    badgeClass: 'bg-amber-100 text-amber-800 border-amber-200',
  },
  [ReportStatus.RESOLVED]: {
    label: 'Resolved',
    badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  },
  [ReportStatus.DISMISSED]: {
    label: 'Dismissed',
    badgeClass: 'bg-slate-200 text-slate-700 border-slate-300',
  },
};

export const ROLE_META: Record<Role, { label: string; badgeClass: string }> = {
  [Role.DONOR]: {
    label: 'Donor',
    badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  },
  [Role.RECEIVER]: {
    label: 'Receiver',
    badgeClass: 'bg-sky-100 text-sky-800 border-sky-200',
  },
  [Role.VOLUNTEER]: {
    label: 'Volunteer',
    badgeClass: 'bg-violet-100 text-violet-800 border-violet-200',
  },
  [Role.ADMIN]: {
    label: 'Admin',
    badgeClass: 'bg-amber-100 text-amber-900 border-amber-300',
  },
};

export const NOTIFICATION_LABELS: Record<NotificationType, string> = {
  [NotificationType.LISTING_CREATED]: 'New Listing Nearby',
  [NotificationType.CLAIM_CREATED]: 'New Claim Request',
  [NotificationType.CLAIM_CONFIRMED]: 'Claim Confirmed',
  [NotificationType.CLAIM_COMPLETED]: 'Pickup Completed',
  [NotificationType.CLAIM_CANCELLED]: 'Claim Cancelled',
  [NotificationType.CLAIM_EXPIRED]: 'Claim Expired',
  [NotificationType.CLAIM_NO_SHOW]: 'Claim No-Show',
  [NotificationType.LISTING_EXPIRING]: 'Listing Expiring Soon',
  [NotificationType.LISTING_EXPIRED]: 'Listing Expired',
  [NotificationType.ORGANIZATION_APPROVED]: 'Organization Approved',
  [NotificationType.ORGANIZATION_REJECTED]: 'Organization Rejected',
};

export function formatDistanceKm(distance?: number | null): string {
  if (distance === undefined || distance === null || Number.isNaN(distance)) {
    return '';
  }
  return `${distance.toFixed(1)} km`;
}

export function formatDateTime(iso?: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatRelativeTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const diffMs = d.getTime() - Date.now();
  const absMin = Math.round(Math.abs(diffMs) / 60000);
  if (absMin < 1) return diffMs >= 0 ? 'in <1 min' : 'just now';
  if (absMin < 60) {
    return diffMs >= 0 ? `in ${absMin}m` : `${absMin}m ago`;
  }
  const absHours = Math.round(absMin / 60);
  if (absHours < 24) {
    return diffMs >= 0 ? `in ${absHours}h` : `${absHours}h ago`;
  }
  const absDays = Math.round(absHours / 24);
  return diffMs >= 0 ? `in ${absDays}d` : `${absDays}d ago`;
}

export const CRON_PRESETS = [
  { label: 'Daily at 6:00 PM', cron: '0 18 * * *', description: 'Every day at 18:00' },
  { label: 'Weekdays at 5:30 PM', cron: '30 17 * * 1-5', description: 'Mon–Fri at 17:30' },
  { label: 'Weekly (Fridays 4:00 PM)', cron: '0 16 * * 5', description: 'Every Friday at 16:00' },
  { label: 'Monthly (1st at 10:00 AM)', cron: '0 10 1 * *', description: '1st of every month at 10:00' },
  { label: 'Yearly (Jan 1st 9:00 AM)', cron: '0 9 1 1 *', description: 'Every Jan 1st at 09:00' },
];

export function describeCron(cron?: string | null): string {
  if (!cron) return 'Not scheduled';
  const preset = CRON_PRESETS.find((p) => p.cron === cron.trim());
  if (preset) return preset.description;

  const parts = cron.trim().split(/\s+/);
  if (parts.length !== 5) return `Custom schedule (${cron})`;
  const [min, hour, dom, month, dow] = parts;
  const timeStr =
    hour !== '*' && min !== '*'
      ? `at ${hour.padStart(2, '0')}:${min.padStart(2, '0')}`
      : 'recurring';
  if (dom === '*' && month === '*' && dow === '*') return `Daily ${timeStr}`;
  if (dom === '*' && month === '*' && dow !== '*') return `Weekly (day ${dow}) ${timeStr}`;
  if (dom !== '*' && month === '*') return `Monthly (day ${dom}) ${timeStr}`;
  if (dom !== '*' && month !== '*') return `Yearly (${month}/${dom}) ${timeStr}`;
  return `Cron: ${cron}`;
}

export function getNextCronDate(cron?: string | null, untilIso?: string | null): Date | null {
  if (!cron) return null;
  const parts = cron.trim().split(/\s+/);
  if (parts.length !== 5) return null;

  const [minPart, hourPart, domPart, monthPart, dowPart] = parts;
  const targetMin = /^\d+$/.test(minPart) ? Math.min(59, Math.max(0, Number(minPart))) : 0;
  const targetHour = /^\d+$/.test(hourPart) ? Math.min(23, Math.max(0, Number(hourPart))) : 12;

  const now = new Date();
  const candidate = new Date(now);
  candidate.setSeconds(0, 0);
  candidate.setMinutes(targetMin);
  candidate.setHours(targetHour);

  for (let i = 0; i < 366; i++) {
    const check = new Date(candidate.getTime() + i * 86400000);
    if (check.getTime() <= now.getTime()) continue;

    const matchDow =
      dowPart === '*' ||
      dowPart.split(',').some((seg) => {
        if (seg.includes('-')) {
          const [s, e] = seg.split('-').map(Number);
          return check.getDay() >= s && check.getDay() <= e;
        }
        return Number(seg) === check.getDay();
      });

    const matchDom = domPart === '*' || Number(domPart) === check.getDate();
    const matchMonth = monthPart === '*' || Number(monthPart) === check.getMonth() + 1;

    if (matchDow && matchDom && matchMonth) {
      if (untilIso) {
        const until = new Date(untilIso);
        if (!Number.isNaN(until.getTime()) && check.getTime() > until.getTime()) {
          return null;
        }
      }
      return check;
    }
  }
  return null;
}

export function decodeJwtExpiry(token: string): number | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')));
    if (typeof payload.exp === 'number') {
      return payload.exp * 1000;
    }
    return null;
  } catch {
    return null;
  }
}

export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}
