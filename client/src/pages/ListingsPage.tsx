import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  LayoutGrid,
  Map as MapIcon,
  PlusCircle,
  Search,
  SlidersHorizontal,
  ChevronLeft,
  ChevronRight,
  PackageOpen,
} from 'lucide-react';
import { listingsApi } from '@/api/services';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import {
  FoodCategory,
  Listing,
  ListingStatus,
  Role,
} from '@/types/api';
import { CATEGORY_LABELS, LISTING_STATUS_META } from '@/utils/format';
import { ListingCard } from '@/components/listings/ListingCard';
import { ListingCardSkeleton } from '@/components/common/Skeletons';
import { ErrorState } from '@/components/common/ErrorState';
import { ListingsMap } from '@/components/map/ListingsMap';
import { ClaimFormModal } from '@/components/claims/ClaimFormModal';

export const ListingsPage: React.FC = () => {
  const { user, isAuthenticated, hasRole } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [viewMode, setViewMode] = useState<'grid' | 'map'>('grid');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<FoodCategory | ''>('');
  const [status, setStatus] = useState<ListingStatus | ''>('');
  const [lat, setLat] = useState<number>(user?.location?.lat ?? -1.2921);
  const [lng, setLng] = useState<number>(user?.location?.lng ?? 36.8219);
  const [radiusKm, setRadiusKm] = useState<number>(user?.radiusKm ?? 15);
  const [page, setPage] = useState<number>(1);
  const limit = 9;

  const [claimListing, setClaimListing] = useState<Listing | null>(null);

  const query = useQuery({
    queryKey: [
      'listings',
      { search, category, status, lat, lng, radiusKm, page, limit },
    ],
    queryFn: () =>
      listingsApi.list({
        search: search || undefined,
        category: category || undefined,
        status: status || undefined,
        lat,
        lng,
        radiusKm,
        page,
        limit,
      }),
    retry: 1,
  });

  const handleClaim = (listing: Listing) => {
    if (!isAuthenticated) {
      showToast({
        variant: 'info',
        title: 'Sign in required',
        message: 'Sign in as a Receiver or Volunteer to claim surplus food.',
      });
      navigate('/auth');
      return;
    }
    setClaimListing(listing);
  };

  const listings = query.data?.data || [];
  const meta = query.data?.meta;

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Surplus Food Listings
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Browse real-time surplus food within{' '}
            <strong className="text-emerald-700">{radiusKm} km</strong> of your selected
            location
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {/* Grid / Map View Toggle */}
          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                viewMode === 'grid'
                  ? 'bg-emerald-600 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <LayoutGrid className="h-4 w-4" />
              Grid
            </button>
            <button
              type="button"
              onClick={() => setViewMode('map')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                viewMode === 'map'
                  ? 'bg-emerald-600 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <MapIcon className="h-4 w-4" />
              Map
            </button>
          </div>

          {hasRole(Role.DONOR, Role.ADMIN) && (
            <Link
              to="/listings/new"
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs sm:text-sm font-bold text-white hover:bg-emerald-700 shadow-sm"
            >
              <PlusCircle className="h-4 w-4" />
              New Listing
            </Link>
          )}
        </div>
      </div>

      {/* Filters Bar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Search Input */}
          <div className="relative">
            <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search food, donor, kitchen..."
              className="w-full rounded-xl border border-slate-300 pl-10 pr-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
            />
          </div>

          {/* Category Select */}
          <select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value as FoodCategory | '');
              setPage(1);
            }}
            aria-label="Filter by food category"
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
          >
            <option value="">All Categories</option>
            {Object.values(FoodCategory).map((c) => (
              <option key={c} value={c}>
                {CATEGORY_LABELS[c]}
              </option>
            ))}
          </select>

          {/* Status Select */}
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value as ListingStatus | '');
              setPage(1);
            }}
            aria-label="Filter by listing status"
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
          >
            <option value="">All Statuses</option>
            {Object.values(ListingStatus).map((s) => (
              <option key={s} value={s}>
                {LISTING_STATUS_META[s].label}
              </option>
            ))}
          </select>

          {/* Radius Slider */}
          <div className="flex flex-col justify-center px-1">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-700 mb-1">
              <span className="inline-flex items-center gap-1">
                <SlidersHorizontal className="h-3.5 w-3.5 text-emerald-600" />
                Max Distance
              </span>
              <span className="text-emerald-700 font-bold">{radiusKm} km</span>
            </div>
            <input
              type="range"
              min={1}
              max={50}
              value={radiusKm}
              onChange={(e) => {
                setRadiusKm(Number(e.target.value));
                setPage(1);
              }}
              className="w-full accent-emerald-600 cursor-pointer"
            />
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      {query.isError ? (
        <ErrorState error={query.error} onRetry={() => query.refetch()} />
      ) : viewMode === 'map' ? (
        <ListingsMap
          listings={listings}
          centerLat={lat}
          centerLng={lng}
          radiusKm={radiusKm}
          onLocationChange={(newLat, newLng) => {
            setLat(newLat);
            setLng(newLng);
            setPage(1);
          }}
          onRadiusChange={(km) => {
            setRadiusKm(km);
            setPage(1);
          }}
          onClaimListing={handleClaim}
        />
      ) : query.isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <ListingCardSkeleton key={i} />
          ))}
        </div>
      ) : listings.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center">
          <PackageOpen className="h-12 w-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-lg font-bold text-slate-900">No Matching Listings</h3>
          <p className="text-sm text-slate-600 mt-1">
            Try increasing your distance radius ({radiusKm} km) or clearing active filters.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setCategory('');
              setStatus('');
              setRadiusKm(25);
              setPage(1);
            }}
            className="mt-4 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {listings.map((item) => (
              <ListingCard key={item.id} listing={item} onClaim={handleClaim} />
            ))}
          </div>

          {/* Pagination */}
          {meta && meta.totalPages > 1 && (
            <div className="flex items-center justify-between pt-4 border-t border-slate-200">
              <p className="text-xs text-slate-600">
                Page <strong>{meta.page}</strong> of <strong>{meta.totalPages}</strong> (
                {meta.total} total listings)
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Prev
                </button>
                <button
                  type="button"
                  disabled={page >= meta.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </>
      )}

      <ClaimFormModal
        open={Boolean(claimListing)}
        onClose={() => setClaimListing(null)}
        listing={claimListing}
      />
    </div>
  );
};
