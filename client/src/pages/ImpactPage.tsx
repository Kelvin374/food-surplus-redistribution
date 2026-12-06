import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Leaf, Scale, Sparkles, TrendingUp, Utensils } from 'lucide-react';
import { impactApi } from '@/api/services';
import { useAuth } from '@/context/AuthContext';
import { Role } from '@/types/api';
import { CATEGORY_LABELS } from '@/utils/format';
import { ChartSkeleton } from '@/components/common/Skeletons';
import { ErrorState } from '@/components/common/ErrorState';

const PIE_COLORS = ['#059669', '#f59e0b', '#0284c7', '#8b5cf6', '#14b8a6', '#e11d48'];

export const ImpactPage: React.FC = () => {
  const { user, isAuthenticated } = useAuth();
  const defaultScope =
    user?.role === Role.DONOR
      ? 'donor'
      : user?.role === Role.RECEIVER || user?.role === Role.VOLUNTEER
        ? 'receiver'
        : 'platform';

  const [scope, setScope] = useState<'platform' | 'donor' | 'receiver'>(defaultScope);

  const platformQuery = useQuery({
    queryKey: ['impact', 'platform'],
    queryFn: impactApi.getPlatformMetrics,
    retry: 1,
  });

  const donorQuery = useQuery({
    queryKey: ['impact', 'my-donor'],
    queryFn: impactApi.getMyDonorImpact,
    enabled: isAuthenticated && (user?.role === Role.DONOR || user?.role === Role.ADMIN),
    retry: 1,
  });

  const receiverQuery = useQuery({
    queryKey: ['impact', 'my-receiver'],
    queryFn: impactApi.getMyReceiverImpact,
    enabled:
      isAuthenticated &&
      (user?.role === Role.RECEIVER ||
        user?.role === Role.VOLUNTEER ||
        user?.role === Role.ADMIN),
    retry: 1,
  });

  const activeQuery =
    scope === 'donor'
      ? donorQuery
      : scope === 'receiver'
        ? receiverQuery
        : platformQuery;

  const data = activeQuery.data;
  const platformTotals = platformQuery.data?.totals;

  const comparisonData =
    data && platformTotals
      ? [
          {
            metric: 'Food Saved (kg)',
            Personal: data.totals.kgSaved,
            Platform: platformTotals.kgSaved,
          },
          {
            metric: 'Meals Provided',
            Personal: data.totals.mealsSaved,
            Platform: platformTotals.mealsSaved,
          },
          {
            metric: 'CO₂ Avoided (kg)',
            Personal: data.totals.co2Avoided,
            Platform: platformTotals.co2Avoided,
          },
        ]
      : [];

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header & Scope Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-700 mb-1">
            <Sparkles className="h-3.5 w-3.5" />
            SDG 2 &amp; SDG 12 Impact Analytics
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Environmental &amp; Community Impact
          </h1>
        </div>

        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
          <button
            type="button"
            onClick={() => setScope('platform')}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              scope === 'platform'
                ? 'bg-emerald-600 text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            Platform-Wide
          </button>
          {isAuthenticated && (user?.role === Role.DONOR || user?.role === Role.ADMIN) && (
            <button
              type="button"
              onClick={() => setScope('donor')}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                scope === 'donor'
                  ? 'bg-emerald-600 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              My Donor Impact
            </button>
          )}
          {isAuthenticated &&
            (user?.role === Role.RECEIVER ||
              user?.role === Role.VOLUNTEER ||
              user?.role === Role.ADMIN) && (
              <button
                type="button"
                onClick={() => setScope('receiver')}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  scope === 'receiver'
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                My Receiver Impact
              </button>
            )}
        </div>
      </div>

      {activeQuery.isLoading ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <ChartSkeleton />
          <ChartSkeleton />
        </div>
      ) : activeQuery.isError || !data ? (
        <ErrorState
          error={activeQuery.error}
          onRetry={() => activeQuery.refetch()}
        />
      ) : (
        <>
          {/* KPI Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                <span>TOTAL KG SAVED</span>
                <Scale className="h-4 w-4 text-emerald-600" />
              </div>
              <p className="mt-2 text-3xl font-extrabold text-slate-900">
                {data.totals.kgSaved.toLocaleString()} kg
              </p>
              <p className="mt-1 text-xs text-emerald-700 font-medium">
                Diverted from landfill
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                <span>MEALS PROVIDED</span>
                <Utensils className="h-4 w-4 text-amber-600" />
              </div>
              <p className="mt-2 text-3xl font-extrabold text-slate-900">
                {data.totals.mealsSaved.toLocaleString()}
              </p>
              <p className="mt-1 text-xs text-amber-700 font-medium">
                ~450g equivalent per meal
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                <span>CO₂e AVOIDED</span>
                <Leaf className="h-4 w-4 text-teal-600" />
              </div>
              <p className="mt-2 text-3xl font-extrabold text-slate-900">
                {data.totals.co2Avoided.toLocaleString()} kg
              </p>
              <p className="mt-1 text-xs text-teal-700 font-medium">
                Greenhouse gas reduction
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                <span>COMPLETED PICKUPS</span>
                <TrendingUp className="h-4 w-4 text-sky-600" />
              </div>
              <p className="mt-2 text-3xl font-extrabold text-slate-900">
                {data.totalPickups}
              </p>
              <p className="mt-1 text-xs text-sky-700 font-medium">
                Verified surplus transfers
              </p>
            </div>
          </div>

          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Timeline Area Chart */}
            <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-base font-bold text-slate-900 mb-1">
                Redistribution Impact Over Time
              </h2>
              <p className="text-xs text-slate-500 mb-4">
                Monthly food saved (kg), meals provided, and CO₂e emissions avoided
              </p>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data.timeline}>
                    <defs>
                      <linearGradient id="kgGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#059669" stopOpacity={0.35} />
                        <stop offset="95%" stopColor="#059669" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="co2Grad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#0284c7" stopOpacity={0.25} />
                        <stop offset="95%" stopColor="#0284c7" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="period" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Legend />
                    <Area
                      type="monotone"
                      dataKey="kgSaved"
                      name="Food Saved (kg)"
                      stroke="#059669"
                      fill="url(#kgGrad)"
                      strokeWidth={2}
                    />
                    <Area
                      type="monotone"
                      dataKey="co2Avoided"
                      name="CO₂ Avoided (kg)"
                      stroke="#0284c7"
                      fill="url(#co2Grad)"
                      strokeWidth={2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Category Donut Chart */}
            <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-base font-bold text-slate-900 mb-1">
                Surplus Saved by Category
              </h2>
              <p className="text-xs text-slate-500 mb-4">
                Share of total kg rescued across food categories
              </p>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={data.byCategory.map((c) => ({
                        name: CATEGORY_LABELS[c.category],
                        value: c.kgSaved,
                      }))}
                      cx="50%"
                      cy="50%"
                      innerRadius={58}
                      outerRadius={92}
                      paddingAngle={3}
                      dataKey="value"
                    >
                      {data.byCategory.map((_, idx) => (
                        <Cell
                          key={idx}
                          fill={PIE_COLORS[idx % PIE_COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip formatter={(v: number) => `${v} kg`} />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Personal vs Platform Comparison Bar Chart (when viewing personal impact) */}
          {scope !== 'platform' && comparisonData.length > 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-base font-bold text-slate-900 mb-1">
                Personal vs. Platform-Wide Contribution
              </h2>
              <p className="text-xs text-slate-500 mb-4">
                How your pickups contribute toward overall HarvestBridge community goals
              </p>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={comparisonData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="metric" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="Personal" fill="#059669" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="Platform" fill="#94a3b8" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* Impact Records Timeline Table */}
          <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-sm">
            <div className="px-6 py-4 border-b border-slate-100">
              <h2 className="text-base font-bold text-slate-900">
                Impact Timeline Ledger
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                  <tr>
                    <th className="px-6 py-3 text-left">Period</th>
                    <th className="px-6 py-3 text-right">Food Saved (kg)</th>
                    <th className="px-6 py-3 text-right">Meals Saved</th>
                    <th className="px-6 py-3 text-right">CO₂ Avoided (kg)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.timeline.map((row) => (
                    <tr key={row.period} className="hover:bg-slate-50">
                      <td className="px-6 py-3 font-semibold text-slate-900">
                        {row.period}
                      </td>
                      <td className="px-6 py-3 text-right font-mono text-emerald-700 font-semibold">
                        {row.kgSaved.toLocaleString()} kg
                      </td>
                      <td className="px-6 py-3 text-right font-mono text-slate-700">
                        {row.mealsSaved.toLocaleString()}
                      </td>
                      <td className="px-6 py-3 text-right font-mono text-sky-700">
                        {row.co2Avoided.toLocaleString()} kg
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
