'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Lock, Mail, ArrowLeft, ShieldAlert } from 'lucide-react';

function AdminLoginForm() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const searchParams = useSearchParams();
  const expired = searchParams.get('expired') === '1';

  useEffect(() => {
    fetch('/api/admin/auth', { credentials: 'same-origin' })
      .then(res => {
        if (res.ok) router.replace('/admin/dashboard');
      })
      .catch(() => {});
  }, [router]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/admin/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (res.ok) {
        router.push('/admin/dashboard');
      } else {
        setError(data.error || 'Invalid credentials. Please try again.');
      }
    } catch {
      setError('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="mb-4">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
          >
            <ArrowLeft size={14} /> Back to Clinic Website
          </Link>
        </div>

        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-14 h-14 bg-teal-50 dark:bg-teal-950/70 border border-teal-200 dark:border-teal-800 rounded-2xl mb-3">
            <Lock size={26} className="text-primary dark:text-teal-400" />
          </div>
          <h1 className="font-heading text-2xl font-bold text-slate-dark dark:text-slate-100">
            Clinic Staff Portal
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-muted dark:text-slate-400">
            Multi Speciality Homeopathic Clinic · Puthiyatta, Kanhangad
          </p>
        </div>

        {expired && !error && (
          <div className="mb-4 flex items-center gap-2 text-xs sm:text-sm text-amber-800 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 px-3.5 py-2.5 rounded-xl">
            <ShieldAlert size={16} className="shrink-0" />
            <span>Your session expired after 30 minutes of inactivity. Please sign in again.</span>
          </div>
        )}

        <form
          onSubmit={handleLogin}
          className="bg-white dark:bg-slate-900 rounded-2xl border border-subtle dark:border-slate-800 p-6 sm:p-7 shadow-sm space-y-4"
        >
          <div>
            <label
              htmlFor="email"
              className="block text-xs sm:text-sm font-semibold text-slate-dark dark:text-slate-200 mb-1.5"
            >
              Staff Email
            </label>
            <div className="relative">
              <Mail size={16} className="absolute left-3.5 top-3 text-slate-400" />
              <input
                id="email"
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-subtle dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-dark dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition text-sm"
                placeholder="owner@kpsclinic.com"
                autoComplete="email"
                required
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="password"
              className="block text-xs sm:text-sm font-semibold text-slate-dark dark:text-slate-200 mb-1.5"
            >
              Password
            </label>
            <div className="relative">
              <Lock size={16} className="absolute left-3.5 top-3 text-slate-400" />
              <input
                id="password"
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-subtle dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-dark dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition text-sm"
                placeholder="Enter staff password"
                autoComplete="current-password"
                required
              />
            </div>
          </div>

          {error && (
            <p className="text-xs sm:text-sm text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 px-3.5 py-2.5 rounded-xl">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading || !email || !password}
            className="w-full py-2.5 bg-primary text-white text-sm font-bold rounded-xl hover:bg-primary-dark transition disabled:opacity-50 cursor-pointer shadow-xs"
          >
            {loading ? 'Signing in…' : 'Sign In to Admin Panel'}
          </button>

          <p className="text-[11px] text-center text-slate-muted dark:text-slate-400 pt-1">
            Staff accounts are provisioned by the Clinic Owner. No public registration.
          </p>
        </form>
      </div>
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center">
          <div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full" />
        </div>
      }
    >
      <AdminLoginForm />
    </Suspense>
  );
}
