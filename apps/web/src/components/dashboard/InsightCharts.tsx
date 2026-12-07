'use client';

import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Layers } from 'lucide-react';
import { DashboardPanel } from './DashboardPanel';
import { DARK_CHART_TOOLTIP_STYLE, InteractiveTrendChart, TrendPoint } from './InteractiveTrendChart';
import { SeverityDonut, SeverityDistribution } from './SeverityDonut';
import { EmptyState } from '../ui/EmptyState';

export interface CategoryDistribution {
  SECURITY?: number;
  CORRECTNESS?: number;
  PERFORMANCE?: number;
  TESTING?: number;
  MAINTAINABILITY?: number;
  ARCHITECTURE?: number;
}

export interface AnalyticsOverviewData {
  reviewsTrend?: TrendPoint[];
  severityDistribution?: SeverityDistribution;
  categoryDistribution?: CategoryDistribution;
}

const PILLARS = [
  { key: 'SECURITY', name: 'Security', color: '#FF6B7A' },
  { key: 'CORRECTNESS', name: 'Correctness', color: '#10B981' },
  { key: 'PERFORMANCE', name: 'Performance', color: '#FFB454' },
  { key: 'TESTING', name: 'Testing', color: '#4DA3FF' },
  { key: 'MAINTAINABILITY', name: 'Maintainability', color: '#8B5CF6' },
  { key: 'ARCHITECTURE', name: 'Architecture', color: '#34E5A5' },
] as const;

export function InsightCharts({ analytics }: { analytics: AnalyticsOverviewData | null }) {
  const trend = analytics?.reviewsTrend || [];
  const categories = analytics?.categoryDistribution || {};

  const pillarData = PILLARS.map((p) => ({
    ...p,
    count: categories[p.key] || 0,
  }));
  const pillarTotal = pillarData.reduce((sum, item) => sum + item.count, 0);

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
      <div className="lg:col-span-2">
        <InteractiveTrendChart data={trend} delay={0} />
      </div>

      <SeverityDonut distribution={analytics?.severityDistribution} delay={0.06} />

      <div className="lg:col-span-3">
        <DashboardPanel
          title="Code Quality Category Distribution"
          description="Findings grouped across Security, Correctness, Performance, Testing, Maintainability, and Architecture"
          delay={0.12}
          badge={
            <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[rgba(255,255,255,0.04)] border border-[rgba(255,255,255,0.09)] text-[#9AA7A1]">
              {pillarTotal} total
            </span>
          }
        >
          {pillarTotal === 0 ? (
            <EmptyState
              icon={Layers}
              title="No category metrics yet"
              description="Engineering category breakdown will populate after your first pull request review."
              className="py-8"
            />
          ) : (
            <div className="h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={pillarData} layout="vertical" margin={{ left: 16, right: 20, top: 4, bottom: 4 }}>
                  <CartesianGrid horizontal={false} stroke="rgba(255,255,255,0.06)" />
                  <XAxis
                    type="number"
                    allowDecimals={false}
                    tickLine={false}
                    axisLine={false}
                    tick={{ fontSize: 11, fill: '#9AA7A1' }}
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={110}
                    tickLine={false}
                    axisLine={false}
                    tick={{ fontSize: 12, fill: '#F3F7F5' }}
                  />
                  <Tooltip contentStyle={DARK_CHART_TOOLTIP_STYLE} cursor={{ fill: 'rgba(255,255,255,0.04)' }} />
                  <Bar dataKey="count" name="Findings" radius={[0, 8, 8, 0]} barSize={16}>
                    {pillarData.map((p) => (
                      <Cell key={p.key} fill={p.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </DashboardPanel>
      </div>
    </div>
  );
}
