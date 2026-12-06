import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet.markercluster';
import {
  Crosshair,
  MapPin,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { Listing, ListingStatus } from '@/types/api';
import { CATEGORY_LABELS, UNIT_LABELS, formatDistanceKm } from '@/utils/format';
import { geocodeAddress } from '@/utils/geocoding';
import { ListingCard } from '@/components/listings/ListingCard';
import { useToast } from '@/context/ToastContext';

interface ListingsMapProps {
  listings: Listing[];
  centerLat: number;
  centerLng: number;
  radiusKm: number;
  onLocationChange: (lat: number, lng: number) => void;
  onRadiusChange: (km: number) => void;
  onClaimListing?: (listing: Listing) => void;
  heightClass?: string;
}

function getMarkerColor(status: ListingStatus): string {
  switch (status) {
    case ListingStatus.AVAILABLE:
      return '#059669';
    case ListingStatus.PARTIALLY_CLAIMED:
      return '#d97706';
    case ListingStatus.CLAIMED:
      return '#2563eb';
    case ListingStatus.PICKED_UP:
      return '#0d9488';
    default:
      return '#64748b';
  }
}

export const ListingsMap: React.FC<ListingsMapProps> = ({
  listings,
  centerLat,
  centerLng,
  radiusKm,
  onLocationChange,
  onRadiusChange,
  onClaimListing,
  heightClass = 'h-[520px] lg:h-[640px]',
}) => {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const clusterGroupRef = useRef<L.MarkerClusterGroup | null>(null);
  const userLayerRef = useRef<L.LayerGroup | null>(null);

  const [selectedListing, setSelectedListing] = useState<Listing | null>(null);
  const [addressQuery, setAddressQuery] = useState('');
  const [latInput, setLatInput] = useState(String(centerLat));
  const [lngInput, setLngInput] = useState(String(centerLng));
  const [isGeocoding, setIsGeocoding] = useState(false);
  const { showToast } = useToast();

  useEffect(() => {
    setLatInput(centerLat.toFixed(4));
    setLngInput(centerLng.toFixed(4));
  }, [centerLat, centerLng]);

  // Initialize Leaflet map once
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [centerLat, centerLng],
      zoom: 13,
      zoomControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    const clusterGroup = L.markerClusterGroup({
      chunkedLoading: true,
      maxClusterRadius: 48,
      iconCreateFunction: (cluster) => {
        const count = cluster.getChildCount();
        return L.divIcon({
          html: `<div class="cluster-badge">${count}</div>`,
          className: 'custom-cluster-icon',
          iconSize: L.point(38, 38),
        });
      },
    });
    map.addLayer(clusterGroup);

    const userLayer = L.layerGroup().addTo(map);

    mapRef.current = map;
    clusterGroupRef.current = clusterGroup;
    userLayerRef.current = userLayer;

    return () => {
      map.remove();
      mapRef.current = null;
      clusterGroupRef.current = null;
      userLayerRef.current = null;
    };
  }, []);

  // Update center & radius circle
  useEffect(() => {
    const map = mapRef.current;
    const userLayer = userLayerRef.current;
    if (!map || !userLayer) return;

    userLayer.clearLayers();

    const userIcon = L.divIcon({
      className: 'user-pin',
      html: `<div style="width:18px;height:18px;border-radius:9999px;background:#0284c7;border:3px solid #fff;box-shadow:0 0 0 4px rgba(2,132,199,0.25);"></div>`,
      iconSize: [18, 18],
      iconAnchor: [9, 9],
    });

    L.marker([centerLat, centerLng], { icon: userIcon })
      .bindTooltip('Search Center / Your Location', { direction: 'top' })
      .addTo(userLayer);

    L.circle([centerLat, centerLng], {
      radius: radiusKm * 1000,
      color: '#059669',
      weight: 1.5,
      fillColor: '#10b981',
      fillOpacity: 0.08,
    }).addTo(userLayer);

    map.setView([centerLat, centerLng], map.getZoom(), { animate: true });
  }, [centerLat, centerLng, radiusKm]);

  // Update clustered listing markers
  useEffect(() => {
    const clusterGroup = clusterGroupRef.current;
    if (!clusterGroup) return;

    clusterGroup.clearLayers();

    listings.forEach((listing) => {
      if (!listing.location) return;
      const color = getMarkerColor(listing.status);

      const icon = L.divIcon({
        className: 'listing-pin',
        html: `<div style="display:flex;align-items:center;justify-content:center;width:32px;height:32px;border-radius:9999px;background:${color};color:#fff;border:2.5px solid #fff;box-shadow:0 4px 10px rgba(0,0,0,0.25);font-weight:700;font-size:11px;">${listing.quantityLeft}</div>`,
        iconSize: [32, 32],
        iconAnchor: [16, 16],
      });

      const marker = L.marker([listing.location.lat, listing.location.lng], {
        icon,
      });

      marker.bindTooltip(
        `<div style="font-size:12px;"><strong>${listing.title}</strong><br/>${
          CATEGORY_LABELS[listing.category]
        } · ${listing.quantityLeft} ${UNIT_LABELS[listing.unit]}${
          listing.location.distance !== undefined
            ? ` · ${formatDistanceKm(listing.location.distance)}`
            : ''
        }</div>`,
        { direction: 'top', offset: [0, -10] },
      );

      marker.on('click', () => {
        setSelectedListing(listing);
      });

      clusterGroup.addLayer(marker);
    });
  }, [listings]);

  const handleGeocodeSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addressQuery.trim()) return;
    setIsGeocoding(true);
    try {
      const results = await geocodeAddress(addressQuery);
      if (results.length === 0) {
        showToast({
          variant: 'warning',
          title: 'Location Not Found',
          message: 'Try a different neighborhood, street, or enter lat/lng coordinates.',
        });
      } else {
        onLocationChange(results[0].lat, results[0].lng);
        showToast({
          variant: 'info',
          title: 'Map Centered',
          message: results[0].displayName,
        });
      }
    } catch {
      showToast({
        variant: 'error',
        title: 'Geocoding Error',
        message: 'Could not look up that address right now.',
      });
    } finally {
      setIsGeocoding(false);
    }
  };

  const handleCoordSubmit = () => {
    const lat = parseFloat(latInput);
    const lng = parseFloat(lngInput);
    if (
      Number.isNaN(lat) ||
      Number.isNaN(lng) ||
      lat < -90 ||
      lat > 90 ||
      lng < -180 ||
      lng > 180
    ) {
      showToast({
        variant: 'warning',
        title: 'Invalid Coordinates',
        message: 'Latitude must be -90..90 and Longitude -180..180.',
      });
      return;
    }
    onLocationChange(lat, lng);
  };

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) {
      showToast({
        variant: 'warning',
        title: 'Geolocation Unsupported',
        message: 'Your browser does not support GPS location.',
      });
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        onLocationChange(pos.coords.latitude, pos.coords.longitude);
        showToast({
          variant: 'success',
          title: 'Location Updated',
          message: 'Showing surplus listings near your current position.',
        });
      },
      () => {
        showToast({
          variant: 'warning',
          title: 'Permission Denied',
          message: 'Allow location access or search by address/coordinates.',
        });
      },
    );
  };

  return (
    <div className="space-y-4">
      {/* Spatial Controls Bar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-3">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-end">
          {/* Address Geocoding Search */}
          <form onSubmit={handleGeocodeSearch} className="lg:col-span-5">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Search Area / Address
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={addressQuery}
                  onChange={(e) => setAddressQuery(e.target.value)}
                  placeholder="e.g. Kilimani, Nairobi..."
                  className="w-full rounded-xl border border-slate-300 pl-9 pr-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={isGeocoding}
                className="rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
              >
                {isGeocoding ? '...' : 'Go'}
              </button>
            </div>
          </form>

          {/* Direct Lat / Lng Inputs */}
          <div className="lg:col-span-4 grid grid-cols-2 sm:grid-cols-3 gap-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Latitude
              </label>
              <input
                type="number"
                step="0.0001"
                value={latInput}
                onChange={(e) => setLatInput(e.target.value)}
                onBlur={handleCoordSubmit}
                className="w-full rounded-xl border border-slate-300 px-2.5 py-2 text-xs font-mono focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Longitude
              </label>
              <input
                type="number"
                step="0.0001"
                value={lngInput}
                onChange={(e) => setLngInput(e.target.value)}
                onBlur={handleCoordSubmit}
                className="w-full rounded-xl border border-slate-300 px-2.5 py-2 text-xs font-mono focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div className="col-span-2 sm:col-span-1 flex items-end">
              <button
                type="button"
                onClick={handleUseMyLocation}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
              >
                <Crosshair className="h-3.5 w-3.5" />
                My GPS
              </button>
            </div>
          </div>

          {/* Distance Slider (1km - 50km, default 5km) */}
          <div className="lg:col-span-3">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-700 mb-1">
              <span className="inline-flex items-center gap-1">
                <SlidersHorizontal className="h-3.5 w-3.5 text-emerald-600" />
                Radius
              </span>
              <span className="text-emerald-700 font-bold">{radiusKm} km</span>
            </div>
            <input
              type="range"
              min={1}
              max={50}
              step={1}
              value={radiusKm}
              onChange={(e) => onRadiusChange(Number(e.target.value))}
              aria-label="Search radius in kilometers"
              className="w-full accent-emerald-600 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-400">
              <span>1 km</span>
              <span>25 km</span>
              <span>50 km</span>
            </div>
          </div>
        </div>
      </div>

      {/* Map + Selected Listing Overlay (Side panel on Desktop, Bottom Sheet on Mobile) */}
      <div className="relative rounded-2xl overflow-hidden border border-slate-200 shadow-sm bg-slate-100">
        <div ref={mapContainerRef} className={`w-full ${heightClass}`} />

        {/* Legend pill */}
        <div className="absolute top-3 right-3 z-[400] hidden sm:flex items-center gap-3 rounded-xl bg-white/95 backdrop-blur-sm px-3 py-2 text-[11px] font-medium text-slate-700 shadow border border-slate-200">
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" /> Available
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-600" /> Partial
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-blue-600" /> Claimed
          </span>
        </div>

        {/* Selected Marker ListingCard Drawer / Bottom Sheet */}
        {selectedListing && (
          <div className="fixed inset-x-0 bottom-0 z-[900] lg:absolute lg:inset-x-auto lg:top-4 lg:right-4 lg:bottom-4 lg:w-80 bg-white lg:rounded-2xl rounded-t-3xl shadow-2xl border border-slate-200 flex flex-col max-h-[75vh] lg:max-h-full overflow-hidden">
            <div className="flex items-center justify-between px-4 py-2.5 border-b border-slate-100 bg-slate-50">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700">
                <MapPin className="h-3.5 w-3.5 text-emerald-600" />
                Selected Listing
              </span>
              <button
                type="button"
                onClick={() => setSelectedListing(null)}
                aria-label="Close selected listing"
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-3 overflow-y-auto">
              <ListingCard
                listing={selectedListing}
                onClaim={(l) => {
                  setSelectedListing(null);
                  onClaimListing?.(l);
                }}
                compact
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
