'use client';

import { motion } from 'framer-motion';

/** Animated herb sprig line art */
export default function HerbSprigSVG({ className = '' }: { className?: string }) {
  return (
    <motion.svg
      width="80"
      height="140"
      viewBox="0 0 80 140"
      fill="none"
      className={className}
      initial={{ opacity: 0 }}
      animate={{ opacity: 0.2 }}
      transition={{ duration: 2 }}
    >
      {/* Main stem */}
      <motion.path
        d="M40 130C40 130 42 80 40 10"
        stroke="#5B7B5E"
        strokeWidth="1.2"
        fill="none"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 2, ease: 'easeInOut' }}
      />
      {/* Left leaves */}
      {[30, 50, 70, 90].map((y, i) => (
        <motion.path
          key={`l-${i}`}
          d={`M40 ${y}C30 ${y - 12} 20 ${y - 8} 18 ${y - 2}C20 ${y + 2} 30 ${y + 2} 40 ${y}`}
          stroke="#5B7B5E"
          strokeWidth="0.8"
          fill="none"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 1.2, delay: 0.8 + i * 0.3 }}
        />
      ))}
      {/* Right leaves */}
      {[40, 60, 80, 100].map((y, i) => (
        <motion.path
          key={`r-${i}`}
          d={`M40 ${y}C50 ${y - 12} 60 ${y - 8} 62 ${y - 2}C60 ${y + 2} 50 ${y + 2} 40 ${y}`}
          stroke="#5B7B5E"
          strokeWidth="0.8"
          fill="none"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 1.2, delay: 1 + i * 0.3 }}
        />
      ))}
    </motion.svg>
  );
}
