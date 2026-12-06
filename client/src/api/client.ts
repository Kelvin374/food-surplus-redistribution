import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { demoAxiosAdapter } from '@/api/demoAdapter';
import { NormalizedApiError } from '@/types/api';
import { decodeJwtExpiry } from '@/utils/format';

export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000';

const TOKEN_KEY = 'hb_access_token';
const EXPIRY_KEY = 'hb_token_expires_at';
const DEMO_MODE_KEY = 'hb_demo_mode';

export function isDemoModeEnabled(): boolean {
  const stored = localStorage.getItem(DEMO_MODE_KEY);
  if (stored !== null) return stored === 'true';
  return import.meta.env.VITE_DEMO_MODE === 'true';
}

export function setDemoModeEnabled(enabled: boolean) {
  localStorage.setItem(DEMO_MODE_KEY, String(enabled));
}

export function getStoredToken(): string | null {
  const token = localStorage.getItem(TOKEN_KEY);
  if (!token) return null;

  const expiresAtRaw = localStorage.getItem(EXPIRY_KEY);
  if (expiresAtRaw) {
    const expiresAt = Number(expiresAtRaw);
    if (!Number.isNaN(expiresAt) && Date.now() >= expiresAt) {
      clearStoredAuth();
      return null;
    }
  }
  return token;
}

export function setStoredToken(token: string, expiresInSeconds?: number) {
  localStorage.setItem(TOKEN_KEY, token);
  const jwtExp = decodeJwtExpiry(token);
  const expiresAt =
    jwtExp || (expiresInSeconds ? Date.now() + expiresInSeconds * 1000 : Date.now() + 86400000);
  localStorage.setItem(EXPIRY_KEY, String(expiresAt));
}

export function clearStoredAuth() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(EXPIRY_KEY);
  localStorage.removeItem('hb_user');
}

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  // Render's free tier spins the API down when idle; the first request after
  // a cold start can take ~50s while the instance wakes up.
  timeout: 60000,
  headers: {
    Accept: 'application/json',
  },
});

// Request interceptor: attach JWT Bearer token & dynamically route to Demo Adapter if active
apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = getStoredToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    if (isDemoModeEnabled()) {
      config.adapter = demoAxiosAdapter;
    }
    return config;
  },
  (error) => Promise.reject(error),
);

interface SuccessEnvelope {
  success: true;
  statusCode: number;
  data: unknown;
  timestamp?: string;
}

function isSuccessEnvelope(value: unknown): value is SuccessEnvelope {
  return (
    typeof value === 'object' &&
    value !== null &&
    (value as Record<string, unknown>).success === true &&
    'data' in (value as Record<string, unknown>)
  );
}

// Response interceptor: unwrap the NestJS success envelope & normalize errors
apiClient.interceptors.response.use(
  (response) => {
    // Backend wraps every success payload as
    // { success, statusCode, data, timestamp } — expose `data` directly.
    if (isSuccessEnvelope(response.data)) {
      response.data = response.data.data;
    }
    return response;
  },
  (error: AxiosError<any>) => {
    const normalized = normalizeApiError(error);
    if (normalized.status === 401 && !error.config?.url?.includes('/auth/login')) {
      clearStoredAuth();
      window.dispatchEvent(new CustomEvent('hb:unauthorized'));
    }
    return Promise.reject(normalized);
  },
);

export function normalizeApiError(error: unknown): NormalizedApiError {
  if (isNormalizedApiError(error)) return error;

  const axiosErr = error as AxiosError<any>;
  if (!axiosErr?.response) {
    return {
      status: 0,
      message:
        'Unable to reach the backend API server. Verify NestJS is running or switch to Interactive Demo Mode.',
      isNetworkError: true,
    };
  }

  const { status, data } = axiosErr.response;
  let message = 'An unexpected error occurred.';

  if (typeof data?.message === 'string') {
    message = data.message;
  } else if (Array.isArray(data?.message)) {
    message = data.message.join('. ');
  } else if (status === 401) {
    message = 'Your session has expired. Please sign in again.';
  } else if (status === 403) {
    message = 'Access denied. You do not have permission for this action.';
  } else if (status === 404) {
    message = 'The requested resource could not be found.';
  } else if (status === 422) {
    message = 'Please correct the highlighted validation errors.';
  } else if (status >= 500) {
    message = 'Server error occurred. Please try again.';
  }

  const fieldErrors: Record<string, string[]> | undefined =
    data?.errors && typeof data.errors === 'object' ? data.errors : undefined;

  return {
    status,
    message,
    fieldErrors,
    isNetworkError: false,
  };
}

export function isNormalizedApiError(err: unknown): err is NormalizedApiError {
  return (
    typeof err === 'object' &&
    err !== null &&
    'status' in err &&
    'message' in err &&
    !('isAxiosError' in err)
  );
}
