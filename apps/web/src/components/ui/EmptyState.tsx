'use client';

import React from 'react';
import Link from 'next/link';
import { LucideIcon } from 'lucide-react';

export interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  actionLabel?: string;
  actionHref?: string;
  onAction?: () => void;
  className?: string;
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  actionLabel,
  actionHref,
  onAction,
  className = '',
}: EmptyStateProps) {
  return (
    <div
      className={`py-12 px-6 text-center border border-dashed border-[rgba(255,255,255,0.10)] rounded-2xl bg-[#04070A]/80 ${className}`}
    >
      <div className="w-11 h-11 rounded-xl bg-[#0A1115] border border-[rgba(255,255,255,0.09)] flex items-center justify-center mx-auto mb-3.5 text-[#34E5A5]">
        <Icon className="w-5 h-5" aria-hidden="true" />
      </div>
      <h4 className="text-sm font-bold text-[#F3F7F5] font-display">{title}</h4>
      <p className="text-xs text-[#9AA7A1] max-w-md mx-auto mt-1.5 leading-relaxed font-mono">
        {description}
      </p>
      {actionLabel && actionHref && (
        <Link
          href={actionHref}
          className="mt-5 inline-flex items-center gap-2 px-4 py-2 rounded-xl btn-primary text-xs font-semibold"
        >
          <span>{actionLabel}</span>
        </Link>
      )}
      {actionLabel && onAction && !actionHref && (
        <button
          type="button"
          onClick={onAction}
          className="mt-5 inline-flex items-center gap-2 px-4 py-2 rounded-xl btn-primary text-xs font-semibold"
        >
          <span>{actionLabel}</span>
        </button>
      )}
    </div>
  );
}
