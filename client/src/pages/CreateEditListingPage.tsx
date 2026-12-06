import React from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, AlertTriangle } from 'lucide-react';
import { listingsApi } from '@/api/services';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import {
  CreateListingDto,
  NormalizedApiError,
  OrganizationStatus,
  Role,
} from '@/types/api';
import { ListingForm } from '@/components/listings/ListingForm';
import { ErrorState } from '@/components/common/ErrorState';

export const CreateEditListingPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);
  const { user, hasRole } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const existingQuery = useQuery({
    queryKey: ['listing', id],
    queryFn: () => listingsApi.getById(id!),
    enabled: isEdit,
  });

  const mutation = useMutation({
    mutationFn: (dto: CreateListingDto) =>
      isEdit ? listingsApi.update(id!, dto) : listingsApi.create(dto),
    onSuccess: (saved) => {
      queryClient.invalidateQueries({ queryKey: ['listings'] });
      queryClient.setQueryData(['listing', saved.id], saved);
      showToast({
        variant: 'success',
        title: isEdit ? 'Listing Updated' : 'Surplus Listing Published!',
        message: `${saved.title} is now live for nearby receivers.`,
      });
      navigate(`/listings/${saved.id}`);
    },
    onError: (err: NormalizedApiError) => {
      showToast({
        variant: 'error',
        title: 'Could Not Save Listing',
        message: err.message,
      });
    },
  });

  if (!hasRole(Role.DONOR, Role.ADMIN)) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <ErrorState
          error={{
            status: 403,
            message: 'Only Donor or Admin accounts can publish or edit food surplus listings.',
          }}
        />
      </div>
    );
  }

  if (isEdit && existingQuery.isLoading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10 animate-pulse space-y-4">
        <div className="h-8 w-56 bg-slate-200 rounded" />
        <div className="h-96 bg-slate-200 rounded-2xl" />
      </div>
    );
  }

  if (isEdit && existingQuery.isError) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-8">
        <ErrorState
          error={existingQuery.error}
          onRetry={() => existingQuery.refetch()}
        />
      </div>
    );
  }

  const orgPendingOrMissing =
    user?.role === Role.DONOR &&
    user.organization?.status !== OrganizationStatus.APPROVED;

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <Link
        to={isEdit ? `/listings/${id}` : '/listings'}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Back
      </Link>

      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
          {isEdit ? 'Edit Surplus Listing' : 'Publish Surplus Food Listing'}
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Share surplus food batches with verified community receivers and shelters
        </p>
      </div>

      {orgPendingOrMissing && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 flex items-start gap-3 text-xs text-amber-900">
          <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0" />
          <div>
            <p className="font-bold">Donor Organization Verification Notice</p>
            <p className="mt-0.5">
              {user?.organization
                ? `Your organization "${user.organization.name}" is currently ${user.organization.status}.`
                : 'You have not onboarded a donor organization yet.'}{' '}
              <Link to="/profile" className="font-bold underline">
                Manage Organization Onboarding →
              </Link>
            </p>
          </div>
        </div>
      )}

      <ListingForm
        initialData={existingQuery.data}
        isSubmitting={mutation.isPending}
        submitLabel={isEdit ? 'Save Changes' : 'Publish Surplus Listing'}
        onSubmit={async (dto) => {
          await mutation.mutateAsync(dto);
        }}
      />
    </div>
  );
};
