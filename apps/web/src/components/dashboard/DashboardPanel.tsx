'use client';

import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';

export interface DashboardPanelProps {
  title: string;
  description?: string;
  badge?: React.ReactNode;
  headerAction?: React.ReactNode;
  children: React.ReactNode;
  delay?: number;
  className?: string;
  noPadding?: boolean;
}

export function DashboardPanel({
  title,
  description,
  badge,
  headerAction,
  children,
  delay = 0,
  className = '',
  noPadding = false,
}: DashboardPanelProps) {
  const reduceMotion = useReducedMotion();

  return (
    <motion.section
      initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay, ease: 'easeOut' }}
      className={`rounded-2xl border border-[rgba(255,255,255,0.09)] bg-[#0A1115] shadow-sm flex flex-col ${
        noPadding ? 'overflow-hidden' : 'p-5 sm:p-6'
      } ${className}`}
    >
      <div
        className={`flex flex-wrap items-start justify-between gap-3 ${
          noPadding ? 'px-5 sm:px-6 py-4 border-b border-[rgba(255,255,255,0.06)] bg-[#04070A]/60' : 'mb-4'
        }`}
      >
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-bold text-[#F3F7F5] font-display tracking-tight">{title}</h3>
            {badge}
          </div>
          {description && <p className="text-xs text-[#9AA7A1] mt-0.5">{description}</p>}
        </div>
        {headerAction && <div className="shrink-0">{headerAction}</div>}
      </div>

      <div className="flex-1">{children}</div>
    </motion.section>
  );
}
