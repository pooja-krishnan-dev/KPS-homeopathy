'use client';

import { motion } from 'framer-motion';

/** Animated glass remedy vial illustration */
export default function VialSVG({ className = '' }: { className?: string }) {
  return (
    <motion.svg
      width="50"
      height="120"
      viewBox="0 0 50 120"
      fill="none"
      className={className}
      initial={{ opacity: 0 }}
      animate={{ opacity: 0.2 }}
      transition={{ duration: 2 }}
    >
      {/* Vial body */}
      <motion.path
        d="M15 30L15 95C15 105 20 110 25 110S35 105 35 95L35 30"
        stroke="#5B7B5E"
        strokeWidth="1.2"
        fill="none"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 2, ease: 'easeInOut' }}
      />
      {/* Neck */}
      <motion.path
        d="M18 30V15H32V30"
        stroke="#5B7B5E"
        strokeWidth="1.2"
        fill="none"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 1.5, delay: 0.5 }}
      />
      {/* Cork */}
      <motion.path
        d="M16 15H34V10C34 8 32 6 25 6S16 8 16 10V15Z"
        stroke="#5B7B5E"
        strokeWidth="1"
        fill="none"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 1, delay: 1.5 }}
      />
      {/* Liquid line */}
      <motion.path
        d="M17 70H33"
        stroke="#5B7B5E"
        strokeWidth="0.8"
        fill="none"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.8, delay: 2 }}
      />
      {/* Liquid fill indication */}
      <motion.path
        d="M17 70L17 95C17 103 20 108 25 108S33 103 33 95L33 70"
        stroke="#5B7B5E"
        strokeWidth="0.5"
        strokeDasharray="2 3"
        fill="none"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 1.5, delay: 2.5 }}
      />
    </motion.svg>
  );
}
