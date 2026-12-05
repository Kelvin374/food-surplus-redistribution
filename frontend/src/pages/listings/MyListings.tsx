
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus,
  Package,
  MapPin,
  CalendarDays,
  Pencil,
  XCircle,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
} from 'lucide-react';
import axios from 'axios';

import PageHeader from '../../components/common/PageHeader';
import Button from '../../components/common/Button';
import StatusBadge from '../../components/common/StatusBadge';

import { listingService } from '../../services/listing.service';

import type {
  Listing,
  ListingStatus,
  ListingPagination,
} from '../../types/listing';

const statusFilters: { label: string; value: ListingStatus | '' }[] = [
  { label: 'All listings', value: '' },
  { label: 'Available', value: 'AVAILABLE' },
  { label: 'Partially claimed', value: 'PARTIALLY_CLAIMED' },
  { label: 'Claimed', value: 'CLAIMED' },
  { label: 'Picked up', value: 'PICKED_UP' },
  { label: 'Cancelled', value: 'CANCELLED' },
  { label: 'Expired', value: 'EXPIRED' },
];

function formatDate(value: string): string {
  return new Date(value).toLocaleDateString('en-KE', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function formatCategory(value: string): string {
  return value.replaceAll('_', ' ').toLowerCase().replace(/\b\w/g, (letter) =>
    letter.toUpperCase(),
  );
}

function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    return (
      error.response?.data?.message ||
      'Unable to load your listings. Please try again.'
    );
  }

  return 'Something went wrong. Please try again.';
}

export default function MyListings() {
  const [listings, setListings] = useState<Listing[]>([]);
  const [meta, setMeta] = useState<ListingPagination | null>(null);
  const [status, setStatus] = useState<ListingStatus | ''>('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cancelingId, setCancelingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState('');

  const loadListings = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const result = await listingService.getMyListings(
        page,
        9,
        status || undefined,
      );

      setListings(result.items);
      setMeta(result.meta);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page, status]);

  useEffect(() => {
    void loadListings();
  }, [loadListings]);

  const handleStatusChange = (value: ListingStatus | '') => {
    setStatus(value);
    setPage(1);
  };

  const handleCancel = async (listing: Listing) => {
    const confirmed = window.confirm(
      `Are you sure you want to cancel "${listing.title}"? This action cannot be undone.`,
    );

    if (!confirmed) return;

    setCancelingId(listing.id);
    setActionError('');

    try {
      await listingService.cancelListing(listing.id);
      await loadListings();
    } catch (err) {
      setActionError(getErrorMessage(err));
    } finally {
      setCancelingId(null);
    }
  };

  return (
    <div className="listings-page">
      <PageHeader
        title="My Listings"
        description="Manage the food you have shared with your community."
        action={
          <Link to="/listings/new" className="btn btn-primary">
            <Plus size={17} />
            Create listing
          </Link>
        }
      />

      <div className="listings-toolbar">
        <div className="listings-filter">
          <label htmlFor="listing-status-filter">Filter by status</label>
          <select
            id="listing-status-filter"
            value={status}
            onChange={(event) =>
              handleStatusChange(event.target.value as ListingStatus | '')
            }
          >
            {statusFilters.map((filter) => (
              <option key={filter.value || 'ALL'} value={filter.value}>
                {filter.label}
              </option>
            ))}
          </select>
        </div>

        <Button
          variant="outline"
          onClick={() => void loadListings()}
          disabled={loading}
        >
          <RefreshCw size={16} />
          Refresh
        </Button>
      </div>

      {actionError && (
        <div className="listings-alert" role="alert">
          {actionError}
        </div>
      )}

      {loading ? (
        <div className="listings-state">
          <div className="listings-loader" />
          <p>Loading your listings...</p>
        </div>
      ) : error ? (
        <div className="listings-state listings-error">
          <Package size={35} />
          <h2>Couldn't load listings</h2>
          <p>{error}</p>
          <Button onClick={() => void loadListings()}>
            Try again
          </Button>
        </div>
      ) : listings.length === 0 ? (
        <div className="listings-state">
          <div className="listings-empty-icon">
            <Package size={32} />
          </div>
          <h2>No listings found</h2>
          <p>
            {status
              ? 'There are no listings with this status.'
              : 'You have not shared any food listings yet. Create your first listing to get started.'}
          </p>
          {!status && (
            <Link to="/listings/new" className="btn btn-primary">
              <Plus size={17} />
              Create your first listing
            </Link>
          )}
        </div>
      ) : (
        <>
          <div className="listings-results-heading">
            <p>
              Showing <strong>{listings.length}</strong> of{' '}
              <strong>{meta?.total ?? listings.length}</strong> listings
            </p>
          </div>

          <div className="listing-card-grid">
            {listings.map((listing) => {
              const canEdit = ![
                'CANCELLED',
                'EXPIRED',
                'PICKED_UP',
              ].includes(listing.status);

              const canCancel = ![
                'CANCELLED',
                'PICKED_UP',
              ].includes(listing.status);

              return (
                <article className="donor-listing-card" key={listing.id}>
                  <div className="donor-listing-image">
                    {listing.photoUrl ? (
                      <img
                        src={listing.photoUrl}
                        alt={listing.title}
                      />
                    ) : (
                      <div className="donor-listing-image-placeholder">
                        <Package size={36} />
                        <span>No food image</span>
                      </div>
                    )}

                    <div className="donor-listing-status">
                      <StatusBadge status={listing.status} />
                    </div>
                  </div>

                  <div className="donor-listing-content">
                    <span className="donor-listing-category">
                      {formatCategory(listing.category)}
                    </span>

                    <h2>{listing.title}</h2>

                    <p className="donor-listing-description">
                      {listing.description || 'No description provided.'}
                    </p>

                    <div className="donor-listing-quantity">
                      <div>
                        <span>Remaining quantity</span>
                        <strong>
                          {listing.quantityLeft} {listing.unit.toLowerCase()}
                        </strong>
                      </div>
                      <div>
                        <span>Original quantity</span>
                        <strong>
                          {listing.quantity} {listing.unit.toLowerCase()}
                        </strong>
                      </div>
                    </div>

                    <div className="donor-listing-details">
                      <span>
                        <CalendarDays size={15} />
                        Pickup: {formatDate(listing.pickupStart)}
                      </span>

                      {listing.address && (
                        <span>
                          <MapPin size={15} />
                          {listing.address}
                        </span>
                      )}
                    </div>

                    <div className="donor-listing-actions">
                      {canEdit && (
                        <Link
                          to={`/listings/${listing.id}/edit`}
                          className="btn btn-outline"
                        >
                          <Pencil size={15} />
                          Edit
                        </Link>
                      )}

                      {canCancel && (
                        <Button
                          variant="danger"
                          onClick={() => void handleCancel(listing)}
                          loading={cancelingId === listing.id}
                          disabled={cancelingId !== null}
                        >
                          <XCircle size={15} />
                          Cancel
                        </Button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {meta && meta.totalPages > 1 && (
            <div className="listings-pagination">
              <Button
                variant="outline"
                disabled={!meta.hasPreviousPage || loading}
                onClick={() => setPage((current) => current - 1)}
              >
                <ChevronLeft size={17} />
                Previous
              </Button>

              <span>
                Page {meta.page} of {meta.totalPages}
              </span>

              <Button
                variant="outline"
                disabled={!meta.hasNextPage || loading}
                onClick={() => setPage((current) => current + 1)}
              >
                Next
                <ChevronRight size={17} />
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
