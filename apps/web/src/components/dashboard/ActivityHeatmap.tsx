'use client';

import React from 'react';
import { DashboardPanel } from './DashboardPanel';
import { TrendPoint } from './InteractiveTrendChart';

export interface ActivityHeatmapProps {
  data: TrendPoint[];
  title?: string;
  description?: string;
  delay?: number;
}

export function ActivityHeatmap({
  data,
  title = '7-Day AI Operations Intensity',
  description = 'Combined daily review & Q&A volume',
  delay = 0.12,
}: ActivityHeatmapProps) {
  const points = data.map((d) => ({
    date: d.date,
    total: (d.reviewsCount || 0) + (d.qnaCount || 0),
    reviews: d.reviewsCount || 0,
    qna: d.qnaCount || 0,
  }));

  const maxTotal = Math.max(1, ...points.map((p) => p.total));

  const getIntensityClass = (total: number) => {
    if (total === 0) return 'bg-[rgba(255,255,255,0.035)] border-[rgba(255,255,255,0.07)] text-[#9AA7A1]';
    const ratio = total / maxTotal;
    if (ratio >= 0.75) return 'bg-[#126B50] border-[rgba(52,229,165,0.45)] text-[#F3F7F5]';
    if (ratio >= 0.4) return 'bg-[rgba(16,185,129,0.28)] border-[rgba(52,229,165,0.30)] text-[#34E5A5]';
    return 'bg-[rgba(52,229,165,0.12)] border-[rgba(52,229,165,0.20)] text-[#34E5A5]';
  };

  return (
    <DashboardPanel title={title} description={description} delay={delay}>
      {points.length === 0 ? (
        <div className="text-xs font-mono text-[#9AA7A1] py-6 text-center">
          No 7-day activity window available.
        </div>
      ) : (
        <div className="grid grid-cols-7 gap-2">
          {points.map((p) => (
            <div
              key={p.date}
              title={`${p.date}: ${p.reviews} reviews, ${p.qna} Q&A queries`}
              className={`p-2.5 rounded-xl border text-center transition-colors ${getIntensityClass(p.total)}`}
            >
              <div className="text-[10px] font-mono opacity-80 truncate">{p.date}</div>
              <div className="text-base font-mono font-bold mt-1">{p.total}</div>
              <div className="text-[9px] font-mono opacity-75 mt-0.5">
                {p.reviews}R / {p.qna}Q
              </div>
            </div>
          ))}
        </div>
      )}
    </DashboardPanel>
  );
}
