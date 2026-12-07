'use client';

import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  count?: number;
}

export interface SegmentedFilterProps<T extends string> {
  options: SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  layoutId?: string;
  ariaLabel?: string;
  className?: string;
}

export function SegmentedFilter<T extends string>({
  options,
  value,
  onChange,
  layoutId = 'segmented-filter-pill',
  ariaLabel = 'Filter options',
  className = '',
}: SegmentedFilterProps<T>) {
  const reduceMotion = useReducedMotion();

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={`inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#04070A] border border-[rgba(255,255,255,0.09)] ${className}`}
    >
      {options.map((opt) => {
        const isActive = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(opt.value)}
            className={`relative px-3 py-1.5 rounded-lg text-[11px] font-mono font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#34E5A5] ${
              isActive ? 'text-[#34E5A5]' : 'text-[#9AA7A1] hover:text-[#F3F7F5]'
            }`}
          >
            {isActive && (
              <motion.span
                layoutId={reduceMotion ? undefined : layoutId}
                transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                className="absolute inset-0 rounded-lg bg-[rgba(52,229,165,0.12)] border border-[rgba(52,229,165,0.28)]"
                aria-hidden="true"
              />
            )}
            <span className="relative z-10 inline-flex items-center gap-1.5">
              <span>{opt.label}</span>
              {typeof opt.count === 'number' && (
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                    isActive
                      ? 'bg-[rgba(52,229,165,0.20)] text-[#34E5A5]'
                      : 'bg-[rgba(255,255,255,0.05)] text-[#9AA7A1]'
                  }`}
                >
                  {opt.count}
                </span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}
