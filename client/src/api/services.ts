import { apiClient } from '@/api/client';
import {
  AdminMetrics,
  AppNotification,
  AuthResponse,
  Claim,
  ClaimStatus,
  CreateClaimDto,
  CreateListingDto,
  CreateOrganizationDto,
  CreateReportDto,
  CreateReviewDto,
  ImpactMetricsResponse,
  Listing,
  ListingsFilterParams,
  LoginDto,
  Organization,
  OrganizationStatus,
  PaginatedResponse,
  RegisterDto,
  Report,
  ReportStatus,
  ResolveReportDto,
  Review,
  Role,
  UpdateClaimDto,
  UpdateListingDto,
  UpdateOrganizationDto,
  UpdateProfileDto,
  User,
} from '@/types/api';

// Helper to handle APIs returning either PaginatedResponse<T> or T[]
function normalizePaginated<T>(
  payload: PaginatedResponse<T> | T[],
  page = 1,
  limit = 12,
): PaginatedResponse<T> {
  if (Array.isArray(payload)) {
    return {
      data: payload,
      meta: {
        total: payload.length,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(payload.length / limit)),
      },
    };
  }
  return payload;
}

// ============================================================================
// Authentication
// ============================================================================
export const authApi = {
  login: async (dto: LoginDto): Promise<AuthResponse> => {
    const { data } = await apiClient.post<AuthResponse>('/auth/login', dto);
    return data;
  },
  register: async (dto: RegisterDto): Promise<AuthResponse> => {
    const { data } = await apiClient.post<AuthResponse>('/auth/register', dto);
    return data;
  },
};

// ============================================================================
// Users
// ============================================================================
export const usersApi = {
  getMe: async (): Promise<User> => {
    const { data } = await apiClient.get<User>('/users/me');
    return data;
  },
  updateMe: async (dto: UpdateProfileDto): Promise<User> => {
    // Normalize dietary tags to match backend DIETARY_TAGS enum values
    // Frontend accepts any strings, backend validates against HALAL/VEGETARIAN/VEGAN/GLUTEN_FREE/etc.
    const normalizeDietaryTag = (tag: string) =>
      tag.trim().toUpperCase().replace(/[\s-]/g, '_');

    const normalizedDto: Record<string, unknown> = {
      name: dto.name,
      phone: dto.phone,
      radiusKm: dto.radiusKm,
    };

    if (dto.dietaryPrefs && dto.dietaryPrefs.length > 0) {
      normalizedDto.dietaryTags = dto.dietaryPrefs.map(normalizeDietaryTag);
    }

    if (dto.location && typeof dto.location === 'object') {
      const loc = dto.location as { lat?: number; lng?: number; address?: string };
      if (loc.lat !== undefined) normalizedDto.latitude = loc.lat;
      if (loc.lng !== undefined) normalizedDto.longitude = loc.lng;
    }

    if (dto.notificationSettings && typeof dto.notificationSettings === 'object') {
      const ns = dto.notificationSettings as Record<string, boolean>;
      if (ns.emailEnabled !== undefined) normalizedDto.emailNotifs = ns.emailEnabled;
      if (ns.pushEnabled !== undefined) normalizedDto.inAppNotifs = ns.pushEnabled;
    }

    const { data } = await apiClient.patch<User>('/users/me', normalizedDto);
    return data;
  },
  getById: async (id: string): Promise<User> => {
    const { data } = await apiClient.get<User>(`/users/${id}`);
    return data;
  },
  list: async (params?: {
    page?: number;
    limit?: number;
    role?: Role | '';
  }): Promise<PaginatedResponse<User>> => {
    const { data } = await apiClient.get<PaginatedResponse<User> | User[]>('/users', {
      params,
    });
    return normalizePaginated(data, params?.page, params?.limit);
  },
};

