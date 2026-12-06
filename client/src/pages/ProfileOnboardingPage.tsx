import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Bell,
  Building2,
  CheckCircle2,
  MapPin,
  PlusCircle,
  Save,
  User as UserIcon,
} from 'lucide-react';
import { organizationsApi, usersApi } from '@/api/services';
import {
  OrganizationFormValues,
  ProfileFormValues,
  organizationSchema,
  profileUpdateSchema,
} from '@/schemas/validation';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import {
  NormalizedApiError,
  OrganizationStatus,
  OrganizationType,
  Role,
} from '@/types/api';
import { OrganizationStatusBadge, RoleBadge } from '@/components/common/StatusBadge';
import { geocodeAddress } from '@/utils/geocoding';

const DIETARY_PREF_OPTIONS = [
  'Halal',
  'Vegetarian',
  'Vegan',
  'Gluten-Free',
  'Dairy-Free',
  'High-Protein',
  'Produce',
];

export const ProfileOnboardingPage: React.FC = () => {
  const { user, refreshProfile } = useAuth();
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const [showOrgForm, setShowOrgForm] = useState(false);

  const meQuery = useQuery({
    queryKey: ['users', 'me'],
    queryFn: usersApi.getMe,
  });

  const currentUser = meQuery.data || user;

  const profileForm = useForm<ProfileFormValues>({
    resolver: zodResolver(profileUpdateSchema),
    defaultValues: {
      name: currentUser?.name || '',
      phone: currentUser?.phone || '',
      radiusKm: currentUser?.radiusKm ?? 5,
      dietaryPrefs: currentUser?.dietaryPrefs || [],
      address: currentUser?.location?.address || '',
      lat: currentUser?.location?.lat ?? -1.2921,
      lng: currentUser?.location?.lng ?? 36.8219,
      notificationSettings: {
        emailEnabled: currentUser?.notificationSettings?.emailEnabled ?? true,
        pushEnabled: currentUser?.notificationSettings?.pushEnabled ?? true,
        expiringAlerts: currentUser?.notificationSettings?.expiringAlerts ?? true,
        claimUpdates: currentUser?.notificationSettings?.claimUpdates ?? true,
        newListingsNearby:
          currentUser?.notificationSettings?.newListingsNearby ?? true,
      },
    },
  });

  useEffect(() => {
    if (!meQuery.data) return;
    profileForm.reset({
      name: meQuery.data.name,
      phone: meQuery.data.phone || '',
      radiusKm: meQuery.data.radiusKm ?? 5,
      dietaryPrefs: meQuery.data.dietaryPrefs || [],
      address: meQuery.data.location?.address || '',
      lat: meQuery.data.location?.lat ?? -1.2921,
      lng: meQuery.data.location?.lng ?? 36.8219,
      notificationSettings: {
        emailEnabled: meQuery.data.notificationSettings?.emailEnabled ?? true,
        pushEnabled: meQuery.data.notificationSettings?.pushEnabled ?? true,
        expiringAlerts: meQuery.data.notificationSettings?.expiringAlerts ?? true,
        claimUpdates: meQuery.data.notificationSettings?.claimUpdates ?? true,
        newListingsNearby:
          meQuery.data.notificationSettings?.newListingsNearby ?? true,
      },
    });
  }, [meQuery.data]);

  const orgForm = useForm<OrganizationFormValues>({
    resolver: zodResolver(organizationSchema),
    defaultValues: {
      name: '',
      type: OrganizationType.RESTAURANT,
      description: '',
      registrationNumber: '',
      address: '',
      phone: '',
      email: '',
      website: '',
      lat: -1.2921,
      lng: 36.8219,
    },
  });

  const updateProfileMutation = useMutation({
    mutationFn: (vals: ProfileFormValues) =>
      usersApi.updateMe({
        name: vals.name,
        phone: vals.phone || undefined,
        radiusKm: vals.radiusKm,
        dietaryPrefs: vals.dietaryPrefs,
        location:
          vals.lat !== undefined && vals.lng !== undefined
            ? { lat: vals.lat, lng: vals.lng, address: vals.address }
            : undefined,
        notificationSettings: vals.notificationSettings,
      }),
    onSuccess: async () => {
      await refreshProfile();
      queryClient.invalidateQueries({ queryKey: ['users', 'me'] });
      showToast({
        variant: 'success',
        title: 'Profile & Preferences Saved',
      });
    },
    onError: (err: NormalizedApiError) => {
      showToast({
        variant: 'error',
        title: 'Failed to Update Profile',
        message: err.message,
      });
    },
  });

  const createOrgMutation = useMutation({
    mutationFn: (vals: OrganizationFormValues) => organizationsApi.create(vals),
    onSuccess: async (org) => {
      await refreshProfile();
      queryClient.invalidateQueries({ queryKey: ['users', 'me'] });
      setShowOrgForm(false);
      orgForm.reset();
      showToast({
        variant: 'success',
        title: 'Organization Submitted for Verification',
        message: `${org.name} is now PENDING admin approval.`,
      });
    },
    onError: (err: NormalizedApiError) => {
      showToast({
        variant: 'error',
        title: 'Organization Creation Failed',
        message: err.message,
      });
    },
  });

  const dietaryPrefs = profileForm.watch('dietaryPrefs') || [];
  const togglePref = (pref: string) => {
    const next = dietaryPrefs.includes(pref)
      ? dietaryPrefs.filter((p) => p !== pref)
      : [...dietaryPrefs, pref];
    profileForm.setValue('dietaryPrefs', next);
  };

  const handleGeocodeProfile = async () => {
    const addr = profileForm.getValues('address');
    if (!addr) return;
    try {
      const results = await geocodeAddress(addr);
      if (results[0]) {
        profileForm.setValue('lat', Number(results[0].lat.toFixed(6)));
        profileForm.setValue('lng', Number(results[0].lng.toFixed(6)));
        showToast({ variant: 'success', title: 'Location Coordinates Found' });
      }
    } catch {
      showToast({ variant: 'warning', title: 'Could not geocode address' });
    }
  };

  if (!currentUser) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 text-center">
        <p className="text-sm text-slate-600">Please sign in to view your profile.</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header Summary Card */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-100 text-xl font-extrabold text-emerald-800">
            {currentUser?.name
              .split(' ')
              .map((p) => p[0])
              .slice(0, 2)
              .join('')
              .toUpperCase()}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">
                {currentUser?.name}
              </h1>
              <RoleBadge role={currentUser.role} />
            </div>
            <p className="text-sm text-slate-500">{currentUser.email}</p>
            <p className="text-xs text-slate-500 mt-0.5">
              No-Show Count: <strong>{currentUser.noShowCount}</strong> · Account Status:{' '}
              <strong className={currentUser.isSuspended ? 'text-rose-600' : 'text-emerald-700'}>
                {currentUser.isSuspended ? 'Suspended' : 'Active'}
              </strong>
            </p>
          </div>
        </div>

        {currentUser.role === Role.DONOR && currentUser.organization?.status === OrganizationStatus.APPROVED && (
          <Link
            to="/listings/new"
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-700"
          >
            <PlusCircle className="h-4 w-4" />
            Create Surplus Listing
          </Link>
        )}
      </div>

      {/* Donor Onboarding Section */}
      {currentUser.role === Role.DONOR && (
        <section className="rounded-3xl border border-slate-200 bg-white p-6 space-y-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <Building2 className="h-5 w-5 text-emerald-600" />
                Donor Organization Onboarding
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Verification flow: Organization Created (PENDING) → Admin Review (APPROVED / REJECTED) → Listing Creation
              </p>
            </div>
            {!currentUser.organization && !showOrgForm && (
              <button
                type="button"
                onClick={() => setShowOrgForm(true)}
                className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
              >
                Register Organization
              </button>
            )}
          </div>

          {currentUser.organization && (
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-base font-bold text-slate-900">
                  {currentUser.organization.name}
                </h3>
                <OrganizationStatusBadge status={currentUser.organization.status} />
              </div>
              <p className="text-xs text-slate-600">
                Type: <strong>{currentUser.organization.type}</strong> · Address:{' '}
                {currentUser.organization.address}
              </p>
              {currentUser.organization.description && (
                <p className="text-xs text-slate-600">
                  {currentUser.organization.description}
                </p>
              )}
              {currentUser.organization.status === OrganizationStatus.REJECTED &&
                currentUser.organization.rejectionReason && (
                  <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl p-3">
                    <strong>Rejection Reason:</strong>{' '}
                    {currentUser.organization.rejectionReason}
                  </p>
                )}
              {currentUser.organization.status === OrganizationStatus.APPROVED && (
                <p className="text-xs text-emerald-700 flex items-center gap-1.5 font-semibold pt-1">
                  <CheckCircle2 className="h-4 w-4" />
                  Verified organization — you are cleared to publish surplus listings!
                </p>
              )}
            </div>
          )}

          {showOrgForm && (
            <form
              onSubmit={orgForm.handleSubmit((v) => createOrgMutation.mutate(v))}
              className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-5 space-y-4"
            >
              <h3 className="text-sm font-bold text-slate-900">
                New Donor Organization Application
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Organization Name *
                  </label>
                  <input
                    type="text"
                    {...orgForm.register('name')}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm"
                  />
                  {orgForm.formState.errors.name && (
                    <p className="mt-1 text-xs text-rose-600">
                      {orgForm.formState.errors.name.message}
                    </p>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Organization Type *
                  </label>
                  <select
                    {...orgForm.register('type')}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm"
                  >
                    {Object.values(OrganizationType).map((t) => (
                      <option key={t} value={t}>
                        {t.replace('_', ' ')}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Street Address *
                  </label>
                  <input
                    type="text"
                    {...orgForm.register('address')}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm"
                  />
                  {orgForm.formState.errors.address && (
                    <p className="mt-1 text-xs text-rose-600">
                      {orgForm.formState.errors.address.message}
                    </p>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Business Registration #
                  </label>
                  <input
                    type="text"
                    {...orgForm.register('registrationNumber')}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Contact Phone
                  </label>
                  <input
                    type="tel"
                    {...orgForm.register('phone')}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Description
                  </label>
                  <textarea
                    rows={2}
                    {...orgForm.register('description')}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowOrgForm(false)}
                  className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createOrgMutation.isPending}
                  className="rounded-xl bg-emerald-600 px-5 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                >
                  {createOrgMutation.isPending ? 'Submitting...' : 'Submit for Review'}
                </button>
              </div>
            </form>
          )}
        </section>
      )}

      {/* Profile, Receiver Dietary Preferences & Notification Settings */}
      <form
        onSubmit={profileForm.handleSubmit((vals) => updateProfileMutation.mutate(vals))}
        className="space-y-6"
      >
        <section className="rounded-3xl border border-slate-200 bg-white p-6 space-y-5 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <UserIcon className="h-5 w-5 text-emerald-600" />
            Account Profile &amp; Geolocation Preferences
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Full Name *
              </label>
              <input
                type="text"
                {...profileForm.register('name')}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
              {profileForm.formState.errors.name && (
                <p className="mt-1 text-xs text-rose-600">
                  {profileForm.formState.errors.name.message}
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Phone Number
              </label>
              <input
                type="tel"
                {...profileForm.register('phone')}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Default Matching Radius ({profileForm.watch('radiusKm')} km)
              </label>
              <input
                type="range"
                min={1}
                max={50}
                {...profileForm.register('radiusKm')}
                className="w-full accent-emerald-600 mt-2"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Neighborhood / Address
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  {...profileForm.register('address')}
                  className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
                <button
                  type="button"
                  onClick={handleGeocodeProfile}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <MapPin className="h-3.5 w-3.5" />
                  Locate
                </button>
              </div>
            </div>
          </div>

          {/* Dietary Preferences */}
          <div className="pt-2">
            <span className="block text-xs font-semibold text-slate-700 mb-2">
              Dietary &amp; Food Category Preferences
            </span>
            <div className="flex flex-wrap gap-2">
              {DIETARY_PREF_OPTIONS.map((pref) => {
                const active = dietaryPrefs.includes(pref);
                return (
                  <button
                    key={pref}
                    type="button"
                    onClick={() => togglePref(pref)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold border transition-colors ${
                      active
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {pref}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Notification Preferences */}
        <section className="rounded-3xl border border-slate-200 bg-white p-6 space-y-4 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Bell className="h-5 w-5 text-emerald-600" />
            Notification Preferences
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[
              {
                key: 'emailEnabled' as const,
                label: 'Email Notifications',
                desc: 'Receive claim confirmations and receipts via email',
              },
              {
                key: 'pushEnabled' as const,
                label: 'In-App & Push Alerts',
                desc: 'Real-time updates in the notifications panel',
              },
              {
                key: 'expiringAlerts' as const,
                label: 'Expiring Surplus Alerts',
                desc: 'Notify when listings are within 6 hours of expiration',
              },
              {
                key: 'claimUpdates' as const,
                label: 'Claim Status Transitions',
                desc: 'Alerts for confirmations, cancellations, and pickups',
              },
              {
                key: 'newListingsNearby' as const,
                label: 'New Listings Within Radius',
                desc: 'Alerts when new surplus matches your radius & dietary prefs',
              },
            ].map((item) => (
              <label
                key={item.key}
                className="flex items-start gap-3 rounded-2xl border border-slate-200 p-3.5 cursor-pointer hover:bg-slate-50"
              >
                <input
                  type="checkbox"
                  {...profileForm.register(`notificationSettings.${item.key}`)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-600"
                />
                <div>
                  <p className="text-sm font-semibold text-slate-900">{item.label}</p>
                  <p className="text-xs text-slate-500">{item.desc}</p>
                </div>
              </label>
            ))}
          </div>
        </section>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={updateProfileMutation.isPending}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-sm font-bold text-white hover:bg-emerald-700 shadow-sm disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            {updateProfileMutation.isPending ? 'Saving...' : 'Save Profile & Preferences'}
          </button>
        </div>
      </form>
    </div>
  );
};
