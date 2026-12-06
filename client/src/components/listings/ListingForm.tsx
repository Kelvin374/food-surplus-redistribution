import React, { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  CalendarClock,
  Crosshair,
  ImagePlus,
  MapPin,
  Repeat,
  Search,
  Trash2,
} from 'lucide-react';
import { ListingFormValues, listingSchema } from '@/schemas/validation';
import {
  CreateListingDto,
  FoodCategory,
  FoodUnit,
  Listing,
} from '@/types/api';
import {
  CATEGORY_LABELS,
  CRON_PRESETS,
  UNIT_LABELS,
  describeCron,
  formatDateTime,
  getNextCronDate,
} from '@/utils/format';
import { geocodeAddress } from '@/utils/geocoding';
import { useToast } from '@/context/ToastContext';

interface ListingFormProps {
  initialData?: Listing;
  onSubmit: (dto: CreateListingDto) => Promise<void>;
  isSubmitting: boolean;
  submitLabel?: string;
}

const ALLERGEN_OPTIONS = ['Gluten', 'Dairy', 'Nuts', 'Soy', 'Eggs', 'Fish', 'Shellfish'];
const DIETARY_OPTIONS = ['Vegan', 'Vegetarian', 'Halal', 'Gluten-Free', 'Dairy-Free', 'High-Protein'];

