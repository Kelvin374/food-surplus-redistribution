// ============================================================================
// Food Surplus Redistribution Platform - TypeScript API Models & DTOs
// Matches NestJS + PostgreSQL + PostGIS backend specification
// ============================================================================

export enum Role {
  DONOR = 'DONOR',
  RECEIVER = 'RECEIVER',
  VOLUNTEER = 'VOLUNTEER',
  ADMIN = 'ADMIN',
}

export enum FoodCategory {
  BAKERY = 'BAKERY',
  PRODUCE = 'PRODUCE',
  PREPARED_MEALS = 'PREPARED_MEALS',
  DAIRY = 'DAIRY',
  MEAT_SEAFOOD = 'MEAT_SEAFOOD',
  PANTRY = 'PANTRY',
  BEVERAGES = 'BEVERAGES',
  OTHER = 'OTHER',
}

export enum FoodUnit {
  KG = 'KG',
  G = 'G',
  L = 'L',
  ML = 'ML',
  ITEMS = 'ITEMS',
  PORTIONS = 'PORTIONS',
  BOXES = 'BOXES',
  BAGS = 'BAGS',
}

export enum ListingStatus {
  AVAILABLE = 'AVAILABLE',
  PARTIALLY_CLAIMED = 'PARTIALLY_CLAIMED',
  CLAIMED = 'CLAIMED',
  PICKED_UP = 'PICKED_UP',
  EXPIRED = 'EXPIRED',
  CANCELLED = 'CANCELLED',
}

export enum OrganizationStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
}

export enum OrganizationType {
  RESTAURANT = 'RESTAURANT',
  SUPERMARKET = 'SUPERMARKET',
  BAKERY = 'BAKERY',
  FARM = 'FARM',
  FOOD_BANK = 'FOOD_BANK',
  SHELTER = 'SHELTER',
  COMMUNITY_KITCHEN = 'COMMUNITY_KITCHEN',
  OTHER = 'OTHER',
}

export enum ClaimStatus {
  PENDING = 'PENDING',
  CONFIRMED = 'CONFIRMED',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
  EXPIRED = 'EXPIRED',
  NO_SHOW = 'NO_SHOW',
}

export enum ReportStatus {
  OPEN = 'OPEN',
  UNDER_REVIEW = 'UNDER_REVIEW',
  RESOLVED = 'RESOLVED',
  DISMISSED = 'DISMISSED',
}

export enum NotificationType {
  LISTING_CREATED = 'LISTING_CREATED',
  CLAIM_CREATED = 'CLAIM_CREATED',
  CLAIM_CONFIRMED = 'CLAIM_CONFIRMED',
  CLAIM_COMPLETED = 'CLAIM_COMPLETED',
  CLAIM_CANCELLED = 'CLAIM_CANCELLED',
  CLAIM_EXPIRED = 'CLAIM_EXPIRED',
  CLAIM_NO_SHOW = 'CLAIM_NO_SHOW',
  LISTING_EXPIRING = 'LISTING_EXPIRING',
  LISTING_EXPIRED = 'LISTING_EXPIRED',
  ORGANIZATION_APPROVED = 'ORGANIZATION_APPROVED',
  ORGANIZATION_REJECTED = 'ORGANIZATION_REJECTED',
}

// ============================================================================
// Core Entities
// ============================================================================

export interface GeoLocation {
  lat: number;
  lng: number;
  address?: string;
  distance?: number; // in km, computed by PostGIS ST_Distance
}

export interface NotificationSettings {
  emailEnabled: boolean;
  pushEnabled: boolean;
  expiringAlerts: boolean;
  claimUpdates: boolean;
  newListingsNearby: boolean;
}

export interface ImpactSummary {
  kgSaved: number;
  mealsSaved: number;
  co2Avoided: number;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  phone?: string | null;
  avatarUrl?: string | null;
  dietaryPrefs?: string[];
  radiusKm?: number;
  location?: GeoLocation | null;
  notificationSettings?: NotificationSettings;
  isSuspended: boolean;
  noShowCount: number;
  organizationId?: string | null;
  organization?: Organization | null;
  impactAsDonor?: { kgSaved: number; mealsSaved: number; co2Avoided?: number };
  impactAsReceiver?: { kgSaved: number; mealsSaved: number; co2Avoided?: number };
  createdAt?: string;
  updatedAt?: string;
}

