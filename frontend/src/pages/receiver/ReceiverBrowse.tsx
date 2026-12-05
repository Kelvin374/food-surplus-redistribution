
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import { listingService } from '../../services/listing.service';

import type {
  Listing,
  FoodCategory,
  DietaryTag,
  ListingSortBy,
  ListingPagination,
} from '../../types/listing';

import './ReceiverBrowse.css';

interface UserLocation {
  lat: number;
  lng: number;
}

const categories: { value: FoodCategory; label: string }[] = [
  { value: 'BAKERY', label: 'Bakery' },
  { value: 'PRODUCE', label: 'Fresh produce' },
  { value: 'PREPARED_MEALS', label: 'Prepared meals' },
  { value: 'DAIRY', label: 'Dairy' },
  { value: 'MEAT_SEAFOOD', label: 'Meat & seafood' },
  { value: 'PANTRY', label: 'Pantry' },
  { value: 'BEVERAGES', label: 'Beverages' },
  { value: 'OTHER', label: 'Other' },
];

const dietaryOptions: { value: DietaryTag; label: string }[] = [
  { value: 'HALAL', label: 'Halal' },
  { value: 'VEGETARIAN', label: 'Vegetarian' },
  { value: 'VEGAN', label: 'Vegan' },
  { value: 'GLUTEN_FREE', label: 'Gluten-free' },
  { value: 'NUT_FREE', label: 'Nut-free' },
  { value: 'DAIRY_FREE', label: 'Dairy-free' },
  { value: 'NO_PORK', label: 'No pork' },
  { value: 'ORGANIC', label: 'Organic' },
];

