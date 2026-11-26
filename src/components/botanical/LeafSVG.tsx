'use client';

import { motion } from 'framer-motion';

/** Animated botanical leaf — used in hero and section decorations */
export default function LeafSVG({ className = '' }: { className?: string }) {
  return (
    <motion.svg
      width="120"
      height="160"
      viewBox="0 0 120 160"
      fill="none"
      className={className}
      initial={{ pathLength: 0, opacity: 0 }}
      animate={{ pathLength: 1, opacity: 0.3 }}
      transition={{ duration: 3, ease: 'easeInOut' }}
    >
      <motion.path
        d="M60 10C40 40 15 60 15 100c0 25 20 45 45 45s45-20 45-45c0-40-25-60-45-90z"
        stroke="#5B7B5E"
        strokeWidth="1.5"
        fill="none"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 2.5, ease: 'easeInOut' }}
      />
      {/* Central vein */}
      <motion.path
        d="M60 30v110"
        stroke="#5B7B5E"
        strokeWidth="1"
        fill="none"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 2, delay: 0.5 }}
      />
      {/* Side veins */}
      {[50, 70, 90, 110].map((y, i) => (
        <motion.path
          key={i}
          d={`M60 ${y}C${45 - i * 3} ${y - 10} ${35 - i * 2} ${y - 5} ${30 + i * 2} ${y + 5}`}
          stroke="#5B7B5E"
          strokeWidth="0.8"
          fill="none"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 1.5, delay: 1 + i * 0.3 }}
        />
      ))}
      {[50, 70, 90, 110].map((y, i) => (
        <motion.path
          key={`r-${i}`}
          d={`M60 ${y}C${75 + i * 3} ${y - 10} ${85 + i * 2} ${y - 5} ${90 - i * 2} ${y + 5}`}
          stroke="#5B7B5E"
          strokeWidth="0.8"
          fill="none"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 1.5, delay: 1.2 + i * 0.3 }}
        />
      ))}
    </motion.svg>
  );
}