export interface Organization {
  id: string;
  name: string;
  type: OrganizationType;
  description?: string | null;
  registrationNumber?: string | null;
  address: string;
  phone?: string | null;
  email?: string | null;
  website?: string | null;
  location?: GeoLocation | null;
  status: OrganizationStatus;
  rejectionReason?: string | null;
  reviewNote?: string | null;
  reviewedAt?: string | null;
  ownerId: string;
  owner?: { id: string; name: string; email?: string };
  createdAt: string;
  updatedAt?: string;
}

export interface Listing {
  id: string;
  title: string;
  description: string | null;
  category: FoodCategory;
  quantity: number;
  quantityLeft: number;
  unit: FoodUnit;
  photoUrl: string | null;
  status: ListingStatus;
  expiresAt: string;
  pickupWindowStart?: string | null;
  pickupWindowEnd?: string | null;
  pickupInstructions?: string | null;
  allergens?: string[];
  dietaryTags?: string[];
  isRecurring: boolean;
  recurringCron?: string | null;
  recurringUntil?: string | null;
  nextRecurringAt?: string | null;
  donor: {
    id: string;
    name: string;
    organizationName?: string;
    rating?: number;
  };
  organization?: {
    id: string;
    name: string;
    status: OrganizationStatus;
  } | null;
  location?: GeoLocation;
  createdAt?: string;
  updatedAt?: string;
}

export interface PickupCode {
  hash: string;
  last4: string;
  code?: string; // Returned to receiver/donor on confirmation in certain API flows
}

export interface Claim {
  id: string;
  status: ClaimStatus;
  quantity: number;
  note?: string | null;
  pickupCode: PickupCode;
  createdAt: string;
  updatedAt?: string;
  confirmedAt?: string | null;
  completedAt?: string | null;
  listing: {
    id: string;
    title: string;
    category: FoodCategory;
    unit?: FoodUnit;
    photoUrl?: string | null;
    expiresAt?: string;
    location?: GeoLocation;
    donor?: { id: string; name: string };
  };
  receiver?: {
    id: string;
    name: string;
    email?: string;
    phone?: string | null;
  };
  hasReview?: boolean;
}

export interface Review {
  id: string;
  claimId: string;
  listingId?: string;
  reviewerId: string;
  reviewerName?: string;
  targetUserId: string;
  targetUserName?: string;
  rating: number; // 1 - 5
  comment: string | null;
  createdAt: string;
}

export interface Report {
  id: string;
  reason: string;
  details: string;
  targetType: 'LISTING' | 'USER' | 'CLAIM' | 'ORGANIZATION';
  targetId: string;
  targetTitle?: string;
  status: ReportStatus;
  resolutionNotes?: string | null;
  reporter: {
    id: string;
    name: string;
    email?: string;
  };
  resolvedBy?: {
    id: string;
    name: string;
  } | null;
  createdAt: string;
  resolvedAt?: string | null;
}

export interface AppNotification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  isRead: boolean;
  relatedEntityId?: string | null;
  relatedEntityType?: 'LISTING' | 'CLAIM' | 'ORGANIZATION' | null;
  createdAt: string;
}

export interface ImpactTimelinePoint {
  period: string;
  kgSaved: number;
  mealsSaved: number;
  co2Avoided: number;
}

export interface ImpactCategoryBreakdown {
  category: FoodCategory;
  kgSaved: number;
  mealsSaved: number;
  count: number;
}

export interface ImpactMetricsResponse {
  totals: ImpactSummary;
  platformTotals?: ImpactSummary;
  totalPickups: number;
  activeDonors?: number;
  activeReceivers?: number;
  timeline: ImpactTimelinePoint[];
  byCategory: ImpactCategoryBreakdown[];
}

export interface AdminMetrics {
  totalUsers: number;
  usersByRole: Record<Role, number>;
  totalOrganizations: number;
  pendingOrganizations: number;
  totalListings: number;
  activeListings: number;
  totalClaims: number;
  completedClaims: number;
  openReports: number;
  impact: ImpactSummary;
}

// ============================================================================
// Request DTOs & Response Wrappers
// ============================================================================

