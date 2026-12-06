import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Bell,
  Sprout,
  Menu,
  X,
  LogOut,
  User as UserIcon,
  PlusCircle,
  ShieldCheck,
  BarChart3,
  Package,
  ClipboardList,
  Home,
  Database,
  Radio,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { notificationsApi } from '@/api/services';
import { Role } from '@/types/api';
import { RoleBadge } from '@/components/common/StatusBadge';
import { NotificationsPanel } from '@/components/notifications/NotificationsPanel';

export const AppLayout: React.FC = () => {
  const { user, isAuthenticated, demoMode, toggleDemoMode, demoLogin, logout, hasRole } =
    useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement | null>(null);

  const { data: notifications = [], isLoading: notifLoading } = useQuery({
    queryKey: ['notifications'],
    queryFn: notificationsApi.list,
    enabled: isAuthenticated,
    refetchInterval: 30000,
  });

  // Ensure notifications is always an array before filtering
  const safeNotifications = Array.isArray(notifications) ? notifications : [];
  const unreadCount = safeNotifications.filter((n) => !n.isRead).length;

  const markReadMutation = useMutation({
    mutationFn: notificationsApi.markAsRead,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });

  const markAllMutation = useMutation({
    mutationFn: notificationsApi.markAllAsRead,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = () => {
    logout();
    setMobileMenuOpen(false);
    navigate('/');
    showToast({ variant: 'info', title: 'Signed out' });
  };

  const handleToggleMode = async () => {
    if (demoMode) {
      toggleDemoMode(false);
      showToast({
        variant: 'info',
        title: 'Switched to Live API Mode',
        message: 'Requests now connect to NestJS backend (localhost:3000/api).',
      });
      navigate('/auth');
    } else {
      await demoLogin(Role.RECEIVER);
      showToast({
        variant: 'success',
        title: 'Interactive Demo Mode Enabled',
        message: 'Exploring with sample PostGIS listings and multi-role accounts.',
      });
    }
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold transition-colors ${
      isActive
        ? 'bg-emerald-50 text-emerald-800'
        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
    }`;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      {/* Top Navbar */}
      <header className="sticky top-0 z-50 border-b border-slate-200 bg-white/95 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between gap-4">
            {/* Brand */}
            <div className="flex items-center gap-6">
              <Link to="/" className="flex items-center gap-2.5 group">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm group-hover:bg-emerald-700 transition-colors">
                  <Sprout className="h-5 w-5" />
                </div>
                <div className="leading-tight">
                  <span className="text-base font-extrabold tracking-tight text-slate-900">
                    Harvest<span className="text-emerald-600">Bridge</span>
                  </span>
                  <span className="hidden sm:block text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    SDG 2 &amp; SDG 12
                  </span>
                </div>
              </Link>

              {/* Desktop Navigation */}
              <nav className="hidden md:flex items-center gap-1" aria-label="Main Navigation">
                <NavLink to="/" end className={navLinkClass}>
                  <Home className="h-4 w-4" />
                  Home
                </NavLink>
                <NavLink to="/listings" className={navLinkClass}>
                  <Package className="h-4 w-4" />
                  Listings
                </NavLink>
                {isAuthenticated && (
                  <NavLink to="/claims" className={navLinkClass}>
                    <ClipboardList className="h-4 w-4" />
                    Claims
                  </NavLink>
                )}
                <NavLink to="/impact" className={navLinkClass}>
                  <BarChart3 className="h-4 w-4" />
                  Impact
                </NavLink>
                {hasRole(Role.DONOR, Role.ADMIN) && (
                  <NavLink to="/listings/new" className={navLinkClass}>
                    <PlusCircle className="h-4 w-4" />
                    Donate Food
                  </NavLink>
                )}
                {hasRole(Role.ADMIN) && (
                  <NavLink to="/admin" className={navLinkClass}>
                    <ShieldCheck className="h-4 w-4" />
                    Admin
                  </NavLink>
                )}
              </nav>
            </div>

            {/* Right Controls */}
            <div className="flex items-center gap-2 sm:gap-3">
              {/* API Mode Indicator / Switch */}
              <button
                type="button"
                onClick={handleToggleMode}
                title={
                  demoMode
                    ? 'Running in Interactive Demo Mode. Click to switch to Live NestJS API.'
                    : 'Configured for Live NestJS API. Click to try Interactive Demo Mode.'
                }
                className={`hidden sm:inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold border transition-colors ${
                  demoMode
                    ? 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100'
                    : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
                }`}
              >
                {demoMode ? (
                  <>
                    <Database className="h-3.5 w-3.5 text-amber-600" />
                    Demo Mode
                  </>
                ) : (
                  <>
                    <Radio className="h-3.5 w-3.5 text-emerald-600" />
                    Live API
                  </>
                )}
              </button>

              {isAuthenticated && user ? (
                <>
                  {/* Notifications Dropdown */}
                  <div className="relative" ref={notifRef}>
                    <button
                      type="button"
                      onClick={() => setNotifOpen((v) => !v)}
                      aria-label="Toggle notifications"
                      className="relative rounded-xl p-2 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                    >
                      <Bell className="h-5 w-5" />
                      {unreadCount > 0 && (
                        <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-emerald-600 px-1 text-[10px] font-bold text-white">
                          {unreadCount}
                        </span>
                      )}
                    </button>

                    {notifOpen && (
                      <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl border border-slate-200 bg-white shadow-xl overflow-hidden z-50">
                        <NotificationsPanel
                          notifications={notifications}
                          isLoading={notifLoading}
                          onMarkRead={(id) => markReadMutation.mutate(id)}
                          onMarkAllRead={() => markAllMutation.mutate()}
                          onClose={() => setNotifOpen(false)}
                          compact
                        />
                      </div>
                    )}
                  </div>

                  {/* User Profile Pill */}
                  <Link
                    to="/profile"
                    className="hidden sm:flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 hover:bg-slate-50 transition-colors"
                  >
                    <div className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-100 text-xs font-bold text-emerald-800">
                      {user?.name
                        .split(' ')
                        .map((p) => p[0])
                        .slice(0, 2)
                        .join('')
                        .toUpperCase()}
                    </div>
                    <div className="text-left leading-tight">
                      <p className="text-xs font-bold text-slate-900 max-w-[110px] truncate">
                        {user?.name}
                      </p>
                      <RoleBadge role={user.role} className="!px-1.5 !py-0 !text-[10px]" />
                    </div>
                  </Link>

                  <button
                    type="button"
                    onClick={handleLogout}
                    aria-label="Sign out"
                    title="Sign out"
                    className="hidden sm:inline-flex items-center gap-1 rounded-xl p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-700 transition-colors"
                  >
                    <LogOut className="h-4 w-4" />
                  </button>
                </>
              ) : (
                <div className="hidden sm:flex items-center gap-2">
                  <Link
                    to="/auth"
                    className="rounded-xl px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    Login
                  </Link>
                  <Link
                    to="/auth?tab=register"
                    className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 shadow-sm"
                  >
                    Register
                  </Link>
                </div>
              )}

              {/* Mobile Menu Button */}
              <button
                type="button"
                onClick={() => setMobileMenuOpen((v) => !v)}
                aria-label="Toggle navigation menu"
                className="md:hidden rounded-xl p-2 text-slate-600 hover:bg-slate-100"
              >
                {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-2">
            <nav className="flex flex-col gap-1">
              <NavLink
                to="/"
                end
                onClick={() => setMobileMenuOpen(false)}
                className={navLinkClass}
              >
                <Home className="h-4 w-4" />
                Home
              </NavLink>
              <NavLink
                to="/listings"
                onClick={() => setMobileMenuOpen(false)}
                className={navLinkClass}
              >
                <Package className="h-4 w-4" />
                Listings &amp; Map
              </NavLink>
              {isAuthenticated && (
                <>
                  <NavLink
                    to="/claims"
                    onClick={() => setMobileMenuOpen(false)}
                    className={navLinkClass}
                  >
                    <ClipboardList className="h-4 w-4" />
                    Claims
                  </NavLink>
                  <NavLink
                    to="/notifications"
                    onClick={() => setMobileMenuOpen(false)}
                    className={navLinkClass}
                  >
                    <Bell className="h-4 w-4" />
                    Notifications {unreadCount > 0 ? `(${unreadCount})` : ''}
                  </NavLink>
                </>
              )}
              <NavLink
                to="/impact"
                onClick={() => setMobileMenuOpen(false)}
                className={navLinkClass}
              >
                <BarChart3 className="h-4 w-4" />
                Impact Metrics
              </NavLink>
              {hasRole(Role.DONOR, Role.ADMIN) && (
                <NavLink
                  to="/listings/new"
                  onClick={() => setMobileMenuOpen(false)}
                  className={navLinkClass}
                >
                  <PlusCircle className="h-4 w-4" />
                  Donate Food
                </NavLink>
              )}
              {hasRole(Role.ADMIN) && (
                <NavLink
                  to="/admin"
                  onClick={() => setMobileMenuOpen(false)}
                  className={navLinkClass}
                >
                  <ShieldCheck className="h-4 w-4" />
                  Admin Console
                </NavLink>
              )}
            </nav>

            <div className="pt-3 border-t border-slate-100 space-y-2">
              <button
                type="button"
                onClick={handleToggleMode}
                className="w-full flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700"
              >
                {demoMode ? 'Switch to Live NestJS API' : 'Try Interactive Demo Mode'}
              </button>

              {isAuthenticated && user ? (
                <div className="flex items-center justify-between pt-1">
                  <Link
                    to="/profile"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center gap-2 text-sm font-semibold text-slate-800"
                  >
                    <UserIcon className="h-4 w-4 text-emerald-600" />
                    {user.name} <RoleBadge role={user.role} />
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Logout
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    to="/auth"
                    onClick={() => setMobileMenuOpen(false)}
                    className="rounded-xl border border-slate-300 py-2 text-center text-sm font-semibold text-slate-700"
                  >
                    Login
                  </Link>
                  <Link
                    to="/auth?tab=register"
                    onClick={() => setMobileMenuOpen(false)}
                    className="rounded-xl bg-emerald-600 py-2 text-center text-sm font-semibold text-white"
                  >
                    Register
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1">
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white mt-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <Sprout className="h-4 w-4 text-emerald-600" />
            <span className="font-semibold text-slate-700">HarvestBridge</span>
            <span>· Food Surplus Redistribution Platform</span>
          </div>
          <div className="flex items-center gap-4">
            <span>UN SDG 2: Zero Hunger</span>
            <span>·</span>
            <span>UN SDG 12: Responsible Consumption</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
