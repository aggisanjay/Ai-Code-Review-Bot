'use client';

import React from 'react';

export interface LoadingSkeletonProps {
  variant?: 'card' | 'chart' | 'table' | 'row';
  count?: number;
  className?: string;
}

export function LoadingSkeleton({
  variant = 'card',
  count = 1,
  className = '',
}: LoadingSkeletonProps) {
  const items = Array.from({ length: count });

  if (variant === 'chart') {
    return (
      <div
        aria-busy="true"
        aria-label="Loading chart"
        className={`rounded-2xl border border-[rgba(255,255,255,0.09)] bg-[#0A1115] p-5 space-y-4 animate-pulse ${className}`}
      >
        <div className="space-y-2">
          <div className="h-4 w-36 rounded-md bg-[rgba(255,255,255,0.06)]" />
          <div className="h-3 w-56 rounded-md bg-[rgba(255,255,255,0.04)]" />
        </div>
        <div className="h-52 w-full rounded-xl bg-[rgba(255,255,255,0.03)] border border-[rgba(255,255,255,0.05)]" />
      </div>
    );
  }

  if (variant === 'table') {
    return (
      <div
        aria-busy="true"
        aria-label="Loading table"
        className={`rounded-2xl border border-[rgba(255,255,255,0.09)] bg-[#0A1115] overflow-hidden animate-pulse ${className}`}
      >
        <div className="p-4 border-b border-[rgba(255,255,255,0.06)] bg-[#04070A] flex justify-between">
          <div className="h-3.5 w-32 rounded bg-[rgba(255,255,255,0.06)]" />
          <div className="h-3.5 w-24 rounded bg-[rgba(255,255,255,0.04)]" />
        </div>
        <div className="divide-y divide-[rgba(255,255,255,0.06)]">
          {items.map((_, idx) => (
            <div key={idx} className="p-4 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 flex-1">
                <div className="w-8 h-8 rounded-full bg-[rgba(255,255,255,0.06)] shrink-0" />
                <div className="space-y-2 flex-1 max-w-md">
                  <div className="h-3 w-28 rounded bg-[rgba(255,255,255,0.06)]" />
                  <div className="h-3.5 w-3/4 rounded bg-[rgba(255,255,255,0.05)]" />
                </div>
              </div>
              <div className="h-6 w-20 rounded-full bg-[rgba(255,255,255,0.06)]" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (variant === 'row') {
    return (
      <div className={`space-y-2.5 animate-pulse ${className}`} aria-busy="true">
        {items.map((_, idx) => (
          <div
            key={idx}
            className="h-12 rounded-xl bg-[#0A1115] border border-[rgba(255,255,255,0.07)]"
          />
        ))}
      </div>
    );
  }

  return (
    <>
      {items.map((_, idx) => (
        <div
          key={idx}
          aria-busy="true"
          aria-label="Loading metric"
          className={`p-5 rounded-2xl bg-[#0A1115] border border-[rgba(255,255,255,0.09)] animate-pulse space-y-4 ${className}`}
        >
          <div className="flex items-center justify-between">
            <div className="h-3 w-24 rounded bg-[rgba(255,255,255,0.06)]" />
            <div className="w-8 h-8 rounded-full bg-[rgba(255,255,255,0.06)]" />
          </div>
          <div className="h-8 w-20 rounded bg-[rgba(255,255,255,0.08)]" />
          <div className="pt-3 border-t border-[rgba(255,255,255,0.06)]">
            <div className="h-4 w-32 rounded-full bg-[rgba(255,255,255,0.05)]" />
          </div>
        </div>
      ))}
    </>
  );
}
