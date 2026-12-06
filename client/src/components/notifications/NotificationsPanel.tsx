import React from 'react';
import { Link } from 'react-router-dom';
import {
  Bell,
  CheckCheck,
  PackagePlus,
  ClipboardCheck,
  CheckCircle2,
  XCircle,
  Clock,
  AlertTriangle,
  Building2,
  ShieldAlert,
} from 'lucide-react';
import { AppNotification, NotificationType } from '@/types/api';
import { formatRelativeTime, NOTIFICATION_LABELS } from '@/utils/format';

interface NotificationsPanelProps {
  notifications: AppNotification[];
  isLoading?: boolean;
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
  onClose?: () => void;
  compact?: boolean;
}

const NOTIF_ICON: Record<NotificationType, { icon: React.ReactNode; bg: string }> = {
  [NotificationType.LISTING_CREATED]: {
    icon: <PackagePlus className="h-4 w-4 text-emerald-700" />,
    bg: 'bg-emerald-100',
  },
  [NotificationType.CLAIM_CREATED]: {
    icon: <ClipboardCheck className="h-4 w-4 text-sky-700" />,
    bg: 'bg-sky-100',
  },
  [NotificationType.CLAIM_CONFIRMED]: {
    icon: <CheckCircle2 className="h-4 w-4 text-blue-700" />,
    bg: 'bg-blue-100',
  },
  [NotificationType.CLAIM_COMPLETED]: {
    icon: <CheckCircle2 className="h-4 w-4 text-emerald-700" />,
    bg: 'bg-emerald-100',
  },
  [NotificationType.CLAIM_CANCELLED]: {
    icon: <XCircle className="h-4 w-4 text-slate-700" />,
    bg: 'bg-slate-200',
  },
  [NotificationType.CLAIM_EXPIRED]: {
    icon: <Clock className="h-4 w-4 text-orange-700" />,
    bg: 'bg-orange-100',
  },
  [NotificationType.CLAIM_NO_SHOW]: {
    icon: <AlertTriangle className="h-4 w-4 text-rose-700" />,
    bg: 'bg-rose-100',
  },
  [NotificationType.LISTING_EXPIRING]: {
    icon: <Clock className="h-4 w-4 text-amber-700" />,
    bg: 'bg-amber-100',
  },
  [NotificationType.LISTING_EXPIRED]: {
    icon: <Clock className="h-4 w-4 text-slate-600" />,
    bg: 'bg-slate-200',
  },
  [NotificationType.ORGANIZATION_APPROVED]: {
    icon: <Building2 className="h-4 w-4 text-emerald-700" />,
    bg: 'bg-emerald-100',
  },
  [NotificationType.ORGANIZATION_REJECTED]: {
    icon: <ShieldAlert className="h-4 w-4 text-rose-700" />,
    bg: 'bg-rose-100',
  },
};

export const NotificationsPanel: React.FC<NotificationsPanelProps> = ({
  notifications,
  isLoading,
  onMarkRead,
  onMarkAllRead,
  onClose,
  compact = false,
}) => {
  const unreadCount = Array.isArray(notifications)
    ? notifications.filter((n) => !n.isRead).length
    : 0;
  const visibleItems = compact ? notifications.slice(0, 6) : notifications;

  const getEntityLink = (n: AppNotification): string | null => {
    if (!n.relatedEntityId) return null;
    if (n.relatedEntityType === 'LISTING') return `/listings/${n.relatedEntityId}`;
    if (n.relatedEntityType === 'CLAIM') return `/claims`;
    if (n.relatedEntityType === 'ORGANIZATION') return `/profile`;
    return null;
  };

  return (
    <div className="flex flex-col">
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <Bell className="h-4 w-4 text-emerald-600" />
          <h3 className="text-sm font-bold text-slate-900">Notifications</h3>
          {unreadCount > 0 && (
            <span className="inline-flex items-center justify-center rounded-full bg-emerald-600 px-2 py-0.5 text-[11px] font-bold text-white">
              {unreadCount}
            </span>
          )}
        </div>
        {unreadCount > 0 && (
          <button
            type="button"
            onClick={onMarkAllRead}
            className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-800"
          >
            <CheckCheck className="h-3.5 w-3.5" />
            Mark all read
          </button>
        )}
      </div>

      <div className={compact ? 'max-h-96 overflow-y-auto divide-y divide-slate-100' : 'divide-y divide-slate-100'}>
        {isLoading ? (
          <div className="p-6 text-center text-xs text-slate-500">
            Loading notifications...
          </div>
        ) : visibleItems.length === 0 ? (
          <div className="p-8 text-center">
            <Bell className="h-8 w-8 text-slate-300 mx-auto mb-2" />
            <p className="text-sm font-medium text-slate-700">All caught up!</p>
            <p className="text-xs text-slate-500 mt-0.5">
              Platform events and claim updates will appear here.
            </p>
          </div>
        ) : (
          visibleItems.map((n) => {
            const meta = NOTIF_ICON[n.type] || NOTIF_ICON[NotificationType.LISTING_CREATED];
            const link = getEntityLink(n);
            return (
              <div
                key={n.id}
                onClick={() => {
                  if (!n.isRead) onMarkRead(n.id);
                }}
                className={`flex items-start gap-3 px-4 py-3.5 transition-colors cursor-pointer ${
                  n.isRead ? 'bg-white hover:bg-slate-50' : 'bg-emerald-50/50 hover:bg-emerald-50'
                }`}
              >
                <div className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${meta.bg}`}>
                  {meta.icon}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                      {NOTIFICATION_LABELS[n.type] || n.type}
                    </span>
                    <span className="text-[11px] text-slate-400 whitespace-nowrap">
                      {formatRelativeTime(n.createdAt)}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-slate-900 mt-0.5">
                    {n.title}
                  </p>
                  <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                    {n.message}
                  </p>
                  {link && (
                    <Link
                      to={link}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (!n.isRead) onMarkRead(n.id);
                        onClose?.();
                      }}
                      className="inline-block mt-1.5 text-xs font-semibold text-emerald-700 hover:underline"
                    >
                      View details →
                    </Link>
                  )}
                </div>
                {!n.isRead && (
                  <span
                    aria-label="Unread"
                    className="mt-2 h-2 w-2 shrink-0 rounded-full bg-emerald-600"
                  />
                )}
              </div>
            );
          })
        )}
      </div>

      {compact && (
        <div className="border-t border-slate-100 p-2.5 text-center bg-slate-50">
          <Link
            to="/notifications"
            onClick={onClose}
            className="text-xs font-semibold text-emerald-700 hover:text-emerald-800"
          >
            View all notifications & timeline →
          </Link>
        </div>
      )}
    </div>
  );
};
