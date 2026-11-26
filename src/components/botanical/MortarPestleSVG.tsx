'use client';

import { motion } from 'framer-motion';

/** Animated mortar and pestle botanical illustration */
export default function MortarPestleSVG({ className = '' }: { className?: string }) {
  return (
    <motion.svg
      width="100"
      height="100"
      viewBox="0 0 100 100"
      fill="none"
      className={className}
      initial={{ opacity: 0 }}
      animate={{ opacity: 0.25 }}
      transition={{ duration: 2 }}
    >
      {/* Mortar bowl */}
      <motion.path
        d="M20 50C20 50 25 80 50 80S80 50 80 50"
        stroke="#5B7B5E"
        strokeWidth="1.5"
        fill="none"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 2, ease: 'easeInOut' }}
      />
      {/* Rim */}
      <motion.path
        d="M15 50H85"
        stroke="#5B7B5E"
        strokeWidth="1.5"
        fill="none"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 1.5, delay: 0.5 }}
      />
      {/* Pestle */}
      <motion.path
        d="M55 45L70 20"
        stroke="#5B7B5E"
        strokeWidth="2"
        strokeLinecap="round"
        fill="none"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 1.5, delay: 1 }}
      />
      {/* Pestle head */}
      <motion.circle
        cx="72"
        cy="18"
        r="4"
        stroke="#5B7B5E"
        strokeWidth="1.5"
        fill="none"
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ duration: 0.5, delay: 2 }}
      />
      {/* Herb leaves inside */}
      <motion.path
        d="M40 60C42 55 48 52 50 56S55 55 52 60"
        stroke="#5B7B5E"
        strokeWidth="0.8"
        fill="none"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 1, delay: 2.5 }}
      />
    </motion.svg>
  );
}
