
export type FoodCategory =
  | 'BAKERY'
  | 'PRODUCE'
  | 'PREPARED_MEALS'
  | 'DAIRY'
  | 'MEAT_SEAFOOD'
  | 'PANTRY'
  | 'BEVERAGES'
  | 'OTHER';

export type FoodUnit =
  | 'KG'
  | 'G'
  | 'LITRES'
  | 'ML'
  | 'PORTIONS'
  | 'MEALS'
  | 'ITEMS'
  | 'BOXES';

export type ListingStatus =
  | 'AVAILABLE'
  | 'PARTIALLY_CLAIMED'
  | 'CLAIMED'
  | 'PICKED_UP'
  | 'CANCELLED'
  | 'EXPIRED';

export type DietaryTag =
  | 'HALAL'
  | 'VEGETARIAN'
  | 'VEGAN'
  | 'GLUTEN_FREE'
  | 'NUT_FREE'
  | 'DAIRY_FREE'
  | 'EGG_FREE'
  | 'SOY_FREE'
  | 'SEAFOOD_FREE'
  | 'NO_PORK'
  | 'ORGANIC';

export type Allergen =
  | 'GLUTEN'
  | 'NUTS'
  | 'DAIRY'
  | 'EGGS'
  | 'SOY'
  | 'SEAFOOD'
  | 'SESAME';

export type ListingSortBy = 'distance' | 'expiry' | 'newest';

export interface ListingDonor {
  id: string;
  name: string;
  role: string;
  organizationName: string | null;
}

export interface ListingOrganization {
  id: string;
  name: string;
  type: string;
  status: string;
}

export interface Listing {
  id: string;
  donorId: string;
  organizationId: string | null;
  title: string;
  description: string | null;
  category: FoodCategory;
  quantity: number;
  quantityLeft: number;
  unit: FoodUnit;
  dietaryTags: string[];
  allergens: string[];
  photoUrl: string | null;
  latitude: number;
  longitude: number;
  address: string | null;
  pickupInstructions: string | null;
  pickupStart: string;
  pickupEnd: string;
  expiresAt: string;
  status: ListingStatus;
  isRecurring: boolean;
  recurringCron: string | null;
  recurringUntil: string | null;
  createdAt: string;
  updatedAt: string;
  distanceMeters: number | null;
  donor: ListingDonor;
  organization: ListingOrganization | null;
}

export interface ListingPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface ListingSearchParams {
  lat: number;
  lng: number;
  radius?: number;
  category?: FoodCategory;
  dietary?: DietaryTag[];
  q?: string;
  sortBy?: ListingSortBy;
  page?: number;
  limit?: number;
}

export interface PaginatedListings {
  items: Listing[];
  meta: ListingPagination;
}

export interface CreateListingData {
  title: string;
  description?: string;
  category: FoodCategory;
  quantity: number;
  unit: FoodUnit;
  dietaryTags?: DietaryTag[];
  allergens?: Allergen[];
  photoUrl?: string;
  latitude: number;
  longitude: number;
  address?: string;
  pickupInstructions?: string;
  pickupStart: string;
  pickupEnd: string;
  expiresAt: string;
  isRecurring?: boolean;
  recurringCron?: string;
  recurringUntil?: string;
  recurringTimezone?: string;
}

export type UpdateListingData = Partial<CreateListingData>;