function formatDate(date: string) {
  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return 'Date unavailable';
  }

  return parsedDate.toLocaleString([], {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function getErrorMessage(error: unknown) {
  if (error instanceof Error) {
    return error.message;
  }

  return 'Something went wrong while loading food listings.';
}

export default function ReceiverBrowse() {
  const [location, setLocation] = useState<UserLocation | null>(null);
  const [locationError, setLocationError] = useState('');
  const [locationLoading, setLocationLoading] = useState(false);

  const [listings, setListings] = useState<Listing[]>([]);
  const [pagination, setPagination] = useState<ListingPagination | null>(null);

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<FoodCategory | ''>('');
  const [dietary, setDietary] = useState<DietaryTag[]>([]);
  const [sortBy, setSortBy] = useState<ListingSortBy>('distance');
  const [radius, setRadius] = useState(10);
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);

  // Ask for location only when the receiver chooses to share it.
  const requestLocation = () => {
    if (!navigator.geolocation) {
      setLocationError(
        'Your browser does not support location services. Please try another browser.',
      );
      return;
    }

    setLocationLoading(true);
    setLocationError('');

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocation({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        });

        setPage(1);
        setLocationLoading(false);
      },
      (geoError) => {
        let message = 'We could not access your location.';

        if (geoError.code === geoError.PERMISSION_DENIED) {
          message =
            'Location permission was denied. Please allow location access in your browser settings and try again.';
        } else if (geoError.code === geoError.POSITION_UNAVAILABLE) {
          message = 'Your current location is unavailable. Please try again.';
        } else if (geoError.code === geoError.TIMEOUT) {
          message = 'The location request timed out. Please try again.';
        }

        setLocationError(message);
        setLocationLoading(false);
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 60000,
      },
    );
  };

  // Load listings whenever the search criteria change.
  useEffect(() => {
    if (!location) {
      return;
    }

    let cancelled = false;

    const loadListings = async () => {
      setLoading(true);
      setError('');

      try {
        const result = await listingService.searchListings({
          lat: location.lat,
          lng: location.lng,
          radius,
          ...(category ? { category } : {}),
          ...(dietary.length > 0 ? { dietary } : {}),
          ...(search.trim() ? { q: search.trim() } : {}),
          sortBy,
          page,
          limit: 12,
        });

        if (!cancelled) {
          setListings(result.items);
          setPagination(result.meta);
        }
      } catch (requestError) {
        if (!cancelled) {
          setError(getErrorMessage(requestError));
          setListings([]);
          setPagination(null);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    const timeout = window.setTimeout(loadListings, 350);

    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
    };
  }, [location, radius, category, dietary, search, sortBy, page, refreshKey]);

  const toggleDietary = (tag: DietaryTag) => {
    setDietary((current) =>
      current.includes(tag)
        ? current.filter((item) => item !== tag)
        : [...current, tag],
    );

    setPage(1);
  };

  const clearFilters = () => {
    setSearch('');
    setCategory('');
    setDietary([]);
    setSortBy('distance');
    setRadius(10);
    setPage(1);
  };

  return (
    <div className="receiver-browse">
      <section className="receiver-hero">
        <div className="receiver-hero-content">
          <span className="receiver-eyebrow">HARVESTBRIDGE COMMUNITY</span>

          <h1>Good food deserves a second chance.</h1>

          <p>
            Discover available surplus food near you and connect with people
            making a difference in the community.
          </p>

          {!location ? (
            <button
              type="button"
              className="receiver-location-button"
              onClick={requestLocation}
              disabled={locationLoading}
            >
              {locationLoading ? 'Finding your location...' : 'Find food near me'}
            </button>
          ) : (
            <div className="receiver-location-active">
              <span className="receiver-location-dot" />
              Showing food near your location
              <button type="button" onClick={requestLocation}>
                Update location
              </button>
            </div>
          )}
        </div>
      </section>

      {locationError && (
        <div className="receiver-alert" role="alert">
          {locationError}
        </div>
      )}

      <section className="receiver-discovery">
        <div className="receiver-heading">
          <div>
            <h2>Discover available food</h2>
            <p>Find food listings shared by donors in your area.</p>
          </div>

          {location && (
            <span className="receiver-result-count">
              {pagination ? `${pagination.total} listings found` : 'Searching...'}
            </span>
          )}
        </div>

        {!location ? (
          <div className="receiver-location-prompt">
            <div className="receiver-prompt-icon">⌖</div>
            <h3>Find food around you</h3>
            <p>
              Share your location to see available food listings within your
              selected distance.
            </p>
            <button
              type="button"
              className="receiver-primary-button"
              onClick={requestLocation}
              disabled={locationLoading}
            >
              {locationLoading ? 'Finding location...' : 'Share my location'}
            </button>
          </div>
        ) : (
          <>
            <div className="receiver-search">
              <span aria-hidden="true">⌕</span>
              <input
                type="search"
                placeholder="Search food by name or description..."
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
                aria-label="Search food listings"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch('');
                    setPage(1);
                  }}
                  aria-label="Clear search"
                >
                  ×
                </button>
              )}
            </div>

            <div className="receiver-filters">
              <label>
                <span>Food category</span>
                <select
                  value={category}
                  onChange={(event) => {
                    setCategory(event.target.value as FoodCategory | '');
                    setPage(1);
                  }}
                >
                  <option value="">All categories</option>
                  {categories.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                <span>Distance</span>
                <select
                  value={radius}
                  onChange={(event) => {
                    setRadius(Number(event.target.value));
                    setPage(1);
                  }}
                >
                  <option value={5}>Within 5 km</option>
                  <option value={10}>Within 10 km</option>
                  <option value={20}>Within 20 km</option>
                  <option value={50}>Within 50 km</option>
                  <option value={100}>Within 100 km</option>
                </select>
              </label>

              <label>
                <span>Sort by</span>
                <select
                  value={sortBy}
                  onChange={(event) => {
                    setSortBy(event.target.value as ListingSortBy);
                    setPage(1);
                  }}
                >
                  <option value="distance">Nearest first</option>
                  <option value="expiry">Expiring soon</option>
                  <option value="newest">Recently added</option>
                </select>
              </label>

              <button
                type="button"
                className="receiver-clear-button"
                onClick={clearFilters}
              >
                Clear filters
              </button>
            </div>

            <div className="receiver-dietary">
              <span>Dietary preferences</span>
              <div className="receiver-dietary-options">
                {dietaryOptions.map((item) => (
                  <label key={item.value}>
                    <input
                      type="checkbox"
                      checked={dietary.includes(item.value)}
                      onChange={() => toggleDietary(item.value)}
                    />
                    {item.label}
                  </label>
                ))}
              </div>
            </div>

            {error && (
              <div className="receiver-alert" role="alert">
                <p>{error}</p>
                <button
                  type="button"
                  onClick={() => setRefreshKey((current) => current + 1)}
                >
                  Try again
                </button>
              </div>
            )}

            {loading ? (
              <div className="receiver-state" aria-live="polite">
                <div className="receiver-spinner" />
                <p>Finding available food near you...</p>
              </div>
            ) : error ? null : listings.length === 0 ? (
              <div className="receiver-state">
                <div className="receiver-prompt-icon">⌕</div>
                <h3>No food listings found</h3>
                <p>
                  Try changing your search or increasing your distance.
                </p>
                <button
                  type="button"
                  className="receiver-primary-button"
                  onClick={clearFilters}
                >
                  Clear filters
                </button>
              </div>
            ) : (
              <>
                <div className="receiver-listing-grid">
                  {listings.map((listing) => (
                    <article className="receiver-listing-card" key={listing.id}>
                      <div className="receiver-card-image">
                        {listing.photoUrl ? (
                          <img
                            src={listing.photoUrl}
                            alt={listing.title}
                            loading="lazy"
                          />
                        ) : (
                          <div className="receiver-image-placeholder">
                            <span aria-hidden="true">♧</span>
                            <small>Food listing</small>
                          </div>
                        )}

                        <span className="receiver-category-badge">
                          {listing.category.replaceAll('_', ' ')}
                        </span>
                      </div>

                      <div className="receiver-card-content">
                        <h3>{listing.title}</h3>

                        <p className="receiver-card-description">
                          {listing.description}
                        </p>

                        <div className="receiver-card-quantity">
                          <span>Available quantity</span>
                          <strong>
                            {listing.quantityLeft} {listing.unit.toLowerCase()}
                          </strong>
                        </div>

                        <div className="receiver-card-details">
                          {listing.address && (
                            <p>
                              <span aria-hidden="true">⌖</span>
                              {listing.address}
                            </p>
                          )}

                          {typeof listing.distanceMeters === 'number' && (
                            <p>
                              <span aria-hidden="true">↗</span>
                              {listing.distanceMeters >= 1000
                                ? `${(listing.distanceMeters / 1000).toFixed(1)} km away`
                                : `${Math.round(listing.distanceMeters)} m away`}
                            </p>
                          )}

                          <p>
                            <span aria-hidden="true">◷</span>
                            Pickup starts: {formatDate(listing.pickupStart)}
                          </p>
                        </div>

                        {listing.dietaryTags.length > 0 && (
                          <div className="receiver-card-tags">
                            {listing.dietaryTags.map((tag) => (
                              <span key={tag}>
                                {tag.replaceAll('_', ' ').toLowerCase()}
                              </span>
                            ))}
                          </div>
                        )}

                        <Link
                          to="/login"
                          className="receiver-claim-button"
                        >
                          View food details 
                        </Link>
                      </div>
                    </article>
                  ))}
                </div>

                {pagination && pagination.totalPages > 1 && (
                  <div className="receiver-pagination">
                    <button
                      type="button"
                      disabled={!pagination.hasPreviousPage}
                      onClick={() => setPage((current) => current - 1)}
                    >
                      Previous
                    </button>

                    <span>
                      Page {pagination.page} of {pagination.totalPages}
                    </span>

                    <button
                      type="button"
                      disabled={!pagination.hasNextPage}
                      onClick={() => setPage((current) => current + 1)}
                    >
                      Next
                    </button>
                  </div>
                )}
              </>
            )}
          </>
        )}
      </section>
    </div>
  );
}
