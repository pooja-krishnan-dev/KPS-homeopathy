'use client';

import { useState } from 'react';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import MobileBottomBar from '@/components/layout/MobileBottomBar';
import Button from '@/components/ui/Button';
import { TokenBooking } from '@/lib/types';
import { Search, Phone, Clock, User, ArrowRight } from 'lucide-react';
import Link from 'next/link';

export default function TokenLookupPage() {
  const [query, setQuery] = useState('');
  const [tokens, setTokens] = useState<TokenBooking[]>([]);
  const [searched, setSearched] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;

    setLoading(true);
    setSearched(true);
    try {
      const res = await fetch(`/api/tokens?query=${encodeURIComponent(query.trim())}`);
      const data = await res.json();
      setTokens(data.tokens || []);
    } catch {
      setTokens([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-mint dark:bg-slate-950 py-12 px-4">
        <div className="max-w-xl mx-auto">
          <div className="text-center mb-8">
            <span className="text-xs font-bold uppercase tracking-wider text-primary dark:text-teal-400">
              Token Status
            </span>
            <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-slate-dark dark:text-slate-50 mt-1">
              Find Your Consultation Token
            </h1>
            <p className="mt-2 text-xs sm:text-sm text-slate-muted dark:text-slate-400">
              Enter your 10-digit mobile number or token number to track your position in queue.
            </p>
          </div>

          <form onSubmit={handleSearch} className="flex gap-2 mb-8">
            <div className="relative flex-1">
              <Phone size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                required
                value={query}
                onChange={e => setQuery(e.target.value)}
                placeholder="Enter 10-digit phone number or token #"
                className="w-full pl-10 pr-4 py-3 rounded-2xl border border-subtle dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-slate-dark dark:text-slate-100 focus:outline-none focus:border-primary shadow-xs"
              />
            </div>
            <Button variant="accent" size="md" type="submit" disabled={loading}>
              <Search size={16} />
              <span>{loading ? 'Searching…' : 'Find Token'}</span>
            </Button>
          </form>

          {searched && (
            <div className="space-y-3">
              {tokens.length === 0 ? (
                <div className="p-8 text-center bg-white dark:bg-slate-900 rounded-3xl border border-subtle dark:border-slate-800 text-xs sm:text-sm text-slate-muted dark:text-slate-400">
                  No active tokens found for &ldquo;{query}&rdquo;.
                  <div className="mt-4">
                    <Link
                      href="/book-token"
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-white text-xs font-bold"
                    >
                      <span>Book a New Token</span>
                      <ArrowRight size={14} />
                    </Link>
                  </div>
                </div>
              ) : (
                tokens.map(token => (
                  <Link
                    key={token.id}
                    href={`/token/${token.id}`}
                    className="block p-5 rounded-2xl bg-white dark:bg-slate-900 border border-subtle dark:border-slate-800 hover:border-primary transition shadow-xs group"
                  >
                    <div className="flex items-center justify-between">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-heading font-extrabold text-xl text-primary dark:text-teal-400">
                            Token #{token.token_number}
                          </span>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                            token.status === 'serving'
                              ? 'bg-emerald-100 text-emerald-800'
                              : token.status === 'booked'
                              ? 'bg-blue-100 text-blue-800'
                              : 'bg-slate-100 text-slate-600'
                          }`}>
                            {token.status}
                          </span>
                        </div>
                        <p className="text-xs font-semibold text-slate-dark dark:text-slate-200">
                          {token.patient_name} · {token.doctor_name}
                        </p>
                        <p className="text-[11px] text-slate-muted dark:text-slate-400">
                          {token.date} · {token.session === 'morning' ? 'Morning 9:30-1:30' : 'Evening 3:30-7:30'} · Est: {token.estimated_time}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 text-xs font-bold text-primary group-hover:translate-x-1 transition-transform">
                        <span>Track Queue</span>
                        <ArrowRight size={16} />
                      </div>
                    </div>
                  </Link>
                ))
              )}
            </div>
          )}
        </div>
      </main>
      <Footer />
      <MobileBottomBar />
    </>
  );
}
