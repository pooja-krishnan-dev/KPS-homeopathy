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
        'rounded-2xl border p-6 transition-all duration-200',
        'bg-white dark:bg-slate-800/90',
        'shadow-sm hover:shadow-md hover:-translate-y-0.5',
        highlight
          ? 'border-primary/40 ring-2 ring-primary/15 shadow-md dark:border-teal-500/40 dark:ring-teal-500/20'
          : 'border-subtle dark:border-slate-700',
        className
      )}
    >
      {children}
    </div>
  );
}
