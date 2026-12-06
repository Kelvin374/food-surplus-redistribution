import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Clock,
  MapPin,
  Repeat,
  Package,
  Store,
  ArrowRight,
  CheckCircle2,
  Archive,
  HandHeart,
} from 'lucide-react';
import { Listing, ListingStatus, Role } from '@/types/api';
import {
  CATEGORY_LABELS,
  UNIT_LABELS,
  formatDateTime,
  formatDistanceKm,
  formatRelativeTime,
} from '@/utils/format';
import { ListingStatusBadge } from '@/components/common/StatusBadge';
import { useAuth } from '@/context/AuthContext';

interface ListingCardProps {
  listing: Listing;
  onClaim?: (listing: Listing) => void;
  compact?: boolean;
}

const FALLBACK_IMAGE =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="360" viewBox="0 0 600 360">
      <defs>
        <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#ecfdf5"/>
          <stop offset="100%" stop-color="#d1fae5"/>
        </linearGradient>
      </defs>
      <rect width="600" height="360" fill="url(#g)"/>
      <circle cx="300" cy="155" r="52" fill="#a7f3d0"/>
      <path d="M278 165c0-20 18-36 40-36-2 22-18 38-40 36z" fill="#059669"/>
      <path d="M276 172h48v10a18 18 0 0 1-18 18h-12a18 18 0 0 1-18-18v-10z" fill="#047857"/>
      <text x="300" y="242" text-anchor="middle" fill="#065f46" font-family="system-ui,sans-serif" font-size="16" font-weight="600">Surplus Food Listing</text>
    </svg>`,
  );

export const ListingCard: React.FC<ListingCardProps> = ({
  listing,
  onClaim,
  compact = false,
}) => {
  const { user } = useAuth();
  const [imgSrc, setImgSrc] = useState<string>(listing.photoUrl || FALLBACK_IMAGE);

  const canClaimRole =
    !user || user.role === Role.RECEIVER || user.role === Role.VOLUNTEER;

  const isExpiringSoon =
    listing.status === ListingStatus.AVAILABLE &&
    new Date(listing.expiresAt).getTime() - Date.now() < 6 * 3600 * 1000 &&
    new Date(listing.expiresAt).getTime() > Date.now();

  const renderActions = () => {
    switch (listing.status) {
      case ListingStatus.AVAILABLE:
        return (
          <div className="flex items-center gap-2">
            {canClaimRole && onClaim && (
              <button
                type="button"
                onClick={() => onClaim(listing)}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-emerald-700 transition-colors shadow-sm"
              >
                <HandHeart className="h-4 w-4" />
                Claim
              </button>
            )}
            <Link
              to={`/listings/${listing.id}`}
              className={`inline-flex items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors ${
                !canClaimRole || !onClaim ? 'flex-1' : ''
              }`}
            >
              View Details
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        );

      case ListingStatus.PARTIALLY_CLAIMED:
        return (
          <div className="flex items-center gap-2">
            <Link
              to={`/listings/${listing.id}`}
              className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-500 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-amber-600 transition-colors"
            >
              View Details ({listing.quantityLeft} left)
            </Link>
          </div>
        );

      case ListingStatus.CLAIMED:
        return (
          <Link
            to="/claims"
            className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-50 border border-blue-200 px-3.5 py-2 text-xs sm:text-sm font-semibold text-blue-700 hover:bg-blue-100 transition-colors"
          >
            View Claim Status
          </Link>
        );

      case ListingStatus.PICKED_UP:
        return (
          <Link
            to={`/listings/${listing.id}`}
            className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-teal-50 border border-teal-200 px-3.5 py-2 text-xs sm:text-sm font-semibold text-teal-800 hover:bg-teal-100 transition-colors"
          >
            <CheckCircle2 className="h-4 w-4" />
            Completed
          </Link>
        );

      case ListingStatus.EXPIRED:
      case ListingStatus.CANCELLED:
      default:
        return (
          <Link
            to={`/listings/${listing.id}`}
            className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-100 border border-slate-200 px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-600 hover:bg-slate-200 transition-colors"
          >
            <Archive className="h-4 w-4" />
            View Archived
          </Link>
        );
    }
  };

  return (
    <article className="group bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-md transition-all flex flex-col">
      <Link to={`/listings/${listing.id}`} className="relative block overflow-hidden bg-slate-100">
        <img
          src={imgSrc}
          alt={listing.title}
          onError={() => setImgSrc(FALLBACK_IMAGE)}
          className={`w-full object-cover group-hover:scale-[1.02] transition-transform duration-300 ${
            compact ? 'h-36' : 'h-48'
          }`}
          loading="lazy"
        />
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          <ListingStatusBadge status={listing.status} />
          {listing.isRecurring && (
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-900/80 backdrop-blur-sm px-2.5 py-0.5 text-[11px] font-semibold text-white">
              <Repeat className="h-3 w-3 text-emerald-300" />
              Recurring
            </span>
          )}
        </div>
        {listing.location?.distance !== undefined && (
          <span className="absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-full bg-white/95 backdrop-blur-sm px-2.5 py-1 text-xs font-bold text-slate-800 shadow-sm">
            <MapPin className="h-3.5 w-3.5 text-emerald-600" />
            {formatDistanceKm(listing.location.distance)}
          </span>
        )}
      </Link>

      <div className="p-4 flex-1 flex flex-col">
        <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
          <span className="font-semibold text-emerald-700 uppercase tracking-wider">
            {CATEGORY_LABELS[listing.category]}
          </span>
          <span className="inline-flex items-center gap-1 font-semibold text-slate-700">
            <Package className="h-3.5 w-3.5 text-slate-400" />
            {listing.quantityLeft}/{listing.quantity} {UNIT_LABELS[listing.unit]}
          </span>
        </div>

        <Link
          to={`/listings/${listing.id}`}
          className="mt-1.5 text-base font-bold text-slate-900 group-hover:text-emerald-700 transition-colors line-clamp-2"
        >
          {listing.title}
        </Link>

        {!compact && listing.description && (
          <p className="mt-1 text-xs text-slate-600 line-clamp-2 leading-relaxed">
            {listing.description}
          </p>
        )}

        <div className="mt-3 space-y-1.5 text-xs text-slate-500">
          <div className="flex items-center gap-1.5">
            <Store className="h-3.5 w-3.5 text-slate-400 shrink-0" />
            <span className="truncate">
              {listing.donor?.organizationName || listing.donor?.name}
            </span>
          </div>
          <div
            className={`flex items-center gap-1.5 ${
              isExpiringSoon ? 'text-amber-700 font-semibold' : ''
            }`}
          >
            <Clock className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">
              Expires {formatRelativeTime(listing.expiresAt)} ({formatDateTime(listing.expiresAt)})
            </span>
          </div>
        </div>

        <div className="mt-4 pt-3 border-t border-slate-100 mt-auto">
          {renderActions()}
        </div>
      </div>
    </article>
  );
};
