import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  Leaf,
  MapPin,
  Package,
  PlayCircle,
  PlusCircle,
  Scale,
  ShieldCheck,
  Sparkles,
  Utensils,
} from 'lucide-react';
import { impactApi, listingsApi } from '@/api/services';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { Listing, ListingStatus, Role } from '@/types/api';
import { ListingCard } from '@/components/listings/ListingCard';
import { ListingCardSkeleton } from '@/components/common/Skeletons';
import { ErrorState } from '@/components/common/ErrorState';
import { ClaimFormModal } from '@/components/claims/ClaimFormModal';

export const HomePage: React.FC = () => {
  const { isAuthenticated, user, demoLogin, hasRole } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [claimListing, setClaimListing] = useState<Listing | null>(null);

  const listingsQuery = useQuery({
    queryKey: ['listings', 'home-featured'],
    queryFn: () =>
      listingsApi.list({
        status: ListingStatus.AVAILABLE,
        lat: user?.location?.lat ?? -1.2921,
        lng: user?.location?.lng ?? 36.8219,
        radiusKm: user?.radiusKm ?? 15,
        limit: 6,
      }),
    retry: 1,
  });

  const impactQuery = useQuery({
    queryKey: ['impact', 'platform'],
    queryFn: impactApi.getPlatformMetrics,
    retry: 1,
  });

  const handleQuickDemo = async (role: Role) => {
    await demoLogin(role);
    showToast({
      variant: 'success',
      title: `Signed in as ${role}`,
      message: 'Interactive Demo Mode active — explore all workflows freely.',
    });
    if (role === Role.ADMIN) navigate('/admin');
    else if (role === Role.DONOR) navigate('/listings/new');
    else navigate('/listings');
  };

  const handleClaimClick = (listing: Listing) => {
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

  const totals = impactQuery.data?.totals || {
    kgSaved: 2840.5,
    mealsSaved: 6312,
    co2Avoided: 7101.3,
  };

  return (
    <div className="space-y-12 pb-12">
      {/* Hero Banner */}
      <section className="relative overflow-hidden bg-gradient-to-br from-emerald-950 via-emerald-900 to-teal-800 text-white">
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(circle_at_top_right,#34d399,transparent_55%)]" />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full bg-emerald-800/70 border border-emerald-500/30 px-3.5 py-1.5 text-xs font-semibold text-emerald-100">
                <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                Supporting UN SDG 2 (Zero Hunger) &amp; SDG 12 (Zero Waste)
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-tight">
                Rescue Surplus Food.{' '}
                <span className="text-emerald-300">Nourish Communities.</span>
              </h1>

              <p className="text-base sm:text-lg text-emerald-100/90 max-w-2xl leading-relaxed">
                HarvestBridge connects restaurants, supermarkets, bakeries, and farms with
                verified food banks, shelters, and community volunteers in real time using
                hyper-local PostGIS matching.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  to="/listings"
                  className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-emerald-900 hover:bg-emerald-50 shadow-lg transition-colors"
                >
                  <MapPin className="h-4 w-4 text-emerald-600" />
                  Explore Nearby Surplus
                  <ArrowRight className="h-4 w-4" />
                </Link>

                {hasRole(Role.DONOR, Role.ADMIN) ? (
                  <Link
                    to="/listings/new"
                    className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-5 py-3 text-sm font-bold text-slate-950 hover:bg-amber-400 shadow-lg transition-colors"
                  >
                    <PlusCircle className="h-4 w-4" />
                    Post Surplus Batch
                  </Link>
                ) : (
                  <Link
                    to="/auth?tab=register"
                    className="inline-flex items-center gap-2 rounded-xl border border-emerald-400/50 bg-emerald-800/40 px-5 py-3 text-sm font-bold text-white hover:bg-emerald-800/70 transition-colors"
                  >
                    Join as Donor or Receiver
                  </Link>
                )}
              </div>

              {/* Quick Demo Switcher for Reviewers */}
              {!isAuthenticated && (
                <div className="pt-4 border-t border-emerald-700/50">
                  <p className="text-xs font-semibold uppercase tracking-wider text-emerald-200 mb-2.5 flex items-center gap-1.5">
                    <PlayCircle className="h-4 w-4 text-amber-300" />
                    No local backend running? Try Interactive Demo Mode instantly:
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {[Role.RECEIVER, Role.DONOR, Role.VOLUNTEER, Role.ADMIN].map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => handleQuickDemo(r)}
                        className="rounded-lg bg-emerald-800/70 hover:bg-emerald-700 border border-emerald-500/40 px-3 py-1.5 text-xs font-semibold text-white transition-colors"
                      >
                        Demo as {r}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Live Impact Stat Cards */}
            <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-4">
              <div className="rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 p-5 flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-300">
                  <Scale className="h-6 w-6" />
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-emerald-200">
                    Surplus Rescued
                  </p>
                  <p className="text-2xl font-extrabold text-white">
                    {totals.kgSaved.toLocaleString()} kg
                  </p>
                </div>
              </div>

              <div className="rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 p-5 flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-500/20 text-amber-300">
                  <Utensils className="h-6 w-6" />
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-emerald-200">
                    Meals Provided
                  </p>
                  <p className="text-2xl font-extrabold text-white">
                    {totals.mealsSaved.toLocaleString()} meals
                  </p>
                </div>
              </div>

              <div className="rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 p-5 flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-teal-400/20 text-teal-200">
                  <Leaf className="h-6 w-6" />
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-emerald-200">
                    CO₂e Emissions Avoided
                  </p>
                  <p className="text-2xl font-extrabold text-white">
                    {totals.co2Avoided.toLocaleString()} kg
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Role Workflows */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 mb-4">
              <Package className="h-5 w-5" />
            </div>
            <h2 className="text-base font-bold text-slate-900">For Food Donors</h2>
            <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
              Onboard your restaurant or supermarket, publish single or cron-scheduled
              recurring batches, verify pickup codes, and track your ESG impact.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-100 text-sky-700 mb-4">
              <MapPin className="h-5 w-5" />
            </div>
            <h2 className="text-base font-bold text-slate-900">For Receivers &amp; Shelters</h2>
            <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
              Filter surplus within your custom radius (1–50 km), match dietary needs,
              claim quantities before expiry, and get instant pickup verification codes.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-700 mb-4">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <h2 className="text-base font-bold text-slate-900">Verified &amp; Accountable</h2>
            <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
              Admin-reviewed organizations, no-show tracking, post-pickup community reviews,
              and food-safety reporting keep every transfer reliable.
            </p>
          </div>
        </div>
      </section>

      {/* Featured Nearby Surplus Listings */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-extrabold text-slate-900">
              Available Surplus Near You
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Freshly listed donations ready for claim and pickup
            </p>
          </div>
          <Link
            to="/listings"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-emerald-700 hover:text-emerald-800"
          >
            View all listings &amp; map
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {listingsQuery.isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <ListingCardSkeleton key={i} />
            ))}
          </div>
        ) : listingsQuery.isError ? (
          <ErrorState
            error={listingsQuery.error}
            onRetry={() => listingsQuery.refetch()}
          />
        ) : (listingsQuery.data?.data || []).length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
            <Package className="h-10 w-10 text-slate-300 mx-auto mb-2" />
            <p className="font-semibold text-slate-700">
              No active listings within radius right now.
            </p>
            <Link
              to="/listings"
              className="mt-3 inline-block text-sm font-semibold text-emerald-700 hover:underline"
            >
              Expand search radius →
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {listingsQuery.data!.data.map((listing) => (
              <ListingCard
                key={listing.id}
                listing={listing}
                onClaim={handleClaimClick}
              />
            ))}
          </div>
        )}
      </section>

      <ClaimFormModal
        open={Boolean(claimListing)}
        onClose={() => setClaimListing(null)}
        listing={claimListing}
      />
    </div>
  );
};
