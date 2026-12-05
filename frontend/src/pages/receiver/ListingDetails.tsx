
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { listingService } from '../../services/listing.service';
import type { Listing } from '../../types/listing';
import { useAuth } from '../../context/AuthContext';
import { claimService } from '../../services/claim.service';
import type { Claim } from '../../types/claims';
import './ListingDetails.css';

function formatLabel(value: string): string {
  return value
    .toLowerCase()
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function formatDate(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return 'Not specified';
  }

  return date.toLocaleString([], {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

function ListingDetails() {
  const { id } = useParams<{ id: string }>();
  const { user, isAuthenticated, loading: authLoading } = useAuth();

  const [listing, setListing] = useState<Listing | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [claimDialogOpen, setClaimDialogOpen] = useState(false);
  const [claimQuantity, setClaimQuantity] = useState('1');
  const [claimNote, setClaimNote] = useState('');
  const [claimSubmitting, setClaimSubmitting] = useState(false);
  const [claimError, setClaimError] = useState('');
  const [createdClaim, setCreatedClaim] = useState<Claim | null>(null);

  useEffect(() => {
    let isMounted = true;

    const loadListing = async () => {
      if (!id) {
        setError('The listing could not be found.');
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError('');

        const result = await listingService.getListing(id);

        if (isMounted) {
          setListing(result);
        }
      } catch (requestError) {
        if (isMounted) {
          setError(
            requestError instanceof Error
              ? requestError.message
              : 'Unable to load this food listing. Please try again.',
          );
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    loadListing();

    return () => {
      isMounted = false;
    };
  }, [id]);

  if (loading) {
    return (
      <main className="listing-details-page">
        <p>Loading listing details...</p>
      </main>
    );
  }

  if (error || !listing) {
    return (
      <main className="listing-details-page">
        <Link to="/browse" className="listing-back-link">
          ← Back to food listings
        </Link>

        <div className="listing-details-error">
          <h2>Unable to display this listing</h2>
          <p>{error || 'This food listing could not be found.'}</p>
          <Link to="/browse" className="listing-details-button">
            Browse available food
          </Link>
        </div>
      </main>
    );
  }

  const canClaim =
    (listing.status === 'AVAILABLE' ||
      listing.status === 'PARTIALLY_CLAIMED') &&
    listing.quantityLeft > 0 &&
    new Date(listing.expiresAt).getTime() > Date.now();

  const isReceiver = user?.role === 'RECEIVER';

  const handleCreateClaim = async () => {
    if (!id || !isReceiver || !canClaim) {
      return;
    }

    const quantity = Number(claimQuantity);

    if (
      !Number.isFinite(quantity) ||
      quantity <= 0 ||
      quantity > listing.quantityLeft
    ) {
      setClaimError(
        `Enter a quantity greater than zero and no more than ${listing.quantityLeft}.`,
      );
      return;
    }

    setClaimSubmitting(true);
    setClaimError('');

    try {
      const claim = await claimService.createClaim({
        listingId: id,
        quantity,
        note: claimNote.trim() || undefined,
      });

      setCreatedClaim(claim);
      setClaimDialogOpen(false);
      setClaimQuantity('1');
      setClaimNote('');

      // Refresh the listing so the available quantity is up to date.
      const updatedListing = await listingService.getListing(id);
      setListing(updatedListing);
    } catch (requestError) {
      setClaimError(
        requestError instanceof Error
          ? requestError.message
          : 'Unable to submit your claim. Please try again.',
      );
    } finally {
      setClaimSubmitting(false);
    }
  };

  const closeClaimDialog = () => {
    if (claimSubmitting) {
      return;
    }

    setClaimDialogOpen(false);
    setClaimError('');
  };

  return (
    <main className="listing-details-page">
      <Link to="/browse" className="listing-back-link">
        ← Back to food listings
      </Link>

      <div className="listing-details-layout">
        <section className="listing-details-main">
          {listing.photoUrl ? (
            <img
              src={listing.photoUrl}
              alt={listing.title}
              className="listing-details-image"
            />
          ) : (
            <div className="listing-details-image listing-details-image-placeholder">
              <span>Food image unavailable</span>
            </div>
          )}

          <div className="listing-details-content">
            <div className="listing-details-heading">
              <span className="listing-category">
                {formatLabel(listing.category)}
              </span>

              <span
                className={`listing-status listing-status-${listing.status.toLowerCase()}`}
              >
                {formatLabel(listing.status)}
              </span>
            </div>

            <h1>{listing.title}</h1>

            <p className="listing-details-description">
              {listing.description}
            </p>

            <section className="listing-details-section">
              <h2>Food availability</h2>

              <div className="listing-details-info">
                <div>
                  <span>Original quantity</span>
                  <strong>
                    {listing.quantity} {formatLabel(listing.unit)}
                  </strong>
                </div>

                <div>
                  <span>Still available</span>
                  <strong>
                    {listing.quantityLeft} {formatLabel(listing.unit)}
                  </strong>
                </div>

                <div>
                  <span>Listing status</span>
                  <strong>{formatLabel(listing.status)}</strong>
                </div>
              </div>
            </section>

            <section className="listing-details-section">
              <h2>Pickup information</h2>

              <div className="listing-details-info">
                <div>
                  <span>Pickup starts</span>
                  <strong>{formatDate(listing.pickupStart)}</strong>
                </div>

                <div>
                  <span>Pickup ends</span>
                  <strong>{formatDate(listing.pickupEnd)}</strong>
                </div>

                <div>
                  <span>Listing expires</span>
                  <strong>{formatDate(listing.expiresAt)}</strong>
                </div>

                {listing.address && (
                  <div>
                    <span>Pickup location</span>
                    <strong>{listing.address}</strong>
                  </div>
                )}
              </div>

              {listing.pickupInstructions && (
                <div className="listing-pickup-instructions">
                  <h3>Pickup instructions</h3>
                  <p>{listing.pickupInstructions}</p>
                </div>
              )}
            </section>

            {listing.dietaryTags && listing.dietaryTags.length > 0 && (
              <section className="listing-details-section">
                <h2>Dietary information</h2>

                <div className="listing-tags">
                  {listing.dietaryTags.map((tag) => (
                    <span key={tag} className="listing-tag">
                      {formatLabel(tag)}
                    </span>
                  ))}
                </div>
              </section>
            )}

            {listing.allergens && listing.allergens.length > 0 && (
              <section className="listing-details-section">
                <h2>Allergen information</h2>

                <div className="listing-tags">
                  {listing.allergens.map((allergen) => (
                    <span key={allergen} className="listing-tag listing-allergen">
                      {formatLabel(allergen)}
                    </span>
                  ))}
                </div>
              </section>
            )}

            <section className="listing-details-section">
              <h2>Donor information</h2>

              <div className="listing-donor-information">
                <p>
                  <strong>Donated by:</strong> {listing.donor.name}
                </p>

                {listing.donor.organizationName && (
                  <p>
                    <strong>Organization:</strong>{' '}
                    {listing.donor.organizationName}
                  </p>
                )}

                {!listing.donor.organizationName && listing.organization && (
                  <p>
                    <strong>Organization:</strong> {listing.organization.name}
                  </p>
                )}
              </div>
            </section>
          </div>
        </section>

        <aside className="listing-details-sidebar">
          <h2>Interested in this food?</h2>

          <p>
            Request the available food and arrange collection during the
            donor&apos;s pickup window.
          </p>

          <div className="listing-available-quantity">
            <span>Still available</span>
            <strong>
              {listing.quantityLeft} {formatLabel(listing.unit)}
            </strong>
          </div>

          {!canClaim ? (
            <p className="listing-unavailable-message">
              This listing is no longer available for claiming.
            </p>
          ) : authLoading ? (
            <p>Checking your account...</p>
          ) : !isAuthenticated ? (
            <>
              <p>Sign in to your receiver account to request this food.</p>
              <Link
                to="/login"
                className="listing-details-button"
              >
                Sign in to claim
              </Link>
            </>
          ) : !isReceiver ? (
            <p className="listing-unavailable-message">
              Only receiver accounts can claim food listings.
            </p>
          ) : (
            <button
              type="button"
              className="listing-details-button"
              onClick={() => {
                setClaimError('');
                setClaimDialogOpen(true);
              }}
            >
              Claim this food
            </button>
          )}

          <Link to="/browse" className="listing-secondary-link">
            Explore other food listings
          </Link>
        </aside>
      </div>

      {createdClaim && (
        <section className="claim-success-panel" aria-live="polite">
          <h2>Your claim has been submitted</h2>

          <p>
            Your request is now <strong>{formatLabel(createdClaim.status)}</strong>.
            Keep your pickup code safe and show it when collecting your food.
          </p>

          {createdClaim.pickupCode && (
            <div className="pickup-code-display">
              <span>Your pickup code</span>
              <strong>{createdClaim.pickupCode}</strong>
            </div>
          )}

          {createdClaim.pickupQrDataUrl && (
            <img
              src={createdClaim.pickupQrDataUrl}
              alt="QR code for your food pickup"
              className="pickup-qr-code"
            />
          )}

          {!createdClaim.pickupCode && (
            <p>
              Your code ends in {createdClaim.pickupCodeLast4}. Check your claim
              details for the pickup instructions.
            </p>
          )}
        </section>
      )}

      {claimDialogOpen && (
        <div
          className="claim-dialog-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeClaimDialog();
            }
          }}
        >
          <section
            className="claim-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="claim-dialog-title"
          >
            <button
              type="button"
              className="claim-dialog-close"
              onClick={closeClaimDialog}
              disabled={claimSubmitting}
              aria-label="Close claim form"
            >
              ×
            </button>

            <h2 id="claim-dialog-title">Claim this food</h2>

            <p>
              Enter the amount you would like to claim. The maximum available
              quantity is {listing.quantityLeft} {formatLabel(listing.unit)}.
            </p>

            <form
              onSubmit={(event) => {
                event.preventDefault();
                void handleCreateClaim();
              }}
            >
              <label htmlFor="claim-quantity">
                Quantity ({formatLabel(listing.unit)})
              </label>

              <input
                id="claim-quantity"
                type="number"
                min="0.001"
                max={listing.quantityLeft}
                step="0.001"
                value={claimQuantity}
                onChange={(event) => setClaimQuantity(event.target.value)}
                required
                disabled={claimSubmitting}
              />

              <label htmlFor="claim-note">
                Note to donor (optional)
              </label>

              <textarea
                id="claim-note"
                value={claimNote}
                onChange={(event) => setClaimNote(event.target.value)}
                maxLength={1000}
                rows={4}
                placeholder="Add any useful information for the donor..."
                disabled={claimSubmitting}
              />

              {claimError && (
                <p className="claim-form-error" role="alert">
                  {claimError}
                </p>
              )}

              <div className="claim-dialog-actions">
                <button
                  type="button"
                  className="claim-cancel-button"
                  onClick={closeClaimDialog}
                  disabled={claimSubmitting}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="listing-details-button"
                  disabled={claimSubmitting}
                >
                  {claimSubmitting ? 'Submitting...' : 'Submit claim'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}

export default ListingDetails;
