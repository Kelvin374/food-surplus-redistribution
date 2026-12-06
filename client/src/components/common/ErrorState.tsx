import React from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  RefreshCw,
  ShieldAlert,
  SearchX,
  WifiOff,
  PlayCircle,
} from 'lucide-react';
import { NormalizedApiError, Role } from '@/types/api';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';

interface ErrorStateProps {
  error: NormalizedApiError | Error | unknown;
  onRetry?: () => void;
  title?: string;
}

export const ErrorState: React.FC<ErrorStateProps> = ({ error, onRetry, title }) => {
  const { demoLogin } = useAuth();
  const { showToast } = useToast();

  const errObj = error as Partial<NormalizedApiError>;
  const status = errObj?.status ?? 500;
  const isNetwork = Boolean(errObj?.isNetworkError);
  const message =
    errObj?.message ||
    (error instanceof Error ? error.message : 'Something went wrong.');

  const handleActivateDemo = async () => {
    await demoLogin(Role.RECEIVER);
    showToast({
      variant: 'success',
      title: 'Interactive Demo Mode Enabled',
      message: 'Signed in as Receiver (David Kamau). Try switching roles anytime!',
    });
    onRetry?.();
  };

  if (status === 403) {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-8 text-center max-w-lg mx-auto my-8">
        <ShieldAlert className="h-12 w-12 text-amber-600 mx-auto mb-3" />
        <h3 className="text-lg font-bold text-slate-900">Access Denied (403)</h3>
        <p className="mt-1.5 text-sm text-slate-600">{message}</p>
        <Link
          to="/"
          className="mt-5 inline-flex items-center justify-center rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
        >
          Return Home
        </Link>
      </div>
    );
  }

  if (status === 404) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center max-w-lg mx-auto my-8">
        <SearchX className="h-12 w-12 text-slate-400 mx-auto mb-3" />
        <h3 className="text-lg font-bold text-slate-900">Not Found (404)</h3>
        <p className="mt-1.5 text-sm text-slate-600">{message}</p>
        <Link
          to="/listings"
          className="mt-5 inline-flex items-center justify-center rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
        >
          Browse Surplus Listings
        </Link>
      </div>
    );
  }

  if (isNetwork) {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50 to-white p-8 text-center max-w-xl mx-auto my-8 shadow-sm">
        <WifiOff className="h-12 w-12 text-emerald-600 mx-auto mb-3" />
        <h3 className="text-lg font-bold text-slate-900">
          {title || 'NestJS Backend Not Detected at localhost:3000/api'}
        </h3>
        <p className="mt-1.5 text-sm text-slate-600">
          Start your NestJS + PostgreSQL/PostGIS server or launch{' '}
          <strong>Interactive Demo Mode</strong> to explore all platform features with
          live sample data.
        </p>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={handleActivateDemo}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 shadow-sm"
          >
            <PlayCircle className="h-4 w-4" />
            Launch Interactive Demo Mode
          </button>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              <RefreshCw className="h-4 w-4" />
              Retry API Connection
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-rose-200 bg-rose-50 p-8 text-center max-w-lg mx-auto my-8">
      <AlertTriangle className="h-12 w-12 text-rose-600 mx-auto mb-3" />
      <h3 className="text-lg font-bold text-slate-900">
        {title || 'Unable to Load Data'}
      </h3>
      <p className="mt-1.5 text-sm text-slate-600">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700"
        >
          <RefreshCw className="h-4 w-4" />
          Try Again
        </button>
      )}
    </div>
  );
};
