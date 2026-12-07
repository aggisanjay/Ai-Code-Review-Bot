'use client';

import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Info,
  Loader2,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from 'lucide-react';

export type RiskLevel = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' | 'SAFE' | 'NOT_REVIEWED';
export type JobStatus =
  | 'QUEUED'
  | 'FETCHING_DIFF'
  | 'ANALYZING'
  | 'VALIDATING'
  | 'PUBLISHING'
  | 'COMPLETED'
  | 'FAILED'
  | 'SUPERSEDED';

export interface ReviewStatusBadgeProps {
  variant: 'risk' | 'status';
  value: string | null | undefined;
  prefix?: string;
  className?: string;
}

export function ReviewStatusBadge({
  variant,
  value,
  prefix,
  className = '',
}: ReviewStatusBadgeProps) {
  if (variant === 'risk') {
    const normalized = (value || 'NOT_REVIEWED').toUpperCase() as RiskLevel;
    const config: Record<
      RiskLevel,
      { label: string; style: string; Icon: React.ComponentType<{ className?: string }> }
    > = {
      CRITICAL: {
        label: 'CRITICAL',
        style: 'bg-[rgba(255,107,122,0.12)] text-[#FF6B7A] border-[rgba(255,107,122,0.32)]',
        Icon: ShieldAlert,
      },
      HIGH: {
        label: 'HIGH',
        style: 'bg-[rgba(255,180,84,0.12)] text-[#FFB454] border-[rgba(255,180,84,0.32)]',
        Icon: AlertTriangle,
      },
      MEDIUM: {
        label: 'MEDIUM',
        style: 'bg-[rgba(77,163,255,0.12)] text-[#4DA3FF] border-[rgba(77,163,255,0.32)]',
        Icon: Info,
      },
      LOW: {
        label: 'LOW',
        style: 'bg-[rgba(52,229,165,0.10)] text-[#34E5A5] border-[rgba(52,229,165,0.28)]',
        Icon: ShieldCheck,
      },
      SAFE: {
        label: 'SAFE',
        style: 'bg-[rgba(16,185,129,0.12)] text-[#34E5A5] border-[rgba(52,229,165,0.30)]',
        Icon: CheckCircle2,
      },
      NOT_REVIEWED: {
        label: 'NOT REVIEWED',
        style: 'bg-[rgba(255,255,255,0.04)] text-[#9AA7A1] border-[rgba(255,255,255,0.12)]',
        Icon: Clock,
      },
    };

    const item = config[normalized] || config.NOT_REVIEWED;
    const Icon = item.Icon;

    return (
      <span
        className={`inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-0.5 rounded-full font-mono border ${item.style} ${className}`}
      >
        <Icon className="w-3 h-3 shrink-0" aria-hidden="true" />
        <span>{prefix ? `${prefix}: ${item.label}` : item.label}</span>
      </span>
    );
  }

  const normalizedStatus = (value || 'QUEUED').toUpperCase() as JobStatus;
  const isCompleted = normalizedStatus === 'COMPLETED';
  const isFailed = normalizedStatus === 'FAILED' || normalizedStatus === 'SUPERSEDED';
  const isQueued = normalizedStatus === 'QUEUED';

  const statusStyle = isCompleted
    ? 'bg-[rgba(16,185,129,0.12)] text-[#34E5A5] border-[rgba(52,229,165,0.28)]'
    : isFailed
    ? 'bg-[rgba(255,107,122,0.12)] text-[#FF6B7A] border-[rgba(255,107,122,0.32)]'
    : isQueued
    ? 'bg-[rgba(255,255,255,0.04)] text-[#9AA7A1] border-[rgba(255,255,255,0.12)]'
    : 'bg-[rgba(255,180,84,0.12)] text-[#FFB454] border-[rgba(255,180,84,0.32)]';

  const StatusIcon = isCompleted
    ? CheckCircle2
    : isFailed
    ? XCircle
    : isQueued
    ? Clock
    : Loader2;

  return (
    <span
      className={`inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-0.5 rounded-full font-mono border ${statusStyle} ${className}`}
    >
      <StatusIcon
        className={`w-3 h-3 shrink-0 ${!isCompleted && !isFailed && !isQueued ? 'animate-spin' : ''}`}
        aria-hidden="true"
      />
      <span>{normalizedStatus.replace(/_/g, ' ')}</span>
    </span>
  );
}
