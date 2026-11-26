'use client';

import { ReactNode } from 'react';
import clsx from 'clsx';

interface GlassCardProps {
  children: ReactNode;
  className?: string;
  highlight?: boolean;
}

export default function GlassCard({ children, className, highlight }: GlassCardProps) {
  return (
    <div
      className={clsx(
        'rounded-2xl border p-6 transition-all duration-300',
        'bg-white/60 dark:bg-charcoal/40 backdrop-blur-md',
        'shadow-sm hover:shadow-lg',
        highlight
          ? 'border-gold/50 ring-2 ring-gold/20 shadow-gold/10'
          : 'border-sage/20 dark:border-sage/10',
        className
      )}
    >
      {children}
    </div>
  );
}