export interface LoginDto {
  email: string;
  password: string;
}

export interface RegisterDto {
  name: string;
  email: string;
  password: string;
  role: Role;
  phone?: string;
}

export interface AuthResponse {
  accessToken: string;
  expiresIn?: number; // seconds
  user: User;
}

export interface UpdateProfileDto {
  name?: string;
  phone?: string;
  dietaryPrefs?: string[];
  radiusKm?: number;
  location?: { lat: number; lng: number; address?: string };
  notificationSettings?: Partial<NotificationSettings>;
}

export interface CreateOrganizationDto {
  name: string;
  type: OrganizationType;
  description?: string;
  registrationNumber?: string;
  address: string;
  phone?: string;
  email?: string;
  website?: string;
  lat?: number;
  lng?: number;
  documentUrl?: string;
}

export interface UpdateOrganizationDto {
  status?: OrganizationStatus;
  rejectionReason?: string;
  name?: string;
  description?: string;
}

export interface ListingsFilterParams {
  category?: FoodCategory | '';
  status?: ListingStatus | '';
  lat?: number;
  lng?: number;
  radiusKm?: number;
  search?: string;
  donorId?: string;
  page?: number;
  limit?: number;
}

export interface CreateListingDto {
  title: string;
  description?: string;
  category: FoodCategory;
  quantity: number;
  unit: FoodUnit;
  expiresAt: string;
  pickupStart: string;
  pickupEnd: string;
  pickupInstructions?: string;
  allergens?: string[];
  dietaryTags?: string[];
  latitude: number;
  longitude: number;
  address?: string;
  isRecurring: boolean;
  recurringCron?: string;
  recurringUntil?: string;
  photo?: File | null;
}

export interface UpdateListingDto extends Partial<CreateListingDto> {
  status?: ListingStatus;
}

export interface CreateClaimDto {
  listingId: string;
  quantity: number;
  note?: string;
}

export interface UpdateClaimDto {
  status: ClaimStatus;
  note?: string;
  pickupCode?: string;
}

export interface CreateReviewDto {
  claimId: string;
  rating: number;
  comment?: string;
}

export interface CreateReportDto {
  reason: string;
  details: string;
  targetType: 'LISTING' | 'USER' | 'CLAIM' | 'ORGANIZATION';
  targetId: string;
}

export interface ResolveReportDto {
  status: ReportStatus;
  resolutionNotes?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface NormalizedApiError {
  status: number;
  message: string;
  fieldErrors?: Record<string, string[]>;
  isNetworkError?: boolean;
}

// ============================================================================
// State Machine Constraints (Matches Backend Validation Rules)
// ============================================================================

export const VALID_LISTING_TRANSITIONS: Record<ListingStatus, ListingStatus[]> = {
  [ListingStatus.AVAILABLE]: [
    ListingStatus.CLAIMED,
    ListingStatus.CANCELLED,
    ListingStatus.EXPIRED,
  ],
  [ListingStatus.PARTIALLY_CLAIMED]: [
    ListingStatus.CLAIMED,
    ListingStatus.PICKED_UP,
    ListingStatus.CANCELLED,
    ListingStatus.EXPIRED,
  ],
  [ListingStatus.CLAIMED]: [
    ListingStatus.PICKED_UP,
    ListingStatus.CANCELLED,
    ListingStatus.EXPIRED,
  ],
  [ListingStatus.PICKED_UP]: [],
  [ListingStatus.EXPIRED]: [],
  [ListingStatus.CANCELLED]: [],
};

export const VALID_CLAIM_TRANSITIONS: Record<ClaimStatus, ClaimStatus[]> = {
  [ClaimStatus.PENDING]: [
    ClaimStatus.CONFIRMED,
    ClaimStatus.CANCELLED,
    ClaimStatus.EXPIRED,
  ],
  [ClaimStatus.CONFIRMED]: [
    ClaimStatus.COMPLETED,
    ClaimStatus.CANCELLED,
    ClaimStatus.NO_SHOW,
    ClaimStatus.EXPIRED,
  ],
  [ClaimStatus.COMPLETED]: [],
  [ClaimStatus.CANCELLED]: [],
  [ClaimStatus.EXPIRED]: [],
  [ClaimStatus.NO_SHOW]: [],
};
