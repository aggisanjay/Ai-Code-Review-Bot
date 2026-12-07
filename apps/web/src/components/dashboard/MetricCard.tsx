'use client';

import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { LucideIcon } from 'lucide-react';
import { AnimatedCounter } from '../ui/AnimatedCounter';

export type MetricAccent = 'emerald' | 'mint' | 'critical' | 'warning' | 'info' | 'purple';

const ACCENT_MAP: Record<MetricAccent, { iconText: string; iconBg: string; iconBorder: string; badge: string }> = {
  emerald: {
    iconText: 'text-[#10B981]',
    iconBg: 'bg-[rgba(16,185,129,0.12)]',
    iconBorder: 'border-[rgba(16,185,129,0.28)]',
    badge: 'text-[#34E5A5] bg-[rgba(52,229,165,0.10)] border-[rgba(52,229,165,0.24)]',
  },
  mint: {
    iconText: 'text-[#34E5A5]',
    iconBg: 'bg-[rgba(52,229,165,0.12)]',
    iconBorder: 'border-[rgba(52,229,165,0.28)]',
    badge: 'text-[#34E5A5] bg-[rgba(52,229,165,0.10)] border-[rgba(52,229,165,0.24)]',
  },
  critical: {
    iconText: 'text-[#FF6B7A]',
    iconBg: 'bg-[rgba(255,107,122,0.12)]',
    iconBorder: 'border-[rgba(255,107,122,0.28)]',
    badge: 'text-[#FF6B7A] bg-[rgba(255,107,122,0.10)] border-[rgba(255,107,122,0.24)]',
  },
  warning: {
    iconText: 'text-[#FFB454]',
    iconBg: 'bg-[rgba(255,180,84,0.12)]',
    iconBorder: 'border-[rgba(255,180,84,0.28)]',
    badge: 'text-[#FFB454] bg-[rgba(255,180,84,0.10)] border-[rgba(255,180,84,0.24)]',
  },
  info: {
    iconText: 'text-[#4DA3FF]',
    iconBg: 'bg-[rgba(77,163,255,0.12)]',
    iconBorder: 'border-[rgba(77,163,255,0.28)]',
    badge: 'text-[#4DA3FF] bg-[rgba(77,163,255,0.10)] border-[rgba(77,163,255,0.24)]',
  },
  purple: {
    iconText: 'text-[#8B5CF6]',
    iconBg: 'bg-[rgba(139,92,246,0.12)]',
    iconBorder: 'border-[rgba(139,92,246,0.28)]',
    badge: 'text-[#8B5CF6] bg-[rgba(139,92,246,0.10)] border-[rgba(139,92,246,0.24)]',
  },
};

export interface MetricCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  footerLeft?: React.ReactNode;
  footerRight?: React.ReactNode;
  icon: LucideIcon;
  accent?: MetricAccent;
  delay?: number;
  animateValue?: boolean;
  className?: string;
}

export function MetricCard({
  title,
  value,
  subtitle,
  footerLeft,
  footerRight,
  icon: Icon,
  accent = 'mint',
  delay = 0,
  animateValue = true,
  className = '',
}: MetricCardProps) {
  const reduceMotion = useReducedMotion();
  const palette = ACCENT_MAP[accent];

  return (
    <motion.div
      initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, delay, ease: 'easeOut' }}
      className={`p-5 rounded-2xl bg-[#0A1115] border border-[rgba(255,255,255,0.09)] hover:border-[rgba(52,229,165,0.28)] transition-colors flex flex-col justify-between shadow-sm ${className}`}
    >
      <div>
        <div className="flex items-center justify-between gap-2 mb-3">
          <span className="text-xs font-semibold text-[#9AA7A1]">{title}</span>
          <div
            className={`w-8 h-8 rounded-xl ${palette.iconBg} border ${palette.iconBorder} flex items-center justify-center shrink-0`}
          >
            <Icon className={`w-4 h-4 ${palette.iconText}`} aria-hidden="true" />
          </div>
        </div>

        <div className="text-2xl sm:text-3xl font-bold text-[#F3F7F5] font-mono tracking-tight">
          {animateValue ? <AnimatedCounter value={value} /> : String(value)}
        </div>
      </div>

      {(subtitle || footerLeft || footerRight) && (
        <div className="mt-3.5 pt-3 border-t border-[rgba(255,255,255,0.06)] flex items-center justify-between gap-2 text-[11px] font-mono text-[#9AA7A1]">
          {subtitle ? (
            <span className={`px-2 py-0.5 rounded-full border text-[10px] font-semibold truncate ${palette.badge}`}>
              {subtitle}
            </span>
          ) : (
            <span className="truncate">{footerLeft}</span>
          )}
          {footerRight && <span className="shrink-0">{footerRight}</span>}
        </div>
      )}
    </motion.div>
  );
}
