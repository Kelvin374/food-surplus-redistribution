export type UserRole = 'DONOR' | 'RECEIVER' | 'VOLUNTEER' | 'ADMIN';

export interface OrganizationSummary {
  id: string;
  name: string;
  type: string;
  status: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  phone: string | null;
  latitude: number | null;
  longitude: number | null;
  radiusKm: number;
  dietaryPrefs: string[];
  emailNotifs: boolean;
  inAppNotifs: boolean;
  isSuspended: boolean;
  suspendedUntil: string | null;
  noShowCount: number;
  organization: OrganizationSummary | null;
  createdAt: string;
  updatedAt: string;
}

export interface AuthResponse {
  user: User;
  accessToken: string;
  refreshToken: string;
  tokenType: string;
  accessTokenExpiresIn: string;
  refreshTokenExpiresIn: string;
}

export interface ApiResponse<T> {
  success: boolean;
  statusCode: number;
  data: T;
  timestamp: string;
}

export interface RegisterData {
  name: string;
  email: string;
  password: string;
  role: 'DONOR' | 'RECEIVER' | 'VOLUNTEER';
  phone?: string;
  latitude?: number;
  longitude?: number;
  radiusKm?: number;
  dietaryPrefs?: string[];
}

export interface LoginData {
  email: string;
  password: string;
}