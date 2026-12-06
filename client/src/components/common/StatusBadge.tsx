import React from 'react';
import {
  ClaimStatus,
  ListingStatus,
  OrganizationStatus,
  ReportStatus,
  Role,
} from '@/types/api';
import {
  CLAIM_STATUS_META,
  LISTING_STATUS_META,
  ORG_STATUS_META,
  REPORT_STATUS_META,
  ROLE_META,
} from '@/utils/format';

export const ListingStatusBadge: React.FC<{ status: ListingStatus; className?: string }> = ({
  status,
  className = '',
}) => {
  const meta = LISTING_STATUS_META[status] || LISTING_STATUS_META[ListingStatus.AVAILABLE];
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${meta.badgeClass} ${className}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`} />
      {meta.label}
    </span>
  );
};

export const ClaimStatusBadge: React.FC<{ status: ClaimStatus; className?: string }> = ({
  status,
  className = '',
}) => {
  const meta = CLAIM_STATUS_META[status] || CLAIM_STATUS_META[ClaimStatus.PENDING];
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${meta.badgeClass} ${className}`}
    >
      {meta.label}
    </span>
  );
};

export const OrganizationStatusBadge: React.FC<{
  status: OrganizationStatus;
  className?: string;
}> = ({ status, className = '' }) => {
  const meta = ORG_STATUS_META[status] || ORG_STATUS_META[OrganizationStatus.PENDING];
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${meta.badgeClass} ${className}`}
    >
      {meta.label}
    </span>
  );
};

export const ReportStatusBadge: React.FC<{ status: ReportStatus; className?: string }> = ({
  status,
  className = '',
}) => {
  const meta = REPORT_STATUS_META[status] || REPORT_STATUS_META[ReportStatus.OPEN];
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${meta.badgeClass} ${className}`}
    >
      {meta.label}
    </span>
  );
};

export const RoleBadge: React.FC<{ role: Role; className?: string }> = ({
  role,
  className = '',
}) => {
  const meta = ROLE_META[role] || ROLE_META[Role.RECEIVER];
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold uppercase tracking-wide border ${meta.badgeClass} ${className}`}
    >
      {meta.label}
    </span>
  );
};
