
import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Package,
  MapPin,
  CalendarDays,
  ImagePlus,
  Utensils,
  Info,
  X,
  Loader2,
} from 'lucide-react';
import axios from 'axios';

import PageHeader from '../../components/common/PageHeader';
import Button from '../../components/common/Button';

import { listingService } from '../../services/listing.service';
import { organizationService } from '../../services/organization.service';

import type {
  FoodCategory,
  FoodUnit,
  DietaryTag,
  Allergen,
  CreateListingData,
} from '../../types/listing';

interface ListingFormState {
  title: string;
  description: string;
  category: FoodCategory | '';
  quantity: string;
  unit: FoodUnit | '';
  dietaryTags: DietaryTag[];
  allergens: Allergen[];
  photoUrl: string;
  latitude: string;
  longitude: string;
  address: string;
  pickupInstructions: string;
  pickupStart: string;
  pickupEnd: string;
  expiresAt: string;
}

const initialForm: ListingFormState = {
  title: '',
  description: '',
  category: '',
  quantity: '',
  unit: '',
  dietaryTags: [],
  allergens: [],
  photoUrl: '',
  latitude: '',
  longitude: '',
  address: '',
  pickupInstructions: '',
  pickupStart: '',
  pickupEnd: '',
  expiresAt: '',
};

const categories: { value: FoodCategory; label: string }[] = [
  { value: 'BAKERY', label: 'Bakery' },
  { value: 'PRODUCE', label: 'Fruits and vegetables' },
  { value: 'PREPARED_MEALS', label: 'Prepared meals' },
  { value: 'DAIRY', label: 'Dairy products' },
  { value: 'MEAT_SEAFOOD', label: 'Meat and seafood' },
  { value: 'PANTRY', label: 'Pantry foods' },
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

const dietaryOptions: { value: DietaryTag; label: string }[] = [
  { value: 'HALAL', label: 'Halal' },
  { value: 'VEGETARIAN', label: 'Vegetarian' },
  { value: 'VEGAN', label: 'Vegan' },
  { value: 'GLUTEN_FREE', label: 'Gluten-free' },
  { value: 'NUT_FREE', label: 'Nut-free' },
  { value: 'DAIRY_FREE', label: 'Dairy-free' },
  { value: 'EGG_FREE', label: 'Egg-free' },
  { value: 'SOY_FREE', label: 'Soy-free' },
  { value: 'SEAFOOD_FREE', label: 'Seafood-free' },
  { value: 'NO_PORK', label: 'No pork' },
  { value: 'ORGANIC', label: 'Organic' },
];

const allergenOptions: { value: Allergen; label: string }[] = [
  { value: 'GLUTEN', label: 'Gluten' },
  { value: 'NUTS', label: 'Nuts' },
  { value: 'DAIRY', label: 'Dairy' },
  { value: 'EGGS', label: 'Eggs' },
  { value: 'SOY', label: 'Soy' },
  { value: 'SEAFOOD', label: 'Seafood' },
  { value: 'SESAME', label: 'Sesame' },
];

function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const message = error.response?.data?.message;

    if (Array.isArray(message)) {
      return message.join(', ');
    }

    if (typeof message === 'string') {
      return message;
    }

    return 'Unable to complete your request. Please check your details and try again.';
  }

  return 'Something went wrong. Please try again.';
}

function FormField({
  label,
  required,
  hint,
  children,
}: {
  label: string;
  required?: boolean;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="create-field">
      <label>
        {label}
        {required && <span className="required-mark"> *</span>}
      </label>

      {children}

      {hint && <small>{hint}</small>}
    </div>
  );
}

