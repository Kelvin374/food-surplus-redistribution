import type { AxiosAdapter, AxiosResponse, InternalAxiosRequestConfig } from 'axios';
import {
  DEMO_CLAIMS,
  DEMO_LISTINGS,
  DEMO_NOTIFICATIONS,
  DEMO_ORGANIZATIONS,
  DEMO_REPORTS,
  DEMO_REVIEWS,
  DEMO_USERS,
} from '@/api/demoData';
import {
  AdminMetrics,
  AppNotification,
  Claim,
  ClaimStatus,
  FoodCategory,
  ImpactMetricsResponse,
  Listing,
  ListingStatus,
  NotificationType,
  Organization,
  OrganizationStatus,
  Report,
  ReportStatus,
  Review,
  Role,
  User,
  VALID_CLAIM_TRANSITIONS,
  VALID_LISTING_TRANSITIONS,
} from '@/types/api';
import { getNextCronDate, haversineKm } from '@/utils/format';

// Stateful in-memory store for Interactive Demo Mode
interface DemoState {
  users: User[];
  organizations: Organization[];
  listings: Listing[];
  claims: Claim[];
  reviews: Review[];
  reports: Report[];
  notifications: AppNotification[];
  currentUserId: string;
}

const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v));

let state: DemoState = {
  users: clone(DEMO_USERS),
  organizations: clone(DEMO_ORGANIZATIONS),
  listings: clone(DEMO_LISTINGS),
  claims: clone(DEMO_CLAIMS),
  reviews: clone(DEMO_REVIEWS),
  reports: clone(DEMO_REPORTS),
  notifications: clone(DEMO_NOTIFICATIONS),
  currentUserId: 'usr-receiver-1',
};

export function resetDemoState() {
  state = {
    users: clone(DEMO_USERS),
    organizations: clone(DEMO_ORGANIZATIONS),
    listings: clone(DEMO_LISTINGS),
    claims: clone(DEMO_CLAIMS),
    reviews: clone(DEMO_REVIEWS),
    reports: clone(DEMO_REPORTS),
    notifications: clone(DEMO_NOTIFICATIONS),
    currentUserId: 'usr-receiver-1',
  };
}

function makeFakeJwt(userId: string, role: Role): string {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const exp = Math.floor(Date.now() / 1000) + 60 * 60 * 12; // 12h
  const payload = btoa(JSON.stringify({ sub: userId, role, exp }));
  return `${header}.${payload}.demo-signature`;
}

function getAuthUser(config: InternalAxiosRequestConfig): User | null {
  const authHeader =
    (config.headers?.Authorization as string) ||
    (config.headers?.authorization as string);
  if (authHeader?.startsWith('Bearer ')) {
    const token = authHeader.slice(7);
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      const found = state.users.find((u) => u.id === payload.sub);
      if (found) return found;
    } catch {
      // ignore
    }
  }
  return state.users.find((u) => u.id === state.currentUserId) || null;
}

function buildResponse<T>(
  config: InternalAxiosRequestConfig,
  status: number,
  data: T,
): AxiosResponse<T> {
  return {
    data,
    status,
    statusText: status >= 200 && status < 300 ? 'OK' : 'Error',
    headers: {},
    config,
  };
}

function errorResponse(
  config: InternalAxiosRequestConfig,
  status: number,
  message: string,
  fieldErrors?: Record<string, string[]>,
): Promise<never> {
  return Promise.reject({
    isAxiosError: true,
    response: buildResponse(config, status, {
      statusCode: status,
      message,
      errors: fieldErrors,
    }),
  });
}

function parseBody(data: unknown): Record<string, any> {
  if (!data) return {};
  if (typeof data === 'string') {
    try {
      return JSON.parse(data);
    } catch {
      return {};
    }
  }
  if (data instanceof FormData) {
    const obj: Record<string, any> = {};
    data.forEach((value, key) => {
      if (key === 'allergens' || key === 'dietaryTags') {
        try {
          obj[key] = JSON.parse(String(value));
        } catch {
          obj[key] = obj[key] ? [...obj[key], value] : [value];
        }
      } else if (value instanceof File) {
        obj[key] = value;
      } else {
        obj[key] = value;
      }
    });
    return obj;
  }
  return data as Record<string, any>;
}

