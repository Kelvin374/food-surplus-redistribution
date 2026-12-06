import React, { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, KeyRound, Package, ShieldCheck } from 'lucide-react';
import { claimsApi } from '@/api/services';
import { createClaimSchema } from '@/schemas/validation';
import { Claim, Listing, NormalizedApiError } from '@/types/api';
import { UNIT_LABELS } from '@/utils/format';
import { Modal } from '@/components/common/Modal';
import { useToast } from '@/context/ToastContext';

interface ClaimFormModalProps {
  open: boolean;
  onClose: () => void;
  listing: Listing | null;
  availableListings?: Listing[];
}

export const ClaimFormModal: React.FC<ClaimFormModalProps> = ({
  open,
  onClose,
  listing: initialListing,
  availableListings = [],
}) => {
  const [selectedListingId, setSelectedListingId] = useState<string>(
    initialListing?.id || '',
  );
  const [createdClaim, setCreatedClaim] = useState<Claim | null>(null);
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const activeListing = useMemo(() => {
    if (initialListing) return initialListing;
    return availableListings.find((l) => l.id === selectedListingId) || availableListings[0] || null;
  }, [initialListing, availableListings, selectedListingId]);

  const maxQty = activeListing?.quantityLeft || 1;
  const schema = useMemo(() => createClaimSchema(maxQty), [maxQty]);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<{ quantity: number; note?: string }>({
    resolver: zodResolver(schema),
    defaultValues: {
      quantity: Math.min(maxQty, Math.max(1, Math.ceil(maxQty / 2))),
      note: '',
    },
  });

  const mutation = useMutation({
    mutationFn: (values: { quantity: number; note?: string }) => {
      if (!activeListing) throw new Error('Select a listing first');
      return claimsApi.create({
        listingId: activeListing.id,
        quantity: values.quantity,
        note: values.note,
      });
    },
    onSuccess: (claim) => {
      setCreatedClaim(claim);
      queryClient.invalidateQueries({ queryKey: ['listings'] });
      queryClient.invalidateQueries({ queryKey: ['listing', activeListing?.id] });
      queryClient.invalidateQueries({ queryKey: ['claims'] });
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      showToast({
        variant: 'success',
        title: 'Claim Submitted!',
        message: `Pickup code reference •••• ${claim.pickupCode.last4} generated.`,
      });
    },
    onError: (err: NormalizedApiError) => {
      showToast({
        variant: 'error',
        title: 'Unable to Submit Claim',
        message: err.message,
      });
    },
  });

  const handleClose = () => {
    setCreatedClaim(null);
    reset();
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title={createdClaim ? 'Claim Submitted & Pickup Code Ready' : 'Claim Surplus Food'}
      subtitle={
        createdClaim
          ? 'Present this pickup code to the donor upon arrival'
          : 'Reserve food surplus for pickup before expiration'
      }
    >
      {createdClaim ? (
        <div className="space-y-5 text-center py-2">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-900">
              {createdClaim.listing.title}
            </h3>
            <p className="text-sm text-slate-600 mt-1">
              Requested quantity:{' '}
              <strong>
                {createdClaim.quantity}{' '}
                {createdClaim.listing.unit ? UNIT_LABELS[createdClaim.listing.unit] : ''}
              </strong>
            </p>
          </div>

          <div className="rounded-2xl border-2 border-dashed border-emerald-300 bg-emerald-50 p-5">
            <div className="flex items-center justify-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-800">
              <KeyRound className="h-4 w-4" />
              Pickup Verification Code
            </div>
            <p className="mt-2 text-3xl font-extrabold tracking-widest text-emerald-900 font-mono">
              {createdClaim.pickupCode.code || `•••• ${createdClaim.pickupCode.last4}`}
            </p>
            <p className="mt-1.5 text-xs text-emerald-700">
              Last 4 digits: <strong>{createdClaim.pickupCode.last4}</strong> · Status:{' '}
              <strong>{createdClaim.status}</strong>
            </p>
          </div>

          <button
            type="button"
            onClick={handleClose}
            className="w-full rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
          >
            Done
          </button>
        </div>
      ) : !activeListing ? (
        <p className="text-sm text-slate-600 py-4">
          No available listings selected to claim.
        </p>
      ) : (
        <form onSubmit={handleSubmit((vals) => mutation.mutate(vals))} className="space-y-4">
          {!initialListing && availableListings.length > 0 && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Select Available Listing
              </label>
              <select
                value={activeListing.id}
                onChange={(e) => setSelectedListingId(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200"
              >
                {availableListings.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.title} ({item.quantityLeft} {UNIT_LABELS[item.unit]} left)
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 flex items-center gap-3">
            <Package className="h-8 w-8 text-emerald-600 shrink-0" />
            <div className="min-w-0">
              <p className="text-sm font-bold text-slate-900 truncate">
                {activeListing.title}
              </p>
              <p className="text-xs text-slate-600">
                Available:{' '}
                <strong>
                  {activeListing.quantityLeft} {UNIT_LABELS[activeListing.unit]}
                </strong>{' '}
                · Donor: {activeListing.donor?.organizationName || activeListing.donor?.name}
              </p>
            </div>
          </div>

          <div>
            <label
              htmlFor="claim-qty"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Quantity to Claim ({UNIT_LABELS[activeListing.unit]})
            </label>
            <input
              id="claim-qty"
              type="number"
              step="0.5"
              min={0.5}
              max={activeListing.quantityLeft}
              {...register('quantity')}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-200"
            />
            {errors.quantity && (
              <p className="mt-1 text-xs text-rose-600">{errors.quantity.message}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="claim-note"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Pickup Note (optional)
            </label>
            <textarea
              id="claim-note"
              rows={3}
              placeholder="Share estimated pickup time, vehicle type, or insulated bag availability..."
              {...register('note')}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-200"
            />
            {errors.note && (
              <p className="mt-1 text-xs text-rose-600">{errors.note.message}</p>
            )}
          </div>

          <div className="flex items-start gap-2 rounded-xl bg-emerald-50 p-3 text-xs text-emerald-800">
            <ShieldCheck className="h-4 w-4 shrink-0 mt-0.5 text-emerald-700" />
            <span>
              Submitting a claim generates a unique 4-digit pickup verification code and notifies
              the donor. Please cancel early if you cannot make the pickup window.
            </span>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={handleClose}
              className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={mutation.isPending}
              className="rounded-xl bg-emerald-600 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
            >
              {mutation.isPending ? 'Submitting...' : 'Confirm Claim'}
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
};
