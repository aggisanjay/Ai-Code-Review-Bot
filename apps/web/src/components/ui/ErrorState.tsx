'use client';

import React from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';

export interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
  className?: string;
}

export function ErrorState({
  title = 'Unable to load data',
  message,
  onRetry,
  className = '',
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className={`p-5 rounded-2xl bg-[rgba(255,107,122,0.06)] border border-[rgba(255,107,122,0.28)] flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${className}`}
    >
      <div className="flex items-start gap-3">
        <AlertCircle className="w-5 h-5 text-[#FF6B7A] shrink-0 mt-0.5" aria-hidden="true" />
        <div>
          <h4 className="text-xs font-bold text-[#F3F7F5] font-display">{title}</h4>
          <p className="text-xs text-[#FF6B7A] font-mono mt-0.5">{message}</p>
        </div>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0A1115] border border-[rgba(255,255,255,0.12)] hover:border-[rgba(52,229,165,0.35)] text-xs font-mono font-semibold text-[#F3F7F5] transition-colors shrink-0"
        >
          <RefreshCw className="w-3.5 h-3.5 text-[#34E5A5]" />
          <span>Retry</span>
        </button>
      )}
    </div>
  );
}
