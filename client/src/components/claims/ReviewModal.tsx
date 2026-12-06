import React, { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Star } from 'lucide-react';
import { reviewsApi } from '@/api/services';
import { Claim, NormalizedApiError } from '@/types/api';
import { Modal } from '@/components/common/Modal';
import { useToast } from '@/context/ToastContext';

interface ReviewModalProps {
  open: boolean;
  onClose: () => void;
  claim: Claim | null;
}

export const ReviewModal: React.FC<ReviewModalProps> = ({ open, onClose, claim }) => {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const mutation = useMutation({
    mutationFn: () => {
      if (!claim) throw new Error('No claim selected');
      return reviewsApi.create({ claimId: claim.id, rating, comment });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['claims'] });
      queryClient.invalidateQueries({ queryKey: ['reviews'] });
      showToast({
        variant: 'success',
        title: 'Review Submitted',
        message: 'Thank you for sharing feedback with the community!',
      });
      setComment('');
      setRating(5);
      onClose();
    },
    onError: (err: NormalizedApiError) => {
      showToast({
        variant: 'error',
        title: 'Could not submit review',
        message: err.message,
      });
    },
  });

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Rate Completed Pickup"
      subtitle={claim ? claim.listing.title : undefined}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          mutation.mutate();
        }}
        className="space-y-4"
      >
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-2">
            Rating
          </label>
          <div className="flex items-center gap-1.5">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => setRating(star)}
                aria-label={`Rate ${star} stars`}
                className="p-1 rounded-lg hover:bg-amber-50 transition-colors"
              >
                <Star
                  className={`h-7 w-7 ${
                    star <= rating
                      ? 'fill-amber-400 text-amber-400'
                      : 'text-slate-300'
                  }`}
                />
              </button>
            ))}
            <span className="ml-2 text-sm font-semibold text-slate-700">
              {rating} / 5
            </span>
          </div>
        </div>

        <div>
          <label
            htmlFor="review-comment"
            className="block text-xs font-semibold text-slate-700 mb-1"
          >
            Feedback (optional)
          </label>
          <textarea
            id="review-comment"
            rows={3}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="How was the food quality, packaging, and pickup coordination?"
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-200"
          />
        </div>

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={mutation.isPending}
            className="rounded-xl bg-emerald-600 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
          >
            {mutation.isPending ? 'Submitting...' : 'Submit Review'}
          </button>
        </div>
      </form>
    </Modal>
  );
};
