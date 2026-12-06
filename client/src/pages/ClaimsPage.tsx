import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CheckCircle2,
  ClipboardList,
  Flag,
  KeyRound,
  Plus,
  Star,
  UserCheck,
  XCircle,
  AlertTriangle,
} from 'lucide-react';
import { claimsApi, listingsApi } from '@/api/services';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import {
  Claim,
  ClaimStatus,
  ListingStatus,
  NormalizedApiError,
  Role,
  VALID_CLAIM_TRANSITIONS,
} from '@/types/api';
import {
  CATEGORY_LABELS,
  UNIT_LABELS,
  formatDateTime,
} from '@/utils/format';
import { ClaimStatusBadge } from '@/components/common/StatusBadge';
import { TableSkeleton } from '@/components/common/Skeletons';
import { ErrorState } from '@/components/common/ErrorState';
import { ClaimFormModal } from '@/components/claims/ClaimFormModal';
import { ReviewModal } from '@/components/claims/ReviewModal';
import { ReportModal } from '@/components/common/ReportModal';

export const ClaimsPage: React.FC = () => {
  const { user, hasRole } = useAuth();
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const [statusFilter, setStatusFilter] = useState<ClaimStatus | ''>('');
  const [newClaimOpen, setNewClaimOpen] = useState(false);
  const [reviewClaim, setReviewClaim] = useState<Claim | null>(null);
  const [reportClaim, setReportClaim] = useState<Claim | null>(null);

  const claimsQuery = useQuery({
    queryKey: ['claims', statusFilter],
    queryFn: () => claimsApi.list(statusFilter),
    retry: 1,
  });

  const availableListingsQuery = useQuery({
    queryKey: ['listings', 'for-claim-modal'],
    queryFn: () => listingsApi.list({ status: ListingStatus.AVAILABLE, limit: 20 }),
    enabled: hasRole(Role.RECEIVER, Role.VOLUNTEER),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: ClaimStatus }) =>
      claimsApi.update(id, { status }),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ['claims'] });
      queryClient.invalidateQueries({ queryKey: ['listings'] });
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      showToast({
        variant: 'success',
        title: `Claim ${updated.status}`,
        message: `Updated status for ${updated.listing.title}.`,
      });
    },
    onError: (err: NormalizedApiError) => {
      showToast({
        variant: 'error',
        title: 'Action Failed',
        message: err.message,
      });
    },
  });

  const claims = claimsQuery.data || [];

  const renderTransitions = (claim: Claim) => {
    const allowed = VALID_CLAIM_TRANSITIONS[claim.status] || [];
    const isDonorOrAdmin = hasRole(Role.DONOR, Role.ADMIN);
    const isReceiver = user?.id === claim.receiver?.id || hasRole(Role.RECEIVER, Role.VOLUNTEER);

    return (
      <div className="flex flex-wrap items-center gap-2">
        {isDonorOrAdmin && allowed.includes(ClaimStatus.CONFIRMED) && (
          <button
            type="button"
            disabled={updateMutation.isPending}
            onClick={() =>
              updateMutation.mutate({ id: claim.id, status: ClaimStatus.CONFIRMED })
            }
            className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
          >
            <UserCheck className="h-3.5 w-3.5" />
            Confirm Pickup
          </button>
        )}

        {isDonorOrAdmin && allowed.includes(ClaimStatus.COMPLETED) && (
          <button
            type="button"
            disabled={updateMutation.isPending}
            onClick={() =>
              updateMutation.mutate({ id: claim.id, status: ClaimStatus.COMPLETED })
            }
            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            Mark Completed
          </button>
        )}

        {isDonorOrAdmin && allowed.includes(ClaimStatus.NO_SHOW) && (
          <button
            type="button"
            disabled={updateMutation.isPending}
            onClick={() =>
              updateMutation.mutate({ id: claim.id, status: ClaimStatus.NO_SHOW })
            }
            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
          >
            <AlertTriangle className="h-3.5 w-3.5" />
            No-Show
          </button>
        )}

        {(isDonorOrAdmin || isReceiver) && allowed.includes(ClaimStatus.CANCELLED) && (
          <button
            type="button"
            disabled={updateMutation.isPending}
            onClick={() =>
              updateMutation.mutate({ id: claim.id, status: ClaimStatus.CANCELLED })
            }
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <XCircle className="h-3.5 w-3.5" />
            Cancel
          </button>
        )}

        {claim.status === ClaimStatus.COMPLETED && !claim.hasReview && isReceiver && (
          <button
            type="button"
            onClick={() => setReviewClaim(claim)}
            className="inline-flex items-center gap-1 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-600"
          >
            <Star className="h-3.5 w-3.5" />
            Leave Review
          </button>
        )}

        <button
          type="button"
          onClick={() => setReportClaim(claim)}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-500 hover:text-rose-700 hover:border-rose-200"
        >
          <Flag className="h-3.5 w-3.5" />
          Report
        </button>
      </div>
    );
  };

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Food Surplus Claims
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Track pickup verification codes, confirmations, and completed transfers
          </p>
        </div>

        {hasRole(Role.RECEIVER, Role.VOLUNTEER) && (
          <button
            type="button"
            onClick={() => setNewClaimOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 shadow-sm"
          >
            <Plus className="h-4 w-4" />
            New Claim
          </button>
        )}
      </div>

      {/* Status Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {(['', ...Object.values(ClaimStatus)] as Array<ClaimStatus | ''>).map((st) => (
          <button
            key={st || 'ALL'}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold border transition-colors ${
              statusFilter === st
                ? 'bg-emerald-600 text-white border-emerald-600'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {st ? st.replace('_', ' ') : 'All Claims'}
          </button>
        ))}
      </div>

      {/* Claims List */}
      {claimsQuery.isLoading ? (
        <TableSkeleton rows={4} cols={4} />
      ) : claimsQuery.isError ? (
        <ErrorState
          error={claimsQuery.error}
          onRetry={() => claimsQuery.refetch()}
        />
      ) : claims.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center">
          <ClipboardList className="h-12 w-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-lg font-bold text-slate-900">No Claims Found</h3>
          <p className="text-sm text-slate-600 mt-1">
            Browse available surplus food to submit a new claim.
          </p>
          <Link
            to="/listings"
            className="mt-4 inline-block rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            Browse Listings
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {claims.map((claim) => (
            <div
              key={claim.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            >
              <div className="space-y-2 flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <ClaimStatusBadge status={claim.status} />
                  <span className="text-xs font-semibold text-emerald-700">
                    {CATEGORY_LABELS[claim.listing.category]}
                  </span>
                  <span className="text-xs text-slate-400">
                    · Requested {formatDateTime(claim.createdAt)}
                  </span>
                </div>

                <Link
                  to={`/listings/${claim.listing.id}`}
                  className="block text-lg font-bold text-slate-900 hover:text-emerald-700"
                >
                  {claim.listing.title}
                </Link>

                <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-slate-600">
                  <span>
                    Quantity:{' '}
                    <strong>
                      {claim.quantity}{' '}
                      {claim.listing.unit ? UNIT_LABELS[claim.listing.unit] : ''}
                    </strong>
                  </span>
                  {claim.receiver && (
                    <span>
                      Receiver: <strong>{claim.receiver.name}</strong>
                    </span>
                  )}
                  {claim.listing.donor && (
                    <span>
                      Donor: <strong>{claim.listing.donor.name}</strong>
                    </span>
                  )}
                </div>

                {claim.note && (
                  <p className="text-xs text-slate-600 bg-slate-50 rounded-xl px-3 py-2 border border-slate-100">
                    &ldquo;{claim.note}&rdquo;
                  </p>
                )}

                <div className="pt-1">{renderTransitions(claim)}</div>
              </div>

              {/* Pickup Code Box */}
              <div className="lg:w-52 shrink-0 rounded-2xl border border-emerald-200 bg-emerald-50/80 p-4 text-center">
                <div className="flex items-center justify-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-800">
                  <KeyRound className="h-3.5 w-3.5" />
                  Pickup Code
                </div>
                <p className="mt-1 text-2xl font-extrabold font-mono tracking-wider text-emerald-950">
                  {claim.pickupCode.code || `•••• ${claim.pickupCode.last4}`}
                </p>
                <p className="text-[11px] text-emerald-700 mt-0.5">
                  Last 4: <strong>{claim.pickupCode.last4}</strong>
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      <ClaimFormModal
        open={newClaimOpen}
        onClose={() => setNewClaimOpen(false)}
        listing={null}
        availableListings={availableListingsQuery.data?.data || []}
      />

      <ReviewModal
        open={Boolean(reviewClaim)}
        onClose={() => setReviewClaim(null)}
        claim={reviewClaim}
      />

      {reportClaim && (
        <ReportModal
          open={Boolean(reportClaim)}
          onClose={() => setReportClaim(null)}
          targetType="CLAIM"
          targetId={reportClaim.id}
          targetLabel={`Claim on ${reportClaim.listing.title}`}
        />
      )}
    </div>
  );
};
