'use client';

import React from 'react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { ShieldCheck } from 'lucide-react';
import { DashboardPanel } from './DashboardPanel';
import { DARK_CHART_TOOLTIP_STYLE } from './InteractiveTrendChart';
import { EmptyState } from '../ui/EmptyState';

export interface SeverityDistribution {
  CRITICAL?: number;
  HIGH?: number;
  MEDIUM?: number;
  LOW?: number;
  INFO?: number;
}

export interface SeverityDonutProps {
  distribution?: SeverityDistribution | null;
  title?: string;
  description?: string;
  delay?: number;
}

const SEVERITY_ITEMS = [
  { key: 'CRITICAL', name: 'Critical', color: '#FF6B7A' },
  { key: 'HIGH', name: 'High', color: '#FFB454' },
  { key: 'MEDIUM', name: 'Medium', color: '#34E5A5' },
  { key: 'LOW', name: 'Low / Info', color: '#4DA3FF' },
] as const;

export function SeverityDonut({
  distribution,
  title = 'Findings by Severity',
  description = 'Distribution across persisted findings',
  delay = 0.08,
}: SeverityDonutProps) {
  const dist = distribution || {};
  const data = SEVERITY_ITEMS.map((item) => ({
    ...item,
    value:
      (dist[item.key] || 0) + (item.key === 'LOW' ? dist.INFO || 0 : 0),
  }));

  const total = data.reduce((sum, item) => sum + item.value, 0);

  return (
    <DashboardPanel title={title} description={description} delay={delay}>
      {total === 0 ? (
        <EmptyState
          icon={ShieldCheck}
          title="Zero findings recorded"
          description="Findings will appear here once pull requests are analyzed."
          className="py-10"
        />
      ) : (
        <div className="flex flex-col justify-between h-full">
          <div className="relative h-[185px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data.filter((d) => d.value > 0)}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={56}
                  outerRadius={78}
                  paddingAngle={3}
                  cornerRadius={5}
                  stroke="none"
                >
                  {data
                    .filter((d) => d.value > 0)
                    .map((entry) => (
                      <Cell key={entry.key} fill={entry.color} />
                    ))}
                </Pie>
                <Tooltip contentStyle={DARK_CHART_TOOLTIP_STYLE} />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-mono text-2xl font-bold text-[#F3F7F5]">{total}</span>
              <span className="text-[10px] font-mono uppercase tracking-wider text-[#9AA7A1]">
                findings
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-3 border-t border-[rgba(255,255,255,0.06)]">
            {data.map((item) => (
              <div
                key={item.key}
                className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-[rgba(255,255,255,0.03)] border border-[rgba(255,255,255,0.06)] text-[11px]"
              >
                <span className="flex items-center gap-1.5 text-[#9AA7A1]">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: item.color }}
                    aria-hidden="true"
                  />
                  <span>{item.name}</span>
                </span>
                <span className="font-mono font-bold text-[#F3F7F5]">{item.value}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </DashboardPanel>
  );
}
