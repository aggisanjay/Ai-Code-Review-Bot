'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import {
  Bug,
  ShieldAlert,
  Clock,
  Zap,
  Layers,
  Coins,
  Sparkles,
  ShieldCheck,
  GitPullRequest,
  Cpu,
  Activity,
  MessageSquare,
  Info,
} from 'lucide-react';
import { Header } from '../../../components/dashboard/Header';
import { MetricCard } from '../../../components/dashboard/MetricCard';
import { DashboardPanel } from '../../../components/dashboard/DashboardPanel';
import { InsightCharts } from '../../../components/dashboard/InsightCharts';
import { ActivityHeatmap } from '../../../components/dashboard/ActivityHeatmap';
import { LoadingSkeleton } from '../../../components/ui/LoadingSkeleton';
import { EmptyState } from '../../../components/ui/EmptyState';
import { ErrorState } from '../../../components/ui/ErrorState';
import { SegmentedFilter } from '../../../components/ui/SegmentedFilter';
import { api } from '../../../lib/api-client';

type SectionTab = 'all' | 'reviews' | 'usage' | 'rag';

export default function AnalyticsPage() {
  const router = useRouter();
  const [data, setData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeSection, setActiveSection] = useState<SectionTab>('all');

  const loadAnalytics = useCallback(() => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('reviewflow_token') : null;
    if (!token) {
      router.push('/login');
      return;
    }

    setIsLoading(true);
    setError(null);
    api
      .getAnalyticsOverview()
      .then((res) => {
        if (res?.data) setData(res.data);
      })
      .catch((err) => {
        setError(err?.message || 'Failed to load observability telemetry.');
      })
      .finally(() => setIsLoading(false));
  }, [router]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  // Review Analytics
  const totalReviews = data?.totalReviews ?? 0;
  const completedReviews = data?.completedReviews ?? 0;
  const totalFindings = data?.totalFindings ?? 0;
  const criticalFindings = data?.criticalFindingsDetected ?? data?.criticalIssuesPrevented ?? 0;
  const avgReviewDuration =
    typeof data?.averageReviewDurationSeconds === 'number'
      ? `${data.averageReviewDurationSeconds}s`
      : '—';
  const timeSavedHours =
    typeof data?.timeSavedHours === 'number' ? `${data.timeSavedHours} hrs` : '0.0 hrs';

  // AI Usage & Cost Analytics
  const totalTokensUsed = data?.totalTokensUsed ?? 0;
  const reviewsTokensUsed = data?.reviewsTokensUsed ?? 0;
  const qnATokensUsed = data?.qnATokensUsed ?? 0;
  const totalCostUsd = typeof data?.totalEstimatedCostUsd === 'number' ? data.totalEstimatedCostUsd : 0;
  const reviewsCostUsd = typeof data?.reviewsCostUsd === 'number' ? data.reviewsCostUsd : 0;
  const qnACostUsd = typeof data?.qnACostUsd === 'number' ? data.qnACostUsd : 0;

  // RAG & Q&A Observability
  const totalQnAQueries = data?.totalQnAQueries ?? 0;
  const avgQnALatency =
    typeof data?.averageQnALatencyMs === 'number' ? `${data.averageQnALatencyMs}ms` : '—';
  const avgRetrievalLatency =
    typeof data?.averageQnARetrievalLatencyMs === 'number'
      ? `${data.averageQnARetrievalLatencyMs}ms`
      : '—';
  const avgGenLatency =
    typeof data?.averageQnAGenerationLatencyMs === 'number'
      ? `${data.averageQnAGenerationLatencyMs}ms`
      : '—';
  const avgGroundingScore =
    typeof data?.averageGroundingScore === 'number' ? `${data.averageGroundingScore}%` : '—';
  const totalCitationsCount = data?.totalCitationsCount ?? 0;

  const modelBreakdown = data?.modelBreakdown || { gemini: 0, openai: 0, mock: 0, unknown: 0 };
  const directExecutionCount = data?.directExecutionCount ?? 0;
  const fallbackExecutionCount = data?.fallbackExecutionCount ?? 0;
  const unknownExecutionCount = data?.unknownExecutionCount ?? 0;

  const recentOperations = data?.recentOperations || [];
  const recentQnaOps = recentOperations.filter((op: any) => op.operationType === 'CODEBASE_QNA');

  return (
    <div className="flex-1 pb-16 bg-[#04070A] min-h-screen">
      <Header
        title="AI Observability & Analytics"
        description="Review quality metrics, token and cost metering, and Codebase Q&A RAG telemetry."
        action={
          <SegmentedFilter<SectionTab>
            layoutId="analytics-section-filter"
            ariaLabel="Analytics section filter"
            value={activeSection}
            onChange={setActiveSection}
            options={[
              { value: 'all', label: 'All Sections' },
              { value: 'reviews', label: 'Reviews' },
              { value: 'usage', label: 'AI Cost' },
              { value: 'rag', label: 'RAG & Q&A' },
            ]}
          />
        }
      />

      <div className="px-6 sm:px-8 pt-7 space-y-8 max-w-7xl mx-auto">
        {error && <ErrorState message={error} onRetry={loadAnalytics} />}

        {/* Section 1: Review Analytics */}
        {(activeSection === 'all' || activeSection === 'reviews') && (
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-[#F3F7F5] font-display flex items-center gap-2">
                  <GitPullRequest className="w-4 h-4 text-[#34E5A5]" />
                  <span>1. Review Analytics</span>
                </h2>
                <p className="text-xs text-[#9AA7A1]">
                  Pull request review throughput, persisted findings, and engineering category coverage.
                </p>
              </div>
              {data?.timeSavedCalculation && (
                <span className="text-[11px] font-mono text-[#9AA7A1] inline-flex items-center gap-1.5">
                  <Info className="w-3.5 h-3.5 text-[#34E5A5]" />
                  <span>{data.timeSavedCalculation}</span>
                </span>
              )}
            </div>

            {isLoading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                <LoadingSkeleton variant="card" count={5} />
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                <MetricCard
                  title="Total Review Jobs"
                  value={totalReviews}
                  subtitle={`${completedReviews} completed`}
                  icon={GitPullRequest}
                  accent="mint"
                />
                <MetricCard
                  title="Total Findings"
                  value={totalFindings}
                  subtitle="Persisted static + AI"
                  icon={Bug}
                  accent="purple"
                  delay={0.03}
                />
                <MetricCard
                  title="Critical Findings Detected"
                  value={criticalFindings}
                  subtitle="Severity: CRITICAL"
                  icon={ShieldAlert}
                  accent={criticalFindings > 0 ? 'critical' : 'emerald'}
                  delay={0.06}
                />
                <MetricCard
                  title="Avg Review Duration"
                  value={avgReviewDuration}
                  animateValue={avgReviewDuration !== '—'}
                  subtitle={
                    data?.telemetryCoverage?.reviewsWithDurationCount
                      ? `From ${data.telemetryCoverage.reviewsWithDurationCount} timed job(s)`
                      : 'No timed jobs'
                  }
                  icon={Clock}
                  accent="info"
                  delay={0.09}
                />
                <MetricCard
                  title="Est. Time Saved"
                  value={timeSavedHours}
                  subtitle="Estimated"
                  icon={Zap}
                  accent="warning"
                  delay={0.12}
                />
              </div>
            )}

            {isLoading ? (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <div className="lg:col-span-2">
                  <LoadingSkeleton variant="chart" />
                </div>
                <LoadingSkeleton variant="chart" />
              </div>
            ) : (
              <>
                <InsightCharts analytics={data} />
                <ActivityHeatmap data={data?.reviewsTrend || []} />
              </>
            )}
          </section>
        )}

        {/* Section 2: AI Usage & Cost Analytics */}
        {(activeSection === 'all' || activeSection === 'usage') && (
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-[#F3F7F5] font-display flex items-center gap-2">
                  <Coins className="w-4 h-4 text-[#FFB454]" />
                  <span>2. AI Usage & Estimated Cost Analytics</span>
                </h2>
                <p className="text-xs text-[#9AA7A1]">
                  Token metering across PR reviews and Codebase Q&A, plus Q&A provider execution breakdown.
                </p>
              </div>
            </div>

            {isLoading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <LoadingSkeleton variant="card" count={4} />
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <MetricCard
                    title="Total Tokens Used"
                    value={totalTokensUsed.toLocaleString()}
                    footerLeft={`Reviews: ${reviewsTokensUsed.toLocaleString()}`}
                    footerRight={`Q&A: ${qnATokensUsed.toLocaleString()}`}
                    icon={Layers}
                    accent="mint"
                  />
                  <MetricCard
                    title="Estimated Total Cost"
                    value={`$${totalCostUsd.toFixed(4)}`}
                    animateValue={false}
                    footerLeft={`Reviews: $${reviewsCostUsd.toFixed(4)}`}
                    footerRight={`Q&A: $${qnACostUsd.toFixed(4)}`}
                    icon={Coins}
                    accent="warning"
                    delay={0.04}
                  />
                  <MetricCard
                    title="Q&A Direct vs Fallback"
                    value={directExecutionCount}
                    footerLeft={`Direct: ${directExecutionCount}`}
                    footerRight={`Fallback: ${fallbackExecutionCount}${unknownExecutionCount > 0 ? ` • Unrec: ${unknownExecutionCount}` : ''}`}
                    icon={Cpu}
                    accent="info"
                    delay={0.08}
                  />
                  <MetricCard
                    title="Q&A Model Distribution"
                    value={modelBreakdown.gemini + modelBreakdown.openai + modelBreakdown.mock + modelBreakdown.unknown}
                    footerLeft={`Gem: ${modelBreakdown.gemini} • OAI: ${modelBreakdown.openai}`}
                    footerRight={`Mock: ${modelBreakdown.mock} • Unk: ${modelBreakdown.unknown}`}
                    icon={Sparkles}
                    accent="purple"
                    delay={0.12}
                  />
                </div>

                {data?.costPricingAssumptions && (
                  <div className="p-3.5 rounded-xl bg-[rgba(255,255,255,0.025)] border border-[rgba(255,255,255,0.08)] text-[11px] font-mono text-[#9AA7A1] flex items-start gap-2.5">
                    <Info className="w-4 h-4 text-[#4DA3FF] shrink-0 mt-0.5" />
                    <span>{data.costPricingAssumptions}</span>
                  </div>
                )}

                <DashboardPanel
                  title="Recent AI Operations Audit Stream"
                  description="Chronological token, estimated cost, and duration measurements across reviews and Q&A"
                  noPadding
                  badge={
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[rgba(255,255,255,0.04)] border border-[rgba(255,255,255,0.09)] text-[#9AA7A1]">
                      {recentOperations.length} operations
                    </span>
                  }
                >
                  {recentOperations.length === 0 ? (
                    <div className="p-6">
                      <EmptyState
                        icon={Activity}
                        title="No AI operations recorded"
                        description="Run a pull request review or ask a question in Codebase Q&A to populate this audit log."
                      />
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left font-mono text-xs">
                        <thead>
                          <tr className="border-b border-[rgba(255,255,255,0.08)] text-[#9AA7A1] uppercase text-[10px] bg-[#04070A]/60">
                            <th className="py-3 px-4 font-bold">Type</th>
                            <th className="py-3 px-4 font-bold">Context</th>
                            <th className="py-3 px-4 font-bold">Repository</th>
                            <th className="py-3 px-4 font-bold">Tokens</th>
                            <th className="py-3 px-4 font-bold">Est. Cost</th>
                            <th className="py-3 px-4 font-bold">Duration</th>
                            <th className="py-3 px-4 font-bold">Model</th>
                            <th className="py-3 px-4 font-bold text-right">Time</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[rgba(255,255,255,0.06)]">
                          {recentOperations.map((op: any) => (
                            <tr key={op.id} className="hover:bg-[rgba(255,255,255,0.03)] transition-colors">
                              <td className="py-3 px-4 whitespace-nowrap">
                                <span
                                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-bold text-[10px] border ${
                                    op.operationType === 'PULL_REQUEST_REVIEW'
                                      ? 'bg-[rgba(52,229,165,0.10)] text-[#34E5A5] border-[rgba(52,229,165,0.28)]'
                                      : 'bg-[rgba(77,163,255,0.10)] text-[#4DA3FF] border-[rgba(77,163,255,0.28)]'
                                  }`}
                                >
                                  {op.operationType === 'PULL_REQUEST_REVIEW' ? 'PR REVIEW' : 'CODEBASE Q&A'}
                                </span>
                              </td>
                              <td className="py-3 px-4 font-sans text-xs text-[#F3F7F5] max-w-[220px] truncate" title={op.label}>
                                {op.label}
                              </td>
                              <td className="py-3 px-4 text-[#9AA7A1] max-w-[150px] truncate" title={op.repoName}>
                                {op.repoName}
                              </td>
                              <td className="py-3 px-4 text-[#F3F7F5] font-semibold">
                                {typeof op.tokensUsed === 'number' ? op.tokensUsed.toLocaleString() : '—'}
                              </td>
                              <td className="py-3 px-4 text-[#34E5A5] font-semibold">
                                {typeof op.costUsd === 'number' ? `$${op.costUsd.toFixed(5)}` : '—'}
                              </td>
                              <td className="py-3 px-4 text-[#FFB454]">
                                {op.durationText ?? '—'}
                              </td>
                              <td className="py-3 px-4 text-[#9AA7A1]">
                                <span className="px-2 py-0.5 rounded bg-[#04070A] border border-[rgba(255,255,255,0.08)] text-[11px]">
                                  {op.modelUsed || 'unrecorded'}
                                </span>
                              </td>
                              <td className="py-3 px-4 text-[#9AA7A1] text-right text-[11px] whitespace-nowrap">
                                {new Date(op.createdAt).toLocaleTimeString([], {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </DashboardPanel>
              </>
            )}
          </section>
        )}

        {/* Section 3: RAG & Q&A Observability */}
        {(activeSection === 'all' || activeSection === 'rag') && (
          <section className="space-y-4">
            <div>
              <h2 className="text-sm font-bold text-[#F3F7F5] font-display flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-[#4DA3FF]" />
                <span>3. RAG & Codebase Q&A Observability</span>
              </h2>
              <p className="text-xs text-[#9AA7A1]">
                Measured retrieval and generation latency, citation counts, and recorded grounding evaluations.
              </p>
            </div>

            {isLoading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
                <LoadingSkeleton variant="card" count={6} />
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  <MetricCard
                    title="Total Q&A Queries"
                    value={totalQnAQueries}
                    subtitle={`${totalCitationsCount} total citations`}
                    icon={MessageSquare}
                    accent="info"
                  />
                  <MetricCard
                    title="Avg End-to-End Latency"
                    value={avgQnALatency}
                    animateValue={avgQnALatency !== '—'}
                    footerLeft={`Retrieval: ${avgRetrievalLatency}`}
                    footerRight={`Generation: ${avgGenLatency}`}
                    icon={Zap}
                    accent="warning"
                    delay={0.04}
                  />
                  <MetricCard
                    title="Grounding Evaluation Score"
                    value={avgGroundingScore}
                    animateValue={avgGroundingScore !== '—'}
                    subtitle={
                      data?.telemetryCoverage?.qnaWithGroundingCount
                        ? `Across ${data.telemetryCoverage.qnaWithGroundingCount} evaluated query(s)`
                        : 'No grounding evaluations recorded'
                    }
                    icon={ShieldCheck}
                    accent="emerald"
                    delay={0.08}
                  />
                </div>

                <DashboardPanel
                  title="Recent Q&A Operations"
                  description="Codebase RAG query latency, model used, and token consumption"
                  noPadding
                >
                  {recentQnaOps.length === 0 ? (
                    <div className="p-6">
                      <EmptyState
                        icon={Sparkles}
                        title="No Codebase Q&A queries yet"
                        description="Ask a question in Codebase Q&A to observe retrieval and generation telemetry."
                        actionLabel="Open Codebase Q&A"
                        actionHref="/dashboard/qna"
                      />
                    </div>
                  ) : (
                    <div className="divide-y divide-[rgba(255,255,255,0.06)]">
                      {recentQnaOps.map((op: any) => (
                        <div key={op.id} className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
                          <div className="min-w-0">
                            <div className="font-semibold text-[#F3F7F5] truncate">{op.label}</div>
                            <div className="text-[11px] font-mono text-[#9AA7A1] mt-0.5">{op.repoName}</div>
                          </div>
                          <div className="flex items-center gap-3 font-mono text-[11px]">
                            <span className="text-[#FFB454]">{op.durationText ?? '—'}</span>
                            <span className="text-[#F3F7F5]">
                              {typeof op.tokensUsed === 'number' ? `${op.tokensUsed.toLocaleString()} tok` : '—'}
                            </span>
                            <span className="px-2 py-0.5 rounded bg-[#04070A] border border-[rgba(255,255,255,0.08)] text-[#9AA7A1]">
                              {op.modelUsed || 'unrecorded'}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </DashboardPanel>
              </>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