function pushNotification(
  type: NotificationType,
  title: string,
  message: string,
  relatedEntityId?: string,
  relatedEntityType?: 'LISTING' | 'CLAIM' | 'ORGANIZATION',
) {
  state.notifications.unshift({
    id: `notif-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    type,
    title,
    message,
    isRead: false,
    relatedEntityId,
    relatedEntityType,
    createdAt: new Date().toISOString(),
  });
}

export const demoAxiosAdapter: AxiosAdapter = async (config) => {
  // Subtle latency for realistic loading UI
  await new Promise((r) => setTimeout(r, 180));

  const method = (config.method || 'get').toUpperCase();
  const baseUrl = config.baseURL || '';
  let path = config.url || '/';
  if (baseUrl && path.startsWith(baseUrl)) {
    path = path.slice(baseUrl.length);
  }
  const [cleanPath, queryString] = path.split('?');
  const params = new URLSearchParams(queryString || '');
  if (config.params) {
    Object.entries(config.params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') {
        params.set(k, String(v));
      }
    });
  }

  const body = parseBody(config.data);
  const currentUser = getAuthUser(config);

  // ---------------- AUTH ----------------
  if (method === 'POST' && cleanPath === '/auth/login') {
    const email = String(body.email || '').toLowerCase();
    const user = state.users.find((u) => u.email.toLowerCase() === email);
    if (!user) {
      return errorResponse(config, 401, 'Invalid email or password');
    }
    state.currentUserId = user.id;
    const org = state.organizations.find((o) => o.ownerId === user.id) || null;
    return buildResponse(config, 200, {
      accessToken: makeFakeJwt(user.id, user.role),
      expiresIn: 43200,
      user: { ...user, organization: org },
    });
  }

  if (method === 'POST' && cleanPath === '/auth/register') {
    const email = String(body.email || '').toLowerCase();
    if (state.users.some((u) => u.email.toLowerCase() === email)) {
      return errorResponse(config, 422, 'Validation failed', {
        email: ['An account with this email already exists'],
      });
    }
    const newUser: User = {
      id: `usr-${Date.now()}`,
      name: body.name || 'New Member',
      email,
      role: body.role || Role.RECEIVER,
      phone: body.phone || null,
      dietaryPrefs: [],
      radiusKm: 5,
      location: { lat: -1.2921, lng: 36.8219, address: 'Nairobi, Kenya' },
      notificationSettings: {
        emailEnabled: true,
        pushEnabled: true,
        expiringAlerts: true,
        claimUpdates: true,
        newListingsNearby: true,
      },
      isSuspended: false,
      noShowCount: 0,
      impactAsDonor: { kgSaved: 0, mealsSaved: 0, co2Avoided: 0 },
      impactAsReceiver: { kgSaved: 0, mealsSaved: 0, co2Avoided: 0 },
      createdAt: new Date().toISOString(),
    };
    state.users.push(newUser);
    state.currentUserId = newUser.id;
    return buildResponse(config, 201, {
      accessToken: makeFakeJwt(newUser.id, newUser.role),
      expiresIn: 43200,
      user: newUser,
    });
  }

  // ---------------- USERS ----------------
  if (method === 'GET' && cleanPath === '/users/me') {
    if (!currentUser) return errorResponse(config, 401, 'Unauthorized');
    const org =
      state.organizations.find((o) => o.ownerId === currentUser.id) || null;
    return buildResponse(config, 200, { ...currentUser, organization: org });
  }

  if (method === 'PUT' && cleanPath === '/users/me') {
    if (!currentUser) return errorResponse(config, 401, 'Unauthorized');
    Object.assign(currentUser, {
      name: body.name ?? currentUser.name,
      phone: body.phone ?? currentUser.phone,
      dietaryPrefs: body.dietaryPrefs ?? currentUser.dietaryPrefs,
      radiusKm: body.radiusKm ?? currentUser.radiusKm,
      location: body.location ?? currentUser.location,
      notificationSettings: body.notificationSettings
        ? { ...currentUser.notificationSettings, ...body.notificationSettings }
        : currentUser.notificationSettings,
      updatedAt: new Date().toISOString(),
    });
    return buildResponse(config, 200, clone(currentUser));
  }

  if (
    method === 'GET' &&
    (cleanPath === '/users' || cleanPath === '/admin/users')
  ) {
    if (!currentUser || currentUser.role !== Role.ADMIN) {
      return errorResponse(config, 403, 'Admin privileges required');
    }
    const roleFilter = params.get('role');
    const page = Number(params.get('page') || 1);
    const limit = Number(params.get('limit') || 10);
    let list = [...state.users];
    if (roleFilter) list = list.filter((u) => u.role === roleFilter);
    const total = list.length;
    const paged = list.slice((page - 1) * limit, page * limit);
    return buildResponse(config, 200, {
      data: paged,
      meta: { total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)) },
    });
  }

  if (method === 'GET' && cleanPath.startsWith('/users/')) {
    const id = cleanPath.split('/')[2];
    const u = state.users.find((x) => x.id === id);
    if (!u) return errorResponse(config, 404, 'User not found');
    return buildResponse(config, 200, u);
  }

  // ---------------- ORGANIZATIONS ----------------
  if (
    method === 'GET' &&
    (cleanPath === '/organizations' || cleanPath === '/admin/organizations')
  ) {
    const status = params.get('status');
    let list = [...state.organizations];
    if (status) list = list.filter((o) => o.status === status);
    return buildResponse(config, 200, list);
  }

  if (method === 'GET' && cleanPath.startsWith('/organizations/')) {
    const id = cleanPath.split('/')[2];
    const org = state.organizations.find((o) => o.id === id);
    if (!org) return errorResponse(config, 404, 'Organization not found');
    return buildResponse(config, 200, org);
  }

  if (method === 'POST' && cleanPath === '/organizations') {
    if (!currentUser) return errorResponse(config, 401, 'Unauthorized');
    const newOrg: Organization = {
      id: `org-${Date.now()}`,
      name: body.name,
      type: body.type,
      description: body.description || null,
      registrationNumber: body.registrationNumber || null,
      address: body.address,
      phone: body.phone || null,
      email: body.email || null,
      website: body.website || null,
      location:
        body.lat && body.lng
          ? { lat: Number(body.lat), lng: Number(body.lng), address: body.address }
          : { lat: -1.2921, lng: 36.8219, address: body.address },
      status: OrganizationStatus.PENDING,
      ownerId: currentUser.id,
      owner: { id: currentUser.id, name: currentUser.name, email: currentUser.email },
      createdAt: new Date().toISOString(),
    };
    state.organizations.unshift(newOrg);
    currentUser.organizationId = newOrg.id;
    currentUser.organization = newOrg;
    return buildResponse(config, 201, newOrg);
  }

  if (method === 'PUT' && cleanPath.startsWith('/organizations/')) {
    if (!currentUser || currentUser.role !== Role.ADMIN) {
      return errorResponse(config, 403, 'Only admins can review organizations');
    }
    const id = cleanPath.split('/')[2];
    const org = state.organizations.find((o) => o.id === id);
    if (!org) return errorResponse(config, 404, 'Organization not found');
    org.status = body.status || org.status;
    org.rejectionReason = body.rejectionReason || null;
    org.updatedAt = new Date().toISOString();

    if (org.status === OrganizationStatus.APPROVED) {
      pushNotification(
        NotificationType.ORGANIZATION_APPROVED,
        'Organization Approved',
        `${org.name} is now verified and can publish surplus listings.`,
        org.id,
        'ORGANIZATION',
      );
    } else if (org.status === OrganizationStatus.REJECTED) {
      pushNotification(
        NotificationType.ORGANIZATION_REJECTED,
        'Organization Needs Attention',
        `${org.name} was rejected: ${org.rejectionReason || 'Please review details.'}`,
        org.id,
        'ORGANIZATION',
      );
    }
    return buildResponse(config, 200, org);
  }

  if (
    method === 'PATCH' &&
    cleanPath.startsWith('/organizations/') &&
    cleanPath.endsWith('/review')
  ) {
    if (!currentUser || currentUser.role !== Role.ADMIN) {
      return errorResponse(config, 403, 'Only admins can review organizations');
    }
    const id = cleanPath.split('/')[2];
    const org = state.organizations.find((o) => o.id === id);
    if (!org) return errorResponse(config, 404, 'Organization not found');

    const approved = body.approved;
    const note = body.note ?? '';

    if (!approved && !note.trim()) {
      return errorResponse(
        config,
        422,
        'A rejection note is required so the applicant can correct the issue',
      );
    }

    const status = approved
      ? OrganizationStatus.APPROVED
      : OrganizationStatus.REJECTED;
    org.status = status;
    org.reviewNote = note || null;
    org.reviewedAt = new Date().toISOString();
    org.updatedAt = new Date().toISOString();

    if (status === OrganizationStatus.APPROVED) {
      pushNotification(
        NotificationType.ORGANIZATION_APPROVED,
        'Organization Approved',
        `${org.name} is now verified and can publish surplus listings.`,
        org.id,
        'ORGANIZATION',
      );
    } else if (status === OrganizationStatus.REJECTED) {
      pushNotification(
        NotificationType.ORGANIZATION_REJECTED,
        'Organization Needs Attention',
        `${org.name} was rejected: ${note || 'Please review details.'}`,
        org.id,
        'ORGANIZATION',
      );
    }

    return buildResponse(config, 200, org);
  }

  // ---------------- LISTINGS ----------------
  if (method === 'GET' && cleanPath === '/listings') {
    const category = params.get('category');
    const status = params.get('status');
    const search = (params.get('search') || '').toLowerCase();
    const donorId = params.get('donorId');
    const lat = params.get('lat') ? Number(params.get('lat')) : null;
    const lng = params.get('lng') ? Number(params.get('lng')) : null;
    const radiusKm = params.get('radiusKm') ? Number(params.get('radiusKm')) : null;
    const page = Number(params.get('page') || 1);
    const limit = Number(params.get('limit') || 12);

    let results = state.listings.map((item) => {
      if (lat !== null && lng !== null && item.location) {
        const dist = haversineKm(lat, lng, item.location.lat, item.location.lng);
        return { ...item, location: { ...item.location, distance: dist } };
      }
      if (item.location) {
        const dist = haversineKm(-1.2921, 36.8219, item.location.lat, item.location.lng);
        return { ...item, location: { ...item.location, distance: dist } };
      }
      return item;
    });

    if (category) results = results.filter((l) => l.category === category);
    if (status) results = results.filter((l) => l.status === status);
    if (donorId) results = results.filter((l) => l.donor.id === donorId);
    if (search) {
      results = results.filter(
        (l) =>
          l.title.toLowerCase().includes(search) ||
          (l.description || '').toLowerCase().includes(search) ||
          l.donor.name.toLowerCase().includes(search) ||
          (l.donor.organizationName || '').toLowerCase().includes(search),
      );
    }
    if (lat !== null && lng !== null && radiusKm !== null) {
      results = results.filter(
        (l) => l.location?.distance !== undefined && l.location.distance <= radiusKm,
      );
    }

    const total = results.length;
    const paged = results.slice((page - 1) * limit, page * limit);
    return buildResponse(config, 200, {
      data: paged,
      meta: { total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)) },
    });
  }

  if (method === 'GET' && cleanPath.startsWith('/listings/')) {
    const id = cleanPath.split('/')[2];
    const listing = state.listings.find((l) => l.id === id);
    if (!listing) return errorResponse(config, 404, 'Listing not found');
    const dist = listing.location
      ? haversineKm(-1.2921, 36.8219, listing.location.lat, listing.location.lng)
      : undefined;
    return buildResponse(config, 200, {
      ...listing,
      location: listing.location ? { ...listing.location, distance: dist } : undefined,
    });
  }

  if (method === 'POST' && cleanPath === '/listings') {
    if (!currentUser || (currentUser.role !== Role.DONOR && currentUser.role !== Role.ADMIN)) {
      return errorResponse(config, 403, 'Only donors can create food listings');
    }
    const isRecurring = body.isRecurring === true || body.isRecurring === 'true';
    const nextDate = isRecurring
      ? getNextCronDate(body.recurringCron, body.recurringUntil)
      : null;
    const org = state.organizations.find((o) => o.ownerId === currentUser.id);
    let photoUrl: string | null = null;
    if (body.photo instanceof File) {
      photoUrl = URL.createObjectURL(body.photo);
    } else if (typeof body.photoUrl === 'string') {
      photoUrl = body.photoUrl;
    }

    const qty = Number(body.quantity || 1);
    const created: Listing = {
      id: `lst-${Date.now()}`,
      title: body.title,
      description: body.description || null,
      category: body.category,
      quantity: qty,
      quantityLeft: qty,
      unit: body.unit,
      photoUrl,
      status: ListingStatus.AVAILABLE,
      expiresAt: body.expiresAt,
      pickupInstructions: body.pickupInstructions || null,
      allergens: Array.isArray(body.allergens) ? body.allergens : [],
      dietaryTags: Array.isArray(body.dietaryTags) ? body.dietaryTags : [],
      isRecurring,
      recurringCron: isRecurring ? body.recurringCron : null,
      recurringUntil: isRecurring && body.recurringUntil ? body.recurringUntil : null,
      nextRecurringAt: nextDate ? nextDate.toISOString() : null,
      donor: {
        id: currentUser.id,
        name: currentUser.name,
        organizationName: org?.name,
        rating: 4.9,
      },
      organization: org ? { id: org.id, name: org.name, status: org.status } : null,
      location: {
        lat: Number(body.lat || -1.2921),
        lng: Number(body.lng || 36.8219),
        address: body.address || org?.address || 'Nairobi',
      },
      createdAt: new Date().toISOString(),
    };
    state.listings.unshift(created);
    pushNotification(
      NotificationType.LISTING_CREATED,
      'New Surplus Food Listed',
      `${created.title} (${created.quantity} ${created.unit}) posted by ${created.donor.name}.`,
      created.id,
      'LISTING',
    );
    return buildResponse(config, 201, created);
  }

  if (method === 'PUT' && cleanPath.startsWith('/listings/')) {
    if (!currentUser) return errorResponse(config, 401, 'Unauthorized');
    const id = cleanPath.split('/')[2];
    const listing = state.listings.find((l) => l.id === id);
    if (!listing) return errorResponse(config, 404, 'Listing not found');
    if (listing.donor.id !== currentUser.id && currentUser.role !== Role.ADMIN) {
      return errorResponse(config, 403, 'You can only edit your own listings');
    }

    if (body.status && body.status !== listing.status) {
      const allowed = VALID_LISTING_TRANSITIONS[listing.status] || [];
      if (!allowed.includes(body.status)) {
        return errorResponse(
          config,
          422,
          `Invalid status transition from ${listing.status} to ${body.status}`,
        );
      }
      listing.status = body.status;
    }

    if (body.title) listing.title = body.title;
    if (body.description !== undefined) listing.description = body.description;
    if (body.category) listing.category = body.category;
    if (body.quantity !== undefined) {
      const newQty = Number(body.quantity);
      const diff = newQty - listing.quantity;
      listing.quantity = newQty;
      listing.quantityLeft = Math.max(0, listing.quantityLeft + diff);
    }
    if (body.unit) listing.unit = body.unit;
    if (body.expiresAt) listing.expiresAt = body.expiresAt;
    if (body.pickupInstructions !== undefined) {
      listing.pickupInstructions = body.pickupInstructions;
    }
    if (body.photo instanceof File) {
      listing.photoUrl = URL.createObjectURL(body.photo);
    }
    if (body.isRecurring !== undefined) {
      const isRec = body.isRecurring === true || body.isRecurring === 'true';
      listing.isRecurring = isRec;
      listing.recurringCron = isRec ? body.recurringCron : null;
      listing.recurringUntil = isRec ? body.recurringUntil : null;
      const next = isRec ? getNextCronDate(body.recurringCron, body.recurringUntil) : null;
      listing.nextRecurringAt = next ? next.toISOString() : null;
    }
    if (body.lat && body.lng) {
      listing.location = {
        lat: Number(body.lat),
        lng: Number(body.lng),
        address: body.address || listing.location?.address,
      };
    }
    listing.updatedAt = new Date().toISOString();
    return buildResponse(config, 200, listing);
  }

  // ---------------- CLAIMS ----------------
  if (method === 'GET' && cleanPath === '/claims') {
    if (!currentUser) return errorResponse(config, 401, 'Unauthorized');
    const status = params.get('status');
    let list = [...state.claims];
    if (currentUser.role === Role.RECEIVER) {
      list = list.filter((c) => c.receiver?.id === currentUser.id);
    } else if (currentUser.role === Role.DONOR) {
      list = list.filter((c) => c.listing.donor?.id === currentUser.id);
    }
    if (status) list = list.filter((c) => c.status === status);
    return buildResponse(config, 200, list);
  }

  if (method === 'POST' && cleanPath === '/claims') {
    if (!currentUser || (currentUser.role !== Role.RECEIVER && currentUser.role !== Role.VOLUNTEER)) {
      return errorResponse(config, 403, 'Only receivers or volunteers can claim listings');
    }
    const listing = state.listings.find((l) => l.id === body.listingId);
    if (!listing) return errorResponse(config, 404, 'Listing not found');
    if (
      listing.status !== ListingStatus.AVAILABLE &&
      listing.status !== ListingStatus.PARTIALLY_CLAIMED
    ) {
      return errorResponse(config, 422, 'This listing is no longer available for claims');
    }
    const qty = Number(body.quantity || 0);
    if (qty <= 0 || qty > listing.quantityLeft) {
      return errorResponse(config, 422, 'Validation failed', {
        quantity: [`Quantity must be between 1 and ${listing.quantityLeft}`],
      });
    }

    const code4 = String(Math.floor(1000 + Math.random() * 9000));
    const newClaim: Claim = {
      id: `clm-${Date.now()}`,
      status: ClaimStatus.PENDING,
      quantity: qty,
      note: body.note || null,
      pickupCode: {
        hash: `sha256:${Math.random().toString(36).slice(2, 12)}`,
        last4: code4,
        code: `HB-${code4}`,
      },
      createdAt: new Date().toISOString(),
      listing: {
        id: listing.id,
        title: listing.title,
        category: listing.category,
        unit: listing.unit,
        photoUrl: listing.photoUrl,
        expiresAt: listing.expiresAt,
        location: listing.location,
        donor: { id: listing.donor.id, name: listing.donor.name },
      },
      receiver: {
        id: currentUser.id,
        name: currentUser.name,
        email: currentUser.email,
        phone: currentUser.phone,
      },
      hasReview: false,
    };

    listing.quantityLeft = Math.max(0, listing.quantityLeft - qty);
    listing.status =
      listing.quantityLeft === 0
        ? ListingStatus.CLAIMED
        : ListingStatus.PARTIALLY_CLAIMED;

    state.claims.unshift(newClaim);
    pushNotification(
      NotificationType.CLAIM_CREATED,
      'New Claim Submitted',
      `${currentUser.name} requested ${qty} ${listing.unit} of ${listing.title}.`,
      newClaim.id,
      'CLAIM',
    );
    return buildResponse(config, 201, newClaim);
  }

  if (method === 'PUT' && cleanPath.startsWith('/claims/')) {
    if (!currentUser) return errorResponse(config, 401, 'Unauthorized');
    const id = cleanPath.split('/')[2];
    const claim = state.claims.find((c) => c.id === id);
    if (!claim) return errorResponse(config, 404, 'Claim not found');

    const nextStatus: ClaimStatus = body.status;
    const allowed = VALID_CLAIM_TRANSITIONS[claim.status] || [];
    if (!allowed.includes(nextStatus)) {
      return errorResponse(
        config,
        422,
        `Cannot transition claim from ${claim.status} to ${nextStatus}`,
      );
    }

    if (
      nextStatus !== ClaimStatus.CANCELLED &&
      currentUser.role !== Role.DONOR &&
      currentUser.role !== Role.ADMIN
    ) {
      return errorResponse(config, 403, 'Only donors or admins can update claim status');
    }

    claim.status = nextStatus;
    claim.updatedAt = new Date().toISOString();

    const listing = state.listings.find((l) => l.id === claim.listing.id);
    if (nextStatus === ClaimStatus.CONFIRMED) {
      claim.confirmedAt = new Date().toISOString();
      pushNotification(
        NotificationType.CLAIM_CONFIRMED,
        'Claim Confirmed!',
        `Your claim for ${claim.listing.title} is confirmed. Pickup code: ${claim.pickupCode.code}`,
        claim.id,
        'CLAIM',
      );
    } else if (nextStatus === ClaimStatus.COMPLETED) {
      claim.completedAt = new Date().toISOString();
      if (listing && listing.quantityLeft === 0) {
        listing.status = ListingStatus.PICKED_UP;
      }
      pushNotification(
        NotificationType.CLAIM_COMPLETED,
        'Pickup Completed',
        `Surplus transfer for ${claim.listing.title} is complete. Thank you for reducing waste!`,
        claim.id,
        'CLAIM',
      );
    } else if (nextStatus === ClaimStatus.CANCELLED) {
      if (listing) {
        listing.quantityLeft = Math.min(listing.quantity, listing.quantityLeft + claim.quantity);
        listing.status =
          listing.quantityLeft === listing.quantity
            ? ListingStatus.AVAILABLE
            : ListingStatus.PARTIALLY_CLAIMED;
      }
      pushNotification(
        NotificationType.CLAIM_CANCELLED,
        'Claim Cancelled',
        `Claim for ${claim.listing.title} was cancelled and quantity returned to pool.`,
        claim.id,
        'CLAIM',
      );
    } else if (nextStatus === ClaimStatus.NO_SHOW) {
      const rec = state.users.find((u) => u.id === claim.receiver?.id);
      if (rec) rec.noShowCount += 1;
      pushNotification(
        NotificationType.CLAIM_NO_SHOW,
        'Pickup Marked No-Show',
        `Claim for ${claim.listing.title} was marked as no-show.`,
        claim.id,
        'CLAIM',
      );
    }

    return buildResponse(config, 200, claim);
  }

  // ---------------- REVIEWS ----------------
  if (method === 'GET' && cleanPath === '/reviews') {
    const listingId = params.get('listingId');
    const targetUserId = params.get('targetUserId');
    let list = [...state.reviews];
    if (listingId) list = list.filter((r) => r.listingId === listingId);
    if (targetUserId) list = list.filter((r) => r.targetUserId === targetUserId);
    return buildResponse(config, 200, list);
  }

  if (method === 'POST' && cleanPath === '/reviews') {
    if (!currentUser) return errorResponse(config, 401, 'Unauthorized');
    const claim = state.claims.find((c) => c.id === body.claimId);
    if (!claim) return errorResponse(config, 404, 'Claim not found');
    if (claim.status !== ClaimStatus.COMPLETED) {
      return errorResponse(config, 422, 'Reviews can only be submitted for completed claims');
    }
    const review: Review = {
      id: `rev-${Date.now()}`,
      claimId: claim.id,
      listingId: claim.listing.id,
      reviewerId: currentUser.id,
      reviewerName: currentUser.name,
      targetUserId: claim.listing.donor?.id || 'usr-donor-1',
      targetUserName: claim.listing.donor?.name || 'Donor',
      rating: Number(body.rating),
      comment: body.comment || null,
      createdAt: new Date().toISOString(),
    };
    claim.hasReview = true;
    state.reviews.unshift(review);
    return buildResponse(config, 201, review);
  }

  // ---------------- REPORTS ----------------
  if (
    method === 'GET' &&
    (cleanPath === '/reports' || cleanPath === '/admin/reports')
  ) {
    if (!currentUser || currentUser.role !== Role.ADMIN) {
      return errorResponse(config, 403, 'Admin access required to view reports');
    }
    const status = params.get('status');
    let list = [...state.reports];
    if (status) list = list.filter((r) => r.status === status);
    return buildResponse(config, 200, list);
  }

  if (method === 'POST' && cleanPath === '/reports') {
    if (!currentUser) return errorResponse(config, 401, 'Unauthorized');
    const rep: Report = {
      id: `rep-${Date.now()}`,
      reason: body.reason,
      details: body.details,
      targetType: body.targetType || 'LISTING',
      targetId: body.targetId,
      status: ReportStatus.OPEN,
      reporter: { id: currentUser.id, name: currentUser.name, email: currentUser.email },
      createdAt: new Date().toISOString(),
    };
    state.reports.unshift(rep);
    return buildResponse(config, 201, rep);
  }

  if (method === 'PUT' && cleanPath.startsWith('/reports/')) {
    if (!currentUser || currentUser.role !== Role.ADMIN) {
      return errorResponse(config, 403, 'Only admins can resolve reports');
    }
    const id = cleanPath.split('/')[2];
    const rep = state.reports.find((r) => r.id === id);
    if (!rep) return errorResponse(config, 404, 'Report not found');
    rep.status = body.status || ReportStatus.RESOLVED;
    rep.resolutionNotes = body.resolutionNotes || null;
    rep.resolvedBy = { id: currentUser.id, name: currentUser.name };
    rep.resolvedAt = new Date().toISOString();
    return buildResponse(config, 200, rep);
  }

  // ---------------- NOTIFICATIONS ----------------
  if (method === 'GET' && cleanPath === '/notifications') {
    if (!currentUser) return errorResponse(config, 401, 'Unauthorized');
    return buildResponse(config, 200, state.notifications);
  }

  if (
    (method === 'PUT' || method === 'PATCH') &&
    cleanPath === '/notifications/read-all'
  ) {
    state.notifications.forEach((n) => {
      n.isRead = true;
    });
    return buildResponse(config, 200, { updated: true });
  }

  if (
    (method === 'PUT' || method === 'PATCH') &&
    cleanPath.startsWith('/notifications/')
  ) {
    const id = cleanPath.split('/')[2];
    const notif = state.notifications.find((n) => n.id === id);
    if (notif) notif.isRead = true;
    return buildResponse(config, 200, notif || { id, isRead: true });
  }

  // ---------------- IMPACT ----------------
  const platformImpact: ImpactMetricsResponse = {
    totals: { kgSaved: 2840.5, mealsSaved: 6312, co2Avoided: 7101.3 },
    platformTotals: { kgSaved: 2840.5, mealsSaved: 6312, co2Avoided: 7101.3 },
    totalPickups: 348,
    activeDonors: 42,
    activeReceivers: 118,
    timeline: [
      { period: 'Jul', kgSaved: 310, mealsSaved: 688, co2Avoided: 775 },
      { period: 'Aug', kgSaved: 385, mealsSaved: 855, co2Avoided: 962 },
      { period: 'Sep', kgSaved: 420, mealsSaved: 933, co2Avoided: 1050 },
      { period: 'Oct', kgSaved: 515, mealsSaved: 1144, co2Avoided: 1288 },
      { period: 'Nov', kgSaved: 590, mealsSaved: 1311, co2Avoided: 1475 },
      { period: 'Dec', kgSaved: 620.5, mealsSaved: 1381, co2Avoided: 1551.3 },
    ],
    byCategory: [
      { category: FoodCategory.PRODUCE, kgSaved: 920, mealsSaved: 2044, count: 105 },
      { category: FoodCategory.BAKERY, kgSaved: 640, mealsSaved: 1422, count: 94 },
      { category: FoodCategory.PREPARED_MEALS, kgSaved: 580, mealsSaved: 1288, count: 72 },
      { category: FoodCategory.PANTRY, kgSaved: 410, mealsSaved: 911, count: 43 },
      { category: FoodCategory.DAIRY, kgSaved: 190.5, mealsSaved: 423, count: 22 },
      { category: FoodCategory.BEVERAGES, kgSaved: 100, mealsSaved: 224, count: 12 },
    ],
  };

  if (method === 'GET' && cleanPath === '/impact/metrics') {
    return buildResponse(config, 200, platformImpact);
  }

  if (method === 'GET' && cleanPath === '/impact/my-donor') {
    const donorTotals = currentUser?.impactAsDonor || {
      kgSaved: 428.5,
      mealsSaved: 952,
      co2Avoided: 1071.3,
    };
    return buildResponse(config, 200, {
      totals: {
        kgSaved: donorTotals.kgSaved,
        mealsSaved: donorTotals.mealsSaved,
        co2Avoided: donorTotals.co2Avoided ?? Math.round(donorTotals.kgSaved * 2.5),
      },
      platformTotals: platformImpact.totals,
      totalPickups: 54,
      timeline: platformImpact.timeline.map((t) => ({
        ...t,
        kgSaved: Math.round(t.kgSaved * 0.16),
        mealsSaved: Math.round(t.mealsSaved * 0.16),
        co2Avoided: Math.round(t.co2Avoided * 0.16),
      })),
      byCategory: [
        { category: FoodCategory.BAKERY, kgSaved: 260, mealsSaved: 577, count: 32 },
        { category: FoodCategory.PREPARED_MEALS, kgSaved: 128.5, mealsSaved: 285, count: 16 },
        { category: FoodCategory.BEVERAGES, kgSaved: 40, mealsSaved: 90, count: 6 },
      ],
    } satisfies ImpactMetricsResponse);
  }

  if (method === 'GET' && cleanPath === '/impact/my-receiver') {
    const recTotals = currentUser?.impactAsReceiver || {
      kgSaved: 312.0,
      mealsSaved: 693,
      co2Avoided: 780.0,
    };
    return buildResponse(config, 200, {
      totals: {
        kgSaved: recTotals.kgSaved,
        mealsSaved: recTotals.mealsSaved,
        co2Avoided: recTotals.co2Avoided ?? Math.round(recTotals.kgSaved * 2.5),
      },
      platformTotals: platformImpact.totals,
      totalPickups: 38,
      timeline: platformImpact.timeline.map((t) => ({
        ...t,
        kgSaved: Math.round(t.kgSaved * 0.11),
        mealsSaved: Math.round(t.mealsSaved * 0.11),
        co2Avoided: Math.round(t.co2Avoided * 0.11),
      })),
      byCategory: [
        { category: FoodCategory.PRODUCE, kgSaved: 145, mealsSaved: 322, count: 15 },
        { category: FoodCategory.BAKERY, kgSaved: 98, mealsSaved: 218, count: 14 },
        { category: FoodCategory.PANTRY, kgSaved: 69, mealsSaved: 153, count: 9 },
      ],
    } satisfies ImpactMetricsResponse);
  }

  // ---------------- ADMIN METRICS ----------------
  if (method === 'GET' && cleanPath === '/admin/metrics') {
    if (!currentUser || currentUser.role !== Role.ADMIN) {
      return errorResponse(config, 403, 'Admin privileges required');
    }
    const usersByRole = state.users.reduce(
      (acc, u) => {
        acc[u.role] = (acc[u.role] || 0) + 1;
        return acc;
      },
      {
        [Role.DONOR]: 0,
        [Role.RECEIVER]: 0,
        [Role.VOLUNTEER]: 0,
        [Role.ADMIN]: 0,
      } as Record<Role, number>,
    );

    const adminMetrics: AdminMetrics = {
      totalUsers: state.users.length,
      usersByRole,
      totalOrganizations: state.organizations.length,
      pendingOrganizations: state.organizations.filter(
        (o) => o.status === OrganizationStatus.PENDING,
      ).length,
      totalListings: state.listings.length,
      activeListings: state.listings.filter(
        (l) =>
          l.status === ListingStatus.AVAILABLE ||
          l.status === ListingStatus.PARTIALLY_CLAIMED,
      ).length,
      totalClaims: state.claims.length,
      completedClaims: state.claims.filter(
        (c) => c.status === ClaimStatus.COMPLETED,
      ).length,
      openReports: state.reports.filter(
        (r) => r.status === ReportStatus.OPEN || r.status === ReportStatus.UNDER_REVIEW,
      ).length,
      impact: platformImpact.totals,
    };
    return buildResponse(config, 200, adminMetrics);
  }

  return errorResponse(config, 404, `Endpoint not found: ${method} ${cleanPath}`);
};
