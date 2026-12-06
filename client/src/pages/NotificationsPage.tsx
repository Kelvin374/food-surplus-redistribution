import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { notificationsApi } from '@/api/services';
import { NotificationsPanel } from '@/components/notifications/NotificationsPanel';
import { ErrorState } from '@/components/common/ErrorState';

export const NotificationsPage: React.FC = () => {
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ['notifications'],
    queryFn: notificationsApi.list,
    retry: 1,
  });

  const markReadMutation = useMutation({
    mutationFn: notificationsApi.markAsRead,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });

  const markAllMutation = useMutation({
    mutationFn: notificationsApi.markAllAsRead,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });

  const items = (query.data || []).filter((n) => (filter === 'unread' ? !n.isRead : true));

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Notifications &amp; Event Timeline
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Real-time alerts for listings, claims, expirations, and organization approvals
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1">
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
              filter === 'all' ? 'bg-emerald-600 text-white' : 'text-slate-600'
            }`}
          >
            All
          </button>
          <button
            type="button"
            onClick={() => setFilter('unread')}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
              filter === 'unread' ? 'bg-emerald-600 text-white' : 'text-slate-600'
            }`}
          >
            Unread
          </button>
        </div>
      </div>

      {query.isError ? (
        <ErrorState error={query.error} onRetry={() => query.refetch()} />
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
          <NotificationsPanel
            notifications={items}
            isLoading={query.isLoading}
            onMarkRead={(id) => markReadMutation.mutate(id)}
            onMarkAllRead={() => markAllMutation.mutate()}
          />
        </div>
      )}
    </div>
  );
};
