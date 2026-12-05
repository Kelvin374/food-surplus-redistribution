
import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import axios from 'axios';
import {
  ArrowLeft,
  ImagePlus,
  X,
  Loader2,
  Save,
} from 'lucide-react';

import PageHeader from '../../components/common/PageHeader';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import StatusBadge from '../../components/common/StatusBadge';

import { listingService } from '../../services/listing.service';

import type {
  Listing,
  FoodCategory,
  FoodUnit,
  DietaryTag,
  Allergen,
  UpdateListingData,
} from '../../types/listing';

const categories: { value: FoodCategory; label: string }[] = [
  { value: 'BAKERY', label: 'Bakery' },
  { value: 'PRODUCE', label: 'Fresh produce' },
  { value: 'PREPARED_MEALS', label: 'Prepared meals' },
  { value: 'DAIRY', label: 'Dairy' },
  { value: 'MEAT_SEAFOOD', label: 'Meat and seafood' },
  { value: 'PANTRY', label: 'Pantry' },
  { value: 'BEVERAGES', label: 'Beverages' },
  { value: 'OTHER', label: 'Other' },
];

const units: { value: FoodUnit; label: string }[] = [
  { value: 'KG', label: 'Kilograms (kg)' },
  { value: 'G', label: 'Grams (g)' },
  { value: 'LITRES', label: 'Litres' },
  { value: 'ML', label: 'Millilitres (ml)' },
  { value: 'PORTIONS', label: 'Portions' },
  { value: 'MEALS', label: 'Meals' },
  { value: 'ITEMS', label: 'Items' },
  { value: 'BOXES', label: 'Boxes' },
];

const dietaryOptions: DietaryTag[] = [
  'HALAL',
  'VEGETARIAN',
  'VEGAN',
  'GLUTEN_FREE',
  'NUT_FREE',
  'DAIRY_FREE',
  'EGG_FREE',
  'SOY_FREE',
  'SEAFOOD_FREE',
  'NO_PORK',
  'ORGANIC',
];

const allergenOptions: Allergen[] = [
  'GLUTEN',
  'NUTS',
  'DAIRY',
  'EGGS',
  'SOY',
  'SEAFOOD',
  'SESAME',
];

function toLocalDateTime(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return '';
  }

  const offset = date.getTimezoneOffset() * 60000;

  return new Date(date.getTime() - offset)
    .toISOString()
    .slice(0, 16);
}

