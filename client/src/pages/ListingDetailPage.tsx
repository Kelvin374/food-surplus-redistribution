import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import L from 'leaflet';
import {
  ArrowLeft,
  CalendarClock,
  Clock,
  Edit3,
  Flag,
  HandHeart,
  MapPin,
  Package,
  Repeat,
  ShieldAlert,
  Star,
  Store,
} from 'lucide-react';
import { listingsApi, reviewsApi } from '@/api/services';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import {
  ListingStatus,
  NormalizedApiError,
  Role,
  VALID_LISTING_TRANSITIONS,
} from '@/types/api';
import {
  CATEGORY_LABELS,
  LISTING_STATUS_META,
  UNIT_LABELS,
  describeCron,
  formatDateTime,
  formatDistanceKm,
  formatRelativeTime,
} from '@/utils/format';
import { ListingStatusBadge } from '@/components/common/StatusBadge';
import { ErrorState } from '@/components/common/ErrorState';
import { ClaimFormModal } from '@/components/claims/ClaimFormModal';
import { ReportModal } from '@/components/common/ReportModal';

export const ListingDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const [claimOpen, setClaimOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const miniMapRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);

  const listingQuery = useQuery({
    queryKey: ['listing', id],
    queryFn: () => listingsApi.getById(id!),
    enabled: Boolean(id),
    retry: 1,
  });

  const reviewsQuery = useQuery({
    queryKey: ['reviews', { listingId: id }],
    queryFn: () => reviewsApi.list({ listingId: id }),
    enabled: Boolean(id),
  });

  const statusMutation = useMutation({
    mutationFn: (nextStatus: ListingStatus) =>
      listingsApi.update(id!, { status: nextStatus }),
    onSuccess: (updated) => {
      queryClient.setQueryData(['listing', id], updated);
      queryClient.invalidateQueries({ queryKey: ['listings'] });
      showToast({
        variant: 'success',
        title: 'Status Updated',
        message: `Listing is now ${LISTING_STATUS_META[updated.status].label}.`,
      });
    },
    onError: (err: NormalizedApiError) => {
      showToast({
        variant: 'error',
        title: 'Status Update Failed',
        message: err.message,
      });
    },
  });

  const listing = listingQuery.data;

  // Render small Leaflet pin map for pickup coordinates
  useEffect(() => {
    if (!listing?.location || !miniMapRef.current) return;
    if (mapInstanceRef.current) {
      mapInstanceRef.current.remove();
      mapInstanceRef.current = null;
    }

    const map = L.map(miniMapRef.current, {
      center: [listing.location.lat, listing.location.lng],
      zoom: 14,
      scrollWheelZoom: false,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap',
    }).addTo(map);

    const pinIcon = L.divIcon({
      className: 'detail-pin',
      html: `<div style="width:22px;height:22px;border-radius:9999px;background:#059669;border:3px solid #fff;box-shadow:0 3px 10px rgba(0,0,0,0.3);"></div>`,
      iconSize: [22, 22],
      iconAnchor: [11, 11],
    });

    L.marker([listing.location.lat, listing.location.lng], { icon: pinIcon }).addTo(map);
    mapInstanceRef.current = map;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, [listing?.location?.lat, listing?.location?.lng]);

  if (listingQuery.isLoading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-10 animate-pulse space-y-6">
        <div className="h-8 w-40 bg-slate-200 rounded" />
        <div className="h-72 bg-slate-200 rounded-3xl" />
        <div className="h-40 bg-slate-200 rounded-2xl" />
      </div>
    );
  }

  if (listingQuery.isError || !listing) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-8">
        <ErrorState
          error={listingQuery.error}
          onRetry={() => listingQuery.refetch()}
        />
      </div>
    );
  }

  const isOwner = user && (user.id === listing.donor.id || user.role === Role.ADMIN);
  const canClaim =
    (listing.status === ListingStatus.AVAILABLE ||
      listing.status === ListingStatus.PARTIALLY_CLAIMED) &&
    listing.quantityLeft > 0 &&
    (!user || user.role === Role.RECEIVER || user.role === Role.VOLUNTEER);

  const validTransitions = VALID_LISTING_TRANSITIONS[listing.status] || [];

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Breadcrumb & Top Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/listings"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Listings
        </Link>

        <div className="flex items-center gap-2">
          {isOwner && (
            <Link
              to={`/listings/${listing.id}/edit`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Edit3 className="h-3.5 w-3.5" />
              Edit Listing
            </Link>
          )}
          {isAuthenticated && (
            <button
              type="button"
              onClick={() => setReportOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200"
            >
              <Flag className="h-3.5 w-3.5" />
              Report
            </button>
          )}
        </div>
      </div>

      {/* Hero Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm">
        <div className="lg:col-span-6">
          {listing.photoUrl ? (
            <img
              src={listing.photoUrl}
              alt={listing.title}
              className="w-full h-72 sm:h-80 object-cover rounded-2xl bg-slate-100"
            />
          ) : (
            <div className="w-full h-72 sm:h-80 rounded-2xl bg-emerald-50 border border-emerald-100 flex flex-col items-center justify-center text-emerald-700">
              <Package className="h-14 w-14 mb-2 opacity-60" />
              <span className="text-sm font-semibold">No Photo Uploaded</span>
            </div>
          )}
        </div>

        <div className="lg:col-span-6 flex flex-col justify-between space-y-5">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <ListingStatusBadge status={listing.status} />
              <span className="rounded-full bg-slate-100 px-3 py-0.5 text-xs font-semibold text-slate-700">
                {CATEGORY_LABELS[listing.category]}
              </span>
              {listing.isRecurring && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-0.5 text-xs font-semibold text-emerald-800">
                  <Repeat className="h-3.5 w-3.5" />
                  Recurring Batch
                </span>
              )}
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              {listing.title}
            </h1>

            {listing.description && (
              <p className="text-sm text-slate-600 leading-relaxed">
                {listing.description}
              </p>
            )}

            <div className="grid grid-cols-2 gap-3 pt-2">
              <div className="rounded-xl bg-slate-50 border border-slate-100 p-3">
                <span className="text-[11px] font-semibold uppercase text-slate-500">
                  Quantity Left
                </span>
                <p className="text-lg font-extrabold text-slate-900 mt-0.5">
                  {listing.quantityLeft} / {listing.quantity}{' '}
                  <span className="text-sm font-semibold text-slate-600">
                    {UNIT_LABELS[listing.unit]}
                  </span>
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 border border-slate-100 p-3">
                <span className="text-[11px] font-semibold uppercase text-slate-500">
                  Expires
                </span>
                <p className="text-sm font-bold text-slate-900 mt-1 flex items-center gap-1">
                  <Clock className="h-4 w-4 text-amber-600 shrink-0" />
                  {formatRelativeTime(listing.expiresAt)}
                </p>
                <p className="text-[11px] text-slate-500">
                  {formatDateTime(listing.expiresAt)}
                </p>
              </div>
            </div>

            {/* Donor & Tags */}
            <div className="space-y-2 pt-1 text-sm text-slate-700">
              <div className="flex items-center gap-2">
                <Store className="h-4 w-4 text-emerald-600 shrink-0" />
                <span>
                  Donated by{' '}
                  <strong>
                    {listing.donor?.organizationName || listing.donor?.name}
                  </strong>
                  {listing.donor.rating && (
                    <span className="ml-2 inline-flex items-center gap-0.5 text-xs font-semibold text-amber-600">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                      {listing.donor.rating}
                    </span>
                  )}
                </span>
              </div>

              {listing.location?.address && (
                <div className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-emerald-600 shrink-0" />
                  <span>
                    {listing.location.address}{' '}
                    {listing.location.distance !== undefined && (
                      <strong className="text-emerald-700">
                        ({formatDistanceKm(listing.location.distance)})
                      </strong>
                    )}
                  </span>
                </div>
              )}
            </div>

            {(listing.dietaryTags?.length || listing.allergens?.length) ? (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {listing.dietaryTags?.map((t) => (
                  <span
                    key={t}
                    className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-xs font-medium text-emerald-800"
                  >
                    {t}
                  </span>
                ))}
                {listing.allergens?.map((a) => (
                  <span
                    key={a}
                    className="rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-xs font-medium text-amber-800"
                  >
                    Contains {a}
                  </span>
                ))}
              </div>
            ) : null}
          </div>

          {/* Primary Action */}
          <div className="pt-2">
            {canClaim && (
              <button
                type="button"
                onClick={() => {
                  if (!isAuthenticated) {
                    navigate('/auth');
                    return;
                  }
                  setClaimOpen(true);
                }}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white hover:bg-emerald-700 shadow-sm"
              >
                <HandHeart className="h-4 w-4" />
                Claim Surplus Food
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Donor Status Transition Controls */}
      {isOwner && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Manage Listing Status
              </h2>
              <p className="text-xs text-slate-500">
                Only valid state machine transitions are enabled for the current status (
                {listing.status})
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {[
              ListingStatus.CLAIMED,
              ListingStatus.PICKED_UP,
              ListingStatus.EXPIRED,
              ListingStatus.CANCELLED,
            ].map((target) => {
              const allowed = validTransitions.includes(target);
              return (
                <button
                  key={target}
                  type="button"
                  disabled={!allowed || statusMutation.isPending}
                  onClick={() => statusMutation.mutate(target)}
                  className={`rounded-xl px-4 py-2 text-xs font-bold border transition-colors ${
                    allowed
                      ? 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                      : 'border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  Mark as {LISTING_STATUS_META[target].label}
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Pickup & Recurring Details + Mini Map */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 space-y-4">
          {listing.pickupInstructions && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-2 shadow-sm">
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <ShieldAlert className="h-4 w-4 text-emerald-600" />
                Pickup Instructions
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                {listing.pickupInstructions}
              </p>
            </div>
          )}

          {listing.isRecurring && (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5 space-y-2">
              <h2 className="text-sm font-bold text-emerald-950 flex items-center gap-1.5">
                <CalendarClock className="h-4 w-4 text-emerald-700" />
                Recurring Schedule
              </h2>
              <p className="text-xs text-emerald-900">
                Pattern: <strong>{describeCron(listing.recurringCron)}</strong>{' '}
                <code className="rounded bg-white/80 px-1.5 py-0.5 font-mono text-[11px]">
                  {listing.recurringCron}
                </code>
              </p>
              {listing.nextRecurringAt && (
                <p className="text-xs text-emerald-900">
                  Next occurrence:{' '}
                  <strong>{formatDateTime(listing.nextRecurringAt)}</strong>
                </p>
              )}
              {listing.recurringUntil && (
                <p className="text-xs text-emerald-800">
                  Active until: {formatDateTime(listing.recurringUntil)}
                </p>
              )}
            </div>
          )}

          {/* Community Reviews */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 shadow-sm">
            <h2 className="text-sm font-bold text-slate-900">
              Donor &amp; Listing Reviews
            </h2>
            {(reviewsQuery.data || []).length === 0 ? (
              <p className="text-xs text-slate-500">
                No reviews recorded for this batch yet.
              </p>
            ) : (
              <div className="space-y-3">
                {reviewsQuery.data!.map((rev) => (
                  <div
                    key={rev.id}
                    className="rounded-xl bg-slate-50 border border-slate-100 p-3 space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-900">
                        {rev.reviewerName || 'Community Member'}
                      </span>
                      <span className="inline-flex items-center gap-0.5 text-xs font-bold text-amber-600">
                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                        {rev.rating}/5
                      </span>
                    </div>
                    {rev.comment && (
                      <p className="text-xs text-slate-600">{rev.comment}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Location Map */}
        <div className="lg:col-span-6 rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-sm">
          <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
            <span className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-emerald-600" />
              Pickup Location
            </span>
            {listing.location && (
              <span className="text-xs font-mono text-slate-500">
                {listing.location.lat.toFixed(4)}, {listing.location.lng.toFixed(4)}
              </span>
            )}
          </div>
          <div ref={miniMapRef} className="h-72 w-full bg-slate-100" />
        </div>
      </div>

      <ClaimFormModal
        open={claimOpen}
        onClose={() => setClaimOpen(false)}
        listing={listing}
      />

      <ReportModal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        targetType="LISTING"
        targetId={listing.id}
        targetLabel={listing.title}
      />
    </div>
  );
};
