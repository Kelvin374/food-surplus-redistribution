import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  KeyRound,
  Mail,
  Phone,
  PlayCircle,
  Sprout,
  User as UserIcon,
  UserPlus,
} from 'lucide-react';
import {
  LoginFormValues,
  RegisterFormValues,
  loginSchema,
  registerSchema,
} from '@/schemas/validation';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { NormalizedApiError, Role } from '@/types/api';

export const AuthPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') === 'register' ? 'register' : 'login';
  const [serverError, setServerError] = useState<string | null>(null);

  const { login, register: registerAccount, demoLogin } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const loginForm = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const registerForm = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
      role: Role.RECEIVER,
      phone: '',
    },
  });

  const handleLoginSubmit = async (vals: LoginFormValues) => {
    setServerError(null);
    try {
      const user = await login(vals);
      showToast({
        variant: 'success',
        title: `Welcome back, ${user.name}`,
      });
      if (user.role === Role.ADMIN) navigate('/admin');
      else navigate('/listings');
    } catch (err) {
      const apiErr = err as NormalizedApiError;
      setServerError(apiErr.message);
    }
  };

  const handleRegisterSubmit = async (vals: RegisterFormValues) => {
    setServerError(null);
    try {
      const user = await registerAccount(vals);
      showToast({
        variant: 'success',
        title: 'Account Created',
        message: 'Complete your onboarding preferences to get started.',
      });
      if (user.role === Role.DONOR || user.role === Role.RECEIVER) {
        navigate('/profile');
      } else {
        navigate('/listings');
      }
    } catch (err) {
      const apiErr = err as NormalizedApiError;
      setServerError(apiErr.message);
      if (apiErr.fieldErrors) {
        Object.entries(apiErr.fieldErrors).forEach(([field, msgs]) => {
          if (msgs?.[0]) {
            registerForm.setError(field as keyof RegisterFormValues, {
              message: msgs[0],
            });
          }
        });
      }
    }
  };

  const handleDemoAccount = async (role: Role) => {
    setServerError(null);
    const u = await demoLogin(role);
    showToast({
      variant: 'success',
      title: `Demo Signed In: ${u.name}`,
      message: `Active role: ${u.role}`,
    });
    if (role === Role.ADMIN) navigate('/admin');
    else navigate('/listings');
  };

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-10">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Auth Card */}
        <div className="lg:col-span-7 rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm">
          <div className="flex items-center gap-2.5 mb-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white">
              <Sprout className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold text-slate-900">
                {activeTab === 'login' ? 'Sign in to HarvestBridge' : 'Create an Account'}
              </h1>
              <p className="text-xs text-slate-500">
                Food Surplus Redistribution Platform (JWT Authenticated)
              </p>
            </div>
          </div>

          {/* Tabs */}
          <div className="grid grid-cols-2 rounded-xl bg-slate-100 p-1 mb-6">
            <button
              type="button"
              onClick={() => {
                setServerError(null);
                setSearchParams({});
              }}
              className={`rounded-lg py-2 text-sm font-semibold transition-colors ${
                activeTab === 'login'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setServerError(null);
                setSearchParams({ tab: 'register' });
              }}
              className={`rounded-lg py-2 text-sm font-semibold transition-colors ${
                activeTab === 'register'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Register
            </button>
          </div>

          {serverError && (
            <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800">
              {serverError}
            </div>
          )}

          {activeTab === 'login' ? (
            <form
              onSubmit={loginForm.handleSubmit(handleLoginSubmit)}
              className="space-y-4"
            >
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    placeholder="you@organization.org"
                    {...loginForm.register('email')}
                    className="w-full rounded-xl border border-slate-300 pl-10 pr-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-200"
                  />
                </div>
                {loginForm.formState.errors.email && (
                  <p className="mt-1 text-xs text-rose-600">
                    {loginForm.formState.errors.email.message}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Password
                </label>
                <div className="relative">
                  <KeyRound className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    placeholder="••••••••"
                    {...loginForm.register('password')}
                    className="w-full rounded-xl border border-slate-300 pl-10 pr-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-200"
                  />
                </div>
                {loginForm.formState.errors.password && (
                  <p className="mt-1 text-xs text-rose-600">
                    {loginForm.formState.errors.password.message}
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={loginForm.formState.isSubmitting}
                className="w-full rounded-xl bg-emerald-600 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 shadow-sm disabled:opacity-60"
              >
                {loginForm.formState.isSubmitting ? 'Signing in...' : 'Sign In'}
              </button>
            </form>
          ) : (
            <form
              onSubmit={registerForm.handleSubmit(handleRegisterSubmit)}
              className="space-y-4"
            >
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Full Name *
                </label>
                <div className="relative">
                  <UserIcon className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Amara Ochieng"
                    {...registerForm.register('name')}
                    className="w-full rounded-xl border border-slate-300 pl-10 pr-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                {registerForm.formState.errors.name && (
                  <p className="mt-1 text-xs text-rose-600">
                    {registerForm.formState.errors.name.message}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Email *
                  </label>
                  <input
                    type="email"
                    placeholder="amara@bakery.org"
                    {...registerForm.register('email')}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
                  />
                  {registerForm.formState.errors.email && (
                    <p className="mt-1 text-xs text-rose-600">
                      {registerForm.formState.errors.email.message}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Phone (optional)
                  </label>
                  <div className="relative">
                    <Phone className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="tel"
                      placeholder="+254 712 345 678"
                      {...registerForm.register('phone')}
                      className="w-full rounded-xl border border-slate-300 pl-9 pr-3 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                  {registerForm.formState.errors.phone && (
                    <p className="mt-1 text-xs text-rose-600">
                      {registerForm.formState.errors.phone.message}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Account Role *
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { role: Role.RECEIVER, label: 'Receiver', desc: 'Food bank / shelter' },
                      { role: Role.DONOR, label: 'Donor', desc: 'Restaurant / store' },
                      { role: Role.VOLUNTEER, label: 'Volunteer', desc: 'Pickup courier' },
                    ] as const
                  ).map((item) => {
                    const selected = registerForm.watch('role') === item.role;
                    return (
                      <button
                        key={item.role}
                        type="button"
                        onClick={() => registerForm.setValue('role', item.role)}
                        className={`rounded-xl border p-2.5 text-left transition-colors ${
                          selected
                            ? 'border-emerald-600 bg-emerald-50'
                            : 'border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <p className="text-xs font-bold text-slate-900">{item.label}</p>
                        <p className="text-[11px] text-slate-500">{item.desc}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Password *
                </label>
                <input
                  type="password"
                  placeholder="Min 8 chars, 1 uppercase, 1 number"
                  {...registerForm.register('password')}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
                />
                {registerForm.formState.errors.password && (
                  <p className="mt-1 text-xs text-rose-600">
                    {registerForm.formState.errors.password.message}
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={registerForm.formState.isSubmitting}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 shadow-sm disabled:opacity-60"
              >
                <UserPlus className="h-4 w-4" />
                {registerForm.formState.isSubmitting
                  ? 'Creating Account...'
                  : 'Create Account'}
              </button>
            </form>
          )}
        </div>

        {/* Interactive Demo Accounts Panel */}
        <div className="lg:col-span-5 rounded-3xl border border-emerald-200 bg-gradient-to-br from-emerald-50 to-white p-6 space-y-4 shadow-sm">
          <div className="flex items-center gap-2 text-emerald-800">
            <PlayCircle className="h-5 w-5" />
            <h2 className="text-base font-bold">Instant Role Sandbox (Demo Mode)</h2>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            Testing the UI without a running NestJS + PostGIS server? Sign into any role
            below with pre-populated listings, claims, impact charts, and moderation queues.
          </p>

          <div className="space-y-2.5">
            {[
              {
                role: Role.DONOR,
                name: 'Amara Ochieng (Donor)',
                desc: 'Create/edit listings, recurring crons, confirm & complete claims, view donor impact.',
              },
              {
                role: Role.RECEIVER,
                name: 'David Kamau (Receiver)',
                desc: 'Filter nearby food on map, submit claims, receive pickup codes, leave reviews.',
              },
              {
                role: Role.VOLUNTEER,
                name: 'Grace Wanjiku (Volunteer)',
                desc: 'Coordinate food rescue pickups and manage active claims.',
              },
              {
                role: Role.ADMIN,
                name: 'Dr. Samuel Njoroge (Admin)',
                desc: 'Approve/reject organizations, resolve safety reports, manage users & metrics.',
              },
            ].map((demo) => (
              <button
                key={demo.role}
                type="button"
                onClick={() => handleDemoAccount(demo.role)}
                className="w-full text-left rounded-2xl border border-emerald-200 bg-white p-3.5 hover:border-emerald-400 hover:shadow-sm transition-all"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-slate-900">{demo.name}</span>
                  <span className="rounded-md bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                    {demo.role}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-600">{demo.desc}</p>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