export default function CreateListing() {
  const navigate = useNavigate();

  const [form, setForm] = useState<ListingFormState>(initialForm);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [organizationApproved, setOrganizationApproved] = useState(false);
  const [organizationChecked, setOrganizationChecked] = useState(false);

  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState('');

  // Check whether the user's organization has been approved.
  useEffect(() => {
    let active = true;

    async function checkOrganization() {
      try {
        const organization = await organizationService.getMine();

        if (active) {
          setOrganizationApproved(
            organization.status === 'APPROVED',
          );
        }
      } catch {
        if (active) {
          setOrganizationApproved(false);
        }
      } finally {
        if (active) {
          setOrganizationChecked(true);
        }
      }
    }

    checkOrganization();

    return () => {
      active = false;
    };
  }, []);

  const updateField = (
    field: keyof ListingFormState,
    value: string,
  ) => {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  };

  const toggleOption = <T extends DietaryTag | Allergen>(
    field: 'dietaryTags' | 'allergens',
    value: T,
  ) => {
    setForm((current) => {
      const selected = current[field] as T[];

      return {
        ...current,
        [field]: selected.includes(value)
          ? selected.filter((item) => item !== value)
          : [...selected, value],
      };
    });
  };

  const handlePhotoChange = (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image file.');
      event.target.value = '';
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError('Image size must not exceed 5 MB.');
      event.target.value = '';
      return;
    }

    setError('');
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));

    // A selected file takes priority over a manually entered URL.
    setForm((current) => ({
      ...current,
      photoUrl: '',
    }));
  };

  const removePhoto = () => {
    if (photoPreview) {
      URL.revokeObjectURL(photoPreview);
    }

    setPhotoFile(null);
    setPhotoPreview('');
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');

    if (!organizationChecked) {
      setError('Please wait while we check your organization approval.');
      return;
    }

    if (!organizationApproved) {
      setError(
        'Your organization must be approved before you can publish food listings.',
      );
      return;
    }

    const quantity = Number(form.quantity);
    const latitude = Number(form.latitude);
    const longitude = Number(form.longitude);

    if (form.title.trim().length < 3) {
      setError('Listing title must contain at least 3 characters.');
      return;
    }

    if (!form.category || !form.unit) {
      setError('Please select a food category and measurement unit.');
      return;
    }

    if (
      !Number.isFinite(quantity) ||
      quantity < 0.001 ||
      quantity > 1000000
    ) {
      setError('Enter a quantity between 0.001 and 1,000,000.');
      return;
    }

    if (
      !Number.isFinite(latitude) ||
      latitude < -90 ||
      latitude > 90
    ) {
      setError('Latitude must be between -90 and 90.');
      return;
    }

    if (
      !Number.isFinite(longitude) ||
      longitude < -180 ||
      longitude > 180
    ) {
      setError('Longitude must be between -180 and 180.');
      return;
    }

    const pickupStart = new Date(form.pickupStart);
    const pickupEnd = new Date(form.pickupEnd);
    const expiresAt = new Date(form.expiresAt);

    if (
      !form.pickupStart ||
      !form.pickupEnd ||
      !form.expiresAt ||
      Number.isNaN(pickupStart.getTime()) ||
      Number.isNaN(pickupEnd.getTime()) ||
      Number.isNaN(expiresAt.getTime())
    ) {
      setError('Please enter valid pickup and expiry dates.');
      return;
    }

    if (pickupEnd <= pickupStart) {
      setError('Pickup end time must be after pickup start time.');
      return;
    }

    if (expiresAt < pickupEnd) {
      setError('Expiry must be on or after the pickup end time.');
      return;
    }

    if (expiresAt <= new Date()) {
      setError('The expiry date must be in the future.');
      return;
    }

    if (
      form.photoUrl.trim() &&
      !/^https?:\/\/.+/i.test(form.photoUrl.trim())
    ) {
      setError('Please enter a valid photo URL beginning with http:// or https://.');
      return;
    }

    setLoading(true);

    try {
      let uploadedPhotoUrl = form.photoUrl.trim();

      // Upload the selected image before creating the listing.
      if (photoFile) {
        uploadedPhotoUrl =
          await listingService.uploadListingImage(photoFile);
      }

      const data: CreateListingData = {
        title: form.title.trim(),
        description: form.description.trim() || undefined,
        category: form.category,
        quantity,
        unit: form.unit,
        dietaryTags: form.dietaryTags,
        allergens: form.allergens,
        photoUrl: uploadedPhotoUrl || undefined,
        latitude,
        longitude,
        address: form.address.trim() || undefined,
        pickupInstructions:
          form.pickupInstructions.trim() || undefined,
        pickupStart: pickupStart.toISOString(),
        pickupEnd: pickupEnd.toISOString(),
        expiresAt: expiresAt.toISOString(),
      };

      await listingService.createListing(data);

      navigate('/listings');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  if (!organizationChecked) {
    return (
      <div className="create-listing-loading">
        <Loader2 className="spinner" size={24} />
        <p>Checking organization approval...</p>
      </div>
    );
  }

  return (
    <div className="create-listing-page">
      <PageHeader
        title="Create Food Listing"
        description="Share surplus food with people and organizations in your community."
        action={
          <Link to="/listings" className="btn btn-outline">
            <ArrowLeft size={16} />
            Back to listings
          </Link>
        }
      />

      {!organizationApproved && (
        <div className="create-listing-notice" role="status">
          <Info size={19} />

          <div>
            <strong>Organization approval required</strong>

            <p>
              You need an approved organization before publishing food
              listings. Register your organization or check its verification
              status to continue.
            </p>

            <Link to="/organization">
              Register or verify your organization
            </Link>
          </div>
        </div>
      )}

      {error && (
        <div className="create-listing-error" role="alert">
          {error}
        </div>
      )}

      <form
        className="create-listing-form"
        onSubmit={handleSubmit}
      >
        {/* FOOD INFORMATION */}
        <section className="create-form-section">
          <div className="create-section-heading">
            <div className="create-section-icon">
              <Package size={20} />
            </div>

            <div>
              <h2>Food information</h2>
              <p>Tell recipients what food you are offering.</p>
            </div>
          </div>

          <div className="create-form-grid">
            <FormField label="Food title" required>
              <input
                className="create-input"
                type="text"
                value={form.title}
                onChange={(event) =>
                  updateField('title', event.target.value)
                }
                placeholder="e.g. Fresh vegetables"
                minLength={3}
                maxLength={160}
                required
              />
            </FormField>

            <FormField label="Food category" required>
              <select
                className="create-input"
                value={form.category}
                onChange={(event) =>
                  updateField('category', event.target.value)
                }
                required
              >
                <option value="">Select category</option>

                {categories.map((category) => (
                  <option
                    key={category.value}
                    value={category.value}
                  >
                    {category.label}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField label="Quantity" required>
              <input
                className="create-input"
                type="number"
                value={form.quantity}
                onChange={(event) =>
                  updateField('quantity', event.target.value)
                }
                placeholder="e.g. 25"
                min="0.001"
                max="1000000"
                step="0.001"
                required
              />
            </FormField>

            <FormField label="Measurement unit" required>
              <select
                className="create-input"
                value={form.unit}
                onChange={(event) =>
                  updateField('unit', event.target.value)
                }
                required
              >
                <option value="">Select unit</option>

                {units.map((unit) => (
                  <option key={unit.value} value={unit.value}>
                    {unit.label}
                  </option>
                ))}
              </select>
            </FormField>

            <div className="create-field create-field-full">
              <label htmlFor="listing-description">
                Description
              </label>

              <textarea
                id="listing-description"
                className="create-input create-textarea"
                value={form.description}
                onChange={(event) =>
                  updateField('description', event.target.value)
                }
                placeholder="Describe the food, its condition and any useful details..."
                maxLength={4000}
                rows={4}
              />
            </div>
          </div>
        </section>

        {/* DIETARY INFORMATION */}
        <section className="create-form-section">
          <div className="create-section-heading">
            <div className="create-section-icon">
              <Utensils size={20} />
            </div>

            <div>
              <h2>Dietary information</h2>
              <p>
                Help recipients identify suitable food and possible allergens.
              </p>
            </div>
          </div>

          <div className="create-choice-group">
            <h3>Dietary tags</h3>

            <div className="create-checkbox-grid">
              {dietaryOptions.map((option) => (
                <label
                  className="create-checkbox"
                  key={option.value}
                >
                  <input
                    type="checkbox"
                    checked={form.dietaryTags.includes(option.value)}
                    onChange={() =>
                      toggleOption('dietaryTags', option.value)
                    }
                  />

                  <span>{option.label}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="create-choice-group">
            <h3>Contains these allergens</h3>

            <div className="create-checkbox-grid">
              {allergenOptions.map((option) => (
                <label
                  className="create-checkbox"
                  key={option.value}
                >
                  <input
                    type="checkbox"
                    checked={form.allergens.includes(option.value)}
                    onChange={() =>
                      toggleOption('allergens', option.value)
                    }
                  />

                  <span>{option.label}</span>
                </label>
              ))}
            </div>

            <p className="create-field-hint">
              Only select allergens that are actually present in the food.
            </p>
          </div>
        </section>

        {/* FOOD PHOTO */}
        <section className="create-form-section">
          <div className="create-section-heading">
            <div className="create-section-icon">
              <ImagePlus size={20} />
            </div>

            <div>
              <h2>Food photo</h2>
              <p>
                Add a photo to help recipients identify the food.
              </p>
            </div>
          </div>

          <FormField
            label="Upload a photo"
            hint="Choose an image from your device. Maximum size: 5 MB."
          >
            <input
              className="create-input"
              type="file"
              accept="image/*"
              onChange={handlePhotoChange}
            />
          </FormField>

          {photoPreview && (
            <div className="create-listing-image-preview">
              <img
                src={photoPreview}
                alt="Selected food preview"
              />

              <button
                type="button"
                className="create-listing-remove-image"
                onClick={removePhoto}
                aria-label="Remove selected photo"
              >
                <X size={18} />
              </button>
            </div>
          )}

          <FormField
            label="Or enter a photo URL"
            hint="Optional. If you upload a photo above, the uploaded photo will be used instead."
          >
            <input
              className="create-input"
              type="url"
              value={form.photoUrl}
              onChange={(event) =>
                updateField('photoUrl', event.target.value)
              }
              placeholder="https://example.com/food-image.jpg"
              maxLength={500}
            />
          </FormField>
        </section>

        {/* PICKUP LOCATION */}
        <section className="create-form-section">
          <div className="create-section-heading">
            <div className="create-section-icon">
              <MapPin size={20} />
            </div>

            <div>
              <h2>Pickup location</h2>
              <p>
                Tell recipients where they can collect the food.
              </p>
            </div>
          </div>

          <div className="create-form-grid">
            <FormField
              label="Latitude"
              required
              hint="Example: -1.286389"
            >
              <input
                className="create-input"
                type="number"
                step="any"
                min="-90"
                max="90"
                value={form.latitude}
                onChange={(event) =>
                  updateField('latitude', event.target.value)
                }
                placeholder="-1.286389"
                required
              />
            </FormField>

            <FormField
              label="Longitude"
              required
              hint="Example: 36.817223"
            >
              <input
                className="create-input"
                type="number"
                step="any"
                min="-180"
                max="180"
                value={form.longitude}
                onChange={(event) =>
                  updateField('longitude', event.target.value)
                }
                placeholder="36.817223"
                required
              />
            </FormField>

            <div className="create-field create-field-full">
              <label htmlFor="listing-address">
                Pickup address
              </label>

              <input
                id="listing-address"
                className="create-input"
                type="text"
                value={form.address}
                onChange={(event) =>
                  updateField('address', event.target.value)
                }
                placeholder="Building, street, town or area"
                maxLength={300}
              />
            </div>

            <div className="create-field create-field-full">
              <label htmlFor="listing-instructions">
                Pickup instructions
              </label>

              <textarea
                id="listing-instructions"
                className="create-input create-textarea"
                value={form.pickupInstructions}
                onChange={(event) =>
                  updateField('pickupInstructions', event.target.value)
                }
                placeholder="Explain where recipients should report or who they should contact..."
                maxLength={2000}
                rows={3}
              />
            </div>
          </div>
        </section>

        {/* PICKUP AND EXPIRY */}
        <section className="create-form-section">
          <div className="create-section-heading">
            <div className="create-section-icon">
              <CalendarDays size={20} />
            </div>

            <div>
              <h2>Pickup and expiry schedule</h2>
              <p>
                Set when the food can be collected and when the listing expires.
              </p>
            </div>
          </div>

          <div className="create-form-grid">
            <FormField label="Pickup starts" required>
              <input
                className="create-input"
                type="datetime-local"
                value={form.pickupStart}
                onChange={(event) =>
                  updateField('pickupStart', event.target.value)
                }
                required
              />
            </FormField>

            <FormField label="Pickup ends" required>
              <input
                className="create-input"
                type="datetime-local"
                value={form.pickupEnd}
                onChange={(event) =>
                  updateField('pickupEnd', event.target.value)
                }
                required
              />
            </FormField>

            <FormField
              label="Listing expiry"
              required
              hint="Must be in the future and no earlier than pickup end."
            >
              <input
                className="create-input"
                type="datetime-local"
                value={form.expiresAt}
                onChange={(event) =>
                  updateField('expiresAt', event.target.value)
                }
                required
              />
            </FormField>
          </div>
        </section>

        {/* FORM ACTIONS */}
        <div className="create-form-actions">
          <Link to="/listings" className="btn btn-outline">
            Cancel
          </Link>

          <Button
            type="submit"
            loading={loading}
            disabled={loading || !organizationApproved || !organizationChecked}
          >
            Publish food listing
          </Button>
        </div>
      </form>
    </div>
  );
}