function formatTag(value: string): string {
  return value
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function EditListing() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [listing, setListing] = useState<Listing | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<FoodCategory>('OTHER');
  const [quantity, setQuantity] = useState('');
  const [unit, setUnit] = useState<FoodUnit>('ITEMS');
  const [dietaryTags, setDietaryTags] = useState<DietaryTag[]>([]);
  const [allergens, setAllergens] = useState<Allergen[]>([]);
  const [photoUrl, setPhotoUrl] = useState('');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [address, setAddress] = useState('');
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');
  const [pickupInstructions, setPickupInstructions] = useState('');
  const [pickupStart, setPickupStart] = useState('');
  const [pickupEnd, setPickupEnd] = useState('');
  const [expiresAt, setExpiresAt] = useState('');

  useEffect(() => {
    async function loadListing() {
      if (!id) {
        setError('Listing ID is missing.');
        setLoading(false);
        return;
      }

      try {
        const data = await listingService.getListing(id);

        setListing(data);
        setTitle(data.title);
        setDescription(data.description || '');
        setCategory(data.category);
        setQuantity(String(data.quantity));
        setUnit(data.unit);
        setDietaryTags(data.dietaryTags as DietaryTag[]);
        setAllergens(data.allergens as Allergen[]);
        setPhotoUrl(data.photoUrl || '');
        setAddress(data.address || '');
        setLatitude(String(data.latitude));
        setLongitude(String(data.longitude));
        setPickupInstructions(data.pickupInstructions || '');
        setPickupStart(toLocalDateTime(data.pickupStart));
        setPickupEnd(toLocalDateTime(data.pickupEnd));
        setExpiresAt(toLocalDateTime(data.expiresAt));
      } catch (err) {
        if (axios.isAxiosError(err)) {
          setError(
            err.response?.data?.message ||
              'Unable to load this listing. Please try again.',
          );
        } else {
          setError('Something went wrong while loading the listing.');
        }
      } finally {
        setLoading(false);
      }
    }

    loadListing();
  }, [id]);

  const toggleDietaryTag = (tag: DietaryTag) => {
    setDietaryTags((current) =>
      current.includes(tag)
        ? current.filter((item) => item !== tag)
        : [...current, tag],
    );
  };

  const toggleAllergen = (allergen: Allergen) => {
    setAllergens((current) =>
      current.includes(allergen)
        ? current.filter((item) => item !== allergen)
        : [...current, allergen],
    );
  };

  const handlePhotoChange = (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image file.');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError('Image size must not exceed 5 MB.');
      return;
    }

    setError('');
    setPhotoFile(file);
    setPhotoUrl(URL.createObjectURL(file));
  };

  const removePhoto = () => {
    setPhotoFile(null);
    setPhotoUrl('');
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!id || !listing) return;

    setError('');
    setSuccess('');

    const numericQuantity = Number(quantity);
    const numericLatitude = Number(latitude);
    const numericLongitude = Number(longitude);

    const claimedQuantity =
      Number(listing.quantity) - Number(listing.quantityLeft);

    if (!title.trim() || title.trim().length < 3) {
      setError('Title must contain at least 3 characters.');
      return;
    }

    if (!Number.isFinite(numericQuantity) || numericQuantity <= 0) {
      setError('Please enter a valid quantity greater than zero.');
      return;
    }

    if (numericQuantity < claimedQuantity) {
      setError(
        `Quantity cannot be less than ${claimedQuantity}, because that amount has already been claimed.`,
      );
      return;
    }

    if (
      !Number.isFinite(numericLatitude) ||
      numericLatitude < -90 ||
      numericLatitude > 90
    ) {
      setError('Latitude must be between -90 and 90.');
      return;
    }

    if (
      !Number.isFinite(numericLongitude) ||
      numericLongitude < -180 ||
      numericLongitude > 180
    ) {
      setError('Longitude must be between -180 and 180.');
      return;
    }

    const startDate = new Date(pickupStart);
    const endDate = new Date(pickupEnd);
    const expiryDate = new Date(expiresAt);

    if (
      !pickupStart ||
      !pickupEnd ||
      !expiresAt ||
      Number.isNaN(startDate.getTime()) ||
      Number.isNaN(endDate.getTime()) ||
      Number.isNaN(expiryDate.getTime())
    ) {
      setError('Please provide all pickup and expiry dates.');
      return;
    }

    if (endDate <= startDate) {
      setError('Pickup end must be after pickup start.');
      return;
    }

    if (expiryDate < endDate) {
      setError('Expiry date must be on or after pickup end.');
      return;
    }

    if (expiryDate <= new Date()) {
      setError('Expiry date must be in the future.');
      return;
    }

    setSaving(true);

    try {
      let uploadedPhotoUrl = photoUrl;

      if (photoFile) {
        uploadedPhotoUrl =
          await listingService.uploadListingImage(photoFile);
      }

      const updateData: UpdateListingData = {
        title: title.trim(),
        description: description.trim(),
        category,
        quantity: numericQuantity,
        unit,
        dietaryTags,
        allergens,
        latitude: numericLatitude,
        longitude: numericLongitude,
        address: address.trim(),
        pickupInstructions: pickupInstructions.trim(),
        pickupStart: startDate.toISOString(),
        pickupEnd: endDate.toISOString(),
        expiresAt: expiryDate.toISOString(),
        photoUrl: uploadedPhotoUrl || undefined,
      };

      await listingService.updateListing(id, updateData);

      setSuccess('Your listing has been updated successfully.');

      setTimeout(() => {
        navigate('/listings');
      }, 900);
    } catch (err) {
      if (axios.isAxiosError(err)) {
        const message = err.response?.data?.message;

        setError(
          Array.isArray(message)
            ? message.join(', ')
            : message || 'Unable to update your listing. Please try again.',
        );
      } else {
        setError('Something went wrong while updating your listing.');
      }
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="create-listing-loading">
        <Loader2 className="spinner" size={24} />
        <p>Loading listing details...</p>
      </div>
    );
  }

  if (!listing) {
    return (
      <div className="create-listing-page">
        <div className="create-listing-alert error">{error}</div>
        <Link to="/listings" className="create-listing-back">
          <ArrowLeft size={18} /> Back to My Listings
        </Link>
      </div>
    );
  }

  if (
    ['CANCELLED', 'EXPIRED', 'PICKED_UP'].includes(listing.status)
  ) {
    return (
      <div className="create-listing-page">
        <PageHeader
          title="Edit Food Listing"
          description="This listing can no longer be edited."
        />
        <div className="create-listing-alert error">
          Listings with status {formatTag(listing.status)} cannot be edited.
        </div>
        <Link to="/listings" className="create-listing-back">
          <ArrowLeft size={18} /> Back to My Listings
        </Link>
      </div>
    );
  }

  return (
    <div className="create-listing-page">
      <Link to="/listings" className="create-listing-back">
        <ArrowLeft size={18} />
        Back to My Listings
      </Link>

      <PageHeader
        title="Edit Food Listing"
        description="Update your food details and collection information."
      />

      <div className="create-listing-status">
        <span>Current status:</span>
        <StatusBadge status={listing.status} />
      </div>

      {error && (
        <div className="create-listing-alert error">
          {error}
        </div>
      )}

      {success && (
        <div className="create-listing-alert success">
          {success}
        </div>
      )}

      <form
        className="create-listing-form"
        onSubmit={handleSubmit}
      >
        <section className="create-listing-section">
          <h2>Food Information</h2>
          <p>Update the details of the food you are sharing.</p>

          <Input
            label="Listing title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="e.g. Fresh vegetables"
            required
            minLength={3}
          />

          <div className="create-listing-field">
            <label className="form-label">Description</label>
            <textarea
              className="form-input create-listing-textarea"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Describe the food, its condition and any useful details..."
              rows={4}
              maxLength={4000}
            />
          </div>

          <div className="create-listing-grid">
            <div className="create-listing-field">
              <label className="form-label">Food category</label>
              <select
                className="form-input"
                value={category}
                onChange={(event) =>
                  setCategory(event.target.value as FoodCategory)
                }
              >
                {categories.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>

            <Input
              label="Quantity"
              type="number"
              value={quantity}
              onChange={(event) => setQuantity(event.target.value)}
              min={listing.quantity - listing.quantityLeft}
              step="0.001"
              required
              hint={`At least ${listing.quantity - listing.quantityLeft} already claimed.`}
            />

            <div className="create-listing-field">
              <label className="form-label">Unit</label>
              <select
                className="form-input"
                value={unit}
                onChange={(event) =>
                  setUnit(event.target.value as FoodUnit)
                }
              >
                {units.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </section>

        <section className="create-listing-section">
          <h2>Dietary Information</h2>
          <p>Select the dietary tags that apply to this food.</p>

          <div className="create-listing-tags">
            {dietaryOptions.map((tag) => (
              <label className="create-listing-tag" key={tag}>
                <input
                  type="checkbox"
                  checked={dietaryTags.includes(tag)}
                  onChange={() => toggleDietaryTag(tag)}
                />
                {formatTag(tag)}
              </label>
            ))}
          </div>

          <h3>Allergens</h3>
          <p>Select any allergens present in the food.</p>

          <div className="create-listing-tags">
            {allergenOptions.map((allergen) => (
              <label
                className="create-listing-tag"
                key={allergen}
              >
                <input
                  type="checkbox"
                  checked={allergens.includes(allergen)}
                  onChange={() => toggleAllergen(allergen)}
                />
                {formatTag(allergen)}
              </label>
            ))}
          </div>
        </section>

        <section className="create-listing-section">
          <h2>Food Photo</h2>
          <p>Upload a new photo or keep the existing one.</p>

          {photoUrl ? (
            <div className="create-listing-image-preview">
              <img src={photoUrl} alt="Food listing preview" />
              <button
                type="button"
                className="create-listing-remove-image"
                onClick={removePhoto}
                aria-label="Remove photo"
              >
                <X size={18} />
              </button>
            </div>
          ) : (
            <label className="create-listing-upload">
              <ImagePlus size={28} />
              <span>Choose a food photo</span>
              <small>Maximum image size: 5 MB</small>
              <input
                type="file"
                accept="image/*"
                onChange={handlePhotoChange}
                hidden
              />
            </label>
          )}

          {photoUrl && (
            <label className="create-listing-upload-change">
              Change photo
              <input
                type="file"
                accept="image/*"
                onChange={handlePhotoChange}
                hidden
              />
            </label>
          )}
        </section>

        <section className="create-listing-section">
          <h2>Pickup Location</h2>
          <p>Where should recipients collect the food?</p>

          <Input
            label="Pickup address"
            value={address}
            onChange={(event) => setAddress(event.target.value)}
            placeholder="Enter the collection address"
            maxLength={300}
          />

          <div className="create-listing-grid">
            <Input
              label="Latitude"
              type="number"
              value={latitude}
              onChange={(event) => setLatitude(event.target.value)}
              step="any"
              required
            />

            <Input
              label="Longitude"
              type="number"
              value={longitude}
              onChange={(event) => setLongitude(event.target.value)}
              step="any"
              required
            />
          </div>

          <div className="create-listing-field">
            <label className="form-label">Pickup instructions</label>
            <textarea
              className="form-input create-listing-textarea"
              value={pickupInstructions}
              onChange={(event) =>
                setPickupInstructions(event.target.value)
              }
              placeholder="Explain how recipients can collect the food..."
              rows={3}
              maxLength={2000}
            />
          </div>
        </section>

        <section className="create-listing-section">
          <h2>Pickup and Expiry Times</h2>
          <p>Keep these times accurate so recipients can plan collection.</p>

          <div className="create-listing-grid">
            <Input
              label="Pickup starts"
              type="datetime-local"
              value={pickupStart}
              onChange={(event) => setPickupStart(event.target.value)}
              required
            />

            <Input
              label="Pickup ends"
              type="datetime-local"
              value={pickupEnd}
              onChange={(event) => setPickupEnd(event.target.value)}
              required
            />

            <Input
              label="Food expiry"
              type="datetime-local"
              value={expiresAt}
              onChange={(event) => setExpiresAt(event.target.value)}
              required
            />
          </div>
        </section>

        <div className="create-listing-actions">
          <Button
            type="button"
            variant="outline"
            onClick={() => navigate('/listings')}
            disabled={saving}
          >
            Cancel
          </Button>

          <Button
            type="submit"
            loading={saving}
            disabled={saving}
          >
            <Save size={17} />
            Save Changes
          </Button>
        </div>
      </form>
    </div>
  );
}

export default EditListing;