// ============================================================================
// Organizations
// ============================================================================
export const organizationsApi = {
  list: async (status?: OrganizationStatus | ''): Promise<Organization[]> => {
    const { data } = await apiClient.get<Organization[]>('/organizations', {
      params: status ? { status } : {},
    });
    return data;
  },
  getById: async (id: string): Promise<Organization> => {
    const { data } = await apiClient.get<Organization>(`/organizations/${id}`);
    return data;
  },
  create: async (dto: CreateOrganizationDto): Promise<Organization> => {
    // Map frontend DTO fields to backend CreateOrganizationDto format
    // Backend expects: name, type, registrationNumber, description, address,
    // contactEmail, contactPhone, website, documentUrl
    // Frontend sends: name, type, description, registrationNumber, address, phone, email, website, lat, lng
    // - phone/email mapped to contactPhone/contactEmail (only if non-empty)
    // - lat/lng omitted (backend uses address field instead)
    // - website and documentUrl: include only if non-empty; placeholder for documentUrl
    const mappedDto: Record<string, unknown> = {
      name: dto.name,
      type: dto.type,
      registrationNumber: dto.registrationNumber,
      description: dto.description,
      address: dto.address,
      contactPhone: dto.phone,
    };

    // Only include contactEmail if non-empty (backend @IsEmail() rejects empty strings)
    if (dto.email && dto.email.trim()) {
      mappedDto.contactEmail = dto.email;
    }

    // Only include website if non-empty (form may have empty default)
    if (dto.website && dto.website.trim()) {
      mappedDto.website = dto.website;
    }

    // Only include documentUrl if non-empty; placeholder for upload flow later
    if (dto.documentUrl && dto.documentUrl.trim()) {
      mappedDto.documentUrl = dto.documentUrl;
    } else {
      mappedDto.documentUrl = 'https://example.com/placeholder';
    }

    const { data } = await apiClient.post<Organization>('/organizations', mappedDto);
    return data;
  },
  update: async (id: string, dto: UpdateOrganizationDto): Promise<Organization> => {
    const { data } = await apiClient.put<Organization>(`/organizations/${id}`, dto);
    return data;
  },
};

// ============================================================================
// Listings (Multipart Form Data + PostGIS Spatial Filtering + Recurring)
// ============================================================================
function buildListingFormData(dto: Partial<CreateListingDto> & UpdateListingDto): FormData {
  const form = new FormData();
  if (dto.title !== undefined) form.append('title', dto.title);
  if (dto.description !== undefined) form.append('description', dto.description);
  if (dto.category !== undefined) form.append('category', dto.category);
  if (dto.quantity !== undefined) form.append('quantity', String(dto.quantity));
  if (dto.unit !== undefined) form.append('unit', dto.unit);
  if (dto.expiresAt !== undefined) form.append('expiresAt', dto.expiresAt);
  if (dto.pickupStart !== undefined) form.append('pickupStart', dto.pickupStart);
  if (dto.pickupEnd !== undefined) form.append('pickupEnd', dto.pickupEnd);
  if (dto.pickupInstructions !== undefined) {
    form.append('pickupInstructions', dto.pickupInstructions);
  }
  if (dto.latitude !== undefined) form.append('latitude', String(dto.latitude));
  if (dto.longitude !== undefined) form.append('longitude', String(dto.longitude));
  if (dto.address !== undefined) form.append('address', dto.address);
  if (dto.status !== undefined) form.append('status', dto.status);
  if (dto.allergens !== undefined) {
    form.append('allergens', JSON.stringify(dto.allergens));
  }
  if (dto.dietaryTags !== undefined) {
    form.append('dietaryTags', JSON.stringify(dto.dietaryTags));
  }
  if (dto.isRecurring !== undefined) {
    form.append('isRecurring', String(dto.isRecurring));
  }
  if (dto.recurringCron !== undefined) {
    form.append('recurringCron', dto.recurringCron);
  }
  if (dto.recurringUntil !== undefined) {
    form.append('recurringUntil', dto.recurringUntil);
  }
  if (dto.photo instanceof File) {
    form.append('photo', dto.photo);
  }
  return form;
}

