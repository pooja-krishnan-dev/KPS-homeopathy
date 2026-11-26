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
    <div className="min-h-screen bg-cream dark:bg-charcoal flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-sage/10 rounded-2xl mb-4">
            <Lock size={28} className="text-sage" />
          </div>
          <h1 className="font-heading text-2xl font-semibold text-charcoal dark:text-cream">
            Admin Login
          </h1>
          <p className="mt-2 text-sm text-charcoal/60 dark:text-cream/60">
            Multi Speciality Homeopathic Clinic
          </p>
        </div>

        <form onSubmit={handleLogin} className="bg-white/60 dark:bg-charcoal/60 backdrop-blur-sm rounded-2xl border border-sage/15 p-6 shadow-sm space-y-4">
          <div>
            <label htmlFor="password" className="block text-sm font-medium text-charcoal/80 dark:text-cream/80 mb-1.5">
              Password
            </label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-sage/20 bg-white/50 dark:bg-charcoal/50 text-charcoal dark:text-cream focus:outline-none focus:border-sage/60 focus:ring-2 focus:ring-sage/15 transition"
              placeholder="Enter admin password"
              autoComplete="current-password"
              required
            />
          </div>
          {error && (
            <p className="text-sm text-red-500 bg-red-50 dark:bg-red-900/20 px-3 py-2 rounded-lg">{error}</p>
          )}
          <button
            type="submit"
            disabled={loading || !password}
            className="w-full py-3 bg-sage text-white font-semibold rounded-xl hover:bg-sage/90 transition disabled:opacity-50 cursor-pointer"
          >
            {loading ? 'Logging in…' : 'Login'}
          </button>
        </form>

        <p className="mt-4 text-center text-xs text-charcoal/40 dark:text-cream/40">
          Default password: <code className="bg-sage/10 px-1 rounded">kps-admin-2024</code>
        </p>
      </div>
    </div>
  );
}
