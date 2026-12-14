'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Lock } from 'lucide-react';

export default function AdminLoginPage() {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/admin/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      if (res.ok) {
        router.push('/admin/submissions');
      } else {
        setError('Invalid password. Please try again.');
      }
    } catch {
      setError('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 bg-teal-50 dark:bg-teal-950/70 border border-teal-200 dark:border-teal-800 rounded-2xl mb-4">
            <Lock size={26} className="text-primary dark:text-teal-400" />
          </div>
          <h1 className="font-heading text-2xl font-bold text-slate-dark dark:text-slate-100">
            Admin Portal
          </h1>
          <p className="mt-1.5 text-xs sm:text-sm text-slate-muted dark:text-slate-400">
            Multi Speciality Homeopathic Clinic
          </p>
        </div>

        <form onSubmit={handleLogin} className="bg-white dark:bg-slate-900 rounded-2xl border border-subtle dark:border-slate-800 p-6 sm:p-7 shadow-sm space-y-4">
          <div>
            <label htmlFor="password" className="block text-xs sm:text-sm font-semibold text-slate-dark dark:text-slate-200 mb-1.5">
              Admin Password
            </label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-subtle dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-dark dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition text-sm"
              placeholder="Enter password"
              autoComplete="current-password"
              required
            />
          </div>
          {error && (
            <p className="text-xs sm:text-sm text-rose-600 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 px-3 py-2 rounded-xl">
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={loading || !password}
            className="w-full py-2.5 bg-primary text-white text-sm font-bold rounded-xl hover:bg-primary-dark transition disabled:opacity-50 cursor-pointer shadow-xs"
          >
            {loading ? 'Verifying…' : 'Enter Dashboard'}
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-slate-muted dark:text-slate-400">
          Default password: <code className="bg-slate-200 dark:bg-slate-800 px-1.5 py-0.5 rounded text-slate-dark dark:text-slate-200 font-mono">kps-admin-2024</code>
        </p>
      </div>
    </div>
  );
}