export const listingsApi = {
  list: async (params?: ListingsFilterParams): Promise<PaginatedResponse<Listing>> => {
    const cleanParams: Record<string, any> = {};
    if (params) {
      Object.entries(params).forEach(([k, v]) => {
        // Map radiusKm to radius (backend expects 'radius', not 'radiusKm')
        // And omit status (backend SearchListingsDto doesn't have a status field)
        if (k === 'radiusKm' && v !== undefined && v !== null && v !== '') {
          cleanParams.radius = v;
        } else if (k !== 'status' && v !== undefined && v !== null && v !== '') {
          cleanParams[k] = v;
        }
      });
    }
    const { data } = await apiClient.get<PaginatedResponse<Listing> | Listing[]>(
      '/listings',
      { params: cleanParams },
    );
    return normalizePaginated(data, params?.page, params?.limit);
  },
  getById: async (id: string): Promise<Listing> => {
    const { data } = await apiClient.get<Listing>(`/listings/${id}`);
    return data;
  },
  create: async (dto: CreateListingDto): Promise<Listing> => {
    const formData = buildListingFormData(dto);
    const { data } = await apiClient.post<Listing>('/listings', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  },
  update: async (id: string, dto: UpdateListingDto): Promise<Listing> => {
    // If photo is included, send multipart/form-data; otherwise JSON is clean
    if (dto.photo instanceof File) {
      const formData = buildListingFormData(dto);
      const { data } = await apiClient.put<Listing>(`/listings/${id}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return data;
    }
    const { data } = await apiClient.put<Listing>(`/listings/${id}`, dto);
    return data;
  },
};

// ============================================================================
// Claims
// ============================================================================
export const claimsApi = {
  list: async (status?: ClaimStatus | ''): Promise<Claim[]> => {
    const { data } = await apiClient.get<PaginatedResponse<Claim> | Claim[]>('/claims', {
      params: status ? { status } : {},
    });
    const normalized = normalizePaginated(data);
    return normalized.data ?? [];
  },
  create: async (dto: CreateClaimDto): Promise<Claim> => {
    const { data } = await apiClient.post<Claim>('/claims', dto);
    return data;
  },
  update: async (id: string, dto: UpdateClaimDto): Promise<Claim> => {
    const { data } = await apiClient.put<Claim>(`/claims/${id}`, dto);
    return data;
  },
};

// ============================================================================
// Reviews
// ============================================================================
export const reviewsApi = {
  list: async (params?: { listingId?: string; targetUserId?: string }): Promise<Review[]> => {
    const { data } = await apiClient.get<Review[]>('/reviews', { params });
    return data;
  },
  create: async (dto: CreateReviewDto): Promise<Review> => {
    const { data } = await apiClient.post<Review>('/reviews', dto);
    return data;
  },
};

// ============================================================================
// Reports
// ============================================================================
export const reportsApi = {
  list: async (status?: ReportStatus | ''): Promise<Report[]> => {
    const { data } = await apiClient.get<Report[]>('/reports', {
      params: status ? { status } : {},
    });
    return data;
  },
  create: async (dto: CreateReportDto): Promise<Report> => {
    const { data } = await apiClient.post<Report>('/reports', dto);
    return data;
  },
  resolve: async (id: string, dto: ResolveReportDto): Promise<Report> => {
    const { data } = await apiClient.put<Report>(`/reports/${id}`, dto);
    return data;
  },
};

// ============================================================================
// Notifications
// ============================================================================
export const notificationsApi = {
  list: async (): Promise<AppNotification[]> => {
    const { data } = await apiClient.get<PaginatedResponse<AppNotification> | AppNotification[]>('/notifications');
    const normalized = normalizePaginated(data);
    return normalized.data ?? [];
  },
  markAsRead: async (id: string): Promise<AppNotification> => {
    const { data } = await apiClient.put<AppNotification>(`/notifications/${id}/read`);
    return data;
  },
  markAllAsRead: async (): Promise<void> => {
    await apiClient.put('/notifications/read-all');
  },
};

// ============================================================================
// Impact Metrics
// ============================================================================
export const impactApi = {
  getPlatformMetrics: async (): Promise<ImpactMetricsResponse> => {
    const { data } = await apiClient.get<ImpactMetricsResponse>('/impact/metrics');
    return data;
  },
  getMyDonorImpact: async (): Promise<ImpactMetricsResponse> => {
    const { data } = await apiClient.get<ImpactMetricsResponse>('/impact/my-donor');
    return data;
  },
  getMyReceiverImpact: async (): Promise<ImpactMetricsResponse> => {
    const { data } = await apiClient.get<ImpactMetricsResponse>('/impact/my-receiver');
    return data;
  },
};

// ============================================================================
// Admin Endpoints
// ============================================================================
export const adminApi = {
  getMetrics: async (): Promise<AdminMetrics> => {
    const { data } = await apiClient.get<AdminMetrics>('/admin/metrics');
    return data;
  },
  getUsers: async (params?: {
    page?: number;
    limit?: number;
    role?: Role | '';
  }): Promise<PaginatedResponse<User>> => {
    const { data } = await apiClient.get<PaginatedResponse<User> | User[]>('/admin/users', {
      params,
    });
    return normalizePaginated(data, params?.page, params?.limit);
  },
  getOrganizations: async (status?: OrganizationStatus | '', params?: { page?: number; limit?: number }): Promise<PaginatedResponse<Organization>> => {
    const { data } = await apiClient.get<PaginatedResponse<Organization> | Organization[]>('/admin/organizations', {
      params: status ? { status } : {},
      ...params,
    });
    return normalizePaginated(data, params?.page, params?.limit);
  },
  getReports: async (status?: ReportStatus | '', params?: { page?: number; limit?: number }): Promise<PaginatedResponse<Report>> => {
    const { data } = await apiClient.get<PaginatedResponse<Report> | Report[]>('/admin/reports', {
      params: status ? { status } : {},
      ...params,
    });
    return normalizePaginated(data, params?.page, params?.limit);
  },
  reviewOrganization: async (id: string, approved: boolean, note?: string) => {
    const { data } = await apiClient.patch<Organization>(`/organizations/${id}/review`, { approved, note });
    return data;
  },
};
