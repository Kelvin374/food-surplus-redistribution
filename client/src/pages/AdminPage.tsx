import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Building2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Flag,
  LayoutDashboard,
  ShieldCheck,
  Users,
  XCircle,
} from 'lucide-react';
import {
  adminApi,
  organizationsApi,
  reportsApi,
} from '@/api/services';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import {
  NormalizedApiError,
  Organization,
  OrganizationStatus,
  Report,
  ReportStatus,
  Role,
} from '@/types/api';
import { formatDateTime } from '@/utils/format';
import {
  OrganizationStatusBadge,
  ReportStatusBadge,
  RoleBadge,
} from '@/components/common/StatusBadge';
import { TableSkeleton } from '@/components/common/Skeletons';
import { ErrorState } from '@/components/common/ErrorState';
import { Modal } from '@/components/common/Modal';

type AdminTab = 'overview' | 'organizations' | 'users' | 'reports';

export const AdminPage: React.FC = () => {
  const { hasRole } = useAuth();
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const [tab, setTab] = useState<AdminTab>('overview');
  const [roleFilter, setRoleFilter] = useState<Role | ''>('');
  const [userPage, setUserPage] = useState(1);
  const [orgStatusFilter, setOrgStatusFilter] = useState<OrganizationStatus | ''>('');
  const [reportStatusFilter, setReportStatusFilter] = useState<ReportStatus | ''>('');

  // Reject Org modal
  const [rejectingOrg, setRejectingOrg] = useState<Organization | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');

  // Resolve Report modal
  const [resolvingReport, setResolvingReport] = useState<Report | null>(null);
  const [resolutionStatus, setResolutionStatus] = useState<ReportStatus>(
    ReportStatus.RESOLVED,
  );
  const [resolutionNotes, setResolutionNotes] = useState('');

  const isAdmin = hasRole(Role.ADMIN);

  const metricsQuery = useQuery({
    queryKey: ['admin', 'metrics'],
    queryFn: adminApi.getMetrics,
    enabled: isAdmin,
  });

  const usersQuery = useQuery({
    queryKey: ['admin', 'users', roleFilter, userPage],
    queryFn: () => adminApi.getUsers({
      ...(roleFilter ? { role: roleFilter } : {}),
      page: userPage,
      limit: 10,
    }),
    enabled: isAdmin && tab === 'users',
  });

  const orgsQuery = useQuery({
    queryKey: ['admin', 'organizations', orgStatusFilter, 1, 10],
    queryFn: () => adminApi.getOrganizations(orgStatusFilter, { page: 1, limit: 10 }),
    enabled: isAdmin && (tab === 'organizations' || tab === 'overview'),
  });

  const reportsQuery = useQuery({
    queryKey: ['admin', 'reports', reportStatusFilter, 1, 10],
    queryFn: () => adminApi.getReports(reportStatusFilter, { page: 1, limit: 10 }),
    enabled: isAdmin && (tab === 'reports' || tab === 'overview'),
  });

  const reviewOrgMutation = useMutation({
    mutationFn: async ({ id, status, reason }: { id: string; status: OrganizationStatus; reason?: string }) => {
      return await adminApi.reviewOrganization(id, status === OrganizationStatus.APPROVED, reason);
    },
    onSuccess: (org) => {
      queryClient.invalidateQueries({ queryKey: ['admin'] });
      queryClient.invalidateQueries({ queryKey: ['organizations'] });
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      setRejectingOrg(null);
      setRejectionReason('');
      showToast({
        variant: 'success',
        title: `Organization ${org.status}`,
        message: `${org.name} has been updated.`,
      });
    },
    onError: (err: NormalizedApiError) => {
      showToast({
        variant: 'error',
        title: 'Review Action Failed',
        message: err.message,
      });
    },
  });

  const resolveReportMutation = useMutation({
    mutationFn: ({
      id,
      status,
      notes,
    }: {
      id: string;
      status: ReportStatus;
      notes?: string;
    }) => reportsApi.resolve(id, { status, resolutionNotes: notes }),
    onSuccess: (rep) => {
      queryClient.invalidateQueries({ queryKey: ['admin'] });
      queryClient.invalidateQueries({ queryKey: ['reports'] });
      setResolvingReport(null);
      setResolutionNotes('');
      showToast({
        variant: 'success',
        title: `Report ${rep.status}`,
      });
    },
    onError: (err: NormalizedApiError) => {
      showToast({
        variant: 'error',
        title: 'Resolution Failed',
        message: err.message,
      });
    },
  });

  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <ErrorState
          error={{
            status: 403,
            message: 'Admin role is required to access platform moderation and metrics.',
          }}
        />
      </div>
    );
  }

  const metrics = metricsQuery.data;

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div>
        <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-700 mb-1">
          <ShieldCheck className="h-4 w-4" />
          Platform Moderation &amp; Governance
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
          Admin Control Center
        </h1>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {[
          { id: 'overview' as const, label: 'Overview Metrics', icon: LayoutDashboard },
          {
            id: 'organizations' as const,
            label: `Organizations (${metrics?.pendingOrganizations ?? 0} pending)`,
            icon: Building2,
          },
          { id: 'users' as const, label: 'User Management', icon: Users },
          {
            id: 'reports' as const,
            label: `Reports (${metrics?.openReports ?? 0} open)`,
            icon: Flag,
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs sm:text-sm font-semibold transition-colors ${
                tab === item.id
                  ? 'bg-slate-900 text-white'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* OVERVIEW TAB */}
      {tab === 'overview' && (
        <div className="space-y-6">
          {metricsQuery.isError ? (
            <ErrorState
              error={metricsQuery.error}
              onRetry={() => metricsQuery.refetch()}
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <span className="text-xs font-semibold text-slate-500">TOTAL USERS</span>
                <p className="mt-1 text-3xl font-extrabold text-slate-900">
                  {metrics?.totalUsers ?? '—'}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Donors: {metrics?.usersByRole?.DONOR ?? 0} · Receivers:{' '}
                  {metrics?.usersByRole?.RECEIVER ?? 0}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <span className="text-xs font-semibold text-slate-500">
                  PENDING ORGANIZATIONS
                </span>
                <p className="mt-1 text-3xl font-extrabold text-amber-600">
                  {metrics?.pendingOrganizations ?? '—'}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Out of {metrics?.totalOrganizations ?? 0} total organizations
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <span className="text-xs font-semibold text-slate-500">
                  ACTIVE LISTINGS / CLAIMS
                </span>
                <p className="mt-1 text-3xl font-extrabold text-emerald-700">
                  {metrics?.activeListings ?? '—'} / {metrics?.totalClaims ?? '—'}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {metrics?.completedClaims ?? 0} completed pickups
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <span className="text-xs font-semibold text-slate-500">OPEN REPORTS</span>
                <p className="mt-1 text-3xl font-extrabold text-rose-600">
                  {metrics?.openReports ?? '—'}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {metrics?.impact?.kgSaved?.toLocaleString() ?? 0} kg saved platform-wide
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ORGANIZATIONS TAB */}
      {tab === 'organizations' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {(['', ...Object.values(OrganizationStatus)] as Array<OrganizationStatus | ''>).map(
              (st) => (
                <button
                  key={st || 'ALL'}
                  type="button"
                  onClick={() => setOrgStatusFilter(st)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold border ${
                    orgStatusFilter === st
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-white text-slate-700 border-slate-200'
                  }`}
                >
                  {st || 'All Statuses'}
                </button>
              ),
            )}
          </div>

          {orgsQuery.isLoading ? (
            <TableSkeleton rows={4} cols={5} />
          ) : orgsQuery.isError ? (
            <ErrorState error={orgsQuery.error} onRetry={() => orgsQuery.refetch()} />
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-sm">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-sm">
                  <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                    <tr>
                      <th className="px-5 py-3 text-left">Organization</th>
                      <th className="px-5 py-3 text-left">Type &amp; Address</th>
                      <th className="px-5 py-3 text-left">Owner</th>
                      <th className="px-5 py-3 text-left">Status</th>
                      <th className="px-5 py-3 text-right">Review Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(orgsQuery.data?.data || []).map((org) => (
                      <tr key={org.id} className="hover:bg-slate-50">
                        <td className="px-5 py-4">
                          <p className="font-bold text-slate-900">{org.name}</p>
                          <p className="text-xs text-slate-500">
                            Reg: {org.registrationNumber || '—'}
                          </p>
                        </td>
                        <td className="px-5 py-4 text-xs text-slate-600">
                          <span className="font-semibold text-slate-800">{org.type}</span>
                          <p>{org.address}</p>
                        </td>
                        <td className="px-5 py-4 text-xs text-slate-600">
                          {org.owner?.name || org.ownerId}
                        </td>
                        <td className="px-5 py-4">
                          <OrganizationStatusBadge status={org.status} />
                          {org.rejectionReason && (
                            <p className="text-[11px] text-rose-600 mt-1 max-w-xs">
                              {org.rejectionReason}
                            </p>
                          )}
                        </td>
                        <td className="px-5 py-4 text-right whitespace-nowrap">
                          <div className="inline-flex gap-2">
                            <button
                              type="button"
                              disabled={
                                org.status === OrganizationStatus.APPROVED ||
                                reviewOrgMutation.isPending
                              }
                              onClick={() =>
                                reviewOrgMutation.mutate({
                                  id: org.id,
                                  status: OrganizationStatus.APPROVED,
                                })
                              }
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-40"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Approve
                            </button>
                            <button
                              type="button"
                              disabled={
                                org.status === OrganizationStatus.REJECTED ||
                                reviewOrgMutation.isPending
                              }
                              onClick={() => setRejectingOrg(org)}
                              className="inline-flex items-center gap-1 rounded-lg bg-rose-50 border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-40"
                            >
                              <XCircle className="h-3.5 w-3.5" />
                              Reject
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* USERS TAB */}
      {tab === 'users' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {(['', ...Object.values(Role)] as Array<Role | ''>).map((r) => (
              <button
                key={r || 'ALL'}
                type="button"
                onClick={() => {
                  setRoleFilter(r);
                  setUserPage(1);
                }}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold border ${
                  roleFilter === r
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-white text-slate-700 border-slate-200'
                }`}
              >
                {r || 'All Roles'}
              </button>
            ))}
          </div>

          {usersQuery.isLoading ? (
            <TableSkeleton rows={5} cols={5} />
          ) : usersQuery.isError ? (
            <ErrorState error={usersQuery.error} onRetry={() => usersQuery.refetch()} />
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-sm">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-sm">
                  <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                    <tr>
                      <th className="px-5 py-3 text-left">User</th>
                      <th className="px-5 py-3 text-left">Role</th>
                      <th className="px-5 py-3 text-left">No-Shows</th>
                      <th className="px-5 py-3 text-left">Status</th>
                      <th className="px-5 py-3 text-right">Impact</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(usersQuery.data?.data || []).map((u) => (
                      <tr key={u.id} className="hover:bg-slate-50">
                        <td className="px-5 py-3.5">
                          <p className="font-bold text-slate-900">{u.name}</p>
                          <p className="text-xs text-slate-500">{u.email}</p>
                        </td>
                        <td className="px-5 py-3.5">
                          <RoleBadge role={u.role} />
                        </td>
                        <td className="px-5 py-3.5 text-xs font-mono">
                          {u.noShowCount}
                        </td>
                        <td className="px-5 py-3.5 text-xs">
                          <span
                            className={`font-semibold ${
                              u.isSuspended ? 'text-rose-600' : 'text-emerald-700'
                            }`}
                          >
                            {u.isSuspended ? 'Suspended' : 'Active'}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-right text-xs font-mono text-slate-700">
                          {(u.impactAsDonor?.kgSaved || u.impactAsReceiver?.kgSaved || 0).toFixed(
                            1,
                          )}{' '}
                          kg
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {usersQuery.data?.meta && usersQuery.data.meta.totalPages > 1 && (
                <div className="flex items-center justify-between px-5 py-3 border-t border-slate-100 text-xs text-slate-600">
                  <span>
                    Page {usersQuery.data.meta.page} of {usersQuery.data.meta.totalPages}
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={userPage <= 1}
                      onClick={() => setUserPage((p) => p - 1)}
                      className="rounded-lg border px-2.5 py-1 disabled:opacity-40"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      disabled={userPage >= usersQuery.data.meta.totalPages}
                      onClick={() => setUserPage((p) => p + 1)}
                      className="rounded-lg border px-2.5 py-1 disabled:opacity-40"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* REPORTS TAB */}
      {tab === 'reports' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {(['', ...Object.values(ReportStatus)] as Array<ReportStatus | ''>).map(
              (st) => (
                <button
                  key={st || 'ALL'}
                  type="button"
                  onClick={() => setReportStatusFilter(st)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold border ${
                    reportStatusFilter === st
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-white text-slate-700 border-slate-200'
                  }`}
                >
                  {st ? st.replace('_', ' ') : 'All Reports'}
                </button>
              ),
            )}
          </div>

          {reportsQuery.isLoading ? (
            <TableSkeleton rows={3} cols={4} />
          ) : reportsQuery.isError ? (
            <ErrorState
              error={reportsQuery.error}
              onRetry={() => reportsQuery.refetch()}
            />
          ) : (
            <div className="space-y-3">
              {(reportsQuery.data?.data || []).map((rep) => (
                <div
                  key={rep.id}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <ReportStatusBadge status={rep.status} />
                      <span className="text-xs font-bold text-slate-700">
                        {rep.targetType} · {rep.targetTitle || rep.targetId}
                      </span>
                      <span className="text-xs text-slate-400">
                        · Filed {formatDateTime(rep.createdAt)}
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-slate-900">{rep.reason}</h3>
                    <p className="text-xs text-slate-600">{rep.details}</p>
                    <p className="text-xs text-slate-500">
                      Reporter: <strong>{rep.reporter.name}</strong>
                    </p>
                    {rep.resolutionNotes && (
                      <p className="text-xs text-emerald-800 bg-emerald-50 rounded-lg px-3 py-1.5">
                        Resolution: {rep.resolutionNotes}
                      </p>
                    )}
                  </div>

                  {rep.status !== ReportStatus.RESOLVED &&
                    rep.status !== ReportStatus.DISMISSED && (
                      <button
                        type="button"
                        onClick={() => setResolvingReport(rep)}
                        className="shrink-0 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                      >
                        Resolve / Dismiss
                      </button>
                    )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Reject Organization Modal */}
      <Modal
        open={Boolean(rejectingOrg)}
        onClose={() => setRejectingOrg(null)}
        title="Reject Organization Application"
        subtitle={rejectingOrg?.name}
      >
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Rejection Reason (sent to donor)
            </label>
            <textarea
              rows={3}
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder="e.g. Missing valid food safety hygiene certificate..."
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setRejectingOrg(null)}
              className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={reviewOrgMutation.isPending}
              onClick={() =>
                rejectingOrg &&
                reviewOrgMutation.mutate({
                  id: rejectingOrg.id,
                  status: OrganizationStatus.REJECTED,
                  reason: rejectionReason,
                })
              }
              className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700"
            >
              Confirm Rejection
            </button>
          </div>
        </div>
      </Modal>

      {/* Resolve Report Modal */}
      <Modal
        open={Boolean(resolvingReport)}
        onClose={() => setResolvingReport(null)}
        title="Resolve Compliance Report"
        subtitle={resolvingReport?.reason}
      >
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Decision
            </label>
            <select
              value={resolutionStatus}
              onChange={(e) => setResolutionStatus(e.target.value as ReportStatus)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            >
              <option value={ReportStatus.RESOLVED}>Resolved (Action Taken)</option>
              <option value={ReportStatus.DISMISSED}>Dismissed (No Violation)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Resolution Notes
            </label>
            <textarea
              rows={3}
              value={resolutionNotes}
              onChange={(e) => setResolutionNotes(e.target.value)}
              placeholder="Document moderator action taken..."
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setResolvingReport(null)}
              className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={resolveReportMutation.isPending}
              onClick={() =>
                resolvingReport &&
                resolveReportMutation.mutate({
                  id: resolvingReport.id,
                  status: resolutionStatus,
                  notes: resolutionNotes,
                })
              }
              className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
            >
              Save Resolution
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
