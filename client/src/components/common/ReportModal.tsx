import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { Flag } from 'lucide-react';
import { reportsApi } from '@/api/services';
import { ReportFormValues, reportSchema } from '@/schemas/validation';
import { NormalizedApiError } from '@/types/api';
import { Modal } from '@/components/common/Modal';
import { useToast } from '@/context/ToastContext';

interface ReportModalProps {
  open: boolean;
  onClose: () => void;
  targetType: 'LISTING' | 'USER' | 'CLAIM' | 'ORGANIZATION';
  targetId: string;
  targetLabel?: string;
}

const REPORT_REASONS = [
  'Food safety or spoilage concern',
  'Misleading quantity or description',
  'No-show or unresponsive user',
  'Inappropriate or spam listing',
  'Other issue',
];

export const ReportModal: React.FC<ReportModalProps> = ({
  open,
  onClose,
  targetType,
  targetId,
  targetLabel,
}) => {
  const { showToast } = useToast();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ReportFormValues>({
    resolver: zodResolver(reportSchema),
    defaultValues: { reason: REPORT_REASONS[0], details: '' },
  });

  const mutation = useMutation({
    mutationFn: (vals: ReportFormValues) =>
      reportsApi.create({
        reason: vals.reason,
        details: vals.details,
        targetType,
        targetId,
      }),
    onSuccess: () => {
      showToast({
        variant: 'success',
        title: 'Report Submitted',
        message: 'Our moderation team will review this report shortly.',
      });
      reset();
      onClose();
    },
    onError: (err: NormalizedApiError) => {
      showToast({
        variant: 'error',
        title: 'Failed to Submit Report',
        message: err.message,
      });
    },
  });

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="File a Safety or Compliance Report"
      subtitle={targetLabel ? `Reporting: ${targetLabel}` : undefined}
    >
      <form onSubmit={handleSubmit((v) => mutation.mutate(v))} className="space-y-4">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Reason
          </label>
          <select
            {...register('reason')}
            className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
          >
            {REPORT_REASONS.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
          {errors.reason && (
            <p className="mt-1 text-xs text-rose-600">{errors.reason.message}</p>
          )}
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Details
          </label>
          <textarea
            rows={4}
            placeholder="Describe what happened so moderators can investigate..."
            {...register('details')}
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-none"
          />
          {errors.details && (
            <p className="mt-1 text-xs text-rose-600">{errors.details.message}</p>
          )}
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
            className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
          >
            <Flag className="h-4 w-4" />
            {mutation.isPending ? 'Submitting...' : 'Submit Report'}
          </button>
        </div>
      </form>
    </Modal>
  );
};