const toLocalDatetimeInput = (iso?: string | null, fallbackHours = 24) => {
  const date = iso ? new Date(iso) : new Date(Date.now() + fallbackHours * 3600 * 1000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours(),
  )}:${pad(date.getMinutes())}`;
};

export const ListingForm: React.FC<ListingFormProps> = ({
  initialData,
  onSubmit,
  isSubmitting,
  submitLabel = 'Publish Surplus Listing',
}) => {
  const { showToast } = useToast();
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(
    initialData?.photoUrl || null,
  );
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [addressSearch, setAddressSearch] = useState(
    initialData?.location?.address || '',
  );
  const [isGeocoding, setIsGeocoding] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<ListingFormValues>({
    resolver: zodResolver(listingSchema),
    defaultValues: {
      title: initialData?.title || '',
      description: initialData?.description || '',
      category: initialData?.category || FoodCategory.PRODUCE,
      quantity: initialData?.quantity || 10,
      unit: initialData?.unit || FoodUnit.KG,
      expiresAt: toLocalDatetimeInput(initialData?.expiresAt, 24),
      pickupStart: toLocalDatetimeInput(initialData?.pickupWindowStart, 2),
      pickupEnd: toLocalDatetimeInput(initialData?.pickupWindowEnd, 5),
      pickupInstructions: initialData?.pickupInstructions || '',
      allergens: initialData?.allergens || [],
      dietaryTags: initialData?.dietaryTags || [],
      lat: initialData?.location?.lat ?? -1.2921,
      lng: initialData?.location?.lng ?? 36.8219,
      address: initialData?.location?.address || '',
      isRecurring: initialData?.isRecurring ?? false,
      recurringCron: initialData?.recurringCron || '0 18 * * *',
      recurringUntil: initialData?.recurringUntil
        ? toLocalDatetimeInput(initialData.recurringUntil, 24 * 30).slice(0, 10)
        : '',
    },
  });

  const isRecurring = watch('isRecurring');
  const recurringCron = watch('recurringCron');
  const recurringUntil = watch('recurringUntil');
  const allergens = watch('allergens') || [];
  const dietaryTags = watch('dietaryTags') || [];

  const nextOccurrence = useMemo(() => {
    if (!isRecurring) return null;
    return getNextCronDate(
      recurringCron,
      recurringUntil ? new Date(recurringUntil).toISOString() : null,
    );
  }, [isRecurring, recurringCron, recurringUntil]);

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setPhotoError(null);
    const file = e.target.files?.[0];
    if (!file) return;

    const validTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!validTypes.includes(file.type)) {
      setPhotoError('Accepted formats: JPG, PNG, or WebP.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setPhotoError('Maximum image file size is 5 MB.');
      return;
    }
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
  };

  const toggleChip = (field: 'allergens' | 'dietaryTags', val: string) => {
    const current = field === 'allergens' ? allergens : dietaryTags;
    const next = current.includes(val)
      ? current.filter((x) => x !== val)
      : [...current, val];
    setValue(field, next, { shouldDirty: true });
  };

  const handleGeocode = async () => {
    if (!addressSearch.trim()) return;
    setIsGeocoding(true);
    try {
      const results = await geocodeAddress(addressSearch);
      if (results.length > 0) {
        setValue('lat', Number(results[0].lat.toFixed(6)));
        setValue('lng', Number(results[0].lng.toFixed(6)));
        setValue('address', results[0].displayName);
        showToast({
          variant: 'success',
          title: 'Address Geocoded',
          message: `Coordinates set to ${results[0].lat.toFixed(4)}, ${results[0].lng.toFixed(4)}`,
        });
      } else {
        showToast({
          variant: 'warning',
          title: 'Address Not Found',
          message: 'Please refine the address or enter coordinates manually.',
        });
      }
    } catch {
      showToast({
        variant: 'error',
        title: 'Geocoding Unavailable',
        message: 'Enter latitude and longitude directly.',
      });
    } finally {
      setIsGeocoding(false);
    }
  };

  const handleUseGps = () => {
    navigator.geolocation?.getCurrentPosition(
      (pos) => {
        setValue('lat', Number(pos.coords.latitude.toFixed(6)));
        setValue('lng', Number(pos.coords.longitude.toFixed(6)));
      },
      () => {
        showToast({
          variant: 'warning',
          title: 'Location Access Needed',
          message: 'Enable GPS permissions or enter coordinates manually.',
        });
      },
    );
  };

  const submitForm = async (vals: ListingFormValues) => {
    await onSubmit({
      title: vals.title,
      description: vals.description,
      category: vals.category,
      quantity: vals.quantity,
      unit: vals.unit,
      expiresAt: new Date(vals.expiresAt).toISOString(),
      pickupStart: new Date(vals.pickupStart).toISOString(),
      pickupEnd: new Date(vals.pickupEnd).toISOString(),
      pickupInstructions: vals.pickupInstructions,
      allergens: vals.allergens,
      dietaryTags: vals.dietaryTags,
      latitude: vals.lat,
      longitude: vals.lng,
      address: vals.address || addressSearch,
      isRecurring: vals.isRecurring,
      recurringCron: vals.isRecurring ? vals.recurringCron : undefined,
      recurringUntil:
        vals.isRecurring && vals.recurringUntil
          ? new Date(vals.recurringUntil).toISOString()
          : undefined,
      photo: photoFile,
    });
  };

  return (
    <form onSubmit={handleSubmit(submitForm)} className="space-y-8">
      {/* Basic Food Details */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-5 shadow-sm">
        <h2 className="text-base font-bold text-slate-900">1. Surplus Food Details</h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Listing Title *
            </label>
            <input
              type="text"
              placeholder="e.g. Fresh Sourdough Loaves & Pastries"
              {...register('title')}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-200"
            />
            {errors.title && (
              <p className="mt-1 text-xs text-rose-600">{errors.title.message}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Food Category *
            </label>
            <select
              {...register('category')}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
            >
              {Object.values(FoodCategory).map((cat) => (
                <option key={cat} value={cat}>
                  {CATEGORY_LABELS[cat]}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Quantity *
              </label>
              <input
                type="number"
                step="0.5"
                {...register('quantity')}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
              />
              {errors.quantity && (
                <p className="mt-1 text-xs text-rose-600">{errors.quantity.message}</p>
              )}
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Unit *
              </label>
              <select
                {...register('unit')}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
              >
                {Object.values(FoodUnit).map((u) => (
                  <option key={u} value={u}>
                    {UNIT_LABELS[u]} ({u})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Best-By / Expiration Date & Time *
            </label>
            <input
              type="datetime-local"
              {...register('expiresAt')}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
            />
            {errors.expiresAt && (
              <p className="mt-1 text-xs text-rose-600">{errors.expiresAt.message}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Pickup Start *
            </label>
            <input
              type="datetime-local"
              {...register('pickupStart')}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-200"
            />
            {errors.pickupStart && (
              <p className="mt-1 text-xs text-rose-600">{errors.pickupStart.message}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Pickup End *
            </label>
            <input
              type="datetime-local"
              {...register('pickupEnd')}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-200"
            />
            {errors.pickupEnd && (
              <p className="mt-1 text-xs text-rose-600">{errors.pickupEnd.message}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Pickup Instructions
            </label>
            <input
              type="text"
              placeholder="e.g. Side loading bay, bring insulated crates"
              {...register('pickupInstructions')}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Description
            </label>
            <textarea
              rows={3}
              placeholder="Describe packaging, storage temperature, ingredients, and handling notes..."
              {...register('description')}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-none"
            />
          </div>
        </div>

        {/* Dietary & Allergens */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
          <div>
            <span className="block text-xs font-semibold text-slate-700 mb-2">
              Dietary Tags
            </span>
            <div className="flex flex-wrap gap-1.5">
              {DIETARY_OPTIONS.map((tag) => {
                const active = dietaryTags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleChip('dietaryTags', tag)}
                    className={`rounded-full px-3 py-1 text-xs font-medium border transition-colors ${
                      active
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>
          </div>
          <div>
            <span className="block text-xs font-semibold text-slate-700 mb-2">
              Allergens Present
            </span>
            <div className="flex flex-wrap gap-1.5">
              {ALLERGEN_OPTIONS.map((alg) => {
                const active = allergens.includes(alg);
                return (
                  <button
                    key={alg}
                    type="button"
                    onClick={() => toggleChip('allergens', alg)}
                    className={`rounded-full px-3 py-1 text-xs font-medium border transition-colors ${
                      active
                        ? 'bg-amber-500 text-white border-amber-500'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {alg}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Photo Upload */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4 shadow-sm">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">2. Food Photo</h2>
            <p className="text-xs text-slate-500">
              Uploaded via multipart/form-data (JPG, PNG, WebP up to 5 MB)
            </p>
          </div>
          {photoPreview && (
            <button
              type="button"
              onClick={() => {
                setPhotoFile(null);
                setPhotoPreview(null);
              }}
              className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:text-rose-700"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Remove
            </button>
          )}
        </div>

        <label className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 p-6 cursor-pointer hover:border-emerald-400 hover:bg-emerald-50/40 transition-colors">
          {photoPreview ? (
            <img
              src={photoPreview}
              alt="Listing preview"
              className="max-h-56 rounded-xl object-cover shadow-sm"
            />
          ) : (
            <div className="text-center">
              <ImagePlus className="h-10 w-10 text-slate-400 mx-auto mb-2" />
              <p className="text-sm font-semibold text-slate-700">
                Click to upload surplus food photo
              </p>
              <p className="text-xs text-slate-500 mt-1">JPG, PNG, or WebP · Max 5 MB</p>
            </div>
          )}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handlePhotoChange}
            className="hidden"
          />
        </label>
        {photoError && <p className="text-xs text-rose-600">{photoError}</p>}
      </section>

      {/* Pickup Location (PostGIS Coordinates) */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-emerald-600" />
              3. Pickup Location (PostGIS Geolocation)
            </h2>
            <p className="text-xs text-slate-500">
              Geocode an address or enter exact latitude and longitude
            </p>
          </div>
          <button
            type="button"
            onClick={handleUseGps}
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
          >
            <Crosshair className="h-3.5 w-3.5" />
            Use Current GPS
          </button>
        </div>

        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={addressSearch}
              onChange={(e) => {
                setAddressSearch(e.target.value);
                setValue('address', e.target.value);
              }}
              placeholder="Search pickup street address..."
              className="w-full rounded-xl border border-slate-300 pl-9 pr-3 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={handleGeocode}
            disabled={isGeocoding}
            className="rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
          >
            {isGeocoding ? 'Locating...' : 'Find Coordinates'}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Latitude *
            </label>
            <input
              type="number"
              step="0.000001"
              {...register('lat')}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm font-mono focus:border-emerald-500 focus:outline-none"
            />
            {errors.lat && (
              <p className="mt-1 text-xs text-rose-600">{errors.lat.message}</p>
            )}
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Longitude *
            </label>
            <input
              type="number"
              step="0.000001"
              {...register('lng')}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm font-mono focus:border-emerald-500 focus:outline-none"
            />
            {errors.lng && (
              <p className="mt-1 text-xs text-rose-600">{errors.lng.message}</p>
            )}
          </div>
        </div>
      </section>

      {/* Recurring Schedule */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4 shadow-sm">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-1.5">
              <Repeat className="h-4 w-4 text-emerald-600" />
              4. Recurring Schedule
            </h2>
            <p className="text-xs text-slate-500">
              Automatically republish recurring surplus batches (e.g. closing-time bread)
            </p>
          </div>
          <label className="inline-flex items-center gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              {...register('isRecurring')}
              className="h-5 w-5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
            />
            <span className="text-sm font-semibold text-slate-800">
              This listing recurs
            </span>
          </label>
        </div>

        {isRecurring && (
          <div className="pt-2 space-y-4 border-t border-slate-100">
            <div>
              <span className="block text-xs font-semibold text-slate-700 mb-2">
                Predefined Patterns
              </span>
              <div className="flex flex-wrap gap-2">
                {CRON_PRESETS.map((preset) => (
                  <button
                    key={preset.cron}
                    type="button"
                    onClick={() =>
                      setValue('recurringCron', preset.cron, { shouldValidate: true })
                    }
                    className={`rounded-xl px-3 py-1.5 text-xs font-semibold border transition-colors ${
                      recurringCron === preset.cron
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Cron Expression (5-part) *
                </label>
                <input
                  type="text"
                  placeholder="0 18 * * *"
                  {...register('recurringCron')}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm font-mono focus:border-emerald-500 focus:outline-none"
                />
                <p className="mt-1 text-[11px] text-slate-500">
                  Schedule: <strong>{describeCron(recurringCron)}</strong>
                </p>
                {errors.recurringCron && (
                  <p className="mt-1 text-xs text-rose-600">
                    {errors.recurringCron.message}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Repeat Until Date (optional)
                </label>
                <input
                  type="date"
                  {...register('recurringUntil')}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-none"
                />
                {errors.recurringUntil && (
                  <p className="mt-1 text-xs text-rose-600">
                    {errors.recurringUntil.message}
                  </p>
                )}
              </div>
            </div>

            <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 flex items-center gap-3 text-xs text-emerald-900">
              <CalendarClock className="h-5 w-5 text-emerald-700 shrink-0" />
              <div>
                <span className="font-semibold">Next occurrence: </span>
                {nextOccurrence ? (
                  <strong>{formatDateTime(nextOccurrence.toISOString())}</strong>
                ) : (
                  <span>No upcoming occurrence within selected range</span>
                )}
              </div>
            </div>
          </div>
        )}
      </section>

      <div className="flex justify-end gap-3">
        <button
          type="submit"
          disabled={isSubmitting}
          className="rounded-xl bg-emerald-600 px-6 py-3 text-sm font-bold text-white hover:bg-emerald-700 shadow-sm disabled:opacity-60"
        >
          {isSubmitting ? 'Saving Listing...' : submitLabel}
        </button>
      </div>
    </form>
  );
};
