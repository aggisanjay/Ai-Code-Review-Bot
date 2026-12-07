'use client';

import React, { useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Activity } from 'lucide-react';
import { DashboardPanel } from './DashboardPanel';
import { SegmentedFilter } from '../ui/SegmentedFilter';
import { EmptyState } from '../ui/EmptyState';

export interface TrendPoint {
  date: string;
  reviewsCount: number;
  qnaCount: number;
  findingsCount: number;
}

export interface InteractiveTrendChartProps {
  data: TrendPoint[];
  title?: string;
  description?: string;
  delay?: number;
  height?: number;
}

type ChartMode = 'area' | 'bar';

export const DARK_CHART_TOOLTIP_STYLE: React.CSSProperties = {
  backgroundColor: '#0A1115',
  borderColor: 'rgba(255,255,255,0.12)',
  borderRadius: '12px',
  fontSize: '11px',
  color: '#F3F7F5',
  boxShadow: '0 12px 28px rgba(0, 0, 0, 0.45)',
  fontFamily: 'JetBrains Mono, monospace',
};

export function InteractiveTrendChart({
  data,
  title = 'Review & Q&A Activity',
  description = 'Daily pull request reviews, codebase Q&A queries, and persisted findings (UTC)',
  delay = 0,
  height = 240,
}: InteractiveTrendChartProps) {
  const [mode, setMode] = useState<ChartMode>('area');

  const normalized = data.map((d) => ({
    date: d.date,
    reviews: d.reviewsCount ?? 0,
    qna: d.qnaCount ?? 0,
    findings: d.findingsCount ?? 0,
  }));

  const hasAnyActivity = normalized.some((d) => d.reviews > 0 || d.qna > 0 || d.findings > 0);

  return (
    <DashboardPanel
      title={title}
      description={description}
      delay={delay}
      headerAction={
        <div className="flex items-center gap-2">
          <div className="hidden sm:flex items-center gap-2 text-[11px] font-mono mr-1">
            <span className="inline-flex items-center gap-1.5 text-[#34E5A5]">
              <span className="w-2 h-2 rounded-full bg-[#10B981]" /> Reviews
            </span>
            <span className="inline-flex items-center gap-1.5 text-[#4DA3FF]">
              <span className="w-2 h-2 rounded-full bg-[#4DA3FF]" /> Q&A
            </span>
            <span className="inline-flex items-center gap-1.5 text-[#FFB454]">
              <span className="w-2 h-2 rounded-full bg-[#FFB454]" /> Findings
            </span>
          </div>
          <SegmentedFilter<ChartMode>
            layoutId="trend-chart-mode"
            ariaLabel="Chart visualization mode"
            value={mode}
            onChange={setMode}
            options={[
              { value: 'area', label: 'Area' },
              { value: 'bar', label: 'Bars' },
            ]}
          />
        </div>
      }
    >
      {normalized.length === 0 || !hasAnyActivity ? (
        <EmptyState
          icon={Activity}
          title="No daily activity yet"
          description="Activity trends will populate automatically as pull request reviews and Q&A queries are executed."
          className="py-10"
        />
      ) : (
        <div style={{ height }} className="w-full">
          <ResponsiveContainer width="100%" height="100%">
            {mode === 'area' ? (
              <AreaChart data={normalized} margin={{ left: -18, right: 8, top: 8, bottom: 0 }}>
                <defs>
                  <linearGradient id="rfGradRev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#10B981" stopOpacity={0.38} />
                    <stop offset="100%" stopColor="#10B981" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="rfGradQna" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#4DA3FF" stopOpacity={0.28} />
                    <stop offset="100%" stopColor="#4DA3FF" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke="rgba(255,255,255,0.06)" />
                <XAxis
                  dataKey="date"
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontSize: 11, fill: '#9AA7A1' }}
                />
                <YAxis
                  allowDecimals={false}
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontSize: 11, fill: '#9AA7A1' }}
                />
                <Tooltip contentStyle={DARK_CHART_TOOLTIP_STYLE} cursor={{ stroke: 'rgba(255,255,255,0.16)' }} />
                <Area
                  type="monotone"
                  dataKey="reviews"
                  name="PR Reviews"
                  stroke="#10B981"
                  strokeWidth={2.2}
                  fill="url(#rfGradRev)"
                />
                <Area
                  type="monotone"
                  dataKey="qna"
                  name="Q&A Queries"
                  stroke="#4DA3FF"
                  strokeWidth={2}
                  fill="url(#rfGradQna)"
                />
                <Area
                  type="monotone"
                  dataKey="findings"
                  name="Findings"
                  stroke="#FFB454"
                  strokeWidth={1.75}
                  fillOpacity={0}
                />
              </AreaChart>
            ) : (
              <BarChart data={normalized} margin={{ left: -18, right: 8, top: 8, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke="rgba(255,255,255,0.06)" />
                <XAxis
                  dataKey="date"
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontSize: 11, fill: '#9AA7A1' }}
                />
                <YAxis
                  allowDecimals={false}
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontSize: 11, fill: '#9AA7A1' }}
                />
                <Tooltip contentStyle={DARK_CHART_TOOLTIP_STYLE} cursor={{ fill: 'rgba(255,255,255,0.04)' }} />
                <Bar dataKey="reviews" name="PR Reviews" fill="#10B981" radius={[5, 5, 0, 0]} maxBarSize={22} />
                <Bar dataKey="qna" name="Q&A Queries" fill="#4DA3FF" radius={[5, 5, 0, 0]} maxBarSize={22} />
                <Bar dataKey="findings" name="Findings" fill="#FFB454" radius={[5, 5, 0, 0]} maxBarSize={22} />
              </BarChart>
            )}
          </ResponsiveContainer>
        </div>
      )}
    </DashboardPanel>
  );
}
